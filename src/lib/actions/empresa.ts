"use server";

import { revalidatePath } from "next/cache";

import type { EmpresaInput } from "@/lib/validations/auth";
import { createClient } from "@/lib/supabase/server";
import type { Empresa } from "@/types/database";

/**
 * Crea una nueva empresa y asigna al usuario como Dueño
 */
export async function createEmpresa(
  data: EmpresaInput
): Promise<{ empresa?: Empresa; error?: string }> {
  try {
    const supabase = await createClient();

    // Obtener el usuario actual
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: "Usuario no autenticado" };
    }

    // Crear la empresa
    const { data: empresaData, error: empresaError } = await supabase
      .from("empresas")
      .insert({
        nombre_empresa: data.nombre_empresa,
        rnc: data.rnc,
        tipo_empresa: data.tipo_empresa,
        representante_legal: data.representante_legal,
        cedula_representante: data.cedula_representante,
        direccion_empresa: data.direccion_empresa,
        correo_empresa: data.correo_empresa,
        telefono_empresa: data.telefono_empresa,
        pagina_web: data.pagina_web || null,
      })
      .select()
      .single();

    if (empresaError) {
      console.error("Error creando empresa:", empresaError);
      return { error: empresaError.message };
    }

    // Actualizar el perfil del usuario con el ID de la empresa
    const { error: perfilError } = await supabase
      .from("perfiles")
      .update({ empresa_id: empresaData.id })
      .eq("id", user.id);

    if (perfilError) {
      console.error("Error actualizando perfil:", perfilError);
      return { error: perfilError.message };
    }

    // Crear la relación usuario-empresa
    const { error: relacionError } = await supabase
      .from("usuarios_empresa")
      .insert({
        usuario_id: user.id,
        empresa_id: empresaData.id,
        rol: "Dueño",
        activo: true,
      });

    if (relacionError) {
      console.error("Error creando relación usuario-empresa:", relacionError);
      return { error: relacionError.message };
    }

    revalidatePath("/");
    return { empresa: empresaData };
  } catch (error) {
    console.error("Error inesperado:", error);
    return { error: "Error inesperado al crear la empresa" };
  }
}

/**
 * Actualiza los datos de una empresa
 */
export async function updateEmpresa(
  empresaId: string,
  data: Partial<EmpresaInput>
): Promise<{ empresa?: Empresa; error?: string }> {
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
      return { error: "No tienes permisos para actualizar esta empresa" };
    }

    // Actualizar la empresa
    const { data: empresaData, error: empresaError } = await supabase
      .from("empresas")
      .update(data)
      .eq("id", empresaId)
      .select()
      .single();

    if (empresaError) {
      console.error("Error actualizando empresa:", empresaError);
      return { error: empresaError.message };
    }

    revalidatePath("/");
    return { empresa: empresaData };
  } catch (error) {
    console.error("Error inesperado:", error);
    return { error: "Error inesperado al actualizar la empresa" };
  }
}

/**
 * Obtiene los datos de una empresa
 */
export async function getEmpresa(
  empresaId: string
): Promise<{ empresa?: Empresa; error?: string }> {
  try {
    const supabase = await createClient();

    const { data: empresaData, error: empresaError } = await supabase
      .from("empresas")
      .select("*")
      .eq("id", empresaId)
      .single();

    if (empresaError) {
      console.error("Error obteniendo empresa:", empresaError);
      return { error: empresaError.message };
    }

    return { empresa: empresaData };
  } catch (error) {
    console.error("Error inesperado:", error);
    return { error: "Error inesperado al obtener la empresa" };
  }
}
