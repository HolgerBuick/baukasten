# Übergabe (31.12.2026)

## Gemeinsam drehen entfernt (2.1.2027)
Holger: Es gab immer noch Probleme, die Funktion soll raus. Kette, `drehe`/`gedreht` und `bereit {dreht}` sind weg; 3D-Apps melden nur noch `bereit {koerper:true}` (zweimal dieselbe markiert gemeinsam). Auch der Rest in HumanMed ist seitdem heller (Glas halb durchsichtig).

## Pathways (2.1.2027)
Neue App `HolgerBuick/pathways`: Schaubilder aus Stationen und Wegen (Blutkreislauf, Fühlen bis ins Gehirn, Citratzyklus). Holger: „Der App können wir nachher immer noch einen anderen Namen geben.“ Sie trägt nur Kennungen aus dem Regal, Erklärungen stehen in der Library; `inhalte/pathways.json` entsteht mit `bau.py`. Nicht fachlich geprüft. Offen: „Was fällt aus?“, Übernahme aus Reactome/WikiPathways (CC0), Schaltzeichen.

## Der Start (1.1.2027)
Holgers Wunsch: nur „weitermachen“ oder „frei anfangen“, überall gleich. Regeln: VERTRAG.md „Der Start“; Code: `menue.js` (`hbStart`). Feste Anfänge (`anfang`) sind gestrichen, Gruppen öffnen leer. Anleitung als Buch `console-guide` im Regal.
Offen: Chemistry 3D und Observatory zeigen ohne Wahl ein Grundbild (Koffein, Sonnensystem); Chrono-Globe merkt sich das gewählte Ereignis, nicht das bloß eingestellte Jahr.

## Bestätigen ohne Scrollen, Zeichen erneuern
Die Auswahl wird über eine feste Leiste unten bestätigt (`.wahlleiste` in `wahl.js`, Startseite und „Meine Apps“). Ändert sich ein App-Bild, braucht es im Manifest eine neue Adresse (`?v=…`), sonst behält Android das alte (so blieb das Lego-Zeichen).

## Neue Namen und Symbole (31.12.2026)
Holger schickte ein Bild mit zehn Symbolen und englischen Namen: „Das wird jetzt komplett durchgezogen.“ Umgesetzt in allen Apps und auf tsoo.de, Namen genau wie im Bild. Die Symbole sind nach der Vorlage neu gezeichnet (die war zu klein zum Übernehmen), Quelle `bilder/symbole.mjs`. `VERTRAG.md`, „Gemeinsame Bedienung“.

## Aus dem Baukasten wurde die Konsole (31.12.2026)
Holger: Sie gleicht ab und kann mehr als zusammenstecken. Sichtbar heißt alles „Konsole“, neues Zeichen (zwei Felder und eine Bedienleiste). Der Vertrag steht in `VERTRAG.md`, „Die Konsole und ihre Apps“: allein lauffähig, zu Hause in der Konsole. Repo, Adresse `/baukasten/`, Schlüssel und Dateinamen sind geblieben.
Offen (Vorschlag): die Adresse auf `/konsole/` umziehen. Dafür muss Holger das Repo selbst umbenennen, alte Links leiten nicht weiter, installierte Apps müssten neu installiert werden.

## Sternwarte (30.12.2026)
Eigene App aus `HolgerBuick/sternwarte` (Sternenhimmel, ISS, Sonnensystem, Mond, Planeten, Mars-Landestellen, Flug von Apollo 11), Inhalt `himmel`, Thema Astronomie. Dazu das Astronomie-Buch (`astronomie`, Paket `astronomy`, Kennungen wie `himmel`, in `querverweise.json` mit `gleich` verbunden). Offenes steht dort in `UEBERGABE.md`.

## Speichern und Abgleichen (31.12.2026)
Holger: In der Lern-App aktualisiert sich live, beim Puzzle nicht; „eine Ordnung reinbringen und ein System“, kein kopierter Code. Jetzt: `stand.js` für alle Apps (`VERTRAG.md`, „Speichern und Abgleichen“), live, im Menü ⋯ „Auf allen Geräten“. Die gemeinsamen Dateien werden von `/baukasten/` geladen statt kopiert.
Seit 31.12.2026 ist auch die Lern-App dabei: Sie mischt ihre Lernstände selbst (`hbStand.quelle`), alles andere (Code, Server, Verschlüsselung, Live, Fenster) macht `stand.js`; die Dateien auf dem Server blieben dieselben. Der Puzzle-Stand vom ersten Server-Versuch (Datei „puzzle“, nur wenige Stunden) wird nicht übernommen, der Stand auf dem Gerät bleibt.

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
Startseite mit „Weitermachen“, „Gruppen“ und „Selbst verbinden“; acht Apps und ihre Inhalte (`katalog.json`); Hülle fürs Handy und für breite Bildschirme, hell und dunkel, auch ohne Netz.
Geprüft mit `node tests/pruefe.mjs` (unter einer Minute, immer nur ein Lauf zugleich; mit Suchwort nur ein Teil). Ansehen: `node tests/server.mjs`, dann Port 8801.
Neue eigene App: Eintrag in `katalog.json` mit `app`, `bild`, `mit`, `braucht` (`VERTRAG.md`, „Der Katalog“). Alles andere kommt von selbst.

## Krankheiten am Gang erkennen, auch zum Lernen (31.12.2026)
Holger wollte die Gangarten aus HumanMed lernen können, sauber gelöst statt angeflickt. Regel dazu: `VERTRAG.md`, „Wissen ins Regal, Können in die App“.
- Das Regal kennt zu einem Eintrag jetzt Bild, Ton und **Bewegung**, für jedes Fach gleich. Wissen über die Gänge: `buecher/moves/moves.txt`, Zuordnung `quellen/<buch>/moves.txt`; Filme dreht `humanmed/build/filme.mjs`.
- Bibliothek: Abschnitt „So sieht es in Bewegung aus“ mit normalem Gehen daneben, Filter, Vergleichen. Lernen: Frage in der Lernrunde und Übung „An der Bewegung“. HumanMed zeigt denselben Gang in 3D, in der Konsole nach der Antwort von selbst.
- Neuer Gang: in HumanMed bauen, Zeile in beide `moves.txt`, Film drehen, `bauen.py`, `npm run verweise`. Neue Art Bewegung (Herzschlag, Gelenk, Zellteilung): dasselbe, ohne neues Programm in der Lern-App.

## Eine Suche, die überall dasselbe findet (29.12.2026)
Holger wollte die Suche für drei Lagen grundsätzlich durchdacht haben: App allein, App allein in der Konsole, mehrere in der Konsole, und welche Rolle die Bibliothek dabei spielt. Ergebnis (`VERTRAG.md`, „Ein Suchfeld für alles“):
- Gefunden wird, was die offenen Apps zeigen können. Die Bibliothek ist dabei eine App wie jede andere. Lernen hat keine eigenen Funde.
- Andere Namen („Mauerfall“) stehen nur in den Büchern (`synonyms.txt`), es gibt kein zweites Wörterbuch.
- Alle sieben Apps mit eigenen Funden haben die vollständige Suche (`hbSuche.alles`, `sucht: true`). Alle haben allein dieselbe Lupe `<hb-suche>` aus `menue.js` mit demselben Fenster; ein eigenes Suchfeld hat oben keine mehr.
- Die Namen aus den Büchern nimmt jede App beim Bauen mit: `programm.json` (Fernseher), `modelle/suchworte.json` (HumanMed), `ereignisse.json` (Radio), `daten/namen.json` (Chemie), `names.json` (Cube Swap). `tests/bezuege.py` merkt, wenn eine Abschrift veraltet ist, und nennt den Befehl.
- Höchstens 40 Funde je Liste, die besten zuerst, überall gleich.
- ChronoGlobe lädt seine Einträge aus Wikidata in der Konsole erst mit der ersten Suche (4 bis 5 MB). Die eigenen Ereignisse stehen sofort da.

## Nur was gewählt ist (29.12.2026)
Holger: „wenn ich die Bibliothek nicht mit reinnehme in die Konsole, dann erwarte ich die Textkarte nicht.“ Bis dahin zeigte die Hülle zu jedem Ding eine eigene Karte mit dem Text der Bücher, mit der Lern-App stand alles doppelt da.
- Die Textkarte ist weg. Was auf ihr stand, hat einen anderen Platz: Vorschläge und Hinweise in der Zeile über der Bühne (Querverweise ohne eigene Zeile, seit 31.12.2026), der Abgleich in „Meine Apps“.
- Die Lern-App steht als zwei Apps in der Konsole: „Bibliothek“ (nachschlagen) und „Lernen“ (üben und prüfen). Es bleibt ein Programm mit einem Speicher (`?part=read`, `?part=learn`); allein geöffnet ist sie ganz wie immer. **Die Bibliothek steht für sich, Lernen setzt sie voraus** (Holger, 29.12.2026: „die lernapp ist nur mit der bibliothek zu öffnen“). Bücher wählen, lesen und eigene anlegen geht nur in der Bibliothek, darum steht nichts doppelt da. Katalogfeld und Nachricht `voraus` in `VERTRAG.md`; „Text dazu“ in Lernen holt die Bibliothek nach vorn.
- Die Bücher laufen im Hintergrund immer mit, wenn eine App sie braucht, um den anderen zu folgen. Zu sehen sind sie nicht.

## Fenster und App-Bilder (30.12.2026)
Holger fand den Knopf „Eine App zweimal zeigen“ unklar (er fragte nur, welche App doppelt soll) und wollte je eine Lösung für Handy und Rechner ohne Haken. Jetzt: Die Bilder der Apps sind die Bedienung, „Teilen“ öffnet ein leeres Fenster, das selbst fragt, „–“ klappt weg (Regeln in `VERTRAG.md`). Weg sind die Umschalter mit Namen, „Nur diese groß“/„Beide“ und der Knopf oben. Bekannte Grenze: Am Handy passen oben vier Bilder hin, ab fünf Apps wischt man die Reihe.

## Gruppen statt Werkstatt (29.12.2026)
Holger: „die Bausteine in der Werkstatt brauchen wir glaube ich nicht“; wer Apps zusammenklickt und öffnet, dessen Auswahl „merkt sich die Konsole fürs nächste Mal, indem sie daraus eine Gruppe bildet“, mit selbst gebildetem, änderbarem Namen; „die vorgegebenen Gruppen reduzieren wir auf zwei“, alle „über ein anklickbares Symbol löschen“.
- Die Regeln stehen in `VERTRAG.md`, „Gemeinsame Bedienung“, das Rechnen in `gruppen.js` und `platten.js` (`zusammen`).
- Entfernt sind Werkstatt, Grundplatten zum Stecken, eigene Dateien und fremde Adressen, die Beispiele (Motor, Ablauf, Zahlen, Orte, Periodensystem) und ihre Ansichten (Raum, Übersicht, Zusammenhänge, Werte). Was jemand damit gespeichert hatte, bleibt auf dem Gerät liegen, wird aber nicht mehr gelesen. Im Verlauf von Git ist alles noch da.

## Wie Kaufsoftware (30.12.2026)
Gleiche Werkzeugleiste (`hb-werk`) in HumanMed, Chemie 3D, Cube Swap und Fernseher; Fernseher mit neuem Gehäuse, Schaltern und Programmliste; Radio am Handy mit eigener Zeile für Name und Knöpfe.
Erledigt (30.12.2026): Radio am Rechner (Senderliste neben dem Gerät), ChronoGlobe am Handy (feste Leiste oben), Fenster und Aufklapp-Listen in allen Apps gleich (Regel in `VERTRAG.md`).

## Fernseher
Eigenes Projekt `HolgerBuick/fernseher` (wie das Radio), eingebunden über `fremd.html`. Er ersetzt den früheren Baustein `kino`: Der war ChronoGlobe mit `?ansicht=kino` und zeigte allein geöffnet die Weltkugel. Auch die Kino-Ansicht in ChronoGlobe selbst (⛶, „Im Kino ansehen“, `?ansicht=kino`) ist entfernt (28.12.2026): Holger will das nur im Fernseher.
Er zeigt, was in seinem Programm steht (`inhalte/fernseher.json`, von `inhalte/bau.py`): Geschichte und Körper. Die Inhalte sagen dafür `bringt: video`. Ohne eigenes Video sucht er bei Wikimedia Commons und im Internet Archive. Sein Programm (`programm.json`) wird dort gebaut; `tests/bezuege.py` prüft die Kennungen.
Alle Videos stehen im Fernseher, keine in ChronoGlobe (28.12.2026). Holgers Grundsatz: In einer App wird etwas angetippt, die Konsole fragt die anderen, ob sie etwas dazu haben. „Eigentlich sollte das immer so umgesetzt sein.“
ChronoGlobe meldet darum jeden Eintrag, auch ohne Lernpaket (`chronoglobe/…`). Die mit Video kennt der Inhalt `ereignisse` (`inhalte/ereignisse.json`, nur Kennung, Name und Jahr, von `inhalte/bau.py` aus dem Programm des Fernsehers). Meldet eine App etwas, das kein Inhalt kennt, bleiben die anderen still stehen.

## Werbefreie Videos (29.12.2026)
Holger: deutsche Videos, möglichst außerhalb von YouTube, YouTube abschaltbar (Werbung). Der Fernseher nutzt dafür die Mediatheken (mediathekviewweb.de, nur ausgesuchte Wissensreihen): fest im Programm, als sechs eigene Sender (`reihen.json`, der Konsole nicht bekannt) und in der Suche der App. Wöchentlich aufgefrischt (`fernseher/.github/workflows/mediathek.yml`). Offen: Die meisten Medizin-Einträge haben noch kein deutsches Video.

## Cube Swap (27.12.2026)
Holgers 3D-Würfelpuzzle (`HolgerBuick/cube-swap`), eigene App. Puzzeln lässt sich nur, was ein Bild hat: `baukasten.json` dort, Abschrift `inhalte/cubeswap.json` (`bau.py`); die Inhalte sagen dafür `bringt: puzzle`. Gelöst meldet es `gewaehlt`; ein laufendes Spiel wird durch Lesen nicht verworfen. Am Handy meldet es beim ersten Zug `platz` und hat den Knopf „📖 Text zeigen“ zurück. Ohne Netz speichert es selbst, sobald man es einmal offen hatte; in der Konsole gibt es dafür keinen Schalter.
Seit 28.12.2026: Teile mit Namen gibt es in allen Körpermodellen, in der Zelle und in den CT- und MRT-Schnitten (`js/parts.js` dort, die einzige Liste). Antippen meldet auch im Schnittmodus. Hat ein Ding mehrere Bilder, zeigt Cube Swap sie oben zur Auswahl, die mit antippbaren Teilen zuerst (`VERTRAG.md`, „Mehrere Bilder zu einem Ding“); Zuordnung und Reihenfolge macht `tools/links.js` dort. Ideen für später: Chemie (Moleküle aus Chemie 3D als Puzzle) und Geschichte (Bauwerke).
In der Konsole ist das Spiel aus (nur ansehen), einschaltbar im Menü ⋯ und mit dem Puzzle-Knopf (Holger, 28.12.2026); dann stehen die Modelle aufrecht und in echten Proportionen. Seit 28.12.2026 kommen 76 weitere Modelle dazu (Organe, Knochen, Muskeln, Gefäße und Nerven, Moleküle des Lebens): eine Liste, `tools/bodies.txt` dort; Quellen HumanMed/Z-Anatomy, HuBMAP Human Reference Atlas, Protein Data Bank. `inhalte/cubeswap.json` danach mit `bau.py` neu bauen.

## Platz auf dem Handy
Regel: Was man gerade braucht, bekommt den Platz, der Rest wartet.
- Zwei Ansichten teilen sich den Bildschirm: Balken in der Mitte zum Ziehen, jedes Fenster mit seiner Reihe aus App-Bildern (siehe „Fenster und App-Bilder“).
- Holger fand „Chemie lernen“ chaotisch (26.12.2026): Seit es eine gemeinsame Bedienung der Fenster gibt, hat ein festes Paar am Handy keine Fensterüberschriften und keine „Groß“-Knöpfe mehr. Nichts doppelt sagen, und beim Blättern darf kein Fenster verschwinden (eine App-Ansicht braucht dafür `ohne` im Katalog).
- Eine eingebettete Seite darf bei wenig Höhe nie das Feld ausblenden, in dem gerade getippt wird: Die Tastatur macht das Fenster niedrig, das Feld verschwindet, die Tastatur geht zu (so war es in der Lern-App).
- Geht in einer Ansicht ein Fenster auf, das zu niedrig wäre, meldet sie `platz` (`VERTRAG.md`, „Fremde Seiten“) und ist danach wieder klein. So löst die Hülle es für alle Ansichten, nicht jede für sich.
- tsoo.de (Repo `home`): Die Konsole steht oben groß (Bildschirmfotos in `img/console/`), darunter ihre Apps (`group: "console"` in `index.html`), ganz unten „Weitere Apps“. Dunkel, sachlich, Stil in `stil.css`. Neue App: Eintrag und Handybilder in `img/shots/`; `tests/bezuege.py` meldet, wenn eine fehlt.

## Apps auswählen
Startseite und „Meine Apps“ malen dieselben Kacheln (`wahl.js`): blau mit Haken = gewählt, grau gestrichelt mit Plus = passt dazu (bewusst nicht grün, das hieß für Holger „schon gewählt“), blass = passt nicht (antippen beginnt eine neue Auswahl). Farbe nie allein, immer mit Zeichen.
„Meine Apps“ gilt beim Schließen: `wechsleApps` in `huelle.js` baut die laufende App ohne Neuladen um, abgewählte Ansichten verschwinden sofort. Leere Auswahl führt zur Startseite.
Alle eigenen Apps haben denselben Knopf mit dem Konsolen-Zeichen oben rechts (`VERTRAG.md`, „Gemeinsame Bedienung“; Holger, 27.12.2026: Bedienung und Aussehen sollen zusammenpassen). Er ist in jedem Projekt selbst eingebaut, nicht aus einer gemeinsamen Datei geladen, damit jede App ohne Netz und als einzelne Datei läuft; `tests/bezuege.py` hält die Kopien gleich.

## Ein System (27.12.2026)
Holger: Es soll sich wie ein System anfühlen und Gewohnheit unterstützen. Darum: alle Apps dunkel, oben rechts überall Konsolen-Zeichen und ⋯ (in der Konsole öffnet das Zeichen „Meine Apps“), eigene Apps ohne die Zeile „In neuem Fenster öffnen“, und „Weitermachen“ auf der Startseite.

2026-12-27, Holger: „wenn die zusammen geöffnet sind, macht es keinen Sinn, dass die in unterschiedlichen Mode laufen“. Jetzt eine Wahl (Dunkel, Hell, Wie Handy) für alle Apps: `aussehen.js`, VERTRAG.md „Gemeinsame Bedienung“. Schalter in der Konsole (Startseite, „Meine Apps“) und in jedem Menü.
Fernseher unterwegs: Programm, Infos und eigene Einstellungen gehen ohne Netz, YouTube- und Mediathek-Videos nicht; freie Filme (Wikimedia, Internet Archive) lassen sich speichern.

## Inhalte richten sich nie nach Ansichten (26.12.2026)
Holger: Die Einteilung darf sich nicht nach etwas richten, was wir noch nicht wissen; es muss flexibel bleiben. Darum:
- Fest sind nur die Kennung (`paket/kennung`) und die Verbindungen. Fächer, Themen und Startseite sind Beschriftung und dürfen sich jederzeit ändern.
- Kein Inhalt nennt eine Ansicht. Jede Ansicht sagt bei jedem einzelnen Ding selbst, ob sie es zeigen kann (`kennt`).
- Hat ein Ding kein eigenes Bild, hilft eine Verbindung: `art:"betrifft"` führt zum Organ. So haben alle 275 Krankheiten ein Bild in HumanMed, bei 58 ist es nur ein ganzes Organsystem (z. B. Diabetes: Hormonsystem). Genauer wird es durch mehr Zuordnungen in HumanMed, nicht hier.

## Themen verbinden (26.12.2026)
Die Verbindung zwischen zwei Themen gehört keinem von beiden, darum steht sie in `inhalte/querverweise.json` (`VERTRAG.md`, „Querverweise“). So muss kein Fach das andere kennen, und ein neues Fach braucht nur neue Zeilen.
Der Anfang: Spanische Grippe → Grippe, Pest → Lymphknoten, Pocken → Immungedächtnis, Vasco da Gama → Skorbut. Pest und Pocken stehen nicht unter den Krankheiten der Lern-App, darum führen sie gleich zum Körper.
Auch Chemie und Medizin (Eisen → Blutfarbstoff, Harnstoff als Molekül) stehen dort; den früheren Baustein „Brücken“, den man selbst einstecken musste, gibt es nicht mehr.
Neuer Verweis: eine Zeile, beide Kennungen müssen es geben. `python3 tests/bezuege.py` prüft sie, dann mit den echten Apps ausprobieren.

## Offen
- Querverweise sieht man nur in der Konsole, nicht in der Lern-App oder im ChronoGlobe allein.
- `bringt` und `platte` stehen im Katalog je Inhalt von Hand. Welche Bücher ein Inhalt bringt (`pakete`), trägt `inhalte/bau.py` nach `fach`, `nur` und `ohne` ein; ein neues Buch im Regal kommt so von selbst dazu.

## Erkenntnisse, die nicht verloren gehen sollen
- „Abspielen“ braucht keine eigene Fähigkeit; Steuern geht über Aktionen, der Zustand einer Ansicht sind ihre Aktionswerte.
- Wenige allgemeine Ansichten ersetzen viele spezielle.
- Fremde Werkzeuge bindet man über ein Adressmuster ein. MolView und OpenStreetMap waren in der Arbeitsumgebung vom Netz gesperrt.
- Erklärungen müssen nicht nach HumanMed kopiert werden; sie kommen aus der Lern-App.
- Listen, die aus einem anderen Projekt abgeleitet sind, veralten still: Am 26.12.2026 fehlten hier fünf neue Lymph-Teile aus HumanMed. Darum prüft `tests/bezuege.py` alle Bezüge zwischen den Projekten, und `inhalte/bau.py` bricht ab, statt fehlende Nachbarn zu überspringen.
- In jedem angebundenen Projekt steht in `CLAUDE.md` der Abschnitt „Gehört zur Konsole“ mit dem, was die Konsole von dort nutzt. Ein neues Projekt bekommt ihn auch.
- `inhalte/humanmed.json` entsteht in `inhalte/bau.py` aus `modelle/verweise.json` von HumanMed (Ordner daneben).
- Eine Kennung mit unbekanntem Paket wird erst nach 15 Sekunden als unbekannt gemeldet, weil Quellen spät kommen dürfen.

## Chemie (26.12.2026)
- Holger nennt die Biochemie der Lern-App sein „Chemie-Buch“. Sie ist der Inhalt `biochemie` (Thema Chemie); `lernapp` lässt sie aus (`ohne`), damit jedes Paket genau einen Besitzer hat.
- Chemie 3D ist eine eigene App auf der Startseite, verbunden über Querverweise `gleich` zwischen `molekuele/…` und `biochemistry/…`; ein neues Molekül braucht dort eine Zeile.
- MolView ist seit 26.12.2026 nicht mehr dabei (doppelt zu Chemie 3D). Die PubChem-Nummer steht nur noch in `chemie`, nicht mehr in den Daten der Konsole.
- Die Browser-Prüfungen scheitern unter Last gelegentlich an einer Zeitgrenze; einzeln wiederholen.

## HumanMed
Repository `HolgerBuick/humanmed`, https://holgerbuick.github.io/humanmed/. In beide Richtungen verbunden (seit 25.12.2026):
- Hin: `ansichten/fremd.html` öffnet `#s=paket/kennung`, HumanMed springt hin und hebt hervor (dort „Link von außen“ in `src/app.js`).
- Zurück: Antippen in HumanMed meldet `gewaehlt` (dort `sagWeiter`), die anderen Apps folgen. Regeln für solche Seiten: `VERTRAG.md`, „Fremde Seiten“.
- Zuordnung: `modelle/verweise.json` in HumanMed, erzeugt aus der Lern-App; danach hier `python3 inhalte/bau.py`. Etwa 300 kleine Teile, vor allem Hautstellen, haben noch keinen Text; HumanMed sagt das beim Antippen.

## ChronoGlobe
Repository `HolgerBuick/chronoglobe`. Ansicht `globus` öffnet `#kennung` und meldet `gewaehlt`. Die Ereignisse (`geschichte`) sind die Bücher mit dem Fach `geschichte` im gemeinsamen Regal (`colab-knowledge-graph`, `buecher/`, Regeln dort in `README.md`); auch ChronoGlobe und die Lern-App lesen daraus.
Themen wie „Seuchen & Natur“ haben keinen Ort; die Kugel zeigt dann ein Ereignis daraus.

## Radio-Zeitmaschine
Repository `HolgerBuick/radiotimemachine`. Ansicht `radio`, hängt an den Geschichtsdaten, nicht am Globus: Ereignisse von 1900 bis 1991 haben im gemeinsamen Regal ein Feld `radio` (Jahr oder Anlass im Radio).
- Ein Ereignis soll nie nur auf sein Jahr zeigen, wenn es eine passende Aufnahme gibt, sonst laufen beliebige Sender. Neuer Anlass: in `radiotimemachine/tools/add_events.py`, Liste `K`, dann `--ausgesucht`; im Regal `radio=anlass` in `zeit_ort.txt` des Buchs, dann `buecher/bauen.py`.
- Dreht man am Radio ein Jahr ein, findet die Konsole das Ereignis auch über das Jahr (`auch` im Katalog), selbst wenn es einen eigenen Anlass hat.
- Ausgesuchte Aufnahmen je Ereignis stehen in `radiotimemachine/tools/add_events.py` (Liste `K`, eintragen mit `--ausgesucht`). Ohne eigene Aufnahme, also nur mit Jahr: Tsushima, Gallipoli, Somme, Spanische Grippe.
- Hin: `#1930` oder `#mauerfall`. Zurück: Das Radio meldet beim Drehen `gewaehlt {wert}`, der Rahmen sucht das Ereignis dazu.
- Im kleinen Fenster sitzt der Ein/Aus-Schalter über der Zeitwalze.
- Hören braucht immer Internet. Ton ließ sich in der Arbeitsumgebung nicht prüfen (Quellen gesperrt).

## Daten und Apps sind getrennt
`geschichte`, `lernapp` und `biochemie` sind Inhalte (Bücher), `globus`, `bibliothek`, `lernen`, `radio`, `humanmed` Ansichten.
HumanMed läuft auch ohne Bücher: Dann kommen von selbst die „Namen der Körperteile“ (`inhalte/koerper.json`). Mit der Bibliothek oder „Lernen“ kommen die Bücher und ersetzen sie.
Ohne Konsole geöffnet fragt die Lern-App selbst, womit es losgehen soll. Fächer und Bücher stehen im gemeinsamen Regal (`subjects` und `datasets` in dessen `index.json`), die App kennt kein Fach.

## Eigene Inhalte und Abgleich (26.12.2026)
Holgers Frage war: In welcher Sprache werden die Bausteine verbunden, und passt ein selbst geschriebener Eintrag „Knochen“ zu HumanMed? Regel: verbunden wird über die Kennung, Namen in allen Sprachen helfen beim Finden, der Mensch bestätigt (`VERTRAG.md`, „Gleiches erkennen“).
- `quellen/eigenes.html` liest, was in der Bibliothek selbst angelegt wurde, aus deren Speicher auf dem Gerät (`wg_main`, gleiche Herkunft) und merkt Änderungen von selbst. Auf der Startseite: Bibliothek mit HumanMed wählen, „Eigene Inhalte“.
- Die Paketkennung entsteht aus dem Titel (`eigeneKennung` in `lernformat.js`, `ownSlug` in der Lern-App, beide müssen gleich rechnen). Ein umbenannter Datensatz gilt darum als neu.
- `inhalte/koerper-namen.json` enthält lateinische Namen für Teile, die in der Lern-App keinen haben (`inhalte/bau.py`).
- Der Auftrag für die KI in der Lern-App verlangt zusätzlich den Fachnamen, in der Anatomie den lateinischen. Von Kennungen muss die KI nichts wissen.
- Ohne Treffer bleibt der Eintrag lernbar, nur ohne 3D-Bild. Von Hand verbinden geht über die Zeile über der Bühne, lösen in „Meine Apps“.

## Lern-App
Repository `HolgerBuick/colab-knowledge-graph`, `learning-app/de.html`. In der Konsole zwei Ansichten, „Bibliothek“ und „Lernen“, dazu die Bücher aus dem gemeinsamen Regal (`buecher/`, gehört keiner App; Quelle).
- Beide Apps liegen unter derselben Adresse, darum gilt in der Konsole derselbe Lernstand.
- Beim Lernen meldet sie eine Struktur erst nach der Antwort, damit das Modell nichts verrät. Eine Auswahl von außen unterbricht die Runde nicht, sie bietet nur „Öffnen“ an.
- In der Konsole hat sie kein eigenes Suchfeld, von der Leiste oben bleibt nur ⋯; bei wenig Höhe wird auch die untere Leiste schmal (Klasse `hosted`).
- Das Muster nutzt `{lernapp}` statt `{paket}`: Diese Eigenschaft setzt nur `quellen/lernapp.html`, so passt die Ansicht nur zu Dingen der Lern-App.

## Veröffentlichung
Das Repository ist öffentlich. Die App läuft über GitHub Pages direkt aus den Dateien auf `main` („Deploy from a branch“, Ordner `/ (root)`): https://holgerbuick.github.io/baukasten/
Es gibt keinen Bauschritt, und so soll es bleiben: nur relative Adressen, weil die App im Unterordner `/baukasten/` liegt; `.nojekyll` sorgt dafür, dass alle Dateien unverändert ausgeliefert werden.
Jeder Push auf `main` ist damit nach ein bis zwei Minuten live.

## Suche nach Inhalten (30.12.2026)
Anleitung und offene Liste in `DATEN.md`, Messung mit `tests/luecken.py`. Gefüllt: Bilder zur Geschichte, zu Feldzügen und Krankheiten , Biochemie, Muskeln und Nerven (die übrigen Medizin-Bücher folgen mit `buecher/suche_bilder.py`), 23 Ereignisse aus Südamerika, Südostasien, Mittelasien und Nahost, acht Körpermodelle in Cube Swap.

Offen: In Cube Swap schlagen vier Prüfungen in `tools/test_view.js` fehl (zweimal antippen, Tipp markiert kein Teil, Zurücksetzen, Schnittmodus mittig), auch ohne die neuen Modelle. Noch nicht untersucht.
