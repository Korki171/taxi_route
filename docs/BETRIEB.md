# Betrieb

Was bei Störungen zu tun ist und was außerhalb des Codes eingestellt werden muss.

## Einmal einrichten

| Was | Wo |
|---|---|
| `CRON_SECRET` (lange Zufallszeichenfolge) | gleicher Wert in Vercel (Environment Variables, Production) und in GitHub (Settings → Secrets and variables → Actions). Zuerst GitHub, dann Vercel mit neuem Deployment, sonst schlägt der Zeitgeber dazwischen fehl. |
| `ALERT_EMAIL` | Vercel, Production. Empfänger für Fehlermeldungen; ohne Angabe gehen sie an die Plattformadmins. |
| Ausgabengrenze | Vercel: Settings → Billing → Spend Management. Supabase: Organization → Billing → Spend Cap. Resend: Tarif und Tageslimit prüfen. |
| Besucherzahlen, Ladezeiten | Vercel: Analytics und Speed Insights einschalten, Datenschutztext ergänzen, dann `WEB_ANALYTICS=1` setzen und neu deployen. Erfasst werden nur die Startseite und die öffentlichen Seiten mit Fußbereich. |
| Schutz für `main` | GitHub: Settings → Branches → Regel für `main`: Pull Request und grüner Test Pflicht. |
| DMARC | DNS der Domain: Eintrag `_dmarc` erst mit `p=none` und Berichtsadresse beobachten, dann `p=quarantine`. SPF und DKIM gibt Resend vor. |
| Testumgebung | Eigenes Supabase-Projekt anlegen und dessen `DATABASE_URL` in Vercel nur für **Preview** setzen. Nie die Produktionsdatenbank für Preview verwenden: Vorschauen führen Migrationen aus. |

## Überwachung

- `GET /api/health` prüft Website und Datenbank (200 oder 503).
- Der GitHub-Ablauf `Weitergabe` ruft die Adresse alle fünf Minuten auf. Schlägt er fehl, schickt GitHub eine
  E-Mail an die Person, die den Zeitplan zuletzt geändert hat. Er läuft erst, wenn er auf `main` liegt, und
  GitHub startet geplante Läufe manchmal verspätet.
- Serverfehler stehen als JSON-Zeile in Vercel unter Logs. Dazu kommt höchstens eine E-Mail pro Stunde und Stelle.
  Fehler, die nur im Browser auftreten, werden nicht gemeldet.
- Kurzer Test nach einem Deployment: `node scripts/smoke.mjs https://www.transferborsa.com`

## Zurück zur vorigen Version

1. Vercel → Deployments → letztes gutes Production-Deployment → **Instant Rollback**. Das dauert Sekunden.
2. Die Datenbank bleibt dabei auf dem neuen Stand. Darum dürfen Migrationen nur ergänzen (neue Spalten mit
   Vorgabe oder leer). Spalten löschen oder umbenennen erst in einem späteren Deployment.
3. Danach den Fehler auf `main` mit `git revert` zurücknehmen, sonst bringt ihn der nächste Merge wieder.
4. Ist eine Migration selbst fehlgeschlagen: Ursache beheben, dann
   `npx prisma migrate resolve --rolled-back <name>` und neu deployen.

## Datensicherung

- Supabase → Database → Backups: prüfen, ob der Tarif tägliche Sicherungen enthält. Der kostenlose Tarif hat keine.
- Zusätzliche Sicherung von Hand (Verbindung in der Umgebungsvariable `SICHERUNG_URL`, nie im Befehl):
  `pg_dump "$SICHERUNG_URL" --schema=public --no-owner --format=custom --file=transferborsa.dump`
- Die Datei enthält Kundendaten: verschlüsselt ablegen, nach 30 Tagen löschen.

### Rücksicherung üben (vor dem Start und dann alle drei Monate)

1. Leeres Supabase-Projekt oder lokale Datenbank anlegen, nie die Produktion.
2. `pg_restore --no-owner --clean --if-exists --dbname="$UEBUNG_URL" transferborsa.dump`
3. App lokal damit starten, `node scripts/smoke.mjs`, anmelden, eine Buchung öffnen.
4. Datum und Dauer hier eintragen, Übungsdatenbank löschen.

| Datum | Dauer | Ergebnis |
|---|---|---|
| noch nicht geübt | | |

## Schlüssel wechseln

Sofort, wenn ein Schlüssel irgendwo sichtbar war (Chat, Screenshot, Repository). Reihenfolge: neuen Schlüssel
erzeugen, in Vercel eintragen, neu deployen, prüfen, alten Schlüssel löschen.

- Datenbankpasswort: Supabase → Database → Settings → Reset password, danach `DATABASE_URL`. Die App ist
  dazwischen kurz ohne Datenbank.
- `RESEND_API_KEY`: Resend → API Keys.
- `CRON_SECRET`: in GitHub und Vercel zugleich.
- `VAPID_*`: nur im Notfall, danach müssen alle ihre Mitteilungen neu einschalten.
