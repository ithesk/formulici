import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import { isEditableState, isValidStatusTransition, toNullableString } from "@/lib/utils/tenders";
import { updateTenderWithItemsSchema, tenderItemSchema, type TenderItemInput } from "@/lib/validations/tender";

function buildIssueResponse(error: unknown) {
  if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as { issues: Array<{ path: (string | number)[]; message: string }> }).issues;
    return issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
  }
  return null;
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ tenderId: string }> }) {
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

    const { data: tender, error } = await supabase
      .from("tenders")
      .select("*, org_institutions(*), tender_items(*), timeline_log(*)")
      .eq("id", tenderId)
      .eq("org_id", orgId)
      .single();

    if (error) {
      if (error.code === "PGRST116" || error.message.includes("No rows")) {
        return NextResponse.json({ error: "Licitación no encontrada." }, { status: 404 });
      }

      console.error("[GET /api/tenders/:id] Error fetching tender:", error);
      return NextResponse.json({ error: "Error al obtener la licitación." }, { status: 500 });
    }

    return NextResponse.json({ data: tender });
  } catch (error) {
    console.error("[GET /api/tenders/:id] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ tenderId: string }> }) {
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

    const { data: currentTender, error: fetchError } = await supabase
      .from("tenders")
      .select("*, tender_items(id)")
      .eq("id", tenderId)
      .eq("org_id", orgId)
      .single();

    if (fetchError || !currentTender) {
      if (fetchError?.code === "PGRST116") {
        return NextResponse.json({ error: "Licitación no encontrada." }, { status: 404 });
      }

      console.error("[PUT /api/tenders/:id] Error fetching tender:", fetchError);
      return NextResponse.json({ error: "Error al obtener la licitación." }, { status: 500 });
    }

    const body = await request.json();
    const parsed = updateTenderWithItemsSchema.safeParse({ ...body, id: tenderId });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Datos inválidos",
          issues: parsed.error.issues.map((issue: { path: (string | number)[]; message: string }) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 422 },
      );
    }

    const payload = parsed.data;

    if (!isEditableState(currentTender.estado)) {
      const isOnlyStatusChange = payload.estado && payload.estado !== currentTender.estado && !payload.items;

      if (!isOnlyStatusChange) {
        return NextResponse.json({ error: "La licitación no puede editarse en su estado actual." }, { status: 409 });
      }
    }

    const updates: Record<string, unknown> = {};
    const hasField = (key: keyof typeof payload) => Object.prototype.hasOwnProperty.call(payload, key);

    if (hasField("titulo")) updates.titulo = payload.titulo;
    if (payload.nueva_institucion) {
      const { data: institution, error: institutionError } = await supabase
        .from("org_institutions")
        .insert({
          org_id: orgId,
          nombre: payload.nueva_institucion.nombre,
          rnc: toNullableString(payload.nueva_institucion.rnc ?? null),
          direccion: toNullableString(payload.nueva_institucion.direccion ?? null),
          contacto_nombre: toNullableString(payload.nueva_institucion.contacto_nombre ?? null),
          contacto_telefono: toNullableString(payload.nueva_institucion.contacto_telefono ?? null),
          contacto_email: toNullableString(payload.nueva_institucion.contacto_email ?? null),
        })
        .select()
        .single();

      if (institutionError || !institution) {
        console.error("[PUT /api/tenders/:id] Error creating institution:", institutionError);
        return NextResponse.json({ error: "No se pudo registrar la nueva institución." }, { status: 500 });
      }

      updates.institucion_id = institution.id;
    } else if (hasField("institucion_id") && payload.institucion_id) {
      updates.institucion_id = payload.institucion_id;
    }

    if (hasField("num_proceso")) updates.num_proceso = payload.num_proceso;
    if (hasField("modalidad")) updates.modalidad = toNullableString(payload.modalidad ?? null);
    if (hasField("fecha_publicacion")) updates.fecha_publicacion = payload.fecha_publicacion ?? null;
    if (hasField("fecha_cierre")) updates.fecha_cierre = payload.fecha_cierre;
    if (hasField("observaciones")) updates.observaciones = toNullableString(payload.observaciones ?? null);
    if (hasField("responsable_id")) updates.responsable_id = payload.responsable_id ?? null;

    let estadoFinal = currentTender.estado;
    if (hasField("estado") && payload.estado && payload.estado !== currentTender.estado) {
      if (!isValidStatusTransition(currentTender.estado, payload.estado)) {
        return NextResponse.json(
          {
            error: `Transición de estado inválida: ${currentTender.estado} → ${payload.estado}`,
          },
          { status: 409 },
        );
      }

      estadoFinal = payload.estado;
      updates.estado = payload.estado;

      if (payload.estado === "presentada") {
        const itemsCount = Array.isArray(payload.items)
          ? payload.items.length
          : (currentTender.tender_items?.length ?? 0);

        if (itemsCount === 0) {
          return NextResponse.json(
            { error: "La licitación debe tener al menos un ítem antes de marcarla como presentada." },
            { status: 409 },
          );
        }

        updates.presentacion_fecha = new Date().toISOString();
      }

      if (payload.estado === "adjudicada") {
        updates.adjudicacion_fecha = new Date().toISOString();
      }

      if (payload.estado === "cancelada") {
        updates.cancelacion_fecha = new Date().toISOString();
      }
    }

    if (Object.keys(updates).length > 0) {
      const { error: updateError } = await supabase.from("tenders").update(updates).eq("id", tenderId);

      if (updateError) {
        console.error("[PUT /api/tenders/:id] Error updating tender:", updateError);
        return NextResponse.json({ error: "No se pudo actualizar la licitación." }, { status: 500 });
      }
    }

    const changeLogs: Array<{ tipo_evento: string; detalle_json: Record<string, unknown> }> = [];

    if (payload.items) {
      const existingItems = Array.isArray(currentTender.tender_items)
        ? (currentTender.tender_items as Array<{ id: string }>)
        : [];

      const existingIds = new Set(existingItems.map((item) => item.id));
      const incomingIds = new Set(payload.items.filter((item: TenderItemInput) => item.id).map((item: TenderItemInput) => item.id as string));

      const itemsToInsert = payload.items.filter((item: TenderItemInput) => !item.id);
      const itemsToUpdate = payload.items.filter((item: TenderItemInput) => item.id && existingIds.has(item.id));
      const itemsToDelete = [...existingIds].filter((id) => !incomingIds.has(id));

      if (itemsToInsert.length > 0) {
        const insertPayload = itemsToInsert.map((item: TenderItemInput) => ({
          tender_id: tenderId,
          codigo_unspsc: toNullableString(item.codigo_unspsc ?? null),
          descripcion: item.descripcion,
          unidad: item.unidad,
          cantidad: item.cantidad,
          precio_unitario: item.precio_unitario,
          impuestos: item.impuestos ?? 0,
          notas: toNullableString(item.notas ?? null),
        }));

        const { error: insertError } = await supabase.from("tender_items").insert(insertPayload);

        if (insertError) {
          console.error("[PUT /api/tenders/:id] Error inserting items:", insertError);
          return NextResponse.json({ error: "No se pudieron agregar nuevos ítems." }, { status: 500 });
        }

        changeLogs.push({
          tipo_evento: "item_added",
          detalle_json: { cantidad: insertPayload.length },
        });
      }

      if (itemsToUpdate.length > 0) {
        const updatePayload = itemsToUpdate.map((item: TenderItemInput) => {
          const parsed = tenderItemSchema.safeParse(item);
          if (!parsed.success) {
            throw parsed.error;
          }

          return {
            id: item.id,
            tender_id: tenderId,
            codigo_unspsc: toNullableString(item.codigo_unspsc ?? null),
            descripcion: item.descripcion,
            unidad: item.unidad,
            cantidad: item.cantidad,
            precio_unitario: item.precio_unitario,
            impuestos: item.impuestos ?? 0,
            notas: toNullableString(item.notas ?? null),
          };
        });

        const { error: updateItemsError } = await supabase
          .from("tender_items")
          .upsert(updatePayload, { onConflict: "id" });

        if (updateItemsError) {
          console.error("[PUT /api/tenders/:id] Error updating items:", updateItemsError);
          return NextResponse.json({ error: "No se pudieron actualizar los ítems." }, { status: 500 });
        }

        changeLogs.push({
          tipo_evento: "item_updated",
          detalle_json: { cantidad: updatePayload.length },
        });
      }

      if (itemsToDelete.length > 0) {
        const { error: deleteError } = await supabase.from("tender_items").delete().in("id", itemsToDelete);

        if (deleteError) {
          console.error("[PUT /api/tenders/:id] Error deleting items:", deleteError);
          return NextResponse.json({ error: "No se pudieron eliminar los ítems seleccionados." }, { status: 500 });
        }

        changeLogs.push({
          tipo_evento: "item_removed",
          detalle_json: { cantidad: itemsToDelete.length },
        });
      }
    }

    if (
      Object.prototype.hasOwnProperty.call(updates, "institucion_id") &&
      updates.institucion_id !== currentTender.institucion_id
    ) {
      changeLogs.push({
        tipo_evento: "updated",
        detalle_json: {
          cambio: "institucion",
          anterior: currentTender.institucion_id,
          nuevo: updates.institucion_id,
        },
      });
    }

    if (Object.keys(updates).length > 0 && !updates.estado) {
      changeLogs.push({
        tipo_evento: "updated",
        detalle_json: updates,
      });
    }

    if (updates.estado) {
      changeLogs.push({
        tipo_evento: "state_changed",
        detalle_json: {
          anterior: currentTender.estado,
          nuevo: estadoFinal,
        },
      });
    }

    if (changeLogs.length > 0) {
      const timelineRecords = changeLogs.map((log) => ({
        tender_id: tenderId,
        actor_user_id: user.id,
        tipo_evento: log.tipo_evento,
        detalle_json: log.detalle_json,
      }));

      const { error: timelineError } = await supabase.from("timeline_log").insert(timelineRecords);

      if (timelineError) {
        console.error("[PUT /api/tenders/:id] Error inserting timeline logs:", timelineError);
      }
    }

    const { data: updatedTender, error: finalFetchError } = await supabase
      .from("tenders")
      .select("*, org_institutions(*), tender_items(*), timeline_log(*)")
      .eq("id", tenderId)
      .single();

    if (finalFetchError || !updatedTender) {
      console.error("[PUT /api/tenders/:id] Error fetching updated tender:", finalFetchError);
      return NextResponse.json(
        { error: "Licitación actualizada, pero no se pudo obtener el detalle completo." },
        { status: 200 },
      );
    }

    return NextResponse.json({ data: updatedTender });
  } catch (error) {
    const issues = buildIssueResponse(error);
    if (issues) {
      return NextResponse.json({ error: "Datos inválidos", issues }, { status: 422 });
    }

    console.error("[PUT /api/tenders/:id] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ tenderId: string }> }) {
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
      .select("estado")
      .eq("id", tenderId)
      .eq("org_id", orgId)
      .single();

    if (fetchError || !tender) {
      if (fetchError?.code === "PGRST116") {
        return NextResponse.json({ error: "Licitación no encontrada." }, { status: 404 });
      }

      console.error("[DELETE /api/tenders/:id] Error fetching tender:", fetchError);
      return NextResponse.json({ error: "Error al obtener la licitación." }, { status: 500 });
    }

    if (!isEditableState(tender.estado)) {
      return NextResponse.json(
        { error: "Solo se pueden eliminar licitaciones en borrador o en preparación." },
        { status: 409 },
      );
    }

    const { error: deleteError } = await supabase
      .from("tenders")
      .delete()
      .eq("id", tenderId)
      .eq("org_id", orgId);

    if (deleteError) {
      console.error("[DELETE /api/tenders/:id] Error deleting tender:", deleteError);
      return NextResponse.json({ error: "No se pudo eliminar la licitación." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/tenders/:id] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}
