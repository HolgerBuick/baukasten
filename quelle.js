// Hilfe für Datenquellen, deren Inhalt in den Speicher passt: aus Listen werden die Dienste des Vertrags.
import { modul } from './vertrag.js';
const falte = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export class Vorrat {
  dinge = new Map(); kinder = new Map(); kanten = new Map();
  fuege({ dinge = [], verbindungen = [] }) {
    for (const d of dinge) { this.dinge.set(d.id, d); if (d.teilVon) this.#haenge(this.kinder, d.teilVon, d); }
    for (const v of verbindungen) { this.#haenge(this.kanten, v.von, v); if (v.nach !== v.von) this.#haenge(this.kanten, v.nach, v); }
  }
  #haenge(m, k, x) { m.has(k) ? m.get(k).push(x) : m.set(k, [x]); }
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
      suche: async ({ text, anzahl = 20 }) => {
        await vor(); const w = falte(text).split(/\s+/).filter(Boolean); if (!w.length) return { dinge:[] };
        const punkte = d => { const n = falte(d.name); return n === falte(text) ? 0 : n.startsWith(w[0]) ? 1 : 2; };
        return { dinge:[...this.dinge.values()].filter(d => { d.such ??= falte([d.name, ...d.auch ?? []].join(' ')); return w.every(x => d.such.includes(x)); })
          .sort((a, b) => punkte(a) - punkte(b) || a.name.length - b.name.length).slice(0, anzahl).map(({ such, ...d }) => this.gib(d)) };
      },
    };
  }
}

/** Eine Quelle allein geöffnet zeigt ihren Inhalt in der Hülle, nur mit sich selbst. */
export async function quelle(karte, dienste) {
  const l = await modul(karte, dienste);
  if (!l) location.replace(new URL('index.html?module=' + encodeURIComponent(location.href), import.meta.url));
  return l;
}
