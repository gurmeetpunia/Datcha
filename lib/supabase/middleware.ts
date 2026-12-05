import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

/** Routes that need a signed-in user. */
const APP_PREFIXES = ["/discover", "/likes", "/matches", "/chats", "/me", "/settings", "/admin"];
const ONBOARDING_PREFIX = "/onboarding";
const AUTH_PATH = "/auth";

function startsWithAny(pathname: string, prefixes: string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Only allow same-site relative paths as post-login destinations. */
export function safeNextPath(value: string | null | undefined, fallback = "/discover"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}

function redirectTo(request: NextRequest, pathname: string, from?: NextResponse, search?: Record<string, string>) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  for (const [key, value] of Object.entries(search ?? {})) url.searchParams.set(key, value);
  const response = NextResponse.redirect(url);
  // Carry refreshed auth cookies over to the redirect.
  from?.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
  return response;
}

/**
 * Refreshes the Supabase session cookie on every request and routes people:
 * signed out → /auth, signed in but not onboarded → /onboarding, onboarded → app.
 * Pages and actions still check the user themselves; this is routing, not security.
 */
export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApp = startsWithAny(pathname, APP_PREFIXES);
  const isOnboarding = startsWithAny(pathname, [ONBOARDING_PREFIX]);
  const isAuth = pathname === AUTH_PATH;

  const env = getPublicEnv();
  if (!env) {
    // Not configured yet: send protected routes to /auth, which explains what's missing.
    return isApp || isOnboarding ? redirectTo(request, AUTH_PATH) : NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // getUser() validates the token with Supabase Auth; don't trust the cookie alone.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (isApp || isOnboarding) return redirectTo(request, AUTH_PATH, response, { next: pathname });
    return response;
  }

  const onboarded = user.app_metadata?.onboarded === true;

  if (isAuth) return redirectTo(request, onboarded ? "/discover" : ONBOARDING_PREFIX, response);
  if (isApp && !onboarded) return redirectTo(request, ONBOARDING_PREFIX, response);
  if (isOnboarding && onboarded) return redirectTo(request, "/me", response);

  return response;
}
