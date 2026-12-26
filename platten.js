// Grundplatten: was auf welcher Platte steht, was noch dazupasst und was fehlt. Reine Rechnung ohne Oberfläche und ohne Fachwissen.
// Alles ergibt sich aus dem Katalog: Inhalte liegen auf einer `platte` und sagen, was sie `bringt`. Ansichten sagen, was sie `braucht`.
const ALLGEMEIN = ['form', 'teile', 'verbindungen', 'werte'], alleIn = (braucht, menge) => braucht.every(b => menge.has(b));

/** Was eine eigene Datei bringt, steht in ihren Dingen. */
export function bringtDaten({ dinge, verbindungen }) {
  const da = new Set(); if (verbindungen?.length) da.add('verbindungen');
  for (const d of dinge ?? []) { if (d?.teilVon) da.add('teile'); if (d?.form || d?.szene) da.add('form');
    for (const [k, w] of Object.entries(d?.eigenschaften ?? {})) { da.add(k); if (Number.isFinite(w)) da.add('werte'); } }
  return da;
}

export class Platten {
  constructor(katalog, platten) { this.katalog = katalog; this.platten = platten; }
  /** Katalogeintrag zu einem Eintrag der App. Eigenes (Datei, Adresse) steht nicht im Katalog. */
  k(t) { return typeof t === 'string' ? this.katalog.find(k => k.id === t) : undefined; }
  #inhalte(p) { return this.katalog.filter(k => k.art === 'inhalt' && k.platte === p.id); }
  /** Was von selbst kommt: Ansichten bringen Inhalte mit, Ersatz gibt es nur, wo nichts Besseres liegt. */
  vonSelbst(k) { return !!k.ersatz || this.katalog.some(v => v.mit?.includes(k.id)); }

  /** Der Inhalt, der dieses Paket bringt. `drin` (Kennungen) hat Vorrang, sonst der beste, nie ein Ersatz. */
  bringer(paket, drin = []) { const l = this.katalog.filter(k => k.pakete?.includes(paket)); return l.find(k => drin.includes(k.id)) ?? l.find(k => !k.ersatz); }

  /** Welche Inhalte eine Ansicht hier mitbringt. Kann sie mehrere Themen, richtet sie sich nach den anderen: neben dem Globus bringt die Lern-App Geschichte. */
  mitVon(v, teile) {
    const l = v?.mit ?? [], platte = id => this.k(id)?.platte; if (l.length < 2) return l;
    const da = new Set(teile.flatMap(t => { const k = this.k(t); if (!k || k === v) return []; if (k.art === 'inhalt') return [k.platte]; const p = this.themen(k); return p.length === 1 ? p : []; }));
    const gemeint = l.filter(id => da.has(platte(id))); return gemeint.length ? gemeint : l;
  }
  /** Die Platten, zu denen eine Ansicht von sich aus gehört. Zwei Apps passen zusammen, wenn sie eine davon teilen. */
  themen(k) { return [...new Set((k?.mit ?? []).map(id => this.k(id)?.platte))]; }
  passt(a, b) { const t = this.themen(this.k(b)); return this.themen(this.k(a)).some(p => t.includes(p)); }
  /** Worüber man noch wählen kann, wenn diese Apps zusammen öffnen: je gemeinsamem Thema der Inhalt, der dafür mitkommt. Leer, wenn es schon feststeht. */
  wahl(ids) {
    const l = [...new Set(ids.flatMap(id => this.mitVon(this.k(id), ids)))].filter(id => ids.every(a => this.themen(this.k(a)).includes(this.k(id).platte)));
    const je = [...Map.groupBy(l, id => this.k(id).platte)].map(([p, [id]]) => ({ id, name:this.platten.find(q => q.id === p)?.name ?? p })); return je.length > 1 ? je : [];
  }
  /** Eine App antippen: dazu oder weg. Was dann mit keiner mehr zusammenhängt, geht mit. Passt die neue zu keiner, fängt die Auswahl mit ihr neu an. */
  tippe(ids, id) {
    if (!ids.includes(id)) return ids.length && !ids.some(a => this.passt(a, id)) ? [id] : [...ids, id];
    let rest = ids.filter(a => a !== id); const allein = a => rest.length > 1 && !rest.some(b => a !== b && this.passt(a, b));
    for (let a; a = rest.findLast(allein);) rest = rest.filter(b => b !== a);
    return rest;
  }
  apps() { return this.katalog.filter(k => k.app).map(k => k.id); }
  /** Die App, die zwischen zwei Apps ohne gemeinsames Thema vermittelt */
  vermittler(a, b) { return this.apps().find(c => c !== a && c !== b && this.passt(a, c) && this.passt(c, b)); }

  /** Alles, was stecken soll: die eigene Auswahl und was sie mitbringt. kaputt(id): dieser Inhalt bringt gerade nichts. */
  soll(teile, kaputt = () => false) {
    const alle = [...new Set([...teile.filter(t => typeof t !== 'string' || this.k(t)), ...teile.flatMap(t => this.mitVon(this.k(t), teile))])];
    return alle.filter(t => { const c = this.k(t); return !c?.ersatz || !alle.some(u => { const d = this.k(u); return d?.platte === c.platte && !d.ersatz && !kaputt(u) && alleIn(c.bringt, new Set(d.bringt)); }); });
  }

  /** Das ganze Bild. modulVon(eintrag): das eingesteckte Modul, für Eigenes, das erst beim Laden sagt, was es ist. */
  bild(teile, kaputt, modulVon = () => null) {
    const soll = this.soll(teile, kaputt), drin = t => soll.includes(t), ansichten = this.katalog.filter(k => k.art === 'ansicht');
    const eigen = soll.filter(t => typeof t !== 'string'), istInhalt = t => !!t.daten || !!modulVon(t)?.kann.includes('ding'), istAnsicht = t => !t.daten && !!modulVon(t)?.kann.includes('zeige');
    const platten = this.platten.map(p => ({ ...p, inhalte:this.#inhalte(p) })).filter(p => p.inhalte.some(k => drin(k.id)))
      .map(p => ({ ...p, bringt:new Set(p.inhalte.filter(k => drin(k.id)).flatMap(k => k.bringt)) }))
      .concat(eigen.filter(istInhalt).map((t, i) => ({ id:'eigen' + i, eigen:t, name:modulVon(t)?.name ?? t.name, inhalte:[], bringt:t.daten ? bringtDaten(t.daten) : new Set([...ALLGEMEIN, ...Object.keys(modulVon(t).merkmale)]) })));
    for (const p of platten) {
      const moeglich = v => alleIn(v.braucht, new Set([...p.bringt, ...(v.mit ?? []).map(id => this.k(id)).filter(k => k?.platte === p.id).flatMap(k => k.bringt)]));
      p.steine = [...ansichten.filter(v => drin(v.id) && alleIn(v.braucht, p.bringt)).map(v => v.id), ...eigen.filter(istAnsicht)];
      p.dazu = ansichten.filter(v => !drin(v.id) && moeglich(v)).map(v => v.id);
      p.fest = p.inhalte.filter(k => drin(k.id) && !k.verbindet).map(k => k.id);
      // Zur Wahl stehen Inhalte, die man einzeln nehmen kann. Was eine Ansicht mitbringt, kommt und geht mit ihr.
      p.wahl = p.inhalte.filter(k => !k.verbindet && (!this.vonSelbst(k) || teile.includes(k.id) && !this.traeger(k.id, teile).length)).map(k => k.id);
    }
    const an = new Set(platten.map(p => p.id));
    for (const p of platten) p.bruecken = this.katalog.filter(k => k.verbindet && [k.platte, ...k.verbindet].includes(p.id)).map(k => { const andere = [k.platte, ...k.verbindet].filter(x => x !== p.id); return { id:k.id, drin:drin(k.id), ganz:andere.every(x => an.has(x)), namen:andere.map(x => this.platten.find(q => q.id === x)?.name ?? x) }; }).filter(b => b.drin || b.ganz);
    const lose = [...Map.groupBy([...ansichten.filter(v => drin(v.id)).map(v => v.id), ...eigen.filter(istAnsicht)].filter(t => !platten.some(p => p.steine.includes(t))), t => { const k = this.k(t); return !k || k.allgemein ? '' : k.fehlt; })]
      .map(([fehlt, steine]) => ({ fehlt, steine, vorschlaege:fehlt ? this.#passende(this.k(steine[0]), drin).slice(0, 2) : [] }));
    const weitere = this.platten.filter(p => !an.has(p.id)).map(p => ({ ...p, ...this.#angebot(p, an) }));
    return { platten, lose, weitere };
  }
  #passende(v, drin) { return this.katalog.filter(k => k.art === 'inhalt' && !drin(k.id) && !this.vonSelbst(k) && alleIn(v.braucht, new Set(k.bringt))).sort((a, b) => this.#istBeispiel(a) - this.#istBeispiel(b)).map(k => k.id); }
  #istBeispiel(k) { return !!this.platten.find(p => p.id === k.platte)?.beispiel; }
  /** Eine Platte, die noch nicht liegt: was alles dazugehört, und was jede besondere Ansicht allein mitbrächte. */
  #angebot(p, an) {
    const alles = this.#inhalte(p), bringt = new Set(alles.flatMap(k => k.bringt)), frei = alles.filter(k => !this.vonSelbst(k) && (!k.verbindet || k.verbindet.every(x => an.has(x))));
    const ansichten = this.katalog.filter(k => k.art === 'ansicht' && alleIn(k.braucht, bringt));
    return { inhalte:alles.filter(k => !k.verbindet), alles:[...ansichten, ...frei].map(k => k.id),
      steine:ansichten.filter(v => !v.allgemein).map(v => ({ id:v.id, nimm:[v.id, ...v.mit?.length === 1 ? [] : v.mit ? v.mit.filter(id => this.k(id)?.platte === p.id) : [...frei, ...alles.filter(k => !k.ersatz && !k.verbindet)].filter(k => alleIn(v.braucht, new Set(k.bringt))).slice(0, 1).map(k => k.id)] })) };
  }

  /** Welche eingesteckten Ansichten diesen Inhalt mitbringen */
  traeger(id, teile) { return teile.filter(t => this.mitVon(this.k(t), teile).includes(id)); }
  /** Besondere Ansichten, die ohne diese Einträge lose dastünden. Allgemeine bleiben immer: Sie passen zu jedem Inhalt. */
  haengen(teile, weg, kaputt, modulVon) {
    const vorher = this.bild(teile, kaputt, modulVon), nachher = this.bild(teile.filter(t => !weg.includes(t)), kaputt, modulVon), lose = b => b.lose.flatMap(l => l.steine);
    const schon = lose(vorher); return lose(nachher).filter(t => !schon.includes(t) && this.k(t) && !this.k(t).allgemein);
  }
  /** Was mit einer Platte verschwindet (weg). Eine Ansicht mit mehreren Themen bleibt und behält die übrigen (her). */
  mitPlatte(p, teile, kaputt, modulVon) {
    if (p.eigen) { const weg = [p.eigen]; return { weg:[...weg, ...this.haengen(teile, weg, kaputt, modulVon)], her:[] }; }
    const hier = id => this.k(id)?.platte === p.id, erst = teile.filter(t => { const k = this.k(t), m = k ? this.mitVon(k, teile) : []; return k && (k.platte === p.id || k.verbindet?.includes(p.id) || m.length && m.every(hier)); });
    const rest = teile.filter(t => !erst.includes(t)), her = this.soll(rest).some(hier) ? [...new Set(rest.flatMap(t => this.mitVon(this.k(t), rest)).filter(id => !hier(id)))] : [];
    return { weg:[...new Set([...erst, ...this.haengen(teile, erst, kaputt, modulVon)])], her };
  }
}
