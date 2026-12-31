// Apps auswählen, auf der Startseite und in „Meine Apps“ gleich: blau mit Haken ist dabei, grau gestrichelt mit Plus passt dazu, blass passt nicht.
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
  // Die Bestätigung steht fest am unteren Rand: was gewählt ist, der Knopf, darunter was man dazu wählen kann. Niemand muss dafür scrollen.
  const bilder = h('span.bilder', { ariaHidden:'true' }), wer = h('b.wer'), leiste = h('div.wahlleiste', { hidden:true }, hinweis, h('div.zeile', null, bilder, wer, los), womit);
  const kacheln = P.apps().map(id => { const k = P.k(id), klein = h('small'), e = h('button.app', { onclick:() => tippe(id) }, h('i.zeichen', { ariaHidden:'true' }), appbild(k), h('b', null, k.name), klein); return { id, k, e, klein }; });
  /** Kommt oder geht eine App mit, die nicht angetippt wurde, sagt das der Hinweis. */
  function mitgegangen(id, vorher) {
    const name = x => P.k(x).name, dazu = gewaehlt.filter(x => x !== id && !vorher.includes(x)), weg = vorher.filter(x => !gewaehlt.includes(x) && P.mitVoraus([x]).includes(id) && x !== id);
    return dazu.length ? `${name(id)} braucht dazu: ${dazu.map(name).join(', ')}.` : weg.length ? `${weg.map(name).join(', ')} geht nicht ohne ${name(id)}.` : null;
  }
  function tippe(id) { const vorher = gewaehlt; satz = vorher.includes(id) ? null : warumNicht(P, id, vorher); gewaehlt = P.tippe(vorher, id); satz ??= mitgegangen(id, vorher); male(); }
  const wieJetzt = () => !!jetzt && jetzt.ids.length === gewaehlt.length && gewaehlt.every(id => jetzt.ids.includes(id));
  function male() {
    for (const { id, k, e, klein } of kacheln) { const lage = gewaehlt.includes(id) ? 'an' : !gewaehlt.length ? 'frei' : warumNicht(P, id, gewaehlt) ? 'fremd' : 'passt', f = lage === 'an' && fehler(id);
      e.dataset.lage = lage; e.ariaPressed = String(lage === 'an'); e.ariaLabel = [k.name, LAGE[lage]].filter(Boolean).join(', '); klein.textContent = f || k.kurz; klein.className = f ? 'schlecht' : ''; }
    const namen = gewaehlt.map(id => P.k(id).name); hinweis.textContent = satz ?? ''; leiste.hidden = !namen.length && !satz; bilder.replaceChildren(...gewaehlt.map(id => appbild(P.k(id)))); wer.textContent = namen.join(' + ');
    // Steht das Thema noch nicht fest, öffnet die Wahl des Themas gleich mit. Apps mit eigenem Programm (`selbst`) brauchen keins.
    const themen = gewaehlt.every(id => P.k(id).selbst) ? [] : P.wahl(gewaehlt), eigenes = gewaehlt.map(id => P.k(id).eigenes).find(Boolean), dazu = gewaehlt.length > 1 && !!eigenes?.inhalt, frage = themen.length > 0 || !!eigenes;
    const offen = wieJetzt(), meins = dazu && offen && jetzt.themen.includes(eigenes.inhalt);
    womit.hidden = !frage; womit.replaceChildren(...frage ? [h('p', null, themen.length ? 'Öffnen mit' : dazu ? 'Dazu' : 'Oder'),
      ...themen.map(t => h('button.knopf' + (wieJetzt() ? '' : '.haupt'), { ariaPressed:wieJetzt() ? String(jetzt.themen.includes(t.id)) : null, onclick:() => oeffne([...gewaehlt], t.id) }, t.name)), ...dazu ? [h('button.knopf', { ariaPressed:offen ? String(meins) : null, onclick:() => oeffne([...gewaehlt], meins ? null : eigenes.inhalt) }, eigenes.name)] : eigenes ? [h('a.knopf', { href:eigenes.adresse }, eigenes.name)] : []] : []);
    los.hidden = !namen.length || themen.length > 0 && !wieJetzt(); los.textContent = wieJetzt() ? 'Fertig' : 'Öffnen'; los.ariaLabel = wieJetzt() ? null : namen.length > 1 ? namen.join(' + ') + ' öffnen' : `Nur ${namen[0]} öffnen`;
  }
  male();
  return { teile:[h('div.apps', null, kacheln.map(x => x.e)), leiste], male, gewaehlt:() => [...gewaehlt], setze:ids => { gewaehlt = [...ids]; satz = null; male(); } };
}

/** Der Name einer Gruppe, zum Ändern an Ort und Stelle. fertig(name) bekommt, was eingegeben wurde, null heißt: doch nicht. Leer: Die Console bildet ihn wieder selbst. */
export function namensfeld(g, fertig) {
  let zu = false; const ende = w => { if (zu) return; zu = true; fertig(w); };
  const feld = h('input', { type:'text', value:g.name, placeholder:g.vonSelbst, maxLength:80, ariaLabel:'Name der Gruppe', enterKeyHint:'done', autocomplete:'off', onkeydown:e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ende(null); } }, onblur:() => ende(feld.value) });
  setTimeout(() => { feld.focus(); feld.select(); });
  return h('form.namensfeld', { onsubmit:e => { e.preventDefault(); ende(feld.value); } }, feld, h('button.knopf.haupt', null, 'Fertig'));
}
