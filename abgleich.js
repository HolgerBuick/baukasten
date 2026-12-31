// Eigenes mit dem verbinden, was schon da ist. Namen in allen Sprachen helfen beim Finden, der Mensch bestätigt, gemerkt werden Kennungen.
// Kennt kein Fachgebiet: Jeder Baustein bringt seine Namen selbst mit (`namen`, `benannt`, im Katalog `namen` für weitere Namen).
import { h } from './ansicht.js';
import { formen, istKuerzel } from './namen.js';
const HOECHSTENS = 8, STUECK = 200;

/** Merkt sich, was dasselbe ist: ja {eigenes: anderes}, nein {eigenes: [abgelehnte]}. Gilt in allen Apps. */
export class Abgleich extends EventTarget {
  offen = []; #lauf = 0; #weitere = new Map();
  /** istEigen(modul): sein Inhalt wird abgeglichen. bringtMit(): Adressen der Dateien mit weiteren Namen {id: [namen]} */
  constructor({ huelle, merke, istEigen, bringtMit }) {
    super(); Object.assign(this, { huelle, merke, istEigen, bringtMit }); this.stand = { ja:{}, nein:{}, ...merke.lies('gleich') };
    huelle.eigene = ids => { const da = new Set(ids); return Object.entries(this.stand.ja).filter(([a, b]) => da.has(a) || da.has(b)).map(([von, nach]) => ({ id:`gleich:${von}`, von, nach, art:'gleich', name:'dasselbe wie' })); };
  }
  /** Von einem anderen Gerät oder Fenster kam Neues (stand.js): neu lesen, sonst schriebe das Nächste den alten Stand zurück */
  liesNeu() { this.stand = { ja:{}, nein:{}, ...this.merke.lies('gleich') }; this.dispatchEvent(new CustomEvent('offen', { detail:{ entschieden:true } })); }
  verbunden = id => !!this.huelle.quelleVon(this.stand.ja[id]);
  /** Sucht neu, sobald sich etwas geändert hat. Der jüngste Lauf gewinnt. */
  async suche() {
    const lauf = ++this.#lauf, alle = await this.finde(false); if (lauf !== this.#lauf) return;
    const vorher = JSON.stringify(this.offen); this.offen = alle; if (JSON.stringify(alle) !== vorher) this.dispatchEvent(new Event('offen'));
  }
  async #extra() {   // Form → Kennungen aus den mitgebrachten Namenslisten
    const v = new Map();
    for (const a of this.bringtMit()) {
      if (!this.#weitere.has(a)) this.#weitere.set(a, fetch(a).then(r => r.json()).catch(() => { this.#weitere.delete(a); return {}; }));
      for (const [id, namen] of Object.entries(await this.#weitere.get(a))) if (this.huelle.quelleVon(id)) for (const f of new Set(namen.flatMap(formen))) v.set(f, [...v.get(f) ?? [], id]);
    }
    return v;
  }
  /** Was von Eigenem schon woanders vorkommt. auch: dazu, was schon entschieden ist. nur: nur dieses Modul */
  async finde(auch, nur) {
    const { huelle, stand } = this, eigen = huelle.module.filter(m => m.kannst('namen') && this.istEigen(m) && (!nur || m === nur)), ziele = huelle.module.filter(m => m.kannst('benannt') && !this.istEigen(m));
    if (!eigen.length || !ziele.length) return [];
    const zeilen = (await Promise.all(eigen.map(m => huelle.namen(m).catch(() => [])))).flat().filter(([id]) => auch || !stand.ja[id]); if (!zeilen.length) return [];
    const [treffer, extra] = await Promise.all([huelle.benannt([...new Set(zeilen.flatMap(([, ...n]) => n.flatMap(formen)))], ziele), this.#extra()]);
    const gefunden = zeilen.map(([id, ...namen]) => {
      const k = new Map();   // Kennung → {selbst: der Hauptname passt, sicher: nicht nur ein Kürzel, wieOft: wie viele Namen passen}
      namen.forEach((n, i) => { for (const f of formen(n)) for (const z of new Set([...treffer.get(f) ?? [], ...extra.get(f) ?? []])) { const e = k.get(z) ?? { selbst:false, sicher:false, wieOft:new Set() }; e.selbst ||= !i; e.sicher ||= !istKuerzel(n); e.wieOft.add(f); k.set(z, e); } });
      if (stand.ja[id]) { const e = k.get(stand.ja[id]) ?? { selbst:true, wieOft:new Set() }; k.set(stand.ja[id], { ...e, sicher:true }); }   // was verbunden ist, steht immer dabei, auch wenn die Namen nicht passen
      return { id, name:namen[0], k };
    }).filter(x => x.k.size);
    const ids = [...new Set(gefunden.flatMap(x => [...x.k.keys()]))], dinge = await this.#dinge(ids), zeigen = await huelle.gezeigt([...dinge.values()]);
    const ober = await this.#dinge([...new Set([...dinge.values()].map(d => d.teilVon).filter(Boolean))]), paket = new Map(huelle.pakete().map(p => [p.id, p.name]));
    return gefunden.map(({ id, name, k }) => {
      const l = [...k].filter(([z]) => dinge.has(z)).map(([z, e]) => { const d = dinge.get(z), alle = new Set([d.name, ...d.auch].flatMap(formen)); return { id:z, name:d.name, auch:d.auch[0], ober:ober.get(d.teilVon)?.name, wo:paket.get(z.split('/')[0]), alle, zeigt:zeigen.get(z).map(m => m.name),
        sicher:e.sicher, rang:(e.sicher ? 0 : 100) - 4 * e.wieOft.size - 2 * e.selbst - formen(d.name).some(f => e.wieOft.has(f)) }; })
        .sort((a, b) => a.rang - b.rang || b.zeigt.length - a.zeigt.length);
      // Dasselbe Ding steht oft in mehreren Paketen: Einmal genügt, und zwar da, wo es am meisten zu sehen gibt
      const gleich = (a, b) => a.id.split('/')[1] === b.id.split('/')[1] || a.name === b.name && [...a.alle].filter(f => b.alle.has(f)).length > 1, wahl = [];
      for (const z of l) { const i = wahl.findIndex(w => gleich(w, z)); if (i < 0) wahl.push(z); else if (wahl[i].id !== stand.ja[id] && (z.id === stand.ja[id] || z.zeigt.length > wahl[i].zeigt.length)) wahl[i] = { ...z, rang:wahl[i].rang, sicher:wahl[i].sicher }; }
      const kandidaten = [...wahl].sort((a, b) => (b.id === stand.ja[id]) - (a.id === stand.ja[id])).slice(0, HOECHSTENS), [a, b] = kandidaten, nein = stand.nein[id] ?? [];
      return { id, name, kandidaten:kandidaten.map(({ alle, rang, ...z }) => z), jetzt:stand.ja[id] ?? null, neu:kandidaten.some(z => !nein.includes(z.id)), abgelehnt:nein.length > 0,
        vorschlag:a?.sicher && !(b?.rang === a.rang) ? a.id : null };
    }).filter(x => x.kandidaten.length && (auch || x.neu)).sort((a, b) => !!a.vorschlag - !!b.vorschlag);
  }
  async #dinge(ids) { const aus = new Map(); for (let i = 0; i < ids.length; i += STUECK) for (const d of await this.huelle.dinge(ids.slice(i, i + STUECK))) aus.set(d.id, d); return aus; }
  /** antworten: [[eintrag, kennung oder null]] */
  entscheide(antworten) {
    for (const [x, ziel] of antworten) { if (ziel) { this.stand.ja[x.id] = ziel; delete this.stand.nein[x.id]; } else { delete this.stand.ja[x.id]; this.stand.nein[x.id] = x.kandidaten.map(z => z.id); } }
    return this.#fertig(antworten.map(([x]) => x.id));
  }
  /** Von Hand: diese beiden sind dasselbe, ob die Namen passen oder nicht */
  verbinde(id, ziel) { this.stand.ja[id] = ziel; delete this.stand.nein[id]; return this.#fertig([id]); }
  loese(id) { const ziel = this.stand.ja[id]; delete this.stand.ja[id]; this.stand.nein[id] = [...new Set([...this.stand.nein[id] ?? [], ziel])]; return this.#fertig([id]); }
  #fertig(ids) { this.offen = this.offen.filter(x => !ids.includes(x.id)); const gemerkt = this.merke.schreib('gleich', this.stand); this.dispatchEvent(new CustomEvent('offen', { detail:{ entschieden:true } })); return gemerkt; }
}

/** Der Dialog dazu: Klares ist schon angehakt, bei Mehrdeutigem wählt man, und nichts gilt ohne Bestätigung. */
export function abgleichFenster(dialog, { abgleich, sag, zu }) {
  const satz = z => [z.auch && z.auch !== z.name && z.auch, z.ober && z.ober !== z.name ? `gehört zu ${z.ober}` : z.wo].filter(Boolean).join(' · ');
  const zeigt = z => z.zeigt.length ? h('small.zeigt', null, 'zu sehen in ' + [...new Set(z.zeigt)].join(', ')) : null;
  function frage(x, i, wahl) {
    const start = x.jetzt ?? (x.abgelehnt ? null : x.vorschlag); wahl.set(x, start);
    if (x.kandidaten.length === 1) { const z = x.kandidaten[0];
      return h('label.vergleich', null, h('input', { type:'checkbox', checked:start === z.id, onchange:e => { wahl.set(x, e.target.checked ? z.id : null); zaehle(); } }), h('span', null, h('b', null, x.name), h('span', null, ` ist dasselbe wie „${z.name}“`), h('small', null, satz(z)), zeigt(z))); }
    return h('fieldset.vergleich', null, h('legend', null, h('b', null, x.name), ' ist dasselbe wie:'), [...x.kandidaten, null].map(z => h('label', null, h('input', { type:'radio', name:'paar' + i, checked:start === (z?.id ?? null), onchange:() => { wahl.set(x, z?.id ?? null); zaehle(); } }), h('span', null, z ? `„${z.name}“` : 'nichts davon', z && h('small', null, satz(z)), z && zeigt(z)))));
  }
  let zaehle = () => {};
  function male(liste) {
    const wahl = new Map(), felder = liste.map((x, i) => frage(x, i, wahl)), knopf = h('button.knopf.haupt');
    zaehle = () => { const n = [...wahl.values()].filter(Boolean).length; knopf.textContent = n ? `${n} verbinden` : 'Nichts verbinden'; }; zaehle();
    knopf.onclick = () => { dialog.close(); const n = [...wahl.values()].filter(Boolean).length; sag(!abgleich.entscheide([...wahl]) ? 'Das ließ sich nicht merken' : n ? 'Verbunden' : 'Gemerkt: nichts verbunden'); };
    dialog.replaceChildren(h('div.kopf', null, h('h2', null, 'Ist das dasselbe?'), h('button.rund.hb-zu', { onclick:() => dialog.close(), ariaLabel:'Schließen' }, zu())),
      ...liste.length ? [h('p.unter', null, 'Diese Einträge von dir gibt es anscheinend schon. Verbunden zeigen beide dasselbe Bild.'), h('div.vergleiche', null, felder), h('div.abschluss', null, knopf)] : [h('p.unter', null, 'Hier passt gerade nichts zusammen. Deine Einträge bleiben, wie sie sind.')]);
  }
  /** Ohne modul: nur, was noch offen ist (nur: nur dieser Eintrag). Mit modul: alles, auch schon Entschiedenes. */
  return async ({ modul, nur } = {}) => {
    if (modul) dialog.replaceChildren(h('p.unter', null, 'Suche …')); else male(abgleich.offen.filter(x => !nur || x.id === nur));
    if (!dialog.open) dialog.showModal(); dialog.scrollTop = 0; if (modul) male(await abgleich.finde(true, modul));
  };
}
