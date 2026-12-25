"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const TEXT = {
  de: { title: "Das hat nicht geklappt", text: "Die Seite konnte nicht geladen werden. Versuchen Sie es noch einmal. Ob eine Übernahme oder Buchung gespeichert wurde, sehen Sie unter „Meine Aufträge“.", retry: "Noch einmal versuchen", home: "Zur Übersicht", ref: "Fehlernummer" },
  en: { title: "That did not work", text: "The page could not be loaded. Please try again. Check “My orders” to see whether a booking was saved.", retry: "Try again", home: "To the overview", ref: "Error reference" },
  tr: { title: "Bu işlem başarısız oldu", text: "Sayfa yüklenemedi. Lütfen tekrar deneyin. Bir üstlenmenin veya rezervasyonun kaydedilip kaydedilmediğini “İşlerim” bölümünde görebilirsiniz.", retry: "Tekrar dene", home: "Genel bakışa git", ref: "Hata numarası" },
  bs: { title: "Nešto nije uspjelo", text: "Stranica se nije mogla učitati. Pokušajte ponovo. Da li je preuzimanje ili rezervacija sačuvana, vidite pod „Moji nalozi“.", retry: "Pokušaj ponovo", home: "Na pregled", ref: "Broj greške" },
};

/** Fehlerseite der App. Texte stehen hier, weil sie auch ohne Server funktionieren müssen. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [lang, setLang] = useState<keyof typeof TEXT>("de");
  useEffect(() => {
    const page = document.documentElement.lang;
    if (page in TEXT) setLang(page as keyof typeof TEXT);
    console.error(error);
  }, [error]);
  const x = TEXT[lang];
  return (
    <main id="main" className="legal">
      <div className="legal-top"><Link href="/" className="wordmark">Transferborsa</Link></div>
      <h1>{x.title}</h1>
      <p>{x.text}</p>
      <div className="actions-row gap-top">
        <button type="button" className="accent" onClick={reset}>{x.retry}</button>
        <a href="/dashboard" className="btn secondary">{x.home}</a>
      </div>
      {error.digest && <p className="price-note gap-top">{x.ref}: {error.digest}</p>}
    </main>
  );
}
