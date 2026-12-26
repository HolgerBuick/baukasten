// Datensätze im Format der Lern-App in den Vertrag übersetzen. Für alle Quellen, die solche Datensätze anbieten.
/** p: {id, name, wurzel}. geo: Name des Merkmals, das nur Dinge mit einem Ort auf der Erde bekommen. spitze: Merkmale der Spitze, die ein Datensatz ohne eigene bekommt. nachTitel: Titel eines Datensatzes → Paket, für Verweise in andere. */
export function uebersetze(d, p, { geo, spitze, nachTitel = new Map() } = {}) {
  const a = id => p.id + '/' + id, w = p.wurzel, da = new Set(d.nodes.map(n => n.id)), oben = !d.nodes.some(n => a(n.id) === w);   // ohne eigene Spitze bekommt das Paket eine, damit man von oben hineinfindet
  return {
    dinge:[...oben ? [{ id:w, name:p.name, text:d.meta?.description, eigenschaften:spitze }] : [], ...d.nodes.map(n => ({ id:a(n.id), name:n.name, teilVon:n.parent && da.has(n.parent) ? a(n.parent) : oben ? w : undefined, text:n.function, auch:[n.en, ...n.synonyms ?? []].filter(Boolean),
      eigenschaften:{ lernapp:p.id, ...n.etymology && { herkunft:n.etymology }, ...n.year != null && { jahr:String(n.year) }, ...n.place && { ort:n.place }, ...n.radio && { radio:n.radio },
        ...n.geo && { breite:n.geo[0], laenge:n.geo[1], ...geo && { [geo]:n.id } } } }))],
    verbindungen:[...(d.edges ?? []).map((e, i) => ({ id:a(e.id ?? `${e.from}>${e.to}:${i}`), von:a(e.from), nach:a(e.to), name:e.name, text:e.function })),
      ...d.nodes.flatMap(n => (n.refs ?? []).filter(r => nachTitel.has(r[0])).map(r => ({ id:a(n.id) + '>' + r[1], von:a(n.id), nach:nachTitel.get(r[0]) + '/' + r[1], name:'betrifft', art:'betrifft' })))],
  };
}
export const MERKMALE = { herkunft:{ name:'Wortherkunft' }, jahr:{ name:'Jahr' }, ort:{ name:'Ort' } };
/** Kennung eines eigenen Datensatzes, allein aus dem Titel. Die Lern-App rechnet genauso (`ownSlug` in ihrer index.html), sonst finden sich beide nicht. */
export function eigeneKennung(titel) {
  let z = 5381; for (const c of titel) z = (z * 33 ^ c.codePointAt(0)) >>> 0;
  return 'eigen-' + titel.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) + '-' + z.toString(36);
}
