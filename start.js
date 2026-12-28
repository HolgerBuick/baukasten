// Die Startseite: fertige Paare, eigene Apps selbst verbinden, darunter die Werkstatt. Kennt kein Fachgebiet: Was zusammenpasst, sagt der Katalog (platten.js).
import { h } from './ansicht.js';
import { appbild, appwahl } from './wahl.js';
const farbe = f => /^#\w{6}$/.test(f) ? f : '#1f5fbf';
/** stand(app): was in dieser App gerade steckt. oeffne(ids, mit): genau diese Apps zusammen öffnen, auf Wunsch nur mit diesem Inhalt. */
export function startseite(ort, { P, apps, stand, oeffne, unten, zuletzt }) {
  const alleApps = P.apps().map(id => P.k(id)), steine = l => h('ul', null, l.map(a => h('li', null, h('a.stein' + (a.hell ? '.hell' : ''), { href:'?app=' + a.id, style:`--s:${farbe(a.farbe)}` }, a.beispiel && h('span.marke', null, 'Beispiel'), h('h2', null, a.name), h('p', null, a.text)))));
  const paar = a => { const drin = alleApps.filter(k => stand(a).includes(k.id));
    return h('li', null, h('a.paar', { href:'?app=' + a.id, style:`--s:${farbe(a.farbe)}` }, h('span.bilder', null, drin.flatMap((k, i) => [i ? h('b', null, '+') : null, appbild(k)])), h('h3', null, a.name), h('small', null, drin.map(k => k.name).join(' + ')), h('p', null, a.text))); };

  const zuletztApps = alleApps.filter(k => zuletzt?.apps?.includes(k.id));
  const weiter = zuletztApps.length > 0 && h('section', { id:'weiter' }, h('h2', null, 'Weitermachen'), h('a.paar', { href:zuletzt.adresse, style:`--s:${farbe(zuletzt.farbe)}` },
    h('span.bilder', null, zuletztApps.flatMap((k, i) => [i ? h('b', null, '+') : null, appbild(k)])), h('h3', null, zuletzt.ding ?? zuletzt.name), h('small', null, zuletzt.ding ? zuletzt.name : 'Zuletzt geöffnet')));

  ort.append(h('div.oben', null, h('h1.hb-name', null, 'Baukasten'), h('button.rund.hb-rund.hb-mehr', { type:'button', title:'Menü', 'aria-label':'Menü', 'aria-haspopup':'dialog' }, '⋯')), h('p', null, 'Hier arbeiten deine Apps zusammen: Tippst du in der einen etwas an, zeigt die andere es auch.'),
    weiter || '',
    h('section', { id:'paare' }, h('h2', null, 'Fertig verbunden'), h('ul', null, apps.filter(a => a.ansichten).map(paar))),
    h('section', { id:'verbinden' }, h('h2', null, 'Selbst verbinden'), appwahl({ P, oeffne }).teile),
    unten ?? '',
    h('details', { id:'werkstatt' }, h('summary', null, 'Werkstatt und Beispiele'), h('p', null, 'Zum Tüfteln: Hier steckst du jeden Baustein einzeln zusammen.'), steine(apps.filter(a => !a.ansichten && !a.beispiel)),
      h('section', { id:'beispiele' }, h('h2', null, 'Beispiele'), h('p', null, 'Nur zum Ausprobieren.'), steine(apps.filter(a => a.beispiel)))));
}
