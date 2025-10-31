import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await params;

  if (!orgId) {
    return NextResponse.json({ error: "orgId requerido" }, { status: 400 });
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("empresa_id")
    .eq("id", user.id)
    .single();

  if (!perfil || perfil.empresa_id !== orgId) {
    return NextResponse.json({ error: "Sin permisos para esta empresa" }, { status: 403 });
  }

  const { data: assets, error } = await supabase
    .from("sign_assets")
    .select("*")
    .eq("org_id", orgId)
    .order("tipo");

  if (error) {
    return NextResponse.json({ error: "Error obteniendo assets", details: error.message }, { status: 500 });
  }

  return NextResponse.json({ data: assets ?? [] });
}
