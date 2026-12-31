// Grundplatten: welche Apps zusammenpassen und was sie mitbringen. Reine Rechnung ohne Oberfläche und ohne Fachwissen.
// Alles ergibt sich aus dem Katalog: Inhalte liegen auf einer `platte` (ihrem Thema), Apps sagen mit `mit`, welche Inhalte sie mitbringen.
const alleIn = (braucht, menge) => braucht.every(b => menge.has(b)), einmal = l => [...new Set(l)];
/** „A, B und C“ */
const und = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l.at(-1);

export class Platten {
  constructor(katalog, platten) { this.katalog = katalog; this.platten = platten; }
  /** Der Name des Themas, zu dem ein Paket gehört */
  themaVon(paket, drin) { const p = this.bringer(paket, drin)?.platte; return this.platten.find(q => q.id === p)?.name; }
  k(id) { return this.katalog.find(k => k.id === id); }

  /** Der Inhalt, der dieses Paket bringt. `drin` (Kennungen) hat Vorrang, sonst der beste, nie ein Ersatz. */
  bringer(paket, drin = []) { const l = this.katalog.filter(k => k.pakete?.includes(paket)); return l.find(k => drin.includes(k.id)) ?? l.find(k => !k.ersatz); }

  /** Welche Inhalte eine Ansicht hier mitbringt. Kann sie mehrere Themen, richtet sie sich nach den anderen: neben dem Globus bringt die Library Geschichte. */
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
  /** Diese Apps und was sie voraussetzen (`voraus` im Katalog) */
  mitVoraus(ids) { const l = [...ids]; for (const id of l) for (const v of this.k(id)?.voraus ?? []) if (!l.includes(v)) l.push(v); return einmal(l); }
  /** Eine App antippen: dazu oder weg. Was eine App voraussetzt, kommt mit; geht es, geht auch sie. Was dann mit keiner mehr zusammenhängt, geht mit. Passt die neue zu keiner, fängt die Auswahl mit ihr neu an. */
  tippe(ids, id) {
    if (!ids.includes(id)) return this.mitVoraus(ids.length && !ids.some(a => this.passt(a, id)) ? [id] : [...ids, id]);
    let rest = ids.filter(a => !this.mitVoraus([a]).includes(id)); const allein = a => rest.length > 1 && !rest.some(b => a !== b && this.passt(a, b));
    for (let a; a = rest.findLast(allein);) rest = rest.filter(b => b !== a);
    return rest;
  }
  apps() { return this.katalog.filter(k => k.app).map(k => k.id); }
  /** Die App, die zwischen zwei Apps ohne gemeinsames Thema vermittelt */
  vermittler(a, b) { return this.apps().find(c => c !== a && c !== b && this.passt(a, c) && this.passt(c, b)); }

  /** Diese Apps zusammen, auf Wunsch nur mit diesen Inhalten: alles, was die Hülle dafür wissen muss. Dieselbe Auswahl ergibt immer dieselbe `adresse`, egal in welcher Reihenfolge getippt wurde. */
  zusammen(ids, mit = []) {
    ids = this.mitVoraus(ids); const alle = this.apps().filter(id => ids.includes(id)), unten = id => !!this.k(id).unten; if (!alle.length) return undefined;
    const apps = [...alle.filter(id => !unten(id)), ...alle.filter(unten)]; mit = this.katalog.filter(k => k.art === 'inhalt' && mit.includes(k.id)).map(k => k.id);
    // Ein Thema hat die Gruppe nur, wenn es feststeht
    const inhalte = mit.length ? mit : einmal(apps.flatMap(id => this.mitVon(this.k(id), apps))), platten = einmal(inhalte.map(id => this.k(id).platte)).map(p => this.platten.find(q => q.id === p)).filter(Boolean), klar = mit.length > 0 || platten.length === 1;
    const thema = klar && (apps.length > 1 || mit.length) ? platten.map(p => p.name).join(' + ') : '', n = apps.map(id => this.k(id).name), vorn = n.length > 1 && apps.some(id => (this.k(id).sagt ?? this.k(id).name).startsWith(thema)) ? '' : thema;   // nicht „Chemie mit Chemistry 3D und Flashcards“
    return { adresse:'?apps=' + apps.join(',') + (mit.length ? '&mit=' + mit.join(',') : ''), apps, mit, module:[...apps, ...mit], farbe:klar ? platten[0]?.farbe : undefined,
      name:n.length < 2 ? n[0] : (vorn && vorn + ' mit ') + (n.length > 3 ? `${n[0]}, ${n[1]} und ${n.length - 2} ${vorn ? 'weiteren' : 'weitere'}` : und(n)),
      // Oben ein Bild, unten der Text dazu; was eine andere App nur voraussetzt, tritt zurück. Gibt es nur eins von beiden, stehen die ersten zwei da.
      ansichten:[apps[0], apps.slice(1).findLast(unten) ?? apps[1]].filter(Boolean), start:thema ? inhalte.map(id => this.k(id).anfang).find(Boolean) : undefined };
  }

  /** Alles, was stecken soll: die Auswahl und was sie mitbringt. kaputt(id): dieser Inhalt bringt gerade nichts. */
  soll(teile, kaputt = () => false) {
    const alle = [...new Set([...teile.filter(t => this.k(t)), ...teile.flatMap(t => this.mitVon(this.k(t), teile))])];
    return alle.filter(t => { const c = this.k(t); return !c?.ersatz || !alle.some(u => { const d = this.k(u); return d?.platte === c.platte && !d.ersatz && !kaputt(u) && alleIn(c.bringt, new Set(d.bringt)); }); });
  }
}
