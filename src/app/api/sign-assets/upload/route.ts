import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";

const MAX_FILE_SIZE_BYTES = 1 * 1024 * 1024; // 1MB
const ALLOWED_LOGO_TYPES = ["image/png", "image/jpeg", "image/svg+xml"];
const ALLOWED_SIGNATURE_TYPES = ["image/png", "image/svg+xml"];
const BUCKET_NAME = "sign-assets";
const DEFAULT_WIDTH_MM = 45;
const DEFAULT_HEIGHT_MM = 20;

function parseNumber(value: FormDataEntryValue | null, fallback: number) {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseOpacity(value: FormDataEntryValue | null) {
  if (!value) {
    return 1;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return 1;
  }

  return Math.min(Math.max(parsed, 0), 1);
}

function inferExtension(file: File) {
  const nameParts = file.name?.split(".") ?? [];
  if (nameParts.length > 1) {
    return nameParts.pop()!.toLowerCase();
  }

  switch (file.type) {
    case "image/png":
      return "png";
    case "image/svg+xml":
      return "svg";
    case "image/jpeg":
      return "jpg";
    default:
      return "bin";
  }
}

function validateMime(tipo: string, mime: string) {
  if (tipo === "logo") {
    return ALLOWED_LOGO_TYPES.includes(mime);
  }

  if (tipo === "firma" || tipo === "sello") {
    return ALLOWED_SIGNATURE_TYPES.includes(mime);
  }

  return false;
}

export async function POST(request: NextRequest) {
  try {
    console.log('[upload] ========== STEP 0: Starting upload request ==========');

    console.log('[upload] STEP 1: Reading form data...');
    const formData = await request.formData();
    console.log('[upload] STEP 1 ✅: Form data read successfully');

    const tipo = formData.get("tipo");
    const orgId = formData.get("orgId");
    const file = formData.get("file");
    const posicion = formData.get("posicion_por_plantilla");

    console.log('[upload] STEP 2: Validating form data...', {
      tipo,
      orgId,
      fileName: file instanceof File ? file.name : 'not a file',
      fileSize: file instanceof File ? file.size : 'N/A',
      fileType: file instanceof File ? file.type : 'N/A'
    });

    if (typeof tipo !== "string" || !["logo", "firma", "sello"].includes(tipo)) {
      console.error('[upload] ❌ Invalid tipo:', tipo);
      return NextResponse.json({ error: "Tipo de asset inválido" }, { status: 400 });
    }

    if (typeof orgId !== "string" || orgId.length === 0) {
      console.error('[upload] ❌ Invalid orgId:', orgId);
      return NextResponse.json({ error: "orgId es requerido" }, { status: 400 });
    }

    if (!(file instanceof File)) {
      console.error('[upload] ❌ File not found or invalid');
      return NextResponse.json({ error: "Archivo no encontrado" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      console.error('[upload] ❌ File too large:', file.size);
      return NextResponse.json({ error: "El archivo supera el máximo de 1MB" }, { status: 400 });
    }

    if (!validateMime(tipo, file.type)) {
      console.error('[upload] ❌ Invalid MIME type:', file.type);
      return NextResponse.json({ error: "Formato de archivo no permitido" }, { status: 400 });
    }

    console.log('[upload] STEP 2 ✅: Form data validated successfully');

    console.log('[upload] STEP 3: Creating Supabase client...');
    const supabase = await createClient();
    console.log('[upload] STEP 3 ✅: Supabase client created');

    console.log('[upload] STEP 4: Authenticating user...');
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      console.error("[upload] ❌ Auth error:", authError);
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    console.log(`[upload] STEP 4 ✅: User authenticated: ${user.id}, Requested orgId: ${orgId}`);

    console.log('[upload] STEP 5: Resolving user empresa_id...');
    const userEmpresaId = await getUserEmpresaId(supabase, user.id);

    if (!userEmpresaId) {
      console.error(`[upload] ❌ Failed to resolve empresa_id for user ${user.id}`);
      return NextResponse.json(
        {
          error: "No se pudo verificar el perfil del usuario. El usuario no tiene empresa asociada.",
          details: {
            userId: user.id,
            requestedOrgId: orgId,
            message: "El sistema no pudo encontrar una empresa asociada a este usuario. Por favor contacte a soporte."
          }
        },
        { status: 400 }
      );
    }

    console.log(`[upload] STEP 5 ✅: User empresa_id resolved: ${userEmpresaId}`);

    console.log('[upload] STEP 6: Verifying org access...');
    if (userEmpresaId !== orgId) {
      console.error(`[upload] ❌ User empresa_id (${userEmpresaId}) does not match requested orgId (${orgId})`);
      return NextResponse.json(
        {
          error: "El usuario no tiene acceso a esta empresa",
          details: `User empresa_id: ${userEmpresaId}, Requested orgId: ${orgId}`
        },
        { status: 403 }
      );
    }
    console.log('[upload] STEP 6 ✅: Org access verified');

    console.log('[upload] STEP 7: Checking for existing asset...');
    const { data: existingAsset, error: existingAssetError } = await supabase
      .from("sign_assets")
      .select("id, storage_path")
      .eq("org_id", orgId)
      .eq("tipo", tipo)
      .maybeSingle();

    if (existingAssetError) {
      console.error('[upload] ❌ Error checking existing asset:', existingAssetError);
      return NextResponse.json(
        {
          error: "Error al verificar asset existente",
          details: existingAssetError.message,
          code: existingAssetError.code,
          hint: existingAssetError.hint
        },
        { status: 500 }
      );
    }

    console.log('[upload] STEP 7 ✅: Existing asset check complete:', existingAsset ? 'Found existing asset' : 'No existing asset');

    console.log('[upload] STEP 8: Preparing file for upload...');
    const extension = inferExtension(file);
    const storagePath = `${orgId}/${tipo}-${Date.now()}.${extension}`;
    console.log('[upload] Storage path:', storagePath);

    let arrayBuffer: ArrayBuffer;
    try {
      arrayBuffer = await file.arrayBuffer();
      console.log('[upload] STEP 8 ✅: File buffer created, size:', arrayBuffer.byteLength);
    } catch (bufferError) {
      console.error('[upload] ❌ Error reading file buffer:', bufferError);
      return NextResponse.json(
        {
          error: "Error al leer el archivo",
          details: bufferError instanceof Error ? bufferError.message : String(bufferError)
        },
        { status: 500 }
      );
    }

    console.log('[upload] STEP 9: Uploading to storage bucket...', {
      bucket: BUCKET_NAME,
      path: storagePath,
      contentType: file.type,
      size: arrayBuffer.byteLength
    });

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storagePath, arrayBuffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      console.error('[upload] ❌ Storage upload error:', {
        message: uploadError.message,
        name: uploadError.name,
        cause: uploadError.cause,
        stack: uploadError.stack
      });
      return NextResponse.json(
        {
          error: "Error subiendo el archivo",
          details: uploadError.message,
          storageError: {
            name: uploadError.name,
            cause: uploadError.cause
          }
        },
        { status: 500 }
      );
    }

    console.log('[upload] STEP 9 ✅: File uploaded successfully to storage');

    console.log('[upload] STEP 10: Cleaning up old asset if exists...');
    if (existingAsset?.storage_path && existingAsset.storage_path !== storagePath) {
      try {
        const { error: deleteError } = await supabase.storage
          .from(BUCKET_NAME)
          .remove([existingAsset.storage_path]);

        if (deleteError) {
          console.warn('[upload] ⚠️ Warning: Could not delete old asset:', deleteError.message);
        } else {
          console.log('[upload] Old asset deleted:', existingAsset.storage_path);
        }
      } catch (deleteError) {
        console.warn('[upload] ⚠️ Warning: Exception deleting old asset:', deleteError);
      }
    }
    console.log('[upload] STEP 10 ✅: Old asset cleanup complete');

    console.log('[upload] STEP 11: Getting public URL...');
    const { data: publicUrlData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(storagePath, {
      transform: undefined,
    });
    console.log('[upload] STEP 11 ✅: Public URL generated:', publicUrlData.publicUrl);

    console.log('[upload] STEP 12: Parsing additional parameters...');
    const anchoMm = parseNumber(formData.get("ancho_mm"), DEFAULT_WIDTH_MM);
    const altoMm = parseNumber(formData.get("alto_mm"), DEFAULT_HEIGHT_MM);
    const opacidad = parseOpacity(formData.get("opacidad"));

    let posicionJson: Record<string, unknown> | null = null;
    if (typeof posicion === "string" && posicion.trim().length > 0) {
      try {
        posicionJson = JSON.parse(posicion);
        console.log('[upload] Position JSON parsed:', posicionJson);
      } catch (jsonError) {
        console.error('[upload] ❌ Invalid position JSON:', jsonError);
        return NextResponse.json({ error: "JSON de posición inválido" }, { status: 400 });
      }
    }

    console.log('[upload] STEP 12 ✅: Parameters parsed:', { anchoMm, altoMm, opacidad });

    console.log('[upload] STEP 13: Preparing upsert payload...');
    const upsertPayload: Record<string, unknown> = {
      org_id: orgId,
      tipo,
      storage_path: storagePath,
      archivo_url: publicUrlData.publicUrl,
      ancho_mm: anchoMm,
      alto_mm: altoMm,
      opacidad,
      posicion_por_plantilla: posicionJson,
    };

    // Only include id if we have an existing asset
    if (existingAsset?.id) {
      upsertPayload.id = existingAsset.id;
      console.log('[upload] Including existing asset ID:', existingAsset.id);
    }

    console.log('[upload] Upsert payload:', JSON.stringify(upsertPayload, null, 2));
    console.log('[upload] STEP 13 ✅: Payload prepared');

    console.log('[upload] STEP 14: Upserting to database...');
    const { data: upsertedAsset, error: upsertError } = await supabase
      .from("sign_assets")
      .upsert(upsertPayload, {
        onConflict: "org_id,tipo",
      })
      .select()
      .single();

    if (upsertError) {
      console.error('[upload] ❌ Database upsert error:', {
        message: upsertError.message,
        code: upsertError.code,
        details: upsertError.details,
        hint: upsertError.hint
      });
      return NextResponse.json(
        {
          error: "No se pudo guardar el asset",
          details: upsertError.message,
          code: upsertError.code,
          hint: upsertError.hint,
          dbError: upsertError.details
        },
        { status: 500 }
      );
    }

    console.log('[upload] STEP 14 ✅: Database upsert successful');
    console.log('[upload] ========== UPLOAD COMPLETE: Success ==========');

    return NextResponse.json({ data: upsertedAsset });
  } catch (error) {
    console.error('[upload] ❌❌❌ UNHANDLED ERROR IN UPLOAD ROUTE ❌❌❌');
    console.error('[upload] Error type:', error instanceof Error ? error.constructor.name : typeof error);
    console.error('[upload] Error message:', error instanceof Error ? error.message : String(error));
    console.error('[upload] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    console.error('[upload] Full error object:', JSON.stringify(error, null, 2));

    return NextResponse.json(
      {
        error: "Error interno del servidor",
        details: error instanceof Error ? error.message : String(error),
        type: error instanceof Error ? error.constructor.name : typeof error,
        stack: error instanceof Error ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}
