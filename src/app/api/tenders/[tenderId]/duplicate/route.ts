import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import { toNullableString } from "@/lib/utils/tenders";
import { duplicateTenderSchema } from "@/lib/validations/tender";

export async function POST(request: NextRequest, { params }: { params: Promise<{ tenderId: string }> }) {
  try {
    const { tenderId } = await params;
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const orgId = await getUserEmpresaId(supabase, user.id);
    if (!orgId) {
      return NextResponse.json({ error: "No se pudo determinar la empresa del usuario." }, { status: 400 });
    }
    const { data: tender, error: fetchError } = await supabase
      .from("tenders")
      .select("*, org_institutions(*), tender_items(*)")
      .eq("id", tenderId)
      .eq("org_id", orgId)
      .single();

    if (fetchError || !tender) {
      if (fetchError?.code === "PGRST116") {
        return NextResponse.json({ error: "Licitación no encontrada." }, { status: 404 });
      }

      console.error("[POST /api/tenders/:id/duplicate] Error fetching tender:", fetchError);
      return NextResponse.json({ error: "Error al obtener la licitación." }, { status: 500 });
    }

    const json = await request.json();
    const parsed = duplicateTenderSchema.safeParse({ ...json, id: tenderId });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Datos inválidos",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 422 },
      );
    }

    const { nuevo_num_proceso, titulo } = parsed.data;

    const { data: newTender, error: createError } = await supabase
      .from("tenders")
      .insert({
        org_id: orgId,
        titulo: titulo ?? tender.titulo,
        institucion_id: tender.institucion_id,
        num_proceso: nuevo_num_proceso,
        modalidad: toNullableString(tender.modalidad),
        moneda: "DOP",
        fecha_publicacion: tender.fecha_publicacion,
        fecha_cierre: tender.fecha_cierre,
        estado: "borrador",
        observaciones: toNullableString(tender.observaciones),
        responsable_id: tender.responsable_id ?? null,
      })
      .select()
      .single();

    if (createError || !newTender) {
      console.error("[POST /api/tenders/:id/duplicate] Error creating tender:", createError);
      return NextResponse.json({ error: "No se pudo duplicar la licitación." }, { status: 500 });
    }

    const originalItems = Array.isArray(tender.tender_items) ? tender.tender_items : [];
    if (originalItems.length > 0) {
      const itemsPayload = originalItems.map((item: Record<string, unknown>) => ({
        tender_id: newTender.id,
        codigo_unspsc: toNullableString((item.codigo_unspsc as string | null) ?? null),
        descripcion: item.descripcion as string,
        unidad: item.unidad as string,
        cantidad: Number(item.cantidad),
        precio_unitario: Number(item.precio_unitario),
        impuestos: Number(item.impuestos ?? 0),
        notas: toNullableString((item.notas as string | null) ?? null),
      }));

      const { error: insertItemsError } = await supabase.from("tender_items").insert(itemsPayload);

      if (insertItemsError) {
        console.error("[POST /api/tenders/:id/duplicate] Error duplicating items:", insertItemsError);
        await supabase.from("tenders").delete().eq("id", newTender.id);
        return NextResponse.json({ error: "No se pudieron duplicar los ítems de la licitación." }, { status: 500 });
      }
    }

    await supabase.from("timeline_log").insert({
      tender_id: newTender.id,
      actor_user_id: user.id,
      tipo_evento: "created",
      detalle_json: {
        duplicado_de: tenderId,
        items: originalItems.length,
      },
    });

    return NextResponse.json({ data: newTender }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/tenders/:id/duplicate] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}
