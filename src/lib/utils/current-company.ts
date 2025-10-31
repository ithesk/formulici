import type { SupabaseClient } from "@supabase/supabase-js";

type Client = SupabaseClient;

export type CurrentCompany = {
  id: string;
  nombre_empresa: string | null;
  branding_completed: boolean | null;
};

function extractFromRpc(data: unknown): CurrentCompany | null {
  if (!data) {
    return null;
  }

  if (Array.isArray(data)) {
    const first = data[0];
    if (first && typeof first === "object" && "id" in first) {
      const record = first as Record<string, unknown>;
      return {
        id: record.id as string,
        nombre_empresa: (record.nombre_empresa as string) ?? null,
        branding_completed: (record.branding_completed as boolean) ?? null,
      };
    }
    return null;
  }

  if (typeof data === "object" && "id" in data) {
    const record = data as Record<string, unknown>;
    return {
      id: record.id as string,
      nombre_empresa: (record.nombre_empresa as string) ?? null,
      branding_completed: (record.branding_completed as boolean) ?? null,
    };
  }

  return null;
}

export async function fetchCurrentCompany(
  supabase: Client,
  userId: string
): Promise<CurrentCompany | null> {
  try {
    console.log("[fetchCurrentCompany] Calling get_current_company RPC");
    const { data: rpcData, error: rpcError } = await supabase.rpc("get_current_company");

    if (!rpcError) {
      const company = extractFromRpc(rpcData);
      if (company) {
        console.log("[fetchCurrentCompany] RPC returned company:", company);
        return company;
      }
    }

    if (rpcError) {
      console.warn("[fetchCurrentCompany] RPC get_current_company error:", rpcError);
    } else {
      console.log("[fetchCurrentCompany] RPC returned empty payload, using fallback");
    }
  } catch (rpcException) {
    console.warn("[fetchCurrentCompany] Exception calling RPC, using fallback:", rpcException);
  }

  // Fallback: usar tablas directas
  console.log("[fetchCurrentCompany] Checking perfiles table");
  const { data: perfil, error: perfilError } = await supabase
    .from("perfiles")
    .select("empresa_id")
    .eq("id", userId)
    .maybeSingle();

  if (perfilError) {
    console.warn("Error al consultar perfil del usuario:", perfilError);
  }

  let empresaId = perfil?.empresa_id ?? null;

  if (!empresaId) {
    console.log("[fetchCurrentCompany] perfiles without empresa_id, checking usuarios_empresa");
    const { data: relacion, error: relacionError } = await supabase
      .from("usuarios_empresa")
      .select("empresa_id")
      .eq("usuario_id", userId)
      .eq("activo", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (relacionError) {
      console.warn("Error al consultar usuarios_empresa:", relacionError);
    }

    empresaId = relacion?.empresa_id ?? null;
  }

  if (!empresaId) {
    console.log("[fetchCurrentCompany] No empresa associated to user");
    return null;
  }

  console.log("[fetchCurrentCompany] Fetching empresa by id:", empresaId);
  const { data: empresa, error: empresaError } = await supabase
    .from("empresas")
    .select("id, nombre_empresa, branding_completed")
    .eq("id", empresaId)
    .maybeSingle();

  if (empresaError) {
    console.warn("Error al consultar empresa:", empresaError);
  }

  if (!empresa) {
    return null;
  }

  return {
    id: empresa.id,
    nombre_empresa: empresa.nombre_empresa,
    branding_completed: empresa.branding_completed,
  };
}
