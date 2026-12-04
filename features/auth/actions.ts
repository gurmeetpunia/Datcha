"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPublicEnv } from "@/lib/env";
import { t } from "@/lib/i18n";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/supabase/middleware";
import { emailSchema, otpSchema } from "./schema";

export type AuthState = {
  ok: boolean;
  /** Set once a code has been sent, so the form moves to the code step. */
  email?: string;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

const notConfigured: AuthState = { ok: false, message: t("auth.notConfigured") };

/** Step 1 of email sign-in: send a 6-digit code. Creates the account on first use. */
export async function sendOtp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!getPublicEnv()) return notConfigured;
  const raw = String(formData.get("email") ?? "");
  const parsed = emailSchema.safeParse(raw);
  // On errors, echo the typed email back (ok=false keeps the form on the email step).
  if (!parsed.success) return { ok: false, email: raw, fieldErrors: { email: [parsed.error.issues[0]?.message ?? ""] } };

  const supabase = await createClient();
  const next = safeNextPath(String(formData.get("next") ?? ""), "/onboarding");
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      shouldCreateUser: true,
      // The email carries a 6-digit code (supabase/templates/magic_link.html). If a project still
      // uses Supabase's default link template, the link lands on /auth/callback and works too.
      emailRedirectTo: `${await requestOrigin()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) {
    return {
      ok: false,
      email: parsed.data,
      message: error.status === 429 ? t("auth.rateLimited") : t("auth.sendFailed"),
    };
  }
  return { ok: true, email: parsed.data, message: t("auth.codeSent", { email: parsed.data }) };
}

/** Step 2 of email sign-in: verify the code, then let the proxy route onward. */
export async function verifyOtp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!getPublicEnv()) return notConfigured;
  const parsed = otpSchema.safeParse({ email: formData.get("email"), token: formData.get("token") });
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) {
    return { ok: false, email, fieldErrors: { token: [parsed.error.issues[0]?.message ?? ""] } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.token,
    type: "email",
  });
  if (error) return { ok: false, email, fieldErrors: { token: [t("auth.codeWrong")] } };

  redirect(safeNextPath(String(formData.get("next") ?? ""), "/onboarding"));
}

async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return host ? `${proto}://${host}` : siteUrl;
}

/** Google sign-in: hand off to Supabase's OAuth flow, which returns to /auth/callback. */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  if (!getPublicEnv()) redirect("/auth?error=not_configured");
  const supabase = await createClient();
  const next = safeNextPath(String(formData.get("next") ?? ""), "/onboarding");
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await requestOrigin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/auth?error=oauth");
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  if (getPublicEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
