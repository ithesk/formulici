import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import { TenderForm } from "../_components/tender-form";

export default async function TenderCreatePage() {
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
  const defaultResponsableId = responsables.some((responsable) => responsable.id === user.id) ? user.id : undefined;

  return (
    <TenderForm
      mode="create"
      orgId={orgId}
      responsables={responsables}
      defaultResponsableId={defaultResponsableId}
    />
  );
}
