import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import { quoteFormSchema } from "@/lib/validations/quote";
import { calculateQuoteTotals } from "@/lib/utils/calculations";

// POST /api/quotes - Create new quote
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

    // Parse body
    const body = await request.json();

    // Validate data
    const validation = quoteFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const quoteData = validation.data;

    // Calculate totals
    const totals = calculateQuoteTotals(
      quoteData.lines.map((line) => ({
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        discount: line.discount,
        taxRate: line.taxRate,
      }))
    );

    // Start transaction: create quote header
    const { data: quote, error: quoteError } = await supabase
      .from("quotes")
      .insert({
        org_id: orgId,
        client_id: quoteData.clientId,
        client_name: quoteData.clientName,
        tender_id: quoteData.tenderId || null,
        tender_name: quoteData.tenderName || null,
        date: quoteData.date.toISOString(),
        valid_until: quoteData.validUntil?.toISOString() || null,
        currency: quoteData.currency,
        subtotal: totals.subtotal.toString(),
        total_discount: totals.totalDiscount.toString(),
        total_tax: totals.totalTax.toString(),
        total: totals.total.toString(),
        notes: quoteData.notes || null,
        status: "draft",
        created_by: user.id,
      })
      .select()
      .single();

    if (quoteError) {
      console.error("[POST /api/quotes] Error creating quote:", quoteError);
      return NextResponse.json(
        { error: "Error al crear cotización", details: quoteError.message },
        { status: 500 }
      );
    }

    // Insert quote lines
    const lineInserts = quoteData.lines.map((line, index) => ({
      quote_id: quote.id,
      line_number: index + 1,
      product_id: line.productId,
      product_name: line.productName,
      description: line.description || null,
      quantity: line.quantity.toString(),
      unit: line.unit || "UND",
      unit_price: line.unitPrice.toString(),
      discount: line.discount.toString(),
      tax_rate: line.taxRate.toString(),
    }));

    const { error: linesError } = await supabase.from("quote_lines").insert(lineInserts);

    if (linesError) {
      console.error("[POST /api/quotes] Error creating quote lines:", linesError);
      // Rollback: delete the quote
      await supabase.from("quotes").delete().eq("id", quote.id);
      return NextResponse.json(
        { error: "Error al crear líneas de cotización", details: linesError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: quote }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/quotes] Unexpected error:", error);
    return NextResponse.json({ error: "Error inesperado al crear cotización" }, { status: 500 });
  }
}

// GET /api/quotes - List quotes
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

    // Get search parameters
    const searchParams = request.nextUrl.searchParams;
    const limit = Number.parseInt(searchParams.get("limit") || "20", 10);
    const offset = Number.parseInt(searchParams.get("offset") || "0", 10);

    const { data: quotes, error, count } = await supabase
      .from("quotes")
      .select("*", { count: "exact" })
      .eq("org_id", orgId)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error("[GET /api/quotes] Error fetching quotes:", error);
      return NextResponse.json(
        { error: "Error al buscar cotizaciones", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      data: quotes,
      count: count ?? 0,
      limit,
      offset,
    });
  } catch (error) {
    console.error("[GET /api/quotes] Unexpected error:", error);
    return NextResponse.json(
      { error: "Error inesperado al buscar cotizaciones" },
      { status: 500 }
    );
  }
}
