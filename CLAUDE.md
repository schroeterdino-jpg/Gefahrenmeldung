# Gefahrenmeldung: Regeln für die Arbeit

- Expo-App (nur Android): Formular für Gefahrenmeldungen am Arbeitsplatz mit Foto, Ausgabe als PDF (teilen/drucken).
- Alles einfach, groß, auf Deutsch, ohne Fachwörter.
- Kleine Schritte: ein Pull Request pro Schritt, direkt auf `main`. Dino testet am Handy.
- Nach grünen Prüfungen darf Claude selbst mergen und sagt danach Bescheid (mit Versionsnummer).
- Logik und PDF-Text: `src/bericht.js` (mit Tests), PDF-Aufbau (A4, eine Seite, pdf-lib): `src/pdf.js`. Oberfläche: `App.js`.
- Lokal nur `npm test` und `npm run check`; die volle Prüfung macht GitHub.
- Die APK steht nach jedem Merge unter Releases ("neueste").
