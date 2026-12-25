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
Vertrag, Vermittlung, fünf Inhalte und vier Datenmodule (Datei, Lern-App, unendliche Zahlen, laufender Motor mit Live-Werten).
**Alles geschrieben, aber noch nie im Browser gelaufen und nicht getestet.** `inhalte/bau.py` lief durch.
`quellen/lernapp.html` liest die veröffentlichten Datensätze der Lern-App; auch das ist ungeprüft.

## Was fehlt
1. `index.html`: Hülle, zuerst fürs Handy: Suche, Pfad, Umschalten der Ansichten, Karte mit Eigenschaften (auch live), Teilen,
   Verbindungen und Aktionen; Startseite mit Beispielen; Adresse merkt sich Auswahl.
2. Module laden: auswählen aus einer Liste, per Adresse, per Datei. Fremde Adressen nur nach Nachfrage und abgeschottet
   (`sandbox`); über `?module=` in einem Link nur eigene. `quelle.js` nutzt `index.html?module=…`, wenn ein Modul allein geöffnet wird.
3. `ansichten/`: Raster (z. B. Periodensystem), Raum (3D: Moleküle, Motor), Fluss (Abläufe, Verbindungen), Werte (Verlauf, Tabelle), fremde Seite über Adressmuster (z. B. MolView).
4. Beispiel-Apps, die Module zusammenstellen: Medizin, Chemie, Motor, Ablauf, alles zusammen.
5. Tests mit Playwright, auch für Fehler: kaputtes, stummes, falsche Version, unbekannte Nachricht, doppeltes Paket, fremde ids. Dazu Handy-Bilder ansehen.
6. Installierbar und offline. Danach Eintrag in der App-Liste (`HolgerBuick/home`, `index.html`).

## Erkenntnisse, die nicht verloren gehen sollen
- „Abspielen“ braucht keine eigene Fähigkeit; Steuern geht über Aktionen, der Zustand einer Ansicht sind ihre Aktionswerte.
- Wenige allgemeine Ansichten ersetzen viele spezielle.
- Fremde Werkzeuge bindet man über ein Adressmuster ein. MolView und OpenStreetMap waren in der Arbeitsumgebung vom Netz gesperrt.
- Erklärungen müssen nicht nach HumanMed kopiert werden; sie kommen aus der Lern-App.
- `calcium_signal` in `inhalte/bruecken.json` (falls verwendet): Kennung in `cell-biology` noch nicht nachgeprüft; alle Brücken gegen die Datensätze testen.

## HumanMed anschließen (später)
Repository `HolgerBuick/humanmed`, https://holgerbuick.github.io/humanmed/. Plan: Vertrag einbauen, `hallo` sofort, Modelle erst beim ersten
`zeige` laden, `kennt` aus einer Zuordnungsdatei, Antippen meldet `gewaehlt`, eigene Infokarte in der Hülle ausblenden.
Halbfertige frühere Verknüpfung: `vorarbeit/humanmed/` (Änderungen gegenüber Stand 21ead14, ungetestet; darin auch ein echter Fehler
behoben: Namen mit j, o oder i am Ende in `build/modelle.mjs`). `vorarbeit/views.json`: ältere Zuordnung Lern-App zu HumanMed.
Nach dem Anschluss `vorarbeit/` löschen.

## Offene Entscheidung für Holger
Das Repository ist privat. Damit die App wie die anderen über GitHub Pages läuft, muss es öffentlich sein (bei kostenlosem Konto).
