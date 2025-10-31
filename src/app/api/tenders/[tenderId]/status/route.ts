import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import { isValidStatusTransition } from "@/lib/utils/tenders";
import { updateTenderStatusSchema } from "@/lib/validations/tender";
import type { TenderEstado } from "@/types/database";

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
    const { data: tender, error: fetchError } = await supabase
      .from("tenders")
      .select("id, estado, org_id")
      .eq("id", tenderId)
      .eq("org_id", orgId)
      .single();

    if (fetchError || !tender) {
      if (fetchError?.code === "PGRST116") {
        return NextResponse.json({ error: "Licitación no encontrada." }, { status: 404 });
      }

      console.error("[PUT /api/tenders/:id/status] Error fetching tender:", fetchError);
      return NextResponse.json({ error: "Error al obtener la licitación." }, { status: 500 });
    }

    const json = await request.json();
    const parsed = updateTenderStatusSchema.safeParse({ ...json, id: tenderId });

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

    const { estado, detalle } = parsed.data;

    if (!isValidStatusTransition(tender.estado as TenderEstado, estado)) {
      return NextResponse.json(
        {
          error: `Transición de estado inválida: ${tender.estado} → ${estado}`,
        },
        { status: 409 },
      );
    }

    if (estado === "presentada") {
      const { count, error: countError } = await supabase
        .from("tender_items")
        .select("*", { count: "exact", head: true })
        .eq("tender_id", tenderId);

      if (countError) {
        console.error("[PUT /api/tenders/:id/status] Error counting items:", countError);
        return NextResponse.json({ error: "No se pudo validar los ítems de la licitación." }, { status: 500 });
      }

      if (!count || count === 0) {
        return NextResponse.json(
          { error: "La licitación debe tener al menos un ítem antes de marcarla como presentada." },
          { status: 409 },
        );
      }
    }

    const updates: Record<string, unknown> = { estado };
    if (estado === "presentada") {
      updates.presentacion_fecha = new Date().toISOString();
    } else if (estado === "adjudicada") {
      updates.adjudicacion_fecha = new Date().toISOString();
    } else if (estado === "cancelada") {
      updates.cancelacion_fecha = new Date().toISOString();
    }

    const { error: updateError } = await supabase.from("tenders").update(updates).eq("id", tenderId);

    if (updateError) {
      console.error("[PUT /api/tenders/:id/status] Error updating status:", updateError);
      return NextResponse.json({ error: "No se pudo actualizar el estado de la licitación." }, { status: 500 });
    }

    const { error: timelineError } = await supabase.from("timeline_log").insert({
      tender_id: tenderId,
      actor_user_id: user.id,
      tipo_evento: "state_changed",
      detalle_json: {
        anterior: tender.estado,
        nuevo: estado,
        detalle: detalle ?? null,
      },
    });

    if (timelineError) {
      console.error("[PUT /api/tenders/:id/status] Error inserting timeline log:", timelineError);
    }

    const { data: refreshedTender, error: finalError } = await supabase
      .from("tenders")
      .select("*, org_institutions(*), tender_items(*), timeline_log(*)")
      .eq("id", tenderId)
      .single();

    if (finalError || !refreshedTender) {
      console.error("[PUT /api/tenders/:id/status] Error fetching updated tender:", finalError);
      return NextResponse.json(
        { error: "Estado actualizado, pero no se pudo obtener el detalle completo." },
        { status: 200 },
      );
    }

    return NextResponse.json({ data: refreshedTender });
  } catch (error) {
    console.error("[PUT /api/tenders/:id/status] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}
