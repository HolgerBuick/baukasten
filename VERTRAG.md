# Der Vertrag zwischen Hülle und Modulen (Version 1)

Alle Module sprechen nur mit der Hülle, nie miteinander. Nachrichten nach JSON-RPC 2.0 über `postMessage`;
Fragen (mit `id`) und Meldungen (ohne `id`) gehen in beide Richtungen. Unbekannte Meldungen werden überlesen,
unbekannte Fragen mit Fehler -32601 beantwortet.

## Anmelden
Das Modul fragt `hallo` mit `{vertrag, name, kann, pakete, aktionen, merkmale, quelle}`; die Antwort ist die Umgebung
`{vertrag, sprache, dunkel}`. `kann` ergibt sich aus den angebotenen Diensten.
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
| `zeige` | `{ids}` | zeigt und hebt hervor |
| `aktion` | `{id, wert, ding}` | führt eine angebotene Aktion aus |

Ein Modul bietet nur an, was es kann. `ding`, `teile`, `verbindungen`, `suche`, `beobachte` darf es auch die Hülle fragen;
sie leitet an die richtige Quelle weiter.

## Meldungen
- vom Modul: `gewaehlt {id | name}`, `wert {werte:[{id, eigenschaften}]}`, `aktionen {aktionen}`, `geaendert {paket}`
- von der Hülle: `umgebung`, `wert`, `geaendert`

## Formen
- **Ding** `{id:"paket/id", name, text, teilVon, eigenschaften, teile}` (`teile` = Anzahl)
- **Verbindung** `{id, von, nach, name, art, text}`; `art:"gleich"` heißt: dasselbe Ding in einem anderen Paket
- **Aktion** `{id, name, art:"knopf"|"wahl"|"regler"|"schalter", werte | von, bis, wert, einheit}`
- **Paket** `{id, name, wurzel}`

„Teil von“ steht nur in `teilVon`, nie als Verbindung.

## Regeln
- Ein Paket gehört dem Modul, das es zuerst bringt. Eine Quelle spricht nur über ihre eigenen Pakete.
- Ansicht finden, der Reihe nach: das Ding selbst, was „gleich“ ist, seine Teile (höchstens etwa 600), sein Oberbegriff.
- Ein kaputtes oder stummes Modul darf die anderen nicht stören.
- Fremder Text wird nie als HTML eingesetzt.
