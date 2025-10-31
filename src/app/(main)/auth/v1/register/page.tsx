import Image from "next/image";
import Link from "next/link";

import { RegisterForm } from "../../_components/register-form";

export default function RegisterV1() {
  return (
    <div className="flex min-h-dvh">
      <div className="bg-background flex w-full items-center justify-center p-8 lg:w-2/3">
        <div className="w-full max-w-md space-y-8 py-12 lg:py-16">
          <div className="space-y-4 text-center">
            <div className="relative mx-auto mb-4 h-16 w-16 lg:hidden">
              <Image src="/logo.png" alt="Formulici Logo" fill className="object-contain" />
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">Crear Cuenta</h2>
            <p className="text-muted-foreground mx-auto max-w-xl">
              Completa tus datos y empieza a gestionar tus licitaciones públicas de forma automática y profesional.
            </p>
          </div>
          <div className="space-y-4">
            <RegisterForm />
            <p className="text-muted-foreground text-center text-xs">
              ¿Ya tienes una cuenta?{" "}
              <Link href="login" className="text-primary font-medium hover:underline">
                Inicia sesión aquí
              </Link>
            </p>
          </div>
        </div>
      </div>

      <div className="bg-primary hidden lg:block lg:w-1/3">
        <div className="flex h-full flex-col items-center justify-center p-12 text-center">
          <div className="space-y-6">
            <div className="relative mx-auto h-24 w-24">
              <Image src="/logo.png" alt="Formulici Logo" fill className="object-contain" priority />
            </div>
            <div className="space-y-2">
              <h1 className="text-primary-foreground text-5xl font-light">¡Bienvenido!</h1>
              <p className="text-primary-foreground/80 text-xl">Estás en el lugar correcto</p>
            </div>
            <div className="text-primary-foreground/70 max-w-sm text-sm">
              <p className="mb-3 font-medium">Formulici te ayuda a:</p>
              <ul className="space-y-2 text-left">
                <li className="flex items-start gap-2">
                  <span className="text-primary-foreground mt-1">✓</span>
                  <span>Autollenar formularios de licitaciones automáticamente</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary-foreground mt-1">✓</span>
                  <span>Generar documentos oficiales con firma y sello digital</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary-foreground mt-1">✓</span>
                  <span>Gestionar bitácora de eventos y cotizaciones</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary-foreground mt-1">✓</span>
                  <span>Dar seguimiento completo a cada proceso de licitación</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
