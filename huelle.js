// Die Oberfläche: Startseite, Suche, Pfad, Ansichten, Karte, Bausteine. Kennt kein Fachgebiet.
import { Huelle } from './kern.js';
import { h, zeig, letzte } from './ansicht.js';
import { bereich } from './mitnehmen.js';
const $ = id => document.getElementById(id), json = async p => (await fetch(new URL(p, import.meta.url))).json();
const merkeDir = { lies:k => { try { return JSON.parse(localStorage.getItem('baukasten:' + k)); } catch { return null; } },
  schreib:(k, w) => { try { w == null ? localStorage.removeItem('baukasten:' + k) : localStorage.setItem('baukasten:' + k, JSON.stringify(w)); return true; } catch { return false; } } };
let uhr; function sag(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(uhr); uhr = setTimeout(() => e.hidden = true, 5000); }

const [katalog, apps, gruppen] = await Promise.all(['katalog.json', 'apps.json', 'gruppen.json'].map(json));
const adresse = new URLSearchParams(location.search), einzeln = adresse.getAll('module'), app = einzeln.length
  ? { id:null, name:'Einzelner Baustein', text:'Dieser Baustein läuft hier allein.', module:[...einzeln.map(a => ({ adresse:a })), ...katalog.filter(k => k.art === 'ansicht' && !k.einstellungen).map(k => k.id)] }
  : apps.find(a => a.id === adresse.get('app'));

if (app) starteApp(); else {
  $('start').hidden = false;
  const steine = l => h('ul', null, l.map(a => h('li', null, h('a.stein' + (a.hell ? '.hell' : ''), { href:'?app=' + a.id, style:`--s:${/^#\w{6}$/.test(a.farbe) ? a.farbe : '#1f5fbf'}` }, a.beispiel && h('span.marke', null, 'Beispiel'), h('h2', null, a.name), h('p', null, a.text)))));
  $('start').append(h('h1', null, 'Baukasten'), h('p', null, 'Inhalte auf der einen Seite, Ansichten auf der anderen. Jede App ist nur eine Auswahl von Bausteinen, die du ändern kannst.'),
    steine(apps.filter(a => !a.beispiel)), h('section', { id:'beispiele' }, h('h2', null, 'Beispiele'), h('p', null, 'Nur zum Ausprobieren. Sie zeigen, was sich alles zusammenstecken lässt.'), steine(apps.filter(a => a.beispiel))), bereich(katalog) ?? '');
}

function starteApp() {
  $('app').hidden = false; document.title = app.name + ' · Baukasten';
  const huelle = new Huelle(), buehne = $('buehne'), neueWahl = letzte(), neueSuche = letzte();
  let ding = null, ahnen = [], treffer = [], wertFelder = new Map(), beobachtet = null, sichten = '';
  const wege = id => '#' + encodeURIComponent(id).replaceAll('%2F', '/'), ausAdresse = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };
  const waehle = (id, geduld) => huelle.waehle(id, null, geduld);

  // ---------- Bausteine einstecken ----------
  const ablage = app.id && 'app:' + app.id;
  let teile = (ablage && merkeDir.lies(ablage)) ?? app.module;
  const steckt = new Map();   // Eintrag → Modul
  function stecke(t) {
    const k = typeof t === 'string' ? katalog.find(k => k.id === t) : null;
    if (typeof t === 'string' && !k) return null;
    if (app.id === null && !k) { let u; try { u = new URL(t.adresse, document.baseURI); } catch {}   // ein Link darf nur eigene Bausteine öffnen
      if (!u || !/^https?:$/.test(u.protocol) || u.origin !== location.origin) { sag('Über einen Link lassen sich nur eigene Bausteine öffnen'); return null; } }
    const p = k?.art === 'inhalt' ? huelle.stecke(k) : k ? huelle.stecke(k, buehne) : t.daten ? huelle.stecke({ adresse:'quellen/datei.html', name:t.name, einstellungen:{ inhalt:t.daten } }) : huelle.stecke(t, buehne);
    const m = huelle.module.at(-1); m.schluessel = k?.id ?? t.adresse ?? t.name; m.ruht = true; m.rahmen.hidden = true; if (!k || k.art !== 'ansicht') m.rahmen.hidden = !!m.rahmen.closest('#buehne');
    steckt.set(t, m); return p;
  }
  function speichere() { if (ablage && !merkeDir.schreib(ablage, teile)) sag('Zu groß zum Merken: Der Baustein bleibt nur bis zum Schließen'); }

  // ---------- Ansichten ----------
  // Zwei Plätze auf der Bühne, jeder mit Reitern, Meldung und Fuß. Der zweite ist nur offen, wenn man ihn will.
  // Die Rahmen der Ansichten ziehen nie um (sonst laden sie neu), sie bekommen nur gesagt, auf welchem Platz sie stehen.
  const plaetze = [0, 1].map(nr => { const p = { nr, aktiv:null, reiter:h('div.reiter', { role:'group', ariaLabel:nr ? 'Zweite Ansicht wählen' : 'Ansicht wählen' }), meldung:h('p.meldung', { hidden:true }), wie:h('span.wie'), griffe:h('div.leiste') };
    p.fuss = h('div.fuss', null, p.wie, p.griffe); p.alle = [p.reiter, p.meldung, p.fuss]; p.alle.forEach(e => e.dataset.platz = nr); buehne.append(...p.alle); return p; });
  const gemerkt = merkeDir.lies('ansichten:' + app.id), wunsch = [0, 1].map(i => (gemerkt?.wunsch ?? app.ansichten)?.[i] ?? null); let zwei = gemerkt?.zwei ?? !!app.ansichten?.[1];
  const merkeAnsichten = () => merkeDir.schreib('ansichten:' + app.id, { wunsch, zwei });
  const RANG = ['genau', 'gleich', 'teile', 'oberbegriff'], reihe = t => RANG.indexOf(t.wie) * 100 + huelle.module.indexOf(t.modul), steht = m => plaetze.find(p => p.aktiv?.modul === m);
  function melde(p, t) { p.meldung.textContent = t ?? ''; p.meldung.hidden = !t; }
  const bildchen = d => { const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); v.setAttribute('viewBox', '0 0 24 24'); v.innerHTML = '<path/>'; v.firstChild.setAttribute('d', d); return v; };
  const bildknopf = (name, d, onclick, art = '') => h('button' + art, { title:name, ariaLabel:name, onclick }, bildchen(d));
  function maleBuehne() {
    const da = [...treffer].sort((a, b) => huelle.module.indexOf(a.modul) - huelle.module.indexOf(b.modul)), leer = !da.length, app = $('app').classList;
    $('sicht').hidden = leer; app.toggle('ohne', leer); if (leer) app.remove('gross'); const gross = app.contains('gross');
    app.toggle('doppelt', !!plaetze[1].aktiv);
    for (const m of huelle.module) if (m.rahmen?.parentElement === buehne) { const p = steht(m); m.ruht = !p; m.rahmen.hidden = !p; if (p) m.rahmen.dataset.platz = p.nr; }
    for (const p of plaetze) {
      const offen = !p.nr || p.aktiv, r = p.reiter; r.hidden = p.fuss.hidden = !offen; if (!offen) melde(p);
      const rand = h('span.rand', null, ...p.nr ? [bildknopf('Zweite Ansicht schließen', 'm6 4.6 6 6 6-6L19.4 6l-6 6 6 6-1.4 1.4-6-6-6 6L4.6 18l6-6-6-6z', () => teile2(false))]
        : [!plaetze[1].aktiv && da.length > 1 && bildknopf('Zweite Ansicht dazu', 'M3 4h18v16H3zM5 6v5h14V6zM5 13v5h14v-5z', () => teile2(true), '.mehrere'),
          bildknopf(gross ? 'Karte wieder zeigen' : 'Ansicht groß', gross ? 'M5 8.5 12 15l7-6.5-1.6-1.7L12 11.8 6.6 6.8z' : 'M4 4h7v2H6v5H4zM20 20h-7v-2h5v-5h2z', () => { app.toggle('gross'); maleBuehne(); }, '.weit')]);
      r.replaceChildren(...da.map(t => h('button', { ariaPressed:String(t.modul === p.aktiv?.modul), onclick:() => nimmVonHand(p, t) }, t.modul.name)), rand);
      const an = r.querySelector('[aria-pressed=true]'); if (an) r.scrollLeft = an.offsetLeft - r.offsetLeft - (r.clientWidth - rand.offsetWidth - an.offsetWidth) / 2;
    }
  }
  /** Eine Ansicht auf einen Platz. Steht sie schon auf dem anderen, tauschen die beiden. */
  function nimmVonHand(p, t) {
    const q = steht(t.modul), alt = p.aktiv; if (q === p) return; wunsch[p.nr] = t.modul.schluessel;
    if (q) { q.aktiv = alt; wunsch[q.nr] = alt?.modul.schluessel ?? null; } p.aktiv = t; merkeAnsichten(); zeigeAn(p, ...q ? [q] : []);
  }
  function teile2(an) {
    const [a, b] = plaetze; zwei = an; merkeAnsichten(); if (!an) { b.aktiv = null; return zeigeAn(); }
    const rest = treffer.filter(t => t.modul !== a.aktiv?.modul).sort((x, y) => reihe(x) - reihe(y)); b.aktiv = rest.find(t => t.modul.schluessel === wunsch[1]) ?? rest[0] ?? null; zeigeAn(b);
  }
  function zeigeAn(...neu) { maleBuehne(); maleGriffe(); neu.forEach(zeigePlatz); }
  async function zeigePlatz(p) {
    const t = p.aktiv; if (!t) return;
    const eins = t.ids.length === 1 && huelle.wahl !== t.ids[0] ? (await huelle.dinge(t.ids))[0]?.name : null; if (p.aktiv !== t) return;
    p.wie.textContent = t.wie === 'gleich' ? (eins ? `Zeigt „${eins}“, das ist dasselbe.` : `Zeigt ${t.ids.length} Stellen, an denen das vorkommt.`) : t.wie === 'oberbegriff' && eins ? `Zeigt den Oberbegriff „${eins}“.` : '';
    const langsam = setTimeout(() => p.aktiv === t && melde(p, 'Wird geladen …'), 600);
    try { await t.modul.zeige(t.ids, huelle.wahl); if (p.aktiv === t) melde(p); } catch (f) { if (p.aktiv === t) melde(p, f.message); } finally { clearTimeout(langsam); }
  }
  function ohneAnsicht() { treffer = []; plaetze.forEach(p => p.aktiv = null); maleBuehne(); }
  /** Füllt die Plätze: zuerst, was von Hand gewählt wurde, sonst das Passendste. Wechselt nie von selbst, wenn schon etwas steht.
      melder: die Ansicht, in der getippt wurde, sie bleibt stehen. bleib: Es hat sich nur an den Bausteinen etwas geändert. */
  async function suchAnsichten(id, { melder, bleib } = {}) {
    const gilt = neueWahl(), fest = new Map(), vorher = plaetze.map(p => p.aktiv?.modul), offen = () => plaetze.slice(0, zwei ? 2 : 1);
    const nimm = jetzt => { if (!gilt()) return; const neu = [];
      for (const p of offen()) { if (fest.has(p.nr)) continue;
        const frei = treffer.filter(t => ![...fest.values()].includes(t.modul) && (t.modul !== melder || vorher[p.nr] === melder)), alt = frei.find(t => t.modul === vorher[p.nr]);
        const lieb = frei.find(t => t.modul.schluessel === wunsch[p.nr]), fremd = t => zwei && t.modul.schluessel === wunsch[1 - p.nr], beste = [...frei].sort((a, b) => fremd(a) - fremd(b) || reihe(a) - reihe(b))[0];
        const t = (melder && vorher[p.nr] === melder && alt) || lieb || bleib && alt || jetzt && beste && (jetzt === 'ende' || !fremd(beste)) && beste;
        if (t) { fest.set(p.nr, t.modul); p.aktiv = t; neu.push(p); } else if (jetzt === 'ende') p.aktiv = null; }
      if (!treffer.length) { if (jetzt === 'ende') ohneAnsicht(); return; }
      // Bis alles feststeht, darf keine Ansicht auf zwei Plätzen stehen
      for (const p of plaetze) if (!offen().includes(p) || !fest.has(p.nr) && [...fest.values()].includes(p.aktiv?.modul)) p.aktiv = null;
      if (neu.length) zeigeAn(...neu); else if (fest.size || jetzt === 'ende') maleBuehne(); };
    const frueh = setTimeout(() => nimm(true), 700);
    const alle = await huelle.ansichtenFuer(id, { gilt, bei:t => { if (!gilt()) return; treffer = t; nimm(huelle.module.filter(m => m.kannst('kennt')).length === t.length); } });
    clearTimeout(frueh); if (!gilt()) return; treffer = alle; nimm('ende');
  }

  // ---------- Aktionen: Knöpfe, Auswahl, Regler, Schalter ----------
  function bedienung(ort, m, aktionen) {
    const bauart = JSON.stringify([m?.schluessel, aktionen.map(({ wert, ...a }) => a)]);
    if (ort.dataset.bauart !== bauart) {
      ort.dataset.bauart = bauart;
      ort.replaceChildren(...aktionen.map(a => {
        let laeuft = false, naechster; const tu = async wert => { if (laeuft) return void (naechster = { wert }); laeuft = true;
          try { await m.aktion(a.id, wert, huelle.wahl); } catch (f) { sag(f.message); } laeuft = false; if (naechster) { const n = naechster; naechster = null; tu(n.wert); } };
        if (a.art === 'knopf') return h('button.knopf', { onclick:() => tu(true) }, a.name);
        if (a.art === 'schalter') return h('label.griff', null, h('input', { type:'checkbox', onchange:e => tu(e.target.checked) }), a.name);
        if (a.art === 'wahl') return h('label.griff', null, a.name, h('select', { onchange:e => tu(a.werte[e.target.selectedIndex]?.wert ?? a.werte[e.target.selectedIndex]) }, a.werte.map(w => h('option', null, String(w?.name ?? w?.wert ?? w)))));
        const aus = h('output'), von = Number.isFinite(a.von) ? a.von : 0, bis = Number.isFinite(a.bis) ? a.bis : 100;
        const r = h('input', { type:'range', min:von, max:bis, step:a.schritt ?? (bis - von > 50 ? 1 : (bis - von) / 100), oninput:() => { zeigAus(); tu(+r.value); } }), zeigAus = () => aus.textContent = zeig(+r.value, a); r.zeigAus = zeigAus;
        return h('label.griff.regler', null, a.name, aus, r);
      }));
    }
    aktionen.forEach((a, i) => { const e = ort.children[i].querySelector('input, select'); if (!e || a.wert === undefined || e.matches(':active')) return;
      if (a.art === 'schalter') e.checked = !!a.wert; else if (a.art === 'wahl') e.selectedIndex = a.werte.findIndex(w => (w?.wert ?? w) === a.wert); else { e.value = a.wert; e.zeigAus(); } });
  }
  const passt = a => !a.fuer || a.fuer.includes(huelle.wahl) || a.fuer.some(f => ahnen.some(x => x.id === f));
  function maleGriffe() {
    for (const p of plaetze) bedienung(p.griffe, p.aktiv?.modul, p.aktiv?.modul.aktionen.filter(passt) ?? []);
    const ort = $('karte').querySelector('.griffe'); if (ort && ding) { const m = huelle.quelleVon(ding.id); bedienung(ort, m, steht(m) ? [] : m?.aktionen.filter(passt) ?? []); ort.hidden = !ort.children.length; }
  }

  // ---------- Karte und Pfad ----------
  const chip = d => h('button', { onclick:() => waehle(d.id) }, d.name);
  function einige(ds, n = 12, mehr) { const e = h('div.chips', null, ds.slice(0, n).map(chip)); if (ds.length > n || mehr) e.append(h('button.mehr', { onclick:async ev => { ev.target.disabled = true; const alle = mehr ? await mehr() : ds; ev.target.remove(); e.append(...alle.slice(n).map(chip)); } }, 'Mehr zeigen')); return e; }
  function malePfad() {
    const glieder = [...ahnen].reverse(); if (ding) glieder.push(ding);
    $('pfad').replaceChildren(h('button', { onclick:() => geh('#alles') }, app.name), ...glieder.map(d => h('button', { onclick:() => waehle(d.id) }, d.name))); $('pfad').scrollLeft = 1e6;
  }
  function maleWerte(ort) {
    const e = Object.entries(ding.eigenschaften).map(([k, w]) => [huelle.merkmal(ding.id, k), w]).filter(([m, w]) => m && zeig(w, m));
    if (ort.children.length !== e.length * 2) ort.replaceChildren(...e.flatMap(() => [h('dt'), h('dd')]));
    e.forEach(([m, w], i) => { ort.children[2 * i].textContent = m.name; ort.children[2 * i + 1].textContent = zeig(w, m); }); ort.hidden = !e.length;
  }
  async function maleKarte(d, gilt) {
    const m = huelle.quelleVon(d.id), paket = huelle.pakete().find(p => p.id === d.id.split('/')[0]);
    const dl = h('dl'), griffe = h('div.griffe', { hidden:true }), unten = h('div');
    wertFelder = dl; maleWerte(dl);
    const auch = d.auch.filter((x, i, l) => [d.name, ...l.slice(0, i)].every(y => y.toLowerCase() !== x.toLowerCase()));
    $('karte').replaceChildren(h('h1', null, d.name), auch.length ? h('p.auch', null, auch.join(', ')) : '', d.text ? h('p', null, d.text) : '', griffe, dl, unten, h('p.quelle', null, [paket?.name, paket?.quelle].filter(Boolean).join(' · ')));
    $('karte').scrollTop = 0; maleGriffe();
    const [t, v] = await Promise.all([huelle.teile({ ids:[d.id], anzahl:13 }), huelle.verbindungen([d.id])]); if (!gilt()) return;
    const andere = x => x.von === d.id ? x.nach : x.von, namen = new Map((await huelle.dinge([...new Set(v.map(andere))])).map(x => [x.id, x])); if (!gilt()) return;
    const gleich = v.filter(x => x.art === 'gleich').map(x => namen.get(andere(x))).filter(Boolean), rest = v.filter(x => x.art !== 'gleich' && x.von !== x.nach && namen.has(andere(x)));
    const gruppen = Map.groupBy(rest, x => (x.gerichtet === false ? '' : x.von === d.id ? '→ ' : '← ') + (x.name ?? 'verbunden mit'));
    unten.append(...[
      gleich.length && h('section', null, h('h2', null, 'Dasselbe woanders'), einige(await mitOber(gleich))),
      t.gesamt && h('section', null, h('h2', null, 'Teile ', h('span', null, t.gesamt.toLocaleString('de-DE'))), einige(t.dinge, 12, t.gesamt > 12 ? async () => (await huelle.teile({ ids:[d.id], anzahl:200 })).dinge : null)),
      gruppen.size && h('section', null, h('h2', null, 'Verbindungen'), [...gruppen].map(([n, x]) => { const texte = [...new Set(x.map(y => y.text).filter(Boolean))]; return h('div.bind', null, h('small', null, n), einige([...new Map(x.map(y => [andere(y), namen.get(andere(y))])).values()]), texte.length === 1 ? h('p', null, texte[0]) : null); })),
    ].filter(Boolean)); for (const s of [...unten.children].slice(1)) s.style.marginTop = '18px';
  }
  async function mitOber(ds) {   // „Sauerstoff“ in Wasser und in Ethanol auseinanderhalten
    const ober = new Map((await huelle.dinge([...new Set(ds.map(d => d.teilVon).filter(Boolean))])).map(d => [d.id, d.name]));
    return ds.map(d => ({ id:d.id, name:ober.has(d.teilVon) && ober.get(d.teilVon) !== d.name ? `${d.name} (${ober.get(d.teilVon)})` : d.name }));
  }
  function maleUebersicht() {
    neueWahl(); karteGilt(); ding = null; ahnen = []; huelle.wahl = null; if (beobachtet) huelle.beobachte([beobachtet], false); beobachtet = null;
    ohneAnsicht(); malePfad(); document.title = app.name + ' · Baukasten';
    const p = huelle.pakete(), bsp = (app.beispiele ?? []);
    $('karte').replaceChildren(app.beispiel ? h('span.marke', null, 'Beispiel') : '', h('h1', null, app.name), h('p', null, app.text ?? ''),
      bsp.length ? h('section', null, h('h2', null, 'Zum Ausprobieren'), einige(bsp)) : '',
      p.length ? h('section', null, h('h2', null, 'Inhalte'), einige(p.filter(x => x.wurzel).map(x => ({ id:x.wurzel, name:x.name })), 30)) : h('p.leer', null, huelle.module.some(m => !m.kann.length && !m.fehler) ? 'Inhalte werden geladen …' : 'Noch kein Inhalt. Tippe oben rechts auf „Bausteine“ und stecke einen ein.'));
  }
  const karteGilt = letzte();

  // ---------- Auswahl ----------
  function geh(h) { if (location.hash !== h) history.pushState(null, '', h); folge(); }
  function folge() { const id = ausAdresse(); if (id.includes('/')) waehle(id, 0); else maleUebersicht(); }
  let erste = true, erstesPaket = location.hash === '';
  huelle.addEventListener('gewaehlt', async ev => {
    const { id, ding:d } = ev.detail, gilt = karteGilt(), melder = ding && ev.detail.modul && steht(ev.detail.modul) ? ev.detail.modul : null; ding = d;
    if (location.hash !== wege(id)) history[erste ? 'replaceState' : 'pushState'](null, '', wege(id)); erste = false;
    $('treffer').hidden = true; document.title = d.name + ' · Baukasten';
    if (beobachtet !== id) { if (beobachtet) huelle.beobachte([beobachtet], false); huelle.beobachte([beobachtet = id], true); }
    const kette = [], gesehen = new Set([id]); ahnen = []; malePfad();
    maleKarte(d, gilt).catch(console.error); suchAnsichten(id, { melder });
    for (let x = d; x?.teilVon && !gesehen.has(x.teilVon);) { gesehen.add(x.teilVon); [x] = await huelle.dinge([x.teilVon]); if (x) kette.push(x); if (!gilt()) return; }
    ahnen = kette; malePfad(); maleGriffe();
  });
  huelle.addEventListener('wert', ev => { for (const w of ev.detail.werte) if (ding && w.id === ding.id) { ding.eigenschaften = { ...ding.eigenschaften, ...w.eigenschaften }; maleWerte(wertFelder); } });
  huelle.addEventListener('unbekannt', ev => { const { id, name } = ev.detail; if (name) { $('suche').value = name; suche(); } else { sag('Das gibt es hier nicht'); if (!ding) maleUebersicht(); console.info('unbekannt', id); } });
  huelle.addEventListener('geaendert', ev => { if (ding?.id.startsWith(ev.detail.paket + '/')) waehle(ding.id); else if (!ding) maleUebersicht(); });
  let warte; const stand = () => JSON.stringify([huelle.pakete().map(p => p.id), huelle.module.filter(m => m.kannst('kennt')).map(m => m.schluessel)]);
  huelle.addEventListener('module', () => {
    $('bausteine').querySelector('i').hidden = !huelle.module.some(m => m.fehler || m.stoerung || m.doppelt.length); maleGriffe(); if ($('lager').open) maleLager();
    clearTimeout(warte); warte = setTimeout(() => { const s = stand(); if (s === sichten) return; sichten = s;
      if (ding) { if (!huelle.quelleVon(ding.id)) return geh('#alles'); maleKarte(ding, karteGilt()).catch(console.error); suchAnsichten(ding.id, { bleib:true }); } else if (!app.id && erstesPaket && huelle.pakete().length === 1 && huelle.pakete()[0].wurzel) { erstesPaket = false; erste = true; waehle(huelle.pakete()[0].wurzel); }   // ein einzelner Baustein zeigt sich gleich selbst
      else if (!erste || !startId) maleUebersicht(); }, 250);
  });
  addEventListener('popstate', folge);

  // ---------- Suche ----------
  let tipp; const feld = $('suche'), aus = $('treffer');
  async function suche() {
    const gilt = neueSuche(), wort = feld.value.trim(); if (!wort) { aus.hidden = true; return; }
    const male = (ds, fertig) => { if (!gilt()) return; aus.hidden = false; const p = new Map(huelle.pakete().map(p => [p.id, p.name]));
      aus.replaceChildren(...ds.map(d => h('button', { onclick:() => { feld.blur(); waehle(d.id); } }, d.name, h('small', null, [p.get(d.id.split('/')[0]), d.auch.slice(0, 2).join(', ')].filter(Boolean).join(' · ')))), ds.length ? '' : h('p', null, fertig ? 'Nichts gefunden.' : 'Suche …')); };
    male([], false); const alle = await huelle.suche(wort, ds => ds.length && male(ds)); male(alle, true);
    const ober = await mitOber(alle); male(alle.map((d, i) => ({ ...d, name:alle.filter(x => x.name === d.name).length > 1 ? ober[i].name : d.name })), true);
  }
  feld.oninput = () => { clearTimeout(tipp); tipp = setTimeout(suche, 180); };
  feld.onfocus = () => { if (feld.value.trim()) suche(); };
  feld.onkeydown = e => { if (e.key === 'Escape') { aus.hidden = true; feld.blur(); } if (e.key === 'Enter') { const b = aus.querySelector('button'); if (!aus.hidden && b) b.click(); else suche(); } };
  addEventListener('pointerdown', e => { if (!aus.contains(e.target) && e.target !== feld) aus.hidden = true; }); addEventListener('blur', () => { if (document.activeElement?.tagName === 'IFRAME') aus.hidden = true; });

  // ---------- Lager: Bausteine wählen, laden, entfernen ----------
  let frage = null; const lager = $('lager');
  function zustand(m) {
    if (m.fehler) return [m.fehler.charAt(0).toUpperCase() + m.fehler.slice(1), true]; if (m.stoerung) return [m.stoerung, true];
    if (m.doppelt.length) return [`„${m.doppelt.map(p => p.name).join('“, „')}“ gibt es schon von einem anderen Baustein`, true];
    if (!m.kann.length) return ['Wird geladen …']; const art = [m.kannst('ding') && 'Inhalt', m.kannst('zeige') && 'Ansicht'].filter(Boolean).join(' und ');
    return [art + (m.rahmen && !m.eigen ? ' · fremd, abgeschottet' : '') + (m.pakete.length > 1 ? ` · ${m.pakete.length} Pakete` : '')];
  }
  function dazu(...neu) { teile = [...teile, ...neu]; speichere(); for (const t of neu) stecke(t)?.then(m => m.fehler && sag(`${m.name}: ${m.fehler}`)); frage = null; maleLager(); }
  function weg(...alt) { teile = teile.filter(t => !alt.includes(t)); speichere(); for (const t of alt) { const m = steckt.get(t); if (!m) continue; steckt.delete(t); for (const p of plaetze) if (p.aktiv?.modul === m) p.aktiv = null; huelle.ziehe(m); } maleLager(); }
  const auf = new Set();   // aufgeklappte Gruppen
  function zeile(t, name, text) {
    const m = steckt.get(t); if (!m) return h('li', null, h('div', null, name, h('small', null, text)), h('button.knopf', { ariaLabel:name + ' einstecken', onclick:() => dazu(t) }, 'Einstecken'));
    const [z, schlecht] = zustand(m); return h('li.drin', null, h('div', null, m.name, h('small' + (schlecht ? '.schlecht' : ''), null, schlecht || !text ? z : text)), h('button.knopf', { ariaLabel:m.name + ' entfernen', onclick:() => weg(t) }, 'Entfernen'));
  }
  /** Was zusammengehört: als Ganzes einstecken oder aufklappen und einzeln wählen */
  function gruppe(g) {
    const ks = g.module.map(id => katalog.find(k => k.id === id)).filter(Boolean), drin = ks.filter(k => steckt.has(k.id)), alle = drin.length === ks.length, offen = auf.has(g.id) || drin.some(k => zustand(steckt.get(k.id))[1]);
    return h('section.gruppe', null, h('div.zeile', null,
      h('button.klapp', { ariaExpanded:String(offen), onclick:() => { offen ? auf.delete(g.id) : auf.add(g.id); maleLager(); } }, bildchen('m9 5 7 7-7 7-1.5-1.5L13 12 7.5 6.5z'), h('span', null, h('b', null, g.name), g.beispiel && h('span.marke', null, 'Beispiel'), h('small', null, ks.map(k => k.name).join(', ')), h('small.stand', null, alle ? 'Alles eingesteckt' : drin.length ? `${drin.length} von ${ks.length} eingesteckt` : 'Nicht eingesteckt'))),
      h('button.knopf', { ariaLabel:`Gruppe ${g.name} ${alle ? 'entfernen' : 'einstecken'}`, onclick:() => alle ? weg(...ks.map(k => k.id)) : dazu(...ks.filter(k => !steckt.has(k.id)).map(k => k.id)) }, alle ? 'Alle entfernen' : 'Alle einstecken')),
      offen && h('ul', null, ks.map(k => zeile(k.id, k.name, k.text))));
  }
  function maleLager() {
    const wo = lager.scrollTop, eigene = [...steckt].filter(([t]) => typeof t !== 'string'), lose = katalog.filter(k => !gruppen.some(g => g.module.includes(k.id))), url = lager.querySelector('input[type=url]')?.value ?? '';
    const datei = h('input', { type:'file', accept:'.json,.html,.htm', hidden:true, onchange:async e => { const f = e.target.files[0]; if (!f) return; const text = await f.text();
      if (/\.html?$/i.test(f.name)) return dazu({ inhalt:text, name:f.name.replace(/\.html?$/i, '') });
      let d; try { d = JSON.parse(text); } catch { return sag('Die Datei ist kein gültiges JSON'); } if (!Array.isArray(d?.dinge ?? d?.verbindungen)) return sag('In der Datei stehen keine Dinge'); dazu({ daten:d, name:String(d.name ?? f.name) }); } });
    lager.replaceChildren(...[
      h('div.kopf', null, h('h2', null, 'Bausteine'), h('button.rund', { onclick:() => lager.close(), ariaLabel:'Schließen' }, bildchen('m6 4.6 6 6 6-6L19.4 6l-6 6 6 6-1.4 1.4-6-6-6 6L4.6 18l6-6-6-6z'))),
      frage && h('div.frage', null, h('p', null, h('b', null, `Baustein von ${frage.host} laden?`)), h('p', null, 'Er kommt von einer fremden Adresse und läuft abgeschottet. Er kann aber alles lesen, was in dieser App steckt, und es weitergeben. Lade ihn nur, wenn du der Adresse vertraust.'),
        h('div', null, h('button.knopf.haupt', { onclick:() => dazu({ adresse:frage.href }) }, 'Laden'), h('button.knopf', { onclick:() => { frage = null; maleLager(); } }, 'Nicht laden'))),
      eigene.length && h('ul', null, eigene.map(([t]) => zeile(t))), gruppen.map(gruppe), lose.length && h('ul', null, lose.map(k => zeile(k.id, k.name, k.text))),
      h('section', null, h('h3', null, 'Von einer Adresse'), h('form', { onsubmit:e => { e.preventDefault(); let u; try { u = new URL(e.target.elements[0].value.trim()); } catch {} if (!u || !/^https?:$/.test(u.protocol)) return sag('Das ist keine gültige Adresse'); e.target.reset(); if (u.origin === location.origin) dazu({ adresse:u.href }); else { frage = u; maleLager(); lager.scrollTop = 0; } } }, h('input', { type:'url', placeholder:'https://…', ariaLabel:'Adresse des Bausteins', value:url }), h('button.knopf', null, 'Prüfen'))),
      h('div.unten', null, datei, h('button.knopf', { onclick:() => datei.click() }, 'Datei öffnen'), ablage && merkeDir.lies(ablage) && h('button.knopf', { onclick:() => { merkeDir.schreib(ablage, null); location.reload(); } }, 'Alles wie am Anfang')),
    ].flat().filter(Boolean)); lager.scrollTop = wo;
  }
  $('bausteine').onclick = () => { frage = null; maleLager(); lager.showModal(); }; lager.onclick = e => { if (e.target === lager) lager.close(); };

  // ---------- Los ----------
  const startId = ausAdresse().includes('/') ? ausAdresse() : location.hash === '#alles' ? null : app.start;
  const alle = teile.map(stecke).filter(Boolean); malePfad();
  if (!startId) { erste = false; maleUebersicht(); if (!teile.some(t => typeof t !== 'string' || katalog.find(k => k.id === t)?.art === 'inhalt')) $('bausteine').click(); }
  else { $('karte').replaceChildren(h('p.leer', null, 'Wird geladen …')); $('app').classList.add('ohne');
    Promise.race([Promise.allSettled(alle), new Promise(ja => setTimeout(ja, 1500))]).then(() => waehle(startId, 15000)); }
}
