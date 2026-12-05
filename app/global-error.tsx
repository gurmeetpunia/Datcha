"use client";

import { t } from "@/lib/i18n";

// Replaces the root layout when it fails, so it can't rely on globals.css, fonts or the theme
// provider: everything it needs is inline, and it follows the system colour scheme.
const css = `
  :root { color-scheme: light dark; }
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 24px;
    font-family: system-ui, sans-serif; background: #F8F4ED; color: #2B2220; text-align: center; }
  h1 { font-family: Georgia, serif; font-size: 32px; line-height: 1.15; margin: 0 0 12px; }
  p { margin: 0 0 24px; line-height: 1.5; color: #6B5C57; max-width: 28rem; }
  button { font: inherit; font-weight: 600; min-height: 44px; padding: 0 24px; border: 0;
    border-radius: 999px; background: #7A2E3A; color: #F8F4ED; cursor: pointer; }
  button:focus-visible { outline: 3px solid #D9825B; outline-offset: 2px; }
  @media (prefers-color-scheme: dark) {
    body { background: #211C1A; color: #F3E9DC; }
    p { color: #BFAFA6; }
    button { background: #E8957A; color: #211C1A; }
  }
`;

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en-IN">
      <head>
        <title>{t("status.errorTitle")}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{css}</style>
      </head>
      <body>
        <main>
          <h1>{t("status.errorTitle")}</h1>
          <p>{t("status.errorBody")}</p>
          <button type="button" onClick={() => retry()}>
            {t("status.retry")}
          </button>
        </main>
      </body>
    </html>
  );
}
