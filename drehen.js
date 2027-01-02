// Drehen in allen Apps gleich (VERTRAG.md, „Gemeinsame Bedienung“). Liegt nur in der Console, die Apps laden sie von /baukasten/.
// Ein Finger dreht frei, in jede Richtung ohne Anschlag. Zwei Finger verdrehen kippt, zugleich mit Zoomen und Schieben.
// Wer mit Schwung loslässt, dessen Bild läuft kurz nach.
//
//   hbDrehen.kamera(steuerung)      für Apps mit three.js und OrbitControls: übernimmt das Drehen, Zoom und Schieben bleiben
//   hbDrehen.kugel(blick, …)        für gezeichnete Weltkugeln (d3): blick = {lon, lat, kipp}
//   hbDrehen.verdreht(start)        für Apps mit eigenen Gesten: ab wann zwei Finger verdrehen
(() => {
  const JE = .008;        // Bogenmaß je Bildpunkt
  const NACHLAUF = .75;   // je 60stel Sekunde bleibt so viel vom Schwung
  const AB = .14;         // erst ab diesem Winkel (und 10 Bildpunkten Weg) gilt das Verdrehen, damit bloßes Zoomen nicht wackelt
  const rund = w => w - Math.round(w / (2 * Math.PI)) * 2 * Math.PI;
  const meint = (winkel, abstand) => Math.abs(winkel) > AB && Math.abs(winkel) * abstand / 2 > 10;

  /** Zwei Finger: schritt(a, b) mit zwei {x, y} liefert, um wie viel seit dem letzten Mal gekippt wird (Bogenmaß, im Uhrzeigersinn) */
  function verdreht() {
    let winkel = null, gilt = false;
    return (a, b) => {
      const w = Math.atan2(b.y - a.y, b.x - a.x);
      if (winkel === null) { winkel = w; return 0; }
      const d = rund(w - winkel);
      if (!gilt) { if (meint(d, Math.hypot(b.x - a.x, b.y - a.y))) { gilt = true; winkel = w; } return 0; }
      winkel = w; return d;
    };
  }

  function kamera(steuerung, { element = steuerung.domElement, je = () => JE } = {}) {
    const k = steuerung.object, V = k.position.constructor, Q = k.quaternion.constructor;
    const finger = new Map();
    let zwei = null, lauf = 0, richtet = 0, schwung = { x:0, y:0 }, zuletzt = 0, angefangen = false;
    steuerung.enableRotate = false;

    // die Kamera läuft um das Ziel: q dreht sie und ihr Oben zusammen, darum gibt es keinen Anschlag
    function um(q) {
      k.position.sub(steuerung.target).applyQuaternion(q).add(steuerung.target);
      k.quaternion.premultiply(q);
      k.up.set(0, 1, 0).applyQuaternion(k.quaternion);
    }
    const fertig = () => { steuerung.update(); };
    const achse = (x, y, z) => new V(x, y, z).applyQuaternion(k.quaternion);
    /** rechts, unten: wie weit das Ding dem Finger folgt (Bogenmaß) */
    function dreh(rechts, unten) {
      um(new Q().setFromAxisAngle(achse(0, 1, 0), -rechts));
      um(new Q().setFromAxisAngle(achse(1, 0, 0), -unten));
      fertig();
    }
    /** im Uhrzeigersinn auf dem Bildschirm */
    function roll(w) { um(new Q().setFromAxisAngle(achse(0, 0, 1), w)); fertig(); }
    const halt = () => { cancelAnimationFrame(lauf); cancelAnimationFrame(richtet); lauf = richtet = 0; schwung = { x:0, y:0 }; };
    /** Oben wieder oben, vor einem Sprung von außen (Suche, Liste, Link, Startansicht). ms: weich aufrichten */
    function aufrecht(ms = 0) {
      halt();
      const ziel = new V(0, 1, 0);
      if (!ms) { k.up.copy(ziel); return; }
      const von = k.up.clone(), t0 = performance.now();
      const tu = t => {
        const x = Math.min(1, Math.max(0, (t - t0) / ms)), blick = new V(0, 0, -1).applyQuaternion(k.quaternion);
        const oben = von.clone().lerp(ziel, x * x * (3 - 2 * x));
        if (oben.lengthSq() < .01) oben.copy(achse(1, 0, 0));          // genau auf dem Kopf: über die Seite aufrichten
        if (Math.abs(oben.normalize().dot(blick)) < .999) { k.up.copy(oben); fertig(); }
        richtet = x < 1 ? requestAnimationFrame(tu) : 0;
      };
      richtet = requestAnimationFrame(tu);
    }
    function nachlauf(vorher) {
      let t0 = vorher;
      const tu = t => {
        const dt = Math.min(100, Math.max(0, t - t0)) / 16.7; t0 = t;
        if (!steuerung.enabled || Math.hypot(schwung.x, schwung.y) < 5e-4) { lauf = 0; return; }
        dreh(schwung.x * dt, schwung.y * dt);
        const rest = Math.pow(NACHLAUF, dt); schwung.x *= rest; schwung.y *= rest;
        lauf = requestAnimationFrame(tu);
      };
      lauf = requestAnimationFrame(tu);
    }

    // Wann gedreht wird: Finger, linke Maustaste, Strg (⌘) + Ziehen. Umschalt + Ziehen und die rechte Taste schieben (OrbitControls).
    const strg = e => e.ctrlKey || e.metaKey;
    element.addEventListener('pointerdown', e => {
      if (e.isPrimary) finger.clear();                                  // ging ein Loslassen verloren, zählt neu
      // OrbitControls macht aus Strg + Ziehen ein Schieben; hier dreht es, wie in Google Maps
      if (e.pointerType === 'mouse' && steuerung.mouseButtons) steuerung.mouseButtons.LEFT = strg(e) ? 2 : 0;
      if (e.pointerType === 'mouse' && (e.button !== 0 || e.shiftKey)) return;
      halt(); angefangen = false;
      finger.set(e.pointerId, { x:e.clientX, y:e.clientY });
      zwei = finger.size === 2 ? verdreht() : null;
      if (zwei) zwei(...finger.values());
    }, true);                                                            // vor OrbitControls: es liest mouseButtons beim Drücken
    element.addEventListener('pointermove', e => {
      const f = finger.get(e.pointerId); if (!f) return;
      if (e.pointerType === 'mouse' && !e.buttons) { finger.delete(e.pointerId); return; }
      const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
      if (!steuerung.enabled || !(dx || dy)) return;
      if (!angefangen) { angefangen = true; steuerung.dispatchEvent({ type:'start' }); }
      if (finger.size === 1) {
        const s = je(); dreh(dx * s, dy * s);
        schwung = { x:dx * s, y:dy * s }; zuletzt = e.timeStamp;
      } else if (finger.size === 2 && zwei) {
        schwung = { x:0, y:0 };
        const w = zwei(...finger.values()); if (w) roll(w);
      }
    });
    const los = e => {
      if (!finger.delete(e.pointerId)) return;
      zwei = null;
      if (finger.size) { schwung = { x:0, y:0 }; return; }
      if (e.type === 'pointerup' && e.timeStamp - zuletzt < 80 && steuerung.enabled) nachlauf(performance.now());
      else schwung = { x:0, y:0 };
    };
    element.addEventListener('pointerup', los);
    element.addEventListener('pointercancel', los);
    element.addEventListener('wheel', halt, { passive:true });
    return { dreh, roll, halt, aufrecht };
  }

  // ---------- gezeichnete Weltkugeln (d3.geoOrthographic().rotate([-lon, -lat, kipp])) ----------
  const GRAD = Math.PI / 180;
  const mal = (a, b) => a.map(z => b[0].map((_, j) => z[0] * b[0][j] + z[1] * b[1][j] + z[2] * b[2][j]));
  const umX = w => [[1, 0, 0], [0, Math.cos(w), -Math.sin(w)], [0, Math.sin(w), Math.cos(w)]];
  const umY = w => [[Math.cos(w), 0, -Math.sin(w)], [0, 1, 0], [Math.sin(w), 0, Math.cos(w)]];
  const umZ = w => [[Math.cos(w), -Math.sin(w), 0], [Math.sin(w), Math.cos(w), 0], [0, 0, 1]];
  /** blick: {lon, lat, kipp} in Grad. rechts, unten, roll: wie bei der Kamera, Bogenmaß. Gibt den neuen Blick zurück. */
  function kugel({ lon, lat, kipp = 0 }, rechts = 0, unten = 0, roll = 0) {
    // Achsen wie bei d3: x zum Auge, y nach rechts, z nach oben
    const jetzt = mal(umX(kipp * GRAD), mal(umY(-lat * GRAD), umZ(-lon * GRAD)));
    const zug = mal(umX(-roll), mal(umY(-unten), umZ(rechts)));
    const m = mal(zug, jetzt), hoch = Math.max(-1, Math.min(1, m[0][2]));
    return { lon:Math.atan2(m[0][1], m[0][0]) / GRAD, lat:Math.asin(hoch) / GRAD, kipp:Math.atan2(-m[1][2], m[2][2]) / GRAD };
  }

  window.hbDrehen = { JE, NACHLAUF, AB, meint, verdreht, kamera, kugel };
})();
