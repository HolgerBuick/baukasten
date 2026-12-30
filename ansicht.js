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

/** Ein Zeichen als Bild, gezeichnet mit einem Pfad in 24 × 24 */
export const bildchen = d => s('svg', { viewBox:'0 0 24 24', 'aria-hidden':'true' }, s('path', { d }));
export const ZEICHEN = {
  zu:'m6 4.6 6 6 6-6L19.4 6l-6 6 6 6-1.4 1.4-6-6-6 6L4.6 18l6-6-6-6z',
  stift:'M3 17.2V21h3.8L17.9 9.9l-3.8-3.8zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8L19 8.9z',
  weg:'M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zM8 9h8v10H8zm7.5-5-1-1h-5l-1 1H5v2h14V4z',
  tausch:'M7 4 3 8l4 4V9h9V7H7zM17 12v3H8v2h9v3l4-4z',
  zwei:'M3 4h18v16H3zM5 6v5h14V6zM5 13v5h14v-5z',
  minus:'M5 11h14v2H5z',
  kette:'M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12zM8 13h8v-2H8zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10z' };

/** Ein Wert, wie man ihn liest. Gibt null zurück, wenn er nicht zum Lesen gedacht ist. */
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
