# Konsole: Arbeitsregeln

## Die Konsole
- Sie hieß früher Baukasten; Repo, Adresse, Schlüssel und Dateinamen heißen aus Rücksicht auf installierte Apps und gespeicherte Stände weiter `baukasten`. Sichtbar steht überall „Console“ (in Doku und Code-Kommentaren weiter „Konsole“).
- Namen der Apps (englisch, von Holger): Human Anatomy, Chrono-Globe, Observatory, Library (früher Bibliothek), Flashcards (früher Lernen), Radio, Television, Chemistry 3D, Cube Swap, Pathways. Repos, Kennungen und Dateinamen bleiben. Namen und Symbole prüft `tests/bezuege.py`; Symbole nur in `bilder/symbole.mjs` ändern, dann `node bilder/symbole.mjs` und in jeder betroffenen App die Offline-Version hochzählen.
- Vertrag (`VERTRAG.md`, „Die Konsole und ihre Apps“): Jede App läuft allein, wird aber zuerst für die Konsole entworfen und geprüft. Fertig ist sie erst, wenn sie dort läuft.

## Mit wem du arbeitest
- Holger, kein Programmierer, schreibt Deutsch, meist am Handy (Android). Deutsch antworten, kurz, ohne Fachjargon.
- Er will fertige, geprüfte Ergebnisse und eigene Vorschläge für nächste Schritte. Er kopiert nichts von Hand.
- Alle Apps sind ein System: gleiche Zeichen, Knöpfe, Menüpunkte und Wörter. Was eine App neu kann oder anders zeigt, prüfen: Brauchen das alle? Regeln in `VERTRAG.md`, „Gemeinsame Bedienung“, und in `tests/bezuege.py` prüfbar machen.
- „Nicht nur zusammenfrickeln“: erst saubere Architektur, von Anfang an breit angelegt, damit Erweiterungen später keinen Umbau brauchen.
- Anspruch: **teure Kaufsoftware** in Aussehen, Bedienung und Verhalten, in allen Apps (`VERTRAG.md`, „Gemeinsame Bedienung“). Vor der Fertigmeldung Bildschirmfotos am Rechner und am Handy ansehen.
- Texte der App: einfaches Deutsch.

## Git
- Direkt auf `main` committen und pushen, keine Zweige, kein Pull Request, nie Force-Push; vorher `git pull --rebase origin main`.
- Dauerhafte Erlaubnis des Besitzers: immer direkt auf `main` committen und pushen, ohne Rückfrage, auch wenn eine Cloud-Sitzung einen `claude/…`-Zweig vorgibt. Diesen nicht verwenden und nicht hochschieben.
- Nur Getestetes veröffentlichen.

## Aufbau
- `vertrag.js` Nachrichten und Anmeldung, `kern.js` Vermittlung ohne Fachwissen und ohne Oberfläche, `quelle.js` Hilfe für Datenquellen.
- `index.html`, `huelle.js`, `huelle.css` die Hülle; `katalog.json` alle Apps und Inhalte, `platten.json` Name und Farbe der Themen, `platten.js` rechnet aus, was zusammenpasst und wie eine Auswahl heißt, `gruppen.js` merkt sich Gruppen, `gruppen.json` die zwei vorgegebenen und die Adressen von früher, `start.js` malt die Startseite, `wahl.js` die Kacheln zum Auswählen und das Feld für den Namen (für beide), `lager.js` malt „Meine Apps“, `suche.js` fragt die offenen Apps und mischt ihre Funde zu einer Liste; `ansicht.js` Hilfe für Ansichten, `stil.css` für alle.
- `aussehen.js` hell oder dunkel, `stand.js` Speichern und Abgleichen über Geräte (mit dem Verzeichnis, was mitgeht), `menue.js` das Gemeinsame im Menü ⋯. Nur hier; die anderen Apps laden sie von `/baukasten/`, keine Kopien. Die Lern-App hat `aussehen.js`, `stand.js` und `menue.js` in `index.html` eingesetzt: nach einer Änderung dort `python3 einsetzen.py`, dann `build_de.py`, `build_library.py`, `stamp_sw.py`. Jeder neue `localStorage`-Schlüssel irgendeiner App kommt ins Verzeichnis (`VERTRAG.md`, „Speichern und Abgleichen“).
- `namen.js` Namen vergleichen, `abgleich.js` Eigenes mit Vorhandenem verbinden, `lernformat.js` Datensätze der Lern-App übersetzen (für `quellen/lernapp.html` und `quellen/eigenes.html`).
- `sw.js` Betrieb ohne Netz (speichert die Hülle und alles aus dem Katalog), `mitnehmen.js` Einrichten und große Inhalte laden.
- `quellen/` Datenmodule, `ansichten/fremd.html` zeigt jede App, `inhalte/` Listen aus den Nachbarprojekten (`python3 inhalte/bau.py`).
- Zu sehen ist nur, was gewählt wurde: Die Hülle zeigt selbst keinen Text und keinen Inhalt. Bibliothek und Lernen sind zwei Apps aus einem Programm (Lern-App, `?part=read` und `?part=learn`). Lernen setzt die Bibliothek voraus (`voraus` im Katalog), die Bibliothek geht auch ohne Lernen; jede Sache hat genau einen Platz.
- Die Hülle kennt kein Fachgebiet. Fachwörter stehen nur in Modulen und Inhalten.
- Prüfen: `node tests/pruefe.mjs`, danach Handy-Bilder ansehen (`node tests/server.mjs`).
- Passen die Kennungen aller Projekte noch zusammen? `python3 tests/bezuege.py` (Stand auf GitHub) oder `--hier` (Ordner daneben, vor dem Hochladen). Nach jeder Änderung an Kennungen in Lern-App, HumanMed, ChronoGlobe oder Radio, und nach jedem `inhalte/bau.py`.
- Daten sammeln oder eintragen (Texte, Bilder, Videos, Ton, Modelle, CT/MRT): erst `DATEN.md`. Dort stehen die Schritte, alle Verbindungen, die ein Neues nach sich zieht, und was noch fehlt. Am Ende `python3 tests/luecken.py --schreiben` und die offene Liste nachführen.
- Start und offene Arbeit: `UEBERGABE.md`. Schnittstelle: `VERTRAG.md`.
- **Am Anfang jeder Sitzung `python3 tests/bezuege.py`:** Die Nachbarprojekte wachsen auch ohne die Konsole (so fehlten am 26.12.2026 die „Großen Feldzüge“). Meldet er etwas, gleich nachziehen oder Holger sagen.
- Dieselbe Prüfung läuft täglich auf GitHub (`.github/workflows/pruefung.yml`) und legt bei einem Fund das Issue „Tagesprüfung“ an; sie schließt es selbst, wenn wieder alles passt. Eine neue Art von Abhängigkeit gehört in `tests/bezuege.py`, sonst sieht die Prüfung sie nicht.
- Meldet die Prüfung neue Einträge im Chemie-Buch: Ist es ein einzelner Stoff, Molekül in `chemie/build/molekuele.py` ergänzen und in `inhalte/querverweise.json` mit `gleich` verbinden; sonst in `tests/ohne-molekuel.json` eintragen („fehlt noch“ ist die offene Liste). Gilt für jedes neue Modul: Was zusammengehören soll, bekommt eine solche Vollständigkeitsprüfung.
- Ein neues Paket (Datensatz) von nebenan: `katalog.json`, `pakete` des Inhalts, und prüfen, ob dessen Beschreibung noch stimmt. Darin keine Anzahlen oder Jahresspannen, die veralten.
