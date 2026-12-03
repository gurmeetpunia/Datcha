import { ImageResponse } from "next/og";
import { t } from "@/lib/i18n";

export const alt = t("meta.ogAlt");
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social share card: burgundy cover with the tagline. Uses the default OG font (no network fetch at build). */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#642D3A",
          color: "#FFFDF9",
          padding: "72px 84px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 64, fontStyle: "italic", fontWeight: 700 }}>{t("brand.name")}</div>
          <div
            style={{
              display: "flex",
              fontSize: 24,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: "#F0C7AE",
            }}
          >
            {t("landing.kicker")}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 104, lineHeight: 1, fontWeight: 700, maxWidth: 900 }}>
          {t("brand.tagline")}
        </div>
        <div style={{ display: "flex", height: 14, width: 220, background: "#C76E52", borderRadius: 999 }} />
      </div>
    ),
    { ...size },
  );
}
