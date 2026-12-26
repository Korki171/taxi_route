import type { MetadataRoute } from "next";
import { appUrl } from "@/server/email";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/dashboard", "/boerse", "/flotte", "/fahrer", "/nachrichten", "/abrechnung", "/statistik", "/organization", "/konto", "/bestellen/", "/lang/"] },
    sitemap: appUrl("/sitemap.xml"),
  };
}
