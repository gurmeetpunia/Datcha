import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/supabase/middleware";

/** OAuth (Google) return URL: swaps the one-time code for a session cookie. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"), "/onboarding");

  if (!code || !getPublicEnv()) {
    return NextResponse.redirect(new URL("/auth?error=callback", url.origin));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/auth?error=callback", url.origin));
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
