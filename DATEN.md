# Daten sammeln und eintragen

Für jede neue oder ergänzte Sache: Texte, Bilder, Videos, Ton, Bewegungen, 3D-Modelle, CT- und MRT-Aufnahmen, Moleküle, Ereignisse, ganze Bücher.
Wer „weiter Daten sammeln“ soll: **unten unter „Was noch fehlt“ anfangen**, am Ende die Liste nachführen.

## Ablauf

1. Stand holen (alle Projekte nebeneinander, `git pull --rebase`), dann `python3 tests/bezuege.py`.
2. Messen: `python3 tests/luecken.py`. Die größte oder gewünschte Lücke nehmen.
3. Sammeln und **jedes Stück ansehen** (Regeln unten).
4. Eintragen an der einen Quelle, bauen, verbinden (die drei Tabellen unten).
5. Prüfen: `python3 tests/bezuege.py --hier` und die Tests des Projekts, dann hochladen.
6. `python3 tests/luecken.py --schreiben`, „Offen“ unten nachführen, diese Datei mit hochladen.

## Regeln für alles
- Nur frei nutzbar (CC0, CC BY, CC BY-SA, gemeinfrei) oder von den Sendern selbst abgespielt. Urheber und Lizenz immer mit speichern.
- **Jedes Bild und jedes Modell vorher ansehen.** Keine erkennbaren Patienten, nichts Verstörendes.
- Deutsch vor Englisch, ohne Werbung vor YouTube.
- Höflich abrufen: wenige Anfragen, `Retry-After` einhalten, neutraler Name im Abruf, keine persönlichen Angaben. Schlüssel nie einchecken.
- Was automatisch zugeordnet ist, heißt „nicht geprüft“.
- **Kennungen nie umbenennen** (Lernstände, Notizen und Verbindungen hängen daran).
- Wissen steht einmal im Regal (`colab-knowledge-graph/buecher`), jede App nimmt es von dort. Ein neues Programm braucht neue Daten nicht.
- Neue Art von Abhängigkeit zwischen Projekten: in `tests/bezuege.py` prüfbar machen.

## Eintragen: wo was herkommt

| Gesucht | Werkzeug (im jeweiligen Projekt) | Quelle | Danach |
|---|---|---|---|
| Bilder zur Bibliothek | colab-knowledge-graph: `buecher/suche_bilder.py` | Wikipedia-Titelbild, Wikimedia Commons | `buecher/bauen.py` |
| Texte, Bücher, Ereignisse | von Hand in `buecher/quellen/` (Regeln `buecher/README.md`) | Fachwissen | `bauen.py`, dann alles unter „Was ein Neues nach sich zieht“ |
| Töne | colab-knowledge-graph: `buecher/sounds/` mit `sources.txt`, je Buch `sounds.txt` | freie Aufnahmen | `bauen.py` |
| Bewegungen | humanmed: `build/bewegungen.json`, `gangbilder.mjs`; Name und Merkmale in `buecher/moves/moves.txt`, je Buch `moves.txt` | CMU-Aufnahmen, nachgestellt | `build/filme.mjs`, `bauen.py`, `npm run verweise` |
| Feldzüge | chronoglobe: `src/feldzuege.json` | von Hand | `build.py` |
| Völker und Kulturen antippen | chronoglobe: `src/voelker_wiki.json` (Wikipedia-Artikel je Name; die App lädt Text und Bild) | von Hand, Titel gegen Wikipedia geprüft | `build.py` |
| Videos Geschichte | fernseher: `tools/suche_videos.py`; einzeln von Hand `videos.json` | YouTube | `tools/baue_programm.py`, `?v=` erhöhen |
| Videos Medizin | fernseher: `tools/suche_medizin.py` (Kanalliste `KANAELE`) | YouTube | ebenso |
| Videos ohne Werbung | fernseher: `tools/suche_mediathek.py` (läuft dienstags selbst) | mediathekviewweb.de, nur Wissensreihen | ebenso |
| Radio | radiotimemachine: `tools/update_catalog.py` (montags selbst), `add_german.py`, `add_records.py`; zum Ereignis `add_events.py` | Internet Archive, Library of Congress, Commons | `split_catalog.py` |
| Moleküle | chemie: `build/molekuele.py` (dauert Minuten) | von Hand | `build/namen.py` |
| Himmel und Missionen | sternwarte: `build/himmel.py`, `bahnen.py`, `apollo.py`, `bilder.py`, `sterne.py`; Modelle `js/schiffe.js`; Text und Bild immer im Astronomie-Buch des Regals | JPL Horizons, NASA, d3-celestial, CelesTrak (live) | |
| Schaubilder | pathways: `daten/quellen/<bild>.json` (nur Kennungen aus dem Regal, keine Texte) | von Hand | `build/bauen.py`, `sw.js`, hier `inhalte/bau.py` |
| 3D-Körper | cube-swap: `tools/bodies.txt`, dann `from_humanmed.py`, `from_hra.py`, `from_pdb.py` | Z-Anatomy, Human Reference Atlas, Protein Data Bank | `bodies.py`, `thumbs.js`, `sprite.py`, `sw.js` (`MODELS`), `links.js` |
| CT, MRT, Schnittbilder | cube-swap: siehe nächster Abschnitt | freie Datensätze (TotalSegmentator, Medical Segmentation Decathlon, Visible Human, Wikimedia) | ebenso |
| 3D-Körper in Human Anatomy | humanmed: `build/modelle.mjs` | Z-Anatomy | `npm run verweise` |

### CT, MRT und andere Aufnahmen (Cube Swap)
0. The Cancer Imaging Archive (`services.cancerimagingarchive.net/nbia-api/services/v1/getSeries?BodyPartExamined=KNEE` oder `EXTREMITY`, `getImage?SeriesInstanceUID=`) liefert DICOM; Lizenz je Serie steht dabei. Beine: Sammlung Soft-tissue-Sarcoma, Knie mit `tools/cut_knee.py`.
1. Freien Datensatz wählen (NIfTI oder DICOM), Lizenz notieren. Keine Aufnahmen, auf denen ein Patient erkennbar ist. Eine Körpergegend mit fertigen Teilen: TotalSegmentator-Datensatz (Zenodo 10047263, CC BY 4.0, einzelne Personen per `remotezip` holen), dann `tools/cut_totalseg.py` und `tools/label_ct.py` mit dem Ordner der Masken. Vorher im Bild nach Krankhaftem suchen: „no_pathology“ heißt nicht gesund.
2. `tools/volume_to_grid.py` macht daraus `models/<name>.vol` (Fensterwerte merken); auch als Ablauf `.github/workflows/scan-to-volume.yml`.
3. Teile benennen: CT `tools/label_ct.py` (TotalSegmentator, nur freie Aufgaben), MRT `tools/make_labels.py` (BrainChop). Die Teile stehen in `js/parts.js`, jedes mit seiner Kennung aus dem Regal.
4. Motiv und Satz in der App eintragen (auch `js/facts.js`), `sw.js` (`MODELS`; ersetzte Datei: `SCANS` erhöhen), Vorschaubild (`thumbs.js`, `sprite.py`), `node tools/links.js`.
5. Jeden Schnitt ansehen: Liegen die Namen an der richtigen Stelle? Automatisch benannt bleibt „nicht geprüft“.
6. Prüfen: `node tools/test_bricks.js`, `node tools/links.js --check`; hier `inhalte/bau.py`.

## Verbinden in der Bibliothek

| Was | Wo (`buecher/verknuepfungen/`) |
|---|---|
| Dasselbe Ding in zwei Büchern | `dasselbe.txt` |
| Gleicher Name, andere Sache | `nicht_dasselbe.txt` |
| Hängt zusammen (mit Richtung) | `haengt_zusammen.txt` |
| Krankheit betrifft Organ | `betrifft.txt` |
| Andere Namen für die Suche | je Buch `synonyms.txt`, deutsch in `de.txt` |
| Jahr und Ort (Weltkarte, Radio) | je Buch `zeit_ort.txt` (`radio=` nennt Anlass oder Jahr) |

Fertig erst, wenn `bauen.py` „Alles entschieden.“ meldet. Neues Buch: einmal gegen die anderen lesen und Zusammenhänge eintragen.

## Verbinden zwischen den Apps
Verbunden wird nur über Kennungen (`paket/kennung`, `VERTRAG.md`, „Gleiches erkennen“ und „Querverweise“).

| Was ein Neues nach sich zieht | Schritt |
|---|---|
| Begriff oder Ereignis im Regal | chronoglobe `build.py`, radiotimemachine `tools/build_ereignisse.py`, fernseher `tools/baue_programm.py`, humanmed `npm run verweise`, chemie `build/namen.py`, pathways `build/bauen.py`, cube-swap `node tools/links.js`, hier `inhalte/bau.py` |
| Molekül | hier `inhalte/bau.py`; kennt die Bibliothek den Stoff: `gleich` in `inhalte/querverweise.json`. Stoff im Chemie-Buch ohne Modell: `tests/ohne-molekuel.json` |
| Himmelskörper, Mission | hier `inhalte/bau.py`, ggf. Zeile in `querverweise.json` |
| Religion (Prophet, Handlung, Ereignis) | Buch im Regal, Schaubild in Pathways; passender Koranvers: `betrifft` von `quran/Sure-Vers` in `inhalte/querverweise.json`, dann `inhalte/bau.py` |
| Neue Teile in 3D | hier `inhalte/bau.py`; das Teil braucht einen Eintrag in der Bibliothek |
| Zwei Themen, die zusammengehören (Seuche und Organ) | Zeile in `inhalte/querverweise.json` |
| Ganz neues Buch oder Paket | `katalog.json`, `pakete` des Inhalts, Beschreibung prüfen (keine Zahlen, die veralten) |
| Große neue Dateien | „Für unterwegs“ in der App und `sw.js` mitziehen, Versionsnummer hochzählen |

## Ausprobiert
- YouTube-Suche ist pro Tag begrenzt (rund 100 Suchen) und pro Minute auch: lieber die Upload-Listen guter Kanäle lesen (1 Einheit je 50 Videos).
- Mediathek-Videos lassen sich aus der Cloud-Sitzung nicht abspielen (Videoserver gesperrt), nur suchen.
- Titelbilder von Wikipedia sind bei Ereignissen und Molekülen gut, bei Krankheiten und abstrakten Begriffen oft unpassend.
- Netzzugang: Fehlt ein Server, die Umgebung um genau diesen Namen erweitern (nachfragen).

## Was noch fehlt

### Offen (von Hand gepflegt)
Geschichte und Videos
- Weltgeschichte seit 1991: ohne passendes deutsches Video u. a. Rio-Gipfel, Kyoto, Asienkrise, Dammbruch in Libyen 2023 (NATO Nordeuropa und Pakistan sind drin; in den Mediatheken war zu den anderen nichts Passendes).
- Die von Hand gewählten Videos in `videos.json` sind nach Titel und Sender gewählt, nicht angesehen.
- Die neuen Ereignisse (Ozeanien, Asien, Südamerika, Südasien) haben teils weder Bild noch Video.

Medizin
- Die meisten Einträge haben noch kein deutsches Video.
- Bilder aus Wikipedia-Titelbildern: in allen Medizin-Büchern durch (2027-01-01, zuletzt 453). Weggelassen: Fotos von Genitalien, erkennbare Menschen und Kinder, Verstörendes, Chromosomen-Streifen und falsche Treffer. Ganz kleine Originale sperrt Wikimedia, sie fehlen.
- Bilder: nach Wikipedia-Titelbildern bleibt viel offen, dafür gezielt auf Commons suchen.
- 3D: viele Einträge ohne Bild in Cube Swap. CT und MRT: das Knie ist drin (CT, nur die vier Knochen benannt, 2027-01-01). Bänder und Menisken sieht nur ein MRT: TCIA, Sammlung CMB-MML (CC BY 4.0) hat Knie-MRT, zum Benennen gibt es noch kein freies Werkzeug.

Weltkarte und Radio
- Immer noch am wenigsten Ereignisse: Ozeanien, Mittel- und Nordasien.
- Radio: ohne eigene Aufnahme u. a. Tsushima, Gallipoli, Somme, Spanische Grippe; die 1990er sind dünn.

Himmel und Chemie
- Astronomie-Buch (2027-01-01): noch ohne Videos, nicht gegen ein Lehrbuch geprüft; ohne freies Bild: Giotto, BepiColombo, Juice, Pioneer 10, Raumsonde.
- Weitere Körper und Flüge: siehe `sternwarte/UEBERGABE.md`.

### Gemessener Stand
<!-- stand:anfang -->
Stand 02.01.2027, erzeugt von `tests/luecken.py --schreiben`, nicht von Hand ändern.

```
BIBLIOTHEK und FERNSEHER (je Buch: Einträge, davon ohne Bild / ohne Video / ohne deutsches Video)
  cardiovascular-system             445   Bild  171   Video  350   deutsch  409
  cell-biology                      337   Bild   59   Video  258   deutsch  290
  biochemistry                      458   Bild  195   Video  342   deutsch  384
  common-diseases                   294   Bild   93   Video   80   deutsch  144
  lesions                            44   Bild   44   Video   44   deutsch   44
  digestive-system                  286   Bild  101   Video  215   deutsch  245
  endocrine-system                  309   Bild  147   Video  233   deutsch  271
  immune-system                     299   Bild  101   Video  222   deutsch  262
  muscular-system                   414   Bild  143   Video  311   deutsch  390
  nervous-system                    488   Bild  105   Video  390   deutsch  434
  reproductive-system               426   Bild  158   Video  351   deutsch  384
  respiratory-system                313   Bild  144   Video  245   deutsch  280
  skeletal-system                   337   Bild  130   Video  280   deutsch  305
  skin-and-senses                   388   Bild  106   Video  313   deutsch  339
  urinary-system                    335   Bild  187   Video  276   deutsch  317
  weltgeschichte-1347-1789           76   Bild   14   Video    0   deutsch    1
  weltgeschichte-1900-1991           71   Bild   13   Video    0   deutsch    0
  weltgeschichte-kontinente         110   Bild   41   Video   52   deutsch   74
  weltgeschichte-seit-1991          127   Bild   35   Video   42   deutsch   42
  feldzuege                          33   Bild    5   Video    3   deutsch   11
  astronomy                         194   Bild   45   Video  123   deutsch  125
  islam                              63   Bild   63   Video   30   deutsch   30
  islam-worship                      39   Bild   39   Video    0   deutsch    0
  judaism                            26   Bild   26   Video   15   deutsch   15
  christianity                       17   Bild   17   Video   13   deutsch   13
  console-guide                      21   Bild   21   Video    0   deutsch    0

WELTKARTE (wenig zuerst)
  Ereignisse: Ozeanien 13, Mittel- und Nordasien 13, Südostasien 22, Südasien 26, Latein- und Südamerika 27, Ostasien 36, Afrika 38, Nordamerika 65, Nahost 68, Europa 199
  Feldzüge (Beginn): Ozeanien 3, Mittel- und Nordasien 5, Südostasien 7, Südasien 10, Latein- und Südamerika 10, Nahost 11, Nordamerika 16, Ostasien 17, Afrika 21, Europa 54

RADIO (deutsche Aufnahmen je Jahrzehnt): 1900er 299, 1910er 307, 1920er 313, 1930er 440, 1940er 455, 1950er 455, 1960er 499, 1970er 454, 1980er 939, 1990er 219
CHEMIE (Einträge ohne Molekül, die eins bekommen sollen): 0
CUBE SWAP (Medizin-Einträge mit 3D-Bild): 853 von 5173
```
<!-- stand:ende -->
