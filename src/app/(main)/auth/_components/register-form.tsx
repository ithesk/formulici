"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { registroUsuarioSchema, type RegistroUsuarioInput } from "@/lib/validations/auth";

export function RegisterForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const supabase = createClient();

  const form = useForm<RegistroUsuarioInput>({
    resolver: zodResolver(registroUsuarioSchema),
    defaultValues: {
      nombre_completo: "",
      email: "",
      password: "",
      confirmPassword: "",
      telefono: "",
    },
  });

  const onSubmit = async (data: RegistroUsuarioInput) => {
    setIsLoading(true);

    try {
      const { error, data: authData } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            nombre_completo: data.nombre_completo,
            telefono: data.telefono || null,
          },
        },
      });

      if (error) {
        console.error("Error en signup:", error);
        toast.error("Error en el registro", {
          description: error.message,
        });
        return;
      }

      console.log("Usuario creado:", authData.user?.id);

      toast.success("¡Registro exitoso!", {
        description: "Ahora configura tu cuenta para comenzar.",
      });

      // Esperar un momento para que el trigger de Supabase cree el perfil
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Redirigir a la página de setup para elegir crear o unirse a empresa
      console.log("Redirigiendo a /setup");
      router.push("/setup");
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
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="nombre_completo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre Completo</FormLabel>
              <FormControl>
                <Input
                  id="nombre_completo"
                  type="text"
                  placeholder="Pablo Holguín"
                  autoComplete="name"
                  {...field}
                />
              </FormControl>
              <FormDescription>Este nombre se usará en emails y bitácora</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input id="email" type="email" placeholder="ejemplo@ithesk.do" autoComplete="email" {...field} />
              </FormControl>
              <FormDescription>Tu email principal de autenticación</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="telefono"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Teléfono (Opcional)</FormLabel>
              <FormControl>
                <Input id="telefono" type="tel" placeholder="+1 809 555 1234" autoComplete="tel" {...field} />
              </FormControl>
              <FormDescription>Formato internacional (E.164)</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contraseña</FormLabel>
              <FormControl>
                <Input id="password" type="password" placeholder="••••••••" autoComplete="new-password" {...field} />
              </FormControl>
              <FormDescription>Mínimo 8 caracteres, con mayúsculas, minúsculas y números</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirmar Contraseña</FormLabel>
              <FormControl>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  autoComplete="new-password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button className="w-full" type="submit" disabled={isLoading}>
          {isLoading ? "Registrando..." : "Registrarse"}
        </Button>
      </form>
    </Form>
  );
}
