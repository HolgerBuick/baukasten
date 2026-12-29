// „Meine Bausteine“: welche Apps gerade zusammen offen sind und wie ihre Gruppe heißt. Was zusammenpasst, rechnet platten.js aus.
import { h, aussehenWahl, bildchen, ZEICHEN } from './ansicht.js';
import { appwahl, namensfeld } from './wahl.js';

/** apps: {ids(), themen(), wechsle(ids, mit), keine()}. Beim Schließen gilt, was gewählt ist. fehler(id): was mit einem Baustein gerade nicht stimmt.
    gruppe(): {name, vonSelbst} oder null, nenne(name). kaputt(): [{name, text}] Inhalte, die gerade fehlen. vergleiche(): [{name, tu}] eigene Inhalte zum Abgleichen */
export function lager(dialog, { platten:P, apps, fehler, gruppe, nenne, kaputt, vergleiche }) {
  let wahl = null, neuerName = false;
  /** Bleibt es bei denselben Apps, passiert nichts. mit: ausdrücklich dieser Inhalt */
  function fertig(ids, mit) { wahl = null; dialog.close(); ids.length ? apps.wechsle(ids, mit) : apps.keine(); }
  function male() {
    const wo = dialog.scrollTop, g = gruppe();
    dialog.replaceChildren(...[
      h('div.kopf', null, h('h2', null, 'Meine Bausteine'), h('button.rund.hb-zu', { onclick:() => dialog.close(), ariaLabel:'Schließen' }, bildchen(ZEICHEN.zu))),
      h('p.unter', null, 'Tippe an, welche Apps zusammen offen sein sollen.'), h('div.auswahl', null, wahl.teile),
      kaputt().map(k => h('p.schlecht', null, `${k.name}: ${k.text}`)),
      vergleiche().map(v => h('div.tun', null, h('button.knopf', { onclick:v.tu }, v.name))),
      g && [h('h3', null, 'Name dieser Gruppe'), neuerName ? h('div', null, namensfeld(g, name => { neuerName = false; if (name !== null) nenne(name); if (dialog.open) male(); }))
        : h('div.name', null, h('span', null, g.name), h('button.rund', { title:'Umbenennen', ariaLabel:'Gruppe umbenennen', onclick:() => { neuerName = true; male(); } }, bildchen(ZEICHEN.stift)))],
      h('h3', null, 'Hell oder dunkel'), aussehenWahl(), h('div.unten', null, h('a.knopf', { href:'./' }, 'Zur Startseite'))].flat().filter(Boolean)); dialog.scrollTop = wo;
  }
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  dialog.onclose = () => { neuerName = false; if (wahl) fertig(wahl.gewaehlt()); };
  return { male:() => { if (!dialog.open || neuerName) return; wahl?.male(); male(); },
    oeffne:() => { wahl = appwahl({ P, oeffne:fertig, jetzt:{ ids:apps.ids(), themen:apps.themen() }, fehler }); neuerName = false; male(); dialog.showModal(); dialog.scrollTop = 0; } };
}
