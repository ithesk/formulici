/**
 * Utilidades para gestionar invitaciones y solicitudes de acceso
 */

import { createClient } from "@/lib/supabase/client";

export interface InvitacionResult {
  success: boolean;
  token?: string;
  url?: string;
  error?: string;
}

export interface SolicitudResult {
  success: boolean;
  solicitudId?: string;
  error?: string;
}

/**
 * Crea una invitación para que un usuario se una a una empresa
 * Solo puede ser ejecutado por owners/admins de la empresa
 */
export async function crearInvitacion(
  empresaId: string,
  email: string,
  rol: "owner" | "admin" | "analista" | "viewer",
  diasExpiracion: number = 7
): Promise<InvitacionResult> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase.rpc("crear_invitacion", {
      p_empresa_id: empresaId,
      p_email: email,
      p_rol: rol,
      p_dias_expiracion: diasExpiracion,
    });

    if (error) {
      console.error("Error creando invitación:", error);
      return {
        success: false,
        error: error.message,
      };
    }

    if (!data || data.length === 0) {
      return {
        success: false,
        error: "No se pudo generar la invitación",
      };
    }

    const result = data[0];
    return {
      success: true,
      token: result.token,
      url: result.url,
    };
  } catch (error) {
    console.error("Error inesperado:", error);
    return {
      success: false,
      error: "Ocurrió un error inesperado al crear la invitación",
    };
  }
}

/**
 * Obtiene todas las invitaciones de una empresa
 */
export async function obtenerInvitacionesEmpresa(empresaId: string) {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("invitaciones")
      .select("*, perfiles:invitado_por(nombre_completo, email)")
      .eq("empresa_id", empresaId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error obteniendo invitaciones:", error);
      return { success: false, error: error.message, invitaciones: [] };
    }

    return { success: true, invitaciones: data };
  } catch (error) {
    console.error("Error inesperado:", error);
    return {
      success: false,
      error: "Ocurrió un error inesperado",
      invitaciones: [],
    };
  }
}

/**
 * Cancela/revoca una invitación
 */
export async function cancelarInvitacion(invitacionId: string) {
  const supabase = createClient();

  try {
    const { error } = await supabase
      .from("invitaciones")
      .update({ estado: "expirada" })
      .eq("id", invitacionId);

    if (error) {
      console.error("Error cancelando invitación:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("Error inesperado:", error);
    return { success: false, error: "Ocurrió un error inesperado" };
  }
}

/**
 * Reenvía una invitación (genera nuevo token y extiende expiración)
 */
export async function reenviarInvitacion(
  empresaId: string,
  email: string,
  rol: "owner" | "admin" | "analista" | "viewer",
  diasExpiracion: number = 7
): Promise<InvitacionResult> {
  // Simplemente crea una nueva invitación que sobrescribirá la anterior
  return crearInvitacion(empresaId, email, rol, diasExpiracion);
}

/**
 * Obtiene todas las solicitudes de acceso pendientes para una empresa
 */
export async function obtenerSolicitudesPendientes(empresaId: string) {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("solicitudes_acceso")
      .select("*, perfiles(nombre_completo, email, telefono)")
      .eq("empresa_id", empresaId)
      .eq("estado", "pendiente")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error obteniendo solicitudes:", error);
      return { success: false, error: error.message, solicitudes: [] };
    }

    return { success: true, solicitudes: data };
  } catch (error) {
    console.error("Error inesperado:", error);
    return {
      success: false,
      error: "Ocurrió un error inesperado",
      solicitudes: [],
    };
  }
}

/**
 * Aprueba una solicitud de acceso
 */
export async function aprobarSolicitud(
  solicitudId: string,
  rolAsignado: "owner" | "admin" | "analista" | "viewer"
) {
  const supabase = createClient();

  try {
    const { data, error } = await supabase.rpc("aprobar_solicitud_acceso", {
      p_solicitud_id: solicitudId,
      p_rol_asignado: rolAsignado,
    });

    if (error) {
      console.error("Error aprobando solicitud:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("Error inesperado:", error);
    return { success: false, error: "Ocurrió un error inesperado" };
  }
}

/**
 * Rechaza una solicitud de acceso
 */
export async function rechazarSolicitud(solicitudId: string) {
  const supabase = createClient();

  try {
    const { error } = await supabase
      .from("solicitudes_acceso")
      .update({ estado: "rechazada" })
      .eq("id", solicitudId);

    if (error) {
      console.error("Error rechazando solicitud:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("Error inesperado:", error);
    return { success: false, error: "Ocurrió un error inesperado" };
  }
}

/**
 * Obtiene el historial de solicitudes de un usuario
 */
export async function obtenerMisSolicitudes() {
  const supabase = createClient();

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "No autenticado", solicitudes: [] };
    }

    const { data, error } = await supabase
      .from("solicitudes_acceso")
      .select("*, empresas(nombre_empresa, rnc)")
      .eq("usuario_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error obteniendo solicitudes:", error);
      return { success: false, error: error.message, solicitudes: [] };
    }

    return { success: true, solicitudes: data };
  } catch (error) {
    console.error("Error inesperado:", error);
    return {
      success: false,
      error: "Ocurrió un error inesperado",
      solicitudes: [],
    };
  }
}

/**
 * Valida un token de invitación
 */
export async function validarTokenInvitacion(token: string) {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("invitaciones")
      .select("*, empresas(nombre_empresa, rnc)")
      .eq("token", token)
      .eq("estado", "pendiente")
      .single();

    if (error) {
      return {
        success: false,
        error: "Invitación no válida o expirada",
        invitacion: null,
      };
    }

    // Verificar expiración
    if (data.fecha_expiracion && new Date(data.fecha_expiracion) < new Date()) {
      return {
        success: false,
        error: "Esta invitación ha expirado",
        invitacion: null,
      };
    }

    return { success: true, invitacion: data };
  } catch (error) {
    console.error("Error validando token:", error);
    return {
      success: false,
      error: "Ocurrió un error inesperado",
      invitacion: null,
    };
  }
}

/**
 * Busca una empresa por RNC
 */
export async function buscarEmpresaPorRNC(rnc: string) {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("empresas")
      .select("id, nombre_empresa, rnc")
      .eq("rnc", rnc)
      .single();

    if (error) {
      return { success: false, error: "Empresa no encontrada", empresa: null };
    }

    return { success: true, empresa: data };
  } catch (error) {
    console.error("Error buscando empresa:", error);
    return {
      success: false,
      error: "Ocurrió un error inesperado",
      empresa: null,
    };
  }
}
