"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInWithGoogle, sendOtp, verifyOtp, type AuthState } from "@/features/auth/actions";
import { t, type MessageKey } from "@/lib/i18n";

const initial: AuthState = { ok: false };

const callbackErrors: Record<string, MessageKey> = {
  callback: "auth.errorCallback",
  oauth: "auth.errorOauth",
  not_configured: "auth.notConfigured",
};

function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {messages[0]}
    </p>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

/**
 * Email OTP (two steps) plus Google. Both create the account on first use.
 * `configured` comes from the server, so the env schema (and zod) stay out of the browser bundle.
 */
export function AuthForm({ configured }: { configured: boolean }) {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
  const errorKey = callbackErrors[searchParams.get("error") ?? ""];

  const [sendState, sendAction, sending] = React.useActionState(sendOtp, initial);
  const [verifyState, verifyAction, verifying] = React.useActionState(verifyOtp, initial);
  const [editingEmail, setEditingEmail] = React.useState(false);
  const codeRef = React.useRef<HTMLInputElement>(null);

  const email = sendState.ok && !editingEmail ? sendState.email : undefined;

  React.useEffect(() => {
    if (email) codeRef.current?.focus();
  }, [email]);

  if (!configured) {
    return (
      <div role="status" className="rounded-[var(--radius-card)] border border-dashed border-champagne p-6 text-center dark:border-border">
        <p className="font-display text-2xl font-semibold text-strong">{t("auth.notConfigured")}</p>
        <p className="mt-2 text-sm text-muted-foreground">{t("auth.notConfiguredBody")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {errorKey ? (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {t(errorKey)}
        </p>
      ) : null}

      {email ? (
        <form action={verifyAction} className="flex flex-col gap-3" noValidate>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {sendState.message}
          </p>
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="next" value={next} />
          <Label htmlFor="token">{t("auth.codeLabel")}</Label>
          <Input
            ref={codeRef}
            id="token"
            name="token"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            className="text-center font-mono text-2xl tracking-[0.5em]"
            aria-invalid={verifyState.fieldErrors?.token ? true : undefined}
            aria-describedby={verifyState.fieldErrors?.token ? "token-error" : undefined}
          />
          <FieldError id="token-error" messages={verifyState.fieldErrors?.token} />
          <Button type="submit" size="lg" disabled={verifying}>
            {verifying ? t("onboarding.saving") : t("auth.verify")}
          </Button>
          <div className="flex flex-wrap justify-between gap-2">
            <Button type="button" variant="link" onClick={() => setEditingEmail(true)}>
              {t("auth.changeEmail")}
            </Button>
          </div>
        </form>
      ) : (
        <form
          action={(formData) => {
            setEditingEmail(false);
            sendAction(formData);
          }}
          className="flex flex-col gap-3"
          noValidate
        >
          <input type="hidden" name="next" value={next} />
          <Label htmlFor="email">{t("auth.emailLabel")}</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            key={sendState.email ?? ""}
            defaultValue={sendState.email}
            placeholder={t("auth.emailPlaceholder")}
            aria-invalid={sendState.fieldErrors?.email ? true : undefined}
            aria-describedby={sendState.fieldErrors?.email ? "email-error" : undefined}
          />
          <FieldError id="email-error" messages={sendState.fieldErrors?.email} />
          {!sendState.ok && sendState.message ? (
            <p role="alert" className="text-sm text-destructive">
              {sendState.message}
            </p>
          ) : null}
          <Button type="submit" size="lg" disabled={sending}>
            {sending ? t("onboarding.saving") : t("auth.sendCode")}
          </Button>
        </form>
      )}

      <div className="flex items-center gap-3 text-xs tracking-[0.14em] text-muted-foreground uppercase" aria-hidden>
        <span className="h-px flex-1 bg-champagne dark:bg-border" />
        {t("auth.or")}
        <span className="h-px flex-1 bg-champagne dark:bg-border" />
      </div>

      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <Button type="submit" variant="outline" size="lg" className="w-full">
          <GoogleMark />
          {t("auth.google")}
        </Button>
      </form>

      <p className="text-center text-xs text-muted-foreground">
        {t("auth.legal")}{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
          {t("auth.privacyLink")}
        </Link>
      </p>
    </div>
  );
}
