import { type NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { fetchCurrentCompany } from "@/lib/utils/current-company";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error, data } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // Determinar a dónde redirigir
      let redirectPath = "/setup"; // Por defecto, ir a setup

      const company = await fetchCurrentCompany(supabase, data.user.id);

      if (company) {
        redirectPath = company.branding_completed ? "/dashboard" : "/setup/branding";
      }

      // Si hay un parámetro "next", usarlo
      const nextParam = searchParams.get("next");
      if (nextParam && nextParam !== "/") {
        redirectPath = nextParam;
      }

      const forwardedHost = request.headers.get("x-forwarded-host");
      const isLocalEnv = process.env.NODE_ENV === "development";

      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${redirectPath}`);
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${redirectPath}`);
      } else {
        return NextResponse.redirect(`${origin}${redirectPath}`);
      }
    }
  }

  // return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/auth/auth-code-error`);
}
