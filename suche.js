// Eine Suche für alles: fragt jede offene App nach dem, was sie zeigen kann, und macht daraus eine Liste, in der jede Sache einmal steht (VERTRAG.md, „Gemeinsame Bedienung“).
// Der Baukasten sucht nicht selbst. Nur solange eine App ihre Suche noch nicht mitbringt oder noch lädt, hilft er mit den Büchern aus, und nur mit dem, was diese App zeigen kann.
const GEDULD = 20000, PAUSE = 350, LISTE = 40, warte = ms => new Promise(ja => setTimeout(ja, ms)), klein = s => s.trim().toLowerCase();

/** antworten: Map(app → {treffer:[{nr, name, text, id, guete, auch}], alles}), buch: Dinge aus den Quellen mit `guete` und `auch`, zeigt: Map(id → [app]), gleich: id → gemeinsamer Schlüssel für Dasselbe.
 *  → [{name, id, texte, auch, apps, wege:[{modul, nr}]}], das Beste zuerst; bei gleicher Güte zuerst, was mehrere Apps gefunden haben, dann in der Reihenfolge der App. */
export function mische(antworten, buch, zeigt, gleich = id => id) {
  const aus = new Map(), nachName = new Map();
  const nimm = (modul, t, platz) => {
    const k = t.id ? gleich(t.id) : nachName.get(klein(t.name)) ?? 'name:' + klein(t.name), f = aus.get(k), g = t.guete ?? 3;
    if (!f) { aus.set(k, { name:t.name, id:t.id, texte:[t.text].filter(Boolean), auch:t.auch, guete:g, platz, apps:[modul], wege:t.nr == null ? [] : [{ modul, nr:t.nr }] }); if (t.id && !nachName.has(klein(t.name))) nachName.set(klein(t.name), k); return; }
    if (!f.apps.includes(modul)) f.apps.push(modul); if (t.nr != null) f.wege.push({ modul, nr:t.nr });
    if (t.text && !f.texte.includes(t.text)) f.texte.push(t.text); if (g < f.guete) Object.assign(f, { guete:g, auch:t.auch }); f.platz = Math.min(f.platz, platz);
  };
  const alle = [...antworten].flatMap(([m, a]) => a.treffer.map((t, i) => [m, t, i]));
  for (const [m, t, i] of alle) if (t.id) nimm(m, t, i);
  buch.forEach((d, i) => { for (const m of zeigt.get(d.id) ?? []) if (!antworten.get(m)?.alles) nimm(m, { id:d.id, name:d.name, text:d.paket, guete:d.guete, auch:d.andererName }, i); });
  for (const [m, t, i] of alle) if (!t.id) nimm(m, t, i);
  return [...aus.values()].sort((a, b) => a.guete - b.guete || b.apps.length - a.apps.length || a.platz - b.platz).slice(0, LISTE);
}

/** Sucht und meldet jeden Zwischenstand an `male(liste, fertig)`: Eine langsame App hält die anderen nicht auf. `hole` lädt die Bücher nach, die jemand zum Aushelfen braucht. */
export async function suche(huelle, wort, { apps, hole, gleich, gilt, male }) {
  const frage = window.hbWort(wort), antworten = new Map(), zeigt = new Map(), paket = id => huelle.pakete().find(p => id.startsWith(p.id + '/'))?.name;
  let buch = []; const zeige = fertig => { if (gilt()) male(mische(antworten, buch, zeigt, gleich), fertig); };
  const fehlt = () => apps.filter(m => !antworten.get(m)?.alles);
  const frageApp = async m => {
    for (const ende = Date.now() + GEDULD; gilt();) {
      const a = await huelle.stoebere(m, wort); antworten.set(m, a); zeige(false);
      if (!a.laedt || Date.now() > ende) return; await warte(PAUSE);
    }
  };
  const frageBuch = async () => {
    const helfen = async ds => {
      const neu = ds.filter(d => !zeigt.has(d.id)); for (const [id, l] of await huelle.gezeigt(neu, apps)) zeigt.set(id, l);
      buch = ds.map(d => { const namen = [d.name, ...d.auch], b = window.hbBester(namen, frage); return { ...d, paket:paket(d.id), guete:b?.guete ?? 6, andererName:b?.nr ? namen[b.nr] : undefined }; }); zeige(false);
    };
    if (!fehlt().length) return; await helfen(await huelle.suche(wort));
    if (!gilt() || !fehlt().length || !await hole()) return; if (gilt()) await helfen(await huelle.suche(wort));
  };
  zeige(false); const fragen = Promise.all(apps.map(frageApp));
  await Promise.race([fragen, warte(120)]);   // wer sofort antwortet, braucht keine Hilfe
  await Promise.all([fragen, frageBuch()]); if (!gilt()) return;
  // Wer zeigt es noch, auch wenn es in seiner eigenen Liste zu weit hinten stand? Und Gleichnamiges bekommt dazu, wozu es gehört.
  const liste = mische(antworten, buch, zeigt, gleich), dinge = await huelle.dinge(liste.map(f => f.id).filter(Boolean)), wer = await huelle.gezeigt(dinge, apps), ding = new Map(dinge.map(d => [d.id, d]));
  const doppelt = liste.filter(f => ding.has(f.id) && liste.filter(x => x.name === f.name).length > 1), ober = new Map((await huelle.dinge([...new Set(doppelt.map(f => ding.get(f.id).teilVon).filter(Boolean))])).map(d => [d.id, d.name]));
  for (const f of liste) f.apps = apps.filter(m => f.apps.includes(m) || wer.get(f.id)?.includes(m));
  for (const f of doppelt) { const o = ober.get(ding.get(f.id).teilVon); if (o && o !== f.name) f.name += ` (${o})`; }
  if (gilt()) male(liste, true);
}
