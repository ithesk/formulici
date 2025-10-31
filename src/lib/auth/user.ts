import type { Empresa, Perfil, UsuarioEmpresa } from "@/types/database";
import { createClient } from "@/lib/supabase/server";

/**
 * Obtiene el perfil completo del usuario actual con su empresa
 */
export async function getCurrentUserProfile(): Promise<
  (Perfil & { empresa?: Empresa }) | null
> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: perfil } = await supabase
    .from("perfiles")
    .select(
      `
      *,
      empresa:empresas(*)
    `
    )
    .eq("id", user.id)
    .single();

  return perfil;
}

/**
 * Obtiene las empresas a las que pertenece el usuario
 */
export async function getUserCompanies(
  userId: string
): Promise<(UsuarioEmpresa & { empresa: Empresa })[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("usuarios_empresa")
    .select(
      `
      *,
      empresa:empresas(*)
    `
    )
    .eq("usuario_id", userId)
    .eq("activo", true);

  return data || [];
}

/**
 * Obtiene el rol del usuario en una empresa específica
 */
export async function getUserRoleInCompany(
  userId: string,
  empresaId: string
) {
  const supabase = await createClient();

  const { data } = await supabase
    .from("usuarios_empresa")
    .select("rol")
    .eq("usuario_id", userId)
    .eq("empresa_id", empresaId)
    .eq("activo", true)
    .single();

  return data?.rol || null;
}

/**
 * Verifica si el usuario pertenece a una empresa
 */
export async function isUserInCompany(
  userId: string,
  empresaId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("usuarios_empresa")
    .select("id")
    .eq("usuario_id", userId)
    .eq("empresa_id", empresaId)
    .eq("activo", true)
    .single();

  return !!data;
}

/**
 * Obtiene todos los usuarios de una empresa
 */
export async function getCompanyUsers(
  empresaId: string
): Promise<(UsuarioEmpresa & { perfil: Perfil })[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("usuarios_empresa")
    .select(
      `
      *,
      perfil:perfiles(*)
    `
    )
    .eq("empresa_id", empresaId)
    .eq("activo", true)
    .order("created_at", { ascending: false });

  return data || [];
}

/**
 * Actualiza el último acceso del usuario
 */
export async function updateLastAccess(userId: string): Promise<void> {
  const supabase = await createClient();

  await supabase
    .from("perfiles")
    .update({ ultimo_acceso: new Date().toISOString() })
    .eq("id", userId);
}
