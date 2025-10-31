import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";

const BUCKET_NAME = "sign-assets";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ assetId: string }> }
) {
  const { assetId } = await params;
  if (!assetId) {
    return NextResponse.json({ error: "Asset ID requerido" }, { status: 400 });
  }

  const payload = await request.json();
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { data: asset, error: assetError } = await supabase
    .from("sign_assets")
    .select("id, org_id")
    .eq("id", assetId)
    .single();

  if (assetError || !asset) {
    return NextResponse.json({ error: "Asset no encontrado" }, { status: 404 });
  }

  // Verificar que el usuario pertenece a la empresa del asset
  const userEmpresaId = await getUserEmpresaId(supabase, user.id);

  if (!userEmpresaId || userEmpresaId !== asset.org_id) {
    return NextResponse.json({ error: "Sin permisos para modificar este asset" }, { status: 403 });
  }

  const updatePayload: Record<string, unknown> = {};

  if (typeof payload.ancho_mm === "number") {
    updatePayload.ancho_mm = payload.ancho_mm;
  }

  if (typeof payload.alto_mm === "number") {
    updatePayload.alto_mm = payload.alto_mm;
  }

  if (typeof payload.opacidad === "number") {
    updatePayload.opacidad = Math.min(Math.max(payload.opacidad, 0), 1);
  }

  if (payload.posicion_por_plantilla !== undefined) {
    updatePayload.posicion_por_plantilla = payload.posicion_por_plantilla;
  }

  if (Object.keys(updatePayload).length === 0) {
    return NextResponse.json({ error: "No se proporcionaron campos para actualizar" }, { status: 400 });
  }

  const { data: updated, error: updateError } = await supabase
    .from("sign_assets")
    .update(updatePayload)
    .eq("id", assetId)
    .select()
    .single();

  if (updateError) {
    return NextResponse.json({ error: "Error al actualizar asset", details: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ data: updated });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ assetId: string }> }
) {
  const { assetId } = await params;
  if (!assetId) {
    return NextResponse.json({ error: "Asset ID requerido" }, { status: 400 });
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { data: asset, error: assetError } = await supabase
    .from("sign_assets")
    .select("id, org_id, storage_path")
    .eq("id", assetId)
    .single();

  if (assetError || !asset) {
    return NextResponse.json({ error: "Asset no encontrado" }, { status: 404 });
  }

  // Verificar que el usuario pertenece a la empresa del asset
  const userEmpresaId = await getUserEmpresaId(supabase, user.id);

  if (!userEmpresaId || userEmpresaId !== asset.org_id) {
    return NextResponse.json({ error: "Sin permisos para eliminar este asset" }, { status: 403 });
  }

  if (asset.storage_path) {
    await supabase.storage.from(BUCKET_NAME).remove([asset.storage_path]);
  }

  const { error: deleteError } = await supabase.from("sign_assets").delete().eq("id", assetId);

  if (deleteError) {
    return NextResponse.json({ error: "Error al eliminar asset", details: deleteError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
