import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();

  // Verificar autenticación
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Obtener perfil del usuario con información de empresa
  const { data: perfil } = await supabase
    .from("perfiles")
    .select(
      `
      *,
      empresas (
        id,
        nombre_empresa,
        rnc,
        tipo_empresa
      )
    `
    )
    .eq("id", user.id)
    .single();

  // Si no tiene empresa, redirigir a setup
  if (!perfil?.empresa_id) {
    redirect("/setup");
  }

  const empresa = perfil.empresas as {
    id: string;
    nombre_empresa: string;
    rnc: string;
    tipo_empresa: string;
  } | null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            ¡Bienvenido a Formulici!
          </h1>
          <p className="mt-2 text-gray-600">
            Sistema de gestión de licitaciones públicas
          </p>
        </div>

        {/* User Info Card */}
        <div className="mb-6 rounded-lg bg-white p-6 shadow-md">
          <h2 className="mb-4 text-xl font-semibold text-gray-800">
            Información de Usuario
          </h2>
          <div className="space-y-2">
            <p className="text-gray-700">
              <span className="font-medium">Nombre:</span>{" "}
              {perfil.nombre_completo}
            </p>
            <p className="text-gray-700">
              <span className="font-medium">Email:</span> {user.email}
            </p>
            {perfil.telefono && (
              <p className="text-gray-700">
                <span className="font-medium">Teléfono:</span>{" "}
                {perfil.telefono}
              </p>
            )}
            <p className="text-gray-700">
              <span className="font-medium">Rol:</span> {perfil.rol}
            </p>
          </div>
        </div>

        {/* Company Info Card */}
        {empresa && (
          <div className="mb-6 rounded-lg bg-white p-6 shadow-md">
            <h2 className="mb-4 text-xl font-semibold text-gray-800">
              Información de Empresa
            </h2>
            <div className="space-y-2">
              <p className="text-gray-700">
                <span className="font-medium">Empresa:</span>{" "}
                {empresa.nombre_empresa}
              </p>
              <p className="text-gray-700">
                <span className="font-medium">RNC:</span> {empresa.rnc}
              </p>
              <p className="text-gray-700">
                <span className="font-medium">Tipo:</span> {empresa.tipo_empresa}
              </p>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="rounded-lg bg-white p-6 shadow-md">
          <h2 className="mb-4 text-xl font-semibold text-gray-800">
            Acciones Rápidas
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg border-2 border-gray-200 p-4 transition-colors hover:border-blue-500">
              <h3 className="mb-2 font-semibold text-gray-800">
                📋 Licitaciones
              </h3>
              <p className="text-sm text-gray-600">
                Gestiona tus procesos de licitación
              </p>
              <p className="mt-2 text-xs text-gray-500">(Próximamente)</p>
            </div>

            <div className="rounded-lg border-2 border-gray-200 p-4 transition-colors hover:border-blue-500">
              <h3 className="mb-2 font-semibold text-gray-800">
                📄 Documentos
              </h3>
              <p className="text-sm text-gray-600">
                Genera documentos y formularios
              </p>
              <p className="mt-2 text-xs text-gray-500">(Próximamente)</p>
            </div>

            <div className="rounded-lg border-2 border-gray-200 p-4 transition-colors hover:border-blue-500">
              <h3 className="mb-2 font-semibold text-gray-800">
                💰 Cotizaciones
              </h3>
              <p className="text-sm text-gray-600">
                Administra cotizaciones y presupuestos
              </p>
              <p className="mt-2 text-xs text-gray-500">(Próximamente)</p>
            </div>

            <div className="rounded-lg border-2 border-gray-200 p-4 transition-colors hover:border-blue-500">
              <h3 className="mb-2 font-semibold text-gray-800">
                👥 Usuarios
              </h3>
              <p className="text-sm text-gray-600">
                Gestiona usuarios y permisos
              </p>
              <p className="mt-2 text-xs text-gray-500">(Próximamente)</p>
            </div>

            <div className="rounded-lg border-2 border-gray-200 p-4 transition-colors hover:border-blue-500">
              <h3 className="mb-2 font-semibold text-gray-800">
                ⚙️ Configuración
              </h3>
              <p className="text-sm text-gray-600">
                Configura tu empresa y preferencias
              </p>
              <p className="mt-2 text-xs text-gray-500">(Próximamente)</p>
            </div>

            <div className="rounded-lg border-2 border-gray-200 p-4 transition-colors hover:border-blue-500">
              <h3 className="mb-2 font-semibold text-gray-800">
                📊 Reportes
              </h3>
              <p className="text-sm text-gray-600">
                Visualiza estadísticas y reportes
              </p>
              <p className="mt-2 text-xs text-gray-500">(Próximamente)</p>
            </div>
          </div>
        </div>

        {/* Next Steps */}
        <div className="mt-6 rounded-lg border-2 border-blue-200 bg-blue-50 p-6">
          <h2 className="mb-3 text-lg font-semibold text-blue-900">
            🚀 Próximos pasos
          </h2>
          <ul className="space-y-2 text-sm text-blue-800">
            <li>✓ Cuenta creada y verificada</li>
            <li>✓ Empresa configurada</li>
            <li className="font-medium">
              → Explora las funcionalidades del sistema
            </li>
            <li>→ Invita a miembros de tu equipo</li>
            <li>→ Comienza a gestionar tus licitaciones</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
