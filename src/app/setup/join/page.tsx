"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Mail, Building2, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createClient } from "@/lib/supabase/client";
import { fetchCurrentCompany } from "@/lib/utils/current-company";
import { unirseEmpresaSchema, type UnirseEmpresaInput } from "@/lib/validations/auth";

export default function UnirseEmpresaPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("invite");

  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isProcessingInvite, setIsProcessingInvite] = useState(false);
  const [solicitudEnviada, setSolicitudEnviada] = useState(false);
  const supabase = createClient();

  const form = useForm<UnirseEmpresaInput>({
    resolver: zodResolver(unirseEmpresaSchema),
    defaultValues: {
      rnc: "",
      mensaje: "",
    },
  });

  useEffect(() => {
    const checkAuthAndInvite = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          toast.error("No autenticado", {
            description: "Por favor inicia sesión para continuar.",
          });
          router.push("/auth/v1/login");
          return;
        }

        const company = await fetchCurrentCompany(supabase, user.id);

        if (company) {
          toast.info("Ya tienes una empresa configurada", {
            description: company.branding_completed
              ? "Serás redirigido al dashboard."
              : "Completa la identidad visual de tu empresa.",
          });

          if (company.branding_completed) {
            router.push("/dashboard");
          } else {
            router.push("/setup/branding");
          }
          return;
        }

        // Si hay un token de invitación, procesarlo automáticamente
        if (inviteToken) {
          await procesarInvitacion(inviteToken, user.id);
        }
      } catch (error) {
        console.error("Error checking auth:", error);
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkAuthAndInvite();
  }, [router, supabase, inviteToken]);

  const procesarInvitacion = async (token: string, userId: string) => {
    setIsProcessingInvite(true);

    try {
      // Buscar la invitación por token
      const { data: invitacion, error: invitacionError } = await supabase
        .from("invitaciones")
        .select("*, empresas(*)")
        .eq("token", token)
        .eq("estado", "pendiente")
        .single();

      if (invitacionError || !invitacion) {
        toast.error("Invitación no válida", {
          description: "El enlace de invitación es inválido o ha expirado.",
        });
        return;
      }

      // Verificar si la invitación ha expirado
      if (invitacion.fecha_expiracion && new Date(invitacion.fecha_expiracion) < new Date()) {
        toast.error("Invitación expirada", {
          description: "Este enlace de invitación ha expirado.",
        });
        return;
      }

      // Actualizar el perfil del usuario
      const { error: perfilError } = await supabase
        .from("perfiles")
        .update({
          empresa_id: invitacion.empresa_id,
          rol: invitacion.rol_asignado || "analista"
        })
        .eq("id", userId);

      if (perfilError) {
        console.error("Error actualizando perfil:", perfilError);
        toast.error("Error al unirse", {
          description: "No se pudo actualizar tu perfil.",
        });
        return;
      }

      // Crear la relación usuario-empresa
      const { error: relacionError } = await supabase.from("usuarios_empresa").insert({
        usuario_id: userId,
        empresa_id: invitacion.empresa_id,
        rol: invitacion.rol_asignado || "analista",
        activo: true,
      });

      if (relacionError) {
        console.error("Error creando relación:", relacionError);
        toast.error("Error al unirse", {
          description: "No se pudo establecer la relación con la empresa.",
        });
        return;
      }

      // Actualizar el estado de la invitación
      await supabase
        .from("invitaciones")
        .update({
          estado: "aceptada",
          fecha_aceptacion: new Date().toISOString(),
        })
        .eq("id", invitacion.id);

      toast.success("¡Te has unido exitosamente!", {
        description: `Ahora eres parte de ${invitacion.empresas.nombre_empresa}`,
      });

      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      console.error("Error procesando invitación:", error);
      toast.error("Error inesperado", {
        description: "Ocurrió un error al procesar la invitación.",
      });
    } finally {
      setIsProcessingInvite(false);
    }
  };

  const onSubmitRNC = async (data: UnirseEmpresaInput) => {
    setIsLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        toast.error("No autenticado");
        return;
      }

      // Buscar la empresa por RNC
      const { data: empresa, error: empresaError } = await supabase
        .from("empresas")
        .select("id, nombre_empresa")
        .eq("rnc", data.rnc)
        .single();

      if (empresaError || !empresa) {
        toast.error("Empresa no encontrada", {
          description: "No se encontró ninguna empresa con ese RNC.",
        });
        return;
      }

      // Verificar si ya existe una solicitud pendiente
      const { data: solicitudExistente } = await supabase
        .from("solicitudes_acceso")
        .select("id")
        .eq("usuario_id", user.id)
        .eq("empresa_id", empresa.id)
        .eq("estado", "pendiente")
        .single();

      if (solicitudExistente) {
        toast.info("Solicitud ya enviada", {
          description: "Ya tienes una solicitud pendiente para esta empresa.",
        });
        setSolicitudEnviada(true);
        return;
      }

      // Crear solicitud de acceso
      const { error: solicitudError } = await supabase
        .from("solicitudes_acceso")
        .insert({
          usuario_id: user.id,
          empresa_id: empresa.id,
          mensaje: data.mensaje || null,
          estado: "pendiente",
        });

      if (solicitudError) {
        console.error("Error creando solicitud:", solicitudError);
        toast.error("Error al enviar solicitud", {
          description: solicitudError.message,
        });
        return;
      }

      toast.success("Solicitud enviada", {
        description: `Tu solicitud ha sido enviada a ${empresa.nombre_empresa}`,
      });

      setSolicitudEnviada(true);
    } catch (error) {
      console.error("Error enviando solicitud:", error);
      toast.error("Error inesperado", {
        description: "Ocurrió un error al enviar la solicitud.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isCheckingAuth || isProcessingInvite) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">
            {isProcessingInvite ? "Procesando invitación..." : "Verificando autenticación..."}
          </p>
        </div>
      </div>
    );
  }

  if (solicitudEnviada) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center p-8">
        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle className="text-2xl">Solicitud Enviada</CardTitle>
            <CardDescription>
              Tu solicitud ha sido enviada al administrador de la empresa
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-muted p-4">
              <h3 className="font-semibold mb-2">¿Qué sigue?</h3>
              <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                <li>El administrador revisará tu solicitud</li>
                <li>Recibirás una notificación por email cuando sea aprobada</li>
                <li>Una vez aprobada, podrás acceder al dashboard</li>
              </ol>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => router.push("/setup")}
              >
                Volver
              </Button>
              <Button
                className="flex-1"
                onClick={() => router.push("/auth/v1/login")}
              >
                Ir al Inicio
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="bg-background flex min-h-screen items-center justify-center p-8">
      <div className="w-full max-w-2xl space-y-8 py-12">
        <div className="space-y-4 text-center">
          <div className="relative mx-auto h-20 w-20 mb-4">
            <Image src="/logo.png" alt="Formulici Logo" fill className="object-contain" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Únete a una Empresa</h1>
          <p className="text-muted-foreground">
            Puedes unirte a una empresa mediante un enlace de invitación o solicitando acceso con el RNC
          </p>
        </div>

        <Tabs defaultValue={inviteToken ? "invite" : "rnc"} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="invite">
              <Mail className="mr-2 h-4 w-4" />
              Invitación
            </TabsTrigger>
            <TabsTrigger value="rnc">
              <Building2 className="mr-2 h-4 w-4" />
              Por RNC
            </TabsTrigger>
          </TabsList>

          <TabsContent value="invite" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Enlace de Invitación</CardTitle>
                <CardDescription>
                  Si tienes un enlace de invitación, pégalo aquí para unirte automáticamente
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg bg-muted p-4 space-y-2">
                  <h3 className="font-semibold">¿Cómo funciona?</h3>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                    <li>Solicita al administrador que te envíe un enlace de invitación</li>
                    <li>El enlace se verá como: formulici.com/setup/join?invite=XXX</li>
                    <li>Al hacer clic, te unirás automáticamente a la empresa</li>
                  </ul>
                </div>

                <p className="text-sm text-muted-foreground">
                  Si tienes un enlace de invitación, simplemente haz clic en él y serás agregado automáticamente.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rnc" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Solicitar Acceso por RNC</CardTitle>
                <CardDescription>
                  Ingresa el RNC de la empresa a la que deseas unirte
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmitRNC)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="rnc"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>RNC de la Empresa</FormLabel>
                          <FormControl>
                            <Input placeholder="131-99999-3" {...field} />
                          </FormControl>
                          <FormDescription>
                            Formato: XXX-XXXXX-X o XXX-XXXXXX-X
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="mensaje"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mensaje (Opcional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Ej: Soy parte del equipo de licitaciones y me gustaría acceder a la plataforma..."
                              className="resize-none"
                              rows={4}
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Ayuda al administrador a identificarte
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="rounded-lg bg-muted p-4">
                      <h3 className="font-semibold text-sm mb-2">Proceso de Solicitud</h3>
                      <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                        <li>Envías tu solicitud con el RNC de la empresa</li>
                        <li>El administrador recibe una notificación</li>
                        <li>El administrador aprueba y asigna tu rol</li>
                        <li>Recibes un email de confirmación</li>
                        <li>Puedes acceder al dashboard de la empresa</li>
                      </ol>
                    </div>

                    <div className="flex gap-4">
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => router.push("/setup")}
                        disabled={isLoading}
                      >
                        Volver
                      </Button>
                      <Button className="w-full" type="submit" disabled={isLoading}>
                        {isLoading ? "Enviando solicitud..." : "Enviar Solicitud"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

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
