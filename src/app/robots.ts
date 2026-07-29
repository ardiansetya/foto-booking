import { SITE_URL } from "@/lib/constants";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/format-chat-client", "/pilih-foto", "/admin", "/pricelist"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
