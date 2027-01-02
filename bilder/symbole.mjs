// Die Symbole der Console und aller Apps: hier gezeichnet, nirgends sonst. `node bilder/symbole.mjs` schreibt
// bilder/symbole/<kennung>.svg und daraus alle PNG, auch in die Ordner der Apps nebenan (../humanmed usw.).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const HIER = new URL('..', import.meta.url).pathname, neben = p => HIER + '../' + p;

const stops = s => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
const lin = (id, s, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`;
const rad = (id, s, cx = .5, cy = .5, r = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`;
const r = (x, y, w, h, rx, fill, mehr = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${mehr}/>`;
const c = (x, y, rr, fill, mehr = '') => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${fill}" ${mehr}/>`;
const p = (d, fill = 'none', mehr = '') => `<path d="${d}" fill="${fill}" ${mehr}/>`;
const strich = (d, farbe, w, mehr = '') => p(d, 'none', `stroke="${farbe}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${mehr}`);
const spiegel = s => s + `<g transform="matrix(-1 0 0 1 500 0)">${s}</g>`;
const schatten = (id, dy, blur, a, farbe = '#000') => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${blur}" flood-color="${farbe}" flood-opacity="${a}"/></filter>`;
const leuchten = (id, blur) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="${blur}"/></filter>`;

// Welt für die Kugel: echte Küsten, einmal gerechnet und hier abgelegt (neu: die Datei löschen)
const WELT = `${HIER}bilder/symbole/welt.json`;
async function welt(seite) {
  if (existsSync(WELT)) return;
  await seite.setContent('<body>'); await seite.addScriptTag({ path:neben('radiotimemachine/lib/d3-geo.min.js') });
  const w = JSON.parse(readFileSync(neben('radiotimemachine/world.json'), 'utf8'));
  writeFileSync(WELT, JSON.stringify(await seite.evaluate(w => {
    const pfad = d3.geoPath(d3.geoOrthographic().translate([248, 248]).scale(178).rotate([38, -24]).clipAngle(90).precision(.3));
    return { land:pfad(w.land), netz:pfad(d3.geoGraticule().step([30, 30])()) };
  }, w)));
}

// Jedes Symbol: grund (füllt die ganze Fläche), bild (Zeichnung in 500 × 500), rand (Lichtkante)
const SYMBOLE = {
  console:() => {
    const feld = x => r(x, 134, 86, 144, 14, 'url(#feld)', 'filter="url(#s)"') + r(x + 1.5, 135.5, 83, 141, 13, 'none', 'stroke="#8ea6c4" stroke-opacity=".35" stroke-width="2"') +
      c(x + 18, 150, 6, '#1b2a3e') + c(x + 68, 150, 6, '#1b2a3e') + r(x + 30, 262, 26, 16, 4, '#16273c') + r(x + 33, 265, 20, 6, 3, '#8ff3ff');
    const draht = 'M129 272V346Q129 372 156 372H222 M247 272V346 M366 272V346Q366 372 339 372H274 M168 206H206 M286 206H324';
    return {
      grund:['#3a4d69', '#141f30'], kante:'#7f96b8',
      defs:lin('feld', [[0, '#5a7190'], [1, '#2c3f5a']]) + lin('mulde', [[0, '#0a111d'], [1, '#17263b']]) + schatten('s', 8, 7, .55) + leuchten('g', 7),
      bild:r(44, 74, 408, 352, 56, '#1f2d43', 'filter="url(#s)" stroke="#5d7493" stroke-opacity=".45" stroke-width="3"') +
        r(68, 96, 360, 222, 34, 'url(#mulde)') + [188, 204, 220].map(y => r(46, y, 40, 8, 4, '#57708f') + r(414, y, 40, 8, 4, '#57708f')).join('') +
        strich('M62 336V398Q62 418 86 418H128 M434 336V398Q434 418 410 418H368', '#0c1524', 7) +
        feld(86) + feld(204) + feld(322) +
        strich(draht, '#19d3f5', 13, 'filter="url(#g)" opacity=".8"') + strich(draht, '#35d6f2', 7) + strich(draht, '#d4fbff', 2.5) +
        r(220, 346, 56, 54, 12, 'url(#feld)', 'filter="url(#s)" stroke="#8ea6c4" stroke-opacity=".4" stroke-width="2"') +
        c(248, 374, 16, '#19d3f5', 'filter="url(#g)"') + c(248, 374, 13, '#7eeeff') + c(248, 374, 5, '#0c3a55') +
        [168, 206, 286, 324].map(x => c(x, 206, 5, '#d4fbff')).join(''),
    };
  },

  humanmed:() => {
    const huelle = 'M249 42C225 42 212 60 212 86C212 92 207 92 209 101C210 109 215 112 218 112C222 127 228 135 231 139C231 152 229 160 222 164C200 174 176 172 154 184C137 194 132 212 128 236C124 260 122 278 114 296C104 320 96 352 90 386C80 396 70 410 68 424C74 422 82 412 88 410C84 428 76 446 72 460C78 464 82 458 88 446C86 458 84 468 90 468C96 468 98 456 102 446C102 458 104 466 110 464C114 462 114 450 116 440C120 448 124 450 126 444C126 430 126 412 122 400C134 372 148 344 160 320C170 300 172 282 176 262C182 290 186 312 184 330C180 352 168 372 168 398C166 430 168 452 168 478H332C332 452 334 430 332 398C332 372 320 352 316 330C314 312 318 290 324 262C328 282 330 300 340 320C352 344 366 372 378 400C374 412 374 430 374 444C376 450 380 448 384 440C386 450 386 462 390 464C396 466 398 458 398 446C402 456 404 468 410 468C416 468 414 458 412 446C418 458 422 464 428 460C424 446 416 428 412 410C418 412 426 422 432 424C430 410 420 396 410 386C404 352 396 320 386 296C378 278 376 260 372 236C368 212 363 194 346 184C324 172 300 174 278 164C271 160 269 152 269 139C272 135 278 127 282 112C285 112 290 109 291 101C293 92 288 92 288 86C288 60 273 42 249 42Z';
    let rippen = '';
    for (let i = 0; i < 9; i++) { const y = 186 + i * 12.5, b = 50 + Math.sin((i + 1) / 10 * Math.PI) * 24 - (i > 6 ? (i - 6) * 3 : 0);
      rippen += `M244 ${y + 2}C${244 - b * .55} ${y - 10} ${244 - b} ${y + 2} ${244 - b} ${y + 15}C${244 - b} ${y + 24} ${244 - b * .6} ${y + 26} ${244 - b * .35} ${y + 24}`; }
    const arm = 'M198 182C178 184 160 190 152 204C146 224 142 256 134 282C128 302 116 318 110 344C104 362 100 376 96 392M160 200C150 232 146 270 132 300C124 322 118 352 108 390M134 282C134 300 126 330 118 352';
    const hand = 'M96 392C92 406 82 414 74 422M100 394C94 414 84 440 80 456M104 396C100 418 94 446 92 462M108 396C108 416 106 440 108 458M112 394C116 408 120 424 122 440';
    return {
      grund:['#ffffff', '#e9eef4'], kante:'#ffffff', hell:true,
      defs:lin('haut', [[0, '#eef3f8'], [1, '#dbe5ef']]),
      bild:p(huelle, 'url(#haut)', 'stroke="#2f4f75" stroke-width="3.5" stroke-linejoin="round"') +
        // Schädel, Wirbelsäule, Rippen, Becken
        strich('M222 82C222 62 232 52 249 52C266 52 278 62 278 82C278 96 272 100 271 108C268 124 260 132 249 132C238 132 230 124 227 108C226 100 222 96 222 82Z', '#8ea3bd', 3) +
        spiegel(c(236, 92, 8, '#b9c9da') + strich('M227 108C233 118 240 114 242 106M244 122H249', '#8ea3bd', 2.5) + strich(rippen, '#90a5bf', 4.2) +
          strich('M244 172C222 164 196 176 168 186', '#90a5bf', 5) + strich('M246 368C222 340 188 344 186 366C186 388 206 398 222 404C226 420 244 418 247 400M222 404C214 424 208 450 208 476M238 414C232 436 228 456 226 476', '#90a5bf', 4) +
          strich('M156 196C150 232 142 262 134 284C124 316 108 350 100 386', '#aebed1', 4) + strich(hand, '#8ea3bd', 3)) +
        p('M249 134V372', 'none', 'stroke="#90a5bf" stroke-width="9" stroke-dasharray="7 5"') +
        // Venen und Adern
        spiegel(strich(arm, '#5a77a8', 3.5, 'transform="translate(5 2)"')) + spiegel(strich(arm, '#b23b4c', 5)) +
        strich('M240 112C238 140 234 160 236 184C238 200 244 206 244 214M262 112C262 140 264 156 258 176', '#5a77a8', 4) +
        strich('M238 112C236 138 238 160 244 182', '#b23b4c', 4) +
        strich('M250 214V366M250 312C234 312 224 326 214 330M250 318C266 318 276 330 286 334M250 366C236 390 224 400 220 424C216 446 214 460 214 478M250 366C264 390 276 400 280 424C284 446 286 460 286 478', '#b23b4c', 7.5) +
        strich('M258 250V368C268 392 284 404 288 428C292 450 294 462 294 478M258 368C244 392 232 404 228 428C224 448 222 462 222 478', '#4f6fa6', 4.5) +
        p('M238 188C244 176 262 176 268 188C276 184 286 196 282 214C280 236 268 254 260 260C244 254 230 236 232 214C232 200 234 192 238 188Z', '#a82c3c') +
        strich('M244 196C254 204 258 224 258 246M266 196C262 206 264 214 272 222', '#d56a76', 3),
    };
  },

  globus:() => {
    const w = JSON.parse(readFileSync(WELT, 'utf8')), ring = 'M392 98C432 92 460 110 446 150C424 212 340 290 240 338C152 380 66 410 46 378C34 358 46 340 66 326';
    let ticks = ''; const t = (x1, y1, x2, y2) => `M${x1} ${y1}L${x2} ${y2}`;
    for (let i = 0; i <= 17; i++) { const u = i / 17; ticks += t(382 + u * 66, 92 + Math.sin(u * 1.5) * 46 + u * 62, 392 + u * 68, 80 + Math.sin(u * 1.6) * 44 + u * 62); }
    for (let i = 0; i <= 26; i++) { const u = i / 26, x = 326 - u * 262, y = 302 + u * 96 - Math.sin(u * Math.PI) * -14; ticks += t(x, y + 8, x + 6, y + 8 + (i % 4 ? 11 : 19)); }
    return {
      grund:['#123e68', '#04152c'], kante:'#3f86b4',
      defs:rad('meer', [[0, '#3f7ca6'], [.6, '#1d4f7d'], [1, '#0b2c52']], .36, .3, .75) + rad('glanz', [[0, '#fff', .35], [1, '#fff', 0]], .32, .2, .45) +
        lin('gold', [[0, '#9b7434'], [.5, '#ffe7ab'], [1, '#c99a4c']], 0, 1, 1, 0) + leuchten('g', 9) + schatten('s', 12, 12, .5),
      bild:c(248, 248, 179, 'url(#meer)', 'filter="url(#s)"') + p(w.land, '#a9cbdc', 'opacity=".93"') + p(w.netz, 'none', 'stroke="#bfe2f5" stroke-opacity=".28" stroke-width="1.6"') +
        c(248, 248, 179, 'url(#glanz)') + c(248, 248, 179, 'none', 'stroke="#8ccbea" stroke-opacity=".75" stroke-width="3"') +
        strich(ring, '#ffcf6e', 9, 'filter="url(#g)" opacity=".55"') + strich(ring, 'url(#gold)', 5.5) + strich(ticks, '#d9b06a', 2.4) +
        c(343, 282, 30, '#ffc85a', 'filter="url(#g)"') + c(343, 282, 18, '#ffe3a0') + c(338, 277, 7, '#fff6da'),
    };
  },

  sternwarte:() => {
    const sterne = [[66, 70], [104, 46], [140, 98], [384, 62], [430, 96], [452, 150], [52, 176], [78, 128], [404, 204], [446, 262], [60, 282], [350, 40], [180, 40], [436, 330], [56, 374], [130, 150], [370, 118]];
    let speichen = ''; for (let a = -180; a <= 0; a += 22.5) { const k = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); speichen += `M${248 + k * 118} ${248 + s * 118}L${248 + k * 210} ${248 + s * 210}`; }
    return {
      grund:['#171b46', '#4b2a63'], kante:'#9c8ac6',
      defs:lin('kuppel', [[0, '#8f9ab5'], [.3, '#ffffff'], [.62, '#dfe4ef'], [1, '#737f9d']], 0, 0, 1, 0) + lin('turm', [[0, '#8c97b2'], [.3, '#eef1f8'], [1, '#79849f']], 0, 0, 1, 0) +
        lin('rohr', [[0, '#fff'], [.45, '#c4ccdc'], [1, '#5f6c8a']]) + lin('strahl', [[0, '#ffc766', .1], [1, '#fff1c4']]) + rad('linse', [[0, '#bfe9ff'], [.5, '#3f86cf'], [1, '#0c2a5c']], .38, .34, .65) +
        rad('schein', [[0, '#ffd98a', .9], [1, '#ffd98a', 0]]) + schatten('s', 10, 9, .5) + leuchten('g', 7),
      bild:sterne.map(([x, y], i) => c(x, y, i % 3 ? 2 : 3.4, '#e8e4ff', 'opacity=".8"')).join('') +
        `<g fill="none" stroke="#b9b4e8" stroke-opacity=".32" stroke-width="2">${c(248, 248, 196, 'none')}${c(248, 248, 160, 'none')}<path d="${speichen}M32 248H96M400 248H464"/></g>` +
        p('M8 434C120 414 376 414 492 434V500H8Z', '#110d28') +
        strich('M246 4V168', '#ffb84a', 16, 'filter="url(#g)" opacity=".7"') + strich('M246 4V168', 'url(#strahl)', 6) +
        `<g filter="url(#s)">` + p('M106 344C106 232 166 158 248 158C330 158 388 232 388 344Z', 'url(#kuppel)') +
        p('M226 162C252 152 290 164 306 190C322 222 324 270 324 322H272C272 248 258 186 226 162Z', '#232b4d') +
        strich('M212 166C248 176 270 230 270 320', '#f4f6fb', 11) + strich('M240 159C292 176 322 240 324 320', '#aab4cc', 9) +
        strich('M150 214C130 246 122 290 122 336M196 172C170 210 160 266 160 336M358 226C368 256 372 292 372 336', '#8d98b4', 2.5) +
        r(100, 372, 290, 62, 6, 'url(#turm)') + r(98, 334, 294, 26, 10, 'url(#turm)') + r(98, 358, 294, 18, 4, '#aab3c9') +
        strich('M146 378V434M200 378V434M292 378V434M346 378V434', '#77829e', 2.5) + r(308, 378, 44, 56, 4, '#8b96b0') + r(316, 388, 28, 46, 2, '#323b5c') + `</g>` +
        `<g transform="rotate(-37 325 232)" filter="url(#s)">${r(262, 208, 132, 48, 10, 'url(#rohr)')}${r(330, 204, 12, 56, 4, '#6c7896')}${r(384, 202, 32, 60, 10, 'url(#rohr)')}</g>` +
        c(384, 185, 17, 'url(#linse)', 'stroke="#dfe6f4" stroke-width="5"') + c(306, 268, 15, '#3b4668', 'stroke="#aab4cc" stroke-width="5"') +
        c(246, 168, 34, 'url(#schein)'),
    };
  },

  bibliothek:() => {
    const seite = 'M250 156C226 122 180 102 120 102V368C178 366 222 374 250 394Z';
    return {
      grund:['#2557b0', '#0a1e57'], kante:'#6f9be6',
      defs:lin('li', [[0, '#ffffff'], [.75, '#eceff5'], [1, '#b9c2d6']], 0, 0, 1, 0) + lin('re', [[0, '#b9c2d6'], [.22, '#f4f6fa'], [1, '#ffffff']], 0, 0, 1, 0) +
        lin('deckel', [[0, '#4d7ac8'], [1, '#1d3f88']]) + schatten('s', 16, 14, .55),
      bild:`<g filter="url(#s)">` + r(58, 156, 384, 228, 22, 'url(#deckel)') + r(70, 168, 360, 204, 14, '#14326f') +
        p('M222 382Q250 414 278 382Z', '#3b67b4') +
        p('M250 180C214 138 154 130 88 132V366C160 362 216 372 250 396C284 372 340 362 412 366V132C346 130 286 138 250 180Z', '#cfd6e6') +
        p('M250 174C216 134 162 120 104 122V354C168 350 220 366 250 394C280 366 332 350 396 354V122C338 120 284 134 250 174Z', '#e4e8f2') +
        p(seite, 'url(#li)') + p(seite, 'url(#re)', 'transform="matrix(-1 0 0 1 500 0)"') +
        spiegel(strich('M106 340C170 338 222 356 248 382', '#aab4cc', 3)) + strich('M250 158V392', '#8793ae', 3) + `</g>`,
    };
  },

  lernen:() => {
    const karte = (x, y, w, h, dreh, a) => `<g transform="rotate(${dreh} ${x + w / 2} ${y + h / 2})" filter="url(#s)">${r(x, y, w, h, 24, 'url(#blass)', `opacity="${a}"`)}${r(x + 28, y + 26, 130, 18, 9, '#3f9a9a', 'opacity=".45"')}</g>`;
    return {
      grund:['#2ab0a8', '#075e64'], kante:'#7fe6dc',
      defs:lin('blass', [[0, '#e8f6f6'], [1, '#a9d3d6']]) + lin('weiss', [[0, '#ffffff'], [1, '#e6eef1']]) + schatten('s', 10, 11, .4, '#022f34'),
      bild:karte(132, 106, 298, 200, 14, .72) + karte(96, 144, 302, 204, 7, .88) +
        r(60, 192, 306, 202, 28, 'url(#weiss)', 'filter="url(#s)"') +
        r(90, 220, 136, 26, 13, '#2c8c8c') + strich('M232 243H334', '#b4c9ce', 5) + strich('M96 278H272M96 302H234M96 326H232M96 350H186', '#8fb0b8', 9) +
        strich('M281 330A27 27 0 0 1 328 320M329 340A27 27 0 0 1 282 350', '#1f7f80', 7.5) + strich('M330 303V322H311M280 367V348H299', '#1f7f80', 7.5),
    };
  },

  radio:() => {
    let skala = ''; for (let x = 604; x <= 886; x += 6) { const gross = (x - 604) % 48 === 0; skala += `M${x / 1} ${gross ? 697 : 704}V${gross ? 725 : 718}`; }
    skala = skala.replace(/M(\d+) (\d+)V(\d+)/g, (_, x, a, b) => `M${x - 500} ${a - 500}V${b - 500}`);
    const knopf = (x, y, rr) => c(x, y, rr + 4, '#6d4526') + c(x, y, rr, 'url(#messing)') + c(x - rr * .25, y - rr * .3, rr * .35, '#fff0d8', 'opacity=".55"');
    return {
      grund:['#f3bd8b', '#a55f37'], kante:'#ffd9b4',
      defs:lin('holz', [[0, '#f0c99c'], [.5, '#d49a68'], [1, '#a86c40']]) + lin('messing', [[0, '#fbe3bd'], [.5, '#c89462'], [1, '#7f5230']], 0, 0, 1, 1) +
        lin('fenster', [[0, '#26120a'], [1, '#4a2a18']]) + lin('stab', [[0, '#fff0da'], [1, '#9b6c46']]) + schatten('s', 14, 12, .45, '#4a2108') + leuchten('g', 5),
      bild:`<g filter="url(#s)">` + strich('M116 142L380 68', '#8a5a36', 12) + strich('M116 140L380 66', 'url(#stab)', 7) + strich('M116 140L286 92', 'url(#stab)', 14) + c(383, 66, 11, 'url(#messing)') +
        r(102, 134, 28, 30, 7, 'url(#messing)') + r(315, 142, 34, 22, 5, 'url(#messing)') + r(360, 142, 36, 22, 5, 'url(#messing)') +
        r(426, 196, 26, 66, 7, 'url(#messing)') + r(96, 398, 36, 22, 5, '#6d4526') + r(358, 398, 36, 22, 5, '#6d4526') +
        r(62, 156, 370, 250, 34, 'url(#holz)') + r(68, 162, 358, 238, 29, 'none', 'stroke="#ffe3c2" stroke-opacity=".55" stroke-width="3"') + `</g>` +
        r(80, 174, 330, 76, 12, '#f2cfa4') + r(85, 179, 320, 66, 8, 'url(#fenster)') +
        strich(skala, '#e8b980', 2.5) + strich('M268 184V240', '#ff9a3c', 12, 'filter="url(#g)" opacity=".8"') + strich('M268 184V240', '#ffc06a', 4.5) +
        [272, 289, 306, 323, 340, 357, 374].map(y => r(86, y, 152, 8, 4, '#4f2b16') + r(88, y + 8, 148, 2.5, 1, '#ffe0bc', 'opacity=".5"')).join('') +
        knopf(272, 286, 12) + knopf(272, 362, 12) + c(271, 329, 5, '#6d4526') +
        [-150, -110, -70, -30, 10, 50].map(a => c(355 + Math.cos(a * Math.PI / 180) * 54, 326 + Math.sin(a * Math.PI / 180) * 54, 3, '#5c3418')).join('') +
        c(355, 331, 45, '#5c3418', 'opacity=".45"') + knopf(355, 326, 40) + c(355, 326, 27, 'url(#messing)', 'stroke="#8a5a36" stroke-width="2"'),
    };
  },

  fernseher:() => ({
    grund:['#2c394b', '#0f151f'], kante:'#6d839f',
    defs:lin('rahmen', [[0, '#3c4a5e'], [1, '#141b27']]) + lin('bild', [[0, '#47718f'], [.45, '#213f57'], [1, '#0e1c2c']], 0, 0, .7, 1) + lin('licht', [[0, '#5ab7e0', 0], [1, '#5ab7e0', .75]], 0, 0, 1, 0) + schatten('s', 14, 13, .6) + leuchten('g', 6),
    bild:`<g filter="url(#s)">` + p('M214 360H280L284 392H210Z', '#1c2533') + r(152, 388, 190, 20, 8, 'url(#rahmen)') + r(60, 102, 376, 260, 16, 'url(#rahmen)') + `</g>` +
      r(61.5, 103.5, 373, 257, 15, 'none', 'stroke="#7e93ad" stroke-opacity=".55" stroke-width="2.5"') +
      r(74, 116, 348, 212, 5, 'url(#bild)') + p('M76 118H278L170 326H76Z', '#fff', 'opacity=".07"') + r(360, 122, 60, 204, 0, 'url(#licht)', 'opacity=".5"') + strich('M80 326H418', '#6fd0f5', 3, 'opacity=".55"') +
      r(228, 341, 38, 6, 3, '#67788f') + c(356, 344, 3, '#1f8f5a') + c(378, 344, 3, '#27a565') + c(402, 344, 9, '#3dff8f', 'filter="url(#g)"') + c(402, 344, 5.5, '#a6ffc9'),
  }),

  chemie:() => {
    const kugel = (x, y, rr, id) => c(x, y, rr, `url(#${id})`, 'filter="url(#s)"') + `<ellipse cx="${x - rr * .32}" cy="${y - rr * .45}" rx="${rr * .3}" ry="${rr * .2}" fill="#fff" opacity=".8" transform="rotate(-32 ${x - rr * .32} ${y - rr * .45})"/>`;
    const bond = d => strich(d, '#5f6d80', 21) + strich(d, '#b7c2d0', 15) + strich(d, '#f4f7fa', 5);
    const k = (id, a, b, d) => rad(id, [[0, a], [.55, b], [1, d]], .36, .3, .75);
    return {
      grund:['#ffffff', '#e8ecf2'], kante:'#ffffff', hell:true,
      defs:k('rot', '#ff8a94', '#cf1f37', '#6d0a18') + k('blau', '#6fb7ee', '#1c5aa8', '#0a2251') + k('gruen', '#62e39b', '#11904f', '#044022') + k('mitte', '#93a6ea', '#394492', '#161646') + schatten('s', 14, 11, .3, '#1b2a44'),
      bild:`<g filter="url(#s)">${bond('M250 268L312 126')}${bond('M250 268L118 332')}${bond('M250 268L370 368')}</g>` +
        kugel(312, 126, 47, 'rot') + kugel(118, 334, 47, 'blau') + kugel(370, 368, 47, 'gruen') + kugel(252, 268, 56, 'mitte'),
    };
  },

  pathways:() => {
    const w = 'M250 124V190Q250 214 226 214H150Q126 214 126 238V300M250 190Q250 214 274 214H350Q374 214 374 238V300M126 372Q126 400 154 400H196M374 372Q374 400 346 400H304';
    const k = (x, y, f) => r(x - 66, y - 40, 132, 80, 22, `url(#${f})`, 'stroke="#fff" stroke-opacity=".55" stroke-width="4"');
    return {
      grund:['#3a4fa8', '#141a44'], kante:'#9db4ff',
      defs:lin('rot', [[0, '#ff9aa6'], [1, '#c92a44']]) + lin('blau', [[0, '#8fcdff'], [1, '#2463b8']]) + lin('tuerkis', [[0, '#a8fff4'], [1, '#17a797']]) + schatten('s', 12, 10, .35, '#05081c'),
      bild:`<g filter="url(#s)">${strich(w, '#0b1030', 30)}${strich(w, '#cfe0ff', 15)}${k(250, 110, 'tuerkis')}${k(126, 336, 'blau')}${k(374, 336, 'rot')}<circle cx="250" cy="400" r="46" fill="url(#tuerkis)" stroke="#fff" stroke-opacity=".55" stroke-width="4"/></g>`,
    };
  },

  koran:() => {
    const seite = d => `<path d="${d}" fill="url(#blatt)" stroke="#0a3f35" stroke-width="6" stroke-linejoin="round"/>`;
    const zeilen = [172, 204, 236, 268].map(y => strich(`M108 ${y - 12}Q170 ${y - 30} 226 ${y + 6}M392 ${y - 12}Q330 ${y - 30} 274 ${y + 6}`, '#0f6a58', 9)).join('');
    return {
      grund:['#14806a', '#06291f'], kante:'#7fe0c6',
      defs:lin('blatt', [[0, '#fffaf0'], [1, '#e6d6ab']]) + lin('gold', [[0, '#ffe7a3'], [1, '#b8862c']]) + schatten('s', 14, 12, .4, '#02130e'),
      bild:`<g filter="url(#s)">${strich('M150 420L330 296M350 420L170 296', 'url(#gold)', 28)}${seite('M250 172Q170 96 78 132V308Q170 280 250 348Z')}${seite('M250 172Q330 96 422 132V308Q330 280 250 348Z')}${zeilen}</g>`,
    };
  },

  cubeswap:() => {
    const oben = 'M245 68L403 157L245 243L90 157Z', links = 'M90 157L245 243V427L90 337Z', rechts = 'M403 157V337L245 427V243Z';
    const kanten = 'M245 68L403 157V337L245 427L90 337V157ZM90 157L245 243L403 157M245 243V427';
    return {
      grund:['#7431d0', '#163b86'], kante:'#c98bff',
      defs:lin('o', [[0, '#8ffcff'], [.5, '#7fb8ff'], [1, '#e383ff']], 0, 0, 1, 0) + lin('l', [[0, '#7ad8ff'], [.5, '#b05cf0'], [1, '#5a5ae0']], 0, 0, 1, 1) + lin('re', [[0, '#8f7cf5'], [.5, '#3fb0d8'], [1, '#62f3e6']], 1, 0, 0, 1) + leuchten('g', 8),
      bild:strich('M245 16V68M245 427V482M90 157L52 135M403 157L442 134M90 337L48 360M403 337L444 360', '#bfeaff', 4, 'stroke-dasharray="20 12" opacity=".75"') +
        strich(kanten, '#7ff0ff', 14, 'filter="url(#g)" opacity=".75"') +
        p(oben, 'url(#o)', 'opacity=".85"') + p(links, 'url(#l)', 'opacity=".62"') + p(rechts, 'url(#re)', 'opacity=".68"') +
        p('M245 160L332 210V306L245 354L160 306V210Z', '#d9f6ff', 'opacity=".3"') + p('M245 160L332 210L245 243L160 210Z', '#fff', 'opacity=".2"') +
        strich('M245 160L332 210V306L245 354L160 306V210ZM245 68V243M90 337L160 306M403 337L332 306', '#dff8ff', 2.6, 'stroke-dasharray="14 9" opacity=".7"') +
        strich(kanten, '#e9fdff', 4.5),
    };
  },
};

/** Ein Symbol als SVG. form „rund“: abgerundete Kachel mit Lichtkante (Startseite, Reiter). „voll“: randlos, das Gerät schneidet selbst zu. */
export function svg(id, form = 'rund') {
  const s = SYMBOLE[id](), voll = form === 'voll';
  const defs = lin('grund', [[0, s.grund[0]], [1, s.grund[1]]], 0, 0, .55, 1) + lin('kante', [[0, s.kante, .95], [.5, s.kante, .25], [1, s.kante, .6]], 0, 0, 1, 1) + (s.defs ?? '');
  const flaeche = voll ? r(0, 0, 500, 500, 0, 'url(#grund)') : r(2, 2, 496, 496, 112, 'url(#grund)');
  const rand = voll ? '' : r(10, 10, 480, 480, 104, 'none', 'stroke="url(#kante)" stroke-width="14"') + (s.hell ? r(3, 3, 494, 494, 111, 'none', 'stroke="#c3ccd8" stroke-width="2.5"') : r(3, 3, 494, 494, 111, 'none', 'stroke="#000" stroke-opacity=".35" stroke-width="2.5"'));
  const bild = voll ? `<g transform="translate(40 40) scale(.84)">${s.bild}</g>` : s.bild;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500"><defs>${defs}<clipPath id="k">${voll ? r(0, 0, 500, 500, 0, '#000') : r(2, 2, 496, 496, 112, '#000')}</clipPath></defs>${flaeche}<g clip-path="url(#k)">${bild}</g>${rand}</svg>`;
}

// Wohin welches Bild kommt: [Datei, Größe, Form]
const ZIELE = {
  console:[['baukasten/bilder/icon-192.png', 192], ['baukasten/bilder/icon-512.png', 512], ['baukasten/bilder/icon-rand-512.png', 512, 'voll']],
  humanmed:[['humanmed/icon-192.png', 192, 'voll'], ['humanmed/icon-512.png', 512, 'voll']],
  globus:[['chronoglobe/icon-192.png', 192, 'voll'], ['chronoglobe/icon-512.png', 512, 'voll'], ['chronoglobe/icon.svg']],
  sternwarte:[['sternwarte/bilder/icon-192.png', 192, 'voll'], ['sternwarte/bilder/icon-512.png', 512, 'voll']],
  bibliothek:['icon-192', 'icon-512', 'icon-maskable-512'].map(n => [`colab-knowledge-graph/bibliothek/icons/${n}.png`, n.endsWith('192') ? 192 : 512, n.includes('mask') ? 'voll' : 'rund']),
  lernen:['icon-192', 'icon-512', 'icon-maskable-512'].map(n => [`colab-knowledge-graph/learning-app/icons/${n}.png`, n.endsWith('192') ? 192 : 512, n.includes('mask') ? 'voll' : 'rund']),
  radio:[['radiotimemachine/icon-180.png', 180, 'voll'], ['radiotimemachine/icon-192.png', 192], ['radiotimemachine/icon-512.png', 512], ['radiotimemachine/icon-maskable-512.png', 512, 'voll'], ['radiotimemachine/icon.svg']],
  fernseher:[['fernseher/icon-192.png', 192], ['fernseher/icon-512.png', 512], ['fernseher/icon-maskable-512.png', 512, 'voll'], ['fernseher/icon.svg']],
  chemie:[['chemie/bilder/icon-192.png', 192, 'voll'], ['chemie/bilder/icon-512.png', 512, 'voll']],
  pathways:[['pathways/bilder/icon-192.png', 192, 'voll'], ['pathways/bilder/icon-512.png', 512, 'voll']],
  koran:[['koran-app/icons/icon-192.png', 192, 'voll'], ['koran-app/icons/icon-512.png', 512, 'voll'], ['koran-app/icons/icon-maskable-512.png', 512, 'voll'], ['koran-app/icons/apple-touch-icon.png', 180, 'voll'], ['koran-app/icons/icon.svg']],
  cubeswap:[['cube-swap/icons/icon-192.png', 192], ['cube-swap/icons/icon-512.png', 512], ['cube-swap/icons/icon-maskable-512.png', 512, 'voll'], ['cube-swap/icons/apple-touch-icon.png', 180, 'voll']],
};
// Die Startseite tsoo.de (Repo home) hat eigene Dateinamen; WebP macht Python daraus
const START = { 'baukasten.svg':'console', 'sternwarte.webp':'sternwarte', 'chronoglobe.svg':'globus', 'humanmed.webp':'humanmed', 'anatomie.webp':'lernen', 'bibliothek.webp':'bibliothek', 'radio.webp':'radio', 'fernseher.webp':'fernseher', 'chemie.webp':'chemie', 'cube.webp':'cubeswap', 'pathways.webp':'pathways', 'koran.webp':'koran' };
const KACHEL = { humanmed:'humanmed', globus:'globus', sternwarte:'sternwarte', bibliothek:'bibliothek', lernen:'lernen', radio:'radio', fernseher:'fernseher', chemie:'chemie', pathways:'pathways', koran:'koran', cubeswap:'cubeswap' };

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { chromium } = require('playwright');
  const b = await chromium.launch(), s = await b.newPage();
  await welt(s);
  const png = async (datei, id, px, form) => {
    await s.setViewportSize({ width:px, height:px });
    await s.setContent(`<body style="margin:0">${svg(id, form).replace('<svg ', `<svg width="${px}" height="${px}" style="display:block" `)}`);
    writeFileSync(datei, await s.screenshot({ omitBackground:true }));
  };
  for (const id in SYMBOLE) writeFileSync(`${HIER}bilder/symbole/${id}.svg`, svg(id));
  for (const id in KACHEL) await png(`${HIER}bilder/app-${id}.png`, id, 192, 'rund');
  for (const id in ZIELE) for (const [datei, px, form = 'rund'] of ZIELE[id]) {
    if (!existsSync(neben(datei.split('/')[0]))) { console.log('fehlt nebenan:', datei); continue; }
    if (datei.endsWith('.svg')) writeFileSync(neben(datei), svg(id)); else await png(neben(datei), id, px, form);
  }
  if (existsSync(neben('home/img/icons'))) for (const [datei, id] of Object.entries(START)) {
    const ziel = neben('home/img/icons/' + datei);
    if (datei.endsWith('.svg')) { writeFileSync(ziel, svg(id)); continue; }
    const roh = ziel + '.png'; await png(roh, id, 192, 'rund');
    execFileSync('python3', ['-c', 'import sys,os; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], quality=92, method=6); os.remove(sys.argv[1])', roh, ziel]);
  }
  if (process.argv[2]) {                                     // Übersicht zum Ansehen
    await s.setViewportSize({ width:1500, height:600 });
    await s.setContent(`<body style="margin:0;background:#8d8b88;display:grid;grid-template-columns:repeat(5,300px)">${Object.keys(SYMBOLE).map(id => `<img style="width:300px;height:300px" src="data:image/svg+xml;base64,${Buffer.from(svg(id)).toString('base64')}">`).join('')}`);
    await s.waitForTimeout(300); writeFileSync(process.argv[2], await s.screenshot());
  }
  // Fingerabdruck jeder Datei: tests/bezuege.py sieht damit, ob eine App ein anderes Symbol bekommen hat
  const alle = [...Object.values(ZIELE).flat().map(z => z[0]), ...Object.keys(START).map(d => 'home/img/icons/' + d)];
  writeFileSync(`${HIER}bilder/symbole/stand.json`, JSON.stringify(Object.fromEntries(alle.filter(d => existsSync(neben(d))).sort()
    .map(d => [d, createHash('sha256').update(readFileSync(neben(d))).digest('hex').slice(0, 16)])), null, 1) + '\n');
  await b.close();
}
