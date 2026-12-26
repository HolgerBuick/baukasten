// Namen vergleichen, über alle Sprachen hinweg gleich. Verbunden wird immer über Kennungen, Namen helfen nur beim Finden (siehe VERTRAG.md).
export const falte = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Groß und klein, Akzente, Bindestriche und Leerzeichen zählen nicht */
const glatt = s => falte(s).replaceAll('ß', 'ss').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Unter welchen Formen ein Name zu finden ist: „Hörschnecke (Cochlea)“ auch als „Hörschnecke“ und als „Cochlea“ */
export function formen(name) {
  const s = String(name ?? ''); return [...new Set([s, s.replace(/\([^)]*\)/g, ' '), ...[...s.matchAll(/\(([^)]*)\)/g)].map(x => x[1])].map(glatt))].filter(x => x.length > 2);
}
/** Kürzel wie „SMA“ oder „S1“ bedeuten überall etwas anderes: Sie taugen als Hinweis, nicht als Beweis */
export const istKuerzel = name => /^[A-Z0-9][A-Z0-9.\-]{0,4}$/.test(String(name).trim());
