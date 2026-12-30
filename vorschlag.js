// Fenster teilen: gleich öffnen, was man vermutlich will, oder fragen? Ohne Oberfläche und ohne Fachwissen.
// Jede App, die ins zweite Fenster kann, bekommt Punkte. Liegt eine klar vorn, geht sie gleich auf (ändern kann man es
// in der Reihe des Fensters), sonst fragt die Hülle. Gemerkt wird je App im ersten Fenster, was man danebengestellt hat.
const VERGESSEN = .6, GEWOHNT = 3, ZULETZT = 2, GENAU = 2, ETWAS = 1, PARTNER = .5, BRAUCHT = 1, VORSPRUNG = 1.6;

/** Das Gedächtnis: `oft[vorn][dazu]` = wie sehr gewohnt (Neueres zählt mehr), `weg[vorn]` = was zuletzt danebenstand und zuging */
export class Gewohnheit {
  constructor(merke) { this.merke = merke; }
  lies() { const m = this.merke.lies('fenster'); return { oft:m?.oft ?? {}, weg:m?.weg ?? {} }; }
  /** Von Hand neben `vorn` gestellt */
  gewaehlt(vorn, dazu) {
    const m = this.lies(), o = Object.fromEntries(Object.entries(m.oft[vorn] ?? {}).map(([k, w]) => [k, w * VERGESSEN]));
    o[dazu] = (o[dazu] ?? 0) + 1; m.oft[vorn] = o; delete m.weg[vorn]; this.merke.schreib('fenster', m);
  }
  /** Neben `vorn` weggeklappt */
  zugeklappt(vorn, dazu) { const m = this.lies(); m.weg[vorn] = dazu; this.merke.schreib('fenster', m); }
}

/** Welche App ohne Frage ins zweite Fenster soll; null: fragen.
    vorn: die App im ersten Fenster. kandidaten: {id, hat:'genau'|'etwas'|null, partner, braucht}, nur die, die gerade gehen.
    `partner`: so beginnt die Gruppe ohnehin; `braucht`: eine der beiden setzt die andere voraus. */
export function vorschlag(vorn, kandidaten, { oft, weg }) {
  const punkte = k => (k.id === vorn ? .2 : 1)   // dieselbe noch einmal will man selten
    + GEWOHNT * (oft[vorn]?.[k.id] ?? 0) + (weg[vorn] === k.id ? ZULETZT : 0)
    + (k.hat === 'genau' ? GENAU : k.hat ? ETWAS : 0) + (k.partner ? PARTNER : 0) + (k.braucht ? BRAUCHT : 0);
  const [a, b] = kandidaten.map(k => ({ id:k.id, p:punkte(k) })).sort((x, y) => y.p - x.p);
  return a && a.p >= 1 && a.p >= VORSPRUNG * (b?.p ?? 0) ? a.id : null;
}
