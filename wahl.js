// Apps auswählen, auf der Startseite und in „Meine Bausteine“ gleich: blau mit Haken ist dabei, grau gestrichelt mit Plus passt dazu, blass passt nicht.
// Kennt kein Fachgebiet: Was zusammenpasst, rechnet platten.js aus dem Katalog aus.
import { h } from './ansicht.js';
export const appbild = k => h('img.appbild', { src:k.bild, alt:'', width:64, height:64 });
const LAGE = { an:'dabei', passt:'passt dazu', fremd:'passt nicht dazu', frei:'' };

/** Was zwischen einer App und den schon gewählten steht: null, wenn es passt, sonst ein Satz für Menschen */
function warumNicht(P, id, andere) {
  if (!andere.length || andere.some(a => P.passt(a, id))) return null;
  const a = andere[0], name = x => P.k(x).name, c = P.vermittler(a, id);
  return `${name(a)} und ${name(id)} haben kein gemeinsames Thema.` + (c ? ` „${name(c)}“ passt zu beiden und verbindet sie.` : '');
}

/** oeffne(ids, mit): genau diese Apps zusammen öffnen, auf Wunsch nur mit diesem Inhalt. fehler(id): was mit einer App gerade nicht stimmt.
    jetzt: {ids, themen}, was schon offen ist (Apps und ihre Inhalte); dann heißt der Knopf „Fertig“, solange sich nichts geändert hat. */
export function appwahl({ P, oeffne, jetzt, fehler = () => null }) {
  let gewaehlt = [...jetzt?.ids ?? []], satz = null;
  const hinweis = h('p.hinweis', { role:'status' }), womit = h('div.womit', { hidden:true }), los = h('button.knopf.haupt.los', { onclick:() => oeffne([...gewaehlt]) });
  const kacheln = P.apps().map(id => { const k = P.k(id), klein = h('small'), e = h('button.app', { onclick:() => tippe(id) }, h('i.zeichen', { ariaHidden:'true' }), appbild(k), h('b', null, k.name), klein); return { id, k, e, klein }; });
  function tippe(id) { satz = gewaehlt.includes(id) ? null : warumNicht(P, id, gewaehlt); gewaehlt = P.tippe(gewaehlt, id); male(); }
  const wieJetzt = () => !!jetzt && jetzt.ids.length === gewaehlt.length && gewaehlt.every(id => jetzt.ids.includes(id));
  function male() {
    for (const { id, k, e, klein } of kacheln) { const lage = gewaehlt.includes(id) ? 'an' : !gewaehlt.length ? 'frei' : warumNicht(P, id, gewaehlt) ? 'fremd' : 'passt', f = lage === 'an' && fehler(id);
      e.dataset.lage = lage; e.ariaPressed = String(lage === 'an'); e.ariaLabel = [k.name, LAGE[lage]].filter(Boolean).join(', '); klein.textContent = f || k.kurz; klein.className = f ? 'schlecht' : ''; }
    const namen = gewaehlt.map(id => P.k(id).name); hinweis.textContent = satz ?? (namen.length ? '' : 'Tippe eine App an. Was gestrichelt ist, passt dazu.');
    // Steht das Thema noch nicht fest, öffnet die Wahl des Themas gleich mit
    const allein = gewaehlt.length === 1 && P.k(gewaehlt[0]).selbst, themen = allein ? [] : P.wahl(gewaehlt), eigenes = gewaehlt.map(id => P.k(id).eigenes).find(Boolean), dazu = gewaehlt.length > 1 && !!eigenes?.inhalt, frage = themen.length > 0 || !!eigenes;
    const offen = wieJetzt(), meins = dazu && offen && jetzt.themen.includes(eigenes.inhalt);
    womit.hidden = !frage; womit.replaceChildren(...frage ? [!dazu || themen.length ? h('p', null, (namen.length > 1 ? namen.join(' + ') : `Nur ${namen[0]}`) + ' öffnen mit:') : h('p', null, 'Auf Wunsch dazu:'),
      ...themen.map(t => h('button.knopf' + (wieJetzt() ? '' : '.haupt'), { ariaPressed:wieJetzt() ? String(jetzt.themen.includes(t.id)) : null, onclick:() => oeffne([...gewaehlt], t.id) }, t.name)), ...dazu ? [h('button.knopf', { ariaPressed:offen ? String(meins) : null, onclick:() => oeffne([...gewaehlt], meins ? null : eigenes.inhalt) }, eigenes.name)] : eigenes ? [h('a.knopf', { href:eigenes.adresse }, eigenes.name)] : []] : []);
    los.hidden = !namen.length || themen.length > 0 && !wieJetzt(); los.textContent = wieJetzt() ? 'Fertig' : namen.length > 1 ? namen.join(' + ') + ' öffnen' : `Nur ${namen[0]} öffnen`;
  }
  male();
  return { teile:[h('div.apps', null, kacheln.map(x => x.e)), hinweis, womit, los], male, gewaehlt:() => [...gewaehlt], setze:ids => { gewaehlt = [...ids]; satz = null; male(); } };
}
