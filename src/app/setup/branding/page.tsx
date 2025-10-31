"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { BrandingForm, type SignAsset } from "./_components/branding-form";
import { createClient } from "@/lib/supabase/client";
import { fetchCurrentCompany, type CurrentCompany } from "@/lib/utils/current-company";

export default function BrandingSetupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [isLoading, setIsLoading] = useState(true);
  const [company, setCompany] = useState<CurrentCompany | null>(null);
  const [assets, setAssets] = useState<SignAsset[]>([]);

  useEffect(() => {
    const loadBranding = async () => {
      try {
        console.log("[BrandingSetupPage] Iniciando carga de branding");
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          console.log("[BrandingSetupPage] Usuario no autenticado, redirigiendo a login");
          router.replace("/auth/v1/login?next=/setup/branding");
          return;
        }

        const companyOverride = searchParams.get("orgId");
        if (companyOverride) {
          console.log("[BrandingSetupPage] orgId override detectado:", companyOverride);
        }

        console.log("[BrandingSetupPage] Buscando empresa actual para usuario", user.id);
        let resolvedCompany = await fetchCurrentCompany(supabase, user.id);

        if (!resolvedCompany && companyOverride) {
          const { data: empresa, error } = await supabase
            .from("empresas")
            .select("id, nombre_empresa, branding_completed")
            .eq("id", companyOverride)
            .maybeSingle();

            if (!error && empresa) {
              resolvedCompany = {
                id: empresa.id,
                nombre_empresa: empresa.nombre_empresa,
                branding_completed: empresa.branding_completed,
              };
              console.log("[BrandingSetupPage] Empresa encontrada vía override:", resolvedCompany);
            }
        }

        if (!resolvedCompany) {
          console.log("[BrandingSetupPage] No se encontró empresa, redirigiendo a setup");
          router.replace("/setup");
          return;
        }

        console.log("[BrandingSetupPage] Empresa resuelta:", resolvedCompany);
        setCompany(resolvedCompany);

        const { data: existingAssets, error: assetsError } = await supabase
          .from("sign_assets")
          .select(
            "id, org_id, tipo, storage_path, archivo_url, ancho_mm, alto_mm, opacidad, posicion_por_plantilla"
          )
          .eq("org_id", resolvedCompany.id);

        if (assetsError) {
          console.error("[BrandingSetupPage] Error cargando assets:", assetsError);
          toast.error("No se pudieron cargar los archivos actuales", {
            description: assetsError.message,
          });
        } else if (existingAssets) {
          console.log("[BrandingSetupPage] Assets existentes:", existingAssets);
          setAssets(existingAssets as SignAsset[]);
        }
      } catch (error) {
        console.error("[BrandingSetupPage] Error cargando branding:", error);
        toast.error("No se pudo cargar la identidad visual", {
          description: "Intenta nuevamente más tarde.",
        });
      } finally {
        console.log("[BrandingSetupPage] Finalizó carga de branding");
        setIsLoading(false);
      }
    };

    void loadBranding();
  }, [router, searchParams, supabase]);

  if (isLoading) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
          <p className="mt-4 text-muted-foreground">Cargando identidad visual...</p>
        </div>
      </div>
    );
  }

  if (!company) {
    return null;
  }

  return (
    <BrandingForm
      orgId={company.id}
      companyName={company.nombre_empresa ?? ""}
      existingAssets={assets}
      brandingCompleted={company.branding_completed ?? false}
    />
  );
}
