// Hilfe für Datenquellen, deren Inhalt in den Speicher passt: aus Listen werden die Dienste des Vertrags.
import { modul } from './vertrag.js';
import { falte, formen } from './namen.js';

export class Vorrat {
  #such = new Map(); #formen = null; dinge = new Map(); kinder = new Map(); kanten = new Map();
  leere() { for (const m of [this.#such, this.dinge, this.kinder, this.kanten]) m.clear(); this.#formen = null; }
  fuege({ dinge = [], verbindungen = [] }) {
    this.#formen = null;
    for (const d of dinge) { this.dinge.set(d.id, d); if (d.teilVon) this.#haenge(this.kinder, d.teilVon, d); }
    for (const v of verbindungen) { this.#haenge(this.kanten, v.von, v); if (v.nach !== v.von) this.#haenge(this.kanten, v.nach, v); }
  }
  #haenge(m, k, x) { m.has(k) ? m.get(k).push(x) : m.set(k, [x]); }
  #wort(d) { let s = this.#such.get(d); if (s == null) this.#such.set(d, s = falte([d.name, ...d.auch ?? []].join(' '))); return s; }
  /** Namensform → Kennungen */
  #verzeichnis() {
    if (!this.#formen) { this.#formen = new Map(); for (const d of this.dinge.values()) for (const f of new Set([d.name, ...d.auch ?? []].flatMap(formen))) this.#haenge(this.#formen, f, d.id); }
    return this.#formen;
  }
  gib(d) { return { ...d, teile:this.kinder.get(d.id)?.length ?? 0 }; }
  /** `vor(ids)` darf fehlende Pakete nachladen */
  dienste(vor = async () => {}) {
    return {
      ding: async ({ ids }) => { await vor(ids); return { dinge:ids.map(i => this.dinge.get(i)).filter(Boolean).map(d => this.gib(d)) }; },
      teile: async ({ ids, ab = 0, anzahl = 200 }) => {
        await vor(ids); const l = ids.flatMap(i => this.kinder.get(i) ?? []);
        return { gesamt:l.length, dinge:l.slice(ab, ab + anzahl).map(d => this.gib(d)) };
      },
      verbindungen: async ({ ids }) => { await vor(ids); return { verbindungen:[...new Set(ids.flatMap(i => this.kanten.get(i) ?? []))] }; },
      namen: async () => { await vor(); return { namen:[...this.dinge.values()].map(d => [d.id, d.name, ...d.auch ?? []]) }; },
      benannt: async ({ formen }) => { await vor(); const v = this.#verzeichnis(); return { treffer:formen.filter(f => v.has(f)).map(f => [f, v.get(f)]) }; },
      suche: async ({ text, anzahl = 20 }) => {
        await vor(); const w = falte(text).split(/\s+/).filter(Boolean); if (!w.length) return { dinge:[] };
        const punkte = d => { const n = falte(d.name); return n === falte(text) ? 0 : n.startsWith(w[0]) ? 1 : 2; };
        return { dinge:[...this.dinge.values()].filter(d => { const s = this.#wort(d); return w.every(x => s.includes(x)); })
          .sort((a, b) => punkte(a) - punkte(b) || a.name.length - b.name.length).slice(0, anzahl).map(d => this.gib(d)) };
      },
    };
  }
}

/** Eine Quelle allein geöffnet zeigt ihren Inhalt in der Hülle, nur mit sich selbst. */
export async function quelle(karte, dienste) {
  let l;
  try { l = await modul(karte, dienste); } catch (f) { document.body.textContent = f.message; throw f; }
  if (!l) location.replace(new URL('index.html?module=' + encodeURIComponent(location.href.split('#')[0]) + location.hash, import.meta.url));
  return l;
}

/** Adresse aus den Einstellungen (von der Hülle aus gesehen) oder aus der eigenen Adresse (nur eigene Dateien). */
export function adresseVon(l, feld) {
  const e = l.umgebung.einstellungen?.[feld]; if (e) return new URL(e, l.umgebung.basis);
  const p = new URLSearchParams(location.search).get(feld); if (!p) return null;
  const u = new URL(p, location.href);
  if (u.origin !== location.origin) throw Error('Nur eigene Dateien');
  return u;
}
export async function liesJson(u) {
  const r = await fetch(u); if (!r.ok) throw Error('Datei nicht erreichbar (' + r.status + ')');
  try { return await r.json(); } catch { throw Error('Die Datei ist kein gültiges JSON'); }
}
/** Inhalt im Format des Vertrags: mitgegeben (`inhalt`) oder unter einer Adresse (`datei`). */
export async function inhaltVon(l) {
  const d = l.umgebung.einstellungen?.inhalt ?? await liesJson(adresseVon(l, 'datei') ?? (() => { throw Error('Keine Datei angegeben'); })());
  if (!Array.isArray(d?.dinge ?? d?.verbindungen)) throw Error('In der Datei fehlen „dinge“');
  const dinge = (d.dinge ?? []).filter(x => typeof x?.id === 'string' && x.id.includes('/')), verbindungen = (d.verbindungen ?? []).filter(v => v?.von && v?.nach);
  if (d.dinge?.length && !dinge.length) throw Error('Kein Ding in der Datei hat eine Kennung wie „paket/name“');
  // Ohne Angabe ergeben sich die Pakete aus den Kennungen
  const pakete = d.pakete ?? [...Map.groupBy(dinge, x => x.id.split('/')[0])].map(([id, l]) => ({ id, name:d.name ?? id, wurzel:(l.find(x => !x.teilVon) ?? l[0]).id }));
  return { ...d, pakete, dinge, verbindungen };
}
