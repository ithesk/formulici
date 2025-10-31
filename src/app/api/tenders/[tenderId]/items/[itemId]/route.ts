import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import { isEditableState, toNullableString } from "@/lib/utils/tenders";
import { tenderItemSchema } from "@/lib/validations/tender";

async function resolveTender(supabase: Awaited<ReturnType<typeof createClient>>, tenderId: string, orgId: string) {
  const { data, error } = await supabase
    .from("tenders")
    .select("id, estado")
    .eq("id", tenderId)
    .eq("org_id", orgId)
    .single();

  if (error || !data) {
    return { tender: null, error };
  }

  return { tender: data, error: null };
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ tenderId: string; itemId: string }> }) {
  try {
    const { tenderId, itemId } = await params;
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

    const { tender, error: tenderError } = await resolveTender(supabase, tenderId, orgId);

    if (tenderError || !tender) {
      if (tenderError?.code === "PGRST116") {
        return NextResponse.json({ error: "Licitación no encontrada." }, { status: 404 });
      }

      console.error("[PUT /api/tenders/:id/items/:itemId] Error fetching tender:", tenderError);
      return NextResponse.json({ error: "Error al obtener la licitación." }, { status: 500 });
    }

    if (!isEditableState(tender.estado)) {
      return NextResponse.json(
        { error: "Los ítems solo se pueden modificar en licitaciones en borrador o preparación." },
        { status: 409 },
      );
    }

    const body = await request.json();
    const parsed = tenderItemSchema.safeParse({ ...body, id: itemId });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Datos de ítem inválidos",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 422 },
      );
    }

    const item = parsed.data;

    const { data: existingItem, error: existingError } = await supabase
      .from("tender_items")
      .select("id")
      .eq("id", itemId)
      .eq("tender_id", tenderId)
      .single();

    if (existingError || !existingItem) {
      return NextResponse.json({ error: "Ítem no encontrado." }, { status: 404 });
    }

    const { error: updateError } = await supabase
      .from("tender_items")
      .update({
        codigo_unspsc: toNullableString(item.codigo_unspsc ?? null),
        descripcion: item.descripcion,
        unidad: item.unidad,
        cantidad: item.cantidad,
        precio_unitario: item.precio_unitario,
        impuestos: item.impuestos ?? 0,
        notas: toNullableString(item.notas ?? null),
      })
      .eq("id", itemId)
      .eq("tender_id", tenderId);

    if (updateError) {
      console.error("[PUT /api/tenders/:id/items/:itemId] Error updating item:", updateError);
      return NextResponse.json({ error: "No se pudo actualizar el ítem." }, { status: 500 });
    }

    const { error: timelineError } = await supabase.from("timeline_log").insert({
      tender_id: tenderId,
      actor_user_id: user.id,
      tipo_evento: "item_updated",
      detalle_json: { item_id: itemId },
    });

    if (timelineError) {
      console.error("[PUT /api/tenders/:id/items/:itemId] Error logging timeline:", timelineError);
    }

    const { data: updatedItem, error: fetchError } = await supabase
      .from("tender_items")
      .select("*")
      .eq("id", itemId)
      .single();

    if (fetchError || !updatedItem) {
      return NextResponse.json(
        { error: "Ítem actualizado, pero no se pudo obtener el detalle completo." },
        { status: 200 },
      );
    }

    return NextResponse.json({ data: updatedItem });
  } catch (error) {
    console.error("[PUT /api/tenders/:id/items/:itemId] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ tenderId: string; itemId: string }> },
) {
  try {
    const { tenderId, itemId } = await params;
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

    const { tender, error: tenderError } = await resolveTender(supabase, tenderId, orgId);

    if (tenderError || !tender) {
      if (tenderError?.code === "PGRST116") {
        return NextResponse.json({ error: "Licitación no encontrada." }, { status: 404 });
      }

      console.error("[DELETE /api/tenders/:id/items/:itemId] Error fetching tender:", tenderError);
      return NextResponse.json({ error: "Error al obtener la licitación." }, { status: 500 });
    }

    if (!isEditableState(tender.estado)) {
      return NextResponse.json(
        { error: "Los ítems solo se pueden modificar en licitaciones en borrador o preparación." },
        { status: 409 },
      );
    }

    const { error: deleteError } = await supabase
      .from("tender_items")
      .delete()
      .eq("id", itemId)
      .eq("tender_id", tenderId);

    if (deleteError) {
      console.error("[DELETE /api/tenders/:id/items/:itemId] Error deleting item:", deleteError);
      return NextResponse.json({ error: "No se pudo eliminar el ítem." }, { status: 500 });
    }

    const { error: timelineError } = await supabase.from("timeline_log").insert({
      tender_id: tenderId,
      actor_user_id: user.id,
      tipo_evento: "item_removed",
      detalle_json: { item_id: itemId },
    });

    if (timelineError) {
      console.error("[DELETE /api/tenders/:id/items/:itemId] Error logging timeline:", timelineError);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/tenders/:id/items/:itemId] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}
