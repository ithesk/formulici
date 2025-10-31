import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import { toNullableString, TENDER_STATES } from "@/lib/utils/tenders";
import { createTenderSchema } from "@/lib/validations/tender";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const orgId = await getUserEmpresaId(supabase, user.id);
    if (!orgId) {
      return NextResponse.json({ error: "No se pudo determinar la empresa del usuario." }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const institution = searchParams.get("institution");
    const numProceso = searchParams.get("num_proceso");
    const limit = Number.parseInt(searchParams.get("limit") ?? "25", 10);
    const page = Number.parseInt(searchParams.get("page") ?? "1", 10);
    const offset = (Math.max(page, 1) - 1) * Math.max(limit, 1);

    let query = supabase
      .from("tenders")
      .select(
        `
        id,
        org_id,
        titulo,
        num_proceso,
        modalidad,
        moneda,
        fecha_publicacion,
        fecha_cierre,
        estado,
        observaciones,
        responsable_id,
        monto_total,
        presentacion_fecha,
        adjudicacion_fecha,
        cancelacion_fecha,
        created_at,
        updated_at,
        org_institutions:org_institutions (
          id,
          nombre,
          rnc
        ),
        tender_items(count)
      `,
        { count: "exact" },
      )
      .eq("org_id", orgId)
      .order("created_at", { ascending: false })
      .range(offset, offset + Math.max(limit, 1) - 1);

    if (status && TENDER_STATES.includes(status as (typeof TENDER_STATES)[number])) {
      query = query.eq("estado", status);
    }

    if (search) {
      query = query.or(`titulo.ilike.%${search}%,num_proceso.ilike.%${search}%`);
    }

    if (institution) {
      const { data: matchingInstitutions, error: institutionError } = await supabase
        .from("org_institutions")
        .select("id")
        .eq("org_id", orgId)
        .ilike("nombre", `%${institution}%`);

      if (institutionError) {
        console.error("[GET /api/tenders] Error filtering institutions:", institutionError);
        return NextResponse.json({ error: "Error al filtrar por institución" }, { status: 500 });
      }

      const institutionIds = (matchingInstitutions ?? []).map((item) => item.id);

      if (institutionIds.length === 0) {
        return NextResponse.json({
          data: [],
          pagination: {
            count: 0,
            page: Math.max(page, 1),
            limit: Math.max(limit, 1),
            totalPages: 0,
          },
        });
      }

      query = query.in("institucion_id", institutionIds);
    }

    if (numProceso) {
      query = query.ilike("num_proceso", `%${numProceso}%`);
    }

    const { data, error, count } = await query;
    if (error) {
      console.error("[GET /api/tenders] Error fetching tenders:", error);
      return NextResponse.json({ error: "Error al obtener licitaciones" }, { status: 500 });
    }

    const totalPages = limit > 0 && count ? Math.ceil(count / limit) : 1;

    return NextResponse.json({
      data: data ?? [],
      pagination: {
        count: count ?? 0,
        page: Math.max(page, 1),
        limit: Math.max(limit, 1),
        totalPages,
      },
    });
  } catch (error) {
    console.error("[GET /api/tenders] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const json = await request.json();
    const parsed = createTenderSchema.safeParse(json);

    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));

      return NextResponse.json({ error: "Datos inválidos", issues }, { status: 422 });
    }

    const payload = parsed.data;

    const orgId = await getUserEmpresaId(supabase, user.id);
    if (!orgId) {
      return NextResponse.json({ error: "No se pudo determinar la empresa del usuario." }, { status: 400 });
    }

    if (orgId !== payload.org_id) {
      return NextResponse.json(
        { error: "No tienes permisos para crear licitaciones en esta empresa." },
        { status: 403 },
      );
    }

    let institutionId = payload.institucion_id ?? null;

    if (!institutionId && payload.nueva_institucion) {
      const newInstitution = payload.nueva_institucion;
      const { data: institution, error: institutionError } = await supabase
        .from("org_institutions")
        .insert({
          org_id: orgId,
          nombre: newInstitution.nombre,
          rnc: toNullableString(newInstitution.rnc ?? null),
          direccion: toNullableString(newInstitution.direccion ?? null),
          contacto_nombre: toNullableString(newInstitution.contacto_nombre ?? null),
          contacto_telefono: toNullableString(newInstitution.contacto_telefono ?? null),
          contacto_email: toNullableString(newInstitution.contacto_email ?? null),
        })
        .select()
        .single();

      if (institutionError || !institution) {
        console.error("[POST /api/tenders] Error creating institution:", institutionError);
        return NextResponse.json({ error: "No se pudo registrar la institución asociada." }, { status: 500 });
      }

      institutionId = institution.id;
    }

    if (!institutionId) {
      return NextResponse.json(
        { error: "Selecciona una institución o crea una nueva para continuar." },
        { status: 400 },
      );
    }

    const estadoInicial = payload.estado ?? "borrador";

    const { data: tender, error: tenderError } = await supabase
      .from("tenders")
      .insert({
        org_id: payload.org_id,
        titulo: payload.titulo,
        institucion_id: institutionId,
        num_proceso: payload.num_proceso,
        modalidad: toNullableString(payload.modalidad ?? null),
        moneda: "DOP",
        fecha_publicacion: payload.fecha_publicacion,
        fecha_cierre: payload.fecha_cierre,
        estado: estadoInicial,
        observaciones: toNullableString(payload.observaciones ?? null),
        responsable_id: payload.responsable_id ?? null,
      })
      .select()
      .single();

    if (tenderError || !tender) {
      console.error("[POST /api/tenders] Error creating tender:", tenderError);
      return NextResponse.json({ error: "No se pudo crear la licitación." }, { status: 500 });
    }

    const itemsPayload = payload.items.map((item) => ({
      tender_id: tender.id,
      codigo_unspsc: toNullableString(item.codigo_unspsc ?? null),
      descripcion: item.descripcion,
      unidad: item.unidad,
      cantidad: item.cantidad,
      precio_unitario: item.precio_unitario,
      impuestos: item.impuestos ?? 0,
      notas: toNullableString(item.notas ?? null),
    }));

    const { data: items, error: itemsError } = await supabase.from("tender_items").insert(itemsPayload).select();

    if (itemsError) {
      console.error("[POST /api/tenders] Error inserting items:", itemsError);
      await supabase.from("tenders").delete().eq("id", tender.id);
      return NextResponse.json({ error: "No se pudieron registrar los ítems de la licitación." }, { status: 500 });
    }

    await supabase.from("timeline_log").insert({
      tender_id: tender.id,
      actor_user_id: user.id,
      tipo_evento: "created",
      detalle_json: {
        titulo: tender.titulo,
        num_proceso: tender.num_proceso,
        items: items?.length ?? 0,
      },
    });

    const { data: tenderWithItems, error: fetchError } = await supabase
      .from("tenders")
      .select(
        `
        *,
        org_institutions(*),
        tender_items(*)
      `,
      )
      .eq("id", tender.id)
      .single();

    if (fetchError || !tenderWithItems) {
      console.error("[POST /api/tenders] Error fetching tender detail:", fetchError);
      return NextResponse.json(
        {
          data: tender,
          warning: "Licitación creada, pero no se pudo obtener el detalle completo.",
        },
        { status: 201 },
      );
    }

    return NextResponse.json({ data: tenderWithItems }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/tenders] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado" }, { status: 500 });
  }
}
