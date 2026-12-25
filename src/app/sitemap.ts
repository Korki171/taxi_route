import type { MetadataRoute } from "next";
import { appUrl } from "@/server/email";

/** Nur die öffentlichen Seiten; alles andere steht hinter der Anmeldung. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/preise", "/register", "/login", "/impressum", "/datenschutz", "/nutzungsbedingungen"].map((p) => ({ url: appUrl(p) }));
}
