// Die Oberfläche: Startseite, Suche, Pfad, Ansichten, Karte, Bausteine. Kennt kein Fachgebiet.
import { Huelle } from './kern.js';
import { h, zeig, letzte } from './ansicht.js';
import { bereich } from './mitnehmen.js';
import { Platten } from './platten.js';
import { lager } from './lager.js';
import { startseite } from './start.js';
import { Abgleich, abgleichFenster } from './abgleich.js';
const $ = id => document.getElementById(id), json = async p => (await fetch(new URL(p, import.meta.url))).json();
const merkeDir = { lies:k => { try { return JSON.parse(localStorage.getItem('baukasten:' + k)); } catch { return null; } },
  schreib:(k, w) => { try { w == null ? localStorage.removeItem('baukasten:' + k) : localStorage.setItem('baukasten:' + k, JSON.stringify(w)); return true; } catch { return false; } } };
let uhr; function sag(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(uhr); uhr = setTimeout(() => e.hidden = true, 5000); }

const [katalog, apps, grund, quer] = await Promise.all(['katalog.json', 'apps.json', 'platten.json', 'inhalte/querverweise.json'].map(json));
const P = new Platten(katalog, grund), gleichViel = (a, b) => a.length === b.length && a.every(x => b.includes(x)), appsIn = teile => teile.filter(t => P.k(t)?.app);
/** Was in einer App steckt. Ein fertiges Paar bleibt dieses Paar: Andere Apps sind eine andere App (zieheUm), gemerkt wird nur, was sonst dazukam. */
const stand = a => { const l = a.id && merkeDir.lies('app:' + a.id)?.filter(t => typeof t !== 'string' || P.k(t));   // Gemerktes, das es nicht mehr gibt, fällt weg
  return l && !(a.ansichten && !gleichViel(appsIn(l), appsIn(a.module))) && !a.wahl?.some(id => !l.includes(id)) ? l : a.module; };
/** Eigene Auswahl von Apps (?apps=a,b, mit &mit=inhalt nur dieser Inhalt): die fertige App, wenn es genau diese gibt, sonst eine neue */
function ausApps(ids, mit) {
  ids = P.apps().filter(id => ids.includes(id)); if (!ids.length) return undefined;
  mit = mit.filter(id => P.k(id)?.art === 'inhalt'); const thema = [...new Set(mit.map(id => grund.find(p => p.id === P.k(id).platte)?.name))].join(' + ');
  return !mit.length && apps.find(a => a.ansichten && gleichViel(appsIn(a.module), ids))
    || { id:'apps:' + [...ids, ...mit].join(','), adresse:'?apps=' + ids.join(',') + (mit.length ? '&mit=' + mit.join(',') : ''), name:ids.map(id => P.k(id).name).join(' + ') + (thema && ': ' + thema), text:ids.length > 1 ? 'Tippst du in der einen App etwas an, zeigt die andere es auch.' : P.k(ids[0]).text, module:[...ids, ...mit], ansichten:ids.slice(0, 2), wahl:[...ids, ...mit], start:(mit.length ? mit : ids.length > 1 ? ids.flatMap(id => P.mitVon(P.k(id), ids)) : []).map(id => P.k(id).anfang).find(Boolean) };
}
const adresse = new URLSearchParams(location.search), einzeln = adresse.getAll('module'); let app = einzeln.length
  ? { id:null, name:'Einzelner Baustein', text:'Dieser Baustein läuft hier allein.', module:[...einzeln.map(a => ({ adresse:a })), ...katalog.filter(k => k.art === 'ansicht' && !k.einstellungen).map(k => k.id)] }
  : adresse.has('apps') ? ausApps(adresse.get('apps').split(','), adresse.get('mit')?.split(',') ?? []) : apps.find(a => a.id === adresse.get('app'));

// Menü ⋯ oben rechts, auf der Startseite und in jeder App
addEventListener('click', e => { if (e.target.closest('.hb-mehr')) $('mehr').showModal(); else if (e.target === $('mehr') || e.target.closest('#mehr .kopf button')) $('mehr').close(); });
if (app) starteApp(); else {
  $('start').hidden = false;
  startseite($('start'), { P, apps, stand, zuletzt:merkeDir.lies('zuletzt'), oeffne:(ids, mit) => location.href = '?apps=' + ids.join(',') + (mit ? '&mit=' + mit : ''), unten:bereich(katalog) });
}

function starteApp() {
  $('app').hidden = false; document.title = app.name + ' · Baukasten';
  const huelle = new Huelle(), buehne = $('buehne'), neueWahl = letzte(), neueSuche = letzte();
  let ding = null, ahnen = [], treffer = [], wertFelder = new Map(), beobachtet = null, sichten = '';
  const wege = id => '#' + encodeURIComponent(id).replaceAll('%2F', '/'), ausAdresse = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };
  const waehle = (id, geduld) => huelle.waehle(id, null, holeDazu([id]) ? 15000 : geduld);

  // ---------- Bausteine einstecken ----------
  let teile = stand(app);
  const steckt = new Map();   // Eintrag → Modul
  function stecke(t) {
    const k = P.k(t);
    if (app.id === null && !k) { let u; try { u = new URL(t.adresse, document.baseURI); } catch {}   // ein Link darf nur eigene Bausteine öffnen
      if (!u || !/^https?:$/.test(u.protocol) || u.origin !== location.origin) { sag('Über einen Link lassen sich nur eigene Bausteine öffnen'); return null; } }
    const p = k?.art === 'inhalt' ? huelle.stecke(k) : k ? huelle.stecke(k, buehne) : t.daten ? huelle.stecke({ adresse:'quellen/datei.html', name:t.name, einstellungen:{ inhalt:t.daten } }) : huelle.stecke(t, buehne);
    const m = huelle.module.at(-1); m.schluessel = k?.id ?? t.adresse ?? t.name; m.ruht = true; m.rahmen.hidden = true; if (!k || k.art !== 'ansicht') m.rahmen.hidden = !!m.rahmen.closest('#buehne');
    steckt.set(t, m); return p;
  }
  function speichere() { if (app.id && !merkeDir.schreib('app:' + app.id, gleichViel(teile, app.module) ? null : teile)) sag('Zu groß zum Merken: Der Baustein bleibt nur bis zum Schließen'); }
  const modulVon = t => steckt.get(t), bereit = m => m?.wunsch.length || m?.fehler || m?.stoerung;
  const kaputt = t => { const m = modulVon(t); return !!m && !!(m.fehler || m.stoerung) && !m.wunsch.length; };
  // Querverweise führen von einem Thema ins andere. Den Inhalt am anderen Ende holt die Hülle erst, wenn man an so einer Stelle ist.
  // Er ist dann `leise`: Verbindungen und Ansichten finden ihn, Suche und Übersicht bleiben beim Thema der App.
  const geholt = new Set(), soll = () => P.soll([...teile, ...geholt], kaputt), paketIn = id => id.split('/')[0];
  /** Was für diese Dinge noch fehlt, vormerken. Sagt, ob etwas dazukam. */
  function merkeVor(ids) {
    const vorher = geholt.size;
    for (const id of ids) { const da = soll(), k = P.bringer(paketIn(id), da); if (k && !da.includes(k.id)) geholt.add(k.id); }
    return geholt.size > vorher;
  }
  const amAnderenEnde = id => quer.flatMap(q => q.von === id ? [q.nach] : q.nach === id ? [q.von] : []);
  function holeDazu(ids) { const neu = merkeVor(ids); if (neu) gleicheAb().forEach(p => p.catch(() => {})); return neu; }
  /** Steckt, was gebraucht wird, und zieht, was keiner mehr braucht. Ein Inhalt geht erst, wenn sein Nachfolger auf derselben Platte bereit ist: So bleibt immer etwas stehen. */
  let dabei = false, nochmal = false, gezogen = false;
  function gleicheAb() {
    if (dabei) { nochmal = true; return []; } dabei = true; const neu = [];
    do { nochmal = false; const jetzt = soll(), eigentlich = P.soll(teile, kaputt);
      for (const t of jetzt) if (!steckt.has(t)) { const p = stecke(t); if (p) neu.push(p); else teile = teile.filter(x => x !== t); }
      for (const [t, m] of [...steckt]) { m.leise = !eigentlich.includes(t); if (jetzt.includes(t)) continue;
        if (teile.length && P.k(t)?.art === 'inhalt' && !jetzt.every(u => u === t || P.k(u)?.art !== 'inhalt' || P.k(u).platte !== P.k(t).platte || bereit(steckt.get(u)))) continue;
        steckt.delete(t); gezogen = true; huelle.ziehe(m); }
    } while (nochmal); dabei = false; if (gezogen) { gezogen = false; raeumeAuf(); nachModul(); } return neu;
  }
  const imWechsel = () => { const jetzt = soll(); return [...steckt.keys()].some(t => !jetzt.includes(t)); };
  const istLeise = t => !!steckt.get(t)?.leise;
  function setze(neu) { teile = neu; speichere(); for (const p of gleicheAb()) p.then(m => m.fehler && m.fehler !== 'entfernt' && sag(`${m.name}: ${m.fehler}`)); }
  /** Einzelne Bausteine weg oder dazu. Sind es danach andere Apps, ist es eine andere App. */
  function tausche(weg, her = []) {
    const neu = [...teile.filter(t => !weg.includes(t)), ...her.filter(t => !teile.includes(t) || weg.includes(t))], ids = appsIn(neu);
    if (app.ansichten && ids.length && !gleichViel(ids, appsIn(app.module))) zieheUm(ausApps(ids, neu.filter(t => P.k(t)?.art === 'inhalt' && P.vonSelbst(P.k(t)))), neu); else setze(neu);
  }
  const dazu = (...her) => tausche([], her);
  /** Genau diese Apps, alles andere Eigene bleibt liegen. `mit` null: ohne das Eigene, das auf Wunsch dabei war. Ohne `mit` bleibt das Thema, das gerade da ist, solange jede App etwas damit anfangen kann. */
  function wechsleApps(ids, mit) {
    if (mit === undefined && gleichViel(ids, appsIn(teile))) return;
    const je = ids.map(id => P.mitVon(P.k(id), ids)), alle = [...new Set(je.flat())], schon = mit === null ? [] : alle.filter(id => steckt.has(id) && !istLeise(id)), bleibt = schon.length < alle.length && je.every(l => l.some(id => schon.includes(id)));
    const ziel = ausApps(ids, mit ? [mit] : bleibt ? schon : []); if (!ziel || ziel.id === app.id && ziel.module.every(t => teile.includes(t))) return;
    zieheUm(ziel, [...new Set([...stand(ziel), ...teile.filter(t => !P.k(t)?.app && !(mit === null && P.k(t)?.abgleichen) && !(P.k(t)?.art === 'inhalt' && P.vonSelbst(P.k(t))))])]);
  }
  /** Aus der App wird ohne Neuladen eine andere: Was bleibt, läuft weiter, was neu ist, steht gleich da */
  function zieheUm(ziel, neu) {
    const da = wunsch.filter(id => neu.includes(id)), dazu = appsIn(neu).filter(id => !teile.includes(id)), rest = appsIn(neu).filter(id => !da.includes(id) && !dazu.includes(id)), w = dazu.length ? [...da.slice(0, 1), ...dazu, ...da.slice(1), ...rest] : [...da, ...rest];
    app = ziel; erstGross = allein() && !merkeDir.lies('karte:' + app.id); if (!erstGross) $('app').classList.remove('gross'); frisch = dazu[0] ?? null; [wunsch[0], wunsch[1]] = [w[0] ?? null, w[1] ?? null]; zwei = !!w[1]; voll = null; selbst = false; merkeAnsichten(); erste = false;
    geholt.clear(); teile = neu; const bleibtDa = P.soll(neu, kaputt); if (ding && bleibtDa.includes(P.bringer(paketIn(ding.id), bleibtDa)?.id)) merkeVor(amAnderenEnde(ding.id));
    history.replaceState(null, '', appAdresse() + location.hash); setze(neu); malePfad();
    if (!ding) { maleUebersicht(); if (app.start) waehle(app.start, 15000); }
  }
  const appAdresse = () => app.adresse ?? '?app=' + app.id;

  // ---------- Ansichten ----------
  // Zwei Plätze auf der Bühne, jeder mit Reitern, Meldung und Fuß. Der zweite ist nur offen, wenn man ihn will.
  // Die Rahmen der Ansichten ziehen nie um (sonst laden sie neu), sie bekommen nur gesagt, auf welchem Platz sie stehen.
  const plaetze = [0, 1].map(nr => { const p = { nr, aktiv:null, reiter:h('div.reiter', { role:'group', ariaLabel:nr ? 'Zweite Ansicht wählen' : 'Ansicht wählen' }), meldung:h('p.meldung', { hidden:true }), was:h('span.was'), wie:h('span.wie'), griffe:h('div.leiste') };
    p.fuss = h('div.fuss', null, p.wie, p.griffe); p.alle = [p.reiter, p.meldung, p.fuss]; p.alle.forEach(e => e.dataset.platz = nr); buehne.append(...p.alle); return p; });
  // Zwei Ansichten: am Handy oben die Umschalter (eine oder beide), dazwischen ein Balken zum Ziehen. In jeder App gleich.
  const umschalter = h('div.umschalter', { role:'group', ariaLabel:'Eine oder beide zeigen', hidden:true }); buehne.before(umschalter);
  const teiler = h('div.teiler', { role:'separator', tabIndex:0, title:'Ziehen: größer oder kleiner', ariaLabel:'Größe der beiden Ansichten', hidden:true }); buehne.append(teiler);
  const gemerkt = merkeDir.lies('ansichten:' + app.id), stimmt = !app.ansichten || !!gemerkt?.wunsch?.every(id => !P.k(id) || P.soll(teile).includes(id)), wunsch = [0, 1].map(i => (stimmt && gemerkt?.wunsch || app.ansichten)?.[i] ?? null); let frisch = null, zwei = stimmt && gemerkt?.zwei != null ? gemerkt.zwei : !!app.ansichten?.[1];
  let selbst = stimmt && !!gemerkt?.selbst, benutzt = gemerkt?.benutzt ?? [];
  const merkeAnsichten = () => merkeDir.schreib('ansichten:' + app.id, { wunsch, zwei, voll, selbst, benutzt });
  /** Die offenen Apps in der Reihenfolge, in der sie gewählt wurden. Jede ist immer erreichbar, auch wenn sie zum Angetippten nichts hat. */
  const appModule = () => appsIn(teile).map(t => steckt.get(t)).filter(m => m?.rahmen?.parentElement === buehne && m.kannst('zeige'));
  const RANG = ['genau', 'gleich', 'betrifft', 'teile', 'oberbegriff', 'vorkommen'], reihe = t => (RANG.indexOf(t.wie) + 1 || 9) * 100 + huelle.module.indexOf(t.modul), steht = m => plaetze.find(p => p.aktiv?.modul === m);
  function melde(p, t) { p.meldung.textContent = t ?? ''; p.meldung.hidden = !t; }
  const bildchen = d => { const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); v.setAttribute('viewBox', '0 0 24 24'); v.innerHTML = '<path/>'; v.firstChild.setAttribute('d', d); return v; };
  const bildknopf = (name, d, onclick, art = '') => h('button' + art, { title:name, ariaLabel:name, onclick }, bildchen(d));
    // Wer am Handy den Platz bekommt. `voll`: von Hand groß gemacht. `bitte`: Die Ansicht hat ein Fenster offen und braucht kurz alles. `tippt`: Die Tastatur ist offen.
  // Am großen Bildschirm ist genug Platz, da macht huelle.css daraus nichts.
  const allein = () => app.ansichten?.length === 1 && innerWidth < 860; let voll = stimmt && (gemerkt?.voll === 0 || gemerkt?.voll === 1) ? gemerkt.voll : null, bitte = null, tippt = false, erstGross = allein() && !merkeDir.lies('karte:' + app.id), hoehe = [0, 0];
  function verteile() {
    const a = $('app'), eng = [bitte && steht(bitte)?.nr, tippt && plaetze.find(p => p.aktiv && p.aktiv.modul.rahmen === document.activeElement)?.nr].find(Number.isInteger);
    const nr = eng ?? (plaetze[1].aktiv ? voll : null); if (nr === null) delete a.dataset.voll; else a.dataset.voll = nr; a.classList.toggle('eng', eng !== undefined); a.classList.toggle('tippt', eng !== undefined && tippt);
  }
  huelle.addEventListener('platz', ev => { const { modul, ganz } = ev.detail; if (ganz) bitte = modul; else if (bitte === modul) bitte = null; else return; verteile(); });
  const schau = () => { if (innerWidth !== hoehe[0]) hoehe = [innerWidth, 0]; hoehe[1] = Math.max(hoehe[1], innerHeight); tippt = document.activeElement?.tagName === 'IFRAME' && innerHeight < hoehe[1] * .75; verteile(); };
  schau(); addEventListener('resize', schau); addEventListener('blur', () => setTimeout(schau));
  const macheVoll = nr => { voll = nr; merkeAnsichten(); maleBuehne(); };
  // Wie viel der obere (oder linke) Platz bekommt. Gilt für alle Apps gleich.
  let anteil = Number(merkeDir.lies('teiler')) || .42;
  const setzeAnteil = x => { anteil = Math.min(.85, Math.max(.15, x)); buehne.style.setProperty('--a', `${anteil}fr`); buehne.style.setProperty('--b', `${1 - anteil}fr`); teiler.ariaValueNow = String(Math.round(anteil * 100)); };
  setzeAnteil(anteil);
  const nebeneinander = () => getComputedStyle(teiler).cursor === 'col-resize';
  teiler.onpointerdown = e => {
    e.preventDefault(); teiler.setPointerCapture(e.pointerId); buehne.classList.add('zieht');
    const [a, b] = plaetze.map(p => p.aktiv.modul.rahmen.getBoundingClientRect()), w = nebeneinander(), von = w ? a.left : a.top, weit = (w ? a.width + b.width : a.height + b.height), start = w ? e.clientX : e.clientY, vorher = anteil; let roh = anteil;
    teiler.onpointermove = ev => { roh = vorher + ((w ? ev.clientX : ev.clientY) - start) / weit; setzeAnteil(roh); };
    teiler.onpointerup = teiler.onpointercancel = ev => {
      teiler.onpointermove = teiler.onpointerup = teiler.onpointercancel = null; buehne.classList.remove('zieht');
      // Bis an den Rand gezogen: Die andere Ansicht hat allen Platz (nur am Handy, dort führen die Umschalter zurück)
      if (ev.type === 'pointerup' && innerWidth < 860 && (roh < .08 || roh > .92)) { setzeAnteil(vorher); macheVoll(roh < .5 ? 1 : 0); } else merkeDir.schreib('teiler', anteil);
    };
  };
  teiler.onkeydown = e => { const d = { ArrowUp:-.05, ArrowLeft:-.05, ArrowDown:.05, ArrowRight:.05 }[e.key]; if (d) { e.preventDefault(); setzeAnteil(anteil + d); merkeDir.schreib('teiler', anteil); } };
  // Hat eine verdeckte Ansicht etwas zum Angetippten, glüht ihr Reiter auf und behält einen Punkt, bis man hineinschaut.
  // Nur bei besonderen Ansichten (Radio, Weltkugel …): Die allgemeinen können fast immer etwas und würden ständig leuchten.
  const hin = { ding:null, gesehen:new Set(), seit:new Map() }; let trefferFuer = null;
  const sichtbar = m => { const q = steht(m); return !!q && (voll === null || innerWidth >= 860 || q.nr === voll); };
  function merkeGesehen() {
    if (hin.ding !== ding?.id) { hin.ding = ding?.id; hin.gesehen.clear(); hin.seit.clear(); }
    for (const p of plaetze) if (p.aktiv && sichtbar(p.aktiv.modul)) hin.gesehen.add(p.aktiv.modul);
  }
  function glueht(t, b) {
    const m = t.modul, k = P.k(m.schluessel);
    if (!ding || trefferFuer !== ding.id || !t.ids.length || t.wie === 'ganz' || !k || k.allgemein || sichtbar(m) || hin.gesehen.has(m)) return b;
    if (!hin.seit.has(m)) hin.seit.set(m, Date.now());
    b.dataset.hat = ''; b.ariaDescription = 'hat dazu etwas'; b.style.animationDelay = `${hin.seit.get(m) - Date.now()}ms`;   // neu gemalte Knöpfe glühen weiter, nicht von vorn
    return b;
  }
  function maleBuehne() {
    const da = [...treffer].sort((a, b) => huelle.module.indexOf(a.modul) - huelle.module.indexOf(b.modul)), leer = !da.length, kl = $('app').classList, nurApps = app.ansichten?.length > 1 && da.every(t => P.k(t.modul.schluessel)?.app);
    $('sicht').hidden = leer; kl.toggle('ohne', leer); if (leer) kl.remove('gross'); else if (erstGross) { erstGross = false; kl.add('gross'); } const gross = kl.contains('gross');
    kl.toggle('doppelt', !!plaetze[1].aktiv); const alleDa = plaetze[1].aktiv && da.length === 2;   // nichts zu wählen: Der Reiter ist nur noch die Überschrift
    for (const m of huelle.module) if (m.rahmen?.parentElement === buehne) { const p = steht(m); m.ruht = !p; m.rahmen.hidden = !p; if (p) m.rahmen.dataset.platz = p.nr; }
    merkeGesehen();
    for (const p of plaetze) {
      const offen = !p.nr || p.aktiv, r = p.reiter; r.hidden = p.fuss.hidden = !offen; if (!offen) melde(p);
      const rand = h('span.rand', null, ...[!plaetze[1].aktiv && da.length > 1 && bildknopf('Zweite Ansicht dazu', 'M3 4h18v16H3zM5 6v5h14V6zM5 13v5h14v-5z', () => teile2(true), '.mehrere'),
          bildknopf(gross ? 'Karte wieder zeigen' : 'Ansicht groß', gross ? 'M5 8.5 12 15l7-6.5-1.6-1.7L12 11.8 6.6 6.8z' : 'M4 4h7v2H6v5H4zM20 20h-7v-2h5v-5h2z', () => { kl.toggle('gross'); if (allein()) merkeDir.schreib('karte:' + app.id, kl.contains('gross') ? null : true); maleBuehne(); }, '.weit')].slice(p.nr ? 2 : 0),
        plaetze[1].aktiv && p.aktiv && bildknopf(p.aktiv.modul.name + ' schließen', 'm6 4.6 6 6 6-6L19.4 6l-6 6 6 6-1.4 1.4-6-6-6 6L4.6 18l6-6-6-6z', () => schliesse(p), '.zu'));
      r.replaceChildren(...da.filter(t => !alleDa || t === p.aktiv).map(t => glueht(t, h('button', { ariaPressed:String(t.modul === p.aktiv?.modul), onclick:() => nimmVonHand(p, t) }, t.modul.name))), p.was, rand);
      r.classList.toggle('nur', !!alleDa); r.classList.toggle('fest', !!plaetze[1].aktiv && nurApps);   // nur Apps: Die Umschalter oben sagen schon alles
      r.hidden ||= !ding && da.length === 1 && !!P.k(da[0].modul.schluessel)?.app && !p.was.textContent;   // eine App allein: Ihr Name steht schon oben
      const an = r.querySelector('[aria-pressed=true]'); if (an) r.scrollLeft = an.offsetLeft - r.offsetLeft - (r.clientWidth - rand.offsetWidth - an.offsetWidth) / 2;
    }
    const paar = !!plaetze[1].aktiv, apps = appModule(), viele = apps.length > 2; umschalter.hidden = teiler.hidden = !paar; umschalter.classList.toggle('viele', viele);
    const schalter = (an, name, tu, ...inhalt) => h('button', { ariaPressed:String(an), ariaLabel:name, onclick:tu }, ...inhalt);
    const eine = m => { const p = steht(m), t = treffer.find(t => t.modul === m), k = P.k(m.schluessel);
      const b = schalter(!!p && voll === p.nr, 'Nur ' + m.name, () => zeigeNur(m), viele && k?.bild ? h('img', { src:k.bild, alt:'' }) : '', h('span', null, m.name));
      b.disabled = !p && !t && !m.ganz; if (p && voll === null) b.dataset.da = ''; return t ? glueht(t, b) : b; };
    // Zwei Apps stehen so da wie die Fenster: die obere zuerst
    const reihum = apps.length === 2 && plaetze.every(p => apps.includes(p.aktiv?.modul)) ? plaetze.map(p => p.aktiv.modul) : apps.length > 1 ? apps : plaetze.map(p => p.aktiv?.modul).filter(Boolean);
    umschalter.replaceChildren(...paar ? [...reihum.map(eine), schalter(voll === null, viele ? 'Zwei zeigen' : 'Beide zeigen', () => macheVoll(null), h('span', null, viele ? 'Zwei' : 'Beide'))] : []);
    verteile();
  }
  /** Gezogene Ansichten gleich von der Bühne nehmen: Reiter und Plätze zeigen nur, was es noch gibt */
  function raeumeAuf() {
    const [a, b] = plaetze, da = t => t && huelle.module.includes(t.modul); treffer = treffer.filter(da); for (const p of plaetze) if (!da(p.aktiv)) p.aktiv = null;
    if (!a.aktiv && b.aktiv) { a.aktiv = b.aktiv; b.aktiv = null; a.wie.textContent = b.wie.textContent; melde(a); if (wunsch[1] === a.aktiv.modul.schluessel) wunsch.reverse(); } maleBuehne();
  }
  /** Eine Ansicht auf einen Platz. Steht sie schon auf dem anderen, tauschen die beiden. */
  function nimmVonHand(p, t) {
    const q = steht(t.modul), alt = p.aktiv; if (q === p) return; wunsch[p.nr] = t.modul.schluessel;
    if (q) { q.aktiv = alt; wunsch[q.nr] = alt?.modul.schluessel ?? null; } p.aktiv = t; merkeAnsichten(); zeigeAn(p, ...q ? [q] : []);
  }
  /** Ein Name oben angetippt: nur diese App. Steht sie noch auf keinem Platz, nimmt sie den der am längsten nicht angesehenen: So sind „Zwei“ immer die beiden zuletzt angesehenen. */
  function zeigeNur(m) {
    const alter = q => { const i = benutzt.indexOf(q.aktiv?.modul.schluessel); return i < 0 ? 99 : i; }, [a, b] = plaetze;
    const q = steht(m), p = q ?? (!b.aktiv ? a : voll !== null ? plaetze[1 - voll] : alter(a) > alter(b) ? a : b);
    selbst = true; benutzt = [m.schluessel, ...benutzt.filter(x => x !== m.schluessel)]; voll = b.aktiv ? p.nr : null;
    if (q) { merkeAnsichten(); return maleBuehne(); }
    let t = treffer.find(t => t.modul === m); if (!t) treffer = [...treffer, t = { modul:m, ids:[], wie:'ganz' }];
    nimmVonHand(p, t);
  }
  /** Eine von zwei Ansichten weg, die andere bekommt den ganzen Platz */
  function schliesse(p) { voll = null; const [a, b] = plaetze; if (!p.nr) { a.aktiv = b.aktiv; wunsch.reverse(); wunsch[0] = a.aktiv.modul.schluessel; } teile2(false); if (!p.nr) zeigePlatz(a); }
  function teile2(an) {
    const [a, b] = plaetze; zwei = an; merkeAnsichten(); if (!an) { b.aktiv = null; return zeigeAn(); }
    const rest = treffer.filter(t => t.modul !== a.aktiv?.modul).sort((x, y) => reihe(x) - reihe(y)); b.aktiv = rest.find(t => t.modul.schluessel === wunsch[1]) ?? rest[0] ?? null; zeigeAn(b);
  }
  function zeigeAn(...neu) { maleBuehne(); maleGriffe(); neu.forEach(zeigePlatz); }
  async function zeigePlatz(p) {
    const t = p.aktiv; if (!t) return void (p.was.textContent = '');
    const name = t.ids.length === 1 ? (await huelle.dinge(t.ids))[0]?.name : null; if (p.aktiv !== t) return;
    // Die Überschrift des Fensters sagt, was darin steht; darunter nur noch, was man sich nicht denken kann
    p.was.textContent = name ?? ''; maleLeiste(); const eins = huelle.wahl !== t.ids[0] ? name : null;
    p.wie.textContent = t.wie === 'gleich' ? (t.ids.length === 1 ? '' : `Zeigt ${t.ids.length} Stellen, an denen das vorkommt.`) : t.wie === 'betrifft' ? (eins ? `Betrifft „${eins}“.` : `Zeigt ${t.ids.length} betroffene Stellen.`) : t.wie === 'vorkommen' ? (eins ? `Kommt vor bei „${eins}“.` : `Zeigt ${t.ids.length} Stellen, bei denen das vorkommt.`) : t.wie === 'teile' && eins ? `Zeigt „${eins}“ daraus.` : t.wie === 'ganz' && ding ? `Zu „${ding.name}“ gibt es hier nichts Eigenes.` : t.wie === 'oberbegriff' && eins ? `Zeigt den Oberbegriff „${eins}“.` : '';
    const langsam = setTimeout(() => p.aktiv === t && melde(p, 'Wird geladen …'), 600);
    try { await t.modul.zeige(t.ids, huelle.wahl); if (p.aktiv === t) melde(p); } catch (f) { if (p.aktiv === t) melde(p, f.message); } finally { clearTimeout(langsam); }
  }
  /** Übersicht einer App: Ansichten, die auch ohne ausgewähltes Ding etwas Ganzes zeigen, dürfen das */
  function zeigeGanz() {
    neueWahl(); const alt = plaetze.map(p => p.aktiv?.modul); treffer = huelle.module.filter(m => m.ganz && m.kannst('zeige')).map(modul => ({ modul, ids:[], wie:'genau' })); if (!treffer.length) return ohneAnsicht();
    for (const p of plaetze) { const frei = treffer.filter(t => p.nr === 0 || t.modul !== plaetze[0].aktiv.modul); p.aktiv = p.nr && !zwei ? null : frei.find(t => t.modul === alt[p.nr]) ?? frei.find(t => t.modul.schluessel === wunsch[p.nr]) ?? frei[0] ?? null; }
    zeigeAn(...plaetze);
  }
  function ohneAnsicht() { treffer = []; plaetze.forEach(p => p.aktiv = null); maleBuehne(); }
  /** Füllt die Plätze: zuerst, was von Hand gewählt wurde, sonst das Passendste. Wechselt nie von selbst, wenn schon etwas steht.
      melder: die Ansicht, in der getippt wurde, sie bleibt stehen. bleib: Es hat sich nur an den Bausteinen etwas geändert. */
  async function suchAnsichten(id, { melder, bleib } = {}) {
    const gilt = neueWahl(), fest = new Map(), vorher = plaetze.map(p => p.aktiv?.modul), offen = () => plaetze.slice(0, zwei ? 2 : 1);
    const nimm = jetzt => { if (!gilt()) return; const neu = [];
      // Die gewählten Apps bleiben stehen, auch wenn eine hierzu nichts Eigenes hat: Sie zeigt dann ihr Ganzes
      if (jetzt === 'ende' && app.ansichten && treffer.length) for (const p of offen()) { const m = !fest.has(p.nr) && huelle.module.find(m => m.schluessel === wunsch[p.nr]);
        if (m?.ganz && !treffer.some(t => t.modul === m || !(selbst && appModule().length > 2) && m.schluessel !== frisch && !wunsch.includes(t.modul.schluessel))) treffer = [...treffer, { modul:m, ids:[], wie:'ganz' }]; }
      for (const p of offen()) { if (fest.has(p.nr)) continue;
        const frei = treffer.filter(t => ![...fest.values()].includes(t.modul) && (t.modul !== melder || vorher[p.nr] === melder)), alt = frei.find(t => t.modul === vorher[p.nr]);
        const lieb = frei.find(t => t.modul.schluessel === wunsch[p.nr]), wartet = frisch && wunsch[p.nr] === frisch, fremd = t => zwei && t.modul.schluessel === wunsch[1 - p.nr], beste = [...frei].sort((a, b) => fremd(a) - fremd(b) || reihe(a) - reihe(b))[0];
        const t = (melder && vorher[p.nr] === melder && alt) || lieb || !wartet && bleib && alt || jetzt && beste && (jetzt === 'ende' || !wartet) && (jetzt === 'ende' || !fremd(beste)) && beste;
        if (t) { fest.set(p.nr, t.modul); p.aktiv = t; neu.push(p); } else if (jetzt === 'ende') p.aktiv = null; }
      if (!treffer.length) { if (jetzt === 'ende') ohneAnsicht(); return; }
      // Bis alles feststeht, darf keine Ansicht auf zwei Plätzen stehen
      for (const p of plaetze) if (!offen().includes(p) || !fest.has(p.nr) && [...fest.values()].includes(p.aktiv?.modul)) p.aktiv = null;
      if (neu.length) zeigeAn(...neu); else if (fest.size || jetzt === 'ende') maleBuehne(); };
    let neues = false; const frueh = setTimeout(() => neues && nimm(true), 700);   // vorher stehen in `treffer` noch die des vorigen Dings
    const alle = await huelle.ansichtenFuer(id, { gilt, bei:t => { if (!gilt()) return; neues = true; treffer = t; trefferFuer = id; nimm(huelle.module.filter(m => m.kannst('kennt')).length === t.length); } });
    clearTimeout(frueh); if (!gilt()) return; treffer = alle; trefferFuer = id; nimm('ende');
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

  // ---------- Eigenes abgleichen ----------
  const eintragVon = m => [...steckt].find(([, x]) => x === m)?.[0], istEigen = m => { const t = eintragVon(m); return t !== undefined && (typeof t !== 'string' || !!P.k(t).abgleichen); };
  const abgleich = new Abgleich({ huelle, merke:merkeDir, istEigen, bringtMit:() => [...steckt.keys()].map(t => P.k(t)?.namen).filter(Boolean) }), frageNach = abgleichFenster($('abgleich'), { abgleich, sag, zu:() => bildchen('m6 4.6 6 6 6-6L19.4 6l-6 6 6 6-1.4 1.4-6-6-6 6L4.6 18l6-6-6-6z') });
  const bestaetigt = huelle.eigene; huelle.eigene = ids => [...bestaetigt(ids), ...quer.filter(q => ids.includes(q.von) || ids.includes(q.nach))];
  let gleichUhr; const sucheGleiches = () => { clearTimeout(gleichUhr); gleichUhr = setTimeout(() => abgleich.suche().catch(console.error), 600); };
  abgleich.addEventListener('offen', ev => { maleLeiste(); if (!ding) return maleUebersicht(); if (!ev.detail?.entschieden && !istEigen(huelle.quelleVon(ding.id))) return; maleKarte(ding, karteGilt()).catch(console.error); suchAnsichten(ding.id, { bleib:true }); });

  // ---------- Karte und Pfad ----------
  /** Was zu Eigenem zu sagen ist: noch keins da, oder es gibt etwas davon schon. Steht auf der Karte, und wo die zu ist, in der Leiste über den Ansichten */
  function hinweisEigenes() {
    const leer = [...steckt].find(([, m]) => istEigen(m) && m.stoerung), n = abgleich.offen.length;
    const an = leer && katalog.find(k => k.eigenes?.inhalt === leer[0])?.eigenes.adresse;
    return [n && { text:n > 1 ? `${n} deiner Einträge gibt es anscheinend schon.` : 'Einen deiner Einträge gibt es anscheinend schon.', knopf:h('button.knopf.haupt', { onclick:() => frageNach() }, 'Vergleichen') },
      leer && { text:leer[1].stoerung, knopf:an ? h('a.knopf', { href:an, target:'_blank' }, 'Anlegen') : '' }].filter(Boolean);
  }
  // Von Hand: Man startet bei einem eigenen Eintrag und tippt dann an, was dasselbe ist, egal in welcher Ansicht oder über die Suche.
  let hand = null; const eigener = d => !!d && istEigen(huelle.quelleVon(d.id)), paketVon = d => d.id.split('/')[0];
  const kannVonHand = d => eigener(d) && !abgleich.verbunden(d.id) && !huelle.pakete().some(p => p.wurzel === d.id) && huelle.module.some(m => m.kannst('benannt') && !istEigen(m));
  function vonHand(d) { hand = d && { id:d.id, name:d.name, ziel:null }; if (hand) { voll = null; maleBuehne(); } maleLeiste(); }
  function verbindeHand() { const { id, ziel } = hand; vonHand(null); sag(abgleich.verbinde(id, ziel.id) ? 'Verbunden' : 'Das ließ sich nicht merken'); waehle(id); }
  const ruhig = () => merkeDir.lies('ohneHand') ?? [];
  function handLeiste() {
    const weg = (name, tu) => h('button.knopf', { onclick:tu }, name);
    if (hand) return { an:true, text:hand.ziel ? `Ist „${hand.name}“ dasselbe wie „${hand.ziel.name}“?` : `Tippe an oder suche, was „${hand.name}“ ist.`, knopf:[hand.ziel && h('button.knopf.haupt', { onclick:verbindeHand }, 'Verbinden'), weg('Abbrechen', () => vonHand(null))] };
    if (!kannVonHand(ding) || ruhig().includes(paketVon(ding))) return null; const d = ding;
    return { text:`„${d.name}“ ist noch mit nichts verbunden.`, knopf:[weg('Verbinden', () => vonHand(d)), h('button.still', { title:'Für dieses Thema nicht mehr fragen', ariaLabel:'Für dieses Thema nicht mehr fragen', onclick:() => { merkeDir.schreib('ohneHand', [...ruhig(), paketVon(d)]); maleLeiste(); } }, bildchen('m6 4.6 6 6 6-6L19.4 6l-6 6 6 6-1.4 1.4-6-6-6 6L4.6 18l6-6-6-6z'))] };
  }
  /** Wo die Karte zu ist, stehen Querverweise in der Leiste, sonst sähe man sie am Handy nie. Wann die Leiste zu sehen ist, steht in huelle.css. */
  let weiter = []; const querLeiste = () => { // Nur Dasselbe zählt: Anderes aus einem Fenster darf man antippen, um dorthin zu gehen
    const doppelt = d => quer.some(q => q.art === 'gleich' && [q.von, q.nach].includes(d.id) && [q.von, q.nach].includes(ding.id)) && plaetze.some(p => p.aktiv?.ids.includes(d.id));
    const neu = ding ? weiter.filter(d => !doppelt(d)) : [];
    return neu.length ? { quer:true, text:'Mehr dazu:', knopf:neu.slice(0, 3).map(d => h('button.knopf', { onclick:() => waehle(d.id) }, d.name)) } : null; };
  function maleLeiste() { const w = hand ? handLeiste() : hinweisEigenes()[0] ?? querLeiste() ?? handLeiste(), o = $('leiste'); o.hidden = !w; o.classList.toggle('an', !!w?.an); o.classList.toggle('quer', !!w?.quer); o.replaceChildren(...w ? [h('span', null, w.text), h('span.knoepfe', null, w.knopf)] : []); }
  const chip = d => h('button', { onclick:() => waehle(d.id) }, abgleich.verbunden(d.id) ? '↔ ' : '', d.name);
  function einige(ds, n = 12, mehr) { const e = h('div.chips', null, ds.slice(0, n).map(chip)); if (ds.length > n || mehr) e.append(h('button.mehr', { onclick:async ev => { ev.target.disabled = true; const alle = mehr ? await mehr() : ds; ev.target.remove(); e.append(...alle.slice(n).map(chip)); } }, 'Mehr zeigen')); return e; }
  /** Wo man zuletzt war, für „Weitermachen“ auf der Startseite */
  function merkeZuletzt() {
    if (app.id === null) return; const vor = merkeDir.lies('zuletzt'), adr = appAdresse(), alt = vor?.adresse.split('#')[0] === adr ? vor : null;
    merkeDir.schreib('zuletzt', { adresse:adr + (ding ? wege(ding.id) : alt?.adresse.slice(adr.length) ?? ''), name:app.name, ding:ding?.name ?? alt?.ding ?? null, apps:appsIn(teile), farbe:app.farbe });
  }
  function malePfad() {
    merkeZuletzt();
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
    weiter = amAnderenEnde(d.id).map(i => namen.get(i)).filter(Boolean); maleLeiste();
    const gleich = v.filter(x => x.art === 'gleich').map(x => namen.get(andere(x))).filter(Boolean), rest = v.filter(x => x.art !== 'gleich' && x.von !== x.nach && namen.has(andere(x)));
    const gruppen = Map.groupBy(rest, x => (x.gerichtet === false ? '' : x.von === d.id ? '→ ' : '← ') + (x.name ?? 'verbunden mit'));
    unten.append(...[
      abgleich.offen.some(x => x.id === d.id) && h('section.schongibts', null, h('p', null, 'Das gibt es anscheinend schon.'), h('button.knopf', { onclick:() => frageNach({ nur:d.id }) }, 'Vergleichen')),
      gleich.length && h('section', null, h('h2', null, 'Dasselbe woanders'), einige(await mitOber(gleich)), eigener(d) && abgleich.verbunden(d.id) && h('button.loese', { onclick:() => { abgleich.loese(d.id); sag('Verbindung gelöst'); } }, 'Verbindung lösen')),
      kannVonHand(d) && !abgleich.offen.some(x => x.id === d.id) && h('section.schongibts', null, h('p', null, 'Gibt es das schon woanders? Dann zeige, was dasselbe ist.'), h('button.knopf', { onclick:() => vonHand(d) }, 'Selbst verbinden')),
      t.gesamt && h('section', null, h('h2', null, 'Teile ', h('span', null, t.gesamt.toLocaleString('de-DE'))), einige(t.dinge, 12, t.gesamt > 12 ? async () => (await huelle.teile({ ids:[d.id], anzahl:200 })).dinge : null)),
      gruppen.size && h('section', null, h('h2', null, 'Verbindungen'), [...gruppen].map(([n, x]) => { const texte = [...new Set(x.map(y => y.text).filter(Boolean))]; return h('div.bind', null, h('small', null, n), einige([...new Map(x.map(y => [andere(y), namen.get(andere(y))])).values()]), texte.length === 1 ? h('p', null, texte[0]) : null); })),
    ].filter(Boolean)); for (const s of [...unten.children].slice(1)) s.style.marginTop = '18px';
  }
  async function mitOber(ds) {   // „Sauerstoff“ in Wasser und in Ethanol auseinanderhalten
    const ober = new Map((await huelle.dinge([...new Set(ds.map(d => d.teilVon).filter(Boolean))])).map(d => [d.id, d.name]));
    return ds.map(d => ({ id:d.id, name:ober.has(d.teilVon) && ober.get(d.teilVon) !== d.name ? `${d.name} (${ober.get(d.teilVon)})` : d.name }));
  }
  function maleUebersicht() {
    karteGilt(); ding = null; maleLeiste(); ahnen = []; huelle.wahl = null; if (beobachtet) huelle.beobachte([beobachtet], false); beobachtet = null;
    zeigeGanz(); malePfad(); document.title = app.name + ' · Baukasten';
    const alle = huelle.pakete().filter(x => !huelle.quelleVon(x.id + '/')?.leise), meine = alle.filter(x => istEigen(huelle.quelleVon(x.id + '/'))), p = alle.filter(x => !meine.includes(x)), bsp = (app.beispiele ?? []);
    const inhalte = l => einige(l.filter(x => x.wurzel).map(x => ({ id:x.wurzel, name:x.name })), 30);
    $('karte').replaceChildren(app.beispiel ? h('span.marke', null, 'Beispiel') : '', h('h1', null, app.name), h('p', null, app.text ?? ''),
      bsp.length ? h('section', null, h('h2', null, 'Zum Ausprobieren'), einige(bsp)) : '',
      ...hinweisEigenes().map(w => h('section.schongibts', null, h('p', null, w.text), w.knopf)),
      meine.length ? h('section', null, h('h2', null, 'Von dir'), inhalte(meine)) : '',
      p.length ? h('section', null, h('h2', null, 'Inhalte'), inhalte(p)) : meine.length ? '' : h('p.leer', null, huelle.module.some(m => !m.kann.length && !m.fehler) ? 'Inhalte werden geladen …' : 'Noch kein Inhalt. Tippe oben rechts auf „Bausteine“ und lege einen Inhalt ein.'));
  }
  const karteGilt = letzte();

  // ---------- Auswahl ----------
  function geh(h) { if (location.hash !== h) history.pushState(null, '', h); folge(); }
  // Wer selbst irgendwohin geht, bekommt nicht hinterher noch den Anfang vorgesetzt
  function folge() { const id = ausAdresse(); erste = erstesPaket = false; if (id.includes('/')) waehle(id, 0); else { huelle.lass(); maleUebersicht(); } }
  let erste = true, erstesPaket = location.hash === '';
  huelle.addEventListener('gewaehlt', async ev => {
    frisch = null; const { id, ding:d } = ev.detail, gilt = karteGilt(), melder = ev.detail.modul && steht(ev.detail.modul) ? ev.detail.modul : null; if (ding?.id !== id) weiter = []; ding = d; if (hand && id !== hand.id) hand.ziel = eigener(d) ? null : { id, name:d.name }; maleLeiste();
    holeDazu([id, ...amAnderenEnde(id)]);
    if (location.hash !== wege(id)) history[erste ? 'replaceState' : 'pushState'](null, '', wege(id)); erste = erstesPaket = false;
    $('treffer').hidden = true; document.title = d.name + ' · Baukasten';
    if (beobachtet !== id) { if (beobachtet) huelle.beobachte([beobachtet], false); huelle.beobachte([beobachtet = id], true); }
    const kette = [], gesehen = new Set([id]); ahnen = []; malePfad();
    maleKarte(d, gilt).catch(console.error); suchAnsichten(id, { melder });
    for (let x = d; x?.teilVon && !gesehen.has(x.teilVon);) { gesehen.add(x.teilVon); [x] = await huelle.dinge([x.teilVon]); if (x) kette.push(x); if (!gilt()) return; }
    ahnen = kette; malePfad(); maleGriffe();
  });
  huelle.addEventListener('wert', ev => { for (const w of ev.detail.werte) if (ding && w.id === ding.id) { ding.eigenschaften = { ...ding.eigenschaften, ...w.eigenschaften }; maleWerte(wertFelder); } });
  huelle.addEventListener('unbekannt', ev => { const { id, name, modul } = ev.detail; if (id && holeDazu([id])) return void huelle.waehle(id, modul, 15000); if (name) { $('suche').value = name; suche(); } else if (id && modul && huelle.quelleVon(id)) console.info('unbekannt', id);   // eine App zeigt etwas, wozu sonst niemand etwas hat: Die anderen bleiben, wo sie sind
    else { sag('Das gibt es hier nicht'); if (!ding) maleUebersicht(); console.info('unbekannt', id); } });
  huelle.addEventListener('geaendert', ev => { sucheGleiches(); if (ding?.id.startsWith(ev.detail.paket + '/')) waehle(ding.id); else if (!ding) maleUebersicht(); });
  let warte; const lage = () => JSON.stringify([huelle.pakete().map(p => [p.id, p.modul]), huelle.module.filter(m => m.kannst('kennt')).map(m => [m.schluessel, m.ganz])]);
  huelle.addEventListener('module', () => { if (dabei) { nochmal = true; return; } gleicheAb(); nachModul(); });
  function nachModul() {
    $('bausteine').querySelector('i').hidden = !huelle.module.some(m => !m.leise && (m.fehler || m.stoerung) || m.doppelt.length && !imWechsel()); maleGriffe(); maleLeiste(); bausteine.male();
    clearTimeout(warte); warte = setTimeout(async () => { const s = lage(); if (s === sichten) return; sichten = s; sucheGleiches();
      if (ding) { const alt = ding, [neu] = await huelle.dinge([ding.id]); if (ding !== alt) return; if (!neu) { geh('#alles'); if (app.start) waehle(app.start, 15000); return; } ding = neu; maleKarte(ding, karteGilt()).catch(console.error); suchAnsichten(ding.id, { bleib:true }); } else if (!app.id && erstesPaket && huelle.pakete().length === 1 && huelle.pakete()[0].wurzel) { erstesPaket = false; erste = true; waehle(huelle.pakete()[0].wurzel); }   // ein einzelner Baustein zeigt sich gleich selbst
      else { const eigen = erstesPaket && !app.start && app.wahl?.some(t => P.k(t)?.abgleichen) && huelle.pakete().find(p => p.wurzel && istEigen(huelle.quelleVon(p.id + '/'))); if (eigen) { erste = true; waehle(eigen.wurzel); } else if (!erste || !startId) maleUebersicht(); } }, 250);   // mit Eigenem geöffnet: Das Neueste steht gleich da
  }
  // Zurück führt zu dem, was man vorher ansah, in der App, die jetzt läuft
  addEventListener('popstate', () => { if (app.ansichten && location.search !== appAdresse()) history.replaceState(null, '', appAdresse() + location.hash); folge(); });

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

  // ---------- Meine Bausteine ----------
  const bausteine = lager($('lager'), { platten:P, teile:() => teile, kaputt, modulVon, dazu, tausche, sag, bildchen, imWechsel, gleiche:{ gibt:m => !!m && istEigen(m) && m.kannst('namen'), oeffne:modul => { $('lager').close(); frageNach({ modul }); } },
    apps:app.ansichten && { ids:() => appsIn(teile), themen:() => [...steckt.keys()].filter(t => P.k(t)?.art === 'inhalt' && !istLeise(t)), wechsle:wechsleApps, keine:() => location.href = './' },
    anfang:() => app.id && merkeDir.lies('app:' + app.id) && (() => { merkeDir.schreib('app:' + app.id, null); location.reload(); }) });
  $('bausteine').onclick = bausteine.oeffne;

  // ---------- Los ----------
  /** ?von=ansicht&wert=…: Eine App gibt ihren eigenen Wert mit, die Ansicht dazu findet das Ding (`finde`). Mehrere Werte: der liebste zuerst. */
  const von = adresse.get('von'), werte = adresse.getAll('wert'); if (von && app.ansichten) history.replaceState(null, '', appAdresse() + location.hash);
  async function findeStart() {
    for (const ende = Date.now() + 15000; Date.now() < ende; await new Promise(ja => setTimeout(ja, 200))) { const m = huelle.module.find(m => m.schluessel === von && m.kannst('finde')); if (ding) return null;
      if (m) try { return (await m.leitung.frage('finde', { werte }, 8000)).id ?? app.start; } catch {} }
    return app.start;
  }
  const alle = gleicheAb(), leer = !P.soll(teile).some(t => P.k(t)?.art !== 'ansicht'); malePfad();
  const startId = leer ? null : ausAdresse().includes('/') ? ausAdresse() : location.hash === '#alles' ? null : app.start;
  const sucht = !leer && von && werte.length > 0;   // auch eine App allein, ohne festen Anfang, kann ihren Wert mitgeben
  if (!startId && !sucht) { erste = false; maleUebersicht(); if (leer) bausteine.oeffne(); }
  else { $('karte').replaceChildren(h('p.leer', null, 'Wird geladen …')); $('app').classList.add('ohne');
    Promise.race([Promise.allSettled(alle), new Promise(ja => setTimeout(ja, 1500))]).then(async () => { const id = sucht ? await findeStart() : startId; if (id && erste) waehle(id, 15000); else if (!id && !ding) { erste = false; maleUebersicht(); } }); }
}
