// Prüft die App im Browser: node tests/pruefe.mjs [Suchwort]. Jede Prüfung läuft in einem eigenen Browserfenster, mehrere zugleich.
import { createRequire } from 'node:module'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { starte } from './server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const EIGEN = 'http://localhost:8811/', FREMD = 'http://localhost:8812/', server = [await starte(8811), await starte(8812)];
const browser = await chromium.launch({ args:['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), pruefungen = [];
const pruefe = (name, tu, erlaubt, speicher) => pruefungen.push({ name, tu, erlaubt, speicher });   // speicher: mit Service Worker
// Das gemeinsame Regal, klein nachgestellt: `fach` trennt Körper und Geschichte wie im echten
const REGAL = /colab-knowledge-graph\/buecher\//, buch = r => r.request().url().split('/buecher/')[1];
const regal = (koerper, welt) => ({ ...koerper, ...welt, 'index.json':{ datasets:[...koerper['index.json'].datasets.map(d => ({ subject:'koerper', ...d })), ...welt['index.json'].datasets.map(d => ({ subject:'geschichte', ...d }))] } });
const LERN = { 'index.json':{ datasets:[{ file:'skeletal-system.json', de:{ file:'de/skeletal-system.json', label:'Skelett' } }, { file:'cell-biology.json', root:'cell', de:{ file:'de/cell-biology.json', label:'Zelle' } }, { file:'biochemistry.json', de:{ file:'de/biochemistry.json', label:'Biochemie' } }] },
  'de/biochemistry.json':{ meta:{}, nodes:[{ id:'biochemistry', name:'Biochemie', parent:null }, { id:'water', name:'Wasser', parent:'biochemistry' }, { id:'glucose', name:'Glukose', parent:'biochemistry', function:'Zucker im Blut.' }], edges:[{ from:'glucose', to:'water', name:'wird zu' }] },
  'de/skeletal-system.json':{ meta:{ label:'Skelett' }, nodes:[{ id:'skeletal_system', name:'Skelett', parent:null }, { id:'femur', name:'Oberschenkelknochen', parent:'skeletal_system', function:'Trägt.' }, { id:'hydroxyapatite', name:'Hydroxylapatit', parent:'skeletal_system' }], edges:[] },
  'de/cell-biology.json':{ meta:{ label:'Zelle' }, nodes:[{ id:'cell', name:'Zelle', parent:null }], edges:[] } };
const E = (id, name, year, geo) => ({ id, name, year, geo, parent:'thema-seuchen', place:'Irgendwo', function:name + ' geschah.' });
const WELT = { 'index.json':{ datasets:[{ title:'W', file:'weltgeschichte-1347-1789.json', de:{ file:'de/weltgeschichte-1347-1789.json', label:'Weltgeschichte' } }, { title:'X', file:'weltgeschichte-1900-1991.json', de:{ file:'de/weltgeschichte-1900-1991.json', label:'20. Jahrhundert' } }] },
  'de/weltgeschichte-1900-1991.json':{ meta:{}, nodes:[{ id:'thema-seuchen', name:'Neues', parent:null }, { ...E('mondlandung', 'Mondlandung', 1969, [28.6, -80.6]), radio:'mond' }, { ...E('salzmarsch', 'Salzmarsch', 1930, [20.9, 72.8]), radio:'1930' }, { ...E('zweites', 'Zweites', 1930, [1, 2]), radio:'1930' }, { ...E('gagarin', 'Gagarin', 1961, [45.9, 63.3]), radio:'gagarin' }], edges:[] },
  'de/weltgeschichte-1347-1789.json':{ meta:{ description:'Ereignisse.' }, nodes:[{ id:'thema-seuchen', name:'Seuchen', parent:null }, E('pest', 'Die Pest', 1347, [38.19, 15.55]), E('armada', 'Die Armada', 1588, [50.9, 1.5])], edges:[{ id:'a', from:'pest', to:'armada', name:'Folge' }] } };
const ALLES = regal(LERN, WELT);

// Was jemand in der Lern-App selbst angelegt hat, liegt in ihrem Speicher auf diesem Gerät
const MEINS = { meta:{ title:'Mein Bein' }, nodes:[{ id:'bein', name:'Mein Bein', parent:null }, { id:'k1', name:'Femur (Knochen)', synonyms:['Os femoris'], parent:'bein', function:'Meine Notiz.' }, { id:'k2', name:'Zelle', parent:'bein' }, { id:'k3', name:'Salbe', synonyms:['HA'], parent:'bein' }, { id:'k4', name:'Gipsverband', parent:'bein' }], edges:[{ from:'k1', to:'k4', name:'braucht' }] };
const legeAn = (p, titel = 'Mein Bein', data = MEINS) => p.evaluate(([titel, data]) => new Promise((ja, nein) => { const o = indexedDB.open('wg_main', 1); o.onupgradeneeded = () => o.result.createObjectStore('kv'); o.onerror = nein;
  o.onsuccess = () => { const t = o.result.transaction('kv', 'readwrite'), s = t.objectStore('kv'); s.put({ saved:1, data }, 'g:' + titel); s.put({ saved:1, src:'x', data }, 'g:Mitgeliefert'); s.put({ saved:1, data }, 'g:Mein Bein (backup 2026-01-01)'); t.oncomplete = () => { o.result.close(); new BroadcastChannel('wg_main').postMessage('g:' + titel); ja(); }; }; }), [titel, data]);

const offen = p => p.locator('#karte h1');
const heisst = (p, n) => p.waitForFunction(n => document.querySelector('#karte h1')?.textContent === n, n).catch(async () => assert.fail(`Überschrift ${await offen(p).textContent().catch(() => '–')} statt ${n}`));
const reiter = (p, n) => p.locator('.reiter').first().getByRole('button', { name:n, exact:true });
const aktiv = (p, n) => p.locator('.reiter').first().locator('[aria-pressed=true]').getByText(n, { exact:true }).waitFor({ state:'attached' });
const sicht = p => p.frameLocator('#buehne iframe[data-platz="0"]:not([hidden])');
const lager = async p => { await p.getByRole('button', { name:'Bausteine' }).click(); return p.locator('#lager'); };
const taste = (l, n) => l.getByRole('button', { name:n, exact:true }).first(), platte = (l, n) => l.getByRole('region', { name:'Platte ' + n, exact:true });
async function vonAdresse(p, url) { const l = await lager(p); if (!await l.locator('input[type=url]').count()) await l.getByRole('button', { name:'+ Neuer Inhalt' }).click(); await l.locator('input[type=url]').fill(url); await l.getByRole('button', { name:'Prüfen' }).click(); return l; }
// Die Seite Chemie liegt draußen; hier genügt eine, die sagt, unter welcher Adresse sie geladen wurde
const chemieStumm = p => p.route(/\/chemie\//, r => r.fulfill({ contentType:'text/html', body:'<i></i><script>const z = () => document.querySelector("i").textContent = location.hash; addEventListener("hashchange", z); z(); parent.postMessage({ jsonrpc:"2.0", method:"bereit" }, "*")</script>' }));
const frei = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// ---------- Fünf Fachgebiete ----------
pruefe('Startseite zeigt die Apps, Tippen öffnet eine', async p => { await p.goto(EIGEN); await p.locator('.paar').first().waitFor(); assert(await frei(p));
  assert.deepEqual(await p.locator('.stein').evaluateAll(l => l.map(s => [s.querySelector('h2').textContent, !!s.querySelector('.marke'), !!s.closest('#beispiele')].join())), ['Frei bauen,false,false', 'Chemie,true,true', 'Motor,true,true', 'Ablauf,true,true', 'Alles zusammen,true,true']);
  assert.deepEqual(await p.locator('.paar').evaluateAll(l => l.map(s => s.querySelector('h3').textContent + ': ' + s.querySelector('small').textContent)), ['Körper lernen: HumanMed + Lern-App', 'Geschichte lernen: Lern-App + ChronoGlobe', 'Geschichte hören: ChronoGlobe + Radio', 'Hören und lesen: Lern-App + Radio', 'Sehen und lesen: Lern-App + Fernseher', 'Körper ansehen: Lern-App + Fernseher', 'Chemie lernen: Lern-App + Chemie 3D', 'Körper puzzeln: Lern-App + Cube Swap']); await p.getByText('Werkstatt und Beispiele').click();
  await p.getByText('Chemie', { exact:true }).click(); await heisst(p, 'Periodensystem'); });
pruefe('Chemie: Element antippen, Molekül sehen, zurück', async p => {
  await p.goto(EIGEN + '?app=chemie'); await aktiv(p, 'Übersicht'); await sicht(p).getByRole('button', { name:/Sauerstoff/ }).click(); await heisst(p, 'Sauerstoff');
  await aktiv(p, 'Übersicht'); await p.locator('#karte').getByRole('button', { name:/\(Wasser\)/ }).click(); await heisst(p, 'Sauerstoffatom');
  await p.locator('#pfad').getByRole('button', { name:'Wasser', exact:true }).click(); await heisst(p, 'Wasser'); await reiter(p, 'Raum').waitFor();
  await p.goBack(); await heisst(p, 'Sauerstoffatom'); await p.goBack(); await heisst(p, 'Sauerstoff'); assert(await frei(p)); });
pruefe('Motor: Werte laufen, Regler und Schalter wirken', async p => {
  await p.goto(EIGEN + '?app=motor'); await aktiv(p, 'Raum'); await p.locator('#karte input[type=range]').fill('3000');
  await p.waitForFunction(() => [...document.querySelectorAll('#karte dd')].some(d => d.textContent.startsWith('3.000'))); await reiter(p, 'Werte').click(); await sicht(p).getByText('Drehzahl').first().waitFor();
  await p.getByText('Motor läuft').click(); await p.waitForFunction(() => !document.querySelector('#karte input[type=checkbox]').checked); });
pruefe('Ablauf: Weiter bewegt die Marke', async p => { await p.goto(EIGEN + '?app=ablauf'); await aktiv(p, 'Zusammenhänge'); const dd = p.locator('#karte dd').first(), vor = await dd.textContent(); await p.getByRole('button', { name:'Weiter' }).click(); await p.waitForFunction(v => document.querySelector('#karte dd').textContent !== v, vor); });
pruefe('Medizin: HumanMed bekommt die Kennung, sonst springt eine andere Ansicht ein', async p => {
  await p.goto(EIGEN + '?app=medizin#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); await aktiv(p, 'HumanMed'); await p.waitForTimeout(500);
  const u = p.frames().map(f => f.url()).find(u => u.includes('/humanmed/')); assert(u?.endsWith('#s=skeletal-system/femur'), u); });
pruefe('Medizin: Antippen in HumanMed zeigt den Text, ohne Neuladen und ohne Zurückspringen', async p => {
  let geladen = 0; await p.route(/\/humanmed\//, r => { geladen++; return r.fulfill({ contentType:'text/html', body:`<button onclick="sag('gewaehlt', { id:'skeletal-system/hydroxyapatite' })">Tipp</button><button onclick="sag('gewaehlt', { id:'skeletal-system/skeletal_system' })">Skelett</button><i></i><script>
    let n = 0; const sag = (method, params) => { if (params) history.replaceState(null, '', '#s=' + params.id); parent.postMessage({ jsonrpc:'2.0', method, params }, '*'); }; onhashchange = () => document.querySelector('i').textContent = ++n + location.hash; sag('bereit');</script>` }); });
  await p.goto(EIGEN + '?app=medizin#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); const f = sicht(p).frameLocator('iframe'); await f.getByText('Skelett').click(); await heisst(p, 'Skelett'); await aktiv(p, 'HumanMed');
  await p.waitForTimeout(900); assert.equal(await f.locator('i').textContent(), '', 'springt nicht zurück');
  await p.goBack(); await heisst(p, 'Oberschenkelknochen'); await f.getByText('1#s=skeletal-system/femur').waitFor(); assert.equal(geladen, 1, 'nicht neu geladen');
  // Nachrichten von woanders zählen nicht
  await p.evaluate(() => document.querySelector('#buehne iframe[data-platz="0"]:not([hidden])').contentWindow.postMessage({ jsonrpc:'2.0', method:'gewaehlt', params:{ id:'skeletal-system/skeletal_system' } }, '*')); await p.waitForTimeout(500); await heisst(p, 'Oberschenkelknochen'); });
pruefe('ChronoGlobe meldet, was angetippt wurde: Der Fernseher folgt, und ohne Video bleibt er stehen', async p => { await seiten(p);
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
  await p.goto(EIGEN + '?app=medizin#common-diseases/bruch'); await heisst(p, 'Bruch'); await p.getByText('Betrifft „Oberschenkelknochen“.').waitFor(); await modell('skeletal-system/femur');
  await p.evaluate(() => location.hash = '#common-diseases/weich'); await heisst(p, 'Weiche Knochen'); await p.getByText('Betrifft „Skelett“.').waitFor(); await modell('skeletal-system/skeletal_system'); });
pruefe('Chemie zur Medizin und zurück, ohne etwas einzustecken', async p => { await p.goto(EIGEN + '?app=chemie#elemente/Ca'); await p.locator('#karte').getByRole('button', { name:'Hydroxylapatit' }).click(); await heisst(p, 'Hydroxylapatit'); await p.locator('#karte').getByRole('button', { name:'Calcium' }).click(); await heisst(p, 'Calcium'); });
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
  const chip = n => p.locator('#karte, #leiste').getByRole('button', { name:n, exact:true });
  await p.goto(EIGEN + '?app=geschichte#weltgeschichte-1347-1789/armada'); await heisst(p, 'Die Armada'); await p.waitForTimeout(600); assert.equal(koerper, 0, 'Ohne Verweis wird nichts geholt');
  await p.evaluate(() => location.hash = '#weltgeschichte-1900-1991/spanische-grippe'); await heisst(p, 'Spanische Grippe'); await zeigt('?lang=de#spanische-grippe'); await chip('Grippe').click(); await heisst(p, 'Grippe');
  await zeigt('#id=common-diseases/influenza'); await p.getByText('Kommt vor bei „Spanische Grippe“.').waitFor(); assert(await frei(p));
  await p.locator('#suche').fill('Luftröhre'); await p.locator('#treffer').getByText('Nichts gefunden.').waitFor(); await p.locator('#suche').fill('');
  await p.goBack(); await heisst(p, 'Spanische Grippe'); await p.locator('#pfad button').first().click(); await heisst(p, 'Geschichte lernen'); assert.equal(await chip('Abwehr').count(), 0, 'Die Übersicht bleibt beim Thema');
  await p.goto('about:blank'); await p.goto(EIGEN + '?app=geschichte#common-diseases/influenza'); await heisst(p, 'Grippe'); await chip('Spanische Grippe').waitFor();   // als Lesezeichen
  await p.goto('about:blank'); await p.goto(EIGEN + '?app=medizin#immune-system/lymph_node'); await heisst(p, 'Lymphknoten'); await chip('Die Pest').click(); await heisst(p, 'Die Pest'); await p.getByText('Betrifft „Lymphknoten“.').waitFor(); await zeigt('#id=weltgeschichte-1347-1789/pest');
  await p.goto('about:blank'); await p.goto(EIGEN + '?apps=humanmed,lernen,globus&x#weltgeschichte-1900-1991/spanische-grippe'); await heisst(p, 'Spanische Grippe'); await p.getByText('Betrifft „Luftröhre“.').waitFor({ state:'attached' }).catch(() => assert.fail('Zwei Schritte: Ereignis → Krankheit → Organ')); });
pruefe('Dauert das Finden lange, bleibt nicht der Treffer von vorhin stehen', async p => {
  const L = { 'index.json':{ datasets:[{ title:'K', pattern:{}, file:'common-diseases.json', root:'diseases', de:{ file:'de/common-diseases.json', label:'Krankheiten' } }] }, 'de/common-diseases.json':{ meta:{}, nodes:[{ id:'influenza', name:'Grippe', parent:null }], edges:[] } };
  const W = structuredClone(WELT); W['de/weltgeschichte-1900-1991.json'].nodes.push({ ...E('spanische-grippe', 'Spanische Grippe', 1918, [39, -96.8]), radio:'1918' });
  const R = regal(L, W); await p.route(REGAL, r => r.fulfill({ json:R[buch(r)], headers:{ 'access-control-allow-origin':'*' } }));
  await p.route(/\/kern\.js$/, async r => { const a = await r.fetch(), t = await a.text(), neu = t.replace("await probiere([ding], 'genau');", "$& await new Promise(ja => setTimeout(ja, 1200));"); assert.notEqual(t, neu); return r.fulfill({ response:a, body:neu }); });
  await p.goto(EIGEN + '?app=radioglobus#weltgeschichte-1900-1991/spanische-grippe'); await heisst(p, 'Spanische Grippe'); await p.locator('#leiste').getByRole('button', { name:'Grippe', exact:true }).click(); await heisst(p, 'Grippe');
  for (const i of [0, 1]) await p.locator('.wie').nth(i).getByText('Kommt vor bei „Spanische Grippe“.').waitFor(); });
pruefe('Fremdes Werkzeug: Landkarte bekommt den Ort', async p => { await p.goto(EIGEN + '?app=alles#orte/hamburg'); await aktiv(p, 'Landkarte'); await p.waitForFunction(() => true); await p.waitForTimeout(600); assert(p.frames().some(f => /openstreetmap.*marker=53\.\d+%2C(9|10)/.test(f.url())), p.frames().map(f => f.url()).join('\n')); });
pruefe('Sehr großer Inhalt: Zahlen', async p => { await p.goto(EIGEN + '?app=alles#zahlen/999999937'); await heisst(p, '999999937').catch(async () => assert.fail(await offen(p).textContent())); });

// ---------- Zwei Ansichten ----------
const zweite = p => p.locator('.reiter').nth(1), SEITE = `<b></b><button onclick="sag('gewaehlt', { id:'skeletal-system/hydroxyapatite' })">Karte</button><i></i><script>let n = 0; const b = document.querySelector('b'); b.textContent = location.hash;
  const sag = (method, params) => { if (params) history.replaceState(null, '', '#id=' + params.id); parent.postMessage({ jsonrpc:'2.0', method, params }, '*'); }; onhashchange = () => { b.textContent = location.hash; document.querySelector('i').textContent = ++n; }; sag('bereit');</script>`;
pruefe('Lernen: Lern-App und 3D-Modell zugleich, jede Karte führt das Modell, ohne die Lern-App zu stören', async p => {
  const geladen = []; await p.route(/\/(humanmed\/|learning-app\/de\.html)$/, r => { geladen.push(r.request().url()); return r.fulfill({ contentType:'text/html', body:SEITE }); });
  await p.goto(EIGEN + '?app=medizin#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); await aktiv(p, 'HumanMed'); await zweite(p).locator('[aria-pressed=true]').getByText('Lern-App', { exact:true }).waitFor({ state:'attached' }); assert(await frei(p));
  const oben = sicht(p).frameLocator('iframe'), unten = p.frameLocator('#buehne iframe[data-platz="1"]:not([hidden])').frameLocator('iframe');
  await oben.getByText('#s=skeletal-system/femur').waitFor(); await unten.getByText('#id=skeletal-system/femur').waitFor(); assert(!await p.locator('#karte').isVisible());
  await unten.getByText('Karte').click(); await heisst(p, 'Hydroxylapatit'); await p.waitForTimeout(900); assert.equal(await unten.locator('i').textContent(), '', 'Lern-App springt nicht');
  await p.locator('#suche').fill('skelett'); await p.locator('#treffer button').first().click(); await heisst(p, 'Skelett'); await unten.getByText('#id=skeletal-system/skeletal_system').waitFor(); await oben.getByText('#s=skeletal-system/skeletal_system').waitFor();
  assert.equal(geladen.length, 2, 'nichts lädt neu: ' + geladen); });
pruefe('Zweite Ansicht: dazu, tauschen, schließen, wird gemerkt', async p => {
  await chemieStumm(p); await p.goto(EIGEN + '?app=chemie#molekuele/wasser'); await aktiv(p, 'Chemie 3D'); await reiter(p, 'Raum').click(); await aktiv(p, 'Raum'); assert.equal(await zweite(p).isVisible(), false); await p.getByRole('button', { name:'Zweite Ansicht dazu' }).click(); await zweite(p).waitFor();
  await zweite(p).getByRole('button', { name:'Werte', exact:true }).click(); await p.frameLocator('#buehne iframe[data-platz="1"]:not([hidden])').getByText('Anzahl Atome').first().waitFor(); await aktiv(p, 'Raum'); assert.equal(await p.locator('#buehne iframe:not([hidden])').count(), 2);
  await reiter(p, 'Werte').click(); await aktiv(p, 'Werte'); await zweite(p).locator('[aria-pressed=true]').getByText('Raum', { exact:true }).waitFor();
  await p.reload(); await aktiv(p, 'Werte'); await zweite(p).locator('[aria-pressed=true]').getByText('Raum', { exact:true }).waitFor(); await p.setViewportSize({ width:1200, height:800 });
  const [a, b] = await p.locator('#buehne iframe:not([hidden])').evaluateAll(l => l.sort((a, b) => a.dataset.platz - b.dataset.platz).map(r => r.getBoundingClientRect().toJSON())); assert(b.left >= a.right - 1 && a.top === b.top && a.width > 300, 'nebeneinander');
  await p.setViewportSize({ width:390, height:800 }); await p.getByRole('button', { name:'Raum schließen' }).click(); assert(await p.locator('#karte').isVisible()); assert.equal(await p.locator('#buehne iframe:not([hidden])').count(), 1); await aktiv(p, 'Werte');
  await p.locator('#pfad button').first().click(); await heisst(p, 'Chemie'); await titel(p, 0, 'Chemie 3D'); });   // die Übersicht behält die Ansicht, die auch ohne Auswahl etwas zeigt

pruefe('Chemie: ein Molekül geht in der 3D-Ansicht der Seite Chemie auf, auch ein einzelnes Atom', async p => { await chemieStumm(p); await p.goto(EIGEN + '?app=chemie#molekuele/koffein'); await aktiv(p, 'Chemie 3D'); await sicht(p).frameLocator('iframe').getByText('#s=molekuele/koffein').waitFor();
  await p.locator('#suche').fill('wasser'); await p.locator('#treffer button').first().click(); await heisst(p, 'Wasser'); await sicht(p).frameLocator('iframe').getByText('#s=molekuele/wasser').waitFor();
  await p.goto(EIGEN + '?app=chemie#molekuele/wasser.0'); await heisst(p, 'Sauerstoffatom'); await sicht(p).frameLocator('iframe').getByText('#s=molekuele/wasser.0').waitFor(); });

// ---------- Apps verbinden ----------
const APPS = /\/(humanmed\/|chronoglobe\/\?lang=de|learning-app\/de\.html)$/, seiten = p => p.route(APPS, r => r.fulfill({ contentType:'text/html', body:SEITE.replace('skeletal-system/hydroxyapatite', r.request().url().includes('humanmed') ? 'skeletal-system/hydroxyapatite' : 'weltgeschichte-1347-1789/armada') }));
const innen = (p, n) => p.frameLocator(`#buehne iframe[data-platz="${n}"]:not([hidden])`).frameLocator('iframe'), titel = (p, n, t) => p.locator('.reiter').nth(n).locator('[aria-pressed=true]').getByText(t, { exact:true }).waitFor({ state:'attached' });
// Umschalter oben (am Handy). Das × steht nur am großen Bildschirm, was danach passiert, gilt aber überall.
const nur = (p, n) => p.locator('.umschalter').getByRole('button', { name:n === 'Beide' ? 'Beide zeigen' : 'Nur ' + n, exact:true }), zu = (p, n) => p.locator(`button.zu[aria-label="${n} schließen"]`).dispatchEvent('click');
pruefe('Globus und Lern-App: von der Startseite, führen sich gegenseitig, stehen fest', async p => {
  await seiten(p); await p.goto(EIGEN); await p.locator('.paar').filter({ hasText:'Geschichte lernen' }).click(); await heisst(p, 'Die Pest'); await titel(p, 0, 'ChronoGlobe'); await titel(p, 1, 'Lern-App'); assert(await frei(p));
  const g = innen(p, 0), l = innen(p, 1); await g.getByText('#pest', { exact:true }).waitFor(); await l.getByText('#id=weltgeschichte-1347-1789/pest').waitFor(); assert.equal(await p.locator('.reiter button[aria-pressed]').count(), 2);
  await g.getByText('Karte').click(); await heisst(p, 'Die Armada'); await l.getByText('#id=weltgeschichte-1347-1789/armada').waitFor(); await p.goBack(); await heisst(p, 'Die Pest'); await l.getByText('Karte').click(); await heisst(p, 'Die Armada'); await g.getByText('#armada', { exact:true }).waitFor();
  assert.deepEqual(await p.locator('#karte dl').evaluate(d => [...d.children].map(x => x.textContent)), ['Jahr', '1588', 'Ort', 'Irgendwo']);
  // Ein Thema ohne Ort: Beide bleiben, wo sie sind
  await p.locator('#pfad').getByRole('button', { name:'Seuchen' }).click(); await heisst(p, 'Seuchen'); await p.waitForTimeout(500); await titel(p, 0, 'ChronoGlobe'); await titel(p, 1, 'Lern-App'); await p.getByText(/^Zeigt „Die .*“ daraus\.$/).waitFor();
  await zu(p, 'ChronoGlobe'); await aktiv(p, 'Lern-App'); assert(await p.locator('#karte').isVisible()); await p.reload(); await aktiv(p, 'Lern-App'); await p.getByRole('button', { name:'Zweite Ansicht dazu' }).click(); await titel(p, 1, 'ChronoGlobe'); });
pruefe('Selbst verbinden: was passt, warum etwas nicht passt, öffnen', async p => {
  await seiten(p); await p.goto(EIGEN); const s = p.locator('#verbinden'), t = n => s.locator('.app').filter({ has:p.locator('b').getByText(n, { exact:true }) }); await t('HumanMed').click(); await t('Lern-App').and(p.locator('[data-lage=passt]')).waitFor(); assert.match(await t('Lern-App').getAttribute('aria-label'), /passt dazu/); await t('ChronoGlobe').click();
  await s.getByText('HumanMed und ChronoGlobe haben kein gemeinsames Thema. „Lern-App“ passt zu beiden und verbindet sie.').waitFor(); assert.equal(await t('ChronoGlobe').getAttribute('aria-pressed'), 'true'); assert.equal(await t('HumanMed').getAttribute('aria-pressed'), 'false'); await t('ChronoGlobe').click(); await t('HumanMed').click();
  await t('Lern-App').click(); await t('ChronoGlobe').click(); assert.equal(await s.locator('[aria-pressed=true]').count(), 3); await t('Lern-App').click(); assert.equal(await s.locator('[aria-pressed=true]').count(), 1); await t('Lern-App').click(); await t('ChronoGlobe').click(); assert(await frei(p));
  await s.locator('.knopf.los').click(); await p.locator('#pfad button').first().click(); await heisst(p, 'HumanMed + Lern-App + ChronoGlobe'); await titel(p, 0, 'HumanMed');
  await p.locator('#suche').fill('Pest'); await p.locator('#treffer button').first().click(); await heisst(p, 'Die Pest'); await titel(p, 0, 'ChronoGlobe'); await titel(p, 1, 'Lern-App'); await p.locator('#suche').fill('knochen'); await p.locator('#treffer button').filter({ hasText:'Oberschenkelknochen' }).click(); await heisst(p, 'Oberschenkelknochen'); await titel(p, 0, 'HumanMed');
  // Genau die Apps eines fertigen Paars öffnen dieses, eine allein geht auch
  await p.goto(EIGEN + '?apps=lernen,globus'); await heisst(p, 'Die Pest'); await p.goto(EIGEN + '?apps=globus'); await heisst(p, 'ChronoGlobe'); await aktiv(p, 'ChronoGlobe'); assert.equal(await zweite(p).isVisible(), false); await p.goto(EIGEN + '?apps=nix'); await p.locator('.paar').first().waitFor(); });
pruefe('Eine App allein: Thema wählen, eigene Inhalte', async p => {
  await seiten(p); await p.goto(EIGEN); const s = p.locator('#verbinden'), t = n => s.locator('.app').filter({ has:p.locator('b').getByText(n, { exact:true }) }); await t('Lern-App').click(); await s.getByText('Nur Lern-App öffnen mit:').waitFor(); assert(await frei(p));
  assert.deepEqual(await s.locator('.womit .knopf').allTextContents(), ['Körper', 'Geschichte', 'Chemie', 'Eigene Inhalte']); assert.match(await s.getByText('Eigene Inhalte').getAttribute('href'), /learning-app\/de\.html#own$/); assert(!await s.locator('.knopf.haupt').last().isVisible());
  await t('HumanMed').click(); await s.getByText('Lern-App + HumanMed öffnen').waitFor(); assert.deepEqual(await s.locator('.womit').locator('.knopf').allTextContents(), ['Eigene Inhalte'], 'zu zweit steht das Thema fest, Eigenes auf Wunsch'); await t('HumanMed').click(); await s.getByRole('button', { name:'Geschichte', exact:true }).click();
  await aktiv(p, 'Lern-App'); assert.equal(await zweite(p).isVisible(), false); await sicht(p).frameLocator('iframe').getByText('#id=weltgeschichte-1900-1991/mondlandung').waitFor(); await heisst(p, 'Mondlandung'); await p.locator('#pfad button').first().click(); await heisst(p, 'Lern-App: Geschichte');
  assert.equal(await p.locator('#karte').isVisible(), false, 'eine App allein bekommt am Handy den ganzen Platz'); await p.getByRole('button', { name:'Karte wieder zeigen' }).click();
  await p.locator('#karte').getByRole('button', { name:'20. Jahrhundert', exact:true }).waitFor(); assert.equal(await p.locator('#karte').getByRole('button', { name:'Skelett' }).count(), 0, 'keine Körper-Texte'); });
pruefe('Eine App mit eigenem Programm öffnet allein ohne Themenwahl', async p => {
  await seiten(p); await p.route(/\/fernseher\//, r => r.fulfill({ contentType:'text/html', body:'<b>Programm</b>' }));
  await p.goto(EIGEN); const s = p.locator('#verbinden'); await kachel(p, s, 'Fernseher').click(); assert.equal(await s.locator('.womit').isVisible(), false);
  await s.getByRole('button', { name:'Nur Fernseher öffnen' }).click(); await heisst(p, 'Fernseher'); await sicht(p).frameLocator('iframe').getByText('Programm').waitFor(); assert.equal(await zweite(p).isVisible(), false); });
pruefe('Radio: folgt den Ereignissen, Drehen führt die andere App', async p => {
  await seiten(p); const geladen = []; await p.route(/\/radiotimemachine\//, r => { geladen.push(r.request().url()); return r.fulfill({ contentType:'text/html', body:`<b></b><button onclick="dreh('1930')">1930</button><button onclick="dreh('1925')">1925</button><button onclick="dreh('mond')">mond</button><button onclick="dreh('1961')">1961</button><script>
    const b = document.querySelector('b'), sag = (method, params) => parent.postMessage({ jsonrpc:'2.0', method, params }, '*'), dreh = w => { history.replaceState(null, '', '#' + w); sag('gewaehlt', { wert:w }); }; (onhashchange = () => b.textContent += location.hash)(); sag('bereit');</script>` }); });
  await p.goto(EIGEN); await p.locator('.paar').filter({ hasText:'Geschichte hören' }).click(); await heisst(p, 'Mondlandung'); await titel(p, 0, 'Radio'); await titel(p, 1, 'ChronoGlobe'); const r = innen(p, 0), g = innen(p, 1), b = r.locator('b'); await b.getByText('#mond', { exact:true }).waitFor(); await g.getByText('#mondlandung', { exact:true }).waitFor();
  await r.getByText('1930').click(); await heisst(p, 'Salzmarsch'); await g.getByText('#salzmarsch', { exact:true }).waitFor(); await r.getByText('1925').click(); await p.waitForTimeout(700); await heisst(p, 'Salzmarsch'); assert.equal(await b.textContent(), '#mond', 'Radio springt nicht');
  await r.getByText('mond', { exact:true }).last().click(); await heisst(p, 'Mondlandung'); await p.goBack(); await heisst(p, 'Salzmarsch'); await b.getByText('#mond#1930', { exact:true }).waitFor(); assert.equal(geladen.length, 1);
  await p.goto(EIGEN + '?apps=radio'); await heisst(p, 'Radio'); await sicht(p).frameLocator('iframe').getByText('#1969').waitFor(); await sicht(p).frameLocator('iframe').getByText('1930').click(); await heisst(p, 'Salzmarsch');
  await sicht(p).frameLocator('iframe').getByText('1961').click(); await heisst(p, 'Gagarin');   // Ereignis mit eigenem Anlass, gefunden über sein Jahr
  await p.waitForTimeout(1500); assert.ok(!(await sicht(p).frameLocator('iframe').locator('b').textContent()).includes('#gagarin'), 'das Radio bleibt auf dem gedrehten Jahr'); });
pruefe('Verdeckte Ansicht: Ihr Reiter glüht, wenn sie zum Angetippten etwas hat', async p => {
  await seiten(p); await p.route(/\/radiotimemachine\//, r => r.fulfill({ contentType:'text/html', body:'<b></b>' }));
  await p.goto(EIGEN + '?app=radioglobus'); await heisst(p, 'Mondlandung'); await titel(p, 1, 'ChronoGlobe');
  const reiter = nur(p, 'Radio'), hat = () => reiter.getAttribute('data-hat');
  assert.equal(await hat(), null, 'beide zu sehen: kein Hinweis'); await nur(p, 'ChronoGlobe').click(); assert.equal(await hat(), null, 'schon gesehen');
  await p.evaluate(() => location.hash = '#weltgeschichte-1900-1991/salzmarsch'); await heisst(p, 'Salzmarsch'); await p.locator('.umschalter button[data-hat]').filter({ hasText:'Radio' }).waitFor();
  await reiter.click(); assert.equal(await hat(), null, 'angesehen: Hinweis weg'); });
const kachel = (p, l, n) => l.locator('.app').filter({ has:p.locator('b').getByText(n, { exact:true }) }), lagen = l => l.locator('.app').evaluateAll(a => a.map(e => e.dataset.lage).join(' '));
const steht = p => p.evaluate(() => ({ reiter:[...new Set([...document.querySelectorAll('.reiter:not([hidden]) button[aria-pressed]')].map(b => b.textContent))].sort().join(), rahmen:[...new Set([...document.querySelectorAll('#buehne iframe')].map(f => f.title))].sort().join(), da:document.querySelectorAll('#buehne iframe:not([hidden])').length }));
pruefe('Meine Bausteine: sehen, was passt; zu ist gilt; Werkstatt darunter', async p => {
  await seiten(p); await p.goto(EIGEN + '?app=radioglobus'); await titel(p, 1, 'ChronoGlobe'); let l = await lager(p); assert.equal(await l.locator('.platte').count(), 0); assert.equal(await lagen(l), 'fremd passt an an passt fremd fremd'); assert(await frei(p));
  // Radio raus: sofort weg, die andere App läuft weiter, bei derselben Sache
  await p.evaluate(() => { document.querySelector('#buehne iframe[data-platz="1"]').gleich = 1; }); await kachel(p, l, 'Radio').click(); assert.equal(await lagen(l), 'fremd passt an passt passt fremd fremd'); await taste(l, 'Schließen').click();
  await p.locator('.reiter').getByRole('button', { name:'Radio', exact:true }).waitFor({ state:'detached', timeout:500 }); await titel(p, 0, 'ChronoGlobe'); assert.equal(await p.locator('#buehne iframe').count(), 1); assert.equal(await p.evaluate(() => document.querySelector('#buehne iframe').gleich), 1); await heisst(p, 'Mondlandung');
  // Neu laden und die fertige App bleiben, was sie sind
  await p.reload(); await titel(p, 0, 'ChronoGlobe'); assert.equal((await steht(p)).reiter, 'ChronoGlobe'); await p.goto(EIGEN + '?app=radioglobus'); await titel(p, 0, 'Radio'); await titel(p, 1, 'ChronoGlobe');
  // Nichts geändert: nichts passiert. Werkstatt und zurück.
  l = await lager(p); await taste(l, 'Fertig').click(); await titel(p, 1, 'ChronoGlobe'); l = await lager(p); await l.locator('#werk').click(); await platte(l, 'Geschichte').getByText('Weltgeschichte', { exact:true }).waitFor(); await l.locator('#zurAuswahl').click(); assert.equal(await lagen(l), 'fremd passt an an passt fremd fremd');
  // Alles abgewählt führt zur Startseite
  await kachel(p, l, 'Radio').click(); await kachel(p, l, 'ChronoGlobe').click(); assert.equal(await lagen(l), 'frei frei frei frei frei frei frei'); await taste(l, 'Schließen').click(); await p.locator('#verbinden').waitFor();
  // Eine kaputte alte Auswahl heilt sich
  await p.evaluate(() => { localStorage['baukasten:app:radioglobus'] = '["globus","geschichte"]'; }); await p.goto(EIGEN + '?app=radioglobus'); await titel(p, 0, 'Radio'); await titel(p, 1, 'ChronoGlobe');
});
for (const [teil, namen] of [['mit HumanMed', ['HumanMed', 'Lern-App', 'ChronoGlobe', 'Radio']], ['mit Radio', ['Radio', 'ChronoGlobe', 'Lern-App', 'HumanMed']]]) pruefe(`Meine Bausteine: jede Auswahl nacheinander, immer steht genau das da (${teil})`, async p => {
  await seiten(p); await p.goto(EIGEN + '?app=' + (teil === 'mit Radio' ? 'radioglobus' : 'medizin#skeletal-system/femur')); await titel(p, 1, teil === 'mit Radio' ? 'ChronoGlobe' : 'Lern-App'); let zahl = 0;
  // Ein Tipp nach dem anderen, jedes Mal schließen und nachsehen
  for (const n of [0, 1, 2, 1, 3, 0, 2, 1, 3, 2, 0, 1, 2, 3].map(i => namen[i])) {
    const l = await lager(p); await kachel(p, l, n).click(); const soll = await l.locator('.app[data-lage=an] b').allTextContents(); if (!soll.length) { await kachel(p, l, n).click(); await taste(l, 'Schließen').click(); continue; }
    await taste(l, 'Schließen').click(); zahl++; const ist = async () => { const s = await steht(p); return s.rahmen === [...soll].sort().join() && s.reiter.split(',').every(r => !r || soll.includes(r)) && s.da === Math.min(2, soll.length); };
    for (let i = 0; i < 40 && !await ist(); i++) await p.waitForTimeout(100); assert(await ist(), `${n} getippt, soll ${soll}: ${JSON.stringify(await steht(p))}`); }
  assert(zahl > 8); assert.equal(await p.locator('.meldung:not([hidden])').count(), 0); });
pruefe('Link aus einer App: von und wert finden das Ding', async p => {
  await seiten(p); for (const [w, n] of [['wert=mond&wert=1969', 'Mondlandung'], ['wert=gibtsnicht&wert=1931', 'Salzmarsch']]) { await p.goto(EIGEN + '?app=radioglobus&von=radio&' + w); await heisst(p, n); await titel(p, 0, 'Radio'); await titel(p, 1, 'ChronoGlobe'); assert.equal(new URL(p.url()).search, '?app=radioglobus'); } });
pruefe('Werkstatt: eine Ansicht mit zwei Themen behält das andere', async p => {
  // Eine Ansicht mit zwei Themen behält das andere, wenn eine Platte geht
  await p.goto(EIGEN); await p.evaluate(() => { localStorage['baukasten:app:eigen'] = '["lernen","globus","humanmed"]'; }); await p.goto(EIGEN + '?app=eigen#alles'); const l = await lager(p); await taste(l, 'Mehr zu Körper').click(); await taste(l, 'Platte Körper entfernen').click(); await platte(l, 'Körper').waitFor({ state:'detached' }); await platte(l, 'Geschichte').locator('.klotz').filter({ hasText:'Lern-App' }).waitFor(); });

// ---------- Oberfläche ----------
pruefe('Suche über alle Quellen, Eingabetaste nimmt den ersten Treffer', async p => { await p.goto(EIGEN + '?app=alles#alles'); await p.locator('#suche').fill('eisen'); await p.locator('#treffer button').first().waitFor(); await p.waitForTimeout(400); await p.locator('#suche').press('Enter'); await heisst(p, 'Eisen'); await p.locator('#suche').fill('sauerstoffatom'); await p.locator('#treffer').getByText('Sauerstoffatom (Wasser)').waitFor();
  await p.locator('#suche').fill('gibtesnichtxyz'); await p.getByText('Nichts gefunden.').waitFor(); });
pruefe('Ansicht groß und wieder klein', async p => { await p.goto(EIGEN + '?app=chemie'); await aktiv(p, 'Übersicht'); await p.getByRole('button', { name:'Ansicht groß' }).click(); assert(!await p.locator('#karte').isVisible()); await p.getByRole('button', { name:'Karte wieder zeigen' }).click(); assert(await p.locator('#karte').isVisible()); });
pruefe('Selbst gewählte Ansicht bleibt', async p => { await chemieStumm(p); await p.goto(EIGEN + '?app=chemie#molekuele/wasser'); await aktiv(p, 'Chemie 3D'); await reiter(p, 'Raum').click(); await aktiv(p, 'Raum'); await reiter(p, 'Werte').click(); await p.locator('#suche').fill('methan'); await p.locator('#treffer button').first().click(); await heisst(p, 'Methan'); await aktiv(p, 'Werte'); });
pruefe('Unbekannte Adresse wird freundlich beantwortet', async p => { await p.goto(EIGEN + '?app=ablauf#bestellung/nix'); await p.locator('#toast').getByText('Das gibt es hier nicht').waitFor({ timeout:20000 }); await heisst(p, 'Ablauf'); });

pruefe('Dunkel wie alle Apps, auch auf einem hellen Gerät', async p => { await p.emulateMedia({ colorScheme:'light' }); await p.goto(EIGEN + '?app=ablauf'); await aktiv(p, 'Zusammenhänge'); assert.equal(await p.locator('html').getAttribute('data-theme'), 'dark'); assert.equal(await sicht(p).locator('html').getAttribute('data-theme'), 'dark');
  await p.evaluate(() => document.documentElement.dataset.theme = 'light'); await p.waitForTimeout(300); assert.equal(await sicht(p).locator('html').getAttribute('data-theme'), 'light'); });
pruefe('Weitermachen: die Startseite führt dorthin zurück, wo man war', async p => { await p.goto(EIGEN + '?app=ablauf#bestellung/ablauf'); await heisst(p, 'Ablauf einer Bestellung'); await p.goto(EIGEN); const w = p.locator('#weiter a'); await w.getByText('Ablauf einer Bestellung').waitFor().catch(() => {}); assert.equal(await p.locator('#weiter').count(), 0);
  await p.goto(EIGEN + '?app=chemielernen#molekuele/wasser'); await heisst(p, 'Wasser'); await p.goto(EIGEN); await w.click(); await heisst(p, 'Wasser'); });

pruefe('Hell oder dunkel: einmal gewählt, gilt es überall, auch in offenen Fenstern', async p => {
  await p.goto(EIGEN); await p.getByRole('button', { name:'Menü', exact:true }).click(); await p.locator('#mehr').getByRole('button', { name:'Hell', exact:true }).click(); assert.equal(await p.locator('html').getAttribute('data-theme'), 'light');
  await p.goto(EIGEN + '?app=ablauf'); await aktiv(p, 'Zusammenhänge'); assert.equal(await sicht(p).locator('html').getAttribute('data-theme'), 'light');
  const zweites = await p.context().newPage(); await zweites.goto(EIGEN); await zweites.getByRole('button', { name:'Menü', exact:true }).click(); await zweites.locator('#mehr').getByRole('button', { name:'Dunkel', exact:true }).click(); await zweites.close();
  await sicht(p).locator('html[data-theme=dark]').waitFor(); assert.equal(await p.locator('html').getAttribute('data-theme'), 'dark'); });

// ---------- Bausteine laden ----------
pruefe('Wegnehmen und Einlegen, wird gemerkt und lässt sich zurücksetzen', async p => {
  await p.goto(EIGEN + '?app=chemie'); await heisst(p, 'Periodensystem'); let l = await lager(p); await taste(l, 'Elemente').click(); await taste(l, 'Elemente entfernen').click(); await taste(l, '+ Neuer Inhalt').click(); await taste(l, 'Platte Orte nehmen').click(); await platte(l, 'Orte').getByText('Landkarte').waitFor(); await taste(l, 'Schließen').click();
  await heisst(p, 'Chemie'); await p.locator('#karte').getByRole('button', { name:'Städte' }).waitFor(); await p.goto(EIGEN + '?app=chemie#alles'); await p.reload(); await p.locator('#karte').getByRole('button', { name:'Städte' }).waitFor();
  l = await lager(p); await taste(l, 'Alles wie am Anfang').click(); await p.locator('#karte').getByRole('button', { name:'Periodensystem' }).first().waitFor(); });
pruefe('Grundplatten: HumanMed steht allein, die Lern-App bringt Texte mit und nimmt sie wieder mit', async p => {
  await p.goto(EIGEN + '?app=eigen'); const l = p.locator('#lager'), k = platte(l, 'Körper'); await l.getByText('Hier fehlt noch ein Inhalt').waitFor(); assert.equal(await l.locator('.moeglich').count(), 8); assert.equal(await l.locator('.moeglich .marke').count(), 4); assert(await frei(p));
  await taste(l, 'HumanMed dazustecken').click(); await k.getByText('Namen der Körperteile').waitFor(); await taste(k, 'Lern-App dazustecken').waitFor(); await taste(l, 'Schließen').click();
  // Ohne Auswahl der ganze Körper, Antippen darin zeigt den Namen
  await aktiv(p, 'HumanMed'); const innen = () => p.frames().find(f => f.url().includes('/humanmed/')); await p.waitForFunction(() => document.querySelector('#buehne iframe[data-platz="0"]:not([hidden])')); await sicht(p).locator('iframe').waitFor(); assert(innen().url().endsWith('/humanmed/#'));
  await innen().evaluate(() => { parent.postMessage({ jsonrpc:'2.0', method:'bereit' }, '*'); parent.postMessage({ jsonrpc:'2.0', method:'gewaehlt', params:{ id:'skeletal-system/femur' } }, '*'); }); await heisst(p, 'Oberschenkelknochen'); assert.equal(await p.getByText('Trägt.').count(), 0); await aktiv(p, 'HumanMed');
  // Texte dazu, ohne dass die Stelle verloren geht, und wieder weg
  await lager(p); await taste(k, 'Lern-App dazustecken').click(); await k.getByText('Körper-Texte der Lern-App').waitFor(); await taste(l, 'Schließen').click(); await p.locator('#karte').getByText('Trägt.').waitFor(); await heisst(p, 'Oberschenkelknochen'); assert(await p.locator('#bausteine i').isHidden());
  await lager(p); await k.locator('.klotz').filter({ hasText:'Lern-App' }).click(); await taste(k, 'Lern-App entfernen').click(); await k.getByText('Namen der Körperteile').waitFor(); await taste(l, 'Schließen').click(); await p.getByText('Trägt.').waitFor({ state:'detached' }); await heisst(p, 'Oberschenkelknochen');
  await p.reload(); await heisst(p, 'Oberschenkelknochen'); assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage['baukasten:app:eigen'])), ['raum', 'raster', 'fluss', 'werte', 'humanmed']); });
pruefe('Grundplatten: loser Stein sagt, was fehlt; Nachfrage, wenn ein Stein den Inhalt braucht; Platte einklappen und entfernen', async p => {
  await p.goto(EIGEN + '?app=eigen'); await p.evaluate(() => { localStorage['baukasten:app:eigen'] = '["raster","karte"]'; }); await p.reload(); const l = p.locator('#lager'), o = platte(l, 'Orte');
  await l.getByText('Hier fehlt ein Inhalt mit Orten').waitFor(); await taste(l, 'Städte einlegen').click(); await o.getByText('Landkarte', { exact:true }).waitFor(); assert.equal(await l.locator('.lose').count(), 0);
  await taste(l, '+ Neuer Inhalt').click(); await taste(l, 'Platte Chemie nehmen').click(); const c = platte(l, 'Chemie'); await taste(c, 'Moleküle').click(); await c.getByText('Chemie 3D braucht das').waitFor(); await taste(c, 'Zusammen entfernen').click(); await taste(c, 'Moleküle dazulegen').waitFor(); await taste(c, 'Raum dazustecken').waitFor({ state:'detached' });
  await o.locator('.titel').click(); await o.getByText(/^\d Steine · Städte$/).waitFor(); assert.equal(await o.locator('.klotz').count(), 0);
  await taste(l, 'Mehr zu Orte').click(); await o.getByText('Beim Entfernen gehen mit: Landkarte und Städte.').or(o.getByText('Beim Entfernen gehen mit: Städte und Landkarte.')).waitFor(); await taste(l, 'Platte Orte entfernen').click(); await o.waitFor({ state:'detached' }); assert.equal(await l.locator('.lose').getByText('Landkarte').count(), 0); await c.waitFor(); });
pruefe('Grundplatten: viele Platten sind eingeklappt, alte Auswahl gilt weiter', async p => {
  await p.goto(EIGEN + '?app=alles#alles'); await p.locator('#karte h1').waitFor(); let l = await lager(p); await platte(l, 'Zahlen').waitFor(); assert.equal(await l.locator('.klotz').count(), 0); assert.equal(await l.locator('.platte').count(), 7);
  await p.evaluate(() => { localStorage['baukasten:app:eigen'] = '["humanmed","fluss","raster","lernapp","bruecken"]'; }); await p.goto(EIGEN + '?app=eigen#skeletal-system/femur'); await heisst(p, 'Oberschenkelknochen'); await p.getByText('Trägt.').waitFor({ state:'attached' }); l = await lager(p); await taste(l, 'Körper-Texte der Lern-App').click(); await taste(l, 'Körper-Texte der Lern-App entfernen').click(); await platte(l, 'Körper').getByText('Namen der Körperteile').waitFor(); });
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
  assert.deepEqual(r.filter(x => !/^(lernapp|biochemie) × (fluss|cubeswap)/.test(x)), []); });      // die Probe-Lern-App der Tests hat weder Abläufe noch Puzzlebilder
pruefe('Chemie lernen: Molekül in 3D und dasselbe im Chemie-Buch', async p => { await seiten(p); await chemieStumm(p); await p.goto(EIGEN); await p.locator('.paar').filter({ hasText:'Chemie lernen' }).click(); await heisst(p, 'Traubenzucker');
  await innen(p, 0).getByText('#s=molekuele/glucose').waitFor(); await innen(p, 1).getByText('#id=biochemistry/glucose').waitFor(); assert(await frei(p));
  // Jedes Fenster sagt, was darin steht, Dasselbe wird nicht noch einmal angeboten, und kein Fenster verschwindet beim Blättern
  for (const [i, n] of ['Traubenzucker', 'Glukose'].entries()) await p.locator('.reiter').nth(i).locator('.was').getByText(n, { exact:true }).waitFor({ state:'attached' });
  assert.equal(await p.locator('#leiste').getByRole('button', { name:'Glukose' }).count(), 0);
  await p.evaluate(() => location.hash = '#biochemistry/water'); await heisst(p, 'Wasser'); await p.evaluate(() => location.hash = '#alles'); await heisst(p, 'Chemie lernen'); for (const i of [0, 1]) await p.locator('#buehne iframe[data-platz="' + i + '"]:not([hidden])').waitFor(); });
// ---------- Eigenes abgleichen ----------
pruefe('Eigenes aus der Lern-App: Baukasten findet Gleiches über lateinische Namen, fragt und merkt es sich', async p => {
  await p.goto(EIGEN); await legeAn(p); await p.goto(EIGEN + '?apps=humanmed,lernen&mit=eigenes'); const karte = p.locator('#karte'), d = p.locator('#abgleich');
  // zwei Ansichten am Handy: Die Karte ist zu, der Hinweis steht in der Leiste, und das Eigene ist gleich offen
  await heisst(p, 'Mein Bein'); await p.locator('#leiste').getByText('2 deiner Einträge gibt es anscheinend schon.').waitFor(); await p.locator('#leiste').getByRole('button', { name:'Vergleichen' }).click();
  await d.getByText('ist dasselbe wie „Oberschenkelknochen“').waitFor(); await d.getByText('zu sehen in HumanMed').first().waitFor(); assert.equal(await d.locator('input:checked').count(), 2); assert(await frei(p));
  await d.getByLabel(/^Zelle/).uncheck(); await d.getByRole('button', { name:'1 verbinden' }).click(); await d.waitFor({ state:'hidden' }); await p.locator('#leiste').waitFor({ state:'hidden' });
  await p.evaluate(() => location.hash = location.hash.replace(/[^/]+$/, 'k1')); await heisst(p, 'Femur (Knochen)');
  const adressen = () => p.frames().map(f => f.url()); for (let i = 0; i < 40 && !(adressen().some(u => u.endsWith('#s=skeletal-system/femur')) && adressen().some(u => /de\.html#id=eigen-mein-bein-\w+\/k1$/.test(u))); i++) await p.waitForTimeout(200);
  assert(adressen().some(u => u.endsWith('#s=skeletal-system/femur')) && adressen().some(u => /de\.html#id=eigen-mein-bein-\w+\/k1$/.test(u)), adressen().join(' '));
  await p.reload(); await zu(p, 'Lern-App'); await karte.getByText('Dasselbe woanders').waitFor(); await p.waitForTimeout(1500); assert.equal(await karte.getByRole('button', { name:'Vergleichen' }).count(), 0);
  await p.locator('#pfad button').first().click(); await karte.getByRole('heading', { name:'Von dir', exact:true }).waitFor(); assert.equal(await karte.getByRole('button', { name:'Mitgeliefert' }).count() + await karte.getByRole('button', { name:/backup/ }).count(), 0);
  await karte.getByRole('button', { name:'Mein Bein' }).click(); await heisst(p, 'Mein Bein'); await karte.getByRole('button', { name:'↔ Femur (Knochen)' }).click(); await heisst(p, 'Femur (Knochen)');
  // die andere Seite weiß es auch, und auf der Platte lässt es sich ändern
  await karte.getByRole('button', { name:/^Oberschenkelknochen/ }).click(); await heisst(p, 'Oberschenkelknochen'); await karte.getByRole('button', { name:/Femur \(Knochen\)/ }).waitFor();
  const l = await lager(p); await l.getByRole('button', { name:/^Werkstatt/ }).click(); await l.getByRole('button', { name:'Mehr zu Von dir' }).click(); await l.getByRole('button', { name:'Mit anderen Inhalten vergleichen' }).click(); assert.equal(await d.getByLabel(/^Femur/).isChecked(), true); assert.equal(await d.getByLabel(/^Zelle/).isChecked(), false);
  await d.getByLabel(/^Femur/).uncheck(); await d.getByRole('button', { name:'Nichts verbinden' }).click(); await karte.getByText('Dasselbe woanders').waitFor({ state:'detached' }); });
pruefe('Platz am Handy: eine Ansicht groß, Fenster offen, Tastatur offen, wieder teilen', async p => {
  const seite = SEITE.replace('<i>', `<button onclick="sag2(true)">Auf</button><button onclick="sag2(false)">Zu</button><input><i>`).replace('sag(\'bereit\')', "var sag2 = ganz => parent.postMessage({ jsonrpc:'2.0', method:'platz', params:{ ganz } }, '*'); sag('bereit')");
  await p.route(/\/(humanmed\/|learning-app\/de\.html)$/, r => r.fulfill({ contentType:'text/html', body:seite })); await p.goto(EIGEN + '?app=medizin#skeletal-system/femur');
  const f = n => p.locator(`#buehne iframe[data-platz="${n}"]:not([hidden])`), hoch = async n => (await f(n).boundingBox()).height, unten = p.frameLocator('#buehne iframe[data-platz="1"]:not([hidden])').frameLocator('iframe'); await unten.getByText('#id=skeletal-system/femur').waitFor();
  const halb = await hoch(1); await nur(p, 'Lern-App').click(); assert(await hoch(1) > 580); assert.equal(await f(0).isVisible(), false); assert(await hoch(0) > 300, 'die andere behält eine Größe'); assert(await frei(p));
  await nur(p, 'HumanMed').click(); assert(await f(0).isVisible() && !await f(1).isVisible(), 'der Umschalter holt die andere nach vorn');
  await nur(p, 'Beide').click(); assert.equal(await hoch(1), halb); await unten.getByText('Auf').click(); await p.waitForFunction(() => document.querySelector('#app.eng')); assert(await hoch(1) > 650); assert(!await p.locator('#pfad').isVisible());
  await unten.getByText('Zu').click(); await p.waitForFunction(() => !document.querySelector('#app.eng')); assert.equal(await hoch(1), halb);
  await unten.locator('input').click(); await p.setViewportSize({ width:390, height:470 }); await p.waitForFunction(() => document.querySelector('#app.tippt')); assert(await hoch(1) > 440); await p.setViewportSize({ width:390, height:800 }); await p.waitForFunction(() => !document.querySelector('#app.eng')); assert.equal(await hoch(1), halb);
  await p.setViewportSize({ width:800, height:360 }); await nur(p, 'HumanMed').click(); assert(await hoch(0) > 180); assert((await f(0).boundingBox()).width > 790); await p.setViewportSize({ width:1200, height:800 }); assert(await f(0).isVisible() && await f(1).isVisible(), 'am großen Bildschirm immer beide'); });
pruefe('Balken zwischen zwei Ansichten: ziehen, bis zum Rand heißt eine allein, wird gemerkt', async p => {
  await seiten(p); await p.goto(EIGEN + '?app=medizin#skeletal-system/femur'); const t = p.locator('.teiler'), f = n => p.locator(`#buehne iframe[data-platz="${n}"]`), hoch = async n => (await f(n).boundingBox()).height; await titel(p, 1, 'Lern-App');
  const ziehe = async y => { const b = await t.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2, y, { steps:8 }); await p.mouse.up(); };
  const vorher = await hoch(0); await ziehe((await t.boundingBox()).y + 120); const gross = await hoch(0); assert(gross > vorher + 90 && await hoch(1) > 80, `${vorher} → ${gross}`);
  await p.reload(); await titel(p, 1, 'Lern-App'); await t.waitFor(); assert(Math.abs(await hoch(0) - gross) < 4, 'die Größe bleibt');
  await ziehe(795); assert(!await t.isVisible() && !await f(1).isVisible()); assert.equal(await nur(p, 'HumanMed').getAttribute('aria-pressed'), 'true');
  await p.reload(); await titel(p, 1, 'Lern-App'); assert(!await f(1).isVisible(), 'eine allein bleibt'); await nur(p, 'Beide').click(); assert(Math.abs(await hoch(0) - gross) < 4); });
pruefe('Mehr als zwei Apps: jede steht oben und ist erreichbar, „Zwei“ zeigt die zuletzt angesehenen', async p => {
  await seiten(p); await chemieStumm(p); await p.route(/\/radiotimemachine\//, r => r.fulfill({ contentType:'text/html', body:'<b></b>' }));
  await p.goto(EIGEN + '?apps=globus,lernen,radio,humanmed,chemie#molekuele/wasser'); const oben = p.locator('.umschalter button'), sichtbar = () => p.locator('#buehne iframe[data-platz]:not([hidden])').evaluateAll(l => l.filter(f => getComputedStyle(f).visibility === 'visible').map(f => f.title).sort().join());
  await p.locator('.umschalter button').nth(5).waitFor(); assert.equal(await oben.count(), 6); assert.equal(await p.locator('.reiter:visible').count(), 0, 'keine zweite Namensreihe');
  for (const n of ['HumanMed', 'Lern-App', 'ChronoGlobe', 'Radio', 'Chemie 3D']) { await nur(p, n).click(); assert.equal(await nur(p, n).getAttribute('aria-pressed'), 'true'); assert.equal(await p.locator('#buehne iframe[data-platz]:not([hidden])').evaluateAll(l => l.filter(f => getComputedStyle(f).visibility === 'visible').length), 1, n); }
  await nur(p, 'ChronoGlobe').click(); await nur(p, 'Radio').click(); await p.getByRole('button', { name:'Zwei zeigen' }).click(); const zwei = await sichtbar(); assert.equal(zwei.split(',').length, 2); assert.equal(await p.locator('.umschalter button[data-da]').count(), 2);
  assert.deepEqual(await p.locator('.umschalter button[data-da] span').allTextContents(), ['ChronoGlobe', 'Radio']);
  await p.reload(); await p.locator('.umschalter button[data-da]').nth(1).waitFor(); await p.waitForTimeout(1500); assert.equal(await sichtbar(), zwei, 'bleibt nach dem Neuladen'); });
pruefe('Übersicht antippen, bevor alles geladen ist: Sie bleibt und füllt sich', async p => {
  await p.route(/quellen\/lernapp\.html/, async r => { await new Promise(ja => setTimeout(ja, 1200)); return r.continue(); }); await p.goto(EIGEN + '?app=medizin'); await p.locator('#pfad button').first().click(); await heisst(p, 'Körper lernen');
  await p.locator('#karte button').getByText('Skelett', { exact:true }).waitFor({ state:'attached' }); await p.waitForTimeout(1200); await heisst(p, 'Körper lernen'); assert(p.url().endsWith('#alles')); });
pruefe('Von Hand verbinden: antippen oder suchen, bestätigen, wieder lösen', async p => {
  await p.goto(EIGEN); await legeAn(p); await p.goto(EIGEN + '?apps=humanmed,lernen&mit=eigenes'); const karte = p.locator('#karte'), leiste = p.locator('#leiste'), geh = k => p.evaluate(k => location.hash = location.hash.replace(/[^/]+$/, k), k); await heisst(p, 'Mein Bein');
  await leiste.getByRole('button', { name:'Vergleichen' }).click(); for (const n of [/^Femur/, /^Zelle/]) await p.locator('#abgleich').getByLabel(n).uncheck(); await p.locator('#abgleich').getByRole('button', { name:'Nichts verbinden' }).click(); await leiste.waitFor({ state:'hidden' });
  await geh('k4'); await heisst(p, 'Gipsverband'); await leiste.getByText('„Gipsverband“ ist noch mit nichts verbunden.').waitFor(); await leiste.getByRole('button', { name:'Verbinden' }).click(); await leiste.getByText('Tippe an oder suche, was „Gipsverband“ ist.').waitFor(); assert(await frei(p));
  await p.locator('#suche').fill('oberschenkel'); await p.locator('#treffer button').first().click(); await leiste.getByText('Ist „Gipsverband“ dasselbe wie „Oberschenkelknochen“?').waitFor(); assert(await frei(p)); await leiste.getByRole('button', { name:'Verbinden' }).click(); await heisst(p, 'Gipsverband'); await leiste.waitFor({ state:'hidden' });
  for (let i = 0; i < 40 && !p.frames().some(f => f.url().endsWith('#s=skeletal-system/femur')); i++) await p.waitForTimeout(200); assert(p.frames().some(f => f.url().endsWith('#s=skeletal-system/femur')), 'die andere Ansicht zeigt das Gleiche');
  // steht auch in der Vergleichsliste, obwohl die Namen nicht passen, und lässt sich auf der Karte lösen
  const l = await lager(p); await l.getByRole('button', { name:/^Werkstatt/ }).click(); await l.getByRole('button', { name:'Mehr zu Von dir' }).click(); await l.getByRole('button', { name:'Mit anderen Inhalten vergleichen' }).click(); assert.equal(await p.locator('#abgleich').getByLabel(/^Gipsverband/).isChecked(), true); await p.locator('#abgleich').getByRole('button', { name:'Schließen' }).click();
  await zu(p, 'Lern-App'); await karte.getByRole('button', { name:'Verbindung lösen' }).click(); await karte.getByText('Dasselbe woanders').waitFor({ state:'detached' }); await karte.getByRole('button', { name:'Selbst verbinden' }).click(); await leiste.getByRole('button', { name:'Abbrechen' }).click(); await leiste.waitFor({ state:'hidden' });
  await p.getByRole('button', { name:'Zweite Ansicht dazu' }).click(); await leiste.getByRole('button', { name:'Für dieses Thema nicht mehr fragen' }).click(); await geh('k3'); await heisst(p, 'Salbe'); await p.waitForTimeout(300); assert.equal(await leiste.isVisible(), false); });
pruefe('Eigene Inhalte, noch keine da: sagt es, führt zum Anlegen und zeigt sie dann von selbst', async p => {
  await p.goto(EIGEN); for (const n of [/HumanMed/, /^Lern-App/]) await p.locator('.app').filter({ hasText:n }).first().click(); await p.getByRole('button', { name:'Eigene Inhalte' }).click(); await p.locator('#leiste').getByText('Du hast noch keine eigenen Inhalte').waitFor();
  assert.match(await p.locator('#leiste').getByRole('link', { name:'Anlegen' }).getAttribute('href'), /de\.html#own$/); await legeAn(p); await heisst(p, 'Mein Bein');
  // Ansehen und schließen ändert nichts, noch einmal tippen nimmt es wieder heraus
  const l = await lager(p), eigene = l.getByRole('button', { name:'Eigene Inhalte', exact:true }); assert.equal(await eigene.getAttribute('aria-pressed'), 'true'); await taste(l, 'Fertig').click(); await p.waitForTimeout(600); assert.match(p.url(), /mit=eigenes#eigen-/); await heisst(p, 'Mein Bein');
  await lager(p); await eigene.click(); await p.waitForFunction(() => !location.href.includes('eigen')); await p.locator('#leiste').waitFor({ state:'hidden' }); });
pruefe('Eigene Datei: gleichlautende Namen stehen zur Wahl, Kürzel sind nur ein Vorschlag, Neues in der Lern-App kommt von selbst dazu', async p => {
  await p.goto(EIGEN); await p.evaluate(() => localStorage.setItem('baukasten:app:eigen', JSON.stringify(['lernapp', 'eigenes', { name:'Liste', daten:{ pakete:[{ id:'liste', name:'Liste' }], dinge:[{ id:'liste/a', name:'Skelett', auch:['Zelle'] }, { id:'liste/b', name:'HYD' , auch:['Hydroxylapatit'] }, { id:'liste/c', name:'Hydroxyl-Apatit', eigenschaften:{} }] } }])));
  await p.goto(EIGEN + '?app=eigen'); const karte = p.locator('#karte'), d = p.locator('#abgleich'); await karte.getByText('Du hast noch keine eigenen Inhalte').waitFor(); assert.deepEqual(await p.evaluate(async () => (await indexedDB.databases()).map(d => d.name)), []);
  await karte.getByRole('button', { name:'Vergleichen' }).click(); assert.equal(await d.locator('fieldset').count(), 1); assert.deepEqual(await d.locator('fieldset label').evaluateAll(l => l.map(x => x.querySelector('span').firstChild.textContent)), ['„Skelett“', '„Zelle“', 'nichts davon']);
  await d.getByLabel('nichts davon').check(); await d.getByRole('button', { name:'1 verbinden' }).click(); await legeAn(p); await karte.getByRole('button', { name:'Mein Bein' }).waitFor(); await karte.getByRole('button', { name:'Vergleichen' }).waitFor(); });
pruefe('Namen vergleichen: Klammern, Umlaute, Bindestriche und Kürzel', async p => {
  await p.goto(EIGEN); assert.deepEqual(await p.evaluate(async () => { const { formen, istKuerzel } = await import('/namen.js'); return [formen('Hörschnecke (Cochlea)'), formen('Os-Femoris'), formen('Fuß'), formen('S1'), istKuerzel('SMA'), istKuerzel('Ohr'), formen(null)]; }),
    [['horschnecke cochlea', 'horschnecke', 'cochlea'], ['os femoris'], ['fuss'], [], true, false, []]); });
pruefe('Fremde Adresse nur nach Rückfrage, dann abgeschottet', async p => {
  await p.goto(EIGEN + '?app=eigen'); const u = FREMD + 'tests/module/probe.html'; await p.locator('#lager input[type=url]').fill(u); await p.locator('#lager').getByRole('button', { name:'Prüfen' }).click(); await p.getByText('Baustein von localhost:8812 laden?').waitFor(); assert(!p.frames().some(f => f.url().startsWith(FREMD)));
  await p.getByRole('button', { name:'Nicht laden' }).click(); assert(!p.frames().some(f => f.url().startsWith(FREMD)));
  await p.locator('#lager input[type=url]').fill(u); await p.locator('#lager').getByRole('button', { name:'Prüfen' }).click(); await p.locator('#lager').getByRole('button', { name:'Laden', exact:true }).click(); await p.locator('#lager').getByText('fremd, abgeschottet').waitFor();
  assert(!(await p.locator(`iframe[src="${u}"]`).getAttribute('sandbox')).includes('top-navigation')); });
pruefe('Ein Link lädt nur eigene Bausteine', async p => { await p.goto(EIGEN + '?module=' + encodeURIComponent(FREMD + 'tests/module/probe.html')); await p.locator('#toast').getByText('nur eigene').waitFor(); await p.waitForTimeout(500); assert(!p.frames().some(f => f.url().startsWith(FREMD)));
  await p.goto(EIGEN + '?module=' + encodeURIComponent('javascript:alert(1)')); await p.locator('#toast').getByText('nur eigene').waitFor(); });
pruefe('Quelle allein geöffnet zeigt sich in der Hülle; eigene Körper, Aktion nur für ein Ding, Auswahl', async p => {
  await p.goto(EIGEN + 'tests/module/probe.html'); await heisst(p, 'Probestück'); await aktiv(p, 'Raum'); assert.equal(await p.getByRole('button', { name:'Nur Pyramide' }).count(), 0); assert.equal(await p.locator('#karte dt').count(), 0);
  await p.locator('#karte').getByRole('button', { name:'Pyramide' }).click(); await heisst(p, 'Pyramide'); await p.getByRole('button', { name:'Nur Pyramide' }).click(); await p.locator('#toast').getByText('Klemmt').waitFor();
  await p.locator('#karte select').selectOption('Blau'); await p.locator('#karte dd').getByText('blau').waitFor(); });
pruefe('Dateien: JSON ohne Paketangabe, HTML-Baustein, Unsinn', async p => {
  await p.goto(EIGEN + '?app=eigen'); const datei = (name, t) => p.locator('#lager input[type=file]').setInputFiles({ name, mimeType:'text/plain', buffer:Buffer.from(t) });
  await datei('a.json', '{kaputt'); await p.locator('#toast').getByText('kein gültiges JSON').waitFor(); await datei('b.json', '{"x":1}'); await p.locator('#toast').getByText('keine Dinge').waitFor();
  await datei('c.json', JSON.stringify({ name:'Obst', dinge:[{ id:'obst/alle', name:'Obst' }, { id:'obst/apfel', name:'Apfel', teilVon:'obst/alle' }] }));
  await datei('uhr.html', `<!doctype html><script type="module">import { modul } from '${EIGEN}vertrag.js'; await modul({ name:'Uhr' }, { kennt:({ dinge }) => ({ ids:dinge.map(d => d.id) }), zeige:() => { document.body.textContent = 'Uhr läuft'; } });</script>`);
  await p.locator('#lager').getByText('fremd, abgeschottet').waitFor(); await p.locator('#lager').getByRole('button', { name:'Schließen' }).click(); await p.locator('#karte').getByRole('button', { name:'Obst' }).click(); await heisst(p, 'Obst'); await reiter(p, 'uhr').click(); await sicht(p).getByText('Uhr läuft').waitFor(); });

// ---------- Störungen ----------
pruefe('Kaputt, falsche Version: Rest läuft weiter, Lager sagt warum', async p => {
  await p.goto(EIGEN + '?app=chemie'); await heisst(p, 'Periodensystem'); let l = await vonAdresse(p, EIGEN + 'tests/module/version.html'); await l.getByText('Spricht Vertrag 99').waitFor();
  await l.getByRole('button', { name:'+ Neuer Inhalt' }).click(); await l.locator('input[type=url]').fill(EIGEN + 'tests/module/kaputt.html'); await l.getByRole('button', { name:'Prüfen' }).click(); await l.getByText('Meldet sich nicht').waitFor({ timeout:15000 }); await l.getByRole('button', { name:'Schließen' }).click();
  await sicht(p).getByRole('button', { name:/Helium/ }).click(); await heisst(p, 'Helium'); assert(await p.locator('#bausteine i').isVisible()); }, /absichtlich kaputt/);
pruefe('Wirres Modul: Müll, fremde Kennungen, doppeltes Paket, HTML im Namen', async p => {
  p.on('dialog', () => assert.fail('Fremdes HTML wurde ausgeführt')); await p.goto(EIGEN + '?app=chemie#elemente/H'); await heisst(p, 'Wasserstoff'); const l = await vonAdresse(p, EIGEN + 'tests/module/wirr.html'); await l.getByText('gibt es schon von einem anderen Baustein').waitFor(); await l.getByRole('button', { name:'Schließen' }).click();
  await p.waitForTimeout(600); await heisst(p, 'Wasserstoff'); assert(!(await p.locator('#karte').textContent()).includes('999')); await p.evaluate(() => location.hash = '#wirr/a'); await heisst(p, '<img src=x onerror=alert(1)>'); await reiter(p, 'Wirr').click(); await p.getByText('Das kann ich gerade nicht zeigen').first().waitFor();
  assert(!(await p.locator('#karte').textContent()).includes('GEFÄLSCHT elemente')); assert((await p.locator('#karte').textContent()).includes('Wasserstoff')); });
pruefe('Vermittlung: spätes Modul, Nachrücken bei doppeltem Paket, Fähigkeit fehlt', async p => {
  await p.goto(EIGEN + 'tests/leer.html'); const r = await p.evaluate(async () => { const { Huelle } = await import('/kern.js'), h = new Huelle(), aus = {};
    const s = await h.stecke({ adresse:'module/spaet.html' }, null, 600); aus.vorher = s.fehler; await new Promise(j => setTimeout(j, 1500)); aus.nachher = [s.fehler, h.pakete().map(p => p.id)];
    const a = await h.stecke({ adresse:'module/probe.html' }), b = await h.stecke({ adresse:'module/probe.html' }); aus.doppelt = [a.pakete.length, b.pakete.length, b.doppelt.length]; h.ziehe(a); aus.danach = [b.pakete.length, (await h.dinge(['probe/b']))[0]?.name];
    aus.kannNicht = await b.leitung.frage('fliegen').catch(f => f.message); aus.wer = [await h.waehle('probe/b'), await h.waehle('nix/da')]; return aus; });
  assert.deepEqual(r, { vorher:'meldet sich nicht', nachher:[undefined, ['spaet']], doppelt:[1, 0, 1], danach:[1, 'Pyramide'], kannNicht:'„fliegen“ kann ich nicht', wer:[true, false] }); });
pruefe('Kein Netz: Lern-App meldet Störung, der Rest geht', async p => { await p.route(/colab-knowledge-graph/, r => r.abort()); await p.goto(EIGEN + '?app=alles#elemente/Fe'); await heisst(p, 'Eisen'); await p.locator('#bausteine i').waitFor(); }, /Failed to load|ERR_FAILED/);
pruefe('Ohne Netz: Server aus, alle eigenen Bausteine laufen weiter', async p => {
  const HIER = 'http://localhost:8813/', s = await starte(8813); await p.goto(HIER); await p.getByText('Die App läuft auch ohne Internet').waitFor(); await p.evaluate(() => navigator.serviceWorker.ready);
  // Jede Datei der App ist gespeichert, auch die eines neuen Bausteins
  const da = await p.evaluate(async () => (await (await caches.open('baukasten-app-5')).keys()).map(k => new URL(k.url).pathname.slice(1))), soll = ['ansichten', 'quellen', 'inhalte', 'lib'].flatMap(o => fs.readdirSync(o).filter(d => /\.(html|js|json)$/.test(d)).map(d => o + '/' + d)).concat(fs.readdirSync('.').filter(d => /\.(html|js|json|css)$/.test(d) && d !== 'sw.js'));
  assert.deepEqual(soll.filter(d => !da.includes(d)), [], 'nicht gespeichert');
  await new Promise(ja => { s.close(ja); s.closeAllConnections(); }); await p.context().setOffline(true);
  await p.goto(HIER); await p.getByText('Werkstatt und Beispiele').click(); await p.getByText('Chemie', { exact:true }).click(); await heisst(p, 'Periodensystem'); await sicht(p).getByRole('button', { name:/Sauerstoff/ }).click(); await heisst(p, 'Sauerstoff');
  await p.goto(HIER + '?app=motor#motor/kolben'); await heisst(p, 'Kolben'); await reiter(p, 'Raum').waitFor();
  await p.goto(HIER + '?app=alles#orte/hamburg'); await heisst(p, 'Hamburg'); await reiter(p, 'Landkarte').click(); await p.getByText('Das braucht Internet').waitFor();
  }, /Failed to load|ERR_|fetch|braucht Internet/, true);
pruefe('Mitnehmen: Inhalte landen im Speicher, ein Fehler wird gesagt, zweiter Versuch gelingt', async p => {
  let kaputt = true; await p.context().route(/\/(humanmed\/|chemie\/|chronoglobe\/\?lang=de|learning-app\/de\.html|fernseher\/)$/, r => r.fulfill({ contentType:'text/html', body:`<script>parent.postMessage({ jsonrpc:'2.0', method:'offline', params:${kaputt ? '{ fehler:true }' : '{ fertig:2, gesamt:2 }'} }, '*')</script>` }));
  await p.goto(EIGEN); const b = p.locator('#geraet'); await b.getByRole('button', { name:'Für unterwegs laden' }).click(); await b.getByText('nicht ganz geklappt').waitFor(); kaputt = false;
  await b.getByRole('button', { name:'Für unterwegs laden' }).click(); await b.getByText('Alles ist auf diesem Gerät').waitFor(); assert.equal(await p.locator('iframe').count(), 0); assert(await frei(p));
  assert.equal(await p.evaluate(async () => (await (await caches.open('baukasten-mit-1')).keys()).filter(k => k.url.includes('/buecher/')).length), 6);
  await p.reload(); await b.getByRole('button', { name:'Neu laden' }).waitFor(); }, /nicht vollständig|Failed to load/, true);
for (const [a, was] of Object.entries({ raster:'Fe', raum:null, fluss:'Lager prüfen', werte:'Drehzahl', fremd:null })) pruefe(`Ansicht allein: ${a}`, async p => {
  await p.goto(EIGEN + `ansichten/${a}.html`); if (was) await p.getByText(was, { exact:true }).first().waitFor(); else if (a === 'fremd') await p.locator('iframe[src*="openstreetmap"]').waitFor();
  else { await p.waitForTimeout(1500); const b = await p.locator('canvas').screenshot(); assert(b.length > 6000, 'Bild leer: ' + b.length); }
  assert(await frei(p)); });
for (const q of ['motor', 'zahlen', 'ablauf.html?datei=../inhalte/bestellung.json', 'datei.html?datei=../inhalte/elemente.json', 'lernapp']) pruefe(`Quelle allein: ${q}`, async p => { await p.goto(EIGEN + 'quellen/' + (q.includes('.') ? q : q + '.html')); await p.locator(q === 'lernapp' ? '#karte .chips button' : '#sicht').first().waitFor(); });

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
