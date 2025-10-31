import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import { createProductSchema, searchProductsSchema } from "@/lib/validations/product";
import type { Product } from "@/types/database";

// GET /api/products - Buscar productos
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const orgId = await getUserEmpresaId(supabase, user.id);
    if (!orgId) {
      return NextResponse.json({ error: "Organización no encontrada" }, { status: 404 });
    }

    // Obtener parámetros de búsqueda
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search") || "";
    const limit = Number.parseInt(searchParams.get("limit") || "20", 10);
    const offset = Number.parseInt(searchParams.get("offset") || "0", 10);
    const activoParam = searchParams.get("activo");
    const activo = activoParam === null ? undefined : activoParam === "true";

    // Validar parámetros
    const validation = searchProductsSchema.safeParse({
      search,
      org_id: orgId,
      limit,
      offset,
      activo,
    });

    if (!validation.success) {
      return NextResponse.json(
        { error: "Parámetros inválidos", details: validation.error.flatten() },
        { status: 400 }
      );
    }

    // Construir query
    let query = supabase
      .from("products")
      .select("*", { count: "exact" })
      .eq("org_id", orgId)
      .order("nombre", { ascending: true })
      .range(offset, offset + limit - 1);

    // Filtrar por búsqueda
    if (search) {
      query = query.or(
        `nombre.ilike.%${search}%,descripcion.ilike.%${search}%,codigo_unspsc.ilike.%${search}%`
      );
    }

    // Filtrar por activo
    if (activo !== undefined) {
      query = query.eq("activo", activo);
    }

    const { data: products, error, count } = await query;

    if (error) {
      console.error("[GET /api/products] Error fetching products:", error);
      return NextResponse.json(
        { error: "Error al buscar productos", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      data: products as Product[],
      count: count ?? 0,
      limit,
      offset,
    });
  } catch (error) {
    console.error("[GET /api/products] Unexpected error:", error);
    return NextResponse.json(
      { error: "Error inesperado al buscar productos" },
      { status: 500 }
    );
  }
}

// POST /api/products - Crear nuevo producto
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const orgId = await getUserEmpresaId(supabase, user.id);
    if (!orgId) {
      return NextResponse.json({ error: "Organización no encontrada" }, { status: 404 });
    }

    // Parsear body
    const body = await request.json();

    // Validar datos
    const validation = createProductSchema.safeParse({
      ...body,
      org_id: orgId,
    });

    if (!validation.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const productData = validation.data;

    // Insertar producto
    const { data: product, error } = await supabase
      .from("products")
      .insert({
        org_id: productData.org_id,
        nombre: productData.nombre,
        descripcion: productData.descripcion || null,
        codigo_unspsc: productData.codigo_unspsc || null,
        categoria: productData.categoria || null,
        unidad: productData.unidad,
        precio_base: productData.precio_base.toString(),
        impuesto_por_defecto: productData.impuesto_por_defecto.toString(),
        activo: productData.activo,
      })
      .select()
      .single();

    if (error) {
      console.error("[POST /api/products] Error creating product:", error);
      return NextResponse.json(
        { error: "Error al crear producto", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: product as Product }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/products] Unexpected error:", error);
    return NextResponse.json(
      { error: "Error inesperado al crear producto" },
      { status: 500 }
    );
  }
}
