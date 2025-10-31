"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Mail, Users, Building2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";

export default function BienvenidaPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string>("");
  const [userName, setUserName] = useState<string>("");
  const supabase = createClient();

  useEffect(() => {
    const getUserInfo = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setUserEmail(user.email || "");

        const { data: perfil } = await supabase.from("perfiles").select("nombre_completo").eq("id", user.id).single();

        if (perfil) {
          setUserName(perfil.nombre_completo);
        }
      }
    };

    getUserInfo();
  }, [supabase]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/auth/v1/login");
  };

  return (
    <div className="bg-background flex min-h-screen items-center justify-center p-8">
      <div className="w-full max-w-2xl space-y-8">
        <div className="text-center space-y-4">
          <div className="relative mx-auto h-20 w-20">
            <Image src="/logo.png" alt="Formulici Logo" fill className="object-contain" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">¡Bienvenido a Formulici!</h1>
          {userName && <p className="text-xl text-muted-foreground">Hola, {userName}</p>}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Esperando invitación
            </CardTitle>
            <CardDescription>
              Tu cuenta ha sido creada exitosamente. Para comenzar a gestionar licitaciones con Formulici, necesitas
              ser invitado a una empresa.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground mb-2">Tu correo electrónico:</p>
                <p className="font-medium">{userEmail}</p>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  ¿Qué sigue?
                </h3>
                <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                  <li>
                    Pídele al administrador de tu empresa que te envíe una invitación a este correo: <strong>{userEmail}</strong>
                  </li>
                  <li>Recibirás un correo con un enlace de invitación</li>
                  <li>Haz clic en el enlace para unirte a la empresa</li>
                  <li>¡Comienza a gestionar licitaciones con tu equipo!</li>
                </ol>
              </div>

              <div className="rounded-lg bg-muted p-4 space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  ¿Eres el dueño de una empresa?
                </h3>
                <p className="text-sm text-muted-foreground">
                  Si deseas crear tu propia empresa en Formulici, cierra esta sesión y regístrate nuevamente
                  seleccionando el rol de <strong>&quot;Dueño&quot;</strong> en lugar de &quot;Analista&quot;.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button onClick={handleLogout} variant="outline" className="flex-1">
                Cerrar Sesión
              </Button>
              <Button
                onClick={() => router.push("/auth/v1/register")}
                variant="default"
                className="flex-1"
              >
                Crear Nueva Empresa
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="text-center">
          <p className="text-sm text-muted-foreground">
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
