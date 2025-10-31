import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import { TenderForm } from "@/components/tenders/tender-form";

export default async function TenderCreateSimplePage() {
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

  // Fetch institutions
  const { data: institutions } = await supabase
    .from("org_institutions")
    .select("id, nombre")
    .eq("empresa_id", orgId)
    .order("nombre", { ascending: true });

  const institutionsList =
    institutions?.map((inst) => ({
      id: inst.id,
      nombre: inst.nombre ?? "Sin nombre",
    })) ?? [];

  // Fetch responsables
  const { data: perfiles } = await supabase
    .from("perfiles")
    .select("id, nombre_completo")
    .eq("empresa_id", orgId)
    .order("nombre_completo", { ascending: true });

  const responsables =
    perfiles?.map((perfil) => ({
      id: perfil.id,
      nombre: perfil.nombre_completo ?? "Sin nombre",
    })) ?? [];

  const defaultResponsableId = responsables.some((responsable) => responsable.id === user.id)
    ? user.id
    : undefined;

  return (
    <div className="container mx-auto py-6">
      <TenderForm
        orgId={orgId}
        institutions={institutionsList}
        responsables={responsables}
        defaultResponsableId={defaultResponsableId}
      />
    </div>
  );
}
