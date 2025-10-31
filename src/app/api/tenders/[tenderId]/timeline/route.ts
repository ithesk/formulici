import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";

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

    const { data: tender, error: tenderError } = await supabase
      .from("tenders")
      .select("id")
      .eq("id", tenderId)
      .eq("org_id", orgId)
      .single();

    if (tenderError || !tender) {
      if (tenderError?.code === "PGRST116") {
        return NextResponse.json({ error: "Licitación no encontrada." }, { status: 404 });
      }

      console.error("[GET /api/tenders/:id/timeline] Error fetching tender:", tenderError);
      return NextResponse.json({ error: "Error al obtener la licitación." }, { status: 500 });
    }

    const { data: timeline, error: timelineError } = await supabase
      .from("timeline_log")
      .select("*")
      .eq("tender_id", tenderId)
      .order("created_at", { ascending: false });

    if (timelineError) {
      console.error("[GET /api/tenders/:id/timeline] Error fetching timeline:", timelineError);
      return NextResponse.json({ error: "No se pudo obtener la bitácora." }, { status: 500 });
    }

    return NextResponse.json({ data: timeline ?? [] });
  } catch (error) {
    console.error("[GET /api/tenders/:id/timeline] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}
