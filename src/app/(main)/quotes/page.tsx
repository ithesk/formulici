import Link from "next/link";
import { redirect } from "next/navigation";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";

export default async function QuotesPage() {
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
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Cotizaciones</h1>
            <p className="mt-2 text-gray-600">Gestione sus cotizaciones y propuestas económicas</p>
          </div>
          <Link href="/quotes/new">
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="mr-2 h-4 w-4" />
              Nueva Cotización
            </Button>
          </Link>
        </div>

        {/* Content */}
        <div className="rounded-xl border bg-white p-8 shadow-sm">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900">Comience creando una cotización</h2>
            <p className="mt-2 text-gray-600">
              Haga clic en "Nueva Cotización" para crear su primera propuesta económica tipo Odoo.
            </p>
            <Link href="/quotes/new">
              <Button className="mt-4 bg-blue-600 hover:bg-blue-700">
                <Plus className="mr-2 h-4 w-4" />
                Crear Primera Cotización
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
