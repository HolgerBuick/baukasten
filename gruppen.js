// Gruppen: Apps, die jemand zusammen geöffnet hat, dazu die zwei vorgegebenen (gruppen.json). Ohne Oberfläche und ohne Fachwissen.
// Eine Gruppe ist nur ihre Adresse (`?apps=a,b&mit=c`, siehe platten.js). Gemerkt wird auf dem Gerät unter `gruppen`:
// {eigene:[adresse, …] die neueste zuerst, weg:[adresse, …] gelöschte vorgegebene, namen:{adresse:name} was selbst benannt wurde}
export class Gruppen {
  #P; #vor; #frueher; #merke;
  /** merke: {lies(schluessel), schreib(schluessel, wert)} */
  constructor({ P, vorgegeben, frueher = {}, merke }) {
    this.#P = P; this.#frueher = frueher; this.#merke = merke;
    this.#vor = new Map(vorgegeben.map(g => [P.zusammen(g.apps, g.mit)?.adresse, g.name]));
  }
  #lies() {
    const d = this.#merke.lies('gruppen') ?? {}, texte = l => Array.isArray(l) ? l.filter(x => typeof x === 'string') : [];
    // Was eine Auswahl umfasst, kann sich im Katalog ändern (`voraus`). Gemerktes von früher gilt dann unter der Adresse von heute.
    const heute = a => this.#rechne(a)?.adresse, um = l => [...new Set(texte(l).map(heute).filter(Boolean))], namen = d.namen && typeof d.namen === 'object' ? Object.entries(d.namen) : [];
    return { eigene:um(d.eigene), weg:um(d.weg), namen:Object.fromEntries(namen.map(([a, n]) => [heute(a), n]).filter(([a, n]) => a && typeof n === 'string')) };
  }
  #schreib(d) { return this.#merke.schreib('gruppen', d); }

  /** Was eine Adresse öffnet, auch eine von früher (`?app=…`). undefined: nichts, was es noch gibt */
  vonAdresse(text) { const g = this.#rechne(text); return g && this.von(g.apps, g.mit); }
  #rechne(text) {
    let u = new URLSearchParams(String(text ?? '').replace(/^[^?]*\??/, '').split('#')[0]);
    if (!u.has('apps')) { const alt = this.#frueher[u.get('app')]; if (!alt) return undefined; u = new URLSearchParams(alt.slice(1)); }
    return this.#P.zusammen(u.get('apps').split(','), u.get('mit')?.split(','));
  }
  /** Diese Apps zusammen, mit dem Namen, den sie hier tragen. `vonSelbst` ist der Name, den der Baukasten vorgibt. */
  von(apps, mit) {
    const g = this.#P.zusammen(apps, mit); if (!g) return undefined;
    const vonSelbst = this.#vor.get(g.adresse) ?? g.name; return { ...g, vonSelbst, name:this.#lies().namen[g.adresse] ?? vonSelbst };
  }
  /** Alle Gruppen: eigene zuerst, die neueste oben. Was es nicht mehr gibt, fällt weg. */
  liste() {
    const { eigene, weg } = this.#lies();
    return [...new Set([...eigene, ...[...this.#vor.keys()].filter(a => !weg.includes(a))])].map(a => this.vonAdresse(a)).filter((g, i, l) => g?.apps.length > 1 && l.findIndex(x => x?.adresse === g.adresse) === i);
  }
  /** Zusammen geöffnet: Daraus wird eine Gruppe, eine schon bekannte rückt nach oben. Eine App allein ist keine Gruppe. */
  merke(g) {
    if (!(g?.apps.length > 1)) return; const d = this.#lies();
    this.#schreib({ ...d, eigene:[g.adresse, ...d.eigene.filter(a => a !== g.adresse)], weg:d.weg.filter(a => a !== g.adresse) });
  }
  /** Ein leerer Name stellt den zurück, den der Baukasten vorgibt. Gibt den Namen, der jetzt gilt. */
  nenne(adresse, name) {
    const d = this.#lies(); name = name.trim().replace(/\s+/g, ' ').slice(0, 80); delete d.namen[adresse];
    if (name && name !== this.vonAdresse(adresse)?.vonSelbst) d.namen[adresse] = name;
    this.#schreib(d); return this.vonAdresse(adresse)?.name;
  }
  /** Löscht eine Gruppe und gibt den Weg zurück: eine Funktion, die sie wiederherstellt. */
  loesche(adresse) {
    const d = this.#lies(), { [adresse]:_, ...namen } = d.namen;
    this.#schreib({ eigene:d.eigene.filter(a => a !== adresse), weg:this.#vor.has(adresse) ? [...new Set([...d.weg, adresse])] : d.weg, namen });
    return () => this.#schreib(d);
  }
}
