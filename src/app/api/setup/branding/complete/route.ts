import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";

export async function POST(request: NextRequest) {
  const { orgId } = await request.json();

  if (!orgId || typeof orgId !== "string") {
    return NextResponse.json({ error: "orgId es requerido" }, { status: 400 });
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  // Verificar que el usuario pertenece a la empresa
  const userEmpresaId = await getUserEmpresaId(supabase, user.id);

  if (!userEmpresaId || userEmpresaId !== orgId) {
    return NextResponse.json({ error: "Sin permisos" }, { status: 403 });
  }

  const { count, error: countError } = await supabase
    .from("sign_assets")
    .select("id", { count: "exact", head: true })
    .eq("org_id", orgId);

  if (countError) {
    return NextResponse.json(
      { error: "No se pudo validar los assets", details: countError.message },
      { status: 500 }
    );
  }

  if ((count ?? 0) < 3) {
    return NextResponse.json(
      { error: "Debes cargar logo, firma y sello antes de continuar." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("empresas")
    .update({ branding_completed: true })
    .eq("id", orgId);

  if (error) {
    return NextResponse.json(
      { error: "No se pudo actualizar la empresa", details: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
