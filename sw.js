// Ohne Netz weiterlaufen. Netz zuerst, damit neue Stände sofort ankommen; antwortet es nicht, kommt der Speicher dran.
// APP ist immer ein vollständiger, zusammenpassender Stand der eigenen Dateien. MIT sammelt Inhalte von anderswo (mitnehmen.js).
const APP = 'baukasten-app-4', MIT = 'baukasten-mit-1', GEDULD = 4000;
const HUELLE = ['./', 'index.html', 'huelle.js', 'huelle.css', 'stil.css', 'kern.js', 'vertrag.js', 'ansicht.js', 'quelle.js', 'namen.js', 'lernformat.js', 'abgleich.js', 'mitnehmen.js', 'katalog.json', 'apps.json', 'platten.json', 'inhalte/querverweise.json', 'platten.js', 'lager.js', 'start.js', 'wahl.js',
  'manifest.webmanifest', 'aussehen.js', 'menue.js', 'bilder/icon-192.png', 'lib/three.module.min.js', 'lib/three.core.min.js', 'lib/OrbitControls.js'];
const DAHEIM = new URL('./', self.location).href;

/** Alle eigenen Dateien holen: die Hülle, dazu jeder Baustein aus dem Katalog mit seinen Dateien. Ganz oder gar nicht. */
async function hole(cache) {
  const katalog = await (await fetch('katalog.json', { cache })).json();
  const eigene = katalog.flatMap(k => [k.adresse, ...k.bild ? [k.bild] : [], ...[...Object.values(k.einstellungen ?? {}), k.namen].filter(w => /^[\w/.-]+\.json$/.test(w))]);
  const alle = await Promise.all([...new Set([...HUELLE, ...eigene])].map(async d => { const u = new URL(d, DAHEIM).href, a = await fetch(u, { cache }); if (!a.ok) throw Error(d + ' fehlt'); return [u, a]; }));
  const c = await caches.open(APP); await Promise.all(alle.map(([u, a]) => c.put(u, a)));
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(hole('reload')); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  // nur eigene alte Speicher löschen, andere Apps teilen sich die Adresse
  for (const k of await caches.keys()) if (k.startsWith('baukasten-') && k !== APP && k !== MIT) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'auffrischen') e.waitUntil(hole('no-cache').catch(() => {})); });

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || !/^https?:$/.test(u.protocol)) return;
  const eigen = r.url.startsWith(DAHEIM), nah = u.origin === location.origin, schluessel = nah ? u.origin + u.pathname : r.url;
  const speicher = async () => (await caches.open(eigen ? APP : MIT)).match(schluessel);
  const netz = fetch(r).then(async a => {
    if (a.ok && nah && !eigen) { const k = a.clone(); e.waitUntil(caches.open(MIT).then(c => c.put(schluessel, k)).catch(() => {})); }
    return a.ok ? a : await speicher() ?? a;
  }, async f => { const a = await speicher(); if (a) return a; throw f; });
  const warten = new Promise(ja => setTimeout(ja, GEDULD)).then(speicher).then(a => a ?? netz);
  e.respondWith(Promise.race([netz, warten]));
});
