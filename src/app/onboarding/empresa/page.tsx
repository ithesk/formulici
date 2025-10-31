"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { empresaSchema, type EmpresaInput } from "@/lib/validations/auth";
import {
  handleRNCChange,
  handleCedulaChange,
  handleRNCPaste,
  handleCedulaPaste,
} from "@/lib/utils/formatters";

export default function OnboardingEmpresa() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const supabase = createClient();

  const form = useForm<EmpresaInput>({
    resolver: zodResolver(empresaSchema),
    defaultValues: {
      nombre_empresa: "",
      rnc: "",
      tipo_empresa: "SRL",
      representante_legal: "",
      cedula_representante: "",
      direccion_empresa: "",
      correo_empresa: "",
      telefono_empresa: "",
      pagina_web: "",
    },
  });

  const onSubmit = async (data: EmpresaInput) => {
    setIsLoading(true);

    try {
      // Obtener el usuario actual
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

      // Usar la función SECURITY DEFINER para crear la empresa y todas las relaciones
      // Esta función maneja la creación atomicamente y evita problemas de recursión RLS
      const { error: empresaError } = await supabase.rpc("setup_new_company", {
        p_user_id: user.id,
        p_nombre_empresa: data.nombre_empresa,
        p_rnc: data.rnc,
        p_tipo_empresa: data.tipo_empresa,
        p_representante_legal: data.representante_legal,
        p_cedula_representante: data.cedula_representante,
        p_direccion_empresa: data.direccion_empresa,
        p_correo_empresa: data.correo_empresa,
        p_telefono_empresa: data.telefono_empresa,
        p_pagina_web: data.pagina_web || null,
      });

      if (empresaError) {
        console.error("Error creando empresa:", empresaError);
        toast.error("Error al crear empresa", {
          description: empresaError.message,
        });
        return;
      }

      toast.success("¡Empresa creada exitosamente!", {
        description: "Bienvenido a Formulici.",
      });

      // Limpiar el flag de onboarding pendiente
      localStorage.removeItem("pending_onboarding");

      // Redirigir al dashboard
      router.push("/");
      router.refresh();
    } catch (error) {
      console.error("Error inesperado:", error);
      toast.error("Ocurrió un error inesperado", {
        description: "Por favor intenta de nuevo más tarde.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4 py-8 md:px-8 overflow-x-hidden">
      <div className="w-full max-w-2xl space-y-8 py-12">
        <div className="space-y-4 text-center">
          <div className="relative mx-auto h-20 w-20 mb-4">
            <Image src="/logo.png" alt="Formulici Logo" fill className="object-contain" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Datos de tu Empresa</h1>
          <p className="text-muted-foreground">
            Para comenzar con Formulici, necesitamos algunos datos de tu empresa. Estos se usarán en documentos
            oficiales y comunicaciones.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Información Legal</h2>

              <FormField
                control={form.control}
                name="nombre_empresa"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre de la Empresa</FormLabel>
                    <FormControl>
                      <Input placeholder="Innovación Tecnológica SK SRL" {...field} />
                    </FormControl>
                    <FormDescription>Nombre legal completo de tu empresa</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="rnc"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>RNC</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          onChange={(e) => handleRNCChange(e, field.onChange)}
                          onPaste={(e) => handleRNCPaste(e, field.onChange)}
                          maxLength={14}
                        />
                      </FormControl>
                      <FormDescription>Formato: XXX-XXXXX-X</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="tipo_empresa"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Empresa</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona el tipo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="SRL">SRL</SelectItem>
                          <SelectItem value="EIRL">EIRL</SelectItem>
                          <SelectItem value="S.A.">S.A.</SelectItem>
                          <SelectItem value="Persona Física">Persona Física</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="representante_legal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Representante Legal</FormLabel>
                      <FormControl>
                        <Input placeholder="Pablo Holguín" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="cedula_representante"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cédula del Representante</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          onChange={(e) => handleCedulaChange(e, field.onChange)}
                          onPaste={(e) => handleCedulaPaste(e, field.onChange)}
                          maxLength={13}
                        />
                      </FormControl>
                      <FormDescription>Formato: XXX-XXXXXXX-X</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Información de Contacto</h2>

              <FormField
                control={form.control}
                name="direccion_empresa"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dirección</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Av. Winston Churchill, Santo Domingo" {...field} />
                    </FormControl>
                    <FormDescription>Dirección física de la empresa</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="correo_empresa"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email de la Empresa</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="contacto@ithesk.do" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="telefono_empresa"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Teléfono de la Empresa</FormLabel>
                      <FormControl>
                        <Input type="tel" placeholder="+1 809 555 4444" {...field} />
                      </FormControl>
                      <FormDescription>Formato internacional</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="pagina_web"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Página Web (Opcional)</FormLabel>
                    <FormControl>
                      <Input type="url" placeholder="https://www.ithesk.do" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="pt-6">
              <Button className="w-full" type="submit" disabled={isLoading} size="lg">
                {isLoading ? "Creando empresa..." : "Completar Registro"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
