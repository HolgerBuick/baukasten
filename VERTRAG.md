# Der Vertrag zwischen Konsole und Apps (Version 1)

## Die Konsole und ihre Apps
Verbindlich für jede App, die es gibt, und jede, die dazukommt (Holger, 31.12.2026).

1. **Jede App läuft allein.** Sie hat ihre eigene Adresse und ist dort ohne die Oberfläche der Konsole ganz zu benutzen. Keine App spricht mit einer anderen oder setzt sie voraus (Ausnahme nur, was der Katalog unter `voraus` nennt: Lernen braucht die Bibliothek, beide sind ein Programm). Das hält die Teile einzeln austauschbar.
2. **Zu Hause ist jede App in der Konsole.** Dort wird sie in Zukunft vor allem benutzt. Entworfen, gebaut und geprüft wird deshalb zuerst für die Konsole: halber Bildschirm am Handy, neben anderen Apps, mit derselben Sache. Allein muss dasselbe genauso gehen.
3. **Fertig ist eine App oder eine neue Funktion erst, wenn sie in der Konsole läuft:** Sie steht in `katalog.json`, meldet sich an (unten), folgt dem Angetippten und meldet es, antwortet der gemeinsamen Suche, verdoppelt nichts, was die Konsole schon zeigt (Name, Suchfeld, Konsolen-Knopf), und ist klein im halben Fenster gut zu bedienen.
4. **Was alle angeht, macht die Konsole, nicht die App:** Abgleich über Geräte, hell und dunkel, Menü ⋯, Suche, Zurück-Taste, das Zusammenstellen mehrerer Apps. Dafür gibt es die gemeinsamen Dateien und diesen Vertrag; keine App baut davon etwas Eigenes.
5. **Allein bietet die App den Weg hinein:** den Konsolen-Knopf oben rechts.

Die technische Adresse bleibt `…/baukasten/` (so hieß die Konsole zuerst); auch gespeicherte Schlüssel und Dateinamen tragen den alten Namen weiter. So bleiben installierte Apps, Links und Stände gültig. Sichtbar heißt sie überall „Console“ (in dieser Beschreibung weiter Konsole). `tests/bezuege.py` prüft, was sich daran prüfen lässt.

## Die Nachrichten
Alle Module sprechen nur mit der Hülle, nie miteinander. Nachrichten nach JSON-RPC 2.0 über `postMessage`;
Fragen (mit `id`) und Meldungen (ohne `id`) gehen in beide Richtungen. Unbekannte Meldungen werden überlesen,
unbekannte Fragen mit Fehler -32601 beantwortet.

## Anmelden
Das Modul fragt `hallo` mit `{vertrag, name, kann, pakete, aktionen, merkmale, quelle}`; die Antwort ist die Umgebung
`{vertrag, sprache, dunkel, basis, einstellungen}`. `kann` ergibt sich aus den angebotenen Diensten.
`einstellungen` sind frei je Modul (z. B. `datei`, `ort`, `muster`); Adressen darin gelten ab `basis`.
Wer sich zu spät meldet, wird trotzdem noch aufgenommen.
Anmelden kommt **vor** dem Laden großer Daten, sonst gilt das Modul als stumm.

## Was die Hülle ein Modul fragt
| Frage | Eingabe | Antwort |
|---|---|---|
| `ding` | `{ids}` | `{dinge}` |
| `teile` | `{ids, ab, anzahl}` | `{dinge, gesamt}`, in Seiten, weil Quellen unendlich sein dürfen |
| `verbindungen` | `{ids}` | `{verbindungen}` |
| `suche` | `{text, anzahl}` | `{dinge}` |
| `beobachte` | `{ids, an}` | laufende Werte an oder aus, kommen als Meldung `wert` |
| `kennt` | `{dinge}` | `{ids}`: was die Ansicht davon zeigen kann |
| `zeige` | `{ids, wahl, stand}` | zeigt `ids` und hebt hervor; `wahl` ist das angetippte Ding. Gleicher `stand` wie beim letzten Mal: nur eine Wiederholung, weil nebenbei ein Baustein dazukam. Was in der Ansicht seitdem angetippt wurde, bleibt dann stehen. Löst nie `gewaehlt` aus. Ein Fehler mit Text erscheint in der Hülle |
| `namen` | – | `{namen:[[kennung, name, weiterer Name, …]]}`: alles, was es hat, mit allen Namen in allen Sprachen. Nur von Inhalten, die abgeglichen werden |
| `benannt` | `{formen}` | `{treffer:[[form, [kennungen]], …]}`: welche seiner Dinge so heißen. Eine Form ist ein geglätteter Name (`formen` in `namen.js`) |
| `mitnehmen` | – | `{adressen, seiten}`: was für den Betrieb ohne Netz zu holen ist. Dateien legt die App ab, `seiten` speichern sich selbst (unten). Im Katalog steht dazu `offline` (Größe in MB); `netz:true` heißt, der Baustein braucht immer Internet. Inhalte (Bücher) mit `offline` holt die installierte App von selbst, die Apps nur über „Für unterwegs laden“ |
| `aktion` | `{id, wert, ding}` | führt eine angebotene Aktion aus |
| `stoebere` | `{text, anzahl}` | `{treffer:[{nr, name, text, id, guete, auch}], laedt, alles}`: was eine Ansicht zu einem Suchwort hat, das Beste zuerst, auch ohne Kennung. `guete` von 0 (genau) aufwärts nach `hbGuete` in `menue.js`, `auch` der andere Name, der gepasst hat. `laedt`: gleich noch einmal fragen, es kommt mehr. `alles`: mehr kann die App nicht zeigen, niemand muss ihr aushelfen |
| `oeffne` | `{nr}` | öffnet einen dieser Treffer |

Ein Modul bietet nur an, was es kann. `ding`, `teile`, `verbindungen`, `suche`, `beobachte` darf es auch die Hülle fragen;
sie leitet an die richtige Quelle weiter. Dazu `pakete` → `{pakete:[{id, name, wurzel, merkmale, quelle, modul}]}`.

## Meldungen
- vom Modul: `gewaehlt {id | name}`, `wert {werte:[{id, eigenschaften}]}`, `geaendert {paket}`,
  `karte {name, pakete, merkmale, aktionen, quelle, stoerung}` (nur, was sich an der Anmeldung ändert; `stoerung:null` hebt sie auf)
- `voraus {id?}` von einer Ansicht: Die App, die sie voraussetzt, soll nach vorn und dieses Ding zeigen
- `platz {ganz}` von einer Ansicht: Sie braucht gerade den ganzen Bildschirm (`true`) oder nicht mehr (`false`)
- `gewaehlt` nur mit `name` startet eine Suche in der Hülle
- von der Hülle: `umgebung`, `wert` (nur an sichtbare Ansichten), `geaendert`

## Formen
- **Ding** `{id:"paket/id", name, text, teilVon, eigenschaften, teile, auch}` (`teile` = Anzahl, `auch` = weitere Namen)
- **Verbindung** `{id, von, nach, name, art, text, form, staerke, gerichtet}`; `form:"stab"` zeichnet im Raum einen Stab; `art:"gleich"` heißt: dasselbe Ding in einem anderen Paket; `art:"betrifft"` heißt: `von` hat vielleicht kein eigenes Bild, zeigt sich aber an `nach` (Krankheit → Organ)
- **Aktion** `{id, name, art:"knopf"|"wahl"|"regler"|"schalter", werte | von, bis, wert, einheit, fuer:[ids]}`; ohne `fuer` gilt sie immer
- **Paket** `{id, name, wurzel}`

„Teil von“ steht nur in `teilVon`, nie als Verbindung.

## Eigenschaften
Frei je Quelle. Sie dienen dazu, dass eine App ihr Ding findet: Im Adressmuster steht `{jahr}`, `{globus}` oder `{lernapp}`, und die Quelle setzt diese Eigenschaft (unten, „Fremde Seiten“).

## Inhalt als Datei
JSON mit `dinge` und `verbindungen`, dazu nach Wunsch `pakete`, `merkmale`, `quelle`. Fehlen die Pakete,
entstehen sie aus den Kennungen; Wurzel ist das erste Ding ohne `teilVon`.

## Gleiches erkennen
Verbunden wird immer über Kennungen (`paket/kennung`), nie über Namen. Sprachen sind nur Namensschilder: `name` ist der Hauptname, `auch` trägt alle weiteren (Englisch, Latein, gebräuchliche).
Für Eigenes (Katalog: `abgleichen`, dazu jede Datei von Hand) sucht `abgleich.js` über alle Namen, was es schon gibt, und fragt nach. Nichts gilt ohne Bestätigung.
Gemerkt wird das Paar aus zwei Kennungen; daraus wird eine Verbindung mit `art:'gleich'`. Neuer Text oder eine andere Sprache ändern daran nichts. Zeigt eine Ansicht ein Ding nicht, zeigt sie das gleiche.
Von Hand geht es über die Zeile über der Bühne („Verbinden“: suchen oder antippen). Lösen und ändern: „Meine Apps“, „Eigenes vergleichen“.
Klar ist ein Treffer nur, wenn er allein vorn liegt und nicht bloß auf einem Kürzel wie „SMA“ beruht; sonst wählt der Mensch.
Ein Baustein, dessen Dinge noch andere Namen haben (HumanMed: Latein), bringt im Katalog unter `namen` eine Datei mit: `{"paket/kennung":["Name", …]}`.

## Fremde Seiten
`ansichten/fremd.html` zeigt jede Seite über ein Adressmuster. Kennt die Seite die Konsole, darf sie ihrem Rahmen (`parent.postMessage`) sagen:
- `{jsonrpc:'2.0', method:'bereit'}`: Sie folgt einem neuen `#…` selbst, der Rahmen lädt sie dann nicht neu.
- `{jsonrpc:'2.0', method:'gewaehlt', params:{id}}`: Das wurde bei ihr angetippt, `id` ist `paket/kennung`. Die anderen offenen Apps folgen.
  Ihr eigenes `#…` setzt die Seite dabei selbst mit `history.replaceState`, sonst wirkt der nächste Sprung zurück nicht.
  Das gilt in jeder Betriebsart der Seite (bei Cube Swap auch im Schnittmodus): Wo man etwas mit Namen antippen kann, wird es gemeldet.
- `{jsonrpc:'2.0', method:'gewaehlt', params:{wert}}`: für Seiten, die keine Kennungen kennen. `wert` steht für das, was im Muster in der Klammer steht (beim Radio Jahr oder Anlass).
  Der Rahmen sucht das erste Ding dazu, und zwar unter dem Ding aus der Einstellung `unter`. Passt keins genau, gilt das erste, bei dem die Eigenschaft aus der Einstellung `auch` diesen Wert hat (beim Radio das Jahr). Gibt es auch das nicht, bleibt die andere Ansicht stehen.
- `{jsonrpc:'2.0', method:'voraus', params:{id}}`: Sie braucht die App, die sie voraussetzt (Katalog, `voraus`): „Text dazu“ in „Lernen“. Die Hülle holt diese App nach vorn, neben die fragende, wenn Platz ist, und zeigt dort `id`, auch wenn sie da schon einmal war. Ohne `id` kommt sie nur nach vorn.
- `{jsonrpc:'2.0', method:'platz', params:{ganz:true}}`: Bei ihr ist ein Fenster aufgegangen, für das die Höhe nicht reicht. Auf dem Handy bekommt sie allen Platz, bis sie `{ganz:false}` meldet. Was der Mensch selbst groß gestellt hat, bleibt groß.
  Wird sie bei wenig Höhe enger, darf sie das Feld, in dem gerade getippt wird, nicht ausblenden: Sonst geht am Handy die Tastatur sofort wieder zu.
- `{jsonrpc:'2.0', method:'bereit', params:{koerper:true}}`: Sie dreht einen Körper. Steht sie zweimal nebeneinander, markieren beide gemeinsam („Dieselbe App zweimal“). Gedreht wird jede App nur für sich.
- `{jsonrpc:'2.0', method:'offline', params:{fertig, gesamt}}`: So viel hat sie schon für den Betrieb ohne Netz gespeichert; `{fehler:true}`, wenn es nicht klappt. Soll die Seite das erst auf Wunsch tun (Cube Swap, 75 MB), steht in den Einstellungen unter `mitnehmen` die Adresse, mit der sie dafür verdeckt geöffnet wird.

Soll die Seite nur zu bestimmten Dingen passen, nimmt das Muster eine Eigenschaft, die nur deren Quelle setzt (so macht es die Lern-App mit `{lernapp}`).

Mit `ohne` in den Einstellungen hat die Seite auch ohne passendes Ding etwas zu zeigen (HumanMed: den ganzen Körper). Der Rahmen meldet dann
`karte {ganz:true}`; die Hülle bietet die Ansicht damit auch an, wenn nichts gewählt ist.

## Ein Design
Alle Apps und die Konsole sehen aus wie ein Programm, nicht wie viele. Das ist Vertrag, `tests/bezuege.py` prüft die ersten beiden Punkte.
- **Keine Emojis in der Oberfläche.** Zeichen sind Linienzeichen aus `menue.js`: `<hb-z n="suchen"></hb-z>` im Text, `hbZ('suchen')` als SVG, `hbZeige(element, 'suchen', 'Wort')` setzt Zeichen und Wort. Fehlt eines, kommt es in `menue.js` dazu (24er-Raster, nur Linien). Reine Textfelder (Meldungen, `title`, `aria-label`, `<option>`) bekommen nur das Wort. Erlaubt sind Satzzeichen wie ✕ ✓ ✗ ‹ ›.
- **Ecken:** Knöpfe und Felder 8 px (`var(--hb-ecke)`), Tafeln und Fenster 12 px (`var(--hb-tafel)`), keine Pillen. Rund nur Knöpfe, die allein ein Zeichen zeigen.
- **Schrift:** die des Geräts (`system-ui`). Ruhige Farben, eine Akzentfarbe je App.
- **Ausnahme:** nachgebaute Geräte (Radiogehäuse, Fernseher) behalten ihr Aussehen. Ihre Bedienung außen herum folgt den Regeln.
- Eigene Inhalte der Nutzer (eingelesene Dateien) bleiben, wie sie sind.

## Gemeinsame Bedienung
Jede App auf der Startseite ist auch allein gleich zu bedienen, wenn es um die Konsole geht:
- **Wie teure Kaufsoftware** (Holger, 30.12.2026) sehen alle Apps und die Konsole aus und lassen sich so bedienen. Fertig ist etwas erst, wenn es diesem Maß auf Bildschirmfotos am Rechner und am Handy standhält:
  - Der breite Bildschirm wird genutzt: keine schmale Spalte neben leerer Fläche.
  - Alles Antippbare antwortet unter der Maus und beim Drücken; Bewegungen sind kurz und weich.
  - Beim Antippen am Handy blitzt nie ein Rechteck auf (Holger, 31.12.2026): Die Markierung von Android ist in `menue.js` für alle abgeschaltet, gedrückt wird der Knopf selbst heller und etwas kleiner. Keine App schaltet sie wieder ein.
  - Zoomen mit dem Mausrad geht zügig: eine Raste ändert Abstand oder Höhe um rund ein Viertel.
  - Linien und Zeichen auf Karten: gedeckte Farben, dunkle Fassung, weiche Kurven, klare Richtung. Keine grellen oder gestrichelten Laufband-Linien.
- **Eine Werkzeugleiste** (Holger, 30.12.2026): Knöpfe, die zusammengehören (unten am Bild, an der Seite, unter einem Gerät, Reiter), stehen in einer schwebenden Tafel mit der Klasse `hb-werk` (`hb-senk`: untereinander), ohne eigene Ränder; Gewähltes oder Offenes ist in der Farbe der App getönt. Aussehen und Verhalten stehen in `menue.js`, die App sagt nur, wo die Leiste liegt. Keine App baut sich eigene Knopfreihen. Radio und ChronoGlobe behalten ihre Geräte- und Kartenbedienung.
- **Angetipptes bleibt, wo es ist**, in jeder App (Körper, Molekül, Weltkugel; Holger, 30.12.2026): Wo angetippt wird, wird nicht neu zentriert, gedreht oder gezoomt. In die Mitte rückt Gewähltes nur, wo es von außen kommt: in den anderen Apps, die davon mitgehen, und nach Suche, Liste oder Link. Auch ein aufgehendes oder zugehendes Fenster verschiebt nichts, selbst wenn es die angetippte Stelle verdeckt (Holger, 01.01.2027: Das Nachrutschen irritiert mehr, als es nützt). Nur was von außen kommt, rückt in den freien Platz über dem Fenster und bleibt beim Schließen dort. Das Radio dreht zum angetippten Ort, weil erst dort seine Skala entsteht.
- **Drehen in 3D** (Holger, 02.01.2027), in jeder App gleich (HumanMed, Cube Swap, Chemistry 3D, Observatory, Chrono-Globe, Radio). Gebaut ist es einmal, in `drehen.js` (`hbDrehen`); die App lädt es nach `menue.js` und baut kein eigenes Drehen:
  - Ein Finger (linke Maustaste) dreht frei, auf und ab wie seitwärts **ohne Anschlag**. Das Ding darf dabei auf dem Kopf stehen.
  - Zwei Finger zoomen und **kippen** (verdrehen) zugleich; wo es etwas zu verschieben gibt, schieben sie auch. Gekippt wird erst, wenn die Finger deutlich gedreht werden, damit bloßes Zoomen nicht wackelt.
  - Wer mit Schwung loslässt, dessen Bild läuft kurz nach.
  - Körper: je Bildpunkt 0,008 im Bogenmaß. Weltkugeln folgen dem Finger. Strg (⌘) + Ziehen dreht immer, wie in Google Maps, auch wo Ziehen sonst etwas anderes tut. Pfeiltasten drehen.
  - Eine neue Ansicht steht wieder aufrecht (Norden oben): nach Suche, Liste, Link und „Ganze Erde“ oder „Zurück zum Anfang“. Angetipptes bleibt, wie es ist.
  - Der Himmel im Observatory ist kein Ding, das man dreht: Man steht darin und sieht sich um, der Horizont bleibt unten.
- **Körper in 3D** (HumanMed, Cube Swap beim Ansehen), in jeder App gleich:
  - Gewähltes ist türkis (`vec3(.1, .85, 1)`), alles andere wird durchsichtig. So scheint es auch durch, und auf der Oberfläche fällt es sofort auf. HumanMed zeigt den Rest als Glas, halb durchsichtig mit deutlichen Rändern: gut erkennbar (Holger, 02.01.2027: vorher zu dunkel), und das Gewählte scheint durch.
  - **Die Markierung bleibt** in der Konsole, bis etwas anderes gewählt oder ausdrücklich aufgehoben wird („Schließen“, „Unselect“). Ein Tipp daneben oder ein geöffnetes Fenster nimmt sie nicht weg: Das Gewählte gilt für alle Apps.
  - **Jede App dreht sich nur für sich** (Holger, 02.01.2027: „Gemeinsam drehen“ machte zu viele Probleme und ist entfernt; nicht wieder einbauen, ohne dass Holger es will).
- **Namen und Symbole** (Holger, 31.12.2026, englisch): Console, Human Anatomy, Chrono-Globe, Observatory, Library, Flashcards, Radio, Television, Chemistry 3D, Cube Swap, Pathways. Sichtbar überall genau so; der Name steht in `katalog.json`, und das Manifest jeder App trägt denselben. Alle Symbole entstehen aus einer Datei, `bilder/symbole.mjs`; `node bilder/symbole.mjs` schreibt sie in alle Ordner daneben (auch tsoo.de) und merkt sich ihre Fingerabdrücke. Keine App ändert ihr Symbol selbst. `tests/bezuege.py` prüft Namen und Symbole. Eine neue App bekommt dort Zeichnung und Namen.
- **Ein Zeichen** für die Konsole: das Zeichen aus ihrem App-Symbol, drei Steckplätze mit leuchtender Verbindung (kein Emoji), auch auf tsoo.de.
- **Ein Knopf** mit diesem Zeichen, oben rechts beim Menü, rund, 44 px, Klasse `bk-knopf`, beschriftet „In der Console öffnen“ (für Vorlesen und als Tipp). Farben von der App, Form überall gleich. Kein zweiter Knopf an anderer Stelle.
- **Immer sichtbar**, auch ohne Auswahl. In der Konsole selbst (`parent !== window`) ist er weg; das macht `aussehen.js` vor dem ersten Bild, keine App eigens.
- **Ein Menüblock für alle:** `menue.js` (`<hb-menue name="…">`) zeigt in dieser Reihenfolge „Als App installieren“, „Als Datei herunterladen“ (wo es die App als eine Datei gibt), „App teilen“, „Auf allen Geräten“, „Hell oder dunkel“, „Impressum · Datenschutz“. Er steht im Menü ⋯ nach dem, was nur diese App hat; nur „Als App installieren“ setzt er selbst ganz nach oben (unten). Keine App baut eines davon selbst. Kann sie mehr (QR-Code, Anleitung), fängt sie `hb-teilen` ab. Teilt sie etwas Bestimmtes (Video, Rätsel, Ereignis), heißt der Knopf anders als „App teilen“.
- **Was alle brauchen, liegt nur in der Konsole** und wird von dort geladen: `aussehen.js`, `stand.js`, `menue.js` als `<script src="/baukasten/…">`, in dieser Reihenfolge, vor allem anderen; Apps mit 3D danach noch `drehen.js`. Keine App hat eine Kopie, eine Änderung gilt sofort überall. `sw.js` der App hält die drei ohne Netz bereit; die Tests bedienen `/baukasten/` aus dem Ordner daneben (`BAUKASTEN=…`). Ausnahmen, wo die Seite als eine Datei laufen muss: Die Lern-App hat alle drei eingesetzt (nach einer Änderung dort `python3 einsetzen.py`), HumanMed setzt sie beim Bauen ein, und „Als Datei herunterladen“ packt sie beim Herunterladen hinein. `tests/bezuege.py` prüft es.
- **Installieren:** Jede App hat im Menü ⋯ an erster Stelle „Als App installieren“, und dieser Platz bleibt nie leer: In der Konsole steht dort „Allein öffnen und installieren“ (öffnet die App in einem eigenen Fenster), ist sie installiert, steht dort „Ist als App installiert“. Bietet der Browser nichts an, sagt der Knopf, wie es geht. Den Platz wählt nicht die App: `menue.js` setzt den Knopf unter die Kopfzeile des Fensters (die Zeile mit `hb-zu`); ist das Menü eine Seite, trägt sie `hb-menuseite` und darin steht an der Stelle `hb-erster`. Keine App zeigt einen eigenen Hinweis, ein eigenes Anleitungsfenster oder fängt das Installieren ab (31.12.2026, Holger: in jeder App gleich).
- **Menü ⋯** ganz rechts oben, auch in Apps mit Leiste unten. Dahinter steht, was nicht zum Lernen gehört (App laden, Teilen, Sprache, Rechtliches). Kein anderes Zeichen dafür (kein ☰, „i“ oder „⚙“).
- **⋯ bleibt in der Konsole.** Eingebettet verschwinden nur Name, Suchfeld und Konsolen-Knopf der App; Herunterladen und App teilen blendet `menue.js` selbst aus, aus Installieren wird „Allein öffnen und installieren“. Sonst wären dort Impressum, Quellenangaben und Einstellungen der App nicht erreichbar. Ist für die ganze Leiste kein Platz (Fernseher), rückt ⋯ in eine Knopfreihe der App. Was filtert, was gezeigt wird (etwa „YouTube zeigen“), steht sichtbar beim Gefilterten, nicht im ⋯.
- **Eine Leiste oben:** links der Name der App, dann was nur diese App braucht (Suche, Auswahl, eigene Knöpfe), rechts Konsolen-Knopf und ⋯. Name mit Klasse `hb-name`, die Knöpfe `hb-rund`, ⋯ zusätzlich `hb-mehr`; 44 px, oben 8 px (plus Rand des Geräts), seitlich 10 px, Abstand 8 px. Schrift und Maße stehen in `menue.js`, Lage und Farben bei der App. In der Konsole sind Name und Suchfeld der App weg (beides steht schon darüber). Zur Startseite der Konsole geht es über die Zurück-Taste und unten in „Meine Apps“, ein Haus gibt es nicht. Die Startseite der Konsole hat dieselbe Leiste ohne Konsolen-Knopf.
- **Ein Suchfeld für alles:** In der Konsole ist nur das oben zu sehen (am Handy hinter der Lupe, wenn dort die Bilder der Apps stehen); es findet alles aus allen offenen Apps. Gefunden wird genau, was die offenen Apps zeigen können: Eine App findet allein dasselbe wie in der Konsole, mehrere ergeben eine Liste, in der jede Sache einmal steht, mit den Bildern der Apps, die sie zeigen. Antippen bewegt genau diese Apps. Die Konsole sucht nicht selbst, sie mischt nur (`suche.js`). Das Feld einer App trägt die Klasse `hb-suche` (ist dann in der Konsole weg), und die App antwortet mit `window.hbSuche = text => [{name, text, id, tu, guete, auch}]` (auch als Promise; `id` wie bei `gewaehlt`, `tu` öffnet den Fund, `laedt` an der Liste heißt: es kommt noch mehr). Was ein guter Treffer ist, sagt für alle `hbBester` in `menue.js`. Ist die Suche der App vollständig, setzt sie `hbSuche.alles = true` und im Katalog steht `sucht: true`: Dann wird sie auch verdeckt geladen und gefragt. Bis dahin hilft die Konsole ihr mit den Büchern aus. `sucht: false` heißt: keine eigenen Funde (Lernen, das übernimmt die Bibliothek). Andere Namen („Mauerfall“) stehen nur in den Büchern des Regals; eine App, die Einträge daraus einbaut, nimmt sie beim Bauen mit, und `tests/bezuege.py` meldet, wenn sie veralten. Felder, die nur in einem geöffneten Fenster eine Liste kürzen, dürfen bleiben.
  Allein geöffnet steht die Suche in jeder App oben, links neben dem Konsolen-Knopf. Jede App nimmt dafür die gemeinsame Lupe `<hb-suche platz="Was suchen?">` aus `menue.js` (mit `breit` als langes Feld); sie fragt dieselbe `window.hbSuche` und ist in der Konsole von selbst weg. `aehnlich` an der Liste heißt: Genau das gibt es nicht, aber Ähnliches. `hbSuche.mehr = (text, zu) => Element` hängt etwas unter die Funde (Chemie: im Internet suchen). `hbRegister(dinge, namen)` sucht in einer Liste nach den gemeinsamen Regeln. Andere Namen stehen nur in den Büchern; die App nimmt sie beim Bauen mit, und `tests/bezuege.py` prüft ihren Stand.
- **Breiter Bildschirm:** Eine App ordnet ihre Teile nicht anders an, nur weil Platz da ist, wenn dadurch Zusammengehöriges auseinanderrutscht (Radio: Gerät, Sender und Jahr stehen immer untereinander).
- **Mehrere Bilder zu einem Ding:** Dann zeigt die App das beste sofort und bietet alle oben in einer Reihe zum Antippen an, das gezeigte hervorgehoben. Reihenfolge: zuerst Bilder, in denen man Einzelnes antippen kann, dann die übrigen. Cube Swap stellt in der Konsole echte Aufnahmen (CT, MRT, Schnittbilder) davor. Bei nur einem Bild gibt es keine Reihe. Die Auswahl gehört in die App, nicht in die Hülle: Nur sie kennt ihre Bilder.
- **Library in der Konsole:** Wo man ist, sagt der Pfad der Konsole. Die Library zeigt darüber keinen zweiten und keinen Kasten für neue Datensätze; beides liegt in ihrem ⋯ („Nachschlagen“ führt zum Inhaltsverzeichnis).
- **Fenster:** Am Handy kommt jedes von unten (jeder modale `<dialog>`, andere mit Klasse `hb-blatt`), in ganzer Breite. Zu geht es mit einem runden ✕ oben rechts (`hb-zu`), nie mit einem Wort „Schließen“, und durch Antippen daneben (außer es gibt darin ein Textfeld zum Schreiben). Das gilt auch für Tafeln, die neben dem Bild offen bleiben (HumanMed: Körperteile, Ebenen, Bewegen, Angetipptes, Puzzle): oben eine Zeile mit Namen links und ✕ rechts (Holger, 01.01.2027). Das Menü ⋯ hat oben den Namen der App (`hb-kopf`, `hb-titel`). Eine Rückfrage („Wirklich löschen?“) hat stattdessen ihre zwei Antworten. Alles dafür steht in `menue.js`.
- **Aufklapp-Listen** (`<select>`): in jeder App dieselbe, immer am Knopf (Holger, 02.01.2027): nach unten, wenn er oben sitzt, sonst nach oben, mit Haken am Gewählten. Aussehen und Verhalten stehen in `menue.js`; die App sagt nur, wo der Knopf liegt und welche Farben er hat (`--akzent` tönt das Gewählte). Keine App baut eigene Listen zum Aufklappen.
- **Keine seitwärts scrollenden Knopfreihen** (Holger, 02.01.2027). Mehreres gleichzeitig ein- und ausschalten geht immer über ein Fenster „Ebenen“ oder „Filter“.
- **Lange Auswahllisten** (Holger, 02.01.2027): ein einziges Menü mit Ordnern und Unterordnern, nie zwei Listen nebeneinander. Es geht dort auf, wo man tippt: von einem Knopf oben nach unten.
- **Zurück-Taste:** Sie schließt zuerst das zuletzt Geöffnete, geht dann durch die angesehenen Ansichten rückwärts und verlässt die installierte App erst beim zweiten Mal („Noch einmal zurück, um die App zu verlassen“). Fenster (`<dialog>`, `hb-blatt`) gehen von selbst zu; alles andere, was man zumachen kann (Infokarte, Liste, Bereich), bekommt `data-hb-zurueck="Wähler seines Schließknopfs"`. Ein Wechsel der Ansicht, den man zurückgehen will, ist ein `history.pushState` (in der Konsole führt die die Schritte, eine eingebettete App nicht). Das Übrige macht `menue.js`; die Lern-App führt ihren Verlauf selbst (`hbZurueckSelbst`).
- **Hell oder dunkel: eine Wahl für alle.** Anfang ist dunkel (dunkelblauer Grund), dazu „Hell“ und „Wie Handy“. Gemerkt unter `hb:aussehen` (`dunkel`, `hell`, `auto`) im Speicher der gemeinsamen Adresse; wer sie irgendwo ändert, ändert sie überall, offene Fenster sofort.
  Jede App nimmt dieselbe `aussehen.js` aus der Konsole, macht ihre hellen Farben unter `html[data-theme=light]` und bietet den Schalter im Menü ⋯ (in der Konsole auch in „Meine Apps“). Geräte, die ein Bild sind (Radio, Fernsehgehäuse, Kino), behalten ihr Aussehen; hell wird alles drumherum.
- **Gruppen:** Was zusammen geöffnet wird (Startseite oder „Meine Apps“, ab zwei Apps), merkt sich die Konsole als Gruppe, die neueste oben, jede Auswahl nur einmal. Den Namen bildet sie selbst („Geschichte mit Radio und Bibliothek“); ändern lässt er sich immer, ein leeres Feld holt den selbst gebildeten zurück. Links aus anderen Apps machen keine Gruppe. Vorgegeben sind zwei (`gruppen.json`), sie verhalten sich wie alle anderen.
- **Umbenennen und Löschen:** überall Stift und Papierkorb (`ZEICHEN` in `ansicht.js`), 44 px, mit Beschriftung zum Vorlesen. Was sich zurückholen lässt, wird ohne Rückfrage gelöscht und bietet unten „Rückgängig“ an.
- **Er öffnet diese App allein** (`?apps=kennung`, Kennung aus `katalog.json`) und nimmt mit, was gerade gewählt ist (`#paket/ding`, beim Radio `von` und `wert`). Weitere Apps kommen über „Meine Apps“ dazu.

Eine neue App bekommt ihn auch; `tests/bezuege.py` prüft es.

### Der Start

Es gibt genau zwei Arten anzufangen: **weitermachen, wo man war, oder frei**. Nichts wird ungefragt geladen oder wiederhergestellt; Auskünfte kommen erst, wenn man arbeitet.

- **Jede App allein** zeigt zuerst dasselbe Startbild (`menue.js`, `window.hbStart`): Bild, Name, ein Satz, „Weitermachen“ (nur wenn es etwas gibt), „Neu anfangen“ bzw. „Los geht’s“, „So funktioniert es“.
- Es kommt nicht, wenn die Adresse ein Ziel nennt (Link, Suche, Geteiltes), beim Neuladen, und in der Konsole.
- „Weitermachen“ führt von selbst zur zuletzt gewählten Stelle in der Adresse (`hb:zuletzt:<app>`, nur dieses Gerät; gemerkt erst, wenn man selbst etwas getan hat). Steht der Stand nicht in der Adresse (ein laufendes Spiel), sagt die App es mit `hbStart.mehr({ weiter, neu })`.
- Eine App stellt darum beim Öffnen ohne Ziel nichts selbst wieder her.
- **Die Konsole** selbst beginnt auf der Startseite; „Weitermachen“ steht dort als Kachel. Eine Gruppe öffnet leer: Kein Inhalt bringt eine Vorauswahl mit.
- Die **Anleitung** ist ein Buch im Regal (`console-guide`, Inhalt „Anleitung“): je App ein Eintrag mit ihrer Kennung. Eine neue App braucht ihren Satz in `menue.js` und ihren Eintrag dort (`tests/bezuege.py` prüft beides).
- Ferngesteuerte Browser (Prüfungen) sehen das Startbild nur mit `localStorage['hb:start'] = 'an'`.

## Speichern und Abgleichen
Eine Ordnung für alle Apps, in `stand.js`:

1. **Immer zuerst auf dem Gerät.** Eine App speichert in `localStorage` und geht ohne Netz und ohne Code voll. Schlüssel beginnen mit dem Namen der App (`rtm-`, `fernseher:`), was alle Apps teilen mit `hb:`.
2. **Ein Verzeichnis** (`APPS` in `stand.js`) sagt je App, was auf alle Geräte mitgeht (`mit`) und was zum Gerät gehört (`geraet`). Mit geht, was man sich erarbeitet oder gesammelt hat (Fortschritt, Spielstände, Listen, eigene Einträge); am Gerät bleibt, wie man gerade schaut (Lautstärke, Sprache, Fenster, zuletzt Gesehenes). Jeder neue Schlüssel wird eingetragen, `tests/bezuege.py` meldet fehlende.
3. **Ein Code für alle Apps** (16 Zeichen, ohne Konto), unter `hb:code`; `''` heißt abgemeldet. Bedient wird er überall gleich: Menü ⋯, „Auf allen Geräten“ (Code, QR-Code, Link, Abmelden). Zum Server gehen nur verschlüsselte Daten, eine Datei je App und eine für Gemeinsames.
4. **Live.** Jede Änderung geht nach wenigen Sekunden hoch, und eine offene App wartet beim Server auf Änderungen der anderen Geräte (kein Neuladen).
5. **Nichts geht verloren.** Jeder Eintrag hat seine Uhrzeit, das Neuere gilt je Eintrag, Gelöschtes bleibt gelöscht. Verbindet man ein Gerät zum ersten Mal, gilt bei Gleichem der Stand des Codes, und was es nur auf dem Gerät gibt, kommt dazu.
6. **Die App liest neu.** Kommt etwas von außen, meldet das Fenster `hb-stand` (`{keys}`). Wer davon etwas im Arbeitsspeicher hält, liest es dann neu, sonst schreibt er den alten Stand zurück.

Eine neue App: `<script src="/baukasten/stand.js" data-app="kennung">` und eine Zeile im Verzeichnis, mehr nicht.

Keine App hat eine Sonderrolle: Code, Server, Verschlüsselung, Live-Abgleich und Fenster gibt es nur in `stand.js`. Eine App, deren Daten nicht in `localStorage` passen (die Lern-App: Lernstände je Karte, eigene Themen) oder anders zusammenkommen als nach dem Verzeichnis (Quran: Zähler werden addiert, Gelesenes Vers für Vers vereint), meldet sich im Verzeichnis mit `eigen` und gibt mit `hbStand.quelle(name, {fassung, mische, gesperrt, faellig})` nur an, wie ihre Daten gemischt werden. „Online-Kopie löschen“ im Fenster gilt für alle Apps.

Zwischen Lernen und HumanMed, ebenfalls im gemeinsamen Speicher (beide müssen nicht zugleich offen sein):
- `hb:kartensets` `[{id, name, ids:["buch/kennung"]}]`: die Lernlisten, die die Lern-App anbietet.
- `hb:lernliste` `["buch/kennung"]`: was eine andere App zum Lernen vormerkt. Die Lern-App nimmt es in ihre Lernliste und leert den Eintrag.

## Der Katalog
`katalog.json` nennt alle Apps (Ansichten) und alle Inhalte. Die Hülle rechnet daraus nur (`platten.js`): welche Apps zusammenpassen und welche Inhalte sie im Hintergrund brauchen. Inhalte sieht man nie selbst, nur die gewählten Apps.

| Feld | Bei | Bedeutung |
|---|---|---|
| `braucht` | Ansicht | Eigenschaften, die ein Inhalt alle bringen muss, damit die Ansicht passt. Jede App braucht eine |
| `mit` | Ansicht | Inhalte, die beim Einstecken von selbst mitkommen |
| `app`, `bild` | Ansicht | eine eigene App: steht mit Bild auf der Startseite. Zwei Apps passen zusammen, wenn sie über die Inhalte aus `mit` ein gemeinsames Thema haben |
| `voraus` | Ansicht | Apps, ohne die sie nicht geht. Sie kommen beim Wählen immer mit (auch über einen Link oder eine alte Gruppe), und wird eine davon abgewählt, geht auch diese App. Bei zwei Ansichten tritt die vorausgesetzte zurück, wenn auch ein Bild da ist |
| `unten` | Ansicht | steht bei zwei Ansichten unten (Text unter dem Bild) und im Namen einer Gruppe hinten |
| `selbst` | Ansicht | eine App mit eigenem Programm: allein öffnet sie ohne die Frage nach dem Thema |
| `bringt` | Inhalt | was er mitbringt: die Eigenschaften, nach denen eine App mit `braucht` fragt |
| `pakete` | Inhalt | die Pakete, die er bringt. Nur nötig, wenn Querverweise in sie führen oder aus ihnen heraus |
| `platte` | Inhalt | Kennung in `platten.json`. Mehrere Inhalte dürfen auf einer Platte liegen |
| `ersatz` | Inhalt | springt nur ein, solange kein anderer Inhalt der Platte dasselbe bringt |
| `eigenes` | Ansicht | `{name, adresse, inhalt}`: `inhalt` ist der Baustein, der dieses Eigene auch den anderen Ansichten gibt. Unter `adresse` gibt man in der App selbst eigene Inhalte ein; steht auf der Startseite, wenn sie allein gewählt ist. Ist die App offen, läuft `inhalt` still mit, damit die anderen auch Eigenem folgen; verglichen wird nur, wenn „Eigene Inhalte“ gewählt ist |
| `abgleichen` | Inhalt | Eigenes: wird mit dem verglichen, was schon da ist, und kommt nur auf Wunsch dazu |
| `namen` | beide | Datei mit weiteren Namen, siehe „Gleiches erkennen“ |
| `kurz` | beide | die kleine Zeile auf der Kachel |

`platten.json` gibt den Themen (`platte`) Namen und Farbe.

## Querverweise
`inhalte/querverweise.json` verbindet Dinge aus verschiedenen Themen: `[{von, nach, name, art}]`, Verbindungen wie alle anderen, nur mit Kennungen, ohne Ansicht oder App.
**Kein Wissen in der Konsole** (Holger, 28.12.2026): Er merkt sich nur, was zusammengehört, damit die Apps einander folgen können. `name` ist ein kurzes Schild, keine Erklärung, ein `text` steht hier nie. Erklärungen gehören in die Wissensbibliotheken, jede aus ihrer Sicht (Eisen in der Medizin anders als in der Chemie). Was innerhalb einer Bibliothek oder zwischen Bibliotheken an Wissen verbunden ist, regeln diese selbst; die Konsole baut darauf nicht auf und pflegt es nicht.
Sie gelten in beide Richtungen. Die Hülle holt den Inhalt am anderen Ende erst, wenn man bei so einem Ding ist; welcher Inhalt das Paket bringt, sagt `pakete` im Katalog.
Ein so geholter Inhalt ist leise: Verbindungen und Ansichten finden ihn, die Übersicht bleibt beim Thema der App. In der Suche steht er hinter dem eigenen Thema.
Eine Zeile „Mehr dazu“ über der Bühne gibt es nicht mehr (Holger, 31.12.2026): Sie brachte wenig und nahm Platz.

## Zwei Ansichten zugleich
Die Bühne hat zwei Plätze, anfangs mit den ersten beiden Apps des Katalogs (die mit `unten` unten); danach gilt, was von Hand gewählt wurde. Das macht allein die Hülle, für jedes Paar gleich; kein Modul baut so etwas selbst.

**Die Bilder der Apps sind die Bedienung** (Holger, 30.12.2026). Jedes Fenster hat seine eigene Reihe mit allen offenen Apps; Antippen holt die App in genau dieses Fenster, mit einem Tipp. Jede Reihe steht direkt über ihrem Fenster, am Handy wie am Rechner, beide gleich aufgebaut (Holger, 1.1.2027). Am Handy steht dafür der Pfad in der Kopfzeile, gesucht wird über die Lupe, ✕ schließt das Feld. Hat eine nicht sichtbare App zum Angetippten etwas, glüht ihr Bild.
- **Teilen** (Zeichen mit zwei Fenstern, beim Fenster: in seiner Reihe, bei einer App ohne Reihe neben dem Pfad): Ist klar, was man vermutlich will, geht es gleich im zweiten Fenster auf; ändern kann man es in dessen Reihe. Sonst geht das Fenster leer auf und fragt selbst „Was soll hierhin?“, auch mit der App, die schon zu sehen ist („noch einmal“); ✕ oder die Zurück-Taste lassen es bei einem. Entschieden wird in `vorschlag.js`: Gewohnheit (was man sonst neben diese App stellt), zuletzt Weggeklapptes, wer zum Angetippten etwas hat, wie die Gruppe beginnt und was einander voraussetzt. Gleich geöffnet wird nur bei klarem Vorsprung. Ist nur eine App in der Konsole, steht sie gleich zweimal da.
- **„–“** klappt ein Fenster weg, nie ✕: Die App bleibt in der Konsole. Am Handy klappt auch der Balken, bis an den Rand gezogen, das Fenster weg.
- Der Balken dazwischen teilt den Platz (die Teilung gilt für alle Apps).
Meldet eine Ansicht `gewaehlt`, folgt nur die andere; die meldende bleibt, wie sie ist.
**Dieselbe App zweimal** (etwa zwei Modelle nebeneinander): beim Teilen dieselbe App wählen, oder in einem Fenster das Bild der App antippen, die im anderen steht. Die zweite Ausgabe heißt wie die App mit „2“. Drehen sie einen Körper (`koerper`), verhalten sie sich wie zwei verschiedene Apps: Was in einer angetippt wird, markiert auch die andere, und eine Wahl von außen gilt für beide. Sonst sind sie unabhängig: Wer in einer tippt, bewegt die andere nicht; eine Wahl von außen (Suche, Pfad) geht in die zuletzt benutzte. Höchstens eine zweite Ausgabe; sie zeigt nur (`zeige`, `kennt`), Daten und Suche kommen von der ersten. „–“ hebt es wieder auf.
Getauscht wird mit dem Knopf mit den zwei Pfeilen am Balken. Das Ding steht in den Reihen nicht noch einmal, sein Platz ist der Pfad ganz oben.
**Der Pfad** beginnt mit dem Thema des Dings, das gerade zu sehen ist, nie mit dem Thema, mit dem geöffnet wurde, und nie mit dem Namen einer App. Nur ohne Ding steht dort die App oder Gruppe. Eine bloße Aufzählung der offenen Apps steht nie da, das sagen ihre Bilder; ohne vergebenen Namen bleibt die Stelle leer. Über der Bühne gibt es keine Vorschläge zum Ausprobieren, die Zeile dort ist nur für Hinweise zum Eigenen.
`?apps=a,b` öffnet beliebige Apps zusammen; ihre Inhalte kommen über `mit` von selbst. Dieselbe Auswahl hat immer dieselbe Adresse, in der Reihenfolge des Katalogs; schreibt ein Link sie anders, ordnet die Hülle sie. Adressen von früher (`?app=medizin`) stehen in `gruppen.json`, `frueher`.
`&mit=inhalt` nimmt nur diesen Inhalt: `?apps=fernseher,bibliothek&mit=geschichte`. Die Startseite fragt danach, wenn das Thema sonst offen wäre.
`#paket/ding` zeigt gleich dieses Ding. Kennt eine App nur ihren eigenen Wert (Jahr, Moment), nimmt sie `?apps=kennung&von=ansicht&wert=…`; mehrere `wert` heißen: der liebste zuerst.
Die Hülle fragt dann die Ansicht `von` mit dem Dienst `finde {werte}` und bekommt `{id}` des passenden Dings zurück. `ansichten/fremd.html` kann das für jede fremde Seite mit Vorsatz.
Für die Module ändert sich dadurch nichts: `zeige` kommt wie bisher, nur eben an zwei von ihnen.

## Regeln
- Ein Paket gehört dem Modul, das es zuerst bringt. Eine Quelle spricht nur über ihre eigenen Pakete. Wird der Besitzer entfernt, rückt das nächste Modul nach.
- **Es ist nur zu sehen, was gewählt wurde** (Holger, 29.12.2026). Die Hülle zeigt selbst keinen Inhalt und keinen Text zu einem Ding. Wer lesen will, nimmt die Bibliothek dazu; sie kommt nur mit, wo eine App sie voraussetzt.
- **Jede Sache hat genau einen Platz** (Holger, 29.12.2026). Bücher wählen, suchen, lesen und eigene anlegen: Bibliothek. Üben und prüfen: Lernen. Zeigt eine App etwas, das schon eine andere zeigt, ist die Aufteilung falsch; sie ruft dann die andere (`voraus`), statt es selbst noch einmal zu zeigen.
- **Informationen stehen in der Library** (Holger, 1.1.2027). Was es über eine Sache zu erzählen, zu erklären oder an Zahlen nachzulesen gibt, steht als Buch im Regal unter derselben Kennung, nicht als eigener Text in einer App. Gibt es noch kein Buch dazu, wird eines angelegt (oder ein Kapitel ergänzt). Eine App behält nur, was man zum Bedienen braucht: Namen, kurze Unterschriften, live gerechnete Werte. Sie braucht dafür auch keinen eigenen Knopf zur Library: Die leuchtet von selbst, wenn es etwas zu lesen gibt.
- **Wissen ins Regal, Können in die App** (31.12.2026). Was etwas ist (Name, Merkmale, wozu es gehört, Herkunft), steht einmal im gemeinsamen Regal; eine App bringt nur mit, was sie allein kann, etwa einen Körper in 3D bewegen. Soll mehr als eine App es zeigen, legt die App, die es kann, eine Fassung ins Regal, die jede zeigen kann (Bild, Ton, kurzer Film). So lässt sich alles lernen und nachschlagen, ohne dass eine App eine andere kennt. Prüfen: `tests/bezuege.py`.
- **Eine Frage verrät sich nicht:** Lernen meldet ein Ding erst nach der Antwort; dann zeigen es auch die Apps daneben.
- Die Hülle öffnet nur Bausteine aus dem Katalog, nichts aus einem Link oder einer Datei.
- Ansicht finden, der Reihe nach: das Ding selbst, was „gleich“ ist, was es „betrifft“, (höchstens drei Schritte, etwa Ereignis → Krankheit → Organ), seine Teile (höchstens etwa 600), sein Oberbegriff (das ganze Fachgebiet nur, wenn das Ding unmittelbar darunter liegt: Ein Zellteilchen lädt nicht den ganzen Kreislauf), der Oberbegriff des Betroffenen, zuletzt andersherum das, was dieses Ding betrifft.
- Ein kaputtes oder stummes Modul darf die anderen nicht stören.
- Fremder Text wird nie als HTML eingesetzt.
