# Übergabe (25.12.2026)

## Was Holger will (seine Worte, gekürzt)
- „eine Hülle, in die die Daten auf einer Seite reinkommen, das ist die eine App, und die andere Seite HumanMed“; ebenso
  „chemische Ordnung und Moleküldarstellung oder eine technische Sache wie Auto mit einer entsprechenden visuellen Darstellung reinpluggen“.
- Die Schnittstelle muss „in beide Richtungen reagieren und möglichst universal sein, wie bei einem MCP vielleicht“; auch MolView,
  eine Chemiedatenbank, eine Maschine in 3D, „oder statt Daten dann Prozesse“.
- „Versuche verschiedene Szenarien … Daten und Darstellung, die in Modulen sind, die auch einzeln in Apps laufen, so zu verbinden,
  dass sie auch in einer App laufen können. Es soll von Anfang an breit aufgestellt sein … sonst müssen wir nachher viel ändern.“
- „Es wird eine App, in die man die Module reinladen kann.“

Konzept als Dokument: https://claude.ai/artifact/ULXLi4MXUYjUVNXwkokMgA (vor den Erkenntnissen unten geschrieben)

## Was da ist
Die erste benutzbare Fassung: Startseite mit sechs Apps (`apps.json`), 15 Bausteine (`katalog.json`), Hülle fürs Handy und für
breite Bildschirme, hell und dunkel, Laden aus Liste, Adresse und Datei. Jedes Modul läuft auch allein.
Geprüft mit `node tests/pruefe.mjs` (32 Prüfungen, etwa 20 Sekunden; mit Suchwort nur ein Teil). Ansehen: `node tests/server.mjs`, dann Port 8801.
Neuer Baustein: Datei anlegen, Eintrag in `katalog.json`, bei Bedarf in `apps.json`.

## Was fehlt
- Installierbar und offline. Danach Eintrag in der App-Liste (`HolgerBuick/home`, `index.html`).

## Erkenntnisse, die nicht verloren gehen sollen
- „Abspielen“ braucht keine eigene Fähigkeit; Steuern geht über Aktionen, der Zustand einer Ansicht sind ihre Aktionswerte.
- Wenige allgemeine Ansichten ersetzen viele spezielle.
- Fremde Werkzeuge bindet man über ein Adressmuster ein. MolView und OpenStreetMap waren in der Arbeitsumgebung vom Netz gesperrt.
- Erklärungen müssen nicht nach HumanMed kopiert werden; sie kommen aus der Lern-App.
- Alle Ziele in `inhalte/bruecken.json` gibt es in den Datensätzen der Lern-App (geprüft 25.12.2026).
- `inhalte/humanmed.json` entsteht in `inhalte/bau.py` aus `vorarbeit/views.json`; vor dem Löschen von `vorarbeit/` ersetzen.
- Eine Kennung mit unbekanntem Paket wird erst nach 15 Sekunden als unbekannt gemeldet, weil Quellen spät kommen dürfen.

## HumanMed anschließen (später)
Repository `HolgerBuick/humanmed`, https://holgerbuick.github.io/humanmed/. Plan: Vertrag einbauen, `hallo` sofort, Modelle erst beim ersten
`zeige` laden, `kennt` aus einer Zuordnungsdatei, Antippen meldet `gewaehlt`, eigene Infokarte in der Hülle ausblenden.
Halbfertige frühere Verknüpfung: `vorarbeit/humanmed/` (Änderungen gegenüber Stand 21ead14, ungetestet; darin auch ein echter Fehler
behoben: Namen mit j, o oder i am Ende in `build/modelle.mjs`). `vorarbeit/views.json`: ältere Zuordnung Lern-App zu HumanMed.
Bis dahin zeigt `ansichten/fremd.html` die HumanMed-Seite über ihre Adresse, ohne Rückweg vom Antippen.
Die veröffentlichte Fassung wertet `#s=datensatz/eintrag` noch nicht aus (geprüft 25.12.2026), sie öffnet immer am Anfang; darum der `hinweis` in `katalog.json`.
Das Auswerten steht schon in `vorarbeit/humanmed/verknuepfung.patch`; danach den `hinweis` streichen.
Nach dem Anschluss `vorarbeit/` löschen.

## Veröffentlichung
Das Repository ist öffentlich. Die App läuft über GitHub Pages direkt aus den Dateien auf `main` („Deploy from a branch“, Ordner `/ (root)`): https://holgerbuick.github.io/baukasten/
Es gibt keinen Bauschritt, und so soll es bleiben: nur relative Adressen, weil die App im Unterordner `/baukasten/` liegt; `.nojekyll` sorgt dafür, dass alle Dateien unverändert ausgeliefert werden.
Jeder Push auf `main` ist damit nach ein bis zwei Minuten live.
