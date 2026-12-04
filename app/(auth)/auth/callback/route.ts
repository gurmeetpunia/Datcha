import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/supabase/middleware";

/**
 * Return URL for Google OAuth and for email sign-in links. Supabase's default email links arrive
 * with `?code=` (PKCE, so they must be opened in the browser that asked for them); custom
 * templates can send `?token_hash=&type=` instead, which works in any browser.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(url.searchParams.get("next"), "/onboarding");
  const fail = NextResponse.redirect(new URL("/auth?error=callback", url.origin));

  if (!getPublicEnv()) return fail;
  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return fail;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) return fail;
  } else {
    return fail;
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
