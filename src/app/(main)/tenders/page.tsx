import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";

import { TenderListShell } from "./_components/tender-list-shell";

export default async function TendersPage() {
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

  const { data: company } = await supabase.from("empresas").select("nombre_empresa").eq("id", orgId).maybeSingle();

  return <TenderListShell orgId={orgId} companyName={company?.nombre_empresa ?? ""} />;
}
