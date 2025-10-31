import Link from "next/link";
import { redirect } from "next/navigation";

import { ArrowLeft } from "lucide-react";

import { QuoteForm } from "@/components/quotes/quote-form";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";

export default async function NewQuotePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const orgId = await getUserEmpresaId(supabase, user.id);
  if (!orgId) {
    redirect("/setup");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <Link href="/quotes">
            <Button variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver a cotizaciones
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Nueva Cotización</h1>
          <p className="mt-2 text-gray-600">
            Cree una nueva cotización o propuesta económica tipo Odoo con productos, descuentos y cálculo automático de
            ITBIS.
          </p>
        </div>

        {/* Quote Form */}
        <QuoteForm />
      </div>
    </div>
  );
}
