# Übergabe (26.12.2026)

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
Die erste benutzbare Fassung: Startseite mit fertigen Paaren (`apps.json`, `ansichten`), „Selbst verbinden“ und der Werkstatt samt Beispielen (`beispiel`), 23 Bausteine (`katalog.json`) auf sechs Grundplatten (`platten.json`), Hülle fürs Handy und für
breite Bildschirme, hell und dunkel, Laden aus Liste, Adresse und Datei. Jedes Modul läuft auch allein.
Geprüft mit `node tests/pruefe.mjs` (63 Prüfungen, unter zwei Minuten, immer nur ein Lauf zugleich; mit Suchwort nur ein Teil). Ansehen: `node tests/server.mjs`, dann Port 8801.
Neuer Baustein: Datei anlegen, Eintrag in `katalog.json` (was er braucht oder bringt, siehe `VERTRAG.md`, „Grundplatten“), bei Bedarf in `apps.json`. Eine Prüfung gleicht ab, ob der Katalog zu dem passt, was die Ansichten wirklich zeigen können.

## Startseite
Holger kam mit Bausteinen und Grundplatten nicht zurecht: Er denkt in seinen Apps. Darum zeigt die Startseite (`start.js`) nur Apps: fertig verbundene Paare und „Selbst verbinden“ (antippen, sehen was passt, öffnen). Bausteine und Platten stehen zugeklappt in der Werkstatt.
Neue eigene App aufnehmen: Eintrag in `katalog.json` mit `app`, `bild`, `mit`; fertiges Paar in `apps.json`. `start.js` bleibt unberührt.

## Fernseher
Eigenes Projekt `HolgerBuick/fernseher` (wie das Radio), eingebunden über `fremd.html`. Er ersetzt den früheren Baustein `kino`: Der war ChronoGlobe mit `?ansicht=kino` und zeigte allein geöffnet die Weltkugel. Auch die Kino-Ansicht in ChronoGlobe selbst (⛶, „Im Kino ansehen“, `?ansicht=kino`) ist entfernt (28.12.2026): Holger will das nur im Fernseher.
Er zeigt, was in seinem Programm steht (`inhalte/fernseher.json`, von `inhalte/bau.py`): Geschichte und Körper. Die Inhalte sagen dafür `bringt: video`. Ohne eigenes Video sucht er bei Wikimedia Commons und im Internet Archive. Sein Programm (`programm.json`) wird dort gebaut; `tests/bezuege.py` prüft die Kennungen.
Alle Videos stehen im Fernseher, keine in ChronoGlobe (28.12.2026). Holgers Grundsatz: In einer App wird etwas angetippt, der Baukasten fragt die anderen, ob sie etwas dazu haben. „Eigentlich sollte das immer so umgesetzt sein.“
ChronoGlobe meldet darum jeden Eintrag, auch ohne Lernpaket (`chronoglobe/…`). Die mit Video kennt der Inhalt `ereignisse` (`inhalte/ereignisse.json`, nur Kennung, Name und Jahr, von `inhalte/bau.py` aus dem Programm des Fernsehers). Meldet eine App etwas, das kein Inhalt kennt, bleiben die anderen still stehen.

## Cube Swap (27.12.2026)
Holgers 3D-Würfelpuzzle (`HolgerBuick/cube-swap`), eigene App und fertiges Paar „Körper puzzeln“ mit der Lern-App. Puzzeln lässt sich nur, was ein Bild hat: `baukasten.json` dort, Abschrift `inhalte/cubeswap.json` (`bau.py`); die Inhalte sagen dafür `bringt: puzzle`. Gelöst meldet es `gewaehlt`; ein laufendes Spiel wird durch Lesen nicht verworfen. Am Handy meldet es beim ersten Zug `platz` und hat den Knopf „📖 Text zeigen“ zurück. Ohne Netz speichert es selbst, sobald man es einmal offen hatte; im Baukasten gibt es dafür keinen Schalter.
Seit 28.12.2026: Teile mit Namen gibt es in allen Körpermodellen, in der Zelle und in den CT- und MRT-Schnitten (`js/parts.js` dort, die einzige Liste). Antippen meldet auch im Schnittmodus. Hat ein Ding mehrere Bilder, zeigt Cube Swap sie oben zur Auswahl, die mit antippbaren Teilen zuerst (`VERTRAG.md`, „Mehrere Bilder zu einem Ding“); Zuordnung und Reihenfolge macht `tools/links.js` dort. Ideen für später: Chemie (Moleküle aus Chemie 3D als Puzzle) und Geschichte (Bauwerke).
Im Baukasten ist das Spiel aus (nur ansehen), einschaltbar im Menü ⋯ und mit dem Puzzle-Knopf (Holger, 28.12.2026); dann stehen die Modelle aufrecht und in echten Proportionen. Seit 28.12.2026 kommen 76 weitere Modelle dazu (Organe, Knochen, Muskeln, Gefäße und Nerven, Moleküle des Lebens): eine Liste, `tools/bodies.txt` dort; Quellen HumanMed/Z-Anatomy, HuBMAP Human Reference Atlas, Protein Data Bank. `inhalte/cubeswap.json` danach mit `bau.py` neu bauen.

## Platz auf dem Handy
Regel: Was man gerade braucht, bekommt den Platz, der Rest wartet.
- Zwei Ansichten teilen sich den Bildschirm: Balken in der Mitte zum Ziehen, oben Umschalter: jede offene App, dazu „Beide“ bzw. ab drei Apps „Zwei“ (die beiden zuletzt angesehenen). Immer auch mit drei bis fünf Apps prüfen, nicht nur mit dem Paar (Holger, 27.12.2026). Holger will das in jeder App gleich (27.12.2026), darum macht es allein die Hülle.
- Holger fand „Chemie lernen“ chaotisch (26.12.2026): Seit es die Umschalter gibt, hat ein festes Paar am Handy keine Fensterüberschriften und keine „Groß“-Knöpfe mehr. Nichts doppelt sagen, und beim Blättern darf kein Fenster verschwinden (eine App-Ansicht braucht dafür `ohne` im Katalog).
- Eine eingebettete Seite darf bei wenig Höhe nie das Feld ausblenden, in dem gerade getippt wird: Die Tastatur macht das Fenster niedrig, das Feld verschwindet, die Tastatur geht zu (so war es in der Lern-App).
- Eine App allein beginnt groß, ohne die doppelte Textkarte. Ob die Karte offen ist, merkt sich die Hülle je App.
- Geht in einer Ansicht ein Fenster auf, das zu niedrig wäre, meldet sie `platz` (`VERTRAG.md`, „Fremde Seiten“) und ist danach wieder klein. So löst die Hülle es für alle Ansichten, nicht jede für sich.
- tsoo.de zeigt den Baukasten und seine Teile in einem gemeinsamen Rahmen (`family` in `home/index.html`).

## Apps auswählen
Startseite und „Meine Bausteine“ malen dieselben Kacheln (`wahl.js`): blau mit Haken = gewählt, grau gestrichelt mit Plus = passt dazu (bewusst nicht grün, das hieß für Holger „schon gewählt“), blass = passt nicht (antippen beginnt eine neue Auswahl). Farbe nie allein, immer mit Zeichen.
„Meine Bausteine“ gilt beim Schließen: `wechsleApps` in `huelle.js` baut die laufende App ohne Neuladen um, abgewählte Ansichten verschwinden sofort. Leere Auswahl führt zur Startseite. Darunter liegt die Werkstatt für einzelne Bausteine.
Alle eigenen Apps haben denselben Knopf mit dem Lego-Stein oben rechts (`VERTRAG.md`, „Gemeinsame Bedienung“; Holger, 27.12.2026: Bedienung und Aussehen sollen zusammenpassen). Er ist in jedem Projekt selbst eingebaut, nicht aus einer gemeinsamen Datei geladen, damit jede App ohne Netz und als einzelne Datei läuft; `tests/bezuege.py` hält die Kopien gleich.

## Ein System (27.12.2026)
Holger: Es soll sich wie ein System anfühlen und Gewohnheit unterstützen. Darum: alle Apps dunkel, oben rechts überall Lego-Stein und ⋯ (im Baukasten öffnet der Stein „Meine Bausteine“), eigene Apps ohne die Zeile „In neuem Fenster öffnen“, und „Weitermachen“ auf der Startseite.

2026-12-27, Holger: „wenn die zusammen geöffnet sind, macht es keinen Sinn, dass die in unterschiedlichen Mode laufen“. Jetzt eine Wahl (Dunkel, Hell, Wie Handy) für alle Apps: `aussehen.js`, VERTRAG.md „Gemeinsame Bedienung“. Schalter im Baukasten (Startseite, „Meine Bausteine“) und in jedem Menü.
Fernseher unterwegs: Programm, Infos und eigene Einstellungen gehen ohne Netz, YouTube-Videos nie. Freie Filme (Wikimedia, Internet Archive) könnte man speichern, das ist noch nicht gebaut.

## Grundplatten
Ein Inhalt ist eine Platte, Ansichten sind Steine darauf. Holger wollte sofort sehen, was zusammengehört, was nötig und was nur möglich ist; Puzzleteile schieden aus, weil eine Ansicht zu vielen Inhalten passt.
- HumanMed läuft allein: Fehlen die Texte der Lern-App, kommen von selbst die „Namen der Körperteile“ (`inhalte/koerper.json`). Mit der Lern-App kommen ihre Texte und ersetzen die Namen.
- Ohne Auswahl zeigt HumanMed den ganzen Körper (`ohne` in den Einstellungen).

## Inhalte richten sich nie nach Ansichten (26.12.2026)
Holger: Die Einteilung darf sich nicht nach etwas richten, was wir noch nicht wissen; es muss flexibel bleiben. Darum:
- Fest sind nur die Kennung (`paket/kennung`) und die Verbindungen. Fächer, Platten und Startseite sind Beschriftung und dürfen sich jederzeit ändern.
- Kein Inhalt nennt eine Ansicht. Jede Ansicht sagt bei jedem einzelnen Ding selbst, ob sie es zeigen kann (`kennt`).
- Hat ein Ding kein eigenes Bild, hilft eine Verbindung: `art:"betrifft"` führt zum Organ. So haben alle 275 Krankheiten ein Bild in HumanMed, bei 58 ist es nur ein ganzes Organsystem (z. B. Diabetes: Hormonsystem). Genauer wird es durch mehr Zuordnungen in HumanMed, nicht hier.

## Themen verbinden (26.12.2026)
Die Verbindung zwischen zwei Themen gehört keinem von beiden, darum steht sie in `inhalte/querverweise.json` (`VERTRAG.md`, „Querverweise“). So muss kein Fach das andere kennen, und ein neues Fach braucht nur neue Zeilen.
Der Anfang: Spanische Grippe → Grippe, Pest → Lymphknoten, Pocken → Immungedächtnis, Vasco da Gama → Skorbut. Pest und Pocken stehen nicht unter den Krankheiten der Lern-App, darum führen sie gleich zum Körper.
Auch Chemie und Medizin (Eisen → Blutfarbstoff, Harnstoff als Molekül) stehen dort; den früheren Baustein „Brücken“, den man selbst einstecken musste, gibt es nicht mehr.
Neuer Verweis: eine Zeile, beide Kennungen müssen es geben. `python3 tests/bezuege.py` prüft sie, dann mit den echten Apps ausprobieren.

## Offen
- Querverweise sieht man nur im Baukasten, nicht in der Lern-App oder im ChronoGlobe allein.
- `bringt` und `platte` stehen im Katalog je Inhalt von Hand. Welche Bücher ein Inhalt bringt (`pakete`), trägt `inhalte/bau.py` nach `fach`, `nur` und `ohne` ein; ein neues Buch im Regal kommt so von selbst dazu.

## Erkenntnisse, die nicht verloren gehen sollen
- „Abspielen“ braucht keine eigene Fähigkeit; Steuern geht über Aktionen, der Zustand einer Ansicht sind ihre Aktionswerte.
- Wenige allgemeine Ansichten ersetzen viele spezielle.
- Fremde Werkzeuge bindet man über ein Adressmuster ein. MolView und OpenStreetMap waren in der Arbeitsumgebung vom Netz gesperrt.
- Erklärungen müssen nicht nach HumanMed kopiert werden; sie kommen aus der Lern-App.
- Listen, die aus einem anderen Projekt abgeleitet sind, veralten still: Am 26.12.2026 fehlten hier fünf neue Lymph-Teile aus HumanMed. Darum prüft `tests/bezuege.py` alle Bezüge zwischen den Projekten, und `inhalte/bau.py` bricht ab, statt fehlende Nachbarn zu überspringen.
- In jedem angebundenen Projekt steht in `CLAUDE.md` der Abschnitt „Gehört zum Baukasten“ mit dem, was der Baukasten von dort nutzt. Ein neues Projekt bekommt ihn auch.
- `inhalte/humanmed.json` entsteht in `inhalte/bau.py` aus `modelle/verweise.json` von HumanMed (Ordner daneben).
- Eine Kennung mit unbekanntem Paket wird erst nach 15 Sekunden als unbekannt gemeldet, weil Quellen spät kommen dürfen.

## Chemie (26.12.2026)
- Holger nennt die Biochemie der Lern-App sein „Chemie-Buch“. Sie ist der Inhalt `biochemie` (Platte Chemie); `lernapp` lässt sie aus (`ohne`), damit jedes Paket genau einen Besitzer hat.
- Chemie 3D ist eine eigene App auf der Startseite, Paar „Chemie lernen“. Verbunden über Querverweise `gleich` zwischen `molekuele/…` und `biochemistry/…`; ein neues Molekül braucht dort eine Zeile.
- `einzeln` (Katalog): „Moleküle“ bleibt in der Werkstatt einzeln wählbar, obwohl Chemie 3D sie mitbringt.
- MolView ist seit 26.12.2026 nicht mehr dabei (doppelt zu Chemie 3D). Die PubChem-Nummer steht nur noch in `chemie`, nicht mehr in den Daten des Baukastens.
- Die Browser-Prüfungen scheitern unter Last gelegentlich an einer Zeitgrenze; einzeln wiederholen.

## HumanMed
Repository `HolgerBuick/humanmed`, https://holgerbuick.github.io/humanmed/. In beide Richtungen verbunden (seit 25.12.2026):
- Hin: `ansichten/fremd.html` öffnet `#s=paket/kennung`, HumanMed springt hin und hebt hervor (dort „Link von außen“ in `src/app.js`).
- Zurück: Antippen in HumanMed meldet `gewaehlt` (dort `sagWeiter`), der Baukasten zeigt den Text. Regeln für solche Seiten: `VERTRAG.md`, „Fremde Seiten“.
- Zuordnung: `modelle/verweise.json` in HumanMed, erzeugt aus der Lern-App; danach hier `python3 inhalte/bau.py`. Etwa 300 kleine Teile, vor allem Hautstellen, haben noch keinen Text; HumanMed sagt das beim Antippen.

## ChronoGlobe
Repository `HolgerBuick/chronoglobe`. Ansicht `globus` öffnet `#kennung` und meldet `gewaehlt`. Die Ereignisse (`geschichte`) sind die Bücher mit dem Fach `geschichte` im gemeinsamen Regal (`colab-knowledge-graph`, `buecher/`, Regeln dort in `README.md`); auch ChronoGlobe und die Lern-App lesen daraus.
Themen wie „Seuchen & Natur“ haben keinen Ort; die Kugel zeigt dann ein Ereignis daraus.

## Radio-Zeitmaschine
Repository `HolgerBuick/radiotimemachine`. Ansicht `radio`, hängt an den Geschichtsdaten, nicht am Globus: Ereignisse von 1900 bis 1991 haben im gemeinsamen Regal ein Feld `radio` (Jahr oder Anlass im Radio).
- Ein Ereignis soll nie nur auf sein Jahr zeigen, wenn es eine passende Aufnahme gibt, sonst laufen beliebige Sender. Neuer Anlass: in `radiotimemachine/tools/add_events.py`, Liste `K`, dann `--ausgesucht`; im Regal `radio=anlass` in `zeit_ort.txt` des Buchs, dann `buecher/bauen.py`.
- Dreht man am Radio ein Jahr ein, findet der Baukasten das Ereignis auch über das Jahr (`auch` im Katalog), selbst wenn es einen eigenen Anlass hat.
- Ausgesuchte Aufnahmen je Ereignis stehen in `radiotimemachine/tools/add_events.py` (Liste `K`, eintragen mit `--ausgesucht`). Ohne eigene Aufnahme, also nur mit Jahr: Tsushima, Gallipoli, Somme, Spanische Grippe.
- Hin: `#1930` oder `#mauerfall`. Zurück: Das Radio meldet beim Drehen `gewaehlt {wert}`, der Rahmen sucht das Ereignis dazu.
- Im kleinen Fenster sitzt der Ein/Aus-Schalter über der Zeitwalze.
- Hören braucht immer Internet. Ton ließ sich in der Arbeitsumgebung nicht prüfen (Quellen gesperrt).

## Daten und Apps sind getrennt
`geschichte` und `lernapp` sind Inhalte, `globus`, `lernen`, `radio`, `humanmed` Ansichten. Die Lern-App allein fragt auf der Startseite: Körper, Geschichte oder eigene Inhalte (`#own` in der Lern-App).
Ohne Baukasten geöffnet fragt sie dasselbe selbst. Fächer und Bücher stehen im gemeinsamen Regal (`subjects` und `datasets` in dessen `index.json`), die App kennt kein Fach.

## Eigene Inhalte und Abgleich (26.12.2026)
Holgers Frage war: In welcher Sprache werden die Bausteine verbunden, und passt ein selbst geschriebener Eintrag „Knochen“ zu HumanMed? Regel: verbunden wird über die Kennung, Namen in allen Sprachen helfen beim Finden, der Mensch bestätigt (`VERTRAG.md`, „Gleiches erkennen“).
- `quellen/eigenes.html` liest, was in der Lern-App selbst angelegt wurde, aus deren Speicher auf dem Gerät (`wg_main`, gleiche Herkunft) und merkt Änderungen von selbst. Auf der Startseite: Lern-App mit HumanMed wählen, „Eigene Inhalte“.
- Die Paketkennung entsteht aus dem Titel (`eigeneKennung` in `lernformat.js`, `ownSlug` in der Lern-App, beide müssen gleich rechnen). Ein umbenannter Datensatz gilt darum als neu.
- `inhalte/koerper-namen.json` enthält lateinische Namen für Teile, die in der Lern-App keinen haben (`inhalte/bau.py`).
- Der Auftrag für die KI in der Lern-App verlangt zusätzlich den Fachnamen, in der Anatomie den lateinischen. Von Kennungen muss die KI nichts wissen.
- Ohne Treffer bleibt der Eintrag lernbar, nur ohne 3D-Bild. „↔“ in der Liste zeigt, was verbunden ist. Von Hand verbinden und lösen geht auf der Karte.

## Lern-App
Repository `HolgerBuick/colab-knowledge-graph`, `learning-app/de.html`. Zwei Bausteine: „Lern-App“ (die App selbst, Ansicht) und die Bücher aus dem gemeinsamen Regal (`buecher/`, gehört keiner App; Quelle).
- Beide Apps liegen unter derselben Adresse, darum gilt im Baukasten derselbe Lernstand.
- Beim Lernen meldet sie eine Struktur erst nach der Antwort, damit das Modell nichts verrät. Eine Auswahl von außen unterbricht die Runde nicht, sie bietet nur „Öffnen“ an.
- Hat sie wenig Höhe, blendet sie ihr Suchfeld aus und macht die untere Leiste schmal (Klasse `hosted`).
- Das Muster nutzt `{lernapp}` statt `{paket}`: Diese Eigenschaft setzt nur `quellen/lernapp.html`, so passt die Ansicht nur zu Dingen der Lern-App.

## Veröffentlichung
Das Repository ist öffentlich. Die App läuft über GitHub Pages direkt aus den Dateien auf `main` („Deploy from a branch“, Ordner `/ (root)`): https://holgerbuick.github.io/baukasten/
Es gibt keinen Bauschritt, und so soll es bleiben: nur relative Adressen, weil die App im Unterordner `/baukasten/` liegt; `.nojekyll` sorgt dafür, dass alle Dateien unverändert ausgeliefert werden.
Jeder Push auf `main` ist damit nach ein bis zwei Minuten live.
