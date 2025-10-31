import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import { toNullableString } from "@/lib/utils/tenders";
import { institutionNewSchema } from "@/lib/validations/tender";

export async function GET(request: NextRequest) {
  try {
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

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const limit = Number.parseInt(searchParams.get("limit") ?? "20", 10);

    let query = supabase
      .from("org_institutions")
      .select("*")
      .eq("org_id", orgId)
      .order("nombre", { ascending: true })
      .limit(Math.max(1, Math.min(limit, 100)));

    if (search) {
      query = query.ilike("nombre", `%${search}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error("[GET /api/institutions] Error fetching institutions:", error);
      return NextResponse.json({ error: "No se pudieron obtener las instituciones." }, { status: 500 });
    }

    return NextResponse.json({ data: data ?? [] });
  } catch (error) {
    console.error("[GET /api/institutions] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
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

    const json = await request.json();
    const parsed = institutionNewSchema.safeParse(json);

    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));

      return NextResponse.json({ error: "Datos inválidos", issues }, { status: 422 });
    }

    const payload = parsed.data;

    const { data: existing } = await supabase
      .from("org_institutions")
      .select("id")
      .eq("org_id", orgId)
      .ilike("nombre", payload.nombre.trim())
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: "Ya existe una institución con ese nombre." }, { status: 409 });
    }

    const { data: institution, error: insertError } = await supabase
      .from("org_institutions")
      .insert({
        org_id: orgId,
        nombre: payload.nombre.trim(),
        rnc: toNullableString(payload.rnc ?? null),
        direccion: toNullableString(payload.direccion ?? null),
        contacto_nombre: toNullableString(payload.contacto_nombre ?? null),
        contacto_telefono: toNullableString(payload.contacto_telefono ?? null),
        contacto_email: toNullableString(payload.contacto_email ?? null),
      })
      .select()
      .single();

    if (insertError || !institution) {
      console.error("[POST /api/institutions] Error inserting institution:", insertError);
      return NextResponse.json({ error: "No se pudo crear la institución." }, { status: 500 });
    }

    return NextResponse.json({ data: institution }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/institutions] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}
