import type { Metadata } from "next";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource-variable/geist/wght.css";
import "./globals.css";
import { NativeApp } from "@/components/NativeApp";
import { getI18n } from "@/server/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: "Transferborsa", description: t("Die Börse für Taxi- und Transferunternehmen: Fahrten weitergeben, Aufträge übernehmen, Leerfahrten füllen.") };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale } = await getI18n();
  return (
    <html lang={locale}>
      <body>
        {children}
        <NativeApp />
      </body>
    </html>
  );
}
