"use client";

import { useEffect, useState } from "react";

import Image from "next/image";
import { useRouter } from "next/navigation";

import { Building2, UserPlus, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { fetchCurrentCompany } from "@/lib/utils/current-company";

export default function SetupPage() {
  const router = useRouter();
  const [userName, setUserName] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const checkUserAndGetInfo = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.push("/auth/v1/login");
          return;
        }

        // Obtener información básica del perfil
        const { data: perfil } = await supabase
          .from("perfiles")
          .select("nombre_completo, empresa_id")
          .eq("id", user.id)
          .maybeSingle();

        if (perfil?.nombre_completo) {
          setUserName(perfil.nombre_completo);
        }

        const company = await fetchCurrentCompany(supabase, user.id);

        if (company) {
          if (company.branding_completed) {
            router.push("/dashboard");
          } else {
            router.push("/setup/branding");
          }
          return;
        }
      } catch (error) {
        console.error("Error checking user:", error);
      } finally {
        setIsLoading(false);
      }
    };

    checkUserAndGetInfo();
  }, [router, supabase]);

  if (isLoading) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="border-primary mx-auto h-12 w-12 animate-spin rounded-full border-b-2"></div>
          <p className="text-muted-foreground mt-4">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background flex min-h-screen items-center justify-center p-8">
      <div className="w-full max-w-4xl space-y-8">
        <div className="space-y-4 text-center">
          <div className="relative mx-auto h-20 w-20">
            <Image src="/logo.png" alt="Formulici Logo" fill className="object-contain" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Configura tu cuenta</h1>
          {userName && <p className="text-muted-foreground text-xl">¡Hola, {userName}!</p>}
          <p className="text-muted-foreground mx-auto max-w-2xl">
            Formulici te permite trabajar con una empresa o crear una nueva. Elige cómo deseas comenzar.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="hover:border-primary group cursor-pointer transition-colors">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Building2 className="text-primary h-10 w-10" />
                <ArrowRight className="text-muted-foreground group-hover:text-primary h-5 w-5 transition-all group-hover:translate-x-1" />
              </div>
              <CardTitle className="text-2xl">Crear una empresa nueva</CardTitle>
              <CardDescription className="text-base">
                Regístrate como propietario y configura tu empresa para gestionar licitaciones
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-muted-foreground mb-6 space-y-2 text-sm">
                <li className="flex items-start">
                  <span className="mr-2">•</span>
                  <span>Acceso completo como administrador</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">•</span>
                  <span>Gestiona licitaciones y usuarios</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">•</span>
                  <span>Configura permisos y roles</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">•</span>
                  <span>Invita a tu equipo de trabajo</span>
                </li>
              </ul>
              <Button className="w-full" size="lg" onClick={() => router.push("/setup/create")}>
                Crear mi empresa
              </Button>
            </CardContent>
          </Card>

          <Card className="hover:border-primary group cursor-pointer transition-colors">
            <CardHeader>
              <div className="flex items-center justify-between">
                <UserPlus className="text-primary h-10 w-10" />
                <ArrowRight className="text-muted-foreground group-hover:text-primary h-5 w-5 transition-all group-hover:translate-x-1" />
              </div>
              <CardTitle className="text-2xl">Unirme a una empresa existente</CardTitle>
              <CardDescription className="text-base">
                Únete a una empresa con una invitación o solicitando acceso mediante RNC
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-muted-foreground mb-6 space-y-2 text-sm">
                <li className="flex items-start">
                  <span className="mr-2">•</span>
                  <span>Únete con un enlace de invitación</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">•</span>
                  <span>Solicita acceso por RNC de la empresa</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">•</span>
                  <span>El admin aprueba tu solicitud</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">•</span>
                  <span>Comienza a trabajar con tu equipo</span>
                </li>
              </ul>
              <Button className="w-full" size="lg" variant="outline" onClick={() => router.push("/setup/join")}>
                Unirme a empresa
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="text-center">
          <p className="text-muted-foreground text-sm">
            ¿Necesitas ayuda?{" "}
            <a href="mailto:soporte@formulici.com" className="text-primary hover:underline">
              Contáctanos
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
