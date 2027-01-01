// Die Startseite: weitermachen, Gruppen, Apps selbst verbinden. Kennt kein Fachgebiet: Was zusammenpasst, sagt der Katalog (platten.js), welche Gruppen es gibt, gruppen.js.
import { h, bildchen, ZEICHEN } from './ansicht.js';
import { appbild, appwahl, namensfeld } from './wahl.js';
const farbe = f => /^#\w{6}$/.test(f) ? f : '#1f5fbf', ZUERST = 6;
/** gruppen: siehe gruppen.js. zuletzt: {adresse, ding}. sag(text, {name, tu}): Meldung unten, auf Wunsch mit Knopf. */
export function startseite(ort, { P, gruppen, zuletzt, unten, sag }) {
  const bilder = g => h('span.bilder', null, g.apps.map(id => appbild(P.k(id))));
  /** Die Zeile darunter nennt die Apps, solange der Name sie nicht schon alle nennt */
  const dabei = g => { const n = g.apps.map(id => P.k(id).name); return n.every(x => g.name.includes(x)) ? null : n.join(' + '); };
  const kachel = (g, titel, klein, adresse = g.adresse) => h('a.paar', { href:adresse, style:`--s:${farbe(g.farbe)}` }, bilder(g), h('h3', null, titel), klein && h('small', null, klein));

  let alle = false; const liste = h('div');
  function male(neuerName) {
    const l = gruppen.liste(), da = alle ? l : l.slice(0, ZUERST);
    liste.replaceChildren(da.length ? h('ul', null, da.map(g => h('li.gruppe', { style:`--s:${farbe(g.farbe)}` },
      neuerName === g.adresse ? h('div.paar', null, bilder(g), namensfeld(g, name => { if (name !== null) gruppen.nenne(g.adresse, name); male(); }))
        : [kachel(g, g.name, dabei(g)), h('div.tun', null, h('button', { type:'button', title:'Umbenennen', ariaLabel:`„${g.name}“ umbenennen`, onclick:() => male(g.adresse) }, bildchen(ZEICHEN.stift)),
          h('button', { type:'button', title:'Löschen', ariaLabel:`„${g.name}“ löschen`, onclick:() => { const zurueck = gruppen.loesche(g.adresse); male(); sag(`„${g.name}“ ist gelöscht.`, { name:'Rückgängig', tu:() => { zurueck(); male(); } }); } }, bildchen(ZEICHEN.weg)))])))
      : h('p.leer', null, 'Noch keine Gruppe. Wähle unten Apps aus und öffne sie, dann stehen sie beim nächsten Mal hier.'), l.length > da.length ? h('button.knopf', { type:'button', onclick:() => { alle = true; male(); } }, `Alle ${l.length} zeigen`) : '');
  }
  male();

  // Die letzte Sache kann aus einem anderen Thema sein als der Name der Gruppe: Darunter stehen die Apps, außer man hat die Gruppe selbst benannt
  const vorhin = zuletzt && gruppen.vonAdresse(zuletzt.adresse), raute = vorhin && String(zuletzt.adresse).split('#')[1];
  ort.append(h('div.oben', null, h('h1.hb-name', null, 'Console'), h('button.rund.hb-rund.hb-mehr', { type:'button', title:'Menü', 'aria-label':'Menü', 'aria-haspopup':'dialog' }, '⋯')), h('div.held', null, h('div.held-bilder', { 'aria-hidden':'true' }, P.apps().map(id => appbild(P.k(id)))),
      h('p', null, 'Hier arbeiten deine Apps zusammen: Tippst du in der einen etwas an, zeigt die andere es auch.'),
      h('a.knopf', { href:'?apps=bibliothek&mit=anleitung#console-guide/console' }, 'So funktioniert es')),
    vorhin ? h('section', { id:'weiter' }, h('h2', null, 'Weitermachen'), kachel(vorhin, zuletzt.ding ?? vorhin.name, zuletzt.ding ? (vorhin.name === vorhin.vonSelbst ? vorhin.apps.map(id => P.k(id).name).join(' + ') : vorhin.name) : 'Zuletzt geöffnet', vorhin.adresse + (raute ? '#' + raute : ''))) : '',
    h('section', { id:'gruppen' }, h('h2', null, 'Gruppen'), liste),
    h('section', { id:'verbinden' }, h('h2', null, 'Selbst verbinden'), appwahl({ P, oeffne:(ids, mit) => { const g = gruppen.von(ids, mit ? [mit] : []); gruppen.merke(g); location.href = g.adresse; } }).teile),
    unten ?? '');
  // Zurück aus einer Gruppe holt der Browser die Seite manchmal so, wie sie vorher war: Dann fehlte die neue
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
}
