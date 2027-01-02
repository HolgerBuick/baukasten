// Prüft die App im Browser: node tests/pruefe.mjs [Suchwort]. Jede Prüfung läuft in einem eigenen Browserfenster, mehrere zugleich.
import { createRequire } from 'node:module'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { starte } from './server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const EIGEN = 'http://localhost:8811/', FREMD = 'http://localhost:8812/', server = [await starte(8811), await starte(8812)];
const browser = await chromium.launch({ args:['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), pruefungen = [];
const pruefe = (name, tu, erlaubt, speicher) => pruefungen.push({ name, tu, erlaubt, speicher });   // speicher: mit Service Worker
// Das gemeinsame Regal, klein nachgestellt: `fach` trennt Körper und Geschichte wie im echten
const REGAL = /colab-knowledge-graph\/buecher\//, buch = r => r.request().url().split('/buecher/')[1];
const STERN = { 'de/astronomy.json':{ meta:{}, nodes:[{ id:'sonnensystem', name:'Sonnensystem', parent:null }, { id:'mars', name:'Mars', parent:'sonnensystem', function:'Der rote Planet.' }, { id:'mond', name:'Mond', parent:'sonnensystem', function:'Begleiter der Erde.' }], edges:[] } };
const RELI = { 'de/judaism.json':{ meta:{}, nodes:[{ id:'judaism', name:'Judentum', parent:null }, { id:'abraham', name:'Abraham', parent:'judaism', year:-1800, geo:[31.5, 35.1], place:'Hebron', function:'Stammvater.' }, { id:'mose', name:'Mose', parent:'judaism', function:'Prophet.' }], edges:[] } };
const regal = (koerper, welt) => ({ ...koerper, ...welt, ...STERN, ...RELI, 'index.json':{ datasets:[{ subject:'religion', title:'Judaism', file:'judaism.json', root:'judaism', de:{ file:'de/judaism.json', label:'Judentum' } }, ...koerper['index.json'].datasets.map(d => ({ subject:'koerper', ...d })), ...welt['index.json'].datasets.map(d => ({ subject:'geschichte', ...d })), { subject:'astronomie', title:'Astronomy', file:'astronomy.json', root:'sonnensystem', de:{ file:'de/astronomy.json', label:'Astronomie' } }] } });
const LERN = { 'index.json':{ datasets:[{ file:'skeletal-system.json', de:{ file:'de/skeletal-system.json', label:'Skelett' } }, { file:'cell-biology.json', root:'cell', de:{ file:'de/cell-biology.json', label:'Zelle' } }, { file:'biochemistry.json', de:{ file:'de/biochemistry.json', label:'Biochemie' } }, { subject:'konsole', file:'console-guide.json', root:'console', de:{ file:'de/console-guide.json', label:'Anleitung' } }] },
  'de/biochemistry.json':{ meta:{}, nodes:[{ id:'biochemistry', name:'Biochemie', parent:null }, { id:'water', name:'Wasser', parent:'biochemistry' }, { id:'glucose', name:'Glukose', parent:'biochemistry', function:'Zucker im Blut.' }], edges:[{ from:'glucose', to:'water', name:'wird zu' }] },
  'de/skeletal-system.json':{ meta:{ label:'Skelett' }, nodes:[{ id:'skeletal_system', name:'Skelett', parent:null }, { id:'femur', name:'Oberschenkelknochen', parent:'skeletal_system', function:'Trägt.' }, { id:'hydroxyapatite', name:'Hydroxylapatit', parent:'skeletal_system' }], edges:[] },
  'de/console-guide.json':{ meta:{ label:'Anleitung' }, nodes:[{ id:'console', name:'Konsole', parent:null }, { id:'apps', name:'Die Apps', parent:'console' }, { id:'starting', name:'Der Start', parent:'console' }], edges:[] },
  'de/cell-biology.json':{ meta:{ label:'Zelle' }, nodes:[{ id:'cell', name:'Zelle', parent:null }], edges:[] } };
const E = (id, name, year, geo) => ({ id, name, year, geo, parent:'thema-seuchen', place:'Irgendwo', function:name + ' geschah.' });
const WELT = { 'index.json':{ datasets:[{ title:'W', file:'weltgeschichte-1347-1789.json', de:{ file:'de/weltgeschichte-1347-1789.json', label:'Weltgeschichte' } }, { title:'X', file:'weltgeschichte-1900-1991.json', de:{ file:'de/weltgeschichte-1900-1991.json', label:'20. Jahrhundert' } }] },
  'de/weltgeschichte-1900-1991.json':{ meta:{}, nodes:[{ id:'thema-seuchen', name:'Neues', parent:null }, { ...E('mondlandung', 'Mondlandung', 1969, [28.6, -80.6]), radio:'mond' }, { ...E('salzmarsch', 'Salzmarsch', 1930, [20.9, 72.8]), radio:'1930' }, { ...E('zweites', 'Zweites', 1930, [1, 2]), radio:'1930' }, { ...E('gagarin', 'Gagarin', 1961, [45.9, 63.3]), radio:'gagarin' }], edges:[] },
  'de/weltgeschichte-1347-1789.json':{ meta:{ description:'Ereignisse.' }, nodes:[{ id:'thema-seuchen', name:'Seuchen', parent:null }, E('pest', 'Die Pest', 1347, [38.19, 15.55]), E('armada', 'Die Armada', 1588, [50.9, 1.5])], edges:[{ id:'a', from:'pest', to:'armada', name:'Folge' }] } };
const ALLES = regal(LERN, WELT);

// Was jemand in der Flashcards selbst angelegt hat, liegt in ihrem Speicher auf diesem Gerät
const MEINS = { meta:{ title:'Mein Bein' }, nodes:[{ id:'bein', name:'Mein Bein', parent:null }, { id:'k1', name:'Femur (Knochen)', synonyms:['Os femoris'], parent:'bein', function:'Meine Notiz.' }, { id:'k2', name:'Zelle', parent:'bein' }, { id:'k3', name:'Salbe', synonyms:['HA'], parent:'bein' }, { id:'k4', name:'Gipsverband', parent:'bein' }], edges:[{ from:'k1', to:'k4', name:'braucht' }] };
const legeAn = (p, titel = 'Mein Bein', data = MEINS) => p.evaluate(([titel, data]) => new Promise((ja, nein) => { const o = indexedDB.open('wg_main', 1); o.onupgradeneeded = () => o.result.createObjectStore('kv'); o.onerror = nein;
  o.onsuccess = () => { const t = o.result.transaction('kv', 'readwrite'), s = t.objectStore('kv'); s.put({ saved:1, data }, 'g:' + titel); s.put({ saved:1, src:'x', data }, 'g:Mitgeliefert'); s.put({ saved:1, data }, 'g:Mein Bein (backup 2026-01-01)'); t.oncomplete = () => { o.result.close(); new BroadcastChannel('wg_main').postMessage('g:' + titel); ja(); }; }; }), [titel, data]);

const offen = p => p.locator('#pfad button').last();
// Eine Gruppe öffnet leer: Erst wählt man etwas
const waehle = async (p, id) => { await p.waitForURL(/apps=/); await p.locator('#buehne iframe').first().waitFor({ state:'attached' }); await p.evaluate(id => history.replaceState(history.state, '', '#' + id), id); await p.reload(); };
const MOND = 'weltgeschichte-1900-1991/mondlandung';
const heisst = (p, n) => p.waitForFunction(n => document.querySelector('#pfad button:last-child')?.textContent === n, n).catch(async () => assert.fail(`Überschrift ${await offen(p).textContent().catch(() => '–')} statt ${n}`));
// Übersicht ohne vergebenen Namen: Der Pfad bleibt leer, nur der Titel des Fensters nennt die Apps
const uebersicht = (p, n) => p.waitForFunction(n => document.title === n + ' · Console' && !document.querySelector('#pfad button'), n);
const aktiv = (p, n) => p.locator('.reiter').first().locator(`[aria-pressed=true][aria-label="${n}"]`).waitFor({ state:'attached' });
const sicht = p => p.frameLocator('#buehne iframe[data-platz="0"]:not([hidden])');
const lager = async p => { await p.getByRole('button', { name:'Meine Apps' }).click(); return p.locator('#lager'); };
const taste = (l, n) => l.getByRole('button', { name:n, exact:true }).first();
// Die Seite Chemie liegt draußen; hier genügt eine, die sagt, unter welcher Adresse sie geladen wurde
const chemieStumm = p => p.route(/\/chemie\//, r => r.fulfill({ contentType:'text/html', body:'<i></i><script>const z = () => document.querySelector("i").textContent = location.hash; addEventListener("hashchange", z); z(); parent.postMessage({ jsonrpc:"2.0", method:"bereit" }, "*")</script>' }));
// Dieselbe mit eigener, vollständiger Suche: ein Molekül und zwei gleichnamige Atome
const chemieSucht = p => p.route(/\/chemie\//, r => r.fulfill({ contentType:'text/html', body:`<script>const FUNDE = [['Koffein', 'koffein'], ['Sauerstoffatom', 'wasser.0'], ['Sauerstoffatom', 'kohlendioxid.1']]; let da = []; const sag = x => parent.postMessage({ jsonrpc:'2.0', ...x }, '*');
  onmessage = ({ data:{ id, method, params } }) => { if (method === 'suche') { da = FUNDE.filter(f => f[0].toLowerCase().startsWith(params.text.toLowerCase())); sag({ id, result:{ alles:true, treffer:da.map(([name, k], nr) => ({ nr, name, id:'molekuele/' + k, guete:0 })) } }); } if (method === 'oeffne') sag({ method:'gewaehlt', params:{ id:'molekuele/' + da[params.nr][1] } }); }; sag({ method:'bereit' });</script>` }));
// Die Zeile über der Bühne: Hinweise zum Eigenen
const leiste = p => p.locator('#leiste');
const frei = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// ---------- Startseite und einzelne Apps ----------
pruefe('Auswahl bestätigen ohne Scrollen: am Handy steht der Knopf sofort am unteren Rand, auf der Startseite und in „Meine Apps“', async p => { await seiten(p); await p.setViewportSize({ width:384, height:700 }); await p.goto(EIGEN);
  const imBild = async l => { await p.waitForTimeout(300); const b = await l.boundingBox(); assert(b && b.y >= 0 && b.y + b.height <= 700, 'Knopf nicht im Bild: ' + JSON.stringify(b)); };
  await p.locator('#verbinden .app').first().click(); await imBild(p.locator('#verbinden .los')); await p.goto(EIGEN + '?apps=humanmed,bibliothek'); const l = await lager(p); await imBild(l.locator('.los')); });
pruefe('Startseite: zwei vorgegebene Gruppen, alle Apps, Tippen öffnet', async p => { await seiten(p); await p.goto(EIGEN); await p.locator('.paar').first().waitFor(); assert(await frei(p));
  assert.deepEqual(await p.locator('.paar').evaluateAll(l => l.map(s => s.querySelector('h3').textContent + ': ' + s.querySelector('small').textContent)), ['Körper entdecken: Human Anatomy + Library', 'Geschichte entdecken: Chrono-Globe + Library']);
  assert.deepEqual(await p.locator('#verbinden .app b').allTextContents(), ['Human Anatomy', 'Library', 'Flashcards', 'Chrono-Globe', 'Radio', 'Television', 'Chemistry 3D', 'Cube Swap', 'Observatory', 'Pathways', 'Quran']);
  await p.locator('.paar').last().click(); await titel(p, 0, 'Chrono-Globe'); await titel(p, 1, 'Library'); });
pruefe('Medizin: Human Anatomy bekommt die Kennung, sonst springt eine andere Ansicht ein', async p => {
  await p.goto(EIGEN + '?apps=humanmed,bibliothek#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); await aktiv(p, 'Human Anatomy'); await p.waitForTimeout(500);
  const u = p.frames().map(f => f.url()).find(u => u.includes('/humanmed/')); assert(u?.endsWith('#s=skeletal-system/femur'), u); });
pruefe('Noch einmal dasselbe gesucht: Die App zeigt es wieder, auch wenn es darin inzwischen zugeklappt wurde', async p => {
  await p.route(/\/humanmed\//, r => r.fulfill({ contentType:'text/html', body:`<i></i><script>let n = 0; onhashchange = () => { if (location.hash.length > 1) document.querySelector('i').textContent = ++n + location.hash; }; parent.postMessage({ jsonrpc:'2.0', method:'bereit' }, '*');</script>` }));
  await p.goto(EIGEN + '?apps=humanmed,bibliothek#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); await aktiv(p, 'Human Anatomy'); await p.waitForTimeout(900); const i = sicht(p).frameLocator('iframe').locator('i'); assert.equal(await i.textContent(), '');
  await such(p, 'oberschenkelknochen'); await p.locator('#treffer button').first().click(); await i.filter({ hasText:'#s=skeletal-system/femur' }).waitFor({ state:'attached' }); });
pruefe('Medizin: Antippen in Human Anatomy zeigt den Text, ohne Neuladen und ohne Zurückspringen', async p => {
  let geladen = 0; await p.route(/\/humanmed\//, r => { geladen++; return r.fulfill({ contentType:'text/html', body:`<button onclick="sag('gewaehlt', { id:'skeletal-system/hydroxyapatite' })">Tipp</button><button onclick="sag('gewaehlt', { id:'skeletal-system/skeletal_system' })">Skelett</button><i></i><script>
    let n = 0; const sag = (method, params) => { if (params) history.replaceState(null, '', '#s=' + params.id); parent.postMessage({ jsonrpc:'2.0', method, params }, '*'); }; onhashchange = () => document.querySelector('i').textContent = ++n + location.hash; sag('bereit');</script>` }); });
  await p.goto(EIGEN + '?apps=humanmed,bibliothek#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); const f = sicht(p).frameLocator('iframe'); await f.getByText('Skelett').click(); await heisst(p, 'Skelett'); await aktiv(p, 'Human Anatomy');
  await p.waitForTimeout(900); assert.equal(await f.locator('i').textContent(), '', 'springt nicht zurück');
  await p.goBack(); await heisst(p, 'Oberschenkelknochen'); await f.getByText('1#s=skeletal-system/femur').waitFor(); assert.equal(geladen, 1, 'nicht neu geladen');
  // Nachrichten von woanders zählen nicht
  await p.evaluate(() => document.querySelector('#buehne iframe[data-platz="0"]:not([hidden])').contentWindow.postMessage({ jsonrpc:'2.0', method:'gewaehlt', params:{ id:'skeletal-system/skeletal_system' } }, '*')); await p.waitForTimeout(500); await heisst(p, 'Oberschenkelknochen'); });
pruefe('Chrono-Globe meldet, was angetippt wurde: Der Television folgt, und ohne Video bleibt er stehen', async p => { await seiten(p);
  const seite = (...ids) => r => r.fulfill({ contentType:'text/html', body:ids.map(i => `<button onclick="sag('gewaehlt', { id:'chronoglobe/${i}' })">${i}</button>`).join('') + `<i></i><script>const sag = (method, params) => parent.postMessage({ jsonrpc:'2.0', method, params }, '*'), z = () => document.querySelector('i').textContent = location.hash.split('?')[0]; onhashchange = z; z(); sag('bereit');</script>` });
  await p.route(/\/chronoglobe\/(\?|$)/, seite('q83958', 'q90', 'pyramiden-von-gizeh')); await p.route(/\/fernseher\//, seite('q8423')); await p.goto(EIGEN + '?apps=globus,fernseher');
  const platz = n => p.frameLocator(`#buehne iframe[data-platz="${n}"]:not([hidden])`).frameLocator('iframe'); await Promise.any([0, 1].map(n => platz(n).getByText('q90').waitFor())); await Promise.any([0, 1].map(n => platz(n).getByText('q8423').waitFor())); const g = await platz(0).getByText('q90').count() ? 0 : 1, globus = platz(g), tv = platz(1 - g);
  await globus.getByText('q83958').click(); await tv.getByText('#chronoglobe/q83958', { exact:true }).waitFor(); await globus.getByText('q90').click(); await p.waitForTimeout(700);
  assert.equal(await tv.locator('i').textContent(), '#chronoglobe/q83958'); assert.equal(await p.getByText('Das gibt es hier nicht').isVisible(), false);
  await globus.getByText('pyramiden-von-gizeh').click(); await tv.getByText('#chronoglobe/pyramiden-von-gizeh', { exact:true }).waitFor(); await tv.getByText('q8423').click(); await globus.getByText('#q8423', { exact:true }).waitFor(); });
pruefe('Betrifft: Ein Ding ohne eigenes Bild zeigt, was es betrifft, sonst das Umgebende', async p => {
  const L = { 'index.json':{ datasets:[{ title:'S', file:'skeletal-system.json', de:{ file:'de/skeletal-system.json', label:'Skelett' } }, { title:'K', pattern:{}, file:'common-diseases.json', root:'diseases', de:{ file:'de/common-diseases.json', label:'Krankheiten' } }] }, 'de/skeletal-system.json':LERN['de/skeletal-system.json'],
    'de/common-diseases.json':{ meta:{}, nodes:[{ id:'diseases', name:'Krankheiten', parent:null }, { id:'bruch', name:'Bruch', parent:'diseases', refs:[['S', 'femur', 'Femur']] }, { id:'weich', name:'Weiche Knochen', parent:'diseases', refs:[['S', 'hydroxyapatite', 'HA']] }], edges:[] } };
  const R = regal(L, WELT); await p.route(REGAL, r => r.fulfill({ json:R[buch(r)], headers:{ 'access-control-allow-origin':'*' } }));
  const modell = async s => { for (let i = 0; i < 40; i++) { if (p.frames().some(f => f.url().endsWith('/humanmed/#s=' + s))) return; await p.waitForTimeout(100); } assert.fail('nicht gezeigt: ' + s + ' statt ' + p.frames().map(f => f.url())); };
  await p.goto(EIGEN + '?apps=humanmed,bibliothek#common-diseases/bruch'); await heisst(p, 'Bruch'); await p.getByText('Betrifft „Oberschenkelknochen“.').waitFor(); await modell('skeletal-system/femur');
  await p.evaluate(() => location.hash = '#common-diseases/weich'); await heisst(p, 'Weiche Knochen'); await p.getByText('Betrifft „Skelett“.').waitFor(); await modell('skeletal-system/skeletal_system'); });
pruefe('Querverweise: Von der Geschichte zur Krankheit und zurück, das andere Thema kommt von selbst', async p => {
  const quer = JSON.parse(fs.readFileSync('inhalte/querverweise.json')), kat = JSON.parse(fs.readFileSync('katalog.json')), pakete = new Set(kat.flatMap(k => k.pakete ?? []));
  for (const q of quer) for (const e of [q.von, q.nach]) assert(pakete.has(e.split('/')[0]), 'Kein Inhalt im Katalog bringt ' + e);
  const N = (id, name, parent, mehr) => ({ id, name, parent, function:name + '.', ...mehr }), D = (titel, id, mehr) => ({ title:titel, file:id + '.json', de:{ file:'de/' + id + '.json', label:titel }, ...mehr });
  const L = { 'index.json':{ datasets:[D('Abwehr', 'immune-system'), D('Atmung', 'respiratory-system'), D('Krankheiten', 'common-diseases', { pattern:{}, root:'diseases' })] },
    'de/immune-system.json':{ meta:{}, nodes:[N('immune_system', 'Abwehr', null), N('lymph_node', 'Lymphknoten', 'immune_system')], edges:[] }, 'de/respiratory-system.json':{ meta:{}, nodes:[N('respiratory_system', 'Atmung', null), N('trachea', 'Luftröhre', 'respiratory_system')], edges:[] },
    'de/common-diseases.json':{ meta:{}, nodes:[N('diseases', 'Krankheiten', null), N('influenza', 'Grippe', 'diseases', { refs:[['Atmung', 'trachea', 'Luftröhre']] })], edges:[] } };
  const W = structuredClone(WELT); W['de/weltgeschichte-1900-1991.json'].nodes.push(E('spanische-grippe', 'Spanische Grippe', 1918, [39, -96.8])); let koerper = 0;
  const R = regal(L, W); await p.route(REGAL, r => { if (buch(r) in L && buch(r) !== 'index.json') koerper++; return r.fulfill({ json:R[buch(r)], headers:{ 'access-control-allow-origin':'*' } }); });
  const zeigt = async s => { for (let i = 0; i < 60; i++) { if (p.frames().some(f => f.url().endsWith(s))) return; await p.waitForTimeout(100); } assert.fail('nicht gezeigt: ' + s + ' statt ' + p.frames().map(f => f.url())); };
  const treffer = n => p.locator('#treffer button').filter({ hasText:n }).filter({ hasNotText:'Spanische' }).first().click();
  await p.goto(EIGEN + '?apps=globus,bibliothek#weltgeschichte-1347-1789/armada'); await heisst(p, 'Die Armada'); await p.waitForTimeout(600); assert.equal(koerper, 0, 'Ohne Verweis wird nichts geholt');
  await p.evaluate(() => location.hash = '#weltgeschichte-1900-1991/spanische-grippe'); await heisst(p, 'Spanische Grippe'); await zeigt('?lang=de#spanische-grippe'); assert.equal(await p.getByText('Mehr dazu').count(), 0); await such(p, 'Grippe'); await treffer('Grippe'); await heisst(p, 'Grippe');
  await zeigt('#id=common-diseases/influenza'); await p.getByText('Kommt vor bei „Spanische Grippe“.').waitFor(); assert(await frei(p));
  await such(p, 'Luftröhre'); await p.locator('#treffer button').filter({ hasText:'Luftröhre' }).first().waitFor(); await such(p, '');
  await p.goBack(); await heisst(p, 'Spanische Grippe'); await p.locator('#pfad button').first().click(); await heisst(p, 'Geschichte entdecken');
  await p.goto('about:blank'); await p.goto(EIGEN + '?apps=globus,bibliothek#common-diseases/influenza'); await heisst(p, 'Grippe');   // als Lesezeichen
  await p.goto('about:blank'); await p.goto(EIGEN + '?apps=humanmed,bibliothek#immune-system/lymph_node'); await heisst(p, 'Lymphknoten'); await such(p, 'Die Pest'); await treffer('Die Pest'); await heisst(p, 'Die Pest'); await p.getByText('Betrifft „Lymphknoten“.').waitFor(); await zeigt('#id=weltgeschichte-1347-1789/pest');
  await p.goto('about:blank'); await p.goto(EIGEN + '?apps=humanmed,bibliothek,globus#weltgeschichte-1900-1991/spanische-grippe'); await heisst(p, 'Spanische Grippe'); await p.getByText('Betrifft „Luftröhre“.').waitFor({ state:'attached' }).catch(() => assert.fail('Zwei Schritte: Ereignis → Krankheit → Organ')); });
pruefe('Dauert das Finden lange, bleibt nicht der Treffer von vorhin stehen', async p => {
  const L = { 'index.json':{ datasets:[{ title:'K', pattern:{}, file:'common-diseases.json', root:'diseases', de:{ file:'de/common-diseases.json', label:'Krankheiten' } }] }, 'de/common-diseases.json':{ meta:{}, nodes:[{ id:'influenza', name:'Grippe', parent:null }], edges:[] } };
  const W = structuredClone(WELT); W['de/weltgeschichte-1900-1991.json'].nodes.push({ ...E('spanische-grippe', 'Spanische Grippe', 1918, [39, -96.8]), radio:'1918' });
  const R = regal(L, W); await p.route(REGAL, r => r.fulfill({ json:R[buch(r)], headers:{ 'access-control-allow-origin':'*' } }));
  await p.route(/\/kern\.js$/, async r => { const a = await r.fetch(), t = await a.text(), neu = t.replace("await probiere([ding], 'genau');", "$& await new Promise(ja => setTimeout(ja, 1200));"); assert.notEqual(t, neu); return r.fulfill({ response:a, body:neu }); });
  await p.goto(EIGEN + '?apps=globus,radio#weltgeschichte-1900-1991/spanische-grippe'); await heisst(p, 'Spanische Grippe'); await p.waitForTimeout(3000); assert.equal(await p.getByText('Mehr dazu').count(), 0); await p.evaluate(() => { history.pushState(null, '', '#common-diseases/influenza'); dispatchEvent(new PopStateEvent('popstate')); }); await heisst(p, 'Grippe');
  for (const i of [0, 1]) await p.locator('.wie').nth(i).getByText('Kommt vor bei „Spanische Grippe“.').waitFor(); });
// ---------- Zwei Ansichten ----------
const zweite = p => p.locator('.reiter').nth(1), SEITE = `<b></b><button onclick="sag('gewaehlt', { id:'skeletal-system/hydroxyapatite' })">Karte</button><i></i><script>let n = 0; const b = document.querySelector('b'); b.textContent = location.hash;
  const sag = (method, params) => { if (params) history.replaceState(null, '', '#id=' + params.id); parent.postMessage({ jsonrpc:'2.0', method, params }, '*'); }; onhashchange = () => { b.textContent = location.hash; document.querySelector('i').textContent = ++n; }; sag('bereit');
  onmessage = e => { const { id, method, params } = e.data; if (method === 'suche') parent.postMessage({ jsonrpc:'2.0', id, result:{ treffer:/^nur hier/i.test(params.text) || /^nur eine/i.test(params.text) && location.pathname.includes('humanmed') ? [{ nr:7, name:'Nur hier bekannt', text:'steht nur in dieser App' }] : [] } }, '*'); if (method === 'oeffne') document.querySelector('i').textContent = 'offen ' + params.nr; };</script>`;
pruefe('Library und 3D-Modell zugleich: jede Seite führt das Modell, ohne dass die Library springt', async p => {
  const geladen = []; await p.route(/\/(humanmed\/|learning-app\/de\.html\?part=(read|learn))$/, r => { geladen.push(r.request().url()); return r.fulfill({ contentType:'text/html', body:SEITE }); });
  await p.goto(EIGEN + '?apps=humanmed,bibliothek#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); await aktiv(p, 'Human Anatomy'); await zweite(p).locator('[aria-pressed=true][aria-label="Library"]').waitFor({ state:'attached' }); assert(await frei(p));
  const oben = sicht(p).frameLocator('iframe'), unten = p.frameLocator('#buehne iframe[data-platz="1"]:not([hidden])').frameLocator('iframe');
  await oben.getByText('#s=skeletal-system/femur').waitFor(); await unten.getByText('#id=skeletal-system/femur').waitFor();
  await unten.getByText('Karte').click(); await heisst(p, 'Hydroxylapatit'); await p.waitForTimeout(900); assert.equal(await unten.locator('i').textContent(), '', 'Library springt nicht');
  await such(p, 'skelett'); await p.locator('#treffer button').first().click(); await heisst(p, 'Skelett'); await unten.getByText('#id=skeletal-system/skeletal_system').waitFor(); await oben.getByText('#s=skeletal-system/skeletal_system').waitFor();
  assert.equal(geladen.length, 2, 'nichts lädt neu: ' + geladen); });
pruefe('Zweite Ansicht: tauschen, schließen, wieder dazu, wird gemerkt', async p => {
  await seiten(p); await p.route(/\/radiotimemachine\//, r => r.fulfill({ contentType:'text/html', body:'<b></b>' })); await p.goto(EIGEN + '?apps=globus,radio,bibliothek#weltgeschichte-1900-1991/salzmarsch'); await heisst(p, 'Salzmarsch'); await titel(p, 0, 'Chrono-Globe'); await p.setViewportSize({ width:1200, height:800 });
  const oben = n => p.locator('.reiter').nth(n), knopf = (n, t) => oben(n).getByRole('button', { name:t, exact:true }); await knopf(1, 'Radio').click(); await titel(p, 1, 'Radio'); await p.getByRole('button', { name:'Ansichten tauschen' }).click(); await titel(p, 0, 'Radio'); await titel(p, 1, 'Chrono-Globe');
  await p.reload(); await titel(p, 0, 'Radio'); await titel(p, 1, 'Chrono-Globe');
  const [a, b] = await p.locator('#buehne iframe:not([hidden])').evaluateAll(l => l.sort((a, b) => a.dataset.platz - b.dataset.platz).map(r => r.getBoundingClientRect().toJSON())); assert(b.left >= a.right - 1 && a.top === b.top && a.width > 300 && b.right > 1190, 'nebeneinander über die ganze Breite');
  await p.getByRole('button', { name:'Chrono-Globe wegklappen' }).click(); assert.equal(await p.locator('#buehne iframe:not([hidden])').count(), 1); await aktiv(p, 'Radio'); await teile(p, 'Library'); await p.locator('#buehne iframe[data-platz="1"]:not([hidden])').waitFor(); });
pruefe('Eine App zweimal: auf beiden Seiten, jede für sich; wird gemerkt und geht wieder weg', async p => {
  await seiten(p); await p.goto(EIGEN + '?apps=globus,bibliothek#weltgeschichte-1900-1991/mondlandung'); await heisst(p, 'Mondlandung'); await titel(p, 1, 'Library'); await innen(p, 0).locator('b').waitFor();
  const offen = () => p.locator('#buehne iframe:not([hidden])').evaluateAll(l => l.sort((a, b) => a.dataset.platz - b.dataset.platz).map(r => r.title));
  const sind = async (...soll) => { for (let i = 0; i < 60 && String(await offen()) !== String(soll); i++) await p.waitForTimeout(100); assert.deepEqual(await offen(), soll); };
  // Bei zweien ist klar, was fehlt: Es geht ohne Frage auf. Dieselbe noch einmal stellt man in der Reihe um.
  await zu(p, 'Library'); await sind('Chrono-Globe'); await teile(p); await sind('Chrono-Globe', 'Library'); assert.equal(await p.locator('.teilwahl').isVisible(), false);
  await zu(p, 'Library'); await sind('Chrono-Globe'); await teile(p, 'Chrono-Globe'); await sind('Chrono-Globe', 'Chrono-Globe 2'); await innen(p, 1).getByText('#mondlandung', { exact:true }).waitFor();
  // Wer in einem Fenster tippt, bewegt das andere nicht
  await innen(p, 1).getByText('Karte').click(); await heisst(p, 'Die Armada'); await p.waitForTimeout(900); assert.equal(await innen(p, 0).locator('body').evaluate(() => location.hash), '#mondlandung'); await sind('Chrono-Globe', 'Chrono-Globe 2');
  // Von außen gewählt: nur das zuletzt benutzte Fenster folgt
  await such(p, 'salzmarsch'); await p.locator('#treffer button').first().click(); await heisst(p, 'Salzmarsch'); await innen(p, 1).getByText('#salzmarsch', { exact:true }).waitFor(); assert.equal(await innen(p, 0).locator('body').evaluate(() => location.hash), '#mondlandung');
  await p.reload(); await sind('Chrono-Globe', 'Chrono-Globe 2'); assert(await frei(p));
  await zu(p, 'Chrono-Globe 2'); await sind('Chrono-Globe'); assert.equal(await p.locator('#buehne iframe').evaluateAll(l => l.filter(r => r.title === 'Chrono-Globe 2').length), 0); await teile(p, 'Library'); await sind('Chrono-Globe', 'Library');
  // Das Bild der App aus dem anderen Fenster antippen heißt auch: zweimal
  for (const breit of [false, true]) { await p.setViewportSize(breit ? { width:1200, height:800 } : { width:390, height:800 }); await reiter(p, 1, 'Chrono-Globe').click(); await sind('Chrono-Globe', 'Chrono-Globe 2'); await reiter(p, 1, 'Library').click(); await sind('Chrono-Globe', 'Library'); }
  // Eine App allein geht auch zweimal, ohne Frage
  await p.setViewportSize({ width:390, height:780 }); await p.goto(EIGEN + '?apps=globus'); await heisst(p, 'Chrono-Globe'); await teile(p); await sind('Chrono-Globe', 'Chrono-Globe 2'); await zu(p, 'Chrono-Globe'); await sind('Chrono-Globe 2'); });
pruefe('Fenster teilen: fragt nur, wenn nicht klar ist, was man will, und lernt daraus', async p => {
  const { vorschlag } = await import('../vorschlag.js'), k = (id, mehr) => ({ id, hat:null, ...mehr }), leer = { oft:{}, weg:{} };
  assert.equal(vorschlag('a', [k('a'), k('b')], leer), 'b'); assert.equal(vorschlag('a', [k('a'), k('b'), k('c')], leer), null);
  assert.equal(vorschlag('a', [k('a'), k('b', { hat:'genau' }), k('c')], leer), 'b'); assert.equal(vorschlag('a', [k('a'), k('b', { hat:'genau' }), k('c', { hat:'genau' })], leer), null);
  assert.equal(vorschlag('a', [k('a'), k('b'), k('c')], { oft:{ a:{ c:1 } }, weg:{} }), 'c'); assert.equal(vorschlag('a', [k('a'), k('b')], { oft:{ a:{ a:1 } }, weg:{} }), 'a'); assert.equal(vorschlag('a', [k('a')], leer), null);
  await seiten(p); await p.route(/\/radiotimemachine\//, r => r.fulfill({ contentType:'text/html', body:'<b></b>' })); await p.goto(EIGEN + '?apps=globus,radio,bibliothek'); await titel(p, 1, 'Library'); await zu(p, 'Library');
  await teile(p); await titel(p, 1, 'Library');   // eben weggeklappt: kommt wieder
  await zu(p, 'Library'); await p.evaluate(() => localStorage.removeItem('baukasten:fenster')); await p.reload(); await aktiv(p, 'Chrono-Globe'); await p.evaluate(() => location.hash = '#alles'); await p.waitForTimeout(500);
  await teile(p); const w = p.locator('.teilwahl'); await w.getByText('Was soll hierhin?').waitFor(); assert.match(await w.locator('div button').filter({ hasText:'Chrono-Globe' }).textContent(), /noch einmal/); assert(await frei(p));
  await w.getByRole('button', { name:'Schließen' }).click(); await w.waitFor({ state:'hidden' }); await teile(p, 'Radio'); await titel(p, 1, 'Radio');
  await zu(p, 'Radio'); await teile(p); await titel(p, 1, 'Radio'); });

pruefe('Zweimal derselbe Körper: Beide markieren gemeinsam, ohne Kette', async p => {
  await p.route(/\/humanmed\//, r => r.fulfill({ contentType:'text/html', body:SEITE.replace('skeletal-system/hydroxyapatite', 'skeletal-system/tibia').replace("sag('bereit');", "parent.postMessage({ jsonrpc:'2.0', method:'bereit', params:{ koerper:true } }, '*');") }));
  await p.goto(EIGEN + '?apps=humanmed#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); await teile(p);
  const links = innen(p, 0), rechts = innen(p, 1); await rechts.getByText('#s=skeletal-system/femur').waitFor();
  assert.equal(await p.getByRole('button', { name:'Gemeinsam drehen' }).count(), 0, 'nichts dreht mit');
  await rechts.getByText('Karte').click(); await heisst(p, 'Schienbein'); await links.getByText('#s=skeletal-system/tibia').waitFor(); });
// ---------- Apps verbinden ----------
const APPS = /\/(humanmed\/|chronoglobe\/\?lang=de|learning-app\/de\.html\?part=(read|learn))$/, seiten = p => p.route(APPS, r => r.fulfill({ contentType:'text/html', body:SEITE.replace('skeletal-system/hydroxyapatite', r.request().url().includes('humanmed') ? 'skeletal-system/hydroxyapatite' : 'weltgeschichte-1347-1789/armada') }));
const innen = (p, n) => p.frameLocator(`#buehne iframe[data-platz="${n}"]:not([hidden])`).frameLocator('iframe'), titel = (p, n, t) => p.locator('.reiter').nth(n).locator(`[aria-pressed=true][aria-label="${t}"]`).waitFor({ state:'attached' });
// Umschalter oben (am Handy). Das × steht nur am großen Bildschirm, was danach passiert, gilt aber überall.
// Jedes Fenster hat seine eigene Reihe: `tipp` holt eine App in das Fenster `nr`. „–“ klappt ein Fenster weg, „Fenster teilen“ macht ein zweites auf.
const reiter = (p, nr, n) => p.locator(`.reiter[data-platz="${nr}"]`).getByRole('button', { name:n, exact:true }), zu = (p, n) => p.locator(`button.zu[aria-label="${n} wegklappen"]`).dispatchEvent('click');
// Fragt „Fenster teilen“ nicht, weil klar ist, was gemeint ist, stellt man in der Reihe des zweiten Fensters um
const teile = async (p, n) => { await p.getByRole('button', { name:'Fenster teilen' }).click(); if (!n) return; const w = p.locator('.teilwahl > div button').filter({ hasText:n }); if (await w.count()) await w.click(); else await reiter(p, 1, n).click(); };
const such = async (p, t) => { const l = p.getByRole('button', { name:'Suche öffnen' }); if (await l.isVisible()) await l.click(); await p.locator('#suche').fill(t); if (!t) await p.locator('#suche').press('Escape'); };
pruefe('Globus und Library: von der Startseite, führen sich gegenseitig, stehen fest', async p => {
  await seiten(p); await p.goto(EIGEN); await p.locator('.paar').filter({ hasText:'Geschichte entdecken' }).click(); await waehle(p, MOND); await heisst(p, 'Mondlandung'); await titel(p, 0, 'Chrono-Globe'); await titel(p, 1, 'Library'); assert(await frei(p));
  const g = innen(p, 0), l = innen(p, 1); await g.getByText('#mondlandung', { exact:true }).waitFor(); await l.getByText('#id=weltgeschichte-1900-1991/mondlandung').waitFor(); assert.equal(await p.locator('.reiter button[aria-pressed]').count(), 4); assert.equal(await p.locator('.reiter img').count(), 4, 'Bilder statt Namen'); assert.equal((await p.locator('.reiter').allTextContents()).join(''), '');
  await g.getByText('Karte').click(); await heisst(p, 'Die Armada'); await l.getByText('#id=weltgeschichte-1347-1789/armada').waitFor(); await p.goBack(); await heisst(p, 'Mondlandung'); await l.getByText('Karte').click(); await heisst(p, 'Die Armada'); await g.getByText('#armada', { exact:true }).waitFor();
  // Ein Thema ohne Ort: Beide bleiben, wo sie sind
  await p.locator('#pfad').getByRole('button', { name:'Seuchen' }).click(); await heisst(p, 'Seuchen'); await p.waitForTimeout(500); await titel(p, 0, 'Chrono-Globe'); await titel(p, 1, 'Library'); await p.getByText(/^Zeigt „Die .*“ daraus\.$/).waitFor();
  await zu(p, 'Chrono-Globe'); await aktiv(p, 'Library'); await p.reload(); await aktiv(p, 'Library'); await teile(p, 'Chrono-Globe'); await titel(p, 1, 'Chrono-Globe'); });
pruefe('Selbst verbinden: was passt, warum etwas nicht passt, öffnen', async p => {
  await seiten(p); await p.goto(EIGEN); const s = p.locator('#verbinden'), t = n => s.locator('.app').filter({ has:p.locator('b').getByText(n, { exact:true }) }); await t('Human Anatomy').click(); await t('Library').and(p.locator('[data-lage=passt]')).waitFor(); assert.match(await t('Library').getAttribute('aria-label'), /passt dazu/); await t('Chrono-Globe').click();
  await s.getByText('Human Anatomy und Chrono-Globe haben kein gemeinsames Thema. „Library“ passt zu beiden und verbindet sie.').waitFor(); assert.equal(await t('Chrono-Globe').getAttribute('aria-pressed'), 'true'); assert.equal(await t('Human Anatomy').getAttribute('aria-pressed'), 'false'); await t('Chrono-Globe').click(); await t('Human Anatomy').click();
  await t('Library').click(); await t('Chrono-Globe').click(); assert.equal(await s.locator('[aria-pressed=true]').count(), 3); await t('Library').click(); assert.equal(await s.locator('[aria-pressed=true]').count(), 1); await t('Library').click(); await t('Chrono-Globe').click(); assert(await frei(p));
  await s.locator('.knopf.los').click(); await p.locator('#app').waitFor(); await p.evaluate(() => location.hash = '#alles'); await uebersicht(p, 'Human Anatomy, Chrono-Globe und Library'); await titel(p, 0, 'Human Anatomy');
  await such(p, 'Pest'); await p.locator('#treffer button').first().click(); await heisst(p, 'Die Pest'); await titel(p, 0, 'Chrono-Globe'); await titel(p, 1, 'Library'); await such(p, 'knochen'); await p.locator('#treffer button').filter({ hasText:'Oberschenkelknochen' }).click(); await heisst(p, 'Oberschenkelknochen'); await titel(p, 0, 'Human Anatomy');
  // Die Reihenfolge im Link ist egal, eine allein geht auch, Unbekanntes führt zur Startseite
  await p.goto(EIGEN + '?apps=bibliothek,globus#weltgeschichte-1900-1991/mondlandung'); await heisst(p, 'Mondlandung'); assert.equal(new URL(p.url()).search, '?apps=globus,bibliothek'); await p.goto(EIGEN + '?apps=globus'); await heisst(p, 'Chrono-Globe'); await aktiv(p, 'Chrono-Globe'); assert.equal(await zweite(p).isVisible(), false); await p.goto(EIGEN + '?apps=nix'); await p.locator('.paar').first().waitFor(); });
pruefe('Library und Flashcards: zwei Apps, einzeln oder zusammen; keine kommt ungefragt mit', async p => {
  await seiten(p); await p.goto(EIGEN); const s = p.locator('#verbinden'); await kachel(p, s, 'Library').click(); await s.getByText('Oder', { exact:true }).waitFor(); assert(await frei(p));
  assert.match(await s.getByRole('link', { name:'Eigene Inhalte' }).getAttribute('href'), /learning-app\/de\.html#own$/); await s.getByRole('button', { name:'Nur Library öffnen' }).click();
  await heisst(p, 'Library'); await sicht(p).locator('iframe').waitFor(); assert.match(await sicht(p).locator('iframe').getAttribute('src'), /part=read#$/); assert.equal(await p.locator('.reiter:visible').count(), 0);
  await p.goto(EIGEN + '?apps=lernen,bibliothek#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); await titel(p, 0, 'Library'); await titel(p, 1, 'Flashcards'); for (const n of [0, 1]) await innen(p, n).getByText('#id=skeletal-system/femur').waitFor();
  assert.deepEqual(p.frames().map(f => f.url().match(/part=(\w+)/)?.[1]).filter(Boolean).sort(), ['learn', 'read']);
  await p.goto('about:blank'); await p.goto(EIGEN + '?apps=globus,radio#weltgeschichte-1900-1991/salzmarsch'); await heisst(p, 'Salzmarsch'); await titel(p, 1, 'Radio').catch(() => titel(p, 0, 'Radio')); await p.waitForTimeout(500);
  assert.equal(await p.getByText('Salzmarsch geschah.').count(), 0, 'Ohne Library kein Text'); assert(!p.frames().some(f => f.url().includes('learning-app')), 'und keine Library'); });
pruefe('Flashcards setzt die Library voraus: Sie kommt immer mit, und ohne sie geht Flashcards nicht', async p => {
  const seite = n => `<b></b><button onclick="sag('voraus',{id:'skeletal-system/femur'})">Text dazu</button><button onclick="sag('voraus',{})">Zur Library</button><script>const sag=(method,params)=>parent.postMessage({jsonrpc:'2.0',method,params},'*'),z=()=>document.querySelector('b').textContent+=location.hash;z();addEventListener('hashchange',z);sag('bereit')</script>`;
  await seiten(p); for (const n of ['read', 'learn']) await p.route(new RegExp('learning-app/de\\.html\\?part=' + n), r => r.fulfill({ contentType:'text/html', body:seite(n) }));
  await p.goto(EIGEN); const s = p.locator('#verbinden'), an = () => s.locator('[aria-pressed=true] b').allTextContents();
  await kachel(p, s, 'Flashcards').click(); assert.deepEqual(await an(), ['Library', 'Flashcards']); await s.getByText('Flashcards braucht dazu: Library.').waitFor();
  await kachel(p, s, 'Library').click(); assert.deepEqual(await an(), []); await s.getByText('Flashcards geht nicht ohne Library.').waitFor();
  await kachel(p, s, 'Library').click(); await kachel(p, s, 'Flashcards').click(); await kachel(p, s, 'Flashcards').click(); assert.deepEqual(await an(), ['Library']);
  // Auch ein Link und eine früher gemerkte Gruppe bringen sie mit; der eigene Name bleibt, löschen geht
  await p.evaluate(() => localStorage.setItem('baukasten:gruppen', JSON.stringify({ eigene:['?apps=chemie,lernen'], weg:[], namen:{ '?apps=chemie,lernen':'Abends' } }))); await p.goto(EIGEN); const g = p.locator('.gruppe').filter({ hasText:'Abends' });
  assert.equal(await g.locator('a').getAttribute('href'), '?apps=chemie,bibliothek,lernen'); await g.getByRole('button', { name:/löschen/ }).click(); await g.waitFor({ state:'detached' });
  await p.goto(EIGEN + '?apps=lernen#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); assert.equal(new URL(p.url()).search, '?apps=bibliothek,lernen'); await titel(p, 0, 'Library'); await titel(p, 1, 'Flashcards');
  // „Text dazu“: Die Library springt noch einmal hin, auch wenn sie dort schon war, und kommt nach vorn
  await innen(p, 0).locator('b').getByText('#id=skeletal-system/femur', { exact:true }).waitFor(); await innen(p, 1).getByText('Text dazu').click();
  await innen(p, 0).locator('b').getByText(/femur.*femur/).waitFor();
  // Zu dritt stehen Bild und Flashcards da; gefragt nimmt die Library den Platz neben Flashcards
  await p.goto('about:blank'); await p.goto(EIGEN + '?apps=humanmed,lernen#skeletal-system/skeletal_system'); await heisst(p, 'Skelett'); const da = () => p.locator('#buehne iframe[data-platz]:not([hidden])').evaluateAll(l => l.map(f => f.title).sort().join());
  await p.waitForTimeout(600); assert.equal(await da(), 'Flashcards,Human Anatomy'); await innen(p, 1).getByText('Text dazu').click(); await heisst(p, 'Oberschenkelknochen'); await p.waitForTimeout(900); assert.equal(await da(), 'Flashcards,Library'); });
pruefe('Eigene Bücher: Flashcards folgt der Library auch dort, ohne dass verglichen wird', async p => {
  await seiten(p); await p.goto(EIGEN); await legeAn(p); await p.goto(EIGEN + '?apps=lernen'); await p.waitForTimeout(500); const id = await p.evaluate(async () => (await import('./lernformat.js')).eigeneKennung('Mein Bein'));
  await p.evaluate(h => location.hash = h, '#' + id + '/k4'); await heisst(p, 'Gipsverband'); for (const n of [0, 1]) await innen(p, n).getByText('#id=' + id + '/k4').waitFor(); assert.equal(await p.locator('#leiste').isVisible(), false);
  // Ein eben angelegtes Buch nennt die App sofort, die Console hat es erst einen Moment später gelesen
  const neu = await p.evaluate(async () => (await import('./lernformat.js')).eigeneKennung('Mein Garten'));
  await legeAn(p, 'Mein Garten', { meta:{ title:'Mein Garten' }, nodes:[{ id:'beet', name:'Beet', parent:null }], edges:[] });
  await innen(p, 0).locator('body').evaluate((_, id) => parent.postMessage({ jsonrpc:'2.0', method:'gewaehlt', params:{ id } }, '*'), neu + '/beet'); await heisst(p, 'Beet'); assert.equal(await p.getByText('Das gibt es hier nicht').isVisible(), false); });
pruefe('Eine App mit eigenem Programm öffnet allein ohne Themenwahl', async p => {
  await seiten(p); await p.route(/\/fernseher\//, r => r.fulfill({ contentType:'text/html', body:'<b>Programm</b>' }));
  await p.goto(EIGEN); const s = p.locator('#verbinden'); await kachel(p, s, 'Television').click(); assert.equal(await s.locator('.womit').isVisible(), false);
  await s.getByRole('button', { name:'Nur Television öffnen' }).click(); await heisst(p, 'Television'); await sicht(p).frameLocator('iframe').getByText('Programm').waitFor(); assert.equal(await zweite(p).isVisible(), false); });
pruefe('Radio: folgt den Ereignissen, Drehen führt die andere App', async p => {
  await seiten(p); const geladen = []; await p.route(/\/radiotimemachine\//, r => { geladen.push(r.request().url()); return r.fulfill({ contentType:'text/html', body:`<b></b><button onclick="dreh('1930')">1930</button><button onclick="dreh('1925')">1925</button><button onclick="dreh('mond')">mond</button><button onclick="dreh('1961')">1961</button><script>
    const b = document.querySelector('b'), sag = (method, params) => parent.postMessage({ jsonrpc:'2.0', method, params }, '*'), dreh = w => { history.replaceState(null, '', '#' + w); sag('gewaehlt', { wert:w }); }; (onhashchange = () => b.textContent += location.hash)(); sag('bereit');</script>` }); });
  await p.goto(EIGEN); await kachel(p, p, 'Radio').click(); await kachel(p, p, 'Chrono-Globe').click(); await p.locator('.knopf.los').click(); await waehle(p, MOND); await heisst(p, 'Mondlandung'); await titel(p, 0, 'Chrono-Globe'); await titel(p, 1, 'Radio'); const r = innen(p, 1), g = innen(p, 0), b = r.locator('b'); await b.getByText('#mond', { exact:true }).waitFor(); await g.getByText('#mondlandung', { exact:true }).waitFor();
  await r.getByText('1930').click(); await heisst(p, 'Salzmarsch'); await g.getByText('#salzmarsch', { exact:true }).waitFor(); await r.getByText('1925').click(); await p.waitForTimeout(700); await heisst(p, 'Salzmarsch'); assert.equal(await b.textContent(), '#mond', 'Radio springt nicht');
  await r.getByText('mond', { exact:true }).last().click(); await heisst(p, 'Mondlandung'); await p.goBack(); await heisst(p, 'Salzmarsch'); await b.getByText('#mond#1930', { exact:true }).waitFor(); assert.equal(geladen.length, 1);
  await p.goto(EIGEN + '?apps=radio'); await heisst(p, 'Radio'); await sicht(p).frameLocator('iframe').getByText('#1969').waitFor(); await sicht(p).frameLocator('iframe').getByText('1930').click(); await heisst(p, 'Salzmarsch');
  await sicht(p).frameLocator('iframe').getByText('1961').click(); await heisst(p, 'Gagarin');   // Ereignis mit eigenem Anlass, gefunden über sein Jahr
  await p.waitForTimeout(1500); assert.ok(!(await sicht(p).frameLocator('iframe').locator('b').textContent()).includes('#gagarin'), 'das Radio bleibt auf dem gedrehten Jahr'); });
pruefe('Verdeckte Ansicht: Ihr Reiter glüht, wenn sie zum Angetippten etwas hat', async p => {
  await seiten(p); await p.route(/\/radiotimemachine\//, r => r.fulfill({ contentType:'text/html', body:'<b></b>' }));
  await p.goto(EIGEN + '?apps=globus,radio#weltgeschichte-1900-1991/mondlandung'); await heisst(p, 'Mondlandung'); await titel(p, 1, 'Radio');
  const radio = reiter(p, 0, 'Radio'), hat = () => radio.getAttribute('data-hat');
  assert.equal(await hat(), null, 'beide zu sehen: kein Hinweis'); await zu(p, 'Radio'); assert.equal(await hat(), null, 'schon gesehen');
  await p.evaluate(() => location.hash = '#weltgeschichte-1900-1991/salzmarsch'); await heisst(p, 'Salzmarsch'); await p.locator('.reiter[data-platz="0"] button[data-hat][aria-label="Radio"]').waitFor();
  await radio.click(); assert.equal(await hat(), null, 'angesehen: Hinweis weg'); });
const kachel = (p, l, n) => l.locator('.app').filter({ has:p.locator('b').getByText(n, { exact:true }) }), lagen = l => l.locator('.app').evaluateAll(a => a.map(e => e.dataset.lage).join(' '));
const steht = p => p.evaluate(() => ({ reiter:[...new Set([...document.querySelectorAll('.reiter:not([hidden]) button[aria-pressed]')].map(b => b.ariaLabel))].sort().join(), rahmen:[...new Set([...document.querySelectorAll('#buehne iframe')].map(f => f.title))].sort().join(), da:document.querySelectorAll('#buehne iframe:not([hidden])').length }));
pruefe('Meine Apps: sehen, was passt; zu ist gilt; daraus wird eine Gruppe', async p => {
  await seiten(p); await p.goto(EIGEN + '?apps=radio,globus#weltgeschichte-1900-1991/mondlandung'); await titel(p, 1, 'Radio'); let l = await lager(p); assert.equal(await lagen(l), 'fremd passt passt an an passt fremd fremd passt passt passt'); assert(await frei(p));
  // Radio raus: sofort weg, die andere App läuft weiter, bei derselben Sache
  await p.evaluate(() => { document.querySelector('#buehne iframe[data-platz="0"]').gleich = 1; }); await kachel(p, l, 'Radio').click(); assert.equal(await lagen(l), 'fremd passt passt an passt passt fremd fremd passt passt passt'); await taste(l, 'Schließen').click();
  await p.locator('.teiler').waitFor({ state:'hidden', timeout:500 }); await titel(p, 0, 'Chrono-Globe'); assert.equal(await p.locator('#buehne iframe').count(), 1); assert.equal(await p.evaluate(() => document.querySelector('#buehne iframe').gleich), 1); await heisst(p, 'Mondlandung');
  assert.equal(new URL(p.url()).search, '?apps=globus&mit=geschichte'); await p.reload(); await titel(p, 0, 'Chrono-Globe'); assert.equal((await steht(p)).rahmen, 'Chrono-Globe');
  // Library dazu: Die Adresse sagt es, und es wird eine Gruppe daraus. Der Name lässt sich hier ändern.
  l = await lager(p); await kachel(p, l, 'Television').click(); await kachel(p, l, 'Library').click(); await taste(l, 'Schließen').click(); await p.waitForFunction(() => location.search === '?apps=globus,fernseher,bibliothek&mit=geschichte'); await heisst(p, 'Mondlandung');
  l = await lager(p); await l.locator('.name').getByText('Chrono-Globe, Television und Library').waitFor(); await l.getByRole('button', { name:'Gruppe umbenennen' }).click(); await l.getByLabel('Name der Gruppe').fill('  Kino   zu Hause '); await l.getByLabel('Name der Gruppe').press('Enter'); await l.locator('.name').getByText('Kino zu Hause', { exact:true }).waitFor(); assert(await l.isVisible(), 'das Fenster bleibt offen');
  // Nichts geändert: nichts passiert
  await taste(l, 'Fertig').click(); assert.equal(await p.locator('#pfad button').first().textContent(), 'Geschichte'); await p.locator('#pfad button').first().click(); await heisst(p, 'Kino zu Hause'); await p.goBack(); await heisst(p, 'Mondlandung'); assert.equal(new URL(p.url()).search, '?apps=globus,fernseher,bibliothek&mit=geschichte');
  // Alles abgewählt führt zur Startseite, dort steht die Gruppe oben
  l = await lager(p); for (const n of ['Chrono-Globe', 'Library', 'Television']) await kachel(p, l, n).click(); assert.equal(await lagen(l), 'frei frei frei frei frei frei frei frei frei frei frei'); await taste(l, 'Schließen').click(); await p.locator('#gruppen li').first().waitFor();
  assert.deepEqual(await p.locator('#gruppen h3').allTextContents(), ['Kino zu Hause', 'Körper entdecken', 'Geschichte entdecken']); });
pruefe('Gruppen: entstehen beim Öffnen, umbenennen, löschen und zurückholen', async p => {
  await seiten(p); await chemieStumm(p); const namen = async () => { await p.locator('#gruppen li, #gruppen .leer').first().waitFor(); return p.locator('#gruppen h3').allTextContents(); }, oeffne = async (...n) => { await p.goto(EIGEN); for (const x of n) await kachel(p, p.locator('#verbinden'), x).click(); await p.locator('.knopf.los').click(); await p.waitForURL(/apps=/); await p.locator('#buehne iframe').first().waitFor({ state:'attached' }); };
  await oeffne('Chemistry 3D', 'Flashcards'); await oeffne('Radio', 'Library'); await p.goto(EIGEN); assert.deepEqual(await namen(), ['Geschichte mit Radio und Library', 'Chemistry 3D, Library und Flashcards', 'Körper entdecken', 'Geschichte entdecken']);
  // Noch einmal geöffnet: keine zweite, sie rückt nach oben. Eine App allein und ein Link aus einer anderen App machen keine Gruppe.
  await oeffne('Flashcards', 'Chemistry 3D'); await p.goto(EIGEN + '?apps=radio,globus'); await p.locator('#buehne iframe').first().waitFor({ state:'attached' }); await oeffne('Television'); await p.goto(EIGEN); assert.deepEqual(await namen(), ['Chemistry 3D, Library und Flashcards', 'Geschichte mit Radio und Library', 'Körper entdecken', 'Geschichte entdecken']);
  const g = p.locator('#gruppen'); await g.getByRole('button', { name:'„Chemistry 3D, Library und Flashcards“ umbenennen' }).click(); const feld = g.getByLabel('Name der Gruppe'); assert.equal(await feld.inputValue(), 'Chemistry 3D, Library und Flashcards'); assert(await frei(p)); await feld.fill('Für die Prüfung'); await g.getByRole('button', { name:'Fertig' }).click();
  await g.getByText('Für die Prüfung').waitFor(); await g.getByText('Chemistry 3D + Library + Flashcards').waitFor(); await p.reload(); assert.equal((await namen())[0], 'Für die Prüfung');
  await g.getByRole('button', { name:'„Für die Prüfung“ umbenennen' }).click(); await feld.fill('Nein'); await feld.press('Escape'); assert.equal((await namen())[0], 'Für die Prüfung'); await g.getByRole('button', { name:'„Für die Prüfung“ umbenennen' }).click(); await feld.fill(' '); await feld.press('Enter'); await g.getByText('Chemistry 3D, Library und Flashcards').waitFor();   // leer: wieder der eigene Name
  // Löschen, zurückholen, löschen; auch die vorgegebenen
  await g.getByRole('button', { name:'„Körper entdecken“ löschen' }).click(); assert.equal((await namen()).length, 3); await p.locator('#toast').getByRole('button', { name:'Rückgängig' }).click(); assert.equal((await namen()).length, 4);
  for (let n = 4; n; n--) await g.getByRole('button', { name:/löschen$/ }).first().click(); await g.getByText('Noch keine Gruppe.').waitFor(); await p.reload(); await g.getByText('Noch keine Gruppe.').waitFor(); assert(await frei(p));
  await oeffne('Human Anatomy', 'Library'); assert.equal(await p.locator('#pfad button').first().textContent(), 'Körper entdecken'); await p.goto(EIGEN); assert.deepEqual(await namen(), ['Körper entdecken']); });
pruefe('Gruppen: viele werden gekürzt, Kaputtes und Verschwundenes stört nicht', async p => {
  await p.goto(EIGEN); await p.evaluate(() => localStorage.setItem('baukasten:gruppen', JSON.stringify({ eigene:['?apps=radio,globus', 7, '?apps=globus,radio', '?apps=nix,radio', '?apps=raum,humanmed,fernseher', '?apps=globus,fernseher', '?apps=globus,lernen', '?apps=radio,lernen', '?apps=radio,fernseher', '?apps=globus,radio,lernen'], weg:'x' }))); await p.reload();
  await p.locator('.gruppe').first().waitFor(); assert.equal(await p.locator('.gruppe').count(), 6); await p.getByRole('button', { name:'Alle 9 zeigen' }).click(); assert.equal(await p.locator('.gruppe').count(), 9); assert(await frei(p)); await p.evaluate(() => { localStorage['baukasten:gruppen'] = '{kaputt'; }); await p.reload(); await p.locator('.gruppe').first().waitFor(); assert.equal(await p.locator('.gruppe').count(), 2); });
pruefe('Adressen von früher führen zu denselben Apps', async p => {
  await seiten(p); for (const [alt, neu] of [['medizin', '?apps=humanmed,bibliothek'], ['chemielernen', '?apps=chemie,bibliothek'], ['fernsehkoerper', '?apps=fernseher,bibliothek&mit=lernapp']]) { await p.goto(EIGEN + '?app=' + alt); await p.locator('#app').waitFor(); await p.waitForFunction(neu => decodeURIComponent(location.search) === neu, neu); }
  await p.goto(EIGEN + '?app=motor'); await p.locator('#gruppen').waitFor(); });
for (const [teil, namen] of [['mit Human Anatomy', ['Human Anatomy', 'Library', 'Chrono-Globe', 'Radio']], ['mit Radio', ['Radio', 'Chrono-Globe', 'Library', 'Human Anatomy']]]) pruefe(`Meine Apps: jede Auswahl nacheinander, immer steht genau das da (${teil})`, async p => {
  await seiten(p); await p.goto(EIGEN + '?app=' + (teil === 'mit Radio' ? 'radioglobus' : 'medizin#skeletal-system/femur')); await titel(p, 1, teil === 'mit Radio' ? 'Radio' : 'Library'); let zahl = 0;
  // Ein Tipp nach dem anderen, jedes Mal schließen und nachsehen
  for (const n of [0, 1, 2, 1, 3, 0, 2, 1, 3, 2, 0, 1, 2, 3].map(i => namen[i])) {
    const l = await lager(p); await kachel(p, l, n).click(); const soll = await l.locator('.app[data-lage=an] b').allTextContents(); if (!soll.length) { await kachel(p, l, n).click(); await taste(l, 'Schließen').click(); continue; }
    await taste(l, 'Schließen').click(); zahl++; const ist = async () => { const s = await steht(p); return s.rahmen === [...soll].sort().join() && s.reiter.split(',').every(r => !r || soll.includes(r)) && s.da === Math.min(2, soll.length); };
    for (let i = 0; i < 40 && !await ist(); i++) await p.waitForTimeout(100); assert(await ist(), `${n} getippt, soll ${soll}: ${JSON.stringify(await steht(p))}`); }
  assert(zahl > 8); assert.equal(await p.locator('.meldung:not([hidden])').count(), 0); });
pruefe('Link aus einer App: von und wert finden das Ding', async p => {
  await seiten(p); for (const [w, n] of [['wert=mond&wert=1969', 'Mondlandung'], ['wert=gibtsnicht&wert=1931', 'Salzmarsch']]) { await p.goto(EIGEN + '?apps=radio,globus&von=radio&' + w); await heisst(p, n); await titel(p, 0, 'Chrono-Globe'); await titel(p, 1, 'Radio'); assert.equal(new URL(p.url()).search, '?apps=globus,radio'); } });
// ---------- Oberfläche ----------
pruefe('Suche, Eingabetaste nimmt den ersten Treffer; Unbekanntes wird freundlich beantwortet', async p => { await seiten(p); await chemieSucht(p); await p.goto(EIGEN + '?apps=chemie,bibliothek#molekuele/glucose'); await heisst(p, 'Traubenzucker'); await such(p, 'koffein'); await p.locator('#treffer button').first().waitFor(); await p.waitForTimeout(400); await p.locator('#suche').press('Enter'); await heisst(p, 'Koffein'); await such(p, 'sauerstoffatom'); await p.locator('#treffer').getByText('Sauerstoffatom (Wasser)').waitFor();
  await such(p, 'gibtesnichtxyz'); await p.getByText('Nichts gefunden.').waitFor(); await p.goto('about:blank'); await p.goto(EIGEN + '?apps=chemie,bibliothek#molekuele/nix'); await p.locator('#toast').getByText('Das gibt es hier nicht').waitFor({ timeout:20000 }); await uebersicht(p, 'Chemistry 3D und Library'); });
pruefe('Zwei Apps: links und rechts frei wählbar, mit den Bildern und mit dem Knopf auf dem Balken', async p => {
  const geladen = []; await seiten(p); p.on('framenavigated', f => f.url().startsWith('https://holgerbuick') && geladen.push(f.url().split('#')[0])); await p.goto(EIGEN + '?apps=globus,bibliothek#weltgeschichte-1900-1991/mondlandung'); await heisst(p, 'Mondlandung'); await titel(p, 0, 'Chrono-Globe'); await titel(p, 1, 'Library'); await innen(p, 1).locator('b').waitFor(); await innen(p, 0).locator('b').waitFor();
  const n = new Set(geladen).size; assert.equal(n, 2); const vorher = geladen.length;
  await p.getByRole('button', { name:'Ansichten tauschen' }).click(); await titel(p, 0, 'Library'); await titel(p, 1, 'Chrono-Globe'); assert(await frei(p));
  await p.setViewportSize({ width:1200, height:800 }); await p.getByRole('button', { name:'Ansichten tauschen' }).click(); await titel(p, 0, 'Chrono-Globe'); await titel(p, 1, 'Library');
  await p.getByRole('button', { name:'Ansichten tauschen' }).click(); await titel(p, 0, 'Library'); await p.reload(); await titel(p, 0, 'Library'); await titel(p, 1, 'Chrono-Globe'); assert.equal(geladen.length, vorher + 2, 'nur das Neuladen lädt neu'); });
pruefe('Der Pfad nennt das Thema der Sache, nicht das vom Anfang', async p => {
  await p.route(/\/fernseher\//, r => r.fulfill({ contentType:'text/html', body:SEITE.replace('skeletal-system/hydroxyapatite', 'skeletal-system/femur') })); const pfad = () => p.locator('#pfad button').allTextContents();
  await p.goto(EIGEN + '?apps=fernseher&mit=geschichte#weltgeschichte-1900-1991/mondlandung'); await heisst(p, 'Mondlandung'); assert.equal((await pfad())[0], 'Geschichte'); await sicht(p).frameLocator('iframe').getByText('Karte').click(); await heisst(p, 'Oberschenkelknochen'); await p.waitForFunction(() => document.querySelectorAll('#pfad button').length > 2);
  const l = await pfad(); assert.equal(l[0], 'Körper'); assert(!l.join().includes('Geschichte') && !l.join().includes('Television'), l.join(' › ')); await p.locator('#pfad button').first().click(); await heisst(p, 'Television'); });
pruefe('Eine Suche für alles: auch was nur eine App kennt; sie öffnet es selbst', async p => { await seiten(p); await p.goto(EIGEN + '?apps=humanmed,bibliothek#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); await innen(p, 0).locator('b').waitFor(); await innen(p, 1).locator('b').waitFor();
  await zu(p, 'Human Anatomy'); await such(p, 'nur hier'); const f = p.locator('#treffer button').filter({ hasText:'Nur hier bekannt' }); await f.waitFor(); assert.equal(await f.count(), 1, 'von zwei Apps gefunden, einmal gezeigt'); await f.getByRole('img', { name:'zu sehen in Human Anatomy, Library' }).waitFor(); assert.match(await f.textContent(), /steht nur in dieser App/); assert(await frei(p));
  await f.click(); await innen(p, 0).getByText('offen 7').waitFor(); assert.equal(await reiter(p, 0, 'Library').getAttribute('aria-pressed'), 'true', 'wer schon vorn steht und es kennt, öffnet es'); await p.locator('#treffer').waitFor({ state:'hidden' });
  await such(p, 'nur eine'); await f.getByRole('img', { name:'zu sehen in Human Anatomy', exact:true }).waitFor(); await f.click(); await innen(p, 0).getByText('offen 7').waitFor(); assert.equal(await reiter(p, 0, 'Human Anatomy').getAttribute('aria-pressed'), 'true', 'sonst kommt die App nach vorn'); });
pruefe('Suche mischen: jede Sache einmal, das Beste zuerst, bei Gleichstand was mehrere Apps haben', async () => {
  const { mische } = await import('../suche.js'), A = { name:'A' }, B = { name:'B' }, C = { name:'C' };
  const antworten = new Map([[A, { alles:true, treffer:[{ nr:0, name:'Nur A', id:'a/nur', guete:1 }, { nr:1, name:'Mauerfall', text:'1989', id:'w/mauer', guete:1 }, { nr:2, name:'mauerfall', guete:2 }] }], [B, { alles:true, treffer:[{ nr:5, name:'Fall der Mauer', text:'Buch', id:'v/mauer', guete:0 }, { nr:6, name:'Zwei', id:'b/zwei', guete:1 }] }], [C, { treffer:[{ nr:9, name:'Zwei', id:'b/zwei', guete:1 }] }]]);
  const buch = [{ id:'c/buch', name:'Aus dem Buch', paket:'P', guete:0 }, { id:'a/fremd', name:'Zeigt nur A', guete:0 }], zeigt = new Map([['c/buch', [C]], ['a/fremd', [A]]]);
  const l = mische(antworten, buch, zeigt, id => id === 'v/mauer' ? 'w/mauer' : id);
  assert.deepEqual(l.map(f => f.name), ['Mauerfall', 'Aus dem Buch', 'Zwei', 'Nur A']);
  assert.deepEqual(l[0].apps, [A, B]); assert.deepEqual(l[0].wege.map(w => w.nr), [1, 5, 2]); assert.deepEqual(l[1].apps, [C]); assert.deepEqual(l[2].apps, [B, C]); });
pruefe('Suche: Wer langsam ist, hält niemanden auf; wer verdeckt ist, wird dafür geladen; Flashcards hat keine eigenen Funde', async p => {
  const seite = (name, warte) => `<b>da</b><i></i><script>let bereit = Date.now() + ${warte}; onmessage = e => { const { id, method, params } = e.data; if (method === 'suche') { const fertig = Date.now() > bereit; parent.postMessage({ jsonrpc:'2.0', id, result:{ alles:true, laedt:!fertig, treffer:fertig && /^test/.test(params.text) ? [{ nr:3, name:'Testfund ${name}', guete:1 }] : [] } }, '*'); } if (method === 'oeffne') document.querySelector('i').textContent = 'offen ' + params.nr; }; parent.postMessage({ jsonrpc:'2.0', method:'bereit' }, '*');</script>`;
  const geladen = []; await seiten(p); for (const [ort, name, warte] of [['**/chronoglobe/**', 'Globus', 2500], ['**/learning-app/**', 'Buch', 0]]) await p.route(ort, r => { geladen.push(name); return r.fulfill({ contentType:'text/html', body:seite(name, warte) }); });
  await p.goto(EIGEN + '?apps=humanmed,bibliothek,globus#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); await p.waitForTimeout(500); const vorher = new Set(geladen); assert(!vorher.has('Globus'), 'eine App liegt verdeckt');
  await such(p, 'test'); const treffer = p.locator('#treffer button'); await treffer.filter({ hasText:'Testfund Buch' }).waitFor(); assert.equal(await treffer.filter({ hasText:'Testfund Globus' }).count(), 0, 'das Schnelle steht schon da');
  await treffer.filter({ hasText:'Testfund Globus' }).waitFor(); await treffer.filter({ hasText:'Testfund Buch' }).click(); await Promise.any([0, 1].map(n => innen(p, n).getByText('offen 3').waitFor()));
  await p.goto('about:blank'); await p.goto(EIGEN + '?apps=lernen,bibliothek'); await p.locator('#suche').waitFor({ state:'attached' }); await p.waitForTimeout(500); await such(p, 'test'); await treffer.filter({ hasText:'Testfund Buch' }).waitFor(); await p.waitForTimeout(600); assert.equal(await treffer.count(), 1); await treffer.getByRole('img', { name:'zu sehen in Library', exact:true }).waitFor(); });
pruefe('Was nur eine App kennt, bleibt dort stehen, auch wenn dafür ein Baustein nachkommt; die anderen bleiben, wo sie sind', async p => {
  await seiten(p); await p.route(/\/chronoglobe\//, r => r.fulfill({ contentType:'text/html', body:SEITE.replace('skeletal-system/hydroxyapatite', 'chronoglobe/q1') })); await p.goto(EIGEN + '?apps=globus,bibliothek#weltgeschichte-1900-1991/mondlandung'); await heisst(p, 'Mondlandung'); await innen(p, 0).getByText('mondlandung').waitFor(); await innen(p, 1).getByText('mondlandung').waitFor();
  const adresse = () => p.frames().find(f => f.url().includes('/chronoglobe/')).evaluate(() => location.hash); await innen(p, 0).getByText('Karte').click(); await p.waitForTimeout(3500); assert.equal(await adresse(), '#id=chronoglobe/q1'); await innen(p, 1).getByText('mondlandung').waitFor(); assert(!await p.locator('#toast').getByText('gibt es hier nicht').isVisible(), 'kein Fehler: Die App zeigt es ja');
  await p.locator('#pfad button').last().click(); await p.waitForTimeout(600); assert.match(await adresse(), /mondlandung/, 'neu gewählt, gilt es wieder für alle'); });
pruefe('Kopfzeile: kein Haus, ⋯ immer ganz rechts, zur Startseite geht es über „Meine Apps“', async p => { await seiten(p); await p.goto(EIGEN + '?apps=globus,bibliothek#weltgeschichte-1900-1991/mondlandung'); await heisst(p, 'Mondlandung'); assert.equal(await p.locator('header > button:visible').count(), 3, 'Lupe, Bausteine, ⋯');
  for (const width of [390, 800, 1280, 1900]) { await p.setViewportSize({ width, height:800 }); const b = await p.locator('header .hb-mehr').boundingBox(); assert(b.x + b.width > width - 14, width + ': ' + JSON.stringify(b)); }
  await p.setViewportSize({ width:390, height:800 }); const l = await lager(p); await l.getByRole('link', { name:'Zur Startseite' }).click(); await p.locator('#gruppen').waitFor(); });
pruefe('Handy: keine Vorschläge und keine Aufzählung der Apps; beide Fenster gleich, Reihe und „–“ direkt darüber', async p => { await seiten(p); await p.goto(EIGEN + '?apps=globus,humanmed'); await titel(p, 0, 'Human Anatomy'); await titel(p, 1, 'Chrono-Globe'); await p.waitForTimeout(800);
  assert.equal(await leiste(p).isVisible(), false); assert(!(await p.locator('#pfad').textContent()).includes(' und '), 'keine Aufzählung');
  const kasten = s => p.locator(s).boundingBox();
  for (const nr of [0, 1]) { const r = await kasten(`.reiter[data-platz="${nr}"]`), f = await kasten(`#buehne iframe[data-platz="${nr}"]:not([hidden])`); assert(Math.abs(r.y + r.height - f.y) < 2, nr + ': Reihe direkt über dem Fenster'); assert.equal(await p.locator(`.reiter[data-platz="${nr}"] button.zu`).count(), 1); }
  assert(await frei(p)); });
pruefe('Alle Apps auf einmal: nichts läuft rechts hinaus, weder die Auswahlleiste noch „Weitermachen“', async p => { await seiten(p); await p.setViewportSize({ width:360, height:780 }); await p.goto(EIGEN);
  const drin = () => p.evaluate(() => [...document.querySelectorAll('.paar .appbild, .wahlleiste img, .wahlleiste .los')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.right > e.closest('.paar, .wahlleiste').getBoundingClientRect().right; }).length);
  await p.locator('#verbinden .app').first().waitFor(); for (const a of await p.locator('#verbinden .app').all()) if (await a.getAttribute('aria-pressed') !== 'true') await a.click(); await p.waitForTimeout(300); assert.equal(await drin(), 0, 'Auswahlleiste');
  await p.evaluate(async () => { const k = await (await fetch('/katalog.json')).json(), ids = [...document.querySelectorAll('#verbinden .app b')].map(b => k.find(e => e.name === b.textContent).id); localStorage['baukasten:zuletzt'] = JSON.stringify({ adresse:'?apps=' + ids.join(',') }); }); await p.reload(); await p.locator('#weiter .appbild').nth(4).waitFor(); assert.equal(await drin(), 0, 'Weitermachen'); assert(await frei(p)); });
pruefe('Weitermachen: die Startseite führt dorthin zurück, wo man war', async p => { await seiten(p); await chemieStumm(p); await p.goto(EIGEN); assert.equal(await p.locator('#weiter').count(), 0); await p.evaluate(() => { localStorage['baukasten:zuletzt'] = '{"adresse":"?app=motor#motor/x","ding":"Kolben"}'; }); await p.reload(); await p.locator('#gruppen').waitFor(); assert.equal(await p.locator('#weiter').count(), 0);
  await p.goto(EIGEN + '?apps=chemie,bibliothek#molekuele/wasser'); await heisst(p, 'Wasser'); await p.goto(EIGEN); await p.locator('#weiter a').click(); await heisst(p, 'Wasser'); });
pruefe('Hell oder dunkel: einmal gewählt, gilt es überall, auch in offenen Fenstern', async p => {
  await p.goto(EIGEN); await p.getByRole('button', { name:'Menü', exact:true }).click(); await p.locator('#mehr').getByRole('button', { name:'Hell', exact:true }).click(); assert.equal(await p.locator('html').getAttribute('data-theme'), 'light');
  await p.goto(EIGEN + '?apps=humanmed'); await aktiv(p, 'Human Anatomy'); assert.equal(await sicht(p).locator('html').getAttribute('data-theme'), 'light');
  const zweites = await p.context().newPage(); await zweites.goto(EIGEN); await zweites.getByRole('button', { name:'Menü', exact:true }).click(); await zweites.locator('#mehr').getByRole('button', { name:'Dunkel', exact:true }).click(); await zweites.close();
  await sicht(p).locator('html[data-theme=dark]').waitFor(); assert.equal(await p.locator('html').getAttribute('data-theme'), 'dark'); });

// ---------- Bausteine laden ----------
pruefe('Katalog sagt die Wahrheit: was ein Inhalt bringt, können die Ansichten zeigen, und nichts sonst', async p => {
  await p.goto(EIGEN); await legeAn(p); const r = await p.evaluate(async () => {
    const { Huelle } = await import('/kern.js'), k = await (await fetch('/katalog.json')).json(), aus = [];
    for (const c of k.filter(k => k.bringt?.length)) { const h = new Huelle(); await Promise.all([c, ...k.filter(k => k.braucht)].map(async x => { (await h.stecke({ adresse:x.adresse, name:x.name, einstellungen:x.einstellungen })).k = x; }));
      for (let n = 0; !h.pakete().length && n < 100; n++) await new Promise(j => setTimeout(j, 50)); const dinge = h.pakete().map(p => p.wurzel).filter(Boolean).slice(0, 12); for (let i = 0; i < dinge.length && dinge.length < 200; i++) dinge.push(...(await h.teile({ ids:[dinge[i]], anzahl:25 })).dinge.map(d => d.id));
      // Ansichten mit einer Liste (`nur`) können wenige Dinge: Die kommen in die Stichprobe, sonst trifft sie sie nicht sicher
      for (const x of k.filter(x => x.braucht && x.einstellungen?.nur)) { const { nur } = await (await fetch('/' + x.einstellungen.nur)).json(); dinge.push(...Object.entries(nur).flatMap(([pk, ks]) => ks.slice(0, 5).map(i => pk + '/' + i))); }
      const alle = await h.dinge(dinge); if (alle.length < 3) aus.push(c.id + " nur " + alle.length); for (const m of h.module.filter(m => m.k.braucht)) { const kann = (await Promise.all(alle.map(d => m.leitung.frage('kennt', { dinge:[d] }).then(a => a.ids?.length > 0)))).includes(true),
        soll = m.k.braucht.every(b => c.bringt.includes(b)); if (kann !== soll) aus.push(`${c.id} × ${m.k.id}: Katalog ${soll}, wirklich ${kann}`); }
      for (const m of [...h.module]) h.ziehe(m); }
    return aus; });
  assert.deepEqual(r.filter(x => !/^(lernapp|biochemie) × (cubeswap|pathways)|^(geschichte|religion) × pathways/.test(x)), []); });      // die Probe-Flashcards der Tests hat weder Puzzlebilder noch Stationen
pruefe('Chemistry 3D und Library: Molekül in 3D und dasselbe im Chemie-Buch', async p => { await seiten(p); await chemieStumm(p); await p.goto(EIGEN); await kachel(p, p, 'Chemistry 3D').click(); await kachel(p, p, 'Library').click(); await p.locator('.knopf.los').click(); await waehle(p, 'molekuele/glucose'); await heisst(p, 'Traubenzucker');
  await innen(p, 0).getByText('#s=molekuele/glucose').waitFor(); await innen(p, 1).getByText('#id=biochemistry/glucose').waitFor(); assert(await frei(p));
  // Dasselbe wird nicht noch einmal angeboten, und kein Fenster verschwindet beim Blättern
  assert.equal(await p.locator('#leiste').getByRole('button', { name:'Glukose' }).count(), 0);
  await p.evaluate(() => location.hash = '#biochemistry/water'); await heisst(p, 'Wasser'); await p.evaluate(() => location.hash = '#alles'); await uebersicht(p, 'Chemistry 3D und Library'); for (const i of [0, 1]) await p.locator('#buehne iframe[data-platz="' + i + '"]:not([hidden])').waitFor(); });
// ---------- Eigenes abgleichen ----------
pruefe('Eigenes aus der Flashcards: Console findet Gleiches über lateinische Namen, fragt und merkt es sich', async p => {
  await p.goto(EIGEN); await legeAn(p); await p.goto(EIGEN + '?apps=humanmed,bibliothek&mit=eigenes'); const d = p.locator('#abgleich'), vergleiche = async () => { const l = await lager(p); await l.getByRole('button', { name:'Eigenes vergleichen' }).click(); };
  // Der Hinweis steht in der Zeile über der Bühne, und das Eigene ist gleich offen
  await heisst(p, 'Mein Bein'); await p.locator('#leiste').getByText('2 deiner Einträge gibt es anscheinend schon.').waitFor(); await p.locator('#leiste').getByRole('button', { name:'Vergleichen' }).click();
  await d.getByText('ist dasselbe wie „Oberschenkelknochen“').waitFor(); await d.getByText('zu sehen in Human Anatomy').first().waitFor(); assert.equal(await d.locator('input:checked').count(), 2); assert(await frei(p));
  await d.getByLabel(/^Zelle/).uncheck(); await d.getByRole('button', { name:'1 verbinden' }).click(); await d.waitFor({ state:'hidden' }); await p.locator('#leiste').waitFor({ state:'hidden' });
  await p.evaluate(() => location.hash = location.hash.replace(/[^/]+$/, 'k1')); await heisst(p, 'Femur (Knochen)');
  const adressen = () => p.frames().map(f => f.url()); for (let i = 0; i < 40 && !(adressen().some(u => u.endsWith('#s=skeletal-system/femur')) && adressen().some(u => /de\.html\?part=read#id=eigen-mein-bein-\w+\/k1$/.test(u))); i++) await p.waitForTimeout(200);
  assert(adressen().some(u => u.endsWith('#s=skeletal-system/femur')) && adressen().some(u => /de\.html\?part=read#id=eigen-mein-bein-\w+\/k1$/.test(u)), adressen().join(' '));
  await p.reload(); await heisst(p, 'Femur (Knochen)'); await p.waitForTimeout(1500); assert.equal(await leiste(p).getByRole('button', { name:'Vergleichen' }).count(), 0);
  await p.locator('#pfad button').first().click(); await heisst(p, 'Mein Bein');
  // In „Meine Apps“ lässt es sich ändern
  await vergleiche(); assert.equal(await d.getByLabel(/^Femur/).isChecked(), true); assert.equal(await d.getByLabel(/^Zelle/).isChecked(), false); await d.getByLabel(/^Femur/).uncheck(); await d.getByRole('button', { name:'Nichts verbinden' }).click(); await d.waitFor({ state:'hidden' });
  await vergleiche(); assert.equal(await d.getByLabel(/^Femur/).isChecked(), false); });
pruefe('Platz am Handy: eine Ansicht groß, Fenster offen, Tastatur offen, wieder teilen', async p => {
  const seite = SEITE.replace('<i>', `<button onclick="sag2(true)">Auf</button><button onclick="sag2(false)">Zu</button><input><i>`).replace('sag(\'bereit\')', "var sag2 = ganz => parent.postMessage({ jsonrpc:'2.0', method:'platz', params:{ ganz } }, '*'); sag('bereit')");
  await p.route(/\/(humanmed\/|learning-app\/de\.html\?part=(read|learn))$/, r => r.fulfill({ contentType:'text/html', body:seite })); await p.goto(EIGEN + '?apps=humanmed,bibliothek#skeletal-system/femur');
  const f = n => p.locator(`#buehne iframe[data-platz="${n}"]:not([hidden])`), hoch = async n => (await f(n).boundingBox()).height, unten = p.frameLocator('#buehne iframe[data-platz="1"]:not([hidden])').frameLocator('iframe'); await unten.getByText('#id=skeletal-system/femur').waitFor();
  const halb = await hoch(1); await zu(p, 'Human Anatomy'); assert(await hoch(0) > 600, 'eine allein'); assert(await frei(p)); await teile(p, 'Human Anatomy'); await zu(p, 'Library'); await teile(p, 'Library'); await titel(p, 1, 'Library'); assert.equal(await hoch(1), halb);
  await unten.getByText('Auf').click(); await p.waitForFunction(() => document.querySelector('#app.eng')); assert(await hoch(1) > 650); assert(!await p.locator('#pfad').isVisible());
  await unten.getByText('Zu').click(); await p.waitForFunction(() => !document.querySelector('#app.eng')); assert.equal(await hoch(1), halb);
  await unten.locator('input').click(); await p.setViewportSize({ width:390, height:470 }); await p.waitForFunction(() => document.querySelector('#app.tippt')); assert(await hoch(1) > 440); await p.setViewportSize({ width:390, height:800 }); await p.waitForFunction(() => !document.querySelector('#app.eng')); assert.equal(await hoch(1), halb);
  await p.setViewportSize({ width:800, height:360 }); await p.waitForTimeout(400); assert(await hoch(0) > 180 && await f(1).isVisible(), 'quer: nebeneinander'); await p.setViewportSize({ width:1200, height:800 }); assert(await f(0).isVisible() && await f(1).isVisible(), 'am großen Bildschirm immer beide'); });
pruefe('Balken zwischen zwei Ansichten: ziehen, bis zum Rand heißt eine allein, wird gemerkt', async p => {
  await seiten(p); await p.goto(EIGEN + '?apps=humanmed,bibliothek#skeletal-system/femur'); const t = p.locator('.teiler'), f = n => p.locator(`#buehne iframe[data-platz="${n}"]`), hoch = async n => (await f(n).boundingBox()).height; await titel(p, 1, 'Library');
  const ziehe = async y => { const b = await t.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2, y, { steps:8 }); await p.mouse.up(); };
  const vorher = await hoch(0); await ziehe((await t.boundingBox()).y + 120); const gross = await hoch(0); assert(gross > vorher + 90 && await hoch(1) > 80, `${vorher} → ${gross}`);
  await p.reload(); await titel(p, 1, 'Library'); await t.waitFor(); assert(Math.abs(await hoch(0) - gross) < 4, 'die Größe bleibt');
  await ziehe(795); assert(!await t.isVisible() && !await f(1).isVisible()); await aktiv(p, 'Human Anatomy');
  await p.reload(); await aktiv(p, 'Human Anatomy'); await p.waitForTimeout(500); assert(!await t.isVisible(), 'eine allein bleibt'); await teile(p, 'Library'); await t.waitFor(); assert(Math.abs(await hoch(0) - gross) < 4); });
pruefe('Mehr als zwei Apps: jede steht oben und unten, jedes Fenster wählt für sich', async p => {
  await seiten(p); await chemieStumm(p); await p.route(/\/radiotimemachine\//, r => r.fulfill({ contentType:'text/html', body:'<b></b>' }));
  await p.goto(EIGEN + '?apps=globus,bibliothek,radio,humanmed,chemie#molekuele/wasser'); const da = () => p.locator('#buehne iframe[data-platz]:not([hidden])').evaluateAll(l => l.sort((a, b) => a.dataset.platz - b.dataset.platz).map(f => f.title).join());
  await p.locator('.reiter[data-platz="0"] button:has(img)').nth(4).waitFor(); await p.locator('.reiter[data-platz="1"] button').nth(4).waitFor(); assert.equal(await p.locator('.reiter[data-platz="0"] button:has(img)').count(), 5); assert(await frei(p));
  for (const [nr, n] of [[0, 'Radio'], [1, 'Chemistry 3D'], [0, 'Human Anatomy'], [1, 'Chrono-Globe']]) { await reiter(p, nr, n).click(); assert.equal(await reiter(p, nr, n).getAttribute('aria-pressed'), 'true', n); }
  assert.equal(await da(), 'Human Anatomy,Chrono-Globe'); await p.reload(); await reiter(p, 1, 'Chrono-Globe').waitFor(); await p.waitForTimeout(1500); assert.equal(await da(), 'Human Anatomy,Chrono-Globe', 'bleibt nach dem Neuladen'); });
pruefe('Übersicht antippen, bevor alles geladen ist: Sie bleibt und füllt sich', async p => {
  await p.route(/quellen\/lernapp\.html/, async r => { await new Promise(ja => setTimeout(ja, 1200)); return r.continue(); }); await p.goto(EIGEN + '?apps=humanmed,bibliothek'); await p.locator('#pfad button').first().click(); await heisst(p, 'Körper entdecken');
  await p.waitForTimeout(1500); await heisst(p, 'Körper entdecken'); assert(p.url().endsWith('#alles')); });
pruefe('Von Hand verbinden: antippen oder suchen, bestätigen, wieder lösen', async p => {
  await p.goto(EIGEN); await legeAn(p); await p.goto(EIGEN + '?apps=humanmed,bibliothek&mit=eigenes'); const o = leiste(p), geh = k => p.evaluate(k => location.hash = location.hash.replace(/[^/]+$/, k), k); await heisst(p, 'Mein Bein');
  await o.getByRole('button', { name:'Vergleichen' }).click(); for (const n of [/^Femur/, /^Zelle/]) await p.locator('#abgleich').getByLabel(n).uncheck(); await p.locator('#abgleich').getByRole('button', { name:'Nichts verbinden' }).click(); await o.waitFor({ state:'hidden' });
  await geh('k4'); await heisst(p, 'Gipsverband'); await o.getByText('„Gipsverband“ ist noch mit nichts verbunden.').waitFor(); await o.getByRole('button', { name:'Verbinden' }).click(); await o.getByText('Tippe an oder suche, was „Gipsverband“ ist.').waitFor(); assert(await frei(p));
  await such(p, 'oberschenkel'); await p.locator('#treffer button').first().click(); await o.getByText('Ist „Gipsverband“ dasselbe wie „Oberschenkelknochen“?').waitFor(); assert(await frei(p)); await o.getByRole('button', { name:'Verbinden' }).click(); await heisst(p, 'Gipsverband'); await o.waitFor({ state:'hidden' });
  for (let i = 0; i < 40 && !p.frames().some(f => f.url().endsWith('#s=skeletal-system/femur')); i++) await p.waitForTimeout(200); assert(p.frames().some(f => f.url().endsWith('#s=skeletal-system/femur')), 'die andere Ansicht zeigt das Gleiche');
  // steht auch in der Vergleichsliste, obwohl die Namen nicht passen, und lässt sich dort lösen
  const l = await lager(p); await l.getByRole('button', { name:'Eigenes vergleichen' }).click(); const g = p.locator('#abgleich').getByLabel(/^Gipsverband/); assert.equal(await g.isChecked(), true); await g.uncheck(); await p.locator('#abgleich').getByRole('button', { name:/verbinden$/ }).click();
  await o.getByText('„Gipsverband“ ist noch mit nichts verbunden.').waitFor(); await o.getByRole('button', { name:'Verbinden' }).click(); await o.getByRole('button', { name:'Abbrechen' }).click();
  await o.getByRole('button', { name:'Für dieses Thema nicht mehr fragen' }).click(); await geh('k3'); await heisst(p, 'Salbe'); await p.waitForTimeout(300); assert.equal(await o.isVisible(), false); });
pruefe('Eigene Inhalte, noch keine da: sagt es, führt zum Anlegen und zeigt sie dann von selbst', async p => {
  await p.goto(EIGEN); for (const n of [/Human Anatomy/, /^Library/]) await p.locator('.app').filter({ hasText:n }).first().click(); await p.getByRole('button', { name:'Eigene Inhalte' }).click(); await p.locator('#leiste').getByText('Du hast noch keine eigenen Inhalte').waitFor();
  assert.match(await p.locator('#leiste').getByRole('link', { name:'Anlegen' }).getAttribute('href'), /de\.html#own$/); await legeAn(p); await heisst(p, 'Mein Bein');
  // Ansehen und schließen ändert nichts, noch einmal tippen nimmt es wieder heraus
  const l = await lager(p), eigene = l.getByRole('button', { name:'Eigene Inhalte', exact:true }); assert.equal(await eigene.getAttribute('aria-pressed'), 'true'); await taste(l, 'Fertig').click(); await p.waitForTimeout(600); assert.match(p.url(), /mit=eigenes#eigen-/); await heisst(p, 'Mein Bein');
  await lager(p); await eigene.click(); await p.waitForFunction(() => !location.href.includes('eigen')); await leiste(p).waitFor({ state:'hidden' }); });
pruefe('Namen vergleichen: Klammern, Umlaute, Bindestriche und Kürzel', async p => {
  await p.goto(EIGEN); assert.deepEqual(await p.evaluate(async () => { const { formen, istKuerzel } = await import('/namen.js'); return [formen('Hörschnecke (Cochlea)'), formen('Os-Femoris'), formen('Fuß'), formen('S1'), istKuerzel('SMA'), istKuerzel('Ohr'), formen(null)]; }),
    [['horschnecke cochlea', 'horschnecke', 'cochlea'], ['os femoris'], ['fuss'], [], true, false, []]); });
// ---------- Störungen ----------
pruefe('Vermittlung: kaputte, falsche und wirre Module schaden dem Rest nicht', async p => {
  p.on('dialog', () => assert.fail('Fremdes HTML wurde ausgeführt')); await p.goto(EIGEN + 'tests/leer.html'); const r = await p.evaluate(async () => { const { Huelle } = await import('/kern.js'), h = new Huelle(), s = m => h.stecke({ adresse:`module/${m}.html` }, null, 1500);
    await s('probe'); const [v, k, w] = [await s('version'), await s('kaputt'), await s('wirr')], [b, x] = await h.dinge(['probe/b', 'wirr/a']);
    return { version:v.fehler, kaputt:k.fehler, doppelt:w.doppelt.map(p => p.id), pakete:h.pakete().map(p => p.id), b:b.name, wirr:x.name, probe:(await h.suche('Pyramide')).map(d => d.id), teile:(await h.teile({ ids:['probe/a'] })).dinge.map(d => d.name) }; });
  assert.match(r.version, /Vertrag 99/); assert.match(r.kaputt, /meldet sich nicht/); assert.deepEqual([r.doppelt, r.pakete, r.b, r.wirr, r.probe, r.teile], [['probe'], ['probe', 'wirr'], 'Pyramide', '<img src=x onerror=alert(1)>', ['probe/b'], ['Pyramide', 'Allein']]); }, /absichtlich kaputt/);
pruefe('Bücher nicht erreichbar: Die Apps gehen trotzdem, „Meine Apps“ sagt warum', async p => { await seiten(p); await p.route(REGAL, r => r.abort()); await p.goto(EIGEN + '?apps=humanmed,bibliothek#skeletal-system/femur'); await innen(p, 0).getByText('#s=skeletal-system/femur').waitFor(); await p.locator('#bausteine i').waitFor(); const l = await lager(p); await l.getByText(/^Körper-Bücher: /).waitFor(); }, /Failed to load|ERR_FAILED/);
pruefe('Vermittlung: spätes Modul, Nachrücken bei doppeltem Paket, Fähigkeit fehlt', async p => {
  await p.goto(EIGEN + 'tests/leer.html'); const r = await p.evaluate(async () => { const { Huelle } = await import('/kern.js'), h = new Huelle(), aus = {};
    const s = await h.stecke({ adresse:'module/spaet.html' }, null, 600); aus.vorher = s.fehler; await new Promise(j => setTimeout(j, 1500)); aus.nachher = [s.fehler, h.pakete().map(p => p.id)];
    const a = await h.stecke({ adresse:'module/probe.html' }), b = await h.stecke({ adresse:'module/probe.html' }); aus.doppelt = [a.pakete.length, b.pakete.length, b.doppelt.length]; h.ziehe(a); aus.danach = [b.pakete.length, (await h.dinge(['probe/b']))[0]?.name];
    aus.kannNicht = await b.leitung.frage('fliegen').catch(f => f.message); aus.wer = [await h.waehle('probe/b'), await h.waehle('nix/da')]; return aus; });
  assert.deepEqual(r, { vorher:'meldet sich nicht', nachher:[undefined, ['spaet']], doppelt:[1, 0, 1], danach:[1, 'Pyramide'], kannNicht:'„fliegen“ kann ich nicht', wer:[true, false] }); });
pruefe('Ansicht finden: Ein Detail lädt nicht das ganze Fachgebiet', async p => {
  await p.goto(EIGEN + 'tests/leer.html'); const r = await p.evaluate(async () => { const { Huelle } = await import('/kern.js'), baum = { system:null, physiologie:'system', zellen:'physiologie', detail:'zellen', klappe:'herz', herz:'system' }, aus = {};
    const m = { kannst:() => true, leitung:{ frage:async (_, { dinge }) => ({ ids:dinge.map(d => d.id).filter(i => ['system', 'herz'].includes(i)) }) } };
    const h = { module:[m], dinge:async ids => ids.map(id => ({ id, teilVon:baum[id] })), verbindungen:async () => [], teile:async () => ({ dinge:[] }) };
    for (const id of ['detail', 'klappe', 'physiologie']) aus[id] = (await Huelle.prototype.ansichtenFuer.call(h, id)).flatMap(t => t.ids); return aus; });
  assert.deepEqual(r, { detail:[], klappe:['herz'], physiologie:['system'] }); });
pruefe('Ohne Netz: Server aus, die Console läuft weiter', async p => {
  const HIER = 'http://localhost:8813/', s = await starte(8813); await p.goto(HIER); await p.getByText('Die App läuft auch ohne Internet').waitFor(); await p.evaluate(() => navigator.serviceWorker.ready);
  // Jede Datei der App ist gespeichert, auch die eines neuen Bausteins
  const da = await p.evaluate(async () => (await (await caches.open((await caches.keys()).find(k => k.startsWith('baukasten-app-')))).keys()).map(k => new URL(k.url).pathname.slice(1))), soll = ['ansichten', 'quellen', 'inhalte', 'bilder'].flatMap(o => fs.readdirSync(o).filter(d => /\.(html|js|json)$|^app-/.test(d)).map(d => o + '/' + d)).concat(fs.readdirSync('.').filter(d => /\.(html|js|json|css)$/.test(d) && d !== 'sw.js'));
  assert.deepEqual(soll.filter(d => !da.includes(d)), [], 'nicht gespeichert');
  await new Promise(ja => { s.close(ja); s.closeAllConnections(); }); await p.context().setOffline(true);
  await p.goto(HIER); await p.locator('.paar').first().waitFor(); await p.goto(HIER + '?apps=chemie#molekuele/wasser'); await heisst(p, 'Wasser'); await p.getByText('Das braucht Internet').waitFor();
  }, /Failed to load|ERR_|fetch|braucht Internet/, true);
pruefe('Mitnehmen: Inhalte landen im Speicher, ein Fehler wird gesagt, zweiter Versuch gelingt', async p => {
  let kaputt = true; await p.context().route(/\/(humanmed\/|cube-swap\/\?mitnehmen|chemie\/|chronoglobe\/\?lang=de|learning-app\/de\.html\?part=read|fernseher\/|sternwarte\/|pathways\/|koran-app\/)$/, r => r.fulfill({ contentType:'text/html', body:`<script>parent.postMessage({ jsonrpc:'2.0', method:'offline', params:${kaputt ? '{ fehler:true }' : '{ fertig:2, gesamt:2 }'} }, '*')</script>` }));
  await p.goto(EIGEN); const b = p.locator('#geraet'); await b.getByRole('button', { name:'Für unterwegs laden' }).click(); await b.getByText('nicht ganz geklappt').waitFor(); kaputt = false;
  await b.getByRole('button', { name:'Für unterwegs laden' }).click(); await b.getByText('Alles ist auf diesem Gerät').waitFor(); assert.equal(await p.locator('iframe').count(), 0); assert(await frei(p));
  assert.equal(await p.evaluate(async () => (await (await caches.open('baukasten-mit-1')).keys()).filter(k => k.url.includes('/buecher/')).length), 9);
  await p.reload(); await b.getByRole('button', { name:'Neu laden' }).waitFor(); }, /nicht vollständig|Failed to load/, true);
pruefe('Installiert: Die Bücher kommen von selbst mit, die großen Modelle nicht', async p => {
  await p.addInitScript(() => { const m = window.matchMedia.bind(window); window.matchMedia = q => q === '(display-mode: standalone)' ? { matches:true, addEventListener() {} } : m(q); });
  await p.goto(EIGEN);
  const buecher = () => p.evaluate(async () => (await (await caches.open('baukasten-mit-1')).keys()).filter(k => k.url.includes('/buecher/')).length);
  for (const bis = Date.now() + 20000; await buecher() < 9 && Date.now() < bis;) await p.waitForTimeout(200);
  assert.equal(await buecher(), 9);
  await p.locator('#geraet').getByRole('button', { name:'Für unterwegs laden' }).waitFor(); }, undefined, true);
// ---------- Auf allen Geräten (stand.js) ----------
// Ein Server wie der echte im Kleinen (lernstand.mjs): je Kennung eine Datei mit Version, `?wait` hält die Frage offen
const ablage = () => { const da = new Map(); return { da, an:async k => {
  await k.addInitScript(() => { window.HB_SERVER = 'https://abgleich.test'; });
  await k.route(/^https:\/\/abgleich\.test\//, async r => { const q = r.request(), u = new URL(q.url()), id = u.pathname.slice(1);
    const kopf = { 'access-control-allow-origin':'*', 'access-control-expose-headers':'x-version, x-wait' }, sag = (status, e, mehr) => r.fulfill({ status, headers:{ ...kopf, ...(e ? { 'x-version':String(e.v) } : {}), ...mehr }, body:status === 200 ? e.d : '' }).catch(() => {});
    if (q.method() === 'PUT') { const e = da.get(id), v = Number(q.headers()['x-version'] ?? 0); if (e && v !== e.v) return sag(409, e); const n = { v:(e?.v ?? 0) + 1, d:q.postDataBuffer() }; da.set(id, n); return sag(200, { v:n.v, d:'{}' }); }
    if (!da.has(id)) return sag(404);
    if (u.searchParams.has('wait')) { const v = Number(q.headers()['x-version']); for (let i = 0; i < 20 && da.get(id).v === v; i++) await new Promise(ja => setTimeout(ja, 250)); if (da.get(id).v === v) return sag(204, da.get(id), { 'x-wait':'1' }); }
    return sag(200, da.get(id)); }); } }; };
pruefe('Auf allen Geräten: ein Code, beides bleibt, Löschen gilt überall, ohne Neuladen', async p => {
  const srv = ablage(), zwei = await browser.newContext({ locale:'de-DE', serviceWorkers:'block' }); await srv.an(p.context()); await srv.an(zwei);
  const q = await zwei.newPage(), liste = s => s.evaluate(() => JSON.parse(localStorage.getItem('hb:lernliste') ?? '[]').sort().join());
  const gleich = async (s, soll) => { for (const bis = Date.now() + 25000; await liste(s) !== soll && Date.now() < bis;) await s.waitForTimeout(200); assert.equal(await liste(s), soll); };
  const vorher = (s, x) => s.evaluate(x => { localStorage.setItem('hb:lernliste', JSON.stringify([x])); localStorage.setItem('baukasten:teiler', x); }, x);
  const fenster = async s => { await s.getByRole('button', { name:'Menü' }).click(); await s.getByRole('button', { name:'Auf allen Geräten' }).click(); };
  await p.goto(EIGEN); await vorher(p, 'a'); await fenster(p); await p.getByRole('button', { name:'Neuen Code erstellen' }).click(); await p.getByText('Alles ist abgeglichen').waitFor();
  const code = await p.evaluate(() => localStorage.getItem('hb:code'));
  await q.goto(EIGEN); await vorher(q, 'b'); await fenster(q); await q.getByLabel('Code vom anderen Gerät').fill(code); await q.getByRole('button', { name:'Verbinden', exact:true }).click();
  await gleich(q, 'a,b'); await gleich(p, 'a,b');
  await p.evaluate(() => localStorage.setItem('hb:lernliste', '["b"]')); await gleich(q, 'b');
  assert.equal(await q.evaluate(() => localStorage.getItem('baukasten:teiler')), 'b', 'Was zum Gerät gehört, bleibt dort');
  assert(![...srv.da.values()].some(e => e.d.includes('lernliste')), 'Zum Server geht nichts Lesbares');
  await zwei.close(); }, /status of 404/);   // 404: auf dem Server liegt noch nichts

// ---------- Ausführen ----------
const wahl = pruefungen.filter(x => !process.argv[2] || x.name.includes(process.argv[2])); let schlecht = 0; const schlange = [...wahl];
await Promise.all(Array.from({ length:5 }, async () => { for (let x; x = schlange.shift();) {
  const k = await browser.newContext({ viewport:{ width:390, height:800 }, isMobile:true, hasTouch:true, locale:'de-DE', serviceWorkers:x.speicher ? 'allow' : 'block' }), p = await k.newPage(), fehler = []; p.setDefaultTimeout(8000);
  p.on('pageerror', e => /Service worker is disabled because the context is sandboxed/.test(e.message) || fehler.push(e.message));   // kommt von der Sperre des Prüfwerkzeugs
  p.on('console', m => m.type() === 'error' && fehler.push(m.text()));
  await k.route(/^https:/, r => { const u = r.request().url(), d = ALLES[u.split('/buecher/')[1]]; return d ? r.fulfill({ json:d, headers:{ 'access-control-allow-origin':'*' } }) : r.fulfill({ contentType:'text/html', body:'Fremde Seite' }); });
  const t = Date.now(); try { await x.tu(p); const f = fehler.filter(f => !x.erlaubt?.test(f)); assert.deepEqual(f, [], 'Fehler im Browser'); console.log('gut     ', x.name, `${Date.now() - t} ms`); }
  catch (f) { schlecht++; console.log('SCHLECHT', x.name, '\n   ', String(f.message).slice(0, 700), fehler.join('\n    ')); }
  await k.close(); } }));
await browser.close(); server.forEach(s => s.close()); console.log(schlecht ? `${schlecht} von ${wahl.length} schlecht` : `Alle ${wahl.length} gut`); process.exit(schlecht ? 1 : 0);
