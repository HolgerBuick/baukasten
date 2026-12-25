// Die Startseite: fertige Paare, eigene Apps selbst verbinden, darunter die Werkstatt. Kennt kein Fachgebiet: Was zusammenpasst, sagt der Katalog (platten.js).
import { h } from './ansicht.js';
const farbe = f => /^#\w{6}$/.test(f) ? f : '#1f5fbf';
export const appbild = k => h('img.appbild', { src:k.bild, alt:'', width:64, height:64 });

/** Was zwischen einer App und den schon gewählten steht: null, wenn es passt, sonst ein Satz für Menschen */
export function warumNicht(P, id, andere) {
  if (!andere.length || andere.some(a => P.passt(a, id))) return null;
  const a = andere[0], name = x => P.k(x).name, c = P.vermittler(a, id);
  return `${name(a)} und ${name(id)} haben kein gemeinsames Thema.` + (c ? ` „${name(c)}“ passt zu beiden und verbindet sie.` : '');
}

/** stand(app): was in dieser App gerade steckt. oeffne(ids, mit): genau diese Apps zusammen öffnen, auf Wunsch nur mit diesem Inhalt. */
export function startseite(ort, { P, apps, stand, oeffne, unten }) {
  const alleApps = P.apps().map(id => P.k(id)), steine = l => h('ul', null, l.map(a => h('li', null, h('a.stein' + (a.hell ? '.hell' : ''), { href:'?app=' + a.id, style:`--s:${farbe(a.farbe)}` }, a.beispiel && h('span.marke', null, 'Beispiel'), h('h2', null, a.name), h('p', null, a.text)))));
  const paar = a => { const drin = alleApps.filter(k => stand(a).includes(k.id));
    return h('li', null, h('a.paar', { href:'?app=' + a.id, style:`--s:${farbe(a.farbe)}` }, h('span.bilder', null, drin.flatMap((k, i) => [i ? h('b', null, '+') : null, appbild(k)])), h('h3', null, a.name), h('small', null, drin.map(k => k.name).join(' + ')), h('p', null, a.text))); };

  const gewaehlt = [], hinweis = h('p.hinweis', { role:'status' }), los = h('button.knopf.haupt', { onclick:() => oeffne([...gewaehlt]) }), womit = h('div.womit', { hidden:true }); let gefragt = null;
  const kacheln = alleApps.map(k => { const klein = h('small'), e = h('button.app', { onclick:() => tippe(k.id) }, appbild(k), h('b', null, k.name), klein); return { k, e, klein }; });
  function tippe(id) {
    const i = gewaehlt.indexOf(id); gefragt = null;
    if (i >= 0) { gewaehlt.splice(i, 1); while (gewaehlt.length > 1) { const fremd = [...gewaehlt].reverse().find(a => !gewaehlt.some(b => a !== b && P.passt(a, b))); if (!fremd) break; gewaehlt.splice(gewaehlt.indexOf(fremd), 1); } }
    else if (warumNicht(P, id, gewaehlt)) gefragt = id; else gewaehlt.push(id);
    male();
  }
  function male() {
    for (const { k, e, klein } of kacheln) { const an = gewaehlt.includes(k.id), passt = !warumNicht(P, k.id, gewaehlt);
      e.ariaPressed = String(an); e.classList.toggle('fremd', !passt); e.classList.toggle('passt', !an && passt && gewaehlt.length > 0);
      klein.textContent = an ? 'gewählt' : !gewaehlt.length ? k.kurz : passt ? 'passt dazu' : 'passt nicht direkt'; }
    const namen = gewaehlt.map(id => P.k(id).name);
    hinweis.replaceChildren(gefragt ? warumNicht(P, gefragt, gewaehlt) : !namen.length ? 'Tippe eine App an. Dann siehst du, was dazu passt.' : namen.length < 2 ? `Tippe jetzt an, was mit ${namen[0]} zusammenarbeiten soll.` : 'Die Apps zeigen dann immer dasselbe Thema.');
    // Steht das Thema noch nicht fest, öffnet die Wahl des Themas gleich mit
    const themen = P.wahl(gewaehlt), eigenes = gewaehlt.length === 1 && P.k(gewaehlt[0]).eigenes, frage = themen.length > 0 || !!eigenes;
    womit.hidden = !frage; womit.replaceChildren(...frage ? [h('p', null, (namen.length > 1 ? namen.join(' + ') : `Nur ${namen[0]}`) + ' öffnen mit:'),
      ...themen.map(t => h('button.knopf.haupt', { onclick:() => oeffne([...gewaehlt], t.id) }, t.name)), ...eigenes ? [h('a.knopf', { href:eigenes.adresse }, eigenes.name)] : []] : []);
    los.hidden = !namen.length || themen.length > 0; los.textContent = namen.length > 1 ? namen.join(' + ') + ' öffnen' : `Nur ${namen[0]} öffnen`;
  }
  male();
  ort.append(h('h1', null, 'Baukasten'), h('p', null, 'Hier arbeiten deine Apps zusammen: Tippst du in der einen etwas an, zeigt die andere es auch.'),
    h('section', { id:'paare' }, h('h2', null, 'Fertig verbunden'), h('ul', null, apps.filter(a => a.ansichten).map(paar))),
    h('section', { id:'verbinden' }, h('h2', null, 'Selbst verbinden'), h('div.apps', null, kacheln.map(x => x.e)), hinweis, womit, los),
    unten ?? '',
    h('details', { id:'werkstatt' }, h('summary', null, 'Werkstatt und Beispiele'), h('p', null, 'Zum Tüfteln: Hier steckst du jeden Baustein einzeln zusammen.'), steine(apps.filter(a => !a.ansichten && !a.beispiel)),
      h('section', { id:'beispiele' }, h('h2', null, 'Beispiele'), h('p', null, 'Nur zum Ausprobieren.'), steine(apps.filter(a => a.beispiel)))));
}
