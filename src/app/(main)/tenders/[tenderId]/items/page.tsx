import { notFound, redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import type { TenderDetail } from "@/types/database";

import { TenderForm } from "../../_components/tender-form";

type ItemsPageProps = {
  params: Promise<{ tenderId: string }>;
};

export default async function TenderItemsPage({ params }: ItemsPageProps) {
  const { tenderId } = await params;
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

  const { data: tender, error } = await supabase
    .from("tenders")
    .select("*, org_institutions(*), tender_items(*), timeline_log(*)")
    .eq("id", tenderId)
    .eq("org_id", orgId)
    .maybeSingle();

  if (error || !tender) {
    notFound();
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

  return (
    <TenderForm
      mode="edit"
      orgId={orgId}
      responsables={responsables}
      initialTender={tender as TenderDetail}
      showProcessFields={false}
    />
  );
}
