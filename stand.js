// Speichern und Abgleichen für alle Apps (VERTRAG.md, „Speichern und Abgleichen“). Liegt nur hier, die Apps laden sie von /baukasten/:
//   als <script src="/baukasten/stand.js" data-app="cubeswap"> vor menue.js, so steht im Menü ⋯ „Auf allen Geräten“.
// Eine App speichert wie immer in localStorage. Was davon auf alle Geräte mitwandert und wie zwei Stände zusammenkommen,
// steht unten im Verzeichnis, nirgends sonst. Ändert sich etwas von außen, meldet das Fenster `hb-stand` ({ keys }):
// Die App liest dann neu, was sie davon im Arbeitsspeicher hält, sonst schreibt sie den alten Stand zurück.
// Ohne Konto: ein Code (hb:code) für alle Apps. Zum Server gehen nur unlesbare Daten
// (colab-knowledge-graph/learning-app/server/lernstand.mjs), eine Datei je App und eine für das, was alle teilen (`alle`).
(() => {
  if (window.hbStand) return;
  // Wie zwei Stände zusammenkommen:
  //   'wert'          ein Ganzes, das Neuere gilt        { wert:1, ohne:[…] }  ebenso, diese Felder allein zählen nicht als Änderung
  //   'je'            je Eigenschaft das Neuere           'menge'               Liste ohne Doppeltes: beides zusammen, Gelöschtes bleibt weg
  //   { liste:'id' }  Liste von Dingen mit Kennung        { feld:…, … }         nur diese Felder eines Gegenstands
  // `geraet`: bleibt auf diesem Gerät (mit * am Ende: alle, die so anfangen). Jeder Schlüssel einer App steht in einem von beiden.
  const APPS = {
    alle: { mit:{ 'hb:kartensets':'wert', 'hb:lernliste':'menge' }, geraet:['hb:code', 'hb:aussehen', 'hb:start', 'hb:stand:*', 'hb:zuletzt:*'] },
    baukasten: { mit:{ 'baukasten:gruppen':{ eigene:'menge', weg:'menge', namen:'je' }, 'baukasten:gleich':{ ja:'je', nein:'je' }, 'baukasten:ohneHand':'menge' },
      geraet:['baukasten:zuletzt', 'baukasten:fenster', 'baukasten:ansichten:*', 'baukasten:teiler'] },
    humanmed: { mit:{ 'humanmed-puzzle':{ wahl:'wert', 'stände':'je', weiter:'wert' } }, geraet:['humanmed-deckkraft'] },
    cubeswap: { mit:{ 'cubeswap-done':'menge', 'cubeswap-album':'je', 'cubeswap-best':'je', 'cubeswap-daily':'wert', 'cubeswap-save':{ wert:1, ohne:['elapsed'] }, 'cubeswap-looks':'je' },
      geraet:['cubeswap-ball', 'cubeswap-game', 'cubeswap-game-baukasten', 'cubeswap-view', 'cubeswap-see', 'cubeswap-sound', 'cubeswap-lang', 'cubeswap-tour', 'cubeswap-heavy', 'cubeswap-mode', 'cubeswap-size', 'cubeswap-relax', 'cubeswap-photo', 'cubeswap-look', 'cubeswap-parts-hard', 'cubeswap-parts-turnhint'] },
    radio: { mit:{ 'rtm-merk':{ liste:'id' }, 'rtm-hist':{ liste:'id' }, 'rtm-heard':'menge', 'rtm-favs':{ liste:'uuid' } },
      geraet:['rtm-last', 'rtm-vol', 'rtm-lang', 'rtm-dead', 'rtm-nocors2', 'rtm-globe', 'rtm-globe-dots', 'rtm-presets'] },
    fernseher: { mit:{ 'fernseher:eigen':'je', 'fernseher:design':'wert', 'fernseher:youtube':'wert' }, geraet:['fernseher:nurvideo', 'fernseher:filme', 'fernseher:behalten'] },
    chemie: { mit:{ 'chemie:netz':{ liste:'id' } }, geraet:['chemie:art', 'chemie:buchstaben', 'chemie:zuletzt'] },
    pathways: { mit:{ 'pathways:lernen':'je' }, geraet:['pathways:ebenen:*', 'pathways:eng'] },   // welche Ebenen der Gehirnkarte gerade an sind: Ansicht
    // Quran mischt ihren Lernstand selbst (koran-app/js/cloud.js), weil gemeinsam Gezähltes addiert und Gelesenes Vers für Vers
    // zusammenkommt. Kennung und Schlüssel sind dieselben wie bei ihrem früheren „Online speichern“, alte Codes gelten weiter
    koran: { mit:{}, geraet:['quran-app/*', 'koran-dl-pending'], eigen:'koran' },
    globus: { mit:{}, geraet:['sprache', 'name'] },
    sternwarte: { mit:{}, geraet:['sternwarte-ort', 'sternwarte-iss', 'sternwarte-wecker', 'sternwarte-melden'] },
    // Die Flashcards speichert in IndexedDB, darum mischt sie ihren Stand selbst (hbStand.quelle). Code, Server, Verschlüsselung,
    // Live und Fenster sind dieselben. `eigen`: Name ihrer Datei beim Server, `auch`: was sie dort sonst noch ablegt
    lernapp: { mit:{}, geraet:['wg_*'], eigen:'lernapp', auch:['lernapp-share:'] },
  };

  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CODE = 'hb:code', ALT = 200 * 864e5;
  const server = () => window.HB_SERVER || 'https://insel.tsoo.de/api/lernstand';
  const skript = document.currentScript, app = skript?.dataset.app || '', drin = window.parent !== window;
  const namen = ['alle', app].filter(n => APPS[n] && Object.keys(APPS[n].mit).length);
  const lade = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const setze = (k, w) => { try { w == null ? localStorage.removeItem(k) : localStorage.setItem(k, w); return true; } catch { return false; } };
  const json = t => { try { return JSON.parse(t); } catch { return undefined; } };
  const fest = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
  const summe = x => { let h = 2166136261; const t = fest(x); for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return t.length.toString(36) + '.' + (h >>> 0).toString(36); };
  const dings = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const felder = a => typeof a === 'object' && !a.liste && !a.wert;

  // ---------- Stand <-> einzelne Einträge ----------
  // Ein Eintrag: Weg (Schlüssel, Feld, …) -> Wert. Jeder trägt seine eigene Uhrzeit, so gehen zwei Änderungen nie gegeneinander verloren.
  function zerlege(art, x, weg, aus) {
    if (x === undefined || x === null) return;
    if (art === 'wert' || art.wert) aus.set(JSON.stringify(weg), x);
    else if (art === 'je') for (const [k, v] of Object.entries(dings(x))) aus.set(JSON.stringify([...weg, k]), v);
    else if (art === 'menge') for (const v of Array.isArray(x) ? x : []) aus.set(JSON.stringify([...weg, JSON.stringify(v)]), 1);
    else if (art.liste) for (const v of Array.isArray(x) ? x : []) { if (v?.[art.liste] != null) aus.set(JSON.stringify([...weg, String(v[art.liste])]), v); }
    else for (const [f, a] of Object.entries(art)) zerlege(a, dings(x)[f], [...weg, f], aus);
  }
  function baue(art, alt, weg, da) {
    const eins = JSON.stringify(weg), unter = () => { const vorn = eins.slice(0, -1) + ',', l = []; for (const [k, v] of da) if (k.startsWith(vorn)) l.push([JSON.parse(k).at(-1), v]); return l; };
    if (art === 'wert' || art.wert) return da.get(eins);
    if (art === 'je') {
      const m = new Map(unter()), l = Object.keys(dings(alt)).filter(k => m.has(k)).map(k => [k, m.get(k)]);
      return Object.fromEntries([...l, ...[...m].filter(([k]) => !(k in dings(alt)))]);
    }
    if (art === 'menge' || art.liste) {   // Reihenfolge wie hier, Neues von anderswo nach vorn (die Listen haben das Neueste oben)
      const kennung = v => art.liste ? String(v?.[art.liste]) : JSON.stringify(v), m = new Map(unter()), hier = Array.isArray(alt) ? alt : [], schon = new Set(hier.map(kennung));
      const wert = (k, v) => art.liste ? v : json(k);
      return [...[...m].filter(([k]) => !schon.has(k)).map(([k, v]) => wert(k, v)), ...hier.filter(v => m.has(kennung(v))).map(v => wert(kennung(v), m.get(kennung(v))))];
    }
    const aus = { ...dings(alt) };
    for (const [f, a] of Object.entries(art)) { const v = baue(a, aus[f], [...weg, f], da); if (v === undefined) delete aus[f]; else aus[f] = v; }
    return aus;
  }
  const kennt = (mit, weg) => { let a = mit[weg[0]]; let i = 1; while (a && felder(a)) a = a[weg[i++]]; return !!a; };
  const wertVon = (art, roh) => roh === null ? undefined : art === 'wert' ? roh : json(roh);
  const rohVon = (art, x) => x === undefined ? null : art === 'wert' ? x : JSON.stringify(x);
  const abdruck = (name, k, v) => { const art = APPS[name].mit[JSON.parse(k)[0]]; if (art?.ohne && v && typeof v === 'object') v = Object.fromEntries(Object.entries(v).filter(([f]) => !art.ohne.includes(f))); return summe(v); };

  // Was auf diesem Gerät liegt, mit den gemerkten Uhrzeiten (hb:stand:<App>: { c: abgeglichen mit, e: { Weg: [Zeit, Abdruck] | [Zeit] gelöscht } })
  function sieh(name) {
    const merk = json(lade('hb:stand:' + name)), erst = !merk?.e, s = { c:merk?.c ?? '', e:merk?.e ?? {} }, da = new Map(), unklar = new Set();
    for (const [key, art] of Object.entries(APPS[name].mit)) { const roh = lade(key), x = wertVon(art, roh); if (roh !== null && x === undefined) unklar.add(key); else zerlege(art, x, [key], da); }
    let neu = false; const jetzt = erst ? 0 : Date.now();
    for (const [k, v] of da) { const h = abdruck(name, k, v); if (s.e[k]?.[1] !== h) { s.e[k] = [jetzt, h]; neu = true; } }
    for (const [k, v] of Object.entries(s.e)) {
      const weg = JSON.parse(k);
      if (v.length > 1 && !da.has(k) && !unklar.has(weg[0]) && kennt(APPS[name].mit, weg)) { s.e[k] = [Date.now()]; neu = true; }
      else if (v.length === 1 && Date.now() - v[0] > ALT) delete s.e[k];
    }
    if (neu || erst) setze('hb:stand:' + name, JSON.stringify(s));
    return { s, da, neu:neu && !erst };
  }
  /** Fremden Stand mit dem eigenen zusammenführen, das Ergebnis speichern. Gibt den Stand zum Hochladen. */
  function fuege(name, fremd, id) {
    const { s, da } = sieh(name), mit = APPS[name].mit, erstes = s.c !== id;   // zum ersten Mal mit diesem Code: was dort liegt, geht vor
    const holen = new Set();
    for (const [k, r] of Object.entries(fremd)) {
      const weg = JSON.parse(k); if (!kennt(mit, weg)) continue;
      const h = s.e[k], lebt = r.length > 1;
      const gilt = !h ? true : erstes ? lebt || h.length === 1 : r[0] > h[0] || r[0] === h[0] && lebt && h[1] !== abdruck(name, k, r[1]);
      if (!gilt) continue;
      if (lebt) { da.set(k, r[1]); s.e[k] = [r[0], abdruck(name, k, r[1])]; } else { da.delete(k); s.e[k] = [r[0]]; }
      holen.add(weg[0]);
    }
    const keys = [];
    for (const key of holen) {
      const art = mit[key], roh = lade(key), alt = wertVon(art, roh), x = baue(art, alt, [key], da), leer = x !== null && typeof x === 'object' && !Object.keys(x).length;
      if (roh === null && leer || fest(alt) === fest(x)) continue;
      if (!setze(key, rohVon(art, x))) throw Error('speicher voll');
      keys.push(key);
    }
    setze('hb:stand:' + name, JSON.stringify(s));
    const oben = { ...fremd };
    for (const [k, v] of Object.entries(s.e)) if (v.length === 1) oben[k] = v; else if (da.has(k)) oben[k] = [v[0], da.get(k)];
    if (keys.length) melde(keys);
    return oben;
  }
  const melde = keys => { gesehen.clear(); dispatchEvent(new CustomEvent('hb-stand', { detail:{ keys } })); };

  // ---------- Verschlüsselt zum Server ----------
  const lies = t => { const c = String(t ?? '').toUpperCase().replace(/[\s-]/g, ''); return c.length === 16 && [...c].every(x => ABC.includes(x)) ? c : ''; };
  const code = () => lies(lade(CODE)), zeige = c => c.match(/.{4}/g)?.join('-') ?? '';
  const sha = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
  const durch = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
  const stamm = name => APPS[name].eigen ?? 'hb-stand-' + name;
  const hex = async t => [...await sha(t)].map(b => b.toString(16).padStart(2, '0')).join('');
  const kennung = (name, c) => hex(`${stamm(name)}-id:${c}`);
  const schluessel = async (name, c) => crypto.subtle.importKey('raw', await sha(`${stamm(name)}-key:${c}`), 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function hole(pfad, o = {}, frist = 20000) {
    const a = new AbortController(), t = setTimeout(() => a.abort(), frist);
    try { return await fetch(server() + '/' + pfad, { ...o, signal:a.signal, credentials:'omit', referrerPolicy:'no-referrer' }); } finally { clearTimeout(t); }
  }
  async function auf(name, c, u) {
    const b = new Uint8Array(await crypto.subtle.decrypt({ name:'AES-GCM', iv:u.slice(1, 13) }, await schluessel(name, c), u.slice(13)));
    return JSON.parse(new TextDecoder().decode(u[0] ? await durch(b, new DecompressionStream('gzip')) : b));
  }
  async function zu(name, c, daten) {
    const b = await durch(new TextEncoder().encode(JSON.stringify(daten)), new CompressionStream('gzip')), iv = crypto.getRandomValues(new Uint8Array(12));
    const d = new Uint8Array(await crypto.subtle.encrypt({ name:'AES-GCM', iv }, await schluessel(name, c), b)), u = new Uint8Array(13 + d.length);
    u[0] = 1; u.set(iv, 1); u.set(d, 13); return u;
  }

  // ---------- Ablauf ----------
  const laeuft = new Map(), nochmal = new Set(), uhr = new Map(), fassung = new Map(), zuletzt = new Map(), fehler = new Set(), gesehen = new Map();
  const quellen = new Map(), zuGross = new Set();
  let abgeglichen = 0;
  const status = () => ({ code:code(), zustand:!code() ? 'aus' : zuGross.size ? 'gross' : fehler.size ? 'fehler' : laeuft.size || uhr.size ? 'laeuft' : 'gleich', zeit:abgeglichen });
  const neuerStatus = () => dispatchEvent(new CustomEvent('hb-stand-status', { detail:status() }));
  // Eine App mit eigenem Speicher: Sie mischt, hier laufen Holen, Entschlüsseln, Speichern und das Wiederholen bei Gleichzeitigkeit
  async function einmalEigen(name, q, c) {
    const id = await kennung(name, c);
    for (let i = 0; i < 4; i++) {
      if (q.gesperrt?.()) return false;
      const stand = q.fassung(c), g = await hole(id, { headers:stand ? { 'x-version':stand } : {} });
      if (!g.ok && g.status !== 404) throw Error('http ' + g.status);
      const ver = g.status === 404 ? 'new' : g.headers.get('x-version');
      const fern = g.status === 200 ? await auf(name, c, new Uint8Array(await g.arrayBuffer())) : g.status === 404 ? null : undefined;   // undefined: unverändert
      if (code() !== c) return false;
      const r = await q.mische(fern, c); if (!r) return false;
      if (r.hoch === null) { fassung.set(name, ver); await r.fertig(ver); return true; }
      const u = await zu(name, c, r.hoch); if (u.length > 4e6) throw Error('zu gross');
      if (code() !== c) return false;
      const p = await hole(id, { method:'PUT', headers:{ 'x-version':ver }, body:u });
      zuletzt.set(name, Date.now());
      if (p.ok) { const neu = p.headers.get('x-version'); fassung.set(name, neu); await r.fertig(neu); return true; }
      if (p.status !== 409) throw Error('http ' + p.status);
    }
    throw Error('belegt');
  }
  async function einmal(name) {
    const c = code(); if (!c) return false;
    if (APPS[name].eigen) { const q = quellen.get(name); return q ? einmalEigen(name, q, c) : false; }
    const id = await kennung(name, c);
    for (let i = 0; i < 4; i++) {
      const g = await hole(id); if (!g.ok && g.status !== 404) throw Error('http ' + g.status);
      const ver = g.ok ? g.headers.get('x-version') : 'new';
      const fremd = g.ok ? (await auf(name, c, new Uint8Array(await g.arrayBuffer()))).e ?? {} : {};
      if (code() !== c) return false;
      const oben = fuege(name, fremd, id.slice(0, 16));
      const merk = () => { const s = json(lade('hb:stand:' + name)); s.c = id.slice(0, 16); setze('hb:stand:' + name, JSON.stringify(s)); };
      if (fest(oben) === fest(fremd) || !g.ok && !Object.keys(oben).length) { fassung.set(name, ver); merk(); return true; }
      const p = await hole(id, { method:'PUT', headers:{ 'x-version':ver }, body:await zu(name, c, { e:oben }) });
      zuletzt.set(name, Date.now());
      if (p.ok) { fassung.set(name, p.headers.get('x-version')); merk(); return true; }
      if (p.status !== 409) throw Error('http ' + p.status);
    }
    throw Error('belegt');
  }
  function gleiche(name) {
    clearTimeout(uhr.get(name)); uhr.delete(name);
    if (laeuft.has(name)) { nochmal.add(name); return laeuft.get(name); }
    const p = einmal(name).then(ok => { fehler.delete(name); zuGross.delete(name); if (ok) abgeglichen = Date.now(); return ok; }, f => { console.warn('stand', name, f); fehler.add(name); if (f.message === 'zu gross') zuGross.add(name); return false; })
      .finally(() => { laeuft.delete(name); if (nochmal.delete(name)) bald(name); neuerStatus(); });
    laeuft.set(name, p); neuerStatus(); return p;
  }
  const alles = () => code() ? Promise.all(namen.map(gleiche)).then(l => l.every(Boolean)) : Promise.resolve(false);
  // Gesammelt hochladen, höchstens alle 4 Sekunden, auch wenn eine App laufend speichert
  function bald(name) { if (live() && code() && !uhr.has(name)) { uhr.set(name, setTimeout(() => gleiche(name), Math.max(800, (zuletzt.get(name) ?? 0) + 4000 - Date.now()))); neuerStatus(); } }
  function pruefe() {
    for (const name of namen) {
      let anders = false;
      for (const key of Object.keys(APPS[name].mit)) { const roh = lade(key); if (!gesehen.has(key) || gesehen.get(key) !== roh) { gesehen.set(key, roh); anders = true; } }
      if (anders && sieh(name).neu) bald(name);
    }
  }
  // Live: Die sichtbare App wartet beim Server, bis ein anderes Gerät etwas speichert. Was alle teilen, holt in der Console nur das äußere Fenster.
  const warte = ms => new Promise(ja => setTimeout(ja, ms)), wartet = new Set();
  const sichtbar = () => document.visibilityState === 'visible';
  const live = () => window.HB_LIVE !== false;   // Prüfungen stellen ihn ab und gleichen von Hand ab
  async function lausche(name) {
    if (wartet.has(name) || drin && name === 'alle' && app !== 'alle') return;
    wartet.add(name);
    try {
      while (live() && code() && sichtbar()) {
        if (quellen.get(name)?.faellig?.()) await gleiche(name);
        const v = fassung.get(name);
        if (!v || v === 'new' || fehler.has(name) || navigator.onLine === false) { await warte(20000); if (code() && sichtbar()) await gleiche(name); continue; }
        let gehalten = false, jetzt = '';
        try { const g = await hole(await kennung(name, code()) + '?wait=25', { headers:{ 'x-version':v } }, 40000); gehalten = !!g.headers.get('x-wait'); jetzt = g.ok ? g.headers.get('x-version') : ''; }
        catch { await warte(5000); continue; }
        if (jetzt && jetzt !== v) { await gleiche(name); if (fassung.get(name) !== jetzt) await warte(3000); }
        else if (!gehalten) await warte(15000);
      }
    } finally { wartet.delete(name); }
  }
  const los = () => { if (code()) alles().then(() => namen.forEach(lausche)); };
  const vergiss = () => { fassung.clear(); fehler.clear(); zuGross.clear(); };
  /** Alles löschen, was unter diesem Code beim Server liegt, von allen Apps. Auf den Geräten bleibt alles. */
  async function loesche() {
    const c = code(); if (!c) return;
    await Promise.all(laeuft.values());
    const weg = async pfad => { const g = await hole(pfad, { method:'DELETE' }); if (!g.ok && g.status !== 404) throw Error('http ' + g.status); };
    for (const [name, a] of Object.entries(APPS)) {
      for (const vorn of a.auch ?? []) await weg('bilder/' + await hex(vorn + c));
      if (a.eigen || Object.keys(a.mit).length) await weg(await kennung(name, c));
    }
    window.hbStand.abmelden();
  }

  function qrBits(text){
    const by=[...new TextEncoder().encode(text)],CAP=[19,34,55,80,108],EC=[7,10,15,20,26],v=CAP.findIndex(c=>by.length+2<=c)+1;if(!v)return null;
    const n=17+4*v,cap=CAP[v-1],ec=EC[v-1],bits=[],add=(x,l)=>{for(let i=l-1;i>=0;i--)bits.push(x>>i&1)};
    add(4,4);add(by.length,8);by.forEach(b=>add(b,8));add(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
    const d=[];for(let i=0;i<bits.length;i+=8)d.push(parseInt(bits.slice(i,i+8).join(''),2));for(let i=0;d.length<cap;i++)d.push(i%2?17:236);
    const ex=[],lg=[];for(let i=0,x=1;i<255;i++){ex[i]=x;lg[x]=i;x<<=1;if(x>255)x^=285}
    const mul=(a,b)=>a&&b?ex[(lg[a]+lg[b])%255]:0;let g=[1];
    for(let i=0;i<ec;i++){const t=[...g,0];g.forEach((c,j)=>t[j+1]^=mul(c,ex[i]));g=t}
    const rem=[...d,...Array(ec).fill(0)];for(let i=0;i<cap;i++){const c=rem[i];if(c)g.forEach((y,j)=>rem[i+j]^=mul(y,c))}
    const all=[...d,...rem.slice(cap)],m=[...Array(n)].map(()=>Array(n).fill(null)),fix=[...Array(n)].map(()=>Array(n).fill(false)),set=(y,x,b)=>{if(y>=0&&x>=0&&y<n&&x<n){m[y][x]=b?1:0;fix[y][x]=true}};
    [[3,3],[3,n-4],[n-4,3]].forEach(([y,x])=>{for(let a=-4;a<5;a++)for(let b=-4;b<5;b++){const k=Math.max(Math.abs(a),Math.abs(b));set(y+a,x+b,k!==2&&k!==4)}});
    if(v>1)for(let a=-2;a<3;a++)for(let b=-2;b<3;b++)set(n-7+a,n-7+b,Math.max(Math.abs(a),Math.abs(b))!==1);
    for(let i=8;i<n-8;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
    const fmt=k=>{let q=(1<<3|k)<<10,w=q;for(let i=14;i>9;i--)if(w>>i&1)w^=0x537<<(i-10);q=(q|w)^0x5412;const b=i=>q>>i&1;
      for(let i=0;i<6;i++)set(i,8,b(i));set(7,8,b(6));set(8,8,b(7));set(8,7,b(8));for(let i=9;i<15;i++)set(8,14-i,b(i));
      for(let i=0;i<8;i++)set(8,n-1-i,b(i));for(let i=8;i<15;i++)set(n-15+i,8,b(i));set(n-8,8,1)};
    fmt(0);
    let i=0,up=true;for(let x=n-1;x>0;x-=2){if(x===6)x--;for(let k=0;k<n;k++){const y=up?n-1-k:k;for(const c of[x,x-1])if(!fix[y][c]){m[y][c]=i<all.length*8?all[i>>3]>>(7-i%8)&1:0;i++}}up=!up}
    const MASK=[(y,x)=>(y+x)%2,y=>y%2,(y,x)=>x%3,(y,x)=>(y+x)%3,(y,x)=>((y>>1)+Math.floor(x/3))%2,(y,x)=>y*x%2+y*x%3,(y,x)=>(y*x%2+y*x%3)%2,(y,x)=>((y+x)%2+y*x%3)%2];
    const bad=q=>{let p=0;const T=q[0].map((_,x)=>q.map(l=>l[x]));for(const l of[...q,...T]){const t=l.join('');(t.match(/0{5,}|1{5,}/g)||[]).forEach(z=>p+=z.length-2);p+=40*((t.match(/(?=00001011101|10111010000)/g)||[]).length)}
      for(let y=1;y<n;y++)for(let x=1;x<n;x++)if(q[y][x]===q[y-1][x]&&q[y][x]===q[y][x-1]&&q[y][x]===q[y-1][x-1])p+=3;
      return p+10*Math.floor(Math.abs(q.flat().filter(Boolean).length/n/n*20-10))};
    const base=m.map(l=>[...l]);let best=null,min=1/0;
    MASK.forEach((f,k)=>{fmt(k);const q=m.map((l,y)=>l.map((b,x)=>fix[y][x]?b:base[y][x]^(f(y,x)?0:1))),p=bad(q);if(p<min){min=p;best=q}});
    return best;
  }
  /* always dark on white, also in the dark design: cameras need it */
  const qrSvg = (text, label) => { const q = qrBits(text); if (!q) return ''; const n = q.length + 8; return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="${label}" shape-rendering="crispEdges" style="display:block;width:min(220px,70%);height:auto;aspect-ratio:1;flex:none;margin:8px auto;background:#fff;border-radius:8px"><path fill="#000" d="${q.map((l, y) => l.map((b, x) => b ? `M${x + 4} ${y + 4}h1v1h-1z` : '').join('')).join('')}"/></svg>`; };

  // ---------- Fenster „Auf allen Geräten“ (Menü ⋯, Knopf in menue.js) ----------
  const STIL = `dialog.hb-stand{box-sizing:border-box;width:min(400px,calc(100vw - 20px));max-height:calc(100dvh - 24px);overflow:auto;padding:12px 16px 18px;border:1px solid #ffffff2e;border-radius:12px;background:#141c31;color:#eef2fb;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center;box-shadow:0 14px 50px #000a}
dialog.hb-stand::backdrop{background:#05080fb0}
dialog.hb-stand .hb-kopf{text-align:left;margin-bottom:6px}dialog.hb-stand p{margin:8px 0}dialog.hb-stand .hb-leise{font-size:13px;opacity:.75}
dialog.hb-stand .hb-k{margin:8px 0 0!important}dialog.hb-stand .hb-haupt{background:#7aa2ff!important;border-color:#7aa2ff!important;color:#0b1020!important;font-weight:700!important}
dialog.hb-stand .hb-zustand{display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600}
dialog.hb-stand .hb-code{font:700 20px/1.3 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.04em;user-select:all;-webkit-user-select:all}
dialog.hb-stand input{box-sizing:border-box;width:100%;min-height:48px;margin:8px 0 0;padding:0 12px;border:1px solid #ffffff40;border-radius:8px;background:transparent;color:inherit;font:600 17px ui-monospace,Menlo,Consolas,monospace;text-align:center;text-transform:uppercase;user-select:text;-webkit-user-select:text}
dialog.hb-stand input::placeholder{color:inherit;opacity:.4}
html[data-theme=light] dialog.hb-stand{background:#fff;color:#1b2234;border-color:#c6cfe2;box-shadow:0 14px 50px #1b223440}
html[data-theme=light] dialog.hb-stand input{border-color:#c6cfe2}
html[data-theme=light] dialog.hb-stand .hb-haupt{background:#2f5fd0!important;border-color:#2f5fd0!important;color:#fff!important}`;
  const ZEICHEN = { gleich:'haken', laeuft:'erneuern', fehler:'warnung', gross:'warnung' };
  const WORTE = {
    de: { titel:'Auf allen Geräten', zu:'Schließen', gleich:'Alles ist abgeglichen', laeuft:'Gleiche ab …', fehler:'Server gerade nicht erreichbar. Wird nachgeholt.', gross:'Zu viel, um es online zu speichern. Bitte als Datei sichern.',
      qr:'QR-Code zum Verbinden eines weiteren Geräts', frage:'Dieses Gerät mit dem Code verbinden?', ersetzt:'Hier ist schon ein anderer Code verbunden. Er wird dadurch ersetzt.', bleibt:'Was auf diesem Gerät schon gespeichert ist, bleibt und kommt dazu.',
      verbinden:'Verbinden', abbrechen:'Abbrechen', fremd:'Code vom anderen Gerät', falsch:'Ein Code hat 16 Zeichen (nie O, I, 0 oder 1).',
      was:'Ein Code verbindet deine Geräte: Lernstände, Spielstände, Listen und Gemerktes sind dann überall gleich, in allen Apps. Ohne Konto, verschlüsselt.', neu:'Neuen Code erstellen', oder:'Oder den Code von einem anderen Gerät eingeben:',
      scan:'Mit dem anderen Gerät scannen oder dort diesen Code eingeben:', kopiere:'Code kopieren', kopiert:'Code kopiert', link:'Link kopieren', linkKopiert:'Link kopiert', ging:'Kopieren ging nicht. Bitte von Hand markieren.',
      ab:'Auf diesem Gerät abmelden', loesche:'Online-Kopie löschen', sicher:'Alles löschen, was unter diesem Code online liegt, von allen Apps? Auf diesem Gerät bleibt alles. Andere Geräte mit dem Code würden die Kopie neu anlegen.', ja:'Ja, löschen', nein:'Ging gerade nicht. Bitte später noch einmal.',
      wer:'Wer den Code kennt, sieht deinen Stand. Abmelden gilt für alle Apps hier, deine Sachen bleiben auf dem Gerät.' },
    en: { titel:'On all devices', zu:'Close', gleich:'Everything is up to date', laeuft:'Syncing …', fehler:'Server not reachable right now. Will be caught up.', gross:'Too much to save online. Please back up to a file.',
      qr:'QR code to connect another device', frage:'Connect this device with the code?', ersetzt:'Another code is connected here. It will be replaced.', bleibt:'What is already saved on this device stays and is added.',
      verbinden:'Connect', abbrechen:'Cancel', fremd:'Code from the other device', falsch:'A code has 16 characters (never O, I, 0 or 1).',
      was:'One code connects your devices: progress, games, lists and saved things are then the same everywhere, in all apps. No account, encrypted.', neu:'Create a new code', oder:'Or enter the code from another device:',
      scan:'Scan with the other device or enter this code there:', kopiere:'Copy code', kopiert:'Code copied', link:'Copy link', linkKopiert:'Link copied', ging:'Copying did not work. Please select it by hand.',
      ab:'Disconnect this device', loesche:'Delete online copy', sicher:'Delete everything saved online under this code, from all apps? Everything stays on this device. Other devices with the code would create the copy again.', ja:'Yes, delete', nein:'Not possible right now. Please try again later.',
      wer:'Whoever knows the code sees your data. Disconnecting applies to all apps here, your things stay on the device.' } };
  const worte = () => WORTE[document.documentElement.lang.startsWith('en') ? 'en' : 'de'];
  let blatt = null;
  const link = () => location.origin + location.pathname.replace(/index\.html$/, '') + location.search + '#code=' + code();
  function el(art, merkmale = {}, ...kinder) { const x = Object.assign(document.createElement(art), merkmale); x.append(...kinder.filter(Boolean)); return x; }
  const taste = (text, tu, klasse = '') => el('button', { type:'button', className:'hb-k ' + klasse, onclick:tu }, text);
  function male(vorschlag) {
    const w = worte(), c = code(), inhalt = blatt.querySelector('.hb-inhalt'), melde = el('p', { className:'hb-leise hb-melde' }); melde.setAttribute('role', 'status');
    const kopiere = (text, was) => navigator.clipboard.writeText(text).then(() => melde.textContent = was, () => melde.textContent = w.ging);
    blatt.querySelector('.hb-titel').textContent = w.titel; blatt.querySelector('.hb-zu').ariaLabel = w.zu; blatt.setAttribute('aria-label', w.titel);
    blatt.dataset.code = c; blatt.dataset.vorschlag = vorschlag ?? '';
    if (vorschlag && vorschlag !== c) return inhalt.replaceChildren(
      el('p', {}, w.frage), el('p', { className:'hb-code', textContent:zeige(vorschlag) }),
      el('p', { className:'hb-leise', textContent:c ? w.ersetzt : w.bleibt }),
      taste(w.verbinden, () => { window.hbStand.verbinde(vorschlag); male(); }, 'hb-haupt'), taste(w.abbrechen, () => blatt.close()));
    if (!c) {
      const feld = el('input', { placeholder:'ABCD-EFGH-JKLM-NPQR', autocomplete:'off', spellcheck:false, maxLength:23 }); feld.setAttribute('aria-label', w.fremd); feld.setAttribute('autocapitalize', 'characters');
      const an = () => { const n = lies(feld.value); if (!n) { melde.textContent = w.falsch; return; } window.hbStand.verbinde(n); male(); };
      feld.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); an(); } };
      return inhalt.replaceChildren(el('p', {}, w.was), taste(w.neu, () => { window.hbStand.verbinde(window.hbStand.neu()); male(); }, 'hb-haupt'),
        el('p', { className:'hb-leise', textContent:w.oder }), feld, taste(w.verbinden, an), melde);
    }
    const qr = el('div'); qr.innerHTML = qrSvg(link(), w.qr);
    const loeschen = taste(w.loesche, () => inhalt.replaceChildren(el('p', {}, w.sicher),
      taste(w.ja, async () => { try { await loesche(); male(); } catch { inhalt.append(el('p', { className:'hb-leise', textContent:w.nein })); } }), taste(w.abbrechen, () => male(), 'hb-haupt')));
    inhalt.replaceChildren(el('p', { className:'hb-zustand' }), qr, el('p', { className:'hb-leise', textContent:w.scan }), el('p', { className:'hb-code', textContent:zeige(c) }),
      taste(w.kopiere, () => kopiere(zeige(c), w.kopiert)), taste(w.link, () => kopiere(link(), w.linkKopiert)),
      taste(w.ab, () => { window.hbStand.abmelden(); male(); }), loeschen, melde, el('p', { className:'hb-leise', textContent:w.wer }));
    maleZustand();
  }
  function maleZustand() {
    const p = blatt?.querySelector('.hb-zustand'), z = status().zustand;
    if (p && ZEICHEN[z]) { p.innerHTML = window.hbZ?.(ZEICHEN[z]) ?? ''; p.append(worte()[z]); }
  }
  function oeffne(vorschlag) {
    if (!blatt) {
      document.head.append(el('style', { textContent:STIL }));
      blatt = el('dialog', { className:'hb-stand' }, el('div', { className:'hb-kopf' }, el('b', { className:'hb-titel', textContent:'Auf allen Geräten' }), el('button', { type:'button', className:'hb-zu', textContent:'✕', ariaLabel:'Schließen', onclick:() => blatt.close() })), el('div', { className:'hb-inhalt' }));
      blatt.setAttribute('aria-label', 'Auf allen Geräten');
      blatt.addEventListener('click', e => { if (e.target === blatt && e.offsetY < 0) blatt.close(); });
      for (const art of ['keydown', 'keyup']) blatt.addEventListener(art, e => e.stopPropagation());   // die Tasten der App gelten hier nicht
      document.body.append(blatt);
    }
    male(lies(vorschlag)); if (!blatt.open) blatt.showModal();
    if (code()) alles();
  }
  addEventListener('hb-stand-status', () => { if (!blatt?.open) return; if (blatt.dataset.code !== code()) male(); else maleZustand(); });
  // Ein Link oder QR-Code mit #code=… fragt, ob dieses Gerät verbunden werden soll. Der Code verschwindet sofort aus der Adresse.
  function ausAdresse() {
    const m = /^#code=([A-Z0-9-]{16,19})$/i.exec(location.hash); if (!m) return;
    history.replaceState(history.state, '', location.pathname + location.search);
    const c = lies(m[1]); if (!c) return;
    const zeig = () => oeffne(c); if (document.body) zeig(); else addEventListener('DOMContentLoaded', zeig);
  }

  window.hbStand = {
    oeffne, link,
    APPS, app, lies, code, zeige, status, loesche,
    /** Für eine App mit eigenem Speicher (APPS `eigen`): { fassung(code), mische(fern, code) -> { hoch, fertig(version) }, gesperrt?(), faellig?() }.
        fern: was beim Server liegt, null = noch nichts, undefined = unverändert. hoch: null = nichts hochzuladen. */
    quelle(name, q) { if (!APPS[name]?.eigen) return; quellen.set(name, q); if (!namen.includes(name)) namen.push(name); if (code()) gleiche(name).then(() => lausche(name)); },
    geaendert:bald,
    neu:() => [...crypto.getRandomValues(new Uint8Array(16))].map(b => ABC[b & 31]).join(''),
    async verbinde(c) { setze(CODE, lies(c)); vergiss(); neuerStatus(); const ok = await alles(); namen.forEach(lausche); return ok; },
    abmelden() { setze(CODE, ''); vergiss(); neuerStatus(); },
    gleiche:() => code() ? alles() : Promise.resolve(false),
  };

  if (typeof document === 'undefined') return;
  if (!drin) { ausAdresse(); addEventListener('hashchange', ausAdresse); }
  if (!namen.length && !APPS[app]?.eigen) return;
  pruefe();
  setInterval(() => { if (sichtbar()) pruefe(); }, 1500);
  addEventListener('online', los);
  addEventListener('pagehide', () => { pruefe(); for (const n of [...uhr.keys()]) gleiche(n); });
  document.addEventListener('visibilitychange', () => { pruefe(); if (sichtbar()) los(); else for (const n of [...uhr.keys()]) gleiche(n); });
  addEventListener('storage', e => {
    if (e.key === CODE) { fassung.clear(); neuerStatus(); los(); }
    else if (namen.some(n => e.key in APPS[n].mit)) melde([e.key]);   // ein anderes Fenster derselben Adresse hat gespeichert
  });
  // Erst wenn die App steht, damit sie `hb-stand` schon hört
  if (document.readyState === 'complete') los(); else addEventListener('load', los);
})();
