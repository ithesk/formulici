# Guía de Uso: Sistema de Invitaciones y Solicitudes

Esta guía muestra cómo usar las funciones del sistema de invitaciones y solicitudes de acceso en Formulici.

## Tabla de Contenidos

1. [Crear Invitaciones](#crear-invitaciones)
2. [Gestionar Invitaciones](#gestionar-invitaciones)
3. [Aprobar Solicitudes](#aprobar-solicitudes)
4. [Ejemplos de Componentes](#ejemplos-de-componentes)

## Crear Invitaciones

### Desde el Código

```typescript
import { crearInvitacion } from "@/lib/utils/invitaciones";
import { toast } from "sonner";

async function invitarUsuario() {
  const result = await crearInvitacion(
    "uuid-de-empresa",
    "usuario@ejemplo.com",
    "analista", // rol: "owner" | "admin" | "analista" | "viewer"
    7 // días de expiración (default: 7)
  );

  if (result.success) {
    toast.success("Invitación creada", {
      description: `Envía este enlace: ${result.url}`,
    });

    // Copiar al portapapeles
    navigator.clipboard.writeText(result.url);
  } else {
    toast.error("Error", { description: result.error });
  }
}
```

### Desde SQL/Supabase Dashboard

```sql
-- Crear una invitación que expira en 7 días
SELECT * FROM crear_invitacion(
  'uuid-de-empresa',     -- empresa_id
  'usuario@ejemplo.com', -- email
  'analista',            -- rol
  7                      -- días de expiración
);

-- Resultado:
-- token: "abc123xyz..."
-- url: "https://formulici.com/setup/join?invite=abc123xyz..."
```

## Gestionar Invitaciones

### Ver Invitaciones Activas

```typescript
import { obtenerInvitacionesEmpresa } from "@/lib/utils/invitaciones";

async function mostrarInvitaciones() {
  const { success, invitaciones, error } = await obtenerInvitacionesEmpresa(
    "uuid-de-empresa"
  );

  if (success) {
    invitaciones.forEach((inv) => {
      console.log({
        email: inv.email,
        rol: inv.rol_asignado,
        estado: inv.estado,
        expira: inv.fecha_expiracion,
        invitadoPor: inv.perfiles?.nombre_completo,
      });
    });
  }
}
```

### Cancelar una Invitación

```typescript
import { cancelarInvitacion } from "@/lib/utils/invitaciones";
import { toast } from "sonner";

async function cancelar(invitacionId: string) {
  const { success, error } = await cancelarInvitacion(invitacionId);

  if (success) {
    toast.success("Invitación cancelada");
  } else {
    toast.error("Error al cancelar", { description: error });
  }
}
```

### Reenviar Invitación

```typescript
import { reenviarInvitacion } from "@/lib/utils/invitaciones";
import { toast } from "sonner";

async function reenviar() {
  const result = await reenviarInvitacion(
    "uuid-de-empresa",
    "usuario@ejemplo.com",
    "analista",
    7
  );

  if (result.success) {
    toast.success("Invitación reenviada", {
      description: "Se generó un nuevo enlace",
    });
    // Enviar email con result.url
  }
}
```

## Aprobar Solicitudes

### Ver Solicitudes Pendientes

```typescript
import { obtenerSolicitudesPendientes } from "@/lib/utils/invitaciones";

async function verSolicitudes() {
  const { success, solicitudes, error } = await obtenerSolicitudesPendientes(
    "uuid-de-empresa"
  );

  if (success) {
    solicitudes.forEach((sol) => {
      console.log({
        usuario: sol.perfiles.nombre_completo,
        email: sol.perfiles.email,
        mensaje: sol.mensaje,
        fecha: sol.created_at,
      });
    });
  }
}
```

### Aprobar Solicitud

```typescript
import { aprobarSolicitud } from "@/lib/utils/invitaciones";
import { toast } from "sonner";

async function aprobar(solicitudId: string) {
  const { success, error } = await aprobarSolicitud(
    solicitudId,
    "analista" // rol a asignar
  );

  if (success) {
    toast.success("Solicitud aprobada", {
      description: "El usuario ya puede acceder",
    });
    // Aquí puedes enviar un email de confirmación al usuario
  } else {
    toast.error("Error al aprobar", { description: error });
  }
}
```

### Rechazar Solicitud

```typescript
import { rechazarSolicitud } from "@/lib/utils/invitaciones";
import { toast } from "sonner";

async function rechazar(solicitudId: string) {
  const { success, error } = await rechazarSolicitud(solicitudId);

  if (success) {
    toast.success("Solicitud rechazada");
  } else {
    toast.error("Error al rechazar", { description: error });
  }
}
```

## Ejemplos de Componentes

### Componente: Crear Invitación

```tsx
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { crearInvitacion } from "@/lib/utils/invitaciones";

const schema = z.object({
  email: z.string().email("Email inválido"),
  rol: z.enum(["owner", "admin", "analista", "viewer"]),
  diasExpiracion: z.number().min(1).max(30),
});

interface CrearInvitacionFormProps {
  empresaId: string;
  onSuccess?: () => void;
}

export function CrearInvitacionForm({
  empresaId,
  onSuccess,
}: CrearInvitacionFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      rol: "analista" as const,
      diasExpiracion: 7,
    },
  });

  const onSubmit = async (data: z.infer<typeof schema>) => {
    setIsLoading(true);

    const result = await crearInvitacion(
      empresaId,
      data.email,
      data.rol,
      data.diasExpiracion
    );

    if (result.success) {
      setInviteUrl(result.url!);
      toast.success("Invitación creada exitosamente");
      form.reset();
      onSuccess?.();
    } else {
      toast.error("Error al crear invitación", {
        description: result.error,
      });
    }

    setIsLoading(false);
  };

  const copiarEnlace = () => {
    if (inviteUrl) {
      navigator.clipboard.writeText(inviteUrl);
      toast.success("Enlace copiado al portapapeles");
    }
  };

  return (
    <div className="space-y-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email del Usuario</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="usuario@ejemplo.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="rol"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Rol</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="viewer">Viewer (Solo lectura)</SelectItem>
                    <SelectItem value="analista">Analista</SelectItem>
                    <SelectItem value="admin">Administrador</SelectItem>
                    <SelectItem value="owner">Propietario</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="diasExpiracion"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Días de Expiración</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={1}
                    max={30}
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? "Creando..." : "Crear Invitación"}
          </Button>
        </form>
      </Form>

      {inviteUrl && (
        <div className="p-4 bg-muted rounded-lg space-y-2">
          <p className="text-sm font-medium">Enlace de invitación generado:</p>
          <div className="flex gap-2">
            <Input value={inviteUrl} readOnly className="font-mono text-xs" />
            <Button
              size="icon"
              variant="outline"
              onClick={copiarEnlace}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Comparte este enlace con el usuario. Es válido por{" "}
            {form.watch("diasExpiracion")} días.
          </p>
        </div>
      )}
    </div>
  );
}
```

### Componente: Lista de Solicitudes Pendientes

```tsx
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, X, User, Mail, Calendar } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  obtenerSolicitudesPendientes,
  aprobarSolicitud,
  rechazarSolicitud,
} from "@/lib/utils/invitaciones";

interface SolicitudesPendientesProps {
  empresaId: string;
}

export function SolicitudesPendientes({
  empresaId,
}: SolicitudesPendientesProps) {
  const [solicitudes, setSolicitudes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [procesando, setProcesando] = useState<string | null>(null);

  const cargarSolicitudes = async () => {
    const { success, solicitudes: data } = await obtenerSolicitudesPendientes(
      empresaId
    );
    if (success) {
      setSolicitudes(data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    cargarSolicitudes();
  }, [empresaId]);

  const handleAprobar = async (solicitudId: string, rol: string) => {
    setProcesando(solicitudId);

    const { success, error } = await aprobarSolicitud(solicitudId, rol as any);

    if (success) {
      toast.success("Solicitud aprobada");
      await cargarSolicitudes();
    } else {
      toast.error("Error al aprobar", { description: error });
    }

    setProcesando(null);
  };

  const handleRechazar = async (solicitudId: string) => {
    setProcesando(solicitudId);

    const { success, error } = await rechazarSolicitud(solicitudId);

    if (success) {
      toast.success("Solicitud rechazada");
      await cargarSolicitudes();
    } else {
      toast.error("Error al rechazar", { description: error });
    }

    setProcesando(null);
  };

  if (isLoading) {
    return <div>Cargando solicitudes...</div>;
  }

  if (solicitudes.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            No hay solicitudes pendientes
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {solicitudes.map((solicitud) => (
        <Card key={solicitud.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              {solicitud.perfiles.nombre_completo}
            </CardTitle>
            <CardDescription className="space-y-1">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                {solicitud.perfiles.email}
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {new Date(solicitud.created_at).toLocaleDateString("es-DO")}
              </div>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {solicitud.mensaje && (
              <div className="p-3 bg-muted rounded-md">
                <p className="text-sm">{solicitud.mensaje}</p>
              </div>
            )}

            <div className="flex gap-2 items-center">
              <Select
                defaultValue="analista"
                onValueChange={(rol) => {
                  // Guardar rol seleccionado temporalmente
                  (solicitud as any).rolTemporal = rol;
                }}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Seleccionar rol" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="viewer">Viewer</SelectItem>
                  <SelectItem value="analista">Analista</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>

              <Button
                size="sm"
                onClick={() =>
                  handleAprobar(
                    solicitud.id,
                    (solicitud as any).rolTemporal || "analista"
                  )
                }
                disabled={procesando === solicitud.id}
              >
                <Check className="h-4 w-4 mr-1" />
                Aprobar
              </Button>

              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleRechazar(solicitud.id)}
                disabled={procesando === solicitud.id}
              >
                <X className="h-4 w-4 mr-1" />
                Rechazar
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
```

### Uso en una Página de Administración

```tsx
// src/app/admin/invitaciones/page.tsx
"use client";

import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CrearInvitacionForm } from "@/components/invitaciones/crear-invitacion-form";
import { SolicitudesPendientes } from "@/components/invitaciones/solicitudes-pendientes";
import { createClient } from "@/lib/supabase/client";

export default function InvitacionesPage() {
  const [empresaId, setEmpresaId] = useState<string>("");
  const supabase = createClient();

  useEffect(() => {
    const getEmpresa = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: perfil } = await supabase
          .from("perfiles")
          .select("empresa_id")
          .eq("id", user.id)
          .single();

        if (perfil?.empresa_id) {
          setEmpresaId(perfil.empresa_id);
        }
      }
    };

    getEmpresa();
  }, []);

  if (!empresaId) {
    return <div>Cargando...</div>;
  }

  return (
    <div className="container max-w-4xl py-8">
      <h1 className="text-3xl font-bold mb-8">Gestión de Usuarios</h1>

      <Tabs defaultValue="invitar">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="invitar">Invitar Usuario</TabsTrigger>
          <TabsTrigger value="solicitudes">Solicitudes Pendientes</TabsTrigger>
        </TabsList>

        <TabsContent value="invitar" className="mt-6">
          <CrearInvitacionForm empresaId={empresaId} />
        </TabsContent>

        <TabsContent value="solicitudes" className="mt-6">
          <SolicitudesPendientes empresaId={empresaId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

## Integración con Emails

Para una implementación completa, deberías integrar un servicio de emails (como Resend, SendGrid, o el email de Supabase) para:

1. **Enviar invitaciones por email** con el enlace
2. **Notificar a admins** cuando hay nuevas solicitudes
3. **Confirmar aprobación** al usuario cuando su solicitud es aprobada

### Ejemplo con Resend

```typescript
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function enviarEmailInvitacion(
  email: string,
  url: string,
  nombreEmpresa: string
) {
  await resend.emails.send({
    from: "Formulici <noreply@formulici.com>",
    to: email,
    subject: `Invitación para unirte a ${nombreEmpresa}`,
    html: `
      <h1>Has sido invitado a ${nombreEmpresa}</h1>
      <p>Haz clic en el siguiente enlace para aceptar la invitación:</p>
      <a href="${url}">${url}</a>
      <p>Esta invitación expira en 7 días.</p>
    `,
  });
}
```

## Conclusión

Este sistema proporciona una manera flexible y segura de gestionar el acceso de usuarios a empresas en Formulici. Las funciones incluyen validación de permisos, manejo de errores, y son fáciles de integrar en cualquier componente de React.

Para más información, consulta el archivo `SETUP_FLOW_CHANGES.md`.
