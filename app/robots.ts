import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/discover", "/likes", "/matches", "/chats", "/me", "/settings", "/onboarding", "/admin", "/styleguide"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
