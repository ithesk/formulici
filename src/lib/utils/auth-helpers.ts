/**
 * Authentication and authorization helper functions for API routes
 */

import type { SupabaseClient } from "@supabase/supabase-js";

type Client = SupabaseClient;

/**
 * Gets the empresa_id (company ID) associated with a user.
 *
 * This function uses the get_current_company RPC to resolve the user's company.
 * The RPC is preferred because it runs with SECURITY DEFINER privileges,
 * bypassing RLS policies that may prevent direct table access on the server side.
 *
 * Falls back to direct table queries if RPC fails (though this is unlikely).
 *
 * @param supabase - Supabase client instance
 * @param userId - The user's ID (from auth.uid())
 * @returns The empresa_id if found, null otherwise
 */
export async function getUserEmpresaId(
  supabase: Client,
  userId: string
): Promise<string | null> {
  console.log(`[getUserEmpresaId] Resolving empresa_id for user: ${userId}`);

  // Primary approach: Use the RPC function (bypasses RLS with SECURITY DEFINER)
  try {
    console.log("[getUserEmpresaId] Attempting get_current_company RPC");
    const { data: rpcData, error: rpcError } = await supabase.rpc("get_current_company");

    if (rpcError) {
      console.error("[getUserEmpresaId] RPC error:", rpcError);
    } else if (rpcData) {
      // RPC returns an array with one object or a single object
      const company = Array.isArray(rpcData) ? rpcData[0] : rpcData;

      if (company && typeof company === "object" && "id" in company) {
        const empresaId = (company as { id: string }).id;
        console.log(`[getUserEmpresaId] ✅ RPC resolved empresa_id: ${empresaId}`);
        return empresaId;
      } else {
        console.log("[getUserEmpresaId] RPC returned data but no valid company object");
      }
    } else {
      console.log("[getUserEmpresaId] RPC returned null/undefined");
    }
  } catch (rpcException) {
    console.error("[getUserEmpresaId] Exception calling RPC:", rpcException);
  }

  // Fallback: Direct table queries (may fail due to RLS)
  console.log("[getUserEmpresaId] ⚠️ Falling back to direct table queries");

  // First, try to get empresa_id from perfiles table
  const { data: perfil, error: perfilError } = await supabase
    .from("perfiles")
    .select("empresa_id")
    .eq("id", userId)
    .maybeSingle();

  if (perfilError) {
    console.error("[getUserEmpresaId] Error checking perfiles:", perfilError);
  } else {
    console.log("[getUserEmpresaId] perfiles query result:", perfil);
  }

  let empresaId = perfil?.empresa_id ?? null;

  // If not found in perfiles, check usuarios_empresa table
  if (!empresaId) {
    console.log("[getUserEmpresaId] No empresa_id in perfiles, checking usuarios_empresa");
    const { data: usuarioEmpresa, error: usuarioEmpresaError } = await supabase
      .from("usuarios_empresa")
      .select("empresa_id")
      .eq("usuario_id", userId)
      .eq("activo", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (usuarioEmpresaError) {
      console.error("[getUserEmpresaId] Error checking usuarios_empresa:", usuarioEmpresaError);
    } else {
      console.log("[getUserEmpresaId] usuarios_empresa query result:", usuarioEmpresa);
    }

    empresaId = usuarioEmpresa?.empresa_id ?? null;
  }

  if (empresaId) {
    console.log(`[getUserEmpresaId] ✅ Fallback resolved empresa_id: ${empresaId}`);
  } else {
    console.error("[getUserEmpresaId] ❌ Failed to resolve empresa_id through all methods");
  }

  return empresaId;
}

/**
 * Verifies that a user has access to a specific organization/company.
 *
 * @param supabase - Supabase client instance
 * @param userId - The user's ID (from auth.uid())
 * @param orgId - The organization/company ID to verify access for
 * @returns Object with { hasAccess: boolean, userEmpresaId: string | null }
 */
export async function verifyUserOrgAccess(
  supabase: Client,
  userId: string,
  orgId: string
): Promise<{ hasAccess: boolean; userEmpresaId: string | null }> {
  const userEmpresaId = await getUserEmpresaId(supabase, userId);

  return {
    hasAccess: userEmpresaId === orgId,
    userEmpresaId,
  };
}
