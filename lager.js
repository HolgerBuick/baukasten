// „Meine Bausteine“: zeichnet die Grundplatten und nimmt Tipper entgegen. Was wo steht, rechnet platten.js aus.
import { h } from './ansicht.js';
import { appwahl } from './wahl.js';
const ZU = 'm6 4.6 6 6 6-6L19.4 6l-6 6 6 6-1.4 1.4-6-6-6 6L4.6 18l6-6-6-6z', PFEIL = 'm9 5 7 7-7 7-1.5-1.5L13 12 7.5 6.5z', MEHR = 'M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z';
const GRAU = '#5d6472', gross = t => t.charAt(0).toUpperCase() + t.slice(1), und = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l.at(-1);

/** apps: {ids(), themen(), wechsle(ids, mit), keine()}: Oben wählt man nur Apps, der Rest liegt zugeklappt in der Werkstatt. Beim Schließen gilt, was gewählt ist.
    Ohne apps gibt es nur die Werkstatt.
    Bekommt die Rechnung (platten), die Auswahl (teile), die Module dazu und die Wege, etwas zu ändern (dazu, tausche). */
export function lager(dialog, { platten:P, teile, kaputt, modulVon, dazu, tausche, sag, bildchen, anfang, imWechsel, apps, gleiche }) {
  let frage = null, offen = null, neu = false, werkstatt = false, wahl = null; const klapp = new Map(), name = t => P.k(t)?.name ?? modulVon(t)?.name ?? t.name ?? 'Baustein';
  const knopf = (text, onclick, art = '', mehr = {}) => h('button.knopf' + art, { onclick, ...mehr }, text);
  const tu = f => (...x) => { offen = null; frage = null; f(...x); male(); };
  const nimm = tu((...t) => { neu = false; dazu(...t); }), wechsle = tu((weg, her = []) => tausche(weg, her));

  function fehlerVon(m) {
    if (!m) return null; if (m.fehler) return gross(m.fehler); if (m.stoerung) return m.stoerung;
    return m.doppelt.length && !imWechsel() ? `„${m.doppelt.map(p => p.name).join('“, „')}“ gibt es schon von einem anderen Baustein` : null;
  }
  /** Inhalte, die ausdrücklich gewählt sind, aber nur zu dieser Ansicht gehören: Sie gehen mit ihr */
  const nurVon = t => P.mitVon(P.k(t), teile()).filter(id => teile().includes(id) && P.traeger(id, teile()).length < 2);
  /** Die Auswahl der Apps gilt: Bleibt es bei denselben, passiert nichts. mit: ausdrücklich dieser Inhalt */
  function fertig(ids, mit) { wahl = null; dialog.close(); ids.length ? apps.wechsle(ids, mit) : apps.keine(); }
  function beginne() { wahl = apps && appwahl({ P, oeffne:fertig, jetzt:{ ids:apps.ids(), themen:apps.themen() }, fehler:id => fehlerVon(modulVon(id)) }); }
  /** In der Werkstatt gilt jeder Handgriff sofort, darum kommt die Auswahl vorher hinein */
  function insWerk() { const ids = wahl.gewaehlt(); werkstatt = true; if (ids.length) apps.wechsle(ids); male(); dialog.scrollTop = 0; }
  /** Der Streifen unter einer Platte: was das ist und was man damit tun kann */
  const streifen = (...inhalt) => h('div.streifen', null, ...inhalt);
  const auf = key => () => { offen = offen === key ? null : key; male(); dialog.querySelector('.streifen')?.scrollIntoView({ block:'nearest' }); };

  function stein(t, ort) {
    const k = P.k(t), m = modulVon(t), key = `${ort}|${name(t)}`;
    return h('button.klotz' + (fehlerVon(m) ? '.schlecht' : ''), { ariaExpanded:String(offen === key), onclick:auf(key) }, h('b', null, name(t)), h('small', null, fehlerVon(m) ? 'geht gerade nicht' : k?.kurz ?? (m?.eigen ? 'eigener Baustein' : 'fremd, abgeschottet')));
  }
  const leer = (t, nehmen) => h('button.klotz.leer', { ariaLabel:`${name(t)} dazustecken`, onclick:() => nimm(...nehmen) }, h('b', null, '+ ' + name(t)), h('small', null, P.k(t).kurz));
  function steinStreifen(t, ort, bild) {
    if (offen !== `${ort}|${name(t)}`) return null;
    const k = P.k(t), m = modulVon(t), auch = bild.platten.filter(p => p.id !== ort && p.steine.includes(t)).map(p => p.name), schlecht = fehlerVon(m);
    const mit = P.mitVon(k, teile()).map(id => P.k(id)), bleibt = mit.filter(c => !c.ersatz);
    return streifen(h('p', null, h('b', null, name(t)), ' ', k?.text ?? (m?.eigen ? 'Ein eigener Baustein.' : 'Ein Baustein von einer fremden Adresse oder aus einer Datei. Fremd, abgeschottet.')), schlecht && h('p.schlecht', null, schlecht), ort.startsWith('lose') && k && h('p', null, `Braucht einen Inhalt mit ${k.fehlt}.`), auch.length && h('p', null, `Steht auch auf ${und(auch)}.`),
      h('div', null, knopf('Entfernen', () => wechsle([t, ...nurVon(t)]), '', { ariaLabel:name(t) + ' entfernen' }), bleibt.map(c => knopf(`Entfernen, „${c.name}“ behalten`, () => wechsle([t], [c.id])))));
  }

  function inhaltStreifen(id, ort) {
    if (offen !== `${ort}|${name(id)}`) return null;
    const k = P.k(id), los = P.haengen(teile(), [id], kaputt, modulVon), schlecht = fehlerVon(modulVon(id));
    return streifen(h('p', null, h('b', null, k.name), ' ', k.text), schlecht && h('p.schlecht', null, schlecht), los.length && h('p', null, `${und(los.map(name))} ${los.length > 1 ? 'brauchen' : 'braucht'} das und ${los.length > 1 ? 'stehen' : 'steht'} sonst lose da.`),
      h('div', null, los.length ? [knopf('Zusammen entfernen', () => wechsle([id, ...los])), knopf(`Nur „${k.name}“ entfernen`, () => wechsle([id]))] : knopf('Entfernen', () => wechsle([id]), '', { ariaLabel:k.name + ' entfernen' })));
  }

  function platte(p, bild) {
    const zu = klapp.get(p.id) ?? bild.platten.length > 3, key = `${p.id}|`, zahl = p.steine.length;
    const klein = p.eigen ? p.eigen.daten ? 'dein eigener Inhalt' : modulVon(p.eigen).eigen ? 'eigener Baustein' : 'fremd, abgeschottet' : p.wahl.length > 1 ? null : p.fest.map(name).join(', ');
    const chips = zu ? [] : [...p.wahl.length > 1 || p.wahl.some(id => P.vonSelbst(P.k(id))) ? p.wahl.map(id => p.fest.includes(id)
        ? h('button', { ariaExpanded:String(offen === `${p.id}|${name(id)}`), onclick:auf(`${p.id}|${name(id)}`) }, name(id))
        : h('button.leer', { ariaLabel:name(id) + ' dazulegen', onclick:() => nimm(id) }, '+ ' + name(id))) : [],
      ...p.bruecken.map(b => b.drin ? h('button', { ariaExpanded:String(offen === `${p.id}|${name(b.id)}`), onclick:auf(`${p.id}|${name(b.id)}`) }, `↔ ${b.ganz ? 'Verbunden' : 'Wartet auf eine Verbindung'} mit ${und(b.namen)}`) : h('button.leer', { onclick:() => nimm(b.id) }, `↔ Mit ${und(b.namen)} verbinden`))];
    const mit = offen === key ? P.mitPlatte(p, teile(), kaputt, modulVon).weg.filter(t => t !== p.eigen) : [], schlecht = p.fest.concat(p.eigen ?? []).map(modulVon).map(fehlerVon).find(Boolean);
    return h('section.platte', { style:`--s:${p.farbe ?? GRAU}`, ariaLabel:'Platte ' + p.name },
      !zu && h('div.steine', null, p.steine.map(t => stein(t, p.id)), p.dazu.map(id => leer(id, [id]))),
      h('div.boden', null, h('button.titel', { ariaExpanded:String(!zu), onclick:() => { klapp.set(p.id, !zu); offen = null; male(); } }, h('span', null, h('b', null, p.name), p.beispiel && h('span.marke', null, 'Beispiel'), h('small', null, schlecht ?? [zu && (zahl === 1 ? '1 Stein' : `${zahl} Steine`), klein].filter(Boolean).join(' · ')))),
        h('button.mehr', { ariaLabel:`Mehr zu ${p.name}`, title:'Mehr', ariaExpanded:String(offen === key), onclick:auf(key) }, bildchen(MEHR)), chips.length > 0 && h('div.inhalte', null, chips)),
      offen === key && streifen(h('p', null, p.eigen?.daten ? 'Die Datei liegt nur in dieser App. Nach dem Entfernen ist sie hier weg.' : p.eigen ? modulVon(p.eigen).eigen ? 'Ein eigener Baustein.' : 'Ein Baustein von einer fremden Adresse oder aus einer Datei. Fremd, abgeschottet.' : p.fest.map(id => P.k(id).text).join(' ')), mit.length > 0 && h('p', null, `Beim Entfernen ${mit.length > 1 ? 'gehen' : 'geht'} mit: ${und(mit.map(name))}.`),
        h('div', null, p.fest.concat(p.eigen ?? []).map(modulVon).filter(gleiche.gibt).map(m => knopf('Mit anderen Inhalten vergleichen', () => gleiche.oeffne(m))), knopf('Platte entfernen', () => { const m = P.mitPlatte(p, teile(), kaputt, modulVon); wechsle(m.weg, m.her); }, '', { ariaLabel:`Platte ${p.name} entfernen` }))),
      !zu && p.steine.map(t => steinStreifen(t, p.id, bild)), !zu && [...p.wahl, ...p.bruecken.map(b => b.id)].map(id => inhaltStreifen(id, p.id)));
  }

  function lose(l, i, bild, oeffne) {
    const farbe = P.platten.find(p => p.id === P.k(l.vorschlaege[0])?.platte)?.farbe;
    return h('section.platte.lose', { style:`--s:${P.k(l.steine[0])?.allgemein ? GRAU : farbe ?? GRAU}`, ariaLabel:'Steht noch lose' }, h('div.steine', null, l.steine.map(t => stein(t, 'lose' + i))),
      h('div.boden', null, h('b', null, l.fehlt ? `Hier fehlt ein Inhalt mit ${l.fehlt}` : bild.platten.length ? 'Dazu passt noch kein Inhalt' : 'Hier fehlt noch ein Inhalt'), h('div.wahl', null, l.vorschlaege.map((id, n) => knopf(`${name(id)} einlegen`, () => nimm(id), n ? '' : '.haupt')), knopf('Eigene Datei', oeffne))),
      l.steine.map(t => steinStreifen(t, 'lose' + i, bild)));
  }

  /** Eine Platte, die man noch nehmen kann: ganz mit einem Tipp auf die Platte, oder nur einen Stein */
  const weitere = p => h('section.platte.moeglich', { style:`--s:${p.farbe}`, ariaLabel:`Platte ${p.name}, noch nicht dabei` }, p.steine.length > 0 && h('div.steine', null, p.steine.map(s => leer(s.id, s.nimm))),
    h('button.boden', { ariaLabel:`Platte ${p.name} nehmen`, onclick:() => nimm(...p.alles) }, h('span', null, h('b', null, '+ ' + p.name), p.beispiel && h('span.marke', null, 'Beispiel'), h('small', null, p.inhalte.length > 1 && p.steine.length ? 'alles zusammen nehmen' : p.inhalte[0].text))));

  function male() {
    const wo = dialog.scrollTop, bild = P.bild(teile(), kaputt, modulVon), url = dialog.querySelector('input[type=url]')?.value ?? '', nichts = !bild.platten.length, zeigNeu = neu || nichts;
    const datei = h('input', { type:'file', accept:'.json,.html,.htm', hidden:true, onchange:async e => { const f = e.target.files[0]; if (!f) return; const text = await f.text();
      if (/\.html?$/i.test(f.name)) return nimm({ inhalt:text, name:f.name.replace(/\.html?$/i, '') });
      let d; try { d = JSON.parse(text); } catch { return sag('Die Datei ist kein gültiges JSON'); } if (!Array.isArray(d?.dinge ?? d?.verbindungen)) return sag('In der Datei stehen keine Dinge'); nimm({ daten:d, name:String(d.name ?? f.name) }); } });
    // Eigenes, das sich noch nicht oder gar nicht gemeldet hat, steht auf keiner Platte
    const stumm = teile().filter(t => typeof t !== 'string' && !bild.platten.some(p => p.eigen === t || p.steine.includes(t)) && !bild.lose.some(l => l.steine.includes(t)));
    dialog.replaceChildren(...[
      h('div.kopf', null, h('h2', null, 'Meine Bausteine'), h('button.rund', { onclick:() => dialog.close(), ariaLabel:'Schließen' }, bildchen(ZU))),
      ...apps && !werkstatt ? [h('div.auswahl', null, wahl.teile), h('button.knopf.neu', { id:'werk', onclick:insWerk }, 'Werkstatt: jeden Baustein einzeln'), h('div.unten', null, anfang() && knopf('Alles wie am Anfang', anfang()))] : [apps && apps.ids().length > 0 && h('button.knopf', { id:'zurAuswahl', onclick:() => { werkstatt = false; beginne(); male(); dialog.scrollTop = 0; } }, '‹ Apps auswählen'), h('p.unter', null, 'Unten der Inhalt, oben die Ansichten dazu.'),
      frage && h('div.frage', null, h('p', null, h('b', null, `Baustein von ${frage.host} laden?`)), h('p', null, 'Er kommt von einer fremden Adresse und läuft abgeschottet. Er kann aber alles lesen, was in dieser App steckt, und es weitergeben. Lade ihn nur, wenn du der Adresse vertraust.'),
        h('div', null, knopf('Laden', () => nimm({ adresse:frage.href }), '.haupt'), knopf('Nicht laden', () => { frage = null; male(); }))),
      stumm.length && h('ul', null, stumm.map(t => { const f = fehlerVon(modulVon(t)); return h('li', null, h('div', null, name(t), h('small' + (f ? '.schlecht' : ''), null, f ?? 'Wird geladen …')), knopf('Entfernen', () => wechsle([t]), '', { ariaLabel:name(t) + ' entfernen' })); })),
      bild.platten.map(p => platte(p, bild)), bild.lose.map((l, i) => lose(l, i, bild, () => datei.click())),
      !nichts && h('button.knopf.neu', { ariaExpanded:String(neu), onclick:() => { neu = !neu; male(); if (neu) dialog.querySelector('#neu').scrollIntoView({ block:'start' }); } }, neu ? 'Weniger zeigen' : '+ Neuer Inhalt'),
      zeigNeu && h('div', { id:'neu' }, bild.weitere.length > 0 && h('p.unter', null, 'Tippe auf eine Platte, dann kommt alles dazu. Oder nimm nur einen Stein.'), bild.weitere.map(weitere),
        h('section', null, h('h3', null, 'Eigenes'), knopf('Datei öffnen', () => datei.click())),
        h('section', null, h('h3', null, 'Von einer Adresse'), h('form', { onsubmit:e => { e.preventDefault(); let u; try { u = new URL(e.target.elements[0].value.trim()); } catch {} if (!u || !/^https?:$/.test(u.protocol)) return sag('Das ist keine gültige Adresse'); e.target.reset(); if (u.origin === location.origin) nimm({ adresse:u.href }); else { frage = u; male(); dialog.scrollTop = 0; } } }, h('input', { type:'url', placeholder:'https://…', ariaLabel:'Adresse des Bausteins', value:url }), h('button.knopf', null, 'Prüfen')))),
      h('div.unten', null, datei, anfang() && knopf('Alles wie am Anfang', anfang()))],
    ].flat().filter(Boolean)); dialog.scrollTop = wo;
  }
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  dialog.onclose = () => { if (wahl && !werkstatt) fertig(wahl.gewaehlt()); };
  return { male:() => { if (dialog.open) { wahl?.male(); male(); } }, oeffne:() => { frage = offen = null; neu = werkstatt = false; beginne(); male(); dialog.showModal(); dialog.scrollTop = 0; } };
}
