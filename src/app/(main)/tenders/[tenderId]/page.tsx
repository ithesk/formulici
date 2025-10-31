import { notFound, redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getUserEmpresaId } from "@/lib/utils/auth-helpers";
import type { TenderDetail } from "@/types/database";
import { TenderDetailShell } from "@/app/(main)/tenders/_components/tender-detail-shell";

type DetailPageProps = {
  params: Promise<{ tenderId: string }>;
};

export default async function TenderDetailPage({ params }: DetailPageProps) {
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

  const { data: responsables } = await supabase
    .from("perfiles")
    .select("id, nombre_completo")
    .eq("empresa_id", orgId)
    .order("nombre_completo", { ascending: true });

  return (
    <TenderDetailShell
      orgId={orgId}
      tender={tender as TenderDetail}
      responsables={
        responsables?.map((perfil) => ({
          id: perfil.id,
          nombre: perfil.nombre_completo ?? "Sin nombre",
        })) ?? []
      }
    />
  );
}
