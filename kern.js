// Die Vermittlung in der Mitte. Kennt kein Fachgebiet und keine Oberfläche.
// Alles, was ein Modul schickt, gilt als fremd: Es wird geprüft und auf die Formen des Vertrags zurechtgeschnitten.
import { Leitung, VERTRAG } from './vertrag.js';

const paketVon = id => String(id).split('/')[0];
const liste = x => Array.isArray(x) ? x : [];
const objekt = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const text = x => x == null ? undefined : String(x);
const kennungen = x => liste(x).filter(i => typeof i === 'string');
const AKTIONEN = ['knopf', 'wahl', 'regler', 'schalter'];
const VORRAT = 20000;   // so viele Dinge merkt sich die Hülle höchstens

const alsDing = d => ({ ...d, name:text(d.name) || d.id, text:text(d.text), teilVon:typeof d.teilVon === 'string' ? d.teilVon : undefined,
  auch:liste(d.auch).filter(Boolean).map(String), eigenschaften:{ ...objekt(d.eigenschaften) }, teile:Number.isFinite(d.teile) ? d.teile : undefined });
const alsAktion = a => ({ ...a, id:String(a.id), name:text(a.name) || String(a.id), werte:liste(a.werte), fuer:a.fuer ? kennungen(a.fuer) : undefined });

class Modul {
  constructor(huelle, senden, name, einstellungen) {
    this.huelle = huelle; this.name = name ?? 'Modul'; this.einstellungen = einstellungen ?? {};
    this.kann = []; this.pakete = []; this.doppelt = []; this.aktionen = []; this.merkmale = {}; this.wunsch = [];
    this.leitung = new Leitung(senden, huelle.dienste(this));
  }
  kannst(d) { return !this.fehler && this.kann.includes(d); }
  zeige(ids, wahl, neu, stand) { return this.leitung.frage('zeige', { ids, wahl, neu, stand }, 60000); }
  aktion(id, wert, ding) { return this.leitung.frage('aktion', { id, wert, ding }); }
}

export class Huelle extends EventTarget {
  module = []; wahl = null;
  #speicher = new Map(); #hoerer = new Map(); #fenster = new Map(); #besitzer = new Map(); #lauf = 0;
  constructor({ sprache = 'de' } = {}) {
    super();
    this.sprache = sprache;
    const farben = matchMedia('(prefers-color-scheme: dark)'), wurzel = document.documentElement;
    this.dunkel = () => wurzel.dataset.theme ? wurzel.dataset.theme === 'dark' : farben.matches;
    let vorher = this.dunkel();   // nur echte Wechsel melden, sonst antwortet eine Ansicht im selben Fenster endlos darauf
    const sagAllen = () => { if (vorher !== (vorher = this.dunkel())) this.module.forEach(m => m.kann.length && m.leitung.melde('umgebung', this.umgebung(m))); };
    farben.addEventListener('change', sagAllen);
    new MutationObserver(sagAllen).observe(wurzel, { attributeFilter:['data-theme'] });
    addEventListener('message', ev => {
      const m = this.#fenster.get(ev.source);
      if (m && ev.origin === m.herkunft) m.leitung.empfange(ev.data);
    });
  }
  umgebung(m) { return { vertrag:VERTRAG, sprache:this.sprache, dunkel:this.dunkel(), basis:document.baseURI, einstellungen:m.einstellungen }; }
  #sag(name, detail) { this.dispatchEvent(new CustomEvent(name, { detail })); }

  // ---------- Einstecken ----------
  /**
   * Seite als Modul einstecken: { adresse | inhalt, name, einstellungen }. `inhalt` ist eine ganze Seite als Text.
   * `ort`: Element für Ansichten; ohne `ort` unsichtbar. Wirft nie: Was schiefging, steht in modul.fehler.
   * Was nicht von der eigenen Adresse kommt, läuft abgeschottet.
   */
  async stecke({ adresse, inhalt, name, einstellungen }, ort, frist = 20000, nurAnsicht = false) {
    const rahmen = document.createElement('iframe'), url = inhalt == null ? new URL(adresse, document.baseURI) : null;
    const eigen = url?.origin === location.origin;
    // Ein Dokument ohne eigene Adresse hat die Herkunft „null“ und ist nur mit '*' erreichbar
    const herkunft = url && location.origin !== 'null' ? url.origin : 'null';
    if (!ort) { Object.assign(rahmen, { tabIndex:-1, ariaHidden:'true' }); rahmen.style.cssText = 'position:fixed;width:1px;height:1px;border:0;opacity:0;pointer-events:none'; }
    if (!url) rahmen.setAttribute('sandbox', 'allow-scripts allow-forms');
    else if (!eigen) rahmen.setAttribute('sandbox', 'allow-scripts allow-forms allow-same-origin allow-popups');
    const m = this.steckeLeitung(n => rahmen.contentWindow?.postMessage(n, herkunft === 'null' ? '*' : herkunft), name ?? url?.pathname.split('/').pop(), einstellungen);
    Object.assign(m, { rahmen, adresse:url?.href, herkunft, eigen, festerName:name, nurAnsicht });
    rahmen.title = m.name; rahmen.allow = 'fullscreen; autoplay';
    let geladen = false;
    const da = new Promise((ja, nein) => {
      m.da = ja; const stumm = () => nein(Error('meldet sich nicht'));
      setTimeout(stumm, frist);
      rahmen.addEventListener('load', () => { if (geladen) setTimeout(stumm, frist / 3); });
    });
    (ort ?? document.body).append(rahmen);
    this.#fenster.set(rahmen.contentWindow, m);
    geladen = true;
    if (url) rahmen.src = url.href; else rahmen.srcdoc = inhalt;
    try { await da; } catch (f) { if (!m.kann.length) { m.fehler ??= f.message; m.stumm = true; } }
    this.#sag('module');
    return m;
  }
  steckeLeitung(senden, name, einstellungen) { const m = new Modul(this, senden, name, einstellungen); this.module.push(m); return m; }
  ziehe(m) {
    this.module = this.module.filter(x => x !== m);
    if (m.rahmen) { this.#fenster.delete(m.rahmen.contentWindow); m.rahmen.remove(); }
    for (const s of this.#hoerer.values()) s.delete(m);
    m.wunsch = []; m.fehler = 'entfernt'; this.#verteile(m);
    this.#sag('module');
  }

  /** Ein Paket gehört dem Modul, das es zuerst gebracht hat. Geht dieses, rückt das nächste nach. */
  #verteile(m) {
    for (const [p, b] of this.#besitzer) if (b === m && !m.wunsch.some(w => w.id === p)) { this.#besitzer.delete(p); this.#vergiss(p); }
    const neu = [];
    for (const x of [m, ...this.module]) {
      x.pakete = []; x.doppelt = [];
      for (const p of x.wunsch) {
        if (!this.#besitzer.has(p.id)) { this.#besitzer.set(p.id, x); neu.push(p.id); }
        (this.#besitzer.get(p.id) === x ? x.pakete : x.doppelt).push(p);
      }
    }
    // Wer schon auf laufende Werte wartet, bevor die Quelle da ist, soll sie trotzdem bekommen
    const warten = [...this.#hoerer].filter(([id, s]) => s.size && neu.includes(paketVon(id))).map(([id]) => id);
    if (warten.length) this.#frageBeobachte(warten, true);
  }
  #vergiss(paket) { for (const id of [...this.#speicher.keys()]) if (paketVon(id) === paket) this.#speicher.delete(id); }
  #karte(m, k) {
    if ('name' in k && !m.festerName) m.name = text(k.name) || m.name;
    if ('aktionen' in k) m.aktionen = liste(k.aktionen).filter(a => a?.id != null && AKTIONEN.includes(a.art)).map(alsAktion);
    if ('merkmale' in k) m.merkmale = Object.fromEntries(Object.entries(objekt(k.merkmale)).map(([s, w]) => [s, { ...objekt(w), name:text(w?.name) || s, einheit:text(w?.einheit) }]));
    if ('quelle' in k) m.quelle = text(k.quelle);
    if ('ganz' in k) m.ganz = k.ganz === true;   // zeigt auch ohne ausgewähltes Ding etwas
    if ('stoerung' in k) m.stoerung = text(k.stoerung);
    if ('dreht' in k) { m.dreht = k.dreht === true; if (m.dreht) this.#sag('dreht', { modul:m }); }   // kann mit anderen zusammen gedreht werden
    if ('pakete' in k && !m.nurAnsicht) {
      m.wunsch = liste(k.pakete).filter(p => typeof p?.id === 'string' && p.id && !p.id.includes('/'))
        .map(p => ({ id:p.id, name:text(p.name) || p.id, wurzel:typeof p.wurzel === 'string' ? p.wurzel : undefined }));
      this.#verteile(m);
    }
  }

  /** Was jedes Modul bei der Hülle fragen und ihr melden darf. */
  dienste(m) {
    return {
      hallo: k => {
        if (k.vertrag !== VERTRAG) { m.fehler = `spricht Vertrag ${k.vertrag}, die Hülle ${VERTRAG}`; m.da?.(); throw Error(m.fehler); }
        if (m.stumm) { m.stumm = false; m.fehler = undefined; }   // spät ist besser als nie
        // Eine zweite Ausgabe derselben App zeigt nur: Daten und Suche kommen von der ersten
        m.kann = kennungen(k.kann).filter(d => !m.nurAnsicht || d === 'zeige' || d === 'kennt'); this.#karte(m, k);
        // Nach einem Neuladen des Moduls weiß es nichts mehr von den Beobachtern
        const w = [...this.#hoerer].filter(([id, s]) => s.size && this.quelleVon(id) === m).map(([id]) => id);
        if (w.length) setTimeout(() => this.#frageBeobachte(w, true));
        m.da?.(); setTimeout(() => this.#sag('module'));
        return this.umgebung(m);
      },
      karte: k => { this.#karte(m, k); this.#sag('module'); },
      platz: k => this.#sag('platz', { modul:m, ganz:k?.ganz === true }),
      voraus: k => this.#sag('voraus', { modul:m, id:text(k?.id) }),
      gedreht: k => { if (Array.isArray(k?.blick) && k.blick.length === 3 && k.blick.every(Number.isFinite)) this.#sag('gedreht', { modul:m, blick:k.blick }); },
      pakete: () => ({ pakete:this.pakete() }),
      ding: async ({ ids }) => ({ dinge:await this.dinge(ids) }),
      teile: p => this.teile(p), verbindungen: async ({ ids }) => ({ verbindungen:await this.verbindungen(ids) }),
      suche: async ({ text }) => ({ dinge:await this.suche(text) }),
      beobachte: ({ ids, an = true }) => this.beobachte(ids, an, m),
      gewaehlt: ({ id, name }) => { if (id) return this.waehle(id, m); this.#sag('unbekannt', { name:text(name), modul:m }); },
      wert: ({ werte }) => this.#werte(m, liste(werte)),
      geaendert: ({ paket }) => {
        if (!(m.basis ?? m).pakete.some(p => p.id === paket)) return;
        this.#vergiss(paket);
        for (const x of this.module) if (x !== m && !x.fehler) x.leitung.melde('geaendert', { paket });
        this.#sag('geaendert', { paket });
      },
    };
  }

  // ---------- Daten: verteilt Fragen auf die richtige Quelle ----------
  pakete() { return this.module.filter(m => !m.fehler).flatMap(m => m.pakete.map(p => ({ ...p, merkmale:m.merkmale, quelle:m.quelle, modul:m.name }))); }
  quelleVon(id) { const m = this.#besitzer.get(paketVon(id)); return m && !m.fehler ? m : undefined; }
  #nimm(m, dinge) {   // eine Quelle darf nur über ihre eigenen Pakete sprechen
    const gut = liste(dinge).filter(d => typeof d?.id === 'string' && this.quelleVon(d.id) === m).map(alsDing);
    for (const d of gut) { this.#speicher.delete(d.id); this.#speicher.set(d.id, d); }
    if (this.#speicher.size > VORRAT) for (const id of [...this.#speicher.keys()].slice(0, VORRAT / 4)) this.#speicher.delete(id);
    return gut;
  }
  async dinge(ids) {
    ids = kennungen(ids);
    const da = new Map(), fehlt = [];
    for (const id of ids) this.#speicher.has(id) ? da.set(id, this.#speicher.get(id)) : fehlt.push(id);
    await Promise.allSettled([...Map.groupBy(fehlt, id => this.quelleVon(id))].map(async ([m, i]) => {
      if (m?.kannst('ding')) for (const d of this.#nimm(m, (await m.leitung.frage('ding', { ids:i })).dinge)) da.set(d.id, d);
    }));
    return ids.map(id => da.get(id)).filter(Boolean);
  }
  /** Seiten laufen über die Quellen hinweg, als wären die Teile eine einzige Liste. */
  async teile({ ids, ab = 0, anzahl = 200 }) {
    const dinge = []; let gesamt = 0;
    ab = Math.max(0, ab | 0); anzahl = Math.min(500, Math.max(0, anzahl | 0));
    for (const [m, i] of Map.groupBy(kennungen(ids), id => this.quelleVon(id))) {
      if (!m?.kannst('teile')) continue;
      const rest = anzahl - dinge.length;
      const r = await m.leitung.frage('teile', { ids:i, ab:Math.max(0, ab - gesamt), anzahl:rest }).catch(() => ({}));
      const neu = this.#nimm(m, r.dinge).slice(0, rest);
      dinge.push(...neu); gesamt += Number.isFinite(r.gesamt) ? r.gesamt : neu.length;
    }
    return { dinge, gesamt };
  }
  /** Alle Quellen werden gefragt: Eine Verbindung darf in einem anderen Paket stehen als ihre Enden. */
  async verbindungen(ids) {
    ids = kennungen(ids); if (!ids.length) return [];
    const alle = await Promise.allSettled(this.module.filter(m => m.kannst('verbindungen')).map(m => m.leitung.frage('verbindungen', { ids }, 12000)));
    return [...alle.flatMap(r => liste(r.value?.verbindungen)), ...this.eigene(ids)].filter(x => x && this.quelleVon(x.von) && this.quelleVon(x.nach))
      .map(x => ({ ...x, id:text(x.id) ?? `${x.von}>${x.nach}`, name:text(x.name), text:text(x.text) }));
  }
  /** Verbindungen, die die Hülle selbst beisteuert, etwa vom Benutzer bestätigte. Wie alle gelten sie nur, solange beide Enden da sind. */
  eigene = () => [];
  /** Alle Namen einer Quelle: [[id, name, weitere …]] */
  async namen(m) { return liste((await m.leitung.frage('namen', {}, 20000)).namen).filter(n => Array.isArray(n) && this.quelleVon(n[0]) === m); }
  /** Wo diese Namensformen (namen.js) vorkommen: Map(form → [ids]). Quellen, die das nicht können, bleiben stumm. */
  async benannt(formen, module = this.module) {
    const aus = new Map();
    await Promise.allSettled(module.filter(m => m.kannst('benannt')).map(async m => { for (const [f, ids] of liste((await m.leitung.frage('benannt', { formen }, 30000)).treffer)) aus.set(f, [...aus.get(f) ?? [], ...kennungen(ids).filter(i => this.quelleVon(i) === m)]); }));
    return aus;
  }
  /** Welche Ansichten welche dieser Dinge selbst zeigen können: Map(id → [module]) */
  async gezeigt(dinge, module = this.module) {
    const aus = new Map(dinge.map(d => [d.id, []]));
    if (dinge.length) await Promise.allSettled(module.filter(m => m.kannst('kennt')).map(async m => { for (const i of kennungen((await m.leitung.frage('kennt', { dinge, alle:true }, 8000)).ids)) aus.get(i)?.push(m); }));
    return aus;
  }
  /** `bei` bekommt Zwischenstände, damit eine langsame Quelle die schnellen nicht aufhält. Was aus einem anderen Thema dazukam (leise), steht hinter dem eigenen. */
  async suche(wort, bei = () => {}) {
    const t = String(wort ?? '').trim().toLowerCase(); if (!t) return [];
    const listen = [];
    // reihum aus jeder Quelle, damit keine die anderen verdrängt; genaue Treffer zuerst
    const mische = () => {
      const aus = [];
      for (let i = 0; i < 20; i++) for (const l of listen) if (l?.[i]) aus.push(l[i]);
      const genau = d => d.name.toLowerCase() === t || d.auch.some(a => a.toLowerCase() === t);
      const leise = d => !!this.quelleVon(d.id)?.leise;
      return aus.sort((a, b) => genau(b) - genau(a) || leise(a) - leise(b)).slice(0, 40);
    };
    await Promise.allSettled(this.module.filter(m => m.kannst('suche')).map(async (m, i) => {
      listen[i] = this.#nimm(m, (await m.leitung.frage('suche', { text:String(wort).trim(), anzahl:20 }, 15000)).dinge); bei(mische());
    }));
    return mische();
  }
  /** Die Suche einer App: {treffer:[{nr, name, text, id, guete, auch}], laedt, alles}. `nr` gehört der App, sie öffnet ihren Fund mit `oeffne {nr}`.
   *  `laedt`: gleich noch einmal fragen, es kommt mehr. `alles`: mehr hat die App nicht, niemand muss ihr aushelfen. */
  async stoebere(m, wort, frist = 8000) {
    if (!m.kannst('stoebere')) return { treffer:[] };
    const r = await m.leitung.frage('stoebere', { text:String(wort).trim(), anzahl:40 }, frist).catch(() => ({}));
    return { laedt:r.laedt === true, alles:r.alles === true, treffer:liste(r.treffer).slice(0, 40).filter(t => t?.nr != null && t.name).map(t => ({ nr:t.nr, name:text(t.name), text:text(t.text), id:text(t.id), auch:text(t.auch), guete:Number.isFinite(t.guete) ? t.guete : undefined })) };
  }
  merkmal(id, schluessel) { return this.quelleVon(id)?.merkmale?.[schluessel]; }

  // ---------- Laufende Werte ----------
  async beobachte(ids, an, m = this) {
    const neu = [];
    for (const id of new Set(kennungen(ids))) {
      const s = this.#hoerer.get(id) ?? new Set(), vorher = s.size;
      an ? s.add(m) : s.delete(m);
      s.size ? this.#hoerer.set(id, s) : this.#hoerer.delete(id);
      if (!vorher !== !s.size) neu.push(id);
    }
    await this.#frageBeobachte(neu, an);
  }
  async #frageBeobachte(ids, an) {
    await Promise.allSettled([...Map.groupBy(ids, id => this.quelleVon(id))].map(([q, i]) => q?.kannst('beobachte') && q.leitung.frage('beobachte', { ids:i, an })));
  }
  #werte(m, werte) {
    const an = new Map();
    for (const w of werte) {
      if (typeof w?.id !== 'string' || this.quelleVon(w.id) !== m) continue;
      const neu = { id:w.id, eigenschaften:{ ...objekt(w.eigenschaften) } }, d = this.#speicher.get(w.id);
      if (d) d.eigenschaften = { ...d.eigenschaften, ...neu.eigenschaften };
      for (const h of this.#hoerer.get(w.id) ?? []) if (!h.ruht) an.has(h) ? an.get(h).push(neu) : an.set(h, [neu]);
    }
    for (const [h, w] of an) h === this ? this.#sag('wert', { werte:w }) : h.leitung.melde('wert', { werte:w });
  }

  // ---------- Auswahl und passende Ansichten ----------
  /** Nichts ist mehr gewählt, und was noch gesucht wird, kommt nicht mehr dazwischen. */
  lass() { this.#lauf++; this.wahl = null; this.stand++; }
  /** Zählt jede Auswahl. Kommt `zeige` mit demselben Stand noch einmal, ist es nur eine Wiederholung: Was in der App inzwischen angetippt wurde, gilt dann mehr. */
  stand = 0;
  /** `geduld`: so lange auf eine Quelle warten, die sich noch nicht gemeldet hat (beim Start). */
  async waehle(id, modul = null, geduld = 0) {
    const lauf = ++this.#lauf, ende = Date.now() + geduld;
    let ding;
    for (;;) {
      [ding] = await this.dinge([id]);
      if (lauf !== this.#lauf) return false;   // inzwischen wurde etwas anderes gewählt
      if (ding || Date.now() >= ende || this.quelleVon(id)) break;   // ist die Quelle da und kennt es nicht, hilft Warten nicht
      await new Promise(ja => setTimeout(ja, 150));
    }
    if (!ding) { this.#sag('unbekannt', { id:String(id), modul }); return false; }
    this.wahl = id; this.stand++; this.#sag('gewaehlt', { id, ding, modul });
    return true;
  }
  /**
   * Fragt jede Ansicht, was sie von einem Ding zeigen kann. Der Reihe nach:
   * es selbst, was dasselbe ist (Verbindung „gleich“), was es betrifft (Verbindung „betrifft“), seine Unterteile, sein Oberbegriff,
   * der Oberbegriff von dem, was es betrifft, zuletzt das, was umgekehrt dieses Ding betrifft.
   * `bei(treffer)` bekommt Zwischenstände, `gilt()` bricht ab, sobald etwas anderes gewählt ist.
   */
  async ansichtenFuer(id, { bei = () => {}, gilt = () => true } = {}) {
    let offen = this.module.filter(m => m.kannst('kennt'));
    const treffer = [];
    const probiere = async (dinge, wie) => {
      if (!dinge.length || !offen.length || !gilt()) return;
      const erlaubt = new Set(dinge.map(d => d.id));
      await Promise.allSettled(offen.map(async m => {
        const ids = kennungen((await m.leitung.frage('kennt', { dinge }, 8000)).ids).filter(i => erlaubt.has(i));
        if (ids.length && gilt()) { treffer.push({ modul:m, ids, wie }); bei([...treffer]); }
      }));
      offen = offen.filter(m => !treffer.some(t => t.modul === m));
    };
    const [ding] = await this.dinge([id]); if (!ding) return [];
    await probiere([ding], 'genau');
    if (!offen.length || !gilt()) return treffer;
    const v = await this.verbindungen([id]), gleich = v.filter(v => v.art === 'gleich').map(v => v.von === id ? v.nach : v.von);
    await probiere(await this.dinge(gleich.slice(0, 50)), 'gleich');
    // nur vom Ding weg: Eine Krankheit zeigt ihr Organ, ein Organ aber nicht, was seine Krankheiten sonst noch betreffen
    const ziele = (v, von) => [...new Set(v.filter(v => v.art === 'betrifft' && von.includes(v.von)).map(v => v.nach))], betroffen = new Map();
    // höchstens drei Schritte weit: Ereignis → Krankheit → Organ
    for (let schritt = 0, neu = ziele(v, [id]); schritt < 3 && neu.length && offen.length && gilt(); schritt++) {
      const dinge = await this.dinge(neu.filter(i => i !== id && !betroffen.has(i)).slice(0, 50)); for (const d of dinge) betroffen.set(d.id, d);
      await probiere(dinge, 'betrifft'); if (!offen.length || !dinge.length) break;
      const von = dinge.map(d => d.id); neu = ziele(await this.verbindungen(von), von);
    }
    const unten = new Map();
    for (let stufe = [id]; offen.length && stufe.length && unten.size < 600 && gilt();) {
      const { dinge } = await this.teile({ ids:stufe }), neu = dinge.filter(d => d.id !== id && !unten.has(d.id));   // Ringe nicht endlos ablaufen
      for (const d of neu) unten.set(d.id, d);
      stufe = neu.filter(d => d.teile !== 0).map(d => d.id);
    }
    await probiere([...unten.values()], 'teile');
    const gesehen = new Set([id]);
    // Stufe für Stufe und für alle zugleich: So gewinnt das Nächstliegende, nicht die Spitze des Ersten
    // Das ganze Fachgebiet (ohne eigenen Oberbegriff) gilt nur unmittelbar darunter: Für ein Detail tief darin wäre es keine Antwort
    const hinauf = async (stufe, wie) => {
      for (let nah = true; offen.length && gilt(); nah = false) {
        const ober = [...new Set(stufe.map(d => d.teilVon))].filter(i => i && !gesehen.has(i)); if (!ober.length) return;
        ober.forEach(i => gesehen.add(i)); stufe = await this.dinge(ober); await probiere(stufe.filter(d => nah || d.teilVon), wie);
      }
    };
    await hinauf([ding], 'oberbegriff');
    await hinauf([...betroffen.values()], 'betrifft');
    // zuletzt andersherum: Die Krankheit zeigt das Ereignis, bei dem sie vorkam
    await probiere(offen.length && gilt() ? await this.dinge([...new Set(v.filter(v => v.art === 'betrifft' && v.nach === id).map(v => v.von))].slice(0, 50)) : [], 'vorkommen');
    return treffer;
  }
}
