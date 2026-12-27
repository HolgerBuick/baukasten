// Die App auf dem Gerät: einrichten, ohne Netz laufen, große Inhalte mitnehmen. Kennt kein Fachgebiet.
import { Huelle } from './kern.js';
import { h } from './ansicht.js';
const MIT = 'baukasten-mit-1', MARKE = new URL('mitgenommen', import.meta.url).href;   // MIT wie in sw.js
let angebot, neuesAngebot = () => {};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); angebot = e; neuesAngebot(); });
addEventListener('appinstalled', () => { angebot = null; neuesAngebot(); });

const geht = 'serviceWorker' in navigator && 'caches' in window;
if (geht) { const lief = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register(new URL('sw.js', import.meta.url)).then(() => navigator.serviceWorker.ready).then(r => { if (lief) setTimeout(() => r.active.postMessage('auffrischen'), 3000); }, () => {}); }

async function lege(adressen, voran) {
  const c = await caches.open(MIT), schlange = [...adressen]; let n = 0;
  await Promise.all(Array.from({ length:4 }, async () => { for (let a; a = schlange.shift();) {
    const r = await fetch(a, { cache:'no-cache' }); if (!r.ok) throw Error('nicht erreichbar'); await c.put(a, r); voran(++n / adressen.length); } }));
}
/** Eine Seite mit eigenem Speicher öffnen, bis sie meldet, dass alles da ist (VERTRAG.md, „Fremde Seiten“). */
function oeffne(adresse, voran) {
  const r = h('iframe', { src:adresse, tabIndex:-1, ariaHidden:'true', style:'position:fixed;left:0;top:0;width:360px;height:600px;border:0;opacity:0;pointer-events:none;z-index:-1' }), herkunft = new URL(adresse).origin;
  return new Promise((ja, nein) => {
    let uhr; const wache = () => { clearTimeout(uhr); uhr = setTimeout(() => nein(Error('antwortet nicht')), 90000); };
    const hoere = ev => { if (ev.source !== r.contentWindow || ev.origin !== herkunft || ev.data?.jsonrpc !== '2.0' || ev.data.method !== 'offline') return;
      const { fertig, gesamt, fehler } = ev.data.params ?? {}; wache(); if (fehler) return nein(Error('nicht vollständig')); if (!(gesamt > 0)) return; voran(Math.min(1, fertig / gesamt)); if (fertig >= gesamt) ja(); };
    addEventListener('message', hoere); r.fertig = () => { clearTimeout(uhr); removeEventListener('message', hoere); r.remove(); };
    wache(); document.body.append(r);
  }).finally(() => r.fertig());
}
/** Jeden Baustein fragen, was er für unterwegs braucht, und es holen. `voran` bekommt 0 bis 1. */
async function nimmMit(bausteine, voran) {
  const huelle = new Huelle(), stand = new Map(), gesamt = bausteine.reduce((s, k) => s + k.offline, 0);
  const sag = (k, x) => { stand.set(k, x * k.offline); voran([...stand.values()].reduce((a, b) => a + b, 0) / gesamt); };
  try {
    await navigator.serviceWorker.ready; navigator.storage?.persist?.().catch(() => {});
    await Promise.all(bausteine.map(async k => {
      const m = await huelle.stecke(k); if (m.fehler) throw Error(m.fehler);
      const { adressen = [], seiten = [] } = await m.leitung.frage('mitnehmen', {}, 60000), teile = adressen.length + seiten.length; if (!teile) throw Error('nichts bekommen');
      const wie = seiten.map(() => 0).concat(0), melde = () => sag(k, (wie.at(-1) * adressen.length + wie.slice(0, -1).reduce((a, b) => a + b, 0)) / teile);
      await Promise.all([lege(adressen, x => { wie[seiten.length] = x; melde(); }), ...seiten.map((s, i) => oeffne(s, x => { wie[i] = x; melde(); }))]);
    }));
    await (await caches.open(MIT)).put(MARKE, new Response(new Date().toISOString()));
  } finally { [...huelle.module].forEach(m => huelle.ziehe(m)); }
}

const und = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l.at(-1) : l[0] ?? '';
/** Der Bereich unten auf der Startseite */
export function bereich(katalog) {
  if (!geht) return null;
  const gross = katalog.filter(k => k.offline), nurNetz = katalog.filter(k => k.netz).map(k => k.netz === true ? k.name : k.netz), mb = gross.reduce((s, k) => s + k.offline, 0);
  const text = h('p'), balken = h('progress', { max:1, value:0, hidden:true, ariaLabel:'Fortschritt' }), hol = h('button.knopf', { onclick:los }), rein = h('button.knopf.haupt', { hidden:true, onclick:async () => { const a = angebot; angebot = null; await a.prompt(); neuesAngebot(); } }, 'Als App einrichten');
  neuesAngebot = () => { rein.hidden = !angebot; }; neuesAngebot();
  async function male(fehler) {
    const da = await caches.open(MIT).then(c => c.match(MARKE)).catch(() => null), wann = da && new Date(await da.text()).toLocaleDateString('de-DE');
    text.textContent = (fehler ? 'Das hat nicht ganz geklappt. Prüfe die Verbindung und versuche es noch einmal. ' : '') + (da ? `Alles ist auf diesem Gerät, Stand ${wann}.` : `Die App läuft auch ohne Internet. ${und(gross.map(k => k.name))} gehören erst dazu, wenn du sie einmal lädst (etwa ${mb} MB).`)
      + (nurNetz.length ? ` ${und(nurNetz)} ${nurNetz.length > 1 || /^Videos/.test(nurNetz[0]) ? 'brauchen' : 'braucht'} immer Internet.` : '');
    hol.textContent = da ? 'Neu laden' : 'Für unterwegs laden'; hol.className = da ? 'knopf leicht' : 'knopf';
  }
  async function los() {
    hol.disabled = true; balken.hidden = false; balken.value = 0; text.textContent = 'Wird geladen. Lass die App so lange offen.'; let fehler;
    try { await nimmMit(gross, x => balken.value = x); } catch (f) { console.warn(f); fehler = f; }
    balken.hidden = true; hol.disabled = false; await male(fehler);
  }
  male(); return h('section', { id:'geraet' }, h('h2', null, 'Auf diesem Gerät'), text, balken, h('div', null, rein, gross.length && hol));
}
