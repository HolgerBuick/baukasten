# Neue Inhalte suchen

Für jede Suche nach Bildern, Videos, Ton, Büchern oder 3D-Modellen. **Erst messen, dann die größte Lücke füllen:**

    python3 tests/luecken.py

## Regeln für alles
- Nur frei nutzbar (Bilder, Modelle: CC0, CC BY, CC BY-SA, gemeinfrei) oder von den Sendern selbst abgespielt. Urheber und Lizenz immer mit speichern.
- **Jedes Bild und jedes Modell vorher ansehen.** Keine erkennbaren Patienten, nichts Verstörendes.
- Deutsch vor Englisch, ohne Werbung vor YouTube.
- Höflich abrufen: wenige Anfragen, `Retry-After` einhalten, neutraler Name im Abruf, keine persönlichen Angaben. Schlüssel nie einchecken.
- Was automatisch zugeordnet ist, heißt „nicht geprüft“.
- Nach dem Füllen: bauen (unten), `python3 tests/bezuege.py --hier`, Tests des Projekts, dann hochladen.

## Wo was herkommt

| Gesucht | Werkzeug (im jeweiligen Projekt) | Quelle | Danach |
|---|---|---|---|
| Bilder zur Bibliothek | colab-knowledge-graph: `buecher/suche_bilder.py` | Wikipedia-Titelbild, Wikimedia Commons | `buecher/bauen.py` |
| Bücher, Ereignisse | von Hand in `buecher/quellen/` (Regeln `buecher/README.md`) | Fachwissen | `bauen.py`, ChronoGlobe `build.py`, Radio `tools/build_ereignisse.py`, Fernseher `tools/baue_programm.py`, hier `inhalte/bau.py` |
| Feldzüge | chronoglobe: `src/feldzuege.json` | von Hand | `build.py` |
| Videos Geschichte | fernseher: `tools/suche_videos.py`, `videos.json` | YouTube | `tools/baue_programm.py` |
| Videos Medizin | fernseher: `tools/suche_medizin.py` (Kanalliste `KANAELE`) | YouTube | ebenso |
| Videos ohne Werbung | fernseher: `tools/suche_mediathek.py` (läuft dienstags selbst) | mediathekviewweb.de, nur Wissensreihen | ebenso |
| Radio | radiotimemachine: `tools/update_catalog.py` (montags selbst), `add_german.py`, `add_records.py` | Internet Archive, Library of Congress, Commons | `split_catalog.py` |
| Moleküle | chemie: `build/molekuele.py` (dauert Minuten) | von Hand | `inhalte/querverweise.json` hier |
| 3D-Bilder | cube-swap: `tools/bodies.txt`, dann `from_humanmed.py`, `from_hra.py`, `from_pdb.py` | Z-Anatomy, Human Reference Atlas, Protein Data Bank | `bodies.py`, `thumbs.js`, `sprite.py` |

## Ausprobiert
- YouTube-Suche kostet viel vom Tageskontingent: lieber die Upload-Listen guter Kanäle lesen.
- Mediathek-Videos lassen sich aus der Cloud-Sitzung nicht abspielen (Videoserver gesperrt), nur suchen.
- Titelbilder von Wikipedia sind bei Ereignissen und Molekülen gut, bei Krankheiten und abstrakten Begriffen oft unpassend.
- Netzzugang: Fehlt ein Server, die Umgebung um genau diesen Namen erweitern (nachfragen).
