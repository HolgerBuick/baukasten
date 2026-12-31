// Die Oberfläche: Startseite, Suche, Pfad, Bühne mit den Apps, Bausteine. Kennt kein Fachgebiet und zeigt selbst keinen Inhalt: Das tun nur die gewählten Apps.
import { Huelle } from './kern.js';
import { h, zeig, letzte, bildchen, ZEICHEN } from './ansicht.js';
import { bereich } from './mitnehmen.js';
import { Platten } from './platten.js';
import { Gruppen } from './gruppen.js';
import { lager } from './lager.js';
import { startseite } from './start.js';
import { Abgleich, abgleichFenster } from './abgleich.js';
import { suche as sucheIn } from './suche.js';
import { Gewohnheit, vorschlag } from './vorschlag.js';
const $ = id => document.getElementById(id), json = async p => (await fetch(new URL(p, import.meta.url))).json();
const merkeDir = { lies:k => { try { return JSON.parse(localStorage.getItem('baukasten:' + k)); } catch { return null; } },
  schreib:(k, w) => { try { w == null ? localStorage.removeItem('baukasten:' + k) : localStorage.setItem('baukasten:' + k, JSON.stringify(w)); return true; } catch { return false; } } };
/** Eine Meldung unten, auf Wunsch mit einem Knopf {name, tu} */
let uhr; function sag(t, knopf) { const e = $('toast'), weg = () => e.hidden = true; e.replaceChildren(h('span', null, t), knopf ? h('button', { type:'button', onclick:() => { weg(); knopf.tu(); } }, knopf.name) : ''); e.hidden = false; clearTimeout(uhr); uhr = setTimeout(weg, knopf ? 9000 : 5000); }

const [katalog, vorgaben, grund, quer] = await Promise.all(['katalog.json', 'gruppen.json', 'platten.json', 'inhalte/querverweise.json'].map(json));
const P = new Platten(katalog, grund), gruppen = new Gruppen({ P, ...vorgaben, merke:merkeDir }), gleichViel = (a, b) => a.length === b.length && a.every(x => b.includes(x));
// Was offen ist, steht ganz in der Adresse (platten.js, `zusammen`). Dieselbe Auswahl hat immer dieselbe Adresse, auch wenn ein Link sie anders schreibt.
const adresse = new URLSearchParams(location.search); let app = gruppen.vonAdresse(location.search);
if (app) history.replaceState(null, '', app.adresse + location.hash);

// Menü ⋯ oben rechts, auf der Startseite und in jeder App
addEventListener('click', e => { if (e.target.closest('.hb-mehr')) $('mehr').showModal(); else if (e.target === $('mehr') || e.target.closest('#mehr .kopf button')) $('mehr').close(); });
const male = () => { $('start').replaceChildren(); startseite($('start'), { P, gruppen, zuletzt:merkeDir.lies('zuletzt'), unten:bereich(katalog), sag }); };
if (app) starteApp(); else {
  $('start').hidden = false; male();
  // Gruppen, die von einem anderen Gerät kommen, erscheinen gleich (stand.js). Wer gerade tippt, wird nicht gestört.
  addEventListener('hb-stand', e => { if (e.detail.keys.includes('baukasten:gruppen') && !$('start').contains(document.activeElement?.closest('input'))) male(); });
}

function starteApp() {
  $('app').hidden = false; document.title = app.name + ' · Baukasten';
  const huelle = new Huelle(), buehne = $('buehne'), neueWahl = letzte(), neueSuche = letzte();
  let ding = null, ahnen = [], treffer = [], beobachtet = null, sichten = '';
  const wege = id => '#' + encodeURIComponent(id).replaceAll('%2F', '/'), ausAdresse = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };
  const waehle = (id, geduld) => huelle.waehle(id, null, holeDazu([id]) ? 15000 : geduld);

  // ---------- Bausteine einstecken ----------
  let teile = app.module;
  const steckt = new Map();   // Kennung im Katalog → Modul
  function stecke(t) {
    const k = P.k(t), inhalt = k.art === 'inhalt', p = inhalt ? huelle.stecke(k) : huelle.stecke(k, buehne), m = huelle.module.at(-1);
    m.schluessel = t; m.ruht = true; m.rahmen.hidden = !inhalt; steckt.set(t, m); return p;
  }
  const modulVon = t => steckt.get(t), bereit = m => m?.wunsch.length || m?.fehler || m?.stoerung;
  const kaputt = t => { const m = modulVon(t); return !!m && !!(m.fehler || m.stoerung) && !m.wunsch.length; };
  // Querverweise führen von einem Thema ins andere. Den Inhalt am anderen Ende holt die Hülle erst, wenn man an so einer Stelle ist.
  // Er ist dann `leise`: Verbindungen und Ansichten finden ihn, Suche und Übersicht bleiben beim Thema der App.
  // `nebenbei`: Eigenes, das man in einer der Apps anlegen kann. So folgen die anderen auch dabei; verglichen wird es nur auf Wunsch.
  let allesDa = null; const geholt = new Set(), nebenbei = () => app.apps.map(id => P.k(id).eigenes?.inhalt).filter(Boolean), soll = () => P.soll([...teile, ...geholt, ...nebenbei()], kaputt), paketIn = id => id.split('/')[0];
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
      for (const t of jetzt) if (!steckt.has(t)) neu.push(stecke(t));
      for (const [t, m] of [...steckt]) { const leise = !eigentlich.includes(t); if (leise !== !!m.leise) gezogen = true; m.leise = leise; if (jetzt.includes(t)) continue;
        if (P.k(t).art === 'inhalt' && !jetzt.every(u => u === t || P.k(u).art !== 'inhalt' || P.k(u).platte !== P.k(t).platte || bereit(steckt.get(u)))) continue;
        steckt.delete(t); gezogen = true; huelle.ziehe(m); }
    } while (nochmal); dabei = false; if (gezogen) { gezogen = false; raeumeAuf(); nachModul(); } return neu;
  }
  const imWechsel = () => { const jetzt = soll(); return [...steckt.keys()].some(t => !jetzt.includes(t)); };
  const istLeise = t => !!steckt.get(t)?.leise;
  const themen = () => [...steckt.keys()].filter(t => P.k(t).art === 'inhalt' && !istLeise(t));
  /** Genau diese Apps. `mit`: nur dieser Inhalt; null: ohne das Eigene, das auf Wunsch dabei war. Ohne `mit` bleibt das Thema, das gerade da ist, solange jede App etwas damit anfangen kann. */
  function wechsleApps(ids, mit) {
    if (mit === undefined && gleichViel(ids, app.apps)) return;
    const je = ids.map(id => P.mitVon(P.k(id), ids)), alle = [...new Set(je.flat())], schon = mit === null ? [] : alle.filter(id => themen().includes(id)), bleibt = schon.length < alle.length && je.every(l => l.some(id => schon.includes(id)));
    const eigenes = mit === null ? [] : app.mit.filter(id => P.k(id).abgleichen), ziel = gruppen.von(ids, [...mit ? [mit] : bleibt ? schon : [], ...eigenes]);
    if (!ziel || ziel.adresse === app.adresse) return; gruppen.merke(ziel); zieheUm(gruppen.von(ziel.apps, ziel.mit));
  }
  /** Aus der Gruppe wird ohne Neuladen eine andere: Was bleibt, läuft weiter, was neu ist, steht gleich da */
  function zieheUm(ziel) {
    const neu = ziel.apps, da = wunsch.filter(id => neu.includes(id)), dazu = neu.filter(id => !teile.includes(id)), rest = neu.filter(id => !da.includes(id) && !dazu.includes(id)), w = dazu.length ? [...da.slice(0, 1), ...dazu, ...da.slice(1), ...rest] : [...da, ...rest];
    const vomEigenen = eigener(ding); if (zwilling && !neu.includes(zwilling.basis.schluessel)) { const q = steht(zwilling); if (q) q.aktiv = null; lassZwilling(); raeumeAuf(); } app = ziel; frisch = dazu[0] ?? null; [wunsch[0], wunsch[1]] = [w[0] ?? null, w[1] ?? null]; zwei = !!w[1]; selbst = false; merkeAnsichten(); erste = false;
    geholt.clear(); allesDa = null; teile = ziel.module; const bleibtDa = P.soll(teile, kaputt); if (ding && bleibtDa.includes(P.bringer(paketIn(ding.id), bleibtDa)?.id)) merkeVor(amAnderenEnde(ding.id));
    history.replaceState(null, '', app.adresse + location.hash); for (const p of gleicheAb()) p.then(m => m.fehler && m.fehler !== 'entfernt' && sag(`${m.name}: ${m.fehler}`)); malePfad();
    if (vomEigenen && !eigener(ding)) geh('#alles');   // Eigenes herausgenommen: Es bleibt nur nebenbei da, zu sehen ist wieder das Thema der Apps
    if (!ding) { maleUebersicht(); if (app.start) waehle(app.start, 15000); }
  }

  // ---------- Dieselbe App zweimal ----------
  // Höchstens eine zweite Ausgabe (`zwilling`, Kennung mit „~2“). Sie zeigt nur, steht nicht in `steckt` und geht, sobald sie auf keinem Platz mehr gewünscht ist.
  let zwilling = null, zuletztAn = 0;
  const basis = m => m?.basis ?? m, ZWEI = '~2';
  function holeZwilling(m) {
    if (zwilling?.basis === m) return zwilling; lassZwilling();
    const k = P.k(m.schluessel), geladen = huelle.stecke({ ...k, name:k.name + ' 2' }, buehne, undefined, true);
    zwilling = Object.assign(huelle.module.at(-1), { schluessel:m.schluessel + ZWEI, basis:m, geladen, ruht:true }); zwilling.rahmen.hidden = true; return zwilling;
  }
  function lassZwilling() { const z = zwilling; if (!z) return; zwilling = null; treffer = treffer.filter(t => t.modul !== z); huelle.ziehe(z); }
  /** Stehen beide Fenster auf derselben App */
  const gleicheBeide = () => { const [a, b] = plaetze; return !!a.aktiv && !!b.aktiv && basis(a.aktiv.modul) === basis(b.aktiv.modul); };
  /** Zwei gleiche Körper mit geschlossener Kette: Sie sind doch verbunden und markieren gemeinsam */
  const gekoppelt = () => verbunden && plaetze.every(p => p.aktiv?.modul.dreht);
  /** Die zweite Ausgabe kommt nie von selbst auf einen Platz */
  const darf = (m, p, vorher) => !m.basis || vorher === m || wunsch[p.nr] === m.schluessel;
  /** Die App `m` auf beide Plätze: `ziel` bekommt die neue Ausgabe, der andere behält, was er hat */
  function zweimal(m, ziel) {
    const [a, b] = plaetze, p = ziel ?? (basis(a.aktiv?.modul) === m ? b : a), q = plaetze[1 - p.nr];
    if (basis(q.aktiv?.modul) !== m) { q.aktiv = nimmAuf(m); wunsch[q.nr] = m.schluessel; zeigePlatz(q); }
    const erst = q.aktiv.modul, neu = erst === m ? holeZwilling(m) : m, t = etwasVon(m) ?? { ids:[], wie:'ganz' };
    const eintrag = { modul:neu, ids:[...t.ids], wie:t.wie }; treffer = [...treffer.filter(x => x.modul !== neu), eintrag];
    p.aktiv = eintrag; wunsch[p.nr] = neu.schluessel; zwei = true; selbst = true; zuletztAn = p.nr; merkeAnsichten(); zeigeAn(p);
  }
  // Teilen (VERTRAG.md, „Gemeinsame Bedienung“): Ist klar, was man will, geht es gleich im zweiten Fenster auf (vorschlag.js).
  // Sonst geht es leer auf und fragt selbst, was hinein soll, auch die App, die schon zu sehen ist.
  let fragt = false; const gewohnt = new Gewohnheit(merkeDir), kennung = m => basis(m).schluessel;
  /** Was ohne Frage ins zweite Fenster soll; undefined: fragen */
  function vermutlich(apps) {
    const vorn = kennung(plaetze[0].aktiv.modul), braucht = (a, b) => !!P.k(a).voraus?.includes(b);
    const id = vorschlag(vorn, apps.filter(etwasVon).map(m => { const id = m.schluessel, t = ding && trefferFuer === ding.id && treffer.find(t => t.modul === m);
      return { id, hat:!t || !t.ids.length || t.wie === 'ganz' ? null : t.wie === 'genau' || t.wie === 'gleich' ? 'genau' : 'etwas',
        partner:id !== vorn && app.ansichten.includes(id) && app.ansichten.includes(vorn), braucht:braucht(id, vorn) || braucht(vorn, id) }; }), gewohnt.lies());
    return apps.find(m => m.schluessel === id);
  }
  function teileFenster() {
    const apps = appModule(); if (!fragt && apps.length === 1) return zweimal(apps[0]);
    const m = !fragt && plaetze[0].aktiv && vermutlich(apps); if (m) return fuelle(m); fragt = !fragt; maleBuehne();
  }
  function fuelle(m) {
    const [a, b] = plaetze; fragt = false; selbst = true; if (basis(a.aktiv?.modul) === m) return zweimal(m, b); zwei = true; return nimmVonHand(b, nimmAuf(m));
  }

  // ---------- Ansichten ----------
  // Zwei Plätze auf der Bühne, jeder mit Reitern, Meldung und Fuß. Der zweite ist nur offen, wenn es zwei Apps gibt und man ihn will.
  // Die Rahmen der Ansichten ziehen nie um (sonst laden sie neu), sie bekommen nur gesagt, auf welchem Platz sie stehen.
  const plaetze = [0, 1].map(nr => { const p = { nr, aktiv:null, reiter:h('div.reiter', { role:'group', ariaLabel:nr ? 'Zweite Ansicht wählen' : 'Ansicht wählen' }), meldung:h('p.meldung', { hidden:true }), wie:h('span.wie'), griffe:h('div.leiste') };
    p.fuss = h('div.fuss', null, p.wie, p.griffe); p.alle = [p.reiter, p.meldung, p.fuss]; p.alle.forEach(e => e.dataset.platz = nr); buehne.append(...p.alle); return p; });
  // Zwei Ansichten: am Handy oben die Umschalter (eine oder beide), dazwischen ein Balken zum Ziehen. In jeder App gleich.
  const frage = h('div.teilwahl', { role:'group', ariaLabel:'Was soll in das zweite Fenster?', hidden:true }); frage.dataset.platz = 1; frage.dataset.hbZurueck = '.teilwahl .hb-zu';
  const ecke = $('ecke'), kopf = document.querySelector('#app header'), breit = matchMedia('(min-width:640px)');   // breit: die Fenster stehen nebeneinander (huelle.css)
  const teiler = h('div.teiler', { role:'separator', tabIndex:0, title:'Ziehen: größer oder kleiner', ariaLabel:'Größe der beiden Ansichten', hidden:true }); buehne.append(teiler, frage);
  const gemerkt = merkeDir.lies('ansichten:' + app.adresse), stimmt = !!gemerkt?.wunsch?.every(id => !id || app.apps.includes(id.replace('~2', ''))), wunsch = [0, 1].map(i => (stimmt ? gemerkt.wunsch : app.ansichten)[i] ?? null); let frisch = null, zwei = (stimmt ? gemerkt.zwei : null) ?? !!app.ansichten[1];
  let selbst = stimmt && !!gemerkt.selbst, benutzt = (stimmt && gemerkt.benutzt) || [];
  const merkeAnsichten = () => merkeDir.schreib('ansichten:' + app.adresse, { wunsch, zwei, selbst, benutzt });
  /** Die offenen Apps in der Reihenfolge, in der sie gewählt wurden. Jede ist immer erreichbar, auch wenn sie zum Angetippten nichts hat. */
  const appModule = () => app.apps.map(t => steckt.get(t)).filter(m => m?.kannst('zeige'));
  const RANG = ['genau', 'gleich', 'betrifft', 'teile', 'oberbegriff', 'vorkommen'], reihe = t => (RANG.indexOf(t.wie) + 1 || 9) * 100 + huelle.module.indexOf(t.modul), steht = m => plaetze.find(p => p.aktiv?.modul === m);
  function melde(p, t) { p.meldung.textContent = t ?? ''; p.meldung.hidden = !t; }
  const bildknopf = (name, d, onclick, art = '') => h('button' + art, { title:name, ariaLabel:name, onclick }, bildchen(d));
  // Wer am Handy kurz den ganzen Platz bekommt. `bitte`: Die Ansicht hat ein Fenster offen und braucht kurz alles. `tippt`: Die Tastatur ist offen.
  // Am großen Bildschirm ist genug Platz, da macht huelle.css daraus nichts.
  let bitte = null, tippt = false, hoehe = [0, 0];
  function verteile() {
    const a = $('app'), eng = [bitte && steht(bitte)?.nr, tippt && plaetze.find(p => p.aktiv && p.aktiv.modul.rahmen === document.activeElement)?.nr].find(Number.isInteger);
    if (eng === undefined) delete a.dataset.voll; else a.dataset.voll = eng; a.classList.toggle('eng', eng !== undefined); a.classList.toggle('tippt', eng !== undefined && tippt);
  }
  huelle.addEventListener('platz', ev => { const { modul, ganz } = ev.detail; if (ganz) bitte = modul; else if (bitte === modul) bitte = null; else return; verteile(); });
  const schau = () => { if (innerWidth !== hoehe[0]) hoehe = [innerWidth, 0]; hoehe[1] = Math.max(hoehe[1], innerHeight); tippt = document.activeElement?.tagName === 'IFRAME' && innerHeight < hoehe[1] * .75; verteile(); };
  schau(); addEventListener('resize', schau); addEventListener('blur', () => setTimeout(schau));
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
      // Bis an den Rand gezogen: Dieses Fenster ist zu (nur am Handy)
      if (ev.type === 'pointerup' && !breit.matches && (roh < .08 || roh > .92)) { setzeAnteil(vorher); schliesse(plaetze[roh < .5 ? 0 : 1]); } else merkeDir.schreib('teiler', anteil);
    };
  };
  teiler.onkeydown = e => { const d = { ArrowUp:-.05, ArrowLeft:-.05, ArrowDown:.05, ArrowRight:.05 }[e.key]; if (d) { e.preventDefault(); setzeAnteil(anteil + d); merkeDir.schreib('teiler', anteil); } };
  const tausch = bildknopf('Ansichten tauschen', ZEICHEN.tausch, () => plaetze[1].aktiv && nimmVonHand(plaetze[0], plaetze[1].aktiv), '.tausch'); tausch.hidden = true; buehne.append(tausch);
  // Gemeinsam drehen (VERTRAG.md): Was man in einer App dreht, drehen die anderen mit. Die Kette auf dem Balken löst und verbindet, anfangs verbunden.
  let verbunden = merkeDir.lies('drehverbunden') !== false, blick = null;   // blick: { richtung, von } der zuletzt von Hand gedrehten App
  const kette = bildknopf('Gemeinsam drehen', ZEICHEN.kette, () => { verbunden = !verbunden; merkeDir.schreib('drehverbunden', verbunden); maleKette(); for (const m of huelle.module) if (m !== blick?.von) drehe(m); }, '.kette'); kette.hidden = true; buehne.append(kette);
  const maleKette = () => { kette.ariaPressed = String(verbunden); kette.title = verbunden ? 'Gemeinsam drehen: an' : 'Gemeinsam drehen: aus'; };
  const drehe = m => { if (m.dreht && !m.fehler) m.leitung.melde('drehe', { blick:verbunden && blick ? blick.richtung : null }); };
  huelle.addEventListener('gedreht', ev => { const { modul, blick:richtung } = ev.detail; blick = { richtung, von:modul }; if (verbunden) for (const m of huelle.module) if (m !== modul) drehe(m); });
  huelle.addEventListener('dreht', ev => { if (ev.detail.modul !== blick?.von) drehe(ev.detail.modul); maleBuehne(); });
  maleKette(); breit.onchange = () => maleBuehne();
  // Hat eine verdeckte Ansicht etwas zum Angetippten, glüht ihr Reiter auf und behält einen Punkt, bis man hineinschaut.
  const hin = { ding:null, gesehen:new Set(), seit:new Map() }; let trefferFuer = null;
  const sichtbar = m => !!steht(m);
  function merkeGesehen() {
    if (hin.ding !== ding?.id) { hin.ding = ding?.id; hin.gesehen.clear(); hin.seit.clear(); }
    for (const p of plaetze) if (p.aktiv && sichtbar(p.aktiv.modul)) hin.gesehen.add(p.aktiv.modul);
  }
  function glueht(t, b) {
    const m = t.modul;
    if (!ding || trefferFuer !== ding.id || !t.ids.length || t.wie === 'ganz' || sichtbar(m) || hin.gesehen.has(m)) return b;
    if (!hin.seit.has(m)) hin.seit.set(m, Date.now());
    b.dataset.hat = ''; b.ariaDescription = 'hat dazu etwas'; b.style.animationDelay = `${hin.seit.get(m) - Date.now()}ms`;   // neu gemalte Knöpfe glühen weiter, nicht von vorn
    return b;
  }
  const bildVon = m => h('img', { src:P.k(basis(m).schluessel)?.bild, alt:'' });
  /** Was diese App jetzt zeigen kann: einen Treffer, sonst ihr Ganzes. undefined: nichts */
  const etwasVon = m => treffer.find(t => t.modul === m) ?? (m.ganz ? { modul:m, ids:[], wie:'ganz' } : undefined);
  function nimmAuf(m) { const t = etwasVon(m) ?? { modul:m, ids:[], wie:'ganz' }; if (!treffer.includes(t)) treffer = [...treffer, t]; return t; }
  function maleBuehne() {
    if (zwilling && !steht(zwilling) && !wunsch.includes(zwilling.schluessel)) lassZwilling();
    const da = [...treffer].sort((a, b) => huelle.module.indexOf(a.modul) - huelle.module.indexOf(b.modul)), leer = !da.length && !plaetze.some(p => p.aktiv), kl = $('app').classList;
    $('nichts').hidden = !leer; $('nichts').textContent = !leer ? '' : ding && bereitAlle() ? `Zu „${ding.name}“ hat keine der offenen Apps etwas.` : 'Wird geladen …';
    const apps = appModule(); if (plaetze[1].aktiv || !plaetze[0].aktiv) fragt = false; const paar = !!plaetze[1].aktiv; kl.toggle('doppelt', paar || fragt);
    for (const m of huelle.module) if (m.rahmen?.parentElement === buehne) { const p = steht(m); m.ruht = !p; m.rahmen.hidden = !p; if (p) m.rahmen.dataset.platz = p.nr; }
    merkeGesehen();
    for (const p of plaetze) {
      const offen = !p.nr || p.aktiv, r = p.reiter; r.hidden = p.fuss.hidden = !offen; if (!offen) melde(p);
      const rand = h('span.rand');
      // Jedes Fenster hat seine eigene Reihe mit allen offenen Apps: Eine antippen holt sie in dieses Fenster. Läuft sie schon im anderen, ist sie dann zweimal da.
      r.replaceChildren(...apps.map(m => { const t = etwasVon(m), b = h('button', { title:m.name, ariaLabel:m.name, ariaPressed:String(m === basis(p.aktiv?.modul)), disabled:!t, onclick:() => { selbst = true; if (basis(p.aktiv?.modul) === m) return; const neben = plaetze[1 - p.nr].aktiv; if (neben) gewohnt.gewaehlt(kennung(neben.modul), m.schluessel); if (basis(plaetze[1 - p.nr].aktiv?.modul) === m) zweimal(m, p); else nimmVonHand(p, nimmAuf(m)); } }, bildVon(m)); return t ? glueht(t, b) : b; }), rand);
      r.hidden ||= apps.length < 2 && !paar;   // eine App allein: nichts zu wählen
      const an = r.querySelector('[aria-pressed=true]'); if (an) r.scrollLeft = an.offsetLeft - r.offsetLeft - (r.clientWidth - rand.offsetWidth - an.offsetWidth) / 2;
    }
    // Die Reihe des ersten Fensters steht am Handy ganz oben in der Leiste. Teilen und „–“ stehen beim Fenster: in seiner Reihe, für das erste am Handy neben dem Pfad.
    const [eins, zweite] = plaetze, r0 = eins.reiter, oben = !breit.matches;
    if (oben && r0.parentElement !== kopf) kopf.prepend(r0); if (!oben && r0.parentElement !== buehne) buehne.prepend(r0);
    kopf.classList.toggle('mitreihe', oben && !r0.hidden);
    const weg = p => bildknopf(p.aktiv.modul.name + ' wegklappen', ZEICHEN.minus, () => schliesse(p), '.zu');
    const teilen = () => { const b = bildknopf(fragt ? 'Doch nur ein Fenster' : 'Fenster teilen', ZEICHEN.zwei, teileFenster, '.teilen'); b.ariaPressed = String(fragt); return b; };
    const beim = eins.aktiv && apps.length ? paar ? weg(eins) : teilen() : null, inEcke = oben || r0.hidden;
    ecke.replaceChildren(...beim && inEcke ? [beim] : []); if (beim && !inEcke) r0.querySelector('.rand').append(beim);
    if (paar) zweite.reiter.querySelector('.rand').append(weg(zweite));
    frage.hidden = !fragt;
    frage.replaceChildren(...fragt ? [h('button.hb-zu', { type:'button', ariaLabel:'Schließen', onclick:teileFenster }, '✕'), h('p', null, 'Was soll hierhin?'), h('div', null, ...apps.map(m => h('button', { disabled:!etwasVon(m), onclick:() => { gewohnt.gewaehlt(kennung(eins.aktiv.modul), m.schluessel); fuelle(m); } }, bildVon(m), h('span', null, m.name), m === basis(eins.aktiv.modul) && h('small', null, 'noch einmal'))))] : []);
    maleLeiste(); teiler.hidden = tausch.hidden = !paar; kette.hidden = !paar || !plaetze.every(p => p.aktiv?.modul.dreht);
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
    if (q) { q.aktiv = alt; wunsch[q.nr] = alt?.modul.schluessel ?? null; } p.aktiv = t; merkeAnsichten();
    // Zweimal dieselbe App: nur die Plätze tauschen, sonst spränge eine zur Auswahl der anderen
    if (q && gleicheBeide()) { zuletztAn = 1 - zuletztAn; maleBuehne(); return maleGriffe(); }
    return zeigeAn(p, ...q ? [q] : []);
  }
  /** Ein Name oben angetippt: nur diese App. Steht sie noch auf keinem Platz, nimmt sie den der am längsten nicht angesehenen: So sind „Zwei“ immer die beiden zuletzt angesehenen. */
  function holeHer(m) {
    const alter = q => { const i = benutzt.indexOf(q.aktiv?.modul.schluessel); return i < 0 ? 99 : i; }, [a, b] = plaetze; if (steht(m)) return;
    selbst = true; benutzt = [m.schluessel, ...benutzt.filter(x => x !== m.schluessel)]; return nimmVonHand(!b.aktiv ? a : alter(a) > alter(b) ? a : b, nimmAuf(m));
  }
  /** Eine von zwei Ansichten weg, die andere bekommt den ganzen Platz */
  function schliesse(p) { const [a, b] = plaetze; gewohnt.zugeklappt(kennung(plaetze[1 - p.nr].aktiv.modul), kennung(p.aktiv.modul)); if (!p.nr) { a.aktiv = b.aktiv; wunsch.reverse(); wunsch[0] = a.aktiv.modul.schluessel; } if (wunsch[1]?.endsWith(ZWEI)) wunsch[1] = null; teile2(false); if (!p.nr) zeigePlatz(a); }
  // Eine App braucht die, die sie voraussetzt (`voraus` im Katalog): Die kommt nach vorn, wenn möglich neben die fragende. Mit `id` zeigt sie dieses Ding.
  huelle.addEventListener('voraus', async ev => {
    const { modul, id } = ev.detail, m = P.k(basis(modul).schluessel)?.voraus?.map(modulVon).find(m => m?.kannst('zeige')); if (!m) return;
    if (id && ding?.id !== id) await huelle.waehle(id, modul);
    const t = id ? { modul:m, ids:[id], wie:'genau' } : treffer.find(t => t.modul === m) ?? { modul:m, ids:[], wie:'ganz' }; treffer = [...treffer.filter(x => x.modul !== m), t];
    const q = steht(m), p = q ?? plaetze.find(p => p.aktiv?.modul !== modul); if (q) q.aktiv = t; else { zwei = true; nimmVonHand(p, t); }
    merkeAnsichten(); maleBuehne(); if (id) m.zeige([id], id, true).catch(f => melde(p, f.message));
  });
  function teile2(an) {
    const [a, b] = plaetze; zwei = an; merkeAnsichten(); if (!an) { b.aktiv = null; return zeigeAn(); }
    const rest = treffer.filter(t => t.modul !== a.aktiv?.modul && darf(t.modul, b)).sort((x, y) => reihe(x) - reihe(y)); b.aktiv = rest.find(t => t.modul.schluessel === wunsch[1]) ?? rest[0] ?? null; zeigeAn(b);
  }
  function zeigeAn(...neu) { maleBuehne(); maleGriffe(); return Promise.all(neu.map(zeigePlatz)); }
  async function zeigePlatz(p) {
    const t = p.aktiv; if (!t) return;
    if (t.modul.geladen) { if (!t.modul.kann.length) melde(p, 'Wird geladen …'); await t.modul.geladen; if (p.aktiv !== t) return; if (t.modul.fehler) return melde(p, t.modul.fehler); }
    const name = t.ids.length === 1 ? (await huelle.dinge(t.ids))[0]?.name : null; if (p.aktiv !== t) return;
    // Was gewählt ist, steht im Pfad. Unter dem Fenster steht nur, was man sich nicht denken kann.
    maleLeiste(); const eins = huelle.wahl !== t.ids[0] ? name : null;
    p.wie.textContent = t.wie === 'gleich' ? (t.ids.length === 1 ? '' : `Zeigt ${t.ids.length} Stellen, an denen das vorkommt.`) : t.wie === 'betrifft' ? (eins ? `Betrifft „${eins}“.` : `Zeigt ${t.ids.length} betroffene Stellen.`) : t.wie === 'vorkommen' ? (eins ? `Kommt vor bei „${eins}“.` : `Zeigt ${t.ids.length} Stellen, bei denen das vorkommt.`) : t.wie === 'teile' && eins ? `Zeigt „${eins}“ daraus.` : t.wie === 'ganz' && ding ? `Zu „${ding.name}“ gibt es hier nichts Eigenes.` : t.wie === 'oberbegriff' && eins ? `Zeigt den Oberbegriff „${eins}“.` : '';
    const langsam = setTimeout(() => p.aktiv === t && melde(p, 'Wird geladen …'), 600);
    try { await t.modul.zeige(t.ids, huelle.wahl, undefined, huelle.stand); if (p.aktiv === t) melde(p); } catch (f) { if (p.aktiv === t) melde(p, f.message); } finally { clearTimeout(langsam); }
  }
  /** Übersicht einer App: Ansichten, die auch ohne ausgewähltes Ding etwas Ganzes zeigen, dürfen das */
  function zeigeGanz() {
    neueWahl(); const alt = plaetze.map(p => p.aktiv?.modul); treffer = huelle.module.filter(m => m.ganz && m.kannst('zeige')).map(modul => ({ modul, ids:[], wie:'genau' })); if (!treffer.length) return ohneAnsicht();
    for (const p of plaetze) { const frei = treffer.filter(t => (p.nr === 0 || t.modul !== plaetze[0].aktiv.modul) && darf(t.modul, p, alt[p.nr])); p.aktiv = p.nr && !zwei ? null : frei.find(t => t.modul === alt[p.nr]) ?? frei.find(t => t.modul.schluessel === wunsch[p.nr]) ?? frei[0] ?? null; }
    zeigeAn(...plaetze);
  }
  function ohneAnsicht() { treffer = []; plaetze.forEach(p => p.aktiv = null); maleBuehne(); }
  /** Füllt die Plätze: zuerst, was von Hand gewählt wurde, sonst das Passendste. Wechselt nie von selbst, wenn schon etwas steht.
      melder: die Ansicht, in der getippt wurde, sie bleibt stehen. bleib: Es hat sich nur an den Bausteinen etwas geändert. */
  async function suchAnsichten(id, { melder, bleib } = {}) {
    const gilt = neueWahl(), fest = new Map(), vorher = plaetze.map(p => p.aktiv?.modul), offen = () => plaetze.slice(0, zwei ? 2 : 1);
    const nimm = jetzt => { if (!gilt()) return; const neu = [];
      // Zweimal dieselbe App, nicht verbunden: Eine Wahl von außen geht in das zuletzt benutzte Fenster, das andere bleibt. Wer darin tippt, bewegt das andere nicht.
      if (gleicheBeide() && !gekoppelt()) for (const p of plaetze) if (!fest.has(p.nr) && (melder || bleib || p.nr !== zuletztAn)) fest.set(p.nr, p.aktiv.modul);
      // Die gewählten Apps bleiben stehen, auch wenn eine hierzu nichts Eigenes hat: Sie zeigt dann ihr Ganzes
      if (jetzt === 'ende') for (const p of offen()) { const m = !fest.has(p.nr) && huelle.module.find(m => m.schluessel === wunsch[p.nr]);
        if (m?.ganz && !treffer.some(t => t.modul === m || !(selbst && appModule().length > 2) && m.schluessel !== frisch && !wunsch.includes(t.modul.schluessel))) treffer = [...treffer, { modul:m, ids:[], wie:'ganz' }]; }
      for (const p of offen()) { if (fest.has(p.nr)) continue;
        const frei = treffer.filter(t => ![...fest.values()].includes(t.modul) && darf(t.modul, p, vorher[p.nr]) && (t.modul !== melder || vorher[p.nr] === melder)), alt = frei.find(t => t.modul === vorher[p.nr]);
        const lieb = frei.find(t => t.modul.schluessel === wunsch[p.nr]), wartet = frisch && wunsch[p.nr] === frisch || jetzt !== 'ende' && !!wunsch[p.nr] && p.aktiv?.modul.schluessel === wunsch[p.nr], fremd = t => zwei && t.modul.schluessel === wunsch[1 - p.nr], beste = [...frei].sort((a, b) => fremd(a) - fremd(b) || reihe(a) - reihe(b))[0];
        const t = (melder && vorher[p.nr] === melder && alt) || lieb || !wartet && bleib && alt || jetzt && beste && (jetzt === 'ende' || !wartet) && (jetzt === 'ende' || !fremd(beste)) && beste;
        if (t) { fest.set(p.nr, t.modul); p.aktiv = t; neu.push(p); } else if (jetzt === 'ende') p.aktiv = null; }
      if (!treffer.length && !fest.size) { if (jetzt === 'ende') ohneAnsicht(); return; }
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
  }

  // ---------- Eigenes abgleichen ----------
  const eintragVon = m => [...steckt].find(([, x]) => x === m)?.[0], istEigen = m => !!P.k(eintragVon(m))?.abgleichen && !m.leise;
  const abgleich = new Abgleich({ huelle, merke:merkeDir, istEigen, bringtMit:() => [...steckt.keys()].map(t => P.k(t)?.namen).filter(Boolean) }), frageNach = abgleichFenster($('abgleich'), { abgleich, sag, zu:() => bildchen(ZEICHEN.zu) });
  addEventListener('hb-stand', e => { if (e.detail.keys.includes('baukasten:gleich')) abgleich.liesNeu(); if (e.detail.keys.includes('baukasten:ohneHand')) maleLeiste(); });
  const bestaetigt = huelle.eigene; huelle.eigene = ids => [...bestaetigt(ids), ...quer.filter(q => ids.includes(q.von) || ids.includes(q.nach))];
  let gleichUhr; const sucheGleiches = () => { clearTimeout(gleichUhr); gleichUhr = setTimeout(() => abgleich.suche().catch(console.error), 600); };
  abgleich.addEventListener('offen', ev => { maleLeiste(); if (!ding) return maleUebersicht(); if (!ev.detail?.entschieden && !istEigen(huelle.quelleVon(ding.id))) return; suchAnsichten(ding.id, { bleib:true }); });

  // ---------- Leiste und Pfad ----------
  /** Was zu Eigenem zu sagen ist: noch keins da, oder es gibt etwas davon schon. */
  function hinweisEigenes() {
    const leer = [...steckt].find(([, m]) => istEigen(m) && m.stoerung), n = abgleich.offen.length;
    const an = leer && katalog.find(k => k.eigenes?.inhalt === leer[0])?.eigenes.adresse;
    return [n && { text:n > 1 ? `${n} deiner Einträge gibt es anscheinend schon.` : 'Einen deiner Einträge gibt es anscheinend schon.', knopf:h('button.knopf.haupt', { onclick:() => frageNach() }, 'Vergleichen') },
      leer && { text:leer[1].stoerung, knopf:an ? h('a.knopf', { href:an, target:'_blank' }, 'Anlegen') : '' }].filter(Boolean);
  }
  // Von Hand: Man startet bei einem eigenen Eintrag und tippt dann an, was dasselbe ist, egal in welcher Ansicht oder über die Suche.
  let hand = null; const eigener = d => !!d && istEigen(huelle.quelleVon(d.id)), paketVon = d => d.id.split('/')[0];
  const kannVonHand = d => eigener(d) && !abgleich.verbunden(d.id) && !huelle.pakete().some(p => p.wurzel === d.id) && huelle.module.some(m => m.kannst('benannt') && !istEigen(m));
  function vonHand(d) { hand = d && { id:d.id, name:d.name, ziel:null }; if (hand) maleBuehne(); maleLeiste(); }
  function verbindeHand() { const { id, ziel } = hand; vonHand(null); sag(abgleich.verbinde(id, ziel.id) ? 'Verbunden' : 'Das ließ sich nicht merken'); waehle(id); }
  const ruhig = () => merkeDir.lies('ohneHand') ?? [];
  function handLeiste() {
    const weg = (name, tu) => h('button.knopf', { onclick:tu }, name);
    if (hand) return { an:true, text:hand.ziel ? `Ist „${hand.name}“ dasselbe wie „${hand.ziel.name}“?` : `Tippe an oder suche, was „${hand.name}“ ist.`, knopf:[hand.ziel && h('button.knopf.haupt', { onclick:verbindeHand }, 'Verbinden'), weg('Abbrechen', () => vonHand(null))] };
    if (!kannVonHand(ding) || ruhig().includes(paketVon(ding))) return null; const d = ding;
    return { text:`„${d.name}“ ist noch mit nichts verbunden.`, knopf:[weg('Verbinden', () => vonHand(d)), h('button.still', { title:'Für dieses Thema nicht mehr fragen', ariaLabel:'Für dieses Thema nicht mehr fragen', onclick:() => { merkeDir.schreib('ohneHand', [...ruhig(), paketVon(d)]); maleLeiste(); } }, bildchen(ZEICHEN.zu))] };
  }
  /** Querverweise: was in einem anderen Thema dazugehört */
  let weiter = []; async function sucheWeiter(d) { const l = await huelle.dinge(amAnderenEnde(d.id)); if (ding?.id === d.id) { weiter = l; maleLeiste(); } }
  const querLeiste = () => { // Nur Dasselbe zählt: Anderes aus einem Fenster darf man antippen, um dorthin zu gehen
    const doppelt = d => quer.some(q => q.art === 'gleich' && [q.von, q.nach].includes(d.id) && [q.von, q.nach].includes(ding.id)) && plaetze.some(p => p.aktiv?.ids.includes(d.id));
    const neu = ding ? weiter.filter(d => !doppelt(d)) : [];
    return neu.length ? { quer:true, text:'Mehr dazu:', knopf:neu.slice(0, 3).map(d => h('button.knopf', { onclick:() => waehle(d.id) }, d.name)) } : null; };
  /** Noch nichts gewählt: ein paar Dinge zum Anfangen, das Eigene zuerst. Bei einer App allein steht das schon in ihr. */
  function anfangsLeiste() {
    if (ding || app.apps.length < 2) return null; const knopf = d => h('button.knopf', { onclick:() => waehle(d.id) }, d.name), inhalte = themen().map(t => P.k(t)).filter(k => k.beispiele);
    const meine = huelle.pakete().filter(p => p.wurzel && istEigen(huelle.quelleVon(p.id + '/'))).slice(0, 3); if (meine.length) return { quer:true, text:'Von dir:', knopf:meine.map(p => knopf({ id:p.wurzel, name:p.name })) };
    return inhalte.length ? { quer:true, text:'Zum Ausprobieren:', knopf:inhalte.flatMap(k => k.beispiele.slice(0, Math.max(1, Math.floor(3 / inhalte.length)))).slice(0, 3).map(knopf) } : null;
  }
  /** Eine Zeile über der Bühne, höchstens eine Sache zugleich, das Wichtigste zuerst */
  function maleLeiste() { const w = hand ? handLeiste() : hinweisEigenes()[0] ?? querLeiste() ?? handLeiste() ?? anfangsLeiste(), o = $('leiste'); o.hidden = !w; o.classList.toggle('an', !!w?.an); o.classList.toggle('quer', !!w?.quer); o.replaceChildren(...w ? [h('span', null, w.text), h('span.knoepfe', null, w.knopf)] : []); }
  /** Wo man zuletzt war, für „Weitermachen“ auf der Startseite */
  function merkeZuletzt() {
    const vor = merkeDir.lies('zuletzt'), alt = vor?.adresse?.split('#')[0] === app.adresse ? vor : null;
    merkeDir.schreib('zuletzt', { adresse:app.adresse + (ding ? wege(ding.id) : alt?.adresse.slice(app.adresse.length) ?? ''), ding:ding?.name ?? alt?.ding ?? null });
  }
  function malePfad() {
    merkeZuletzt();
    const glieder = [...ahnen].reverse(); if (ding) glieder.push(ding);
    // Vorn steht das Thema der Sache, die gerade gewählt ist, nicht das, womit die Gruppe einmal anfing: Man darf überallhin weitergehen
    const thema = ding && P.themaVon(paketIn(ding.id), soll()), vorn = thema && thema !== glieder[0].name ? thema : ding && thema ? null : app.name;
    $('pfad').replaceChildren(vorn ? h('button', { title:'Zur Übersicht', onclick:() => geh('#alles') }, vorn) : '', ...glieder.map(d => h('button', { onclick:() => waehle(d.id) }, d.name))); $('pfad').scrollLeft = 1e6;
  }
  function maleUebersicht() {
    wahlGilt(); ding = null; ahnen = []; huelle.wahl = null; if (beobachtet) huelle.beobachte([beobachtet], false); beobachtet = null;
    zeigeGanz(); maleLeiste(); malePfad(); document.title = app.name + ' · Baukasten';
  }
  const wahlGilt = letzte(), bereitAlle = () => huelle.module.every(m => m.kann.length || m.fehler);

  // ---------- Auswahl ----------
  function geh(h) { if (location.hash !== h) history.pushState(null, '', h); folge(); }
  // Wer selbst irgendwohin geht, bekommt nicht hinterher noch den Anfang vorgesetzt
  function folge() { const id = ausAdresse(); erste = erstesPaket = false; if (id.includes('/')) waehle(id, 0); else { huelle.lass(); maleUebersicht(); } }
  let erste = true, erstesPaket = location.hash === '';
  let nochmalNach = null;   // Eine App nennt etwas, das sie eben erst angelegt hat: einmal kurz warten, bis es auch hier gelesen ist
  huelle.addEventListener('gewaehlt', async ev => {
    frisch = nochmalNach = null; const { id, ding:d } = ev.detail, gilt = wahlGilt(), melder = ev.detail.modul && steht(ev.detail.modul) ? ev.detail.modul : null; if (ding?.id !== id) weiter = [];
    // Anderswo gewählt (Suche, Text): Jede App zeigt es wieder von ihrer besten Seite, nicht so gedreht wie zuletzt
    if (melder) zuletztAn = steht(melder).nr;
    if (!melder && ding?.id !== id && blick) { blick = null; for (const m of huelle.module) drehe(m); }
    ding = d; if (hand && id !== hand.id) hand.ziel = eigener(d) ? null : { id, name:d.name }; maleLeiste();
    holeDazu([id, ...amAnderenEnde(id)]);
    if (location.hash !== wege(id)) history[erste ? 'replaceState' : 'pushState'](null, '', wege(id)); erste = erstesPaket = false;
    $('treffer').hidden = true; document.title = d.name + ' · Baukasten';
    if (beobachtet !== id) { if (beobachtet) huelle.beobachte([beobachtet], false); huelle.beobachte([beobachtet = id], true); }
    const kette = [], gesehen = new Set([id]); ahnen = []; malePfad();
    sucheWeiter(d).catch(console.error); suchAnsichten(id, { melder });
    for (let x = d; x?.teilVon && !gesehen.has(x.teilVon);) { gesehen.add(x.teilVon); [x] = await huelle.dinge([x.teilVon]); if (x) kette.push(x); if (!gilt()) return; }
    ahnen = kette; malePfad(); maleGriffe();
  });
  huelle.addEventListener('wert', ev => { for (const w of ev.detail.werte) if (ding && w.id === ding.id) { ding.eigenschaften = { ...ding.eigenschaften, ...w.eigenschaften }; } });
  huelle.addEventListener('unbekannt', ev => { const { id, name, modul } = ev.detail; if (id && holeDazu([id])) return void huelle.waehle(id, modul, 15000); 
    if (id && modul && !huelle.quelleVon(id) && nochmalNach !== id) { nochmalNach = id; return void huelle.waehle(id, modul, 2500); } nochmalNach = null;
    if (name) { sucheAuf(); $('suche').value = name; suche(); } else if (id && modul) console.info('unbekannt', id);   // eine App zeigt etwas, wozu sonst niemand etwas hat: Die anderen bleiben, wo sie sind
    else { sag('Das gibt es hier nicht'); if (!ding) maleUebersicht(); console.info('unbekannt', id); } });
  huelle.addEventListener('geaendert', ev => { sucheGleiches(); if (nochmalNach) return; if (ding?.id.startsWith(ev.detail.paket + '/')) waehle(ding.id); else if (!ding) maleUebersicht(); });
  let warte; const lage = () => JSON.stringify([huelle.pakete().map(p => [p.id, p.modul]), huelle.module.filter(m => m.kannst('kennt') && !m.basis).map(m => [m.schluessel, m.ganz]), huelle.module.filter(m => m.leise).map(m => m.schluessel)]);
  huelle.addEventListener('module', () => { if (dabei) { nochmal = true; return; } gleicheAb(); nachModul(); });
  function nachModul() {
    $('bausteine').querySelector('i').hidden = !huelle.module.some(m => !m.leise && !m.basis && (m.fehler || m.stoerung) || m.doppelt.length && !imWechsel()); maleGriffe(); maleLeiste(); bausteine.male();
    clearTimeout(warte); warte = setTimeout(async () => { const s = lage(); if (s === sichten) return; sichten = s; sucheGleiches();
      if (ding) { const alt = ding, [neu] = await huelle.dinge([ding.id]); if (ding !== alt) return; if (!neu) { geh('#alles'); if (app.start) waehle(app.start, 15000); return; } ding = neu; sucheWeiter(ding).catch(console.error); suchAnsichten(ding.id, { bleib:true }); }
      else { const eigen = erstesPaket && !app.start && app.mit.some(t => P.k(t).abgleichen) && huelle.pakete().find(p => p.wurzel && istEigen(huelle.quelleVon(p.id + '/'))); if (eigen) { erste = true; waehle(eigen.wurzel); } else if (!erste || !startId) maleUebersicht(); } }, 250);   // mit Eigenem geöffnet: Das Neueste steht gleich da
  }
  // Zurück führt zu dem, was man vorher ansah, in der App, die jetzt läuft
  addEventListener('popstate', () => { if (location.search !== app.adresse) history.replaceState(null, '', app.adresse + location.hash); folge(); });

  // ---------- Suche ----------
  // Gesucht wird in allem, was die offenen Apps zeigen können, nicht nur im Thema vom Anfang. Die übrigen Inhalte kommen erst, wenn jemand sucht.
  function holeAlles() {
    if (allesDa) return allesDa; const da = soll(); for (const t of app.apps.flatMap(id => P.k(id).mit ?? [])) if (!da.includes(t)) geholt.add(t);
    const lauf = allesDa = Promise.allSettled(gleicheAb()).then(() => { if (allesDa === lauf) allesDa = true; }); return lauf;
  }
  let tipp; const feld = $('suche'), aus = $('treffer');
  /** Dasselbe unter zwei Kennungen (Querverweise, `gleich`) hat einen gemeinsamen Schlüssel */
  const dasselbe = id => [id, ...quer.filter(q => q.art === 'gleich' && (q.von === id || q.nach === id)).flatMap(q => [q.von, q.nach])].sort()[0];
  function suche() {
    const gilt = neueSuche(), wort = feld.value.trim(), apps = appModule().filter(m => m.kannst('stoebere') || m.kannst('kennt')); if (!wort) { aus.hidden = true; return; }
    const hole = async () => { if (allesDa === true) return false; await holeAlles(); return true; };
    sucheIn(huelle, wort, { apps, hole, gleich:dasselbe, gilt, male:(liste, fertig) => {
      aus.hidden = false;
      aus.replaceChildren(...liste.map(f => h('button', { onclick:() => { sucheZu(); oeffneFund(f).catch(e => sag(e.message)); } }, f.name,
        h('small', null, app.apps.length > 1 ? h('span.wo', { ariaLabel:'zu sehen in ' + f.apps.map(m => m.name).join(', '), role:'img' }, ...f.apps.map(bildVon)) : '', [f.auch && `auch „${f.auch}“`, ...f.texte].filter(Boolean).join(' · ')))),
      liste.length ? '' : h('p', null, fertig ? 'Nichts gefunden.' : 'Suche …'));
    } }).catch(console.error);
  }
  /** Was alle kennen, geht den gewohnten Weg. Was nur einzelne Apps kennen, öffnen sie selbst; mindestens eine davon steht dabei vorn. */
  async function oeffneFund({ id, wege }) {
    if (id) { holeDazu([id]); if (huelle.quelleVon(id) && (await huelle.dinge([id])).length) return waehle(id); }
    if (!wege.length) return id && waehle(id); if (!wege.some(w => sichtbar(w.modul))) await holeHer(wege[0].modul);
    await Promise.all(wege.filter(w => sichtbar(w.modul)).map(w => w.modul.leitung.frage('oeffne', { nr:w.nr })));
  }
  const sucheAuf = () => { const k = feld.parentElement; k.classList.add('sucht'); k.dataset.hbZurueck = '#suchezu'; feld.focus(); };
  function sucheZu() { const k = feld.parentElement; aus.hidden = true; feld.blur(); if (!k.classList.contains('sucht')) return; k.classList.remove('sucht'); delete k.dataset.hbZurueck; feld.value = ''; }
  $('lupe').onclick = sucheAuf; $('suchezu').onclick = sucheZu;
  feld.oninput = () => { clearTimeout(tipp); tipp = setTimeout(suche, 180); };
  feld.onfocus = () => { if (feld.value.trim()) suche(); };
  feld.onkeydown = e => { if (e.key === 'Escape') { aus.hidden = true; feld.blur(); sucheZu(); } if (e.key === 'Enter') { const b = aus.querySelector('button'); if (!aus.hidden && b) b.click(); else suche(); } };
  addEventListener('pointerdown', e => { if (!aus.contains(e.target) && e.target !== feld) { aus.hidden = true; if (!feld.parentElement.contains(e.target)) sucheZu(); } }); addEventListener('blur', () => { if (document.activeElement?.tagName === 'IFRAME') sucheZu(); });

  // ---------- Meine Bausteine ----------
  function fehlerVon(m) {
    const t = m && (m.fehler || m.stoerung); if (t) return t.charAt(0).toUpperCase() + t.slice(1);
    return m?.doppelt.length && !imWechsel() ? `„${m.doppelt.map(p => p.name).join('“, „')}“ gibt es schon von einem anderen Baustein` : null;
  }
  const bausteine = lager($('lager'), { platten:P, fehler:id => fehlerVon(modulVon(id)), kaputt:() => themen().map(t => ({ name:P.k(t).name, text:fehlerVon(modulVon(t)) })).filter(k => k.text),
    apps:{ ids:() => app.apps, themen, wechsle:wechsleApps, keine:() => location.href = './' },
    gruppe:() => app.apps.length > 1 ? app : null, nenne:name => { gruppen.merke(app); app = { ...app, name:gruppen.nenne(app.adresse, name) }; malePfad(); if (!ding) document.title = app.name + ' · Baukasten'; },
    vergleiche:() => themen().map(modulVon).filter(m => istEigen(m) && m.kannst('namen') && !m.stoerung).map(modul => ({ name:'Eigenes vergleichen', tu:() => { $('lager').close(); frageNach({ modul }); } })) });
  $('bausteine').onclick = bausteine.oeffne;

  // ---------- Los ----------
  /** ?von=ansicht&wert=…: Eine App gibt ihren eigenen Wert mit, die Ansicht dazu findet das Ding (`finde`). Mehrere Werte: der liebste zuerst. */
  const von = adresse.get('von'), werte = adresse.getAll('wert'); 
  async function findeStart() {
    for (const ende = Date.now() + 15000; Date.now() < ende; await new Promise(ja => setTimeout(ja, 200))) { const m = huelle.module.find(m => m.schluessel === von && m.kannst('finde')); if (ding) return null;
      if (m) try { return (await m.leitung.frage('finde', { werte }, 8000)).id ?? app.start; } catch {} }
    return app.start;
  }
  const alle = gleicheAb(); malePfad();
  // Stand beim letzten Mal eine App zweimal da, kommt die zweite Ausgabe wieder und nimmt ihren Platz, sobald sie geladen ist
  for (const id of wunsch) if (id?.endsWith(ZWEI) && steckt.has(id.slice(0, -2))) holeZwilling(steckt.get(id.slice(0, -2))).geladen.then(z => {
    if (z !== zwilling || !wunsch.includes(z.schluessel) || steht(z)) return; if (ding) suchAnsichten(ding.id); else if (!erste || !startId) maleUebersicht(); });
  maleBuehne();
  const startId = ausAdresse().includes('/') ? ausAdresse() : location.hash === '#alles' ? null : app.start;
  const sucht = von && werte.length > 0;   // auch eine App allein, ohne festen Anfang, kann ihren Wert mitgeben
  if (!startId && !sucht) { erste = false; maleUebersicht(); }
  else Promise.race([Promise.allSettled(alle), new Promise(ja => setTimeout(ja, 1500))]).then(async () => { const id = sucht ? await findeStart() : startId; if (id && erste) waehle(id, 15000); else if (!id && !ding) { erste = false; maleUebersicht(); } });
}
