import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import { isEditableState, toNullableString } from "@/lib/utils/tenders";
import { tenderItemSchema } from "@/lib/validations/tender";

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
    const { data: tender, error: tenderError } = await supabase
      .from("tenders")
      .select("id, estado, org_id")
      .eq("id", tenderId)
      .eq("org_id", orgId)
      .single();

    if (tenderError || !tender) {
      if (tenderError?.code === "PGRST116") {
        return NextResponse.json({ error: "Licitación no encontrada." }, { status: 404 });
      }

      console.error("[POST /api/tenders/:id/items] Error fetching tender:", tenderError);
      return NextResponse.json({ error: "Error al obtener la licitación." }, { status: 500 });
    }

    if (!isEditableState(tender.estado)) {
      return NextResponse.json(
        { error: "Los ítems solo se pueden modificar en licitaciones en borrador o preparación." },
        { status: 409 },
      );
    }

    const body = await request.json();
    const itemsArray = Array.isArray(body) ? body : [body];

    const validated = [];
    for (const item of itemsArray) {
      const parsed = tenderItemSchema.safeParse(item);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: "Datos de ítems inválidos",
            issues: parsed.error.issues.map((issue) => ({
              path: issue.path.join("."),
              message: issue.message,
            })),
          },
          { status: 422 },
        );
      }
      validated.push(parsed.data);
    }

    const insertPayload = validated.map((item) => ({
      tender_id: tenderId,
      codigo_unspsc: toNullableString(item.codigo_unspsc ?? null),
      descripcion: item.descripcion,
      unidad: item.unidad,
      cantidad: item.cantidad,
      precio_unitario: item.precio_unitario,
      impuestos: item.impuestos ?? 0,
      notas: toNullableString(item.notas ?? null),
    }));

    const { data: insertedItems, error: insertError } = await supabase
      .from("tender_items")
      .insert(insertPayload)
      .select();

    if (insertError) {
      console.error("[POST /api/tenders/:id/items] Error inserting items:", insertError);
      return NextResponse.json({ error: "No se pudieron agregar los ítems." }, { status: 500 });
    }

    const { error: timelineError } = await supabase.from("timeline_log").insert({
      tender_id: tenderId,
      actor_user_id: user.id,
      tipo_evento: "item_added",
      detalle_json: { cantidad: insertPayload.length },
    });

    if (timelineError) {
      console.error("[POST /api/tenders/:id/items] Error logging timeline:", timelineError);
    }

    return NextResponse.json({ data: insertedItems }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/tenders/:id/items] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}
