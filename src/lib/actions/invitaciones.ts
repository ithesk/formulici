"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import type { Invitacion, RolUsuario } from "@/types/database";

/**
 * Crea una invitación para un nuevo usuario
 */
export async function createInvitacion(
  empresaId: string,
  email: string,
  rol: RolUsuario
): Promise<{ invitacion?: Invitacion; error?: string }> {
  try {
    const supabase = await createClient();

    // Obtener el usuario actual
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: "Usuario no autenticado" };
    }

    // Verificar que el usuario tiene permisos (Dueño o Admin)
    const { data: usuarioEmpresa } = await supabase
      .from("usuarios_empresa")
      .select("rol")
      .eq("usuario_id", user.id)
      .eq("empresa_id", empresaId)
      .eq("activo", true)
      .single();

    if (!usuarioEmpresa || !["Dueño", "Admin"].includes(usuarioEmpresa.rol)) {
      return {
        error: "No tienes permisos para invitar usuarios a esta empresa",
      };
    }

    // Verificar que el email no esté ya registrado en la empresa
    const { data: perfilExistente } = await supabase
      .from("perfiles")
      .select("id")
      .eq("id", user.id)
      .single();

    if (perfilExistente) {
      const { data: yaEnEmpresa } = await supabase
        .from("usuarios_empresa")
        .select("id")
        .eq("usuario_id", perfilExistente.id)
        .eq("empresa_id", empresaId)
        .single();

      if (yaEnEmpresa) {
        return { error: "Este usuario ya pertenece a la empresa" };
      }
    }

    // Generar token único
    const token = crypto.randomUUID();

    // Fecha de expiración (7 días)
    const fechaExpiracion = new Date();
    fechaExpiracion.setDate(fechaExpiracion.getDate() + 7);

    // Crear la invitación
    const { data: invitacionData, error: invitacionError } = await supabase
      .from("invitaciones")
      .insert({
        empresa_id: empresaId,
        email,
        rol,
        token,
        invitado_por: user.id,
        fecha_expiracion: fechaExpiracion.toISOString(),
      })
      .select()
      .single();

    if (invitacionError) {
      console.error("Error creando invitación:", invitacionError);
      return { error: invitacionError.message };
    }

    // Aquí podrías enviar un email con el link de invitación
    // await sendInvitationEmail(email, token);

    revalidatePath("/");
    return { invitacion: invitacionData };
  } catch (error) {
    console.error("Error inesperado:", error);
    return { error: "Error inesperado al crear la invitación" };
  }
}

/**
 * Acepta una invitación y añade al usuario a la empresa
 */
export async function acceptInvitacion(
  token: string
): Promise<{ success?: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    // Obtener el usuario actual
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: "Usuario no autenticado" };
    }

    // Obtener la invitación
    const { data: invitacion, error: invitacionError } = await supabase
      .from("invitaciones")
      .select("*")
      .eq("token", token)
      .eq("aceptada", false)
      .single();

    if (invitacionError || !invitacion) {
      return { error: "Invitación no válida o expirada" };
    }

    // Verificar que la invitación no ha expirado
    if (new Date(invitacion.fecha_expiracion) < new Date()) {
      return { error: "Esta invitación ha expirado" };
    }

    // Verificar que el email coincide
    const { data: userData } = await supabase.auth.getUser();
    if (userData.user?.email !== invitacion.email) {
      return {
        error: "Esta invitación fue enviada a otro correo electrónico",
      };
    }

    // Crear la relación usuario-empresa
    const { error: relacionError } = await supabase
      .from("usuarios_empresa")
      .insert({
        usuario_id: user.id,
        empresa_id: invitacion.empresa_id,
        rol: invitacion.rol,
        activo: true,
      });

    if (relacionError) {
      console.error("Error creando relación usuario-empresa:", relacionError);
      return { error: relacionError.message };
    }

    // Marcar la invitación como aceptada
    const { error: updateError } = await supabase
      .from("invitaciones")
      .update({ aceptada: true })
      .eq("id", invitacion.id);

    if (updateError) {
      console.error("Error actualizando invitación:", updateError);
    }

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Error inesperado:", error);
    return { error: "Error inesperado al aceptar la invitación" };
  }
}

/**
 * Obtiene las invitaciones pendientes de una empresa
 */
export async function getInvitacionesPendientes(
  empresaId: string
): Promise<{ invitaciones?: Invitacion[]; error?: string }> {
  try {
    const supabase = await createClient();

    const { data: invitaciones, error: invitacionesError } = await supabase
      .from("invitaciones")
      .select("*")
      .eq("empresa_id", empresaId)
      .eq("aceptada", false)
      .gte("fecha_expiracion", new Date().toISOString())
      .order("created_at", { ascending: false });

    if (invitacionesError) {
      console.error("Error obteniendo invitaciones:", invitacionesError);
      return { error: invitacionesError.message };
    }

    return { invitaciones: invitaciones || [] };
  } catch (error) {
    console.error("Error inesperado:", error);
    return { error: "Error inesperado al obtener las invitaciones" };
  }
}
