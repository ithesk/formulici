import Image from "next/image";
import Link from "next/link";

import { LoginForm } from "../../_components/login-form";

export default function LoginV1() {
  return (
    <div className="flex h-dvh">
      <div className="bg-primary hidden lg:block lg:w-1/3">
        <div className="flex h-full flex-col items-center justify-center p-12 text-center">
          <div className="space-y-6">
            <div className="relative mx-auto h-24 w-24">
              <Image src="/logo.png" alt="Formulici Logo" fill className="object-contain" priority />
            </div>
            <div className="space-y-2">
              <h1 className="text-primary-foreground text-5xl font-light">Bienvenido de nuevo</h1>
              <p className="text-primary-foreground/80 text-xl">Gestiona tus licitaciones de forma profesional</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-background flex w-full items-center justify-center p-8 lg:w-2/3">
        <div className="w-full max-w-md space-y-10 py-24 lg:py-32">
          <div className="space-y-4 text-center">
            <div className="relative mx-auto mb-4 h-16 w-16 lg:hidden">
              <Image src="/logo.png" alt="Formulici Logo" fill className="object-contain" />
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">Iniciar Sesión</h2>
            <p className="text-muted-foreground mx-auto max-w-xl">
              Ingresa tu email y contraseña para acceder a tu cuenta de Formulici.
            </p>
          </div>
          <div className="space-y-4">
            <LoginForm />
            <p className="text-muted-foreground text-center text-xs">
              ¿No tienes una cuenta?{" "}
              <Link href="register" className="text-primary font-medium hover:underline">
                Regístrate aquí
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
