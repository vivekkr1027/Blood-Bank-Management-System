import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { DEMO_SESSION_COOKIE } from "./lib/auth";
import { isSupabaseConfigured } from "./lib/env";

const PROTECTED_PREFIXES = ["/donor", "/hospital", "/staff", "/admin", "/pending-approval"];

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });

  // Refresh Supabase auth cookies when Supabase is configured
  if (isSupabaseConfigured()) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            );
          },
        },
      }
    );
    await supabase.auth.getUser();
  }

  const pathname = request.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  // Optimistic cookie presence check (full cryptographic & role/approval check happens server-side in DAL & Route Handlers)
  if (isProtected && !isSupabaseConfigured()) {
    const demoCookie = request.cookies.get(DEMO_SESSION_COOKIE)?.value;
    if (!demoCookie) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
