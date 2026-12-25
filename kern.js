// Die Vermittlung in der Mitte. Kennt kein Fachgebiet und keine Oberfläche.
import { Leitung, VERTRAG } from './vertrag.js';

const paketVon = id => String(id).split('/')[0];

class Modul {
  constructor(huelle, senden, name) {
    this.huelle = huelle; this.name = name; this.kann = []; this.pakete = []; this.aktionen = [];
    this.leitung = new Leitung(senden, huelle.dienste(this));
  }
  kannst(d) { return !this.fehler && this.kann.includes(d); }
  zeige(ids) { return this.leitung.frage('zeige', { ids }, 60000); }
  aktion(id, wert, ding) { return this.leitung.frage('aktion', { id, wert, ding }); }
}

export class Huelle extends EventTarget {
  module = []; wahl = null;
  #speicher = new Map(); #hoerer = new Map(); #fenster = new Map();
  constructor({ sprache = 'de' } = {}) {
    super();
    this.sprache = sprache;
    const farben = matchMedia('(prefers-color-scheme: dark)');
    this.umgebung = () => ({ vertrag:VERTRAG, sprache:this.sprache, dunkel:farben.matches });
    farben.addEventListener('change', () => this.module.forEach(m => m.leitung.melde('umgebung', this.umgebung())));
    addEventListener('message', ev => {
      const m = this.#fenster.get(ev.source);
      if (m && ev.origin === m.herkunft) m.leitung.empfange(ev.data);
    });
  }
  #sag(name, detail) { this.dispatchEvent(new CustomEvent(name, { detail })); }

  // ---------- Einstecken ----------
  /** Seite als Modul einstecken. `ort`: Element für Ansichten; ohne `ort` unsichtbar. Wirft nie: Fehler stehen in modul.fehler. */
  async stecke(adresse, ort, frist = 20000) {
    const url = new URL(adresse, document.baseURI), rahmen = document.createElement('iframe');
    if (!ort) Object.assign(rahmen, { ariaHidden:'true', tabIndex:-1, style:'position:fixed;width:1px;height:1px;border:0;opacity:0;pointer-events:none' });
    const m = this.steckeLeitung(n => rahmen.contentWindow?.postMessage(n, m.herkunft), url.pathname.split('/').pop());
    Object.assign(m, { rahmen, adresse:url.href, herkunft:url.origin });
    rahmen.title = m.name; rahmen.allow = 'fullscreen; autoplay';
    const da = new Promise((ja, nein) => { m.da = ja; setTimeout(() => nein(Error('meldet sich nicht')), frist); });
    (ort ?? document.body).append(rahmen);
    this.#fenster.set(rahmen.contentWindow, m);
    rahmen.src = url.href;
    try { await da; } catch (f) { m.fehler ??= f.message; }
    this.#sag('module');
    return m;
  }
  steckeLeitung(senden, name) { const m = new Modul(this, senden, name); this.module.push(m); return m; }
  ziehe(m) {
    m.rahmen?.remove(); this.module = this.module.filter(x => x !== m);
    for (const s of this.#hoerer.values()) s.delete(m);
    for (const id of [...this.#speicher.keys()]) if (m.pakete.some(p => p.id === paketVon(id))) this.#speicher.delete(id);
    this.#sag('module');
  }

  /** Was jedes Modul bei der Hülle fragen und ihr melden darf. */
  dienste(m) {
    return {
      hallo: k => {
        if (k.vertrag !== VERTRAG) { m.fehler = `spricht Vertrag ${k.vertrag}, die Hülle ${VERTRAG}`; m.da?.(); throw Error(m.fehler); }
        Object.assign(m, { name:String(k.name ?? m.name), kann:[...k.kann ?? []], aktionen:k.aktionen ?? [], merkmale:k.merkmale ?? {}, quelle:k.quelle });
        // Ein Paket gehört dem Modul, das es zuerst gebracht hat
        for (const p of k.pakete ?? []) if (!this.quelleVon(p.id)) m.pakete.push(p);
        m.da?.();
        return this.umgebung();
      },
      ding: async ({ ids }) => ({ dinge:await this.dinge(ids) }),
      teile: p => this.teile(p), verbindungen: ({ ids }) => this.verbindungen(ids).then(verbindungen => ({ verbindungen })),
      suche: ({ text }) => this.suche(text).then(dinge => ({ dinge })),
      beobachte: ({ ids, an = true }) => this.beobachte(ids, an, m),
      gewaehlt: ({ id, name }) => { if (id) this.waehle(id, m); else this.#sag('unbekannt', { name, modul:m }); },
      aktionen: ({ aktionen }) => { m.aktionen = aktionen ?? []; this.#sag('module'); },
      wert: ({ werte }) => this.#werte(m, werte ?? []),
      geaendert: ({ paket }) => {
        if (!m.pakete.some(p => p.id === paket)) return;
        for (const id of [...this.#speicher.keys()]) if (paketVon(id) === paket) this.#speicher.delete(id);
        for (const x of this.module) if (x !== m) x.leitung.melde('geaendert', { paket });
        this.#sag('geaendert', { paket });
      },
    };
  }

  // ---------- Daten: verteilt Fragen auf die richtige Quelle ----------
  quelleVon(id) { return this.module.find(m => !m.fehler && m.pakete.some(p => p.id === paketVon(id))); }
  #nimm(m, dinge) {   // eine Quelle darf nur über ihre eigenen Pakete sprechen
    const gut = (dinge ?? []).filter(d => d?.id && this.quelleVon(d.id) === m);
    for (const d of gut) { d.eigenschaften ??= {}; this.#speicher.set(d.id, d); }
    return gut;
  }
  async dinge(ids) {
    const fehlt = Map.groupBy(ids.filter(id => !this.#speicher.has(id)), id => this.quelleVon(id));
    await Promise.allSettled([...fehlt].map(async ([m, i]) => m?.kannst('ding') && this.#nimm(m, (await m.leitung.frage('ding', { ids:i })).dinge)));
    return ids.map(id => this.#speicher.get(id)).filter(Boolean);
  }
  async teile({ ids, ab = 0, anzahl = 200 }) {
    let dinge = [], gesamt = 0;
    for (const [m, i] of Map.groupBy(ids, id => this.quelleVon(id))) {
      if (!m?.kannst('teile')) continue;
      const r = await m.leitung.frage('teile', { ids:i, ab, anzahl }).catch(() => ({}));
      dinge.push(...this.#nimm(m, r.dinge)); gesamt += r.gesamt ?? r.dinge?.length ?? 0;
    }
    return { dinge, gesamt };
  }
  /** Alle Quellen werden gefragt: Eine Verbindung darf in einem anderen Paket stehen als ihre Enden. */
  async verbindungen(ids) {
    const alle = await Promise.allSettled(this.module.filter(m => m.kannst('verbindungen')).map(m => m.leitung.frage('verbindungen', { ids }, 4000)));
    const v = alle.flatMap(r => r.value?.verbindungen ?? []);
    return v.filter(x => this.quelleVon(x.von) && this.quelleVon(x.nach));
  }
  async suche(text) {
    const alle = await Promise.allSettled(this.module.filter(m => m.kannst('suche')).map(m =>
      m.leitung.frage('suche', { text, anzahl:20 }, 6000).then(r => this.#nimm(m, r.dinge))));
    // reihum aus jeder Quelle, damit keine die anderen verdrängt; genaue Treffer zuerst
    const listen = alle.map(r => r.value ?? []), aus = [], t = text.trim().toLowerCase();
    for (let i = 0; i < 20; i++) for (const l of listen) if (l[i]) aus.push(l[i]);
    return aus.sort((a, b) => (b.name.toLowerCase() === t) - (a.name.toLowerCase() === t)).slice(0, 40);
  }
  merkmal(id, schluessel) { return this.quelleVon(id)?.merkmale?.[schluessel]; }

  // ---------- Laufende Werte ----------
  async beobachte(ids, an, m = this) {
    const neu = [];
    for (const id of ids) {
      const s = this.#hoerer.get(id) ?? new Set(), vorher = s.size;
      an ? s.add(m) : s.delete(m); this.#hoerer.set(id, s);
      if (!vorher !== !s.size) neu.push(id);
    }
    await Promise.allSettled([...Map.groupBy(neu, id => this.quelleVon(id))].map(([q, i]) => q?.kannst('beobachte') && q.leitung.frage('beobachte', { ids:i, an })));
  }
  #werte(m, werte) {
    const an = new Map();
    for (const w of werte) {
      if (this.quelleVon(w.id) !== m) continue;
      const d = this.#speicher.get(w.id); if (d) Object.assign(d.eigenschaften, w.eigenschaften);
      for (const h of this.#hoerer.get(w.id) ?? []) an.set(h, [...an.get(h) ?? [], w]);
    }
    for (const [h, w] of an) h === this ? this.#sag('wert', { werte:w }) : h.leitung.melde('wert', { werte:w });
  }

  // ---------- Auswahl und passende Ansichten ----------
  async waehle(id, modul = null) {
    const [ding] = await this.dinge([id]);
    if (!ding) return this.#sag('unbekannt', { name:id, modul });
    this.wahl = id; this.#sag('gewaehlt', { id, ding, modul });
  }
  /**
   * Fragt jede Ansicht, was sie von einem Ding zeigen kann. Der Reihe nach:
   * es selbst, was dasselbe ist (Verbindung „gleich“), seine Unterteile, sein Oberbegriff.
   */
  async ansichtenFuer(id) {
    let offen = this.module.filter(m => m.kannst('kennt'));
    const treffer = [];
    const probiere = async (dinge, wie) => {
      if (!dinge.length || !offen.length) return;
      const r = await Promise.allSettled(offen.map(m => m.leitung.frage('kennt', { dinge })));
      r.forEach((x, i) => { if (x.value?.ids?.length) treffer.push({ modul:offen[i], ids:x.value.ids, wie }); });
      offen = offen.filter(m => !treffer.some(t => t.modul === m));
    };
    const [ding] = await this.dinge([id]); if (!ding) return [];
    await probiere([ding], 'genau');
    const gleich = (await this.verbindungen([id])).filter(v => v.art === 'gleich').map(v => v.von === id ? v.nach : v.von);
    await probiere(await this.dinge(gleich.slice(0, 50)), 'gleich');
    const unten = [];
    for (let stufe = [id]; offen.length && stufe.length && unten.length < 600;) {
      const { dinge } = await this.teile({ ids:stufe });
      unten.push(...dinge); stufe = dinge.filter(d => d.teile !== 0).map(d => d.id);
    }
    await probiere(unten, 'teile');
    const gesehen = new Set([id]);
    for (let d = ding; offen.length && d?.teilVon && !gesehen.has(d.teilVon);) {
      gesehen.add(d.teilVon); [d] = await this.dinge([d.teilVon]); if (d) await probiere([d], 'oberbegriff');
    }
    return treffer;
  }
}
