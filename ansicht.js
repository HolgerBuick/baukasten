// Hilfe für Ansichten: anmelden, hell und dunkel, Bausteine der Seite. Fremder Text wird nur als Text eingesetzt.
import { modul } from './vertrag.js';

/** Baut ein Element: h('div.klasse', { onclick, title … }, kinder …) */
export function h(art, werte, ...kinder) {
  const [name, ...klassen] = art.split('.'), e = document.createElement(name || 'div');
  if (klassen.length) e.className = klassen.join(' ');
  for (const [k, w] of Object.entries(werte ?? {})) if (w != null && w !== false) k === 'style' ? e.style.cssText = w : k in e ? e[k] = w : e.setAttribute(k, w);
  e.append(...kinder.flat().filter(k => k != null && k !== false)); return e;
}
export const NS = 'http://www.w3.org/2000/svg';
export function s(name, werte, ...kinder) { const e = document.createElementNS(NS, name); for (const [k, w] of Object.entries(werte ?? {})) e.setAttribute(k, w); e.append(...kinder); return e; }

/** Ein Wert, wie er auf der Karte steht. Gibt null zurück, wenn er nicht zum Lesen gedacht ist. */
export function zeig(w, merkmal) {
  const t = typeof w === 'number' ? w.toLocaleString('de-DE', { maximumFractionDigits:4 }) : typeof w === 'boolean' ? (w ? 'ja' : 'nein')
    : typeof w === 'string' ? w : Array.isArray(w) && w.every(x => typeof x !== 'object') ? w.join(', ') : null;
  return t && merkmal?.einheit ? `${t} ${merkmal.einheit}` : t || null;
}

/** Nur die letzte Anfrage zählt: Ältere, die noch rechnen, sollen nichts mehr zeichnen. */
export function letzte() { let n = 0; return () => { const m = ++n; return () => m === n; }; }

/** Eine Ansicht anmelden. Allein geöffnet läuft sie mit `allein` ({module, start, einstellungen}). */
export async function ansicht(karte, dienste, allein) {
  const zeige = dienste.zeige;
  const l = await modul(karte, { ...dienste,
    umgebung:u => { document.documentElement.dataset.theme = u.dunkel ? 'dark' : 'light'; dienste.umgebung?.(u); } , zeige }, { allein });
  if (!l) document.body.append(h('p.leer', null, 'Diese Ansicht braucht den Baukasten.'));
  return l;
}

/** Die Knöpfe „Dunkel · Hell · Wie Handy“; das Umschalten macht aussehen.js. */
export const aussehenWahl = () => globalThis.Aussehen && h('div.aussehen', { role:'group', ariaLabel:'Hell oder dunkel' }, [['dunkel', 'Dunkel'], ['hell', 'Hell'], ['auto', 'Wie Handy']].map(([w, name]) => h('button', { type:'button', 'data-aussehen':w, ariaPressed:String(globalThis.Aussehen.wahl() === w) }, name)));
