(() => {
const THREE = window.THREE;
// Raum 2: Prüfhalle (DIN VDE 0701/0702)
// Geräte kommen über das Förderband auf den Prüfplatz. SuS untersuchen und messen sie,
// füllen das Protokoll aus, speichern es als PDF und entscheiden am Pult:
// grün = besteht (Wichtel packen ins Case), rot = durchgefallen (Katapult durchs Fenster).
//
// Grundriss Prüfhalle: x -27..-2.5, z -19..-3 (Norden = -z). Tür zum Flur bei x = -6.
// Hinter dem Prüfplatz teilt eine Weiche das Band: geradeaus zum Katapult, links ab zu den Wichteln.

const WEST = -27;                          // Westwand mit Anlieferklappe
const OST = -2.5;                          // Ostwand (Druckerseite)
const NORD = -19;                          // Nordwand mit Fenster zur Müllhalde
const BAND_Y = 0.9;                       // Oberkante Förderband
const BAND_TEMPO = 3.5;                   // m/s
const PRUEFPLATZ = { x: -22, z: -15 };
const BAND_ENDE_X = -9;                   // Ende Hauptband (Richtung Katapult)
const WEICHE_X = -12;                     // hier zweigt das Band zu den Wichteln ab
const ZWEIG_ENDE_Z = -16.9;                 // Ende Abzweig (Richtung Wichtel)
const CASE_POS = { x: -12, z: -18.0 };
const WICHTELTUER = { x: -12, z: NORD };   // in der Nordwand neben dem Fenster
const KATAPULT = { x: -7, z: -16.2, y: 1.5 };

function aufbauen(ctx) {
  const R2 = window.LF2.r2;
  const G = ctx.gruppe;
  const mat = (farbe, extra = {}) => new THREE.MeshLambertMaterial({ color: farbe, ...extra });
  const mesh = (geo, farbe, x, y, z, extra) => { const m = new THREE.Mesh(geo, mat(farbe, extra)); m.position.set(x, y, z); G.add(m); return m; };
  const quader = (w, h, d, farbe, x, y, z, extra) => mesh(new THREE.BoxGeometry(w, h, d), farbe, x, y, z, extra);

  // ---------- Zustand ----------
  const zustaende = {};                    // Messzustand je Gerät (nur für diese Sitzung)
  let index = ctx.fortschritt.lesen('r2_index', 0);
  // Zufällige Reihenfolge der Geräte: je Spielstand einmal gewürfelt und gespeichert.
  // Hat jemand schon Geräte geprüft (alter Spielstand ohne Reihenfolge), bleibt die feste Reihenfolge.
  {
    const ids = R2.GERAETE.map(g => g.id);
    let reihe = ctx.fortschritt.lesen('r2_reihenfolge', null);
    // Der Moving Head kommt bei allen als erstes Gerät (Tutorial), der Rest in zufälliger Reihenfolge
    const ERSTES = 'mh';
    const ungueltig = !Array.isArray(reihe) || reihe.length !== ids.length || ids.some(i => !reihe.includes(i));
    if (ungueltig || (index === 0 && reihe[0] !== ERSTES)) {
      reihe = ids.slice();
      if (index === 0) {
        const rest = reihe.filter(i => i !== ERSTES);
        for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
        reihe = [ERSTES, ...rest];
      }
      ctx.fortschritt.schreiben('r2_reihenfolge', reihe);
    }
    R2.GERAETE.sort((a, b) => reihe.indexOf(a.id) - reihe.indexOf(b.id));
  }
  let phase = 'leer';                      // leer | anliefern | bereit | auswertung | fertig
  let aktuell = null;                      // { g, modell }
  let hatMessgeraet = false, hatKlemmbrett = false;
  let wiederholung = null;                 // Index eines schon geprüften Geräts, das noch einmal geprüft wird
  const geraet = () => R2.GERAETE[wiederholung ?? index];
  // Verlauf für das Zertifikat (rein informativ)
  const statistik = ctx.fortschritt.lesen('r2_statistik', { geraete: {}, gruende: {}, debug: 0 });
  function zaehle(id, feld) {
    const s = statistik.geraete[id] ||= { gruen: 0, rot: 0, protokoll: 0, wiederholung: 0 };
    s[feld] = (s[feld] || 0) + 1; ctx.fortschritt.schreiben('r2_statistik', statistik);
  }
  const frei = () => !!geraet() && ctx.fortschritt.lesen('r2_frei_' + geraet().id, false);

  // ---------- kleine Animationshilfe ----------
  const tweens = new Set();
  const tween = (dauer, f) => new Promise(ok => tweens.add({ t: 0, dauer, f, ok }));
  const warte = (s) => tween(s, () => {});
  const glatt = (t) => t * t * (3 - 2 * t);
  ctx.jedesBild(dt => {
    for (const tw of [...tweens]) {
      tw.t += dt;
      const p = Math.min(1, tw.t / tw.dauer);
      tw.f(p, dt);
      if (p >= 1) { tweens.delete(tw); tw.ok(); }
    }
  });

  // ---------- Hinweise und Anzeigen ----------
  const meldung = document.createElement('div');
  meldung.style.cssText = 'position:fixed;left:50%;top:70px;transform:translateX(-50%);background:#004993;color:#fff;padding:10px 18px;border-radius:8px;font-size:15px;max-width:70vw;text-align:center;display:none;z-index:5;box-shadow:0 3px 10px rgba(0,0,0,.3)';
  document.body.appendChild(meldung);
  let meldungTimer = null;
  function melde(text, sekunden = 4) {
    meldung.textContent = text; meldung.style.display = 'block';
    clearTimeout(meldungTimer); meldungTimer = setTimeout(() => { meldung.style.display = 'none'; }, sekunden * 1000);
  }
  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;left:12px;top:70px;background:rgba(255,255,255,.9);border-radius:8px;padding:6px 12px;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.2);display:none';
  document.body.appendChild(hud);
  function zeigeHud() {
    const imRaum = ctx.ortVon(ctx.spieler.x, ctx.spieler.z).id === 'raum2';
    const dabei = [hatMessgeraet && 'Messgerät', hatKlemmbrett && 'Klemmbrett (Tab)'].filter(Boolean);
    hud.style.display = 'none'; return;   // Anzeige oben links abgeschaltet (Nutzerwunsch)
    if (!imRaum && !dabei.length) { hud.style.display = 'none'; return; }
    hud.style.display = 'block';
    hud.innerHTML = (imRaum ? `Geprüfte Geräte: <b>${Math.min(index, R2.GERAETE.length)} / ${R2.GERAETE.length}</b><br>` : '')
      + 'Dabei: ' + (dabei.length ? dabei.join(', ') : 'nichts');
  }
  // Binde (Banner quer über den Bildschirm)
  const binde = document.createElement('div');
  binde.style.cssText = 'position:fixed;left:-5%;right:-5%;top:38%;transform:rotate(-4deg);background:#b32c22;color:#fff;text-align:center;padding:22px 10%;font-size:26px;font-weight:800;box-shadow:0 8px 30px rgba(0,0,0,.5);display:none;z-index:6;border-top:6px solid #f2c200;border-bottom:6px solid #f2c200;cursor:pointer';
  document.body.appendChild(binde);
  function zeigeBinde(html, sekunden = 7) {
    binde.innerHTML = html; binde.style.display = 'block';
    return new Promise(ok => {
      const zu = () => { binde.style.display = 'none'; binde.onclick = null; ok(); };
      binde.onclick = zu; setTimeout(zu, sekunden * 1000);
    });
  }

  // ---------- Förderbänder ----------
  function bandTextur() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const x = c.getContext('2d'); x.fillStyle = '#1b1b1b'; x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#2f2f2f'; for (let i = 0; i < 64; i += 16) x.fillRect(i, 0, 6, 64);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const bandHaupt = bandTextur(), bandZweig = bandTextur();
  const baender = { haupt: false, zweig: false, rueck: false };
  // Hauptband entlang x
  const hauptLaenge = BAND_ENDE_X - WEST;
  ctx.box(hauptLaenge, BAND_Y - 0.1, 1.5, 0x5b6067, (WEST + BAND_ENDE_X) / 2, 0, PRUEFPLATZ.z);
  bandHaupt.repeat.set(hauptLaenge / 0.6, 1);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(hauptLaenge, 0.1, 1.3), new THREE.MeshLambertMaterial({ map: bandHaupt }));
  hb.position.set((WEST + BAND_ENDE_X) / 2, BAND_Y - 0.05, PRUEFPLATZ.z); G.add(hb);
  // Abzweig entlang z
  const zweigLaenge = PRUEFPLATZ.z - 0.75 - ZWEIG_ENDE_Z;
  ctx.box(1.5, BAND_Y - 0.1, zweigLaenge, 0x5b6067, WEICHE_X, 0, ZWEIG_ENDE_Z + zweigLaenge / 2);
  bandZweig.repeat.set(1, zweigLaenge / 0.6); bandZweig.rotation = Math.PI / 2;
  const zb = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, zweigLaenge), new THREE.MeshLambertMaterial({ map: bandZweig }));
  zb.position.set(WEICHE_X, BAND_Y - 0.05, ZWEIG_ENDE_Z + zweigLaenge / 2); G.add(zb);
  // Weiche: gelber Leitarm. Rot = liegt am Rand (geradeaus zum Katapult), grün = quer (ab zu den Wichteln)
  const weiche = new THREE.Group(); weiche.position.set(WEICHE_X - 1.55, BAND_Y + 0.12, PRUEFPLATZ.z + 0.68); G.add(weiche);
  const weicheArm = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, 0.08), mat(0xf2c200)); weicheArm.position.x = 1.0; weiche.add(weicheArm);
  const weicheLager = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.35, 16), 0x333333, WEICHE_X - 1.55, BAND_Y + 0.1, PRUEFPLATZ.z + 0.68);
  const WEICHE_GRUEN = 0.82;
  const stelleWeiche = (gruen) => { const von = weiche.rotation.y, nach = gruen ? WEICHE_GRUEN : 0; return tween(0.5, p => { weiche.rotation.y = von + (nach - von) * glatt(p); }); };

  // Seitenleisten und Rollenköpfe
  quader(hauptLaenge, 0.12, 0.06, 0x8a9099, (WEST + BAND_ENDE_X) / 2, BAND_Y + 0.02, PRUEFPLATZ.z + 0.78);
  for (const [a, b] of [[WEST, WEICHE_X - 0.75], [WEICHE_X + 0.75, BAND_ENDE_X]]) quader(b - a, 0.12, 0.06, 0x8a9099, (a + b) / 2, BAND_Y + 0.02, PRUEFPLATZ.z - 0.78);
  ctx.jedesBild(dt => {
    if (baender.haupt) bandHaupt.offset.x -= dt * BAND_TEMPO / 0.6;
    if (baender.rueck) bandHaupt.offset.x += dt * BAND_TEMPO / 0.6;
    if (baender.zweig) bandZweig.offset.x -= dt * BAND_TEMPO / 0.6;
  });
  // Prüfplatz: isolierende Prüfunterlage mit Warnmarkierung
  quader(2.8, 0.03, 1.3, 0x3f6b52, PRUEFPLATZ.x + 0.2, BAND_Y + 0.015, PRUEFPLATZ.z);
  const warnTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 16;
    const x = c.getContext('2d'); x.fillStyle = '#f2c200'; x.fillRect(0, 0, 128, 16); x.fillStyle = '#111';
    for (let i = -16; i < 128; i += 16) { x.beginPath(); x.moveTo(i, 16); x.lineTo(i + 8, 0); x.lineTo(i + 16, 0); x.lineTo(i + 8, 16); x.fill(); }
    return new THREE.CanvasTexture(c);
  })();
  for (const dz of [-0.8, 0.8]) { const w = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.07), new THREE.MeshLambertMaterial({ map: warnTex })); w.position.set(PRUEFPLATZ.x + 0.2, BAND_Y + 0.04, PRUEFPLATZ.z + dz); G.add(w); }
  const sPruef = ctx.schild('Prüfplatz', '#f39100', 2.0, 0.45);
  sPruef.position.set(PRUEFPLATZ.x, 2.9, PRUEFPLATZ.z);
  for (const dx of [-1.2, 1.6]) quader(0.08, 3, 0.08, 0x8a9099, PRUEFPLATZ.x + dx, 0, PRUEFPLATZ.z - 0.85).position.y = 1.5;
  quader(2.9, 0.08, 0.08, 0x8a9099, PRUEFPLATZ.x + 0.2, 3.0, PRUEFPLATZ.z - 0.85);
  // Querstange mit Netzsteckdose hinter dem Prüfling
  const V = R2.verkabelung;
  quader(2.8, 0.06, 0.06, 0x8a9099, PRUEFPLATZ.x + 0.2, BAND_Y + V.LAGE.dose.y - 0.11, PRUEFPLATZ.z - 0.89);
  const platz = new THREE.Group(); platz.position.set(PRUEFPLATZ.x, BAND_Y, PRUEFPLATZ.z); G.add(platz);
  const netzdose = V.baueNetzdose(); netzdose.position.copy(V.LAGE.dose); platz.add(netzdose);
  const sDose = ctx.schild('Netz 230 V', '#b32c22', 0.5, 0.13); sDose.position.set(PRUEFPLATZ.x + V.LAGE.dose.x, BAND_Y + V.LAGE.dose.y + 0.2, PRUEFPLATZ.z + V.LAGE.dose.z);
  const tischPG = V.baueMessgeraetLiegend(); tischPG.position.copy(V.LAGE.pg); tischPG.position.y += 0.03; tischPG.rotation.y = -0.3; tischPG.visible = false; platz.add(tischPG);
  const weltSpitze = V.baueSpitze(); weltSpitze.visible = false; G.add(weltSpitze);
  let weltKabel = null, pgNeu = true;
  sPruef.position.z = PRUEFPLATZ.z - 0.8; sPruef.position.x = PRUEFPLATZ.x + 0.2;
  // Anlieferklappe: Lamellenvorhang
  for (let i = 0; i < 6; i++) {
    const l = quader(0.02, 1.9, 0.36, 0x6f8fa8, WEST + 0.15, 1.65, -16.0 + i * 0.4, { transparent: true, opacity: 0.55 });
    l.userData.lamelle = true;
  }

  // ---------- Entscheidungspult ----------
  const PULT = { x: -18.6, z: -12.8 };
  ctx.box(1.7, 1.0, 0.8, 0x3a3f45, PULT.x, 0, PULT.z);
  quader(1.6, 0.04, 0.7, 0x23272b, PULT.x, 1.02, PULT.z);
  const knopfG = mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.1, 28), 0x16a34a, PULT.x - 0.4, 1.09, PULT.z);
  const knopfR = mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.1, 28), 0xc81e1e, PULT.x + 0.4, 1.09, PULT.z);
  const deckel = [];
  for (const dx of [-0.4, 0.4]) {
    const piv = new THREE.Group(); piv.position.set(PULT.x + dx, 1.04, PULT.z - 0.27); G.add(piv);
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.52), mat(0xf2c200, { transparent: true, opacity: 0.75 }));
    d.position.set(0, 0.1, 0.26); piv.add(d);
    deckel.push(piv);
  }
  const sPult = ctx.schild('besteht    fällt durch', '#202020', 1.6, 0.2);
  sPult.position.set(PULT.x, 0.85, PULT.z + 0.41);
  let deckelOffen = 0;
  ctx.jedesBild(dt => {
    const ziel = frei() && phase === 'bereit' ? 1 : 0;
    deckelOffen += Math.sign(ziel - deckelOffen) * Math.min(Math.abs(ziel - deckelOffen), dt * 2);
    for (const d of deckel) d.rotation.x = -1.9 * glatt(deckelOffen);
  });

  // ---------- Katapult ----------
  const K = KATAPULT;
  ctx.box(1.8, 0.4, 2.6, 0x7a5230, K.x, 0, K.z + 0.4);
  for (const dx of [-0.75, 0.75]) ctx.box(0.2, K.y - 0.4, 0.3, 0x6a4526, K.x + dx, 0.4, K.z);
  quader(1.7, 0.12, 0.12, 0x444444, K.x, K.y, K.z);
  const arm = new THREE.Group(); arm.position.set(K.x, K.y, K.z); G.add(arm);
  const armBalken = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 2.2), mat(0x8b5e34)); armBalken.position.z = 0.35; arm.add(armBalken);
  const loeffel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), mat(0x6a4526)); loeffel.position.set(0, 0.06, 1.25); arm.add(loeffel);
  for (const [w, d, x, z] of [[0.9, 0.3, 0, 1.7], [0.9, 0.3, 0, 0.8], [0.06, 0.3, -0.45, 1.25], [0.06, 0.3, 0.45, 1.25]]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d === 0.3 && x === 0 ? 0.06 : 0.9), mat(0x6a4526)); r.position.set(x, 0.18, z); arm.add(r);
  }
  const gegengewicht = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat(0x55595e)); gegengewicht.position.set(0, -0.2, -0.8); arm.add(gegengewicht);
  const ARM_RUHE = 0.33;
  arm.rotation.x = ARM_RUHE;
  // Fensterrahmen
  for (const [w, h, x, y] of [[4.3, 0.15, -7, 1.8], [4.3, 0.15, -7, 4.3], [0.15, 2.6, -9.05, 3.05], [0.15, 2.6, -4.95, 3.05]])
    quader(w, h, 0.4, 0x8a9099, x, y, NORD);
  // Rollladen im Fenster: geht nur auf, wenn ein Gerät zur Müllhalde fliegt
  const laden = new THREE.Group(); laden.position.set(K.x, 4.3, NORD); G.add(laden);
  {
    const c = document.createElement('canvas'); c.width = 16; c.height = 64; const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) { x.fillStyle = '#9aa1a8'; x.fillRect(0, i * 8, 16, 6); x.fillStyle = '#6d737a'; x.fillRect(0, i * 8 + 6, 16, 2); }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1, 4);
    const geo = new THREE.BoxGeometry(4.0, 2.5, 0.06); geo.translate(0, -1.25, 0);
    laden.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tx })));
  }
  quader(4.4, 0.35, 0.3, 0x6d737a, K.x, 4.5, NORD + 0.25);
  const rollladen = (auf, dauer = 0.7) => { const von = laden.scale.y, nach = auf ? 0.03 : 1; return tween(dauer, p => { laden.scale.y = von + (nach - von) * glatt(p); }); };

  // ---------- Müllhalde: direkt außen an der Wand, hinter dem Fenster; darüber das Schild "Zur Reparatur" ----------
  const OFEN = { x: K.x, front: NORD - 0.2 };   // Wurfziel (Name aus der Ofenzeit beibehalten)
  {
    const halde = new THREE.Group(); halde.position.set(OFEN.x, 0, NORD - 2.4); G.add(halde);
    let zufall = 7; const rnd = () => { zufall = (zufall * 16807) % 2147483647; return zufall / 2147483647; };
    const farben = [0x2b2b2b, 0x3d3d40, 0x55595e, 0x6b4a2b, 0x7a5230, 0x8a2b22, 0x3a4a5a, 0x1f1f1f];
    const teil = (geo, farbe, x, y, z, rx, ry, rz) => { const m = new THREE.Mesh(geo, mat(farbe)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); halde.add(m); return m; };
    // Haufen aus kaputten Kisten, Geräten und Brettern, in der Mitte höher
    for (let i = 0; i < 46; i++) {
      const x = (rnd() - 0.5) * 6.2, z = (rnd() - 0.5) * 3.4;
      const hoehe = Math.max(0.2, 2.1 - Math.hypot(x / 3.1, z / 1.7) * 1.9) * (0.6 + rnd() * 0.5);
      const w = 0.5 + rnd() * 0.9, h = 0.3 + rnd() * 0.6, d = 0.4 + rnd() * 0.8;
      teil(new THREE.BoxGeometry(w, h, d), farben[Math.floor(rnd() * farben.length)], x, hoehe + h / 2 - 0.2, z, (rnd() - 0.5) * 0.6, rnd() * 3, (rnd() - 0.5) * 0.6);
    }
    // erkennbare Teile: Reifen, Kabeltrommel, Scheinwerfer, verbogene Traverse, Kabelsalat
    teil(new THREE.TorusGeometry(0.4, 0.16, 8, 16), 0x1a1a1a, -2.4, 0.5, 1.3, 0.3, 0.5, 0);
    teil(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 16), 0x7a5230, 2.5, 0.9, 1.1, Math.PI / 2, 0.4, 0.2);
    teil(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 12), 0x222222, 1.0, 2.2, 0.2, 0.9, 0.3, 0.4);
    teil(new THREE.BoxGeometry(0.5, 0.5, 0.35), 0x333333, 1.0, 2.0, 0.0, 0.9, 0.3, 0.4);
    teil(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), 0xaab0b8, -1.2, 1.7, 0.4, 0.4, 0, 1.0);
    teil(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), 0xaab0b8, 0.2, 1.9, -0.3, 1.2, 0, 0.3);
    for (let i = 0; i < 4; i++) teil(new THREE.TorusGeometry(0.3 + i * 0.08, 0.025, 6, 16), 0x111111, -0.8 + i * 0.5, 0.15 + i * 0.1, 1.6, Math.PI / 2 + rnd() * 0.3, 0, rnd());
    // Schild "Zur Reparatur" innen über dem Fenster (das Außenschild entfällt)
    const sRep3 = ctx.schild('Zur Reparatur', '#1d6b2a', 3.4, 0.34); sRep3.position.set(OFEN.x, 4.83, NORD + 0.43);
    var muellStoss = 0;
    ctx.jedesBild(dt => { muellStoss = Math.max(0, muellStoss - dt * 2); halde.scale.set(1 + muellStoss * 0.04, 1 - muellStoss * 0.06, 1 + muellStoss * 0.04); });
    var ofenFauchen = () => { muellStoss = 1; };   // Gerät landet auf dem Haufen
  }

  // ---------- LED-Bande an der Nordwand: geprüfte Geräte ----------
  const led = (() => {
    const SP = 512, ZE = 16, P = 4;
    const c = document.createElement('canvas'); c.width = SP * P; c.height = ZE * P;
    const x = c.getContext('2d');
    const basis = document.createElement('canvas'); basis.width = c.width; basis.height = c.height;
    const b = basis.getContext('2d'); b.fillStyle = '#0c0c0c'; b.fillRect(0, 0, c.width, c.height); b.fillStyle = '#3a1208';
    for (let i = 0; i < SP; i++) for (let j = 0; j < ZE; j++) b.fillRect(i * P + 1, j * P + 1, 2, 2);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const band = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 0.35), new THREE.MeshBasicMaterial({ map: tex }));
    band.position.set(-17.5, 4.65, NORD + 0.18); G.add(band);
    quader(11.4, 0.47, 0.12, 0x222222, -17.5, 4.65, NORD + 0.1);
    let maske = null, text = '', spalte = 0, takt = 0;
    function neuerText() {
      const n = R2.GERAETE.length, g = Math.min(index, n);
      const t = (g >= n ? `ALLE ${n} GERÄTE GEPRÜFT` : `GEPRÜFT: ${g} VON ${n} GERÄTEN`) + '      +++      ';
      if (t === text) return; text = t;
      const m = document.createElement('canvas'); const mx = m.getContext('2d');
      mx.font = 'bold 15px Arial'; m.width = Math.ceil(mx.measureText(t).width); m.height = ZE;
      mx.font = 'bold 15px Arial'; mx.fillStyle = '#fff'; mx.textBaseline = 'middle'; mx.fillText(t, 0, ZE / 2 + 1);
      const d = mx.getImageData(0, 0, m.width, ZE).data;
      maske = { breite: m.width, an: (i, j) => d[(j * m.width + i) * 4 + 3] > 110 };
    }
    function zeichne() {
      neuerText();
      x.drawImage(basis, 0, 0); x.fillStyle = '#ff5a1f';
      for (let i = 0; i < SP; i++) { const q = (i + spalte) % maske.breite; for (let j = 0; j < ZE; j++) if (maske.an(q, j)) x.fillRect(i * P, j * P, P - 1, P - 1); }
      tex.needsUpdate = true;
    }
    ctx.jedesBild(dt => { takt += dt; if (takt < 0.06) return; takt = 0; spalte++; zeichne(); });
    return { zeichne };
  })();

  // ---------- Drucker für das Zertifikat (neben der Tür, Ostseite) ----------
  const DRUCKER = { x: -3.5, z: -3.6 };
  ctx.box(1.2, 0.85, 0.7, 0x8a9099, DRUCKER.x, 0, DRUCKER.z);
  quader(0.9, 0.38, 0.55, 0xe8e8e8, DRUCKER.x, 1.04, DRUCKER.z);
  quader(0.7, 0.04, 0.3, 0x333333, DRUCKER.x, 1.25, DRUCKER.z - 0.05);
  quader(0.6, 0.03, 0.2, 0x555555, DRUCKER.x, 0.95, DRUCKER.z - 0.33);
  const druckLed = quader(0.04, 0.04, 0.02, 0x1a5a1a, DRUCKER.x + 0.35, 1.15, DRUCKER.z - 0.28);
  const blatt = quader(0.42, 0.01, 0.55, 0xffffff, DRUCKER.x, 0.97, DRUCKER.z - 0.1); blatt.visible = false;
  const sDruck = ctx.schild('Zertifikat', '#004993', 1.2, 0.3); sDruck.position.set(DRUCKER.x, 2.0, -3.17); sDruck.rotation.y = Math.PI;
  ctx.jedesBild(() => { druckLed.material.emissive = new THREE.Color(index >= R2.GERAETE.length && Math.sin(performance.now() / 250) > 0 ? 0x30ff60 : 0); });
  let druckt = false;
  ctx.interaktion({ x: DRUCKER.x, z: DRUCKER.z - 1.1, reichweite: 1.5,
    titel: () => index >= R2.GERAETE.length ? 'Zertifikat drucken' : 'Drucker für das Zertifikat',
    async aktion() {
      if (index < R2.GERAETE.length) { melde('Der Drucker druckt dein Zertifikat, sobald du alle Geräte geprüft hast.'); return; }
      if (druckt) return;
      druckt = true;
      blatt.visible = true;
      await tween(1.4, p => { blatt.position.z = DRUCKER.z - 0.1 - 0.45 * p; blatt.position.y = 0.97 - 0.02 * p; });
      zeigeZertifikat();
      blatt.visible = false; blatt.position.set(DRUCKER.x, 0.97, DRUCKER.z - 0.1);
      druckt = false;
    } });
  function zeigeZertifikat() {
    const inhalt = R2.zertifikat.html(R2.GERAETE, statistik);
    const el = document.createElement('div');
    el.innerHTML = inhalt + '<p style="text-align:right;margin-top:12px"><button type="button">Als PDF speichern</button></p>';
    el.querySelector('button').onclick = () => R2.protokoll.druckeSeite(inhalt, 'Zertifikat_Pruefhalle');
    ctx.zeigePanel(el, null, { breit: true });
  }

  // ---------- Debug: Prüfhalle zurücksetzen (hinten links in der Ecke, unter der Rundumleuchte) ----------
  {
    // versteckt an der Nordwand hinter der Metaplanwand mit dem Ablaufdiagramm
    const RX = -24.6, RZ = NORD + 0.2;
    quader(0.5, 0.5, 0.12, 0x333333, RX, 1.3, RZ);
    const k = mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.1, 24), 0xc81e1e, RX, 1.3, RZ + 0.11); k.rotation.x = Math.PI / 2;
    const sR = ctx.schild('Debug: Zurücksetzen', '#b32c22', 1.3, 0.22); sR.position.set(RX, 1.75, RZ + 0.07);
    ctx.interaktion({ x: RX, z: RZ + 0.8, reichweite: 1.2, titel: 'Debug: alle geprüften Geräte zurücksetzen',
      aktion() {
        const el = document.createElement('div');
        const frage = (text, ja, weiter) => {
          el.innerHTML = `<h2>Prüfhalle zurücksetzen</h2><p>${text}</p><p style="display:flex;gap:10px;justify-content:flex-end">
            <button type="button" class="nein" style="background:#777">Abbrechen</button><button type="button" class="ja" style="background:#c81e1e">${ja}</button></p>`;
          el.querySelector('.nein').onclick = () => ctx.schliessePanel();
          el.querySelector('.ja').onclick = weiter;
        };
        frage('Damit werden alle geprüften Geräte, alle Protokolle und der Verlauf für das Zertifikat gelöscht. Willst du das wirklich?', 'Ja, zurücksetzen', () =>
          frage('Bist du dir wirklich sicher? Das lässt sich nicht rückgängig machen.', 'Ja, ganz sicher', () => {
            Object.keys(localStorage).filter(s => s.startsWith('lf2spiel_r2_') || s === 'lf2spiel_erledigt_raum2').forEach(s => localStorage.removeItem(s));
            location.reload();
          }));
        ctx.zeigePanel(el);
      } });
  }

  // ---------- Terminal für Wiederholungsprüfungen: Nordwand, rechts neben dem Katapult ----------
  const TERMINAL = { x: -3.7, z: NORD + 0.75 };
  ctx.box(0.9, 1.05, 0.6, 0x3a3f45, TERMINAL.x, 0, TERMINAL.z);
  const bildschirm = quader(0.8, 0.5, 0.06, 0x10243d, TERMINAL.x, 1.3, TERMINAL.z - 0.2, { emissive: 0x0b2a55 }); bildschirm.rotation.x = -0.35;
  const sTerm = ctx.schild('Wiederholungsprüfung', '#004993', 1.6, 0.25); sTerm.position.set(TERMINAL.x, 1.85, TERMINAL.z - 0.25);
  ctx.interaktion({ x: TERMINAL.x, z: TERMINAL.z + 1.0, reichweite: 1.6,
    titel: 'Geprüftes Gerät noch einmal prüfen',
    aktion() {
      const el = document.createElement('div');
      const fertig = R2.GERAETE.slice(0, Math.min(index, R2.GERAETE.length)).map((g, i) => ({ g, i })).filter(({ i }) => i !== wiederholung);
      el.innerHTML = '<h2>Wiederholungsprüfung</h2>' + (fertig.length
        ? '<p>Wähl ein Gerät, das du schon geprüft hast. Es kommt noch einmal auf den Prüfplatz. Danach geht es mit dem nächsten neuen Gerät weiter.</p>'
          + fertig.map(({ g, i }) => `<p><button type="button" data-i="${i}">${g.name} (${g.daten.ident})</button></p>`).join('')
        : '<p>Du hast noch kein Gerät fertig geprüft.</p>');
      el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { ctx.schliessePanel(); wiederholen(+b.dataset.i); });
      ctx.zeigePanel(el);
    } });
  // ---------- Hinweis auf das Glossar (früherer Platz des Terminals an der Anlieferung), leicht zur Raummitte gedreht ----------
  {
    const GX = WEST + 2.4, GZ = -13.85;   // neben dem Gemälde 5 und vor dem Förderband, verdeckt keine Gemälde
    ctx.box(0.7, 0.1, 0.7, 0x3a3f45, GX, 0, GZ, { kollision: false });
    ctx.box(0.16, 1.5, 0.16, 0x3a3f45, GX, 0.1, GZ);
    const tafel = new THREE.Group(); tafel.position.set(GX, 2.2, GZ); tafel.rotation.y = 0.5; G.add(tafel);
    const rahmen = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.12, 0.1), mat(0x3a3f45)); tafel.add(rahmen);
    const c = document.createElement('canvas'); c.width = 840; c.height = 520;
    const x = c.getContext('2d');
    x.fillStyle = '#004993'; x.fillRect(0, 0, 840, 520);
    x.fillStyle = '#f39100'; x.fillRect(0, 0, 840, 22);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold 130px Segoe UI, Arial'; x.fillText('Glossar', 420, 170);
    x.font = '50px Segoe UI, Arial'; x.fillText('Fachbegriffe nachschlagen', 420, 290);
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(250, 350, 340, 120, 22); x.fill();
    x.fillStyle = '#004993'; x.font = 'bold 66px Segoe UI, Arial'; x.fillText('Taste G', 420, 412);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const flaeche = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7 * 520 / 840), new THREE.MeshBasicMaterial({ map: tex })); flaeche.position.z = 0.06; tafel.add(flaeche);
  }
  async function wiederholen(i) {
    if (phase !== 'bereit' && phase !== 'fertig') { melde('Warte, bis das aktuelle Gerät auf dem Prüfplatz steht.'); return; }
    if (aktuell) {
      // aktuelles Gerät fährt zurück durch die Klappe
      phase = 'anliefern';
      if (weltKabel) { weltKabel.weg(); weltKabel = null; } weltSpitze.visible = false;
      const m = aktuell.modell.gruppe, sx = m.position.x;
      baender.rueck = true;
      await tween((sx - WEST + 1.5) / BAND_TEMPO, p => { m.position.x = sx + (WEST - 1.5 - sx) * p; });
      baender.rueck = false;
      G.remove(m); aktuell = null;
    }
    wiederholung = i;
    zaehle(R2.GERAETE[i].id, 'wiederholung');
    const g = geraet();
    ctx.fortschritt.schreiben('r2_frei_' + g.id, false);
    ctx.fortschritt.schreiben('r2_prot_' + g.id, {});
    melde('Wiederholungsprüfung: ' + g.name + ' kommt auf den Prüfplatz.');
    liefereAn();
  }

  // ---------- Case und Wichtel ----------
  const sTuer = ctx.schild('Nur für Veranstaltungswichtel', '#1d6b2a', 2.6, 0.3); sTuer.position.set(WICHTELTUER.x, 1.75, WICHTELTUER.z + 0.18);
  quader(1.8, 0.1, 0.1, 0x1d6b2a, WICHTELTUER.x, 1.45, WICHTELTUER.z + 0.17);
  function baueCase() {
    const c = new THREE.Group();
    const korpus = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 1.0), mat(0x1a1a1a)); korpus.position.y = 0.35; c.add(korpus);
    for (const [x, z] of [[-0.65, -0.5], [0.65, -0.5], [-0.65, 0.5], [0.65, 0.5]]) {
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), mat(0xc9ccd0)); k.position.set(x, 0.36, z); c.add(k);
    }
    for (const y of [0.02, 0.7]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.04, 1.04), mat(0xc9ccd0)); l.position.y = y; c.add(l); }
    const piv = new THREE.Group(); piv.position.set(0, 0.72, -0.5); c.add(piv);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.2, 1.0), mat(0x1f1f1f)); lid.position.set(0, 0.1, 0.5); piv.add(lid);
    const lidRand = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.04, 1.04), mat(0xc9ccd0)); lidRand.position.set(0, 0.2, 0.5); piv.add(lidRand);
    piv.rotation.x = -1.8;
    c.userData.deckel = piv;
    for (const x of [-0.45, 0.45]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), mat(0x333333)); r.rotation.x = Math.PI / 2; r.position.set(x, 0.0, 0.52); c.add(r); }
    G.add(c); return c;
  }
  function namensschild(text) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = 'rgba(29,107,42,.9)'; x.beginPath(); x.roundRect(4, 4, 248, 56, 14); x.fill();
    x.fillStyle = '#fff'; x.font = 'bold 36px Segoe UI, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 34);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx })); s.scale.set(0.6, 0.15, 1); s.position.y = 1.62; s.visible = false;
    return s;
  }
  // Veranstaltungswichtel; name = "Hand 1" usw. (schwebt über dem Kopf, wenn man nah dran ist)
  function baueWichtel(name) {
    const w = new THREE.Group();
    const teile = [];
    const t = (geo, farbe, x, y, z) => { const m = new THREE.Mesh(geo, mat(farbe)); m.position.set(x, y, z); w.add(m); teile.push(m); m.userData.farbe = farbe; return m; };
    const beinL = t(new THREE.BoxGeometry(0.13, 0.3, 0.14), 0x1d5f26, -0.08, 0.15, 0);
    const beinR = t(new THREE.BoxGeometry(0.13, 0.3, 0.14), 0x1d5f26, 0.08, 0.15, 0);
    t(new THREE.BoxGeometry(0.36, 0.36, 0.24), 0x2ea043, 0, 0.48, 0);
    t(new THREE.BoxGeometry(0.38, 0.05, 0.26), 0x5a3a1a, 0, 0.36, 0);
    const armL = t(new THREE.BoxGeometry(0.1, 0.3, 0.1), 0x2ea043, -0.24, 0.5, 0);
    const armR = t(new THREE.BoxGeometry(0.1, 0.3, 0.1), 0x2ea043, 0.24, 0.5, 0);
    t(new THREE.BoxGeometry(0.28, 0.26, 0.26), 0xf0c8a0, 0, 0.8, 0);
    t(new THREE.BoxGeometry(0.05, 0.05, 0.02), 0x111111, -0.06, 0.83, 0.135);
    t(new THREE.BoxGeometry(0.05, 0.05, 0.02), 0x111111, 0.06, 0.83, 0.135);
    t(new THREE.ConeGeometry(0.18, 0.42, 4), 0x1a7a30, 0, 1.13, 0).rotation.y = Math.PI / 4;
    t(new THREE.SphereGeometry(0.05, 8, 6), 0xf2f2f2, 0, 1.36, 0);
    w.userData = { teile, beinL, beinR, armL, armR, phase: Math.random() * 6 };
    if (name) { w.userData.schild = namensschild(name); w.add(w.userData.schild); }
    G.add(w); return w;
  }
  const WICHTEL_HEIM = [{ x: CASE_POS.x - 1.4, z: CASE_POS.z }, { x: CASE_POS.x + 1.4, z: CASE_POS.z }];
  let wichtel = [];
  // Nummern der Hände: nach einer Explosion rücken die nächsten nach, nach Hand 10 geht es wieder bei 1 los
  let handNr = ctx.fortschritt.lesen('r2_hand', 1);
  const handName = (i) => 'Hand ' + (((handNr - 1 + i) % 10) + 1);
  ctx.jedesBild(() => {
    for (const w of wichtel) if (w.userData.schild) w.userData.schild.visible = Math.hypot(ctx.spieler.x - w.position.x, ctx.spieler.z - w.position.z) < 1.6;
  });
  function neueWichtel(ausTuer = false) {
    wichtel.forEach(w => G.remove(w));
    wichtel = WICHTEL_HEIM.map((h, i) => {
      const w = baueWichtel(handName(i));
      if (ausTuer) w.position.set(WICHTELTUER.x + (i - 0.5) * 0.6, 0, WICHTELTUER.z - 1.5 - i * 0.6); else w.position.set(h.x, 0, h.z);
      w.rotation.y = 0;
      return w;
    });
  }
  neueWichtel();
  function laufAnim(w, dt, tempo = 1) {
    w.userData.phase += dt * 12 * tempo;
    const s = Math.sin(w.userData.phase) * 0.6;
    w.userData.beinL.rotation.x = s; w.userData.beinR.rotation.x = -s;
    w.userData.armL.rotation.x = -s; w.userData.armR.rotation.x = s;
  }
  function stehAnim(w) { for (const k of ['beinL', 'beinR', 'armL', 'armR']) w.userData[k].rotation.x = 0; }
  // Wichtel laufen zu Zielpunkten (gleichzeitig)
  function wichtelGehen(ziele, tempo = 1.6) {
    const starts = wichtel.map(w => w.position.clone());
    const dauer = Math.max(...ziele.map((z, i) => Math.hypot(z.x - starts[i].x, z.z - starts[i].z))) / tempo + 0.01;
    wichtel.forEach((w, i) => { const z = ziele[i]; w.rotation.y = Math.atan2(z.x - starts[i].x, z.z - starts[i].z); });
    return tween(dauer, (p, dt) => wichtel.forEach((w, i) => {
      w.position.x = starts[i].x + (ziele[i].x - starts[i].x) * p;
      w.position.z = starts[i].z + (ziele[i].z - starts[i].z) * p;
      if (p < 1) laufAnim(w, dt, tempo / 1.6); else stehAnim(w);
    }));
  }
  wichtelHeim(false);
  function wichtelHeim(laufen = true) {
    if (!laufen) { wichtel.forEach((w, i) => { w.position.set(WICHTEL_HEIM[i].x, 0, WICHTEL_HEIM[i].z); w.rotation.y = 0; }); return Promise.resolve(); }
    return wichtelGehen(WICHTEL_HEIM).then(() => wichtel.forEach(w => { w.rotation.y = 0; }));
  }
  // neue Wichtel kommen durch ihre Tür herein
  async function wichtelKommen() {
    neueWichtel(true);
    await wichtelGehen([{ x: WICHTELTUER.x - 0.3, z: WICHTELTUER.z + 0.8 }, { x: WICHTELTUER.x + 0.3, z: WICHTELTUER.z + 0.8 }]);
    await wichtelHeim();
  }
  // Packtisch-Markierung
  quader(3.2, 0.02, 2.2, 0x2f6b3a, CASE_POS.x, 0.01, CASE_POS.z);

  // ---------- Rundumleuchten ----------
  const sirenen = [];
  for (const [x, z, rot] of [[-3.75, NORD + 0.25, 0], [WEST + 0.25, NORD + 2, Math.PI / 2], [WEST + 0.25, -12, Math.PI / 2], [OST - 0.25, -14, -Math.PI / 2]]) {
    const s = new THREE.Group(); s.position.set(x, 4.3, z); s.rotation.y = rot; G.add(s);
    const halter = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.5), mat(0x333333)); halter.position.set(0, -0.08, 0.25); s.add(halter);
    const fuss = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 20), mat(0x222222)); fuss.position.set(0, 0, 0.42); s.add(fuss);
    const haube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.34, 20), mat(0x888888, { transparent: true, opacity: 0.8 }));
    haube.position.set(0, 0.23, 0.42); s.add(haube);
    const dreh = new THREE.Group(); dreh.position.set(0, 0.23, 0.42); s.add(dreh);
    const strahlMat = new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
    for (const r of [0, Math.PI]) {
      const kegel = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.5, 20, 1, true), strahlMat);
      kegel.rotation.z = Math.PI / 2; kegel.position.x = 2.25;
      const arm = new THREE.Group(); arm.rotation.y = r; arm.add(kegel); dreh.add(arm);
    }
    dreh.visible = false;
    const licht = new THREE.PointLight(0x00ff00, 0, 22, 1.5); licht.position.set(0, 0.25, 0.9); s.add(licht);
    sirenen.push({ haube, dreh, strahlMat, licht });
  }
  let sireneAn = 0;
  function sirene(farbe, sekunden = 7) {
    const c = farbe === 'gruen' ? 0x22ff44 : 0xff2222;
    for (const s of sirenen) {
      s.haube.material.color.set(c); s.haube.material.emissive = new THREE.Color(c).multiplyScalar(0.8);
      s.strahlMat.color.set(c); s.licht.color.set(c); s.dreh.visible = true;
    }
    sireneAn = sekunden;
  }
  ctx.jedesBild(dt => {
    if (sireneAn <= 0) return;
    sireneAn -= dt;
    const t = performance.now() / 1000;
    for (const s of sirenen) {
      s.dreh.rotation.y += dt * 7;
      s.licht.intensity = 30 + 25 * Math.sin(t * 14);
      if (sireneAn <= 0) { s.dreh.visible = false; s.licht.intensity = 0; s.haube.material.color.set(0x888888); s.haube.material.emissive = new THREE.Color(0); }
    }
  });

  // ---------- Wandhalterungen ----------
  const baueMessgeraet = () => V.baueMessgeraet();
  function baueKlemmbrett() {
    const m = new THREE.Group();
    const brett = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.02), mat(0x8b5a2b)); m.add(brett);
    const blatt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.005), mat(0xffffff)); blatt.position.set(0, -0.02, 0.013); m.add(blatt);
    for (let i = 0; i < 6; i++) { const z = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.01, 0.002), mat(0x888888)); z.position.set(0, 0.1 - i * 0.045, 0.017); m.add(z); }
    const klemme = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.03), mat(0xc9ccd0)); klemme.position.set(0, 0.21, 0.015); m.add(klemme);
    return m;
  }
  const HALTER_MG = { x: -13.4, z: -3.2 }, HALTER_KB = { x: -14.8, z: -3.2 };
  for (const h of [HALTER_MG, HALTER_KB]) {
    quader(1.0, 1.2, 0.08, 0x4a5058, h.x, 1.6, h.z);
    quader(0.6, 0.06, 0.15, 0x8a9099, h.x, 1.1, h.z - 0.1);
  }
  const wandMG = baueMessgeraet(); wandMG.position.set(HALTER_MG.x, 1.45, HALTER_MG.z - 0.12); wandMG.rotation.y = Math.PI; G.add(wandMG);
  const wandKB = baueKlemmbrett(); wandKB.position.set(HALTER_KB.x, 1.45, HALTER_KB.z - 0.06); wandKB.rotation.y = Math.PI; G.add(wandKB);
  const s1 = ctx.schild('Messgerät', '#004993', 1.0, 0.25); s1.position.set(HALTER_MG.x, 2.45, HALTER_MG.z - 0.05); s1.rotation.y = Math.PI;
  const s2 = ctx.schild('Prüfprotokolle', '#004993', 1.0, 0.25); s2.position.set(HALTER_KB.x, 2.45, HALTER_KB.z - 0.05); s2.rotation.y = Math.PI;
  const handMG = baueMessgeraet(); handMG.scale.setScalar(0.8); handMG.position.set(0, -0.72, 0.16); handMG.rotation.x = -Math.PI / 2 + 0.3; handMG.visible = false;
  ctx.haende.rechts.add(handMG);
  const handKB = baueKlemmbrett(); handKB.scale.setScalar(0.8); handKB.position.set(0, -0.72, 0.14); handKB.rotation.x = -Math.PI / 2 + 0.3; handKB.visible = false;
  ctx.haende.links.add(handKB);
  function ausruestung() {
    pgNeu = true; // Prüfgerät auf dem Prüfplatz neu prüfen
    wandMG.visible = !hatMessgeraet; handMG.visible = hatMessgeraet;
    wandKB.visible = !hatKlemmbrett; handKB.visible = hatKlemmbrett;
    ctx.haende.rechts.userData.halten = hatMessgeraet ? -1.0 : undefined;
    ctx.haende.links.userData.halten = hatKlemmbrett ? -1.0 : undefined;
  }
  ctx.interaktion({ x: HALTER_MG.x, z: HALTER_MG.z - 1.0, reichweite: 1.4,
    titel: () => hatMessgeraet ? 'Messgerät in die Halterung hängen' : 'Messgerät nehmen',
    aktion() { hatMessgeraet = !hatMessgeraet; ausruestung(); } });
  ctx.interaktion({ x: HALTER_KB.x, z: HALTER_KB.z - 1.0, reichweite: 1.4,
    titel: () => hatKlemmbrett ? 'Klemmbrett in die Halterung hängen' : 'Klemmbrett mit Prüfprotokollen nehmen',
    aktion() { hatKlemmbrett = !hatKlemmbrett; ausruestung(); if (hatKlemmbrett) melde('Mit Tab öffnest und schließt du das Prüfprotokoll.'); } });

  // ---------- Wandbilder ----------
  function wandbild(tex, breite, hoehe, x, y, z, rotY, rahmen = 0xc9a227) {
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = rotY; G.add(grp);
    const r = new THREE.Mesh(new THREE.BoxGeometry(breite + 0.3, hoehe + 0.3, 0.08), mat(rahmen)); grp.add(r);
    const innen = new THREE.Mesh(new THREE.BoxGeometry(breite + 0.1, hoehe + 0.1, 0.1), mat(0x7a5a10)); grp.add(innen);
    const bild = new THREE.Mesh(new THREE.PlaneGeometry(breite, hoehe), new THREE.MeshBasicMaterial({ map: tex })); bild.position.z = 0.06; grp.add(bild);
    return grp;
  }
  // Ablaufdiagramm und Erklärungen auf Metaplanwänden links und rechts vom Prüfplatz, zum Spieler gedreht
  function metaplanwand(canvas, x, z, blick, B, H, U) {
    const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = blick; G.add(grp);
    const wand = new THREE.Mesh(new THREE.BoxGeometry(B, H, 0.05), mat(0x2f5f9e)); wand.position.y = U + H / 2; grp.add(wand);
    const rahmen = new THREE.Mesh(new THREE.BoxGeometry(B + 0.08, H + 0.08, 0.04), mat(0x9aa0a6)); rahmen.position.set(0, U + H / 2, -0.01); grp.add(rahmen);
    for (const dx of [-B / 2 + 0.1, B / 2 - 0.1]) {
      const bein = new THREE.Mesh(new THREE.BoxGeometry(0.08, U + H, 0.08), mat(0x9aa0a6)); bein.position.set(dx, (U + H) / 2, -0.05); grp.add(bein);
      const fuss = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 1.2), mat(0x6d737a)); fuss.position.set(dx, 0.025, -0.05); grp.add(fuss);
    }
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
    let w = B - 0.2, h = w * canvas.height / canvas.width;
    if (h > H - 0.2) { h = H - 0.2; w = h * canvas.width / canvas.height; }
    const blatt = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); blatt.position.set(0, U + H / 2, 0.03); grp.add(blatt);
    for (const [px, py] of [[-w / 2 + 0.05, h / 2 - 0.05], [w / 2 - 0.05, h / 2 - 0.05]]) {
      const nadel = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mat(0xd42020)); nadel.position.set(px, U + H / 2 + py, 0.05); grp.add(nadel);
    }
    const p = new THREE.Vector3(B / 2 - 0.1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), blick);
    for (const s of [-1, 1]) ctx.sperre(x + s * p.x - 0.15, z + s * p.z - 0.15, x + s * p.x + 0.15, z + s * p.z + 0.15);
  }
  {
    const { fluss, erkl } = R2.diagramm.bilder();
    // hinter dem Förderband, groß und leicht zum Prüfplatz gedreht
    metaplanwand(fluss, -24.2, -17.6, 0.18, 5.0, 4.15, 0.45);
    metaplanwand(erkl, -16.9, -17.8, -0.15, 4.8, 2.6, 1.2);
  }
  // Anleitungsgemälde an der Ostwand
  function gemaelde(titel, absaetze, zeichne) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 760;
    const x = c.getContext('2d');
    const verlauf = x.createLinearGradient(0, 0, 0, 760); verlauf.addColorStop(0, '#fbf6e9'); verlauf.addColorStop(1, '#efe4c8');
    x.fillStyle = verlauf; x.fillRect(0, 0, 1024, 760);
    x.fillStyle = '#004993'; x.font = 'bold 58px Segoe UI, Arial'; x.fillText(titel, 40, 80);
    x.fillStyle = '#f39100'; x.fillRect(40, 98, 160, 8);
    zeichne(x);
    x.fillStyle = '#202020'; x.font = '33px Segoe UI, Arial';
    let y = 160;
    const liste = absaetze.every(a => /^\d+\. /.test(a));
    for (const abs of absaetze) {
      let zeile = '';
      for (const wort of abs.split(' ')) {
        const test = zeile ? zeile + ' ' + wort : wort;
        if (x.measureText(test).width > 610) { x.fillText(zeile, 380, y); y += 40; zeile = wort; } else zeile = test;
      }
      x.fillText(zeile, 380, y); y += liste ? 50 : 54;
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const ikon = {
    ausruesten(x) { x.fillStyle = '#f2b600'; x.fillRect(60, 190, 130, 180); x.fillStyle = '#2a2d31'; x.fillRect(72, 204, 106, 150); x.fillStyle = '#b9c9a8'; x.fillRect(82, 214, 86, 40);
      x.fillStyle = '#8b5a2b'; x.fillRect(200, 220, 130, 170); x.fillStyle = '#fff'; x.fillRect(212, 240, 106, 138); x.fillStyle = '#999'; for (let i = 0; i < 5; i++) x.fillRect(222, 256 + i * 22, 86, 5); },
    geraet(x) { x.fillStyle = '#1b1b1b'; x.fillRect(90, 380, 200, 50); x.fillRect(110, 300, 20, 90); x.fillRect(250, 300, 20, 90);
      x.beginPath(); x.ellipse(190, 300, 70, 55, 0, 0, 7); x.fill(); x.fillStyle = '#9fbfe0'; x.beginPath(); x.ellipse(190, 300, 40, 32, 0, 0, 7); x.fill();
      x.strokeStyle = '#004993'; x.lineWidth = 8; x.beginPath(); x.arc(190, 330, 140, 3.6, 5.8); x.stroke(); },
    messen(x) { x.fillStyle = '#f2b600'; x.fillRect(60, 200, 160, 220); x.fillStyle = '#2a2d31'; x.fillRect(74, 216, 132, 190);
      x.fillStyle = '#b9c9a8'; x.fillRect(86, 228, 108, 54); x.fillStyle = '#1d2a14'; x.font = 'bold 34px Consolas'; x.fillText('0,17', 96, 268);
      x.strokeStyle = '#cc1111'; x.lineWidth = 8; x.beginPath(); x.moveTo(200, 380); x.quadraticCurveTo(300, 420, 320, 300); x.stroke(); },
    entscheiden(x) { x.fillStyle = '#3a3f45'; x.fillRect(60, 300, 280, 120);
      x.fillStyle = '#16a34a'; x.beginPath(); x.ellipse(130, 300, 50, 22, 0, 0, 7); x.fill();
      x.fillStyle = '#c81e1e'; x.beginPath(); x.ellipse(270, 300, 50, 22, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(242,194,0,.8)'; x.fillRect(220, 190, 100, 90); },
    plakette(x) {
      x.fillStyle = '#e8801a'; x.beginPath(); x.arc(190, 320, 125, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3;
      for (let i = 0; i < 18; i++) { const w = i / 18 * Math.PI * 2; x.beginPath(); x.moveTo(190 + 85 * Math.sin(w), 320 - 85 * Math.cos(w)); x.lineTo(190 + 118 * Math.sin(w), 320 - 118 * Math.cos(w)); x.stroke(); }
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = 'bold 30px Segoe UI, Arial'; x.fillText('Geprüft', 190, 312); x.font = '22px Segoe UI, Arial'; x.fillText('VDE 0701/0702', 190, 342); x.textAlign = 'left';
      x.strokeStyle = '#111'; x.lineWidth = 6; x.beginPath(); x.ellipse(268, 238, 26, 22, 0.4, 0, 6.6); x.stroke();
      x.save(); x.translate(300, 180); x.rotate(0.8); x.fillStyle = '#2b2b2b'; x.fillRect(-12, -70, 24, 90); x.fillStyle = '#111'; x.beginPath(); x.moveTo(-12, 20); x.lineTo(12, 20); x.lineTo(0, 42); x.fill(); x.fillStyle = '#c81e1e'; x.fillRect(-12, -82, 24, 14); x.restore(); },
  };
  const bilder = [
    ['1. Ausrüsten', ['Gleich hier hängen das Messgerät und das Klemmbrett mit den Prüfprotokollen. Nimm beides mit E.', 'Mit Tab öffnest und schließt du in der Halle das Protokoll des Geräts auf dem Prüfplatz, auch während du misst.'], ikon.ausruesten],
    ['2. Untersuchen', ['1. Geh zum Prüfplatz und drück E.', '2. Dreh das Gerät und schau es dir genau an.', '3. Mach die Sichtprüfung.', '4. Finde die Schutzklasse heraus.', '5. Trag Prüfanlass und Schutzklasse ins Protokoll ein.', '6. Kreuze jeden Punkt der Sichtprüfung als i.O. (in Ordnung) oder n.i.O. (nicht in Ordnung) an.'], ikon.geraet],
    ['3. Messen', ['Welche Messungen nötig sind, zeigt das Ablaufdiagramm auf den Metaplanwänden hinter dem Förderband. Mit Q siehst du es jederzeit groß.', 'Je nach Schutzklasse misst du den Schutzleiterwiderstand, den Isolationswiderstand und einen Ableitstrom: Schutzleiterstrom, Berührungsstrom oder Ersatzableitstrom.', 'Am Prüfling erklärt dir der Kasten „Wie messe ich?“ das Messgerät.', 'Trag jede Messung mit Grenzwert, Messwert und i.O. oder n.i.O. ins Protokoll ein.'], ikon.messen],
    ['4. Entscheiden', ['Speichere das Protokoll als PDF und leg es auf deinem Rechner ab. Dann öffnen sich die Abdeckungen am Pult.', 'Grün: Das Gerät besteht. Rot: Das Gerät fällt durch.'], ikon.entscheiden],
    ['5. Plakette kleben', ['Ein Gerät, das besteht, fährt zur Klebestation hinter dem Pult. Geh hin und drück E.', 'Markiere mit dem Edding auf der Prüfplakette Monat und Jahr der nächsten Prüfung.', 'Wie lang die Prüffrist ist, steht in der DGUV Vorschrift 3, Tabelle 1 B.', 'Prüf nicht früher als nötig, sonst belastest du den Betrieb unnötig.'], ikon.plakette],
  ];
  // Südwand neben der Eingangstür, von links nach rechts lesbar (Blick nach Süden: Osten ist links).
  // Reihenfolge an der Wand: Bild 1, Halter, Bild 2, Bild 3, dann um die Ecke Bild 4.
  // Zwischen Bild 1 und 2 hängen Messgerät und Klemmbrett.
  // Bild 4 hängt an der Westwand gleich um die Ecke, Bild 5 daneben (vor der Anlieferklappe)
  bilder.forEach(([t, abs, ik], i) => i < 3
    ? wandbild(gemaelde(t, abs, ik), 4.6, 3.41, [-10.1, -17.8, -22.7][i], 2.5, -3.2, Math.PI)
    : wandbild(gemaelde(t, abs, ik), 4.6, 3.41, WEST + 0.2, 2.5, [-5.8, -11.0][i - 3], Math.PI / 2));

  // ---------- Geräteablauf ----------
  function setzeGeraetAuf(x, y, z) { aktuell.modell.gruppe.position.set(x, y, z); }
  async function liefereAn() {
    const g = geraet();
    if (!g) { phase = 'fertig'; return; }
    phase = 'anliefern';
    zustaende[g.id] = R2.neuerZustand();
    aktuell = { g, modell: R2.baueModell(g) };
    aktuell.modell.gruppe.rotation.y = 0;
    G.add(aktuell.modell.gruppe);
    setzeGeraetAuf(WEST - 1.5, BAND_Y, PRUEFPLATZ.z);
    baender.haupt = true;
    const start = WEST - 1.5, dauer = (PRUEFPLATZ.x - start) / BAND_TEMPO;
    await tween(dauer, p => setzeGeraetAuf(start + (PRUEFPLATZ.x - start) * p, BAND_Y, PRUEFPLATZ.z));
    baender.haupt = false;
    phase = 'bereit';
    pgNeu = true;
    if (ctx.ortVon(ctx.spieler.x, ctx.spieler.z).id === 'raum2') melde(`Neues Gerät auf dem Prüfplatz: ${g.name}`);
  }

  ctx.interaktion({ x: PRUEFPLATZ.x, z: PRUEFPLATZ.z + 1.5, reichweite: 2.0,
    aktiv: () => phase === 'bereit',
    titel: () => 'Gerät untersuchen: ' + geraet().name,
    aktion() {
      const g = geraet();
      R2.ansicht.oeffne(ctx, g, zustaende[g.id], { hatMessgeraet, beiSchliessen: kabelWelt, protokoll: hatKlemmbrett ? oeffneProtokoll : null });
    } });

  // Tab öffnet und schließt das Protokoll, auch über der Geräteansicht
  const ebeneZeigt = (art) => ctx.ebeneOffen() && !!document.querySelector(`#ebeneInhalt > [data-art="${art}"]`);
  ctx.taste('Tab', () => {
    if (ebeneZeigt('protokoll')) { ctx.schliesseEbene(); return; }
    oeffneProtokoll();
  }, { immer: true });
  // Q: Ablaufdiagramm groß ansehen (auch über der Geräteansicht)
  ctx.taste('KeyQ', () => {
    if (ebeneZeigt('diagramm')) { ctx.schliesseEbene(); return; }
    const { fluss } = R2.diagramm.bilder();
    const el = document.createElement('div'); el.dataset.art = 'diagramm';
    el.innerHTML = '<h2 style="margin:0 0 8px;color:#004993">Ablaufdiagramm DIN VDE 0701/0702</h2><p style="margin:0 0 8px">Q schließt das Diagramm wieder.</p>';
    const i = document.createElement('img'); i.src = fluss.toDataURL(); i.style.cssText = 'width:100%;display:block;margin-bottom:10px;border:1px solid #ddd'; el.appendChild(i);
    el.insertAdjacentHTML('beforeend', R2.diagramm.erklaerungHtml());
    ctx.zeigeEbene(el);
  }, { immer: true });
  // G: Glossar (auch über anderen Fenstern)
  ctx.taste('KeyG', () => {
    if (R2.glossar.istOffen(ctx)) ctx.schliesseEbene(); else R2.glossar.oeffne(ctx);
  }, { immer: true });
  function oeffneProtokoll() {
    if (ctx.ortVon(ctx.spieler.x, ctx.spieler.z).id !== 'raum2') return;
    if (!hatKlemmbrett) { melde('Hol dir zuerst das Klemmbrett von der Wandhalterung neben der Tür.'); return; }
    if (phase !== 'bereit') { melde(phase === 'fertig' ? 'Alle Geräte sind geprüft.' : 'Gerade steht kein Gerät auf dem Prüfplatz.'); return; }
    const g = geraet();
    R2.protokoll.oeffne(ctx, g, {
      beiDruck() {
        // Unnötige Messungen: Hand 1 kommt und erklärt es, das Pult bleibt zu, das Protokoll bleibt ausgefüllt
        const daten = ctx.fortschritt.lesen('r2_prot_' + g.id, {});
        const zuviel = R2.protokoll.unnoetig(g, daten);
        if (zuviel.length) {
          statistik.gruende['Unnötige Messung eingetragen'] = (statistik.gruende['Unnötige Messung eingetragen'] || 0) + 1;
          ctx.fortschritt.schreiben('r2_statistik', statistik);
          ctx.schliesseEbene();
          if (ctx.panelOffen()) ctx.schliessePanel();
          const liste = zuviel.map(m => `<li>Zeile ${m.nr}: ${R2.protokoll.MESS_NAME[m.k]}</li>`).join('');
          const gruppe = g.loesung.folge.some(s => Array.isArray(s) && s.filter(k => R2.protokoll.messungen(daten).some(m => m.k === k)).length > 1);
          handErklaert(`<h2>Hand 1 hat eine Frage zu deinem Protokoll</h2>
            <p>Du hast Messungen eingetragen, die bei diesem Gerät nicht nötig sind:</p><ul>${liste}</ul>
            ${gruppe ? '<p>Wo das Ablaufdiagramm zwei Messungen zur Wahl stellt, reicht eine davon.</p>' : ''}
            <p>Dein Protokoll bleibt so, wie du es ausgefüllt hast. Nimm die überflüssigen Messungen heraus: Stell die Auswahl auf „bitte wählen“ und leere die Felder der Zeile.</p>
            <p>Im Protokoll stehen nur die Messungen aus dem Ablaufdiagramm, und zwar in seiner Reihenfolge: oben die erste Messung, darunter die nächste. Speichere das Protokoll danach noch einmal, dann öffnen sich die Abdeckungen am Pult.</p>`);
          return;
        }
        ctx.fortschritt.schreiben('r2_frei_' + g.id, true);
        melde('Protokoll gespeichert. Die Abdeckungen am Pult sind offen.', 5);
      },
      // Debug-Knopf im Protokoll: alles richtig ausgefüllt, Pult frei
      beiDebug() {
        statistik.debug = (statistik.debug || 0) + 1; ctx.fortschritt.schreiben('r2_statistik', statistik);
        ctx.fortschritt.schreiben('r2_frei_' + g.id, true);
        hatMessgeraet = true; ausruestung();
        melde(`Debug: Protokoll richtig ausgefüllt, Pult frei. Richtig ist ${g.defekt ? 'Rot' : 'Grün'}.`, 5);
      },
    });
  }

  // ---------- Prüfgerät auf dem Prüfplatz und Kabel in der Halle ----------
  let pgAufTisch = false;
  function kabelWelt() {
    if (weltKabel) { weltKabel.weg(); weltKabel = null; }
    weltSpitze.visible = false;
    if (!aktuell || phase !== 'bereit') return;
    const z = zustaende[aktuell.g.id];
    aktuell.modell.setzeBetrieb(R2.imBetrieb(aktuell.g, z));
    const m = aktuell.modell.gruppe;
    if (z.sonde && z.sondePunkt && pgAufTisch) {
      m.updateMatrixWorld(true);
      weltSpitze.position.copy(m.localToWorld(new THREE.Vector3(...z.sondePunkt)));
      weltSpitze.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...z.sondeNormale).normalize());
      weltSpitze.visible = true;
    }
    weltKabel = V.verkabelung(G, aktuell.modell, tischPG, netzdose);
    weltKabel.setze(z, { pgDa: pgAufTisch, spitze: weltSpitze.visible ? weltSpitze : null });
  }
  ctx.jedesBild(() => {
    const nah = hatMessgeraet && phase === 'bereit' && Math.hypot(ctx.spieler.x - PRUEFPLATZ.x, ctx.spieler.z - PRUEFPLATZ.z) < 4.5;
    if (nah === pgAufTisch && !pgNeu) return;
    pgNeu = false;
    pgAufTisch = nah;
    tischPG.visible = nah;
    handMG.visible = hatMessgeraet && !nah;
    ctx.haende.rechts.userData.halten = hatMessgeraet && !nah ? -1.0 : undefined;
    kabelWelt();
  });

  ctx.interaktion({ x: PULT.x, z: PULT.z + 1.2, reichweite: 1.6,
    aktiv: () => phase === 'bereit',
    titel: () => frei() ? 'Entscheiden: grün oder rot' : 'Pult gesperrt',
    aktion() {
      if (!frei()) { melde('Die Abdeckungen öffnen sich erst, wenn du das Protokoll als PDF gespeichert hast.'); return; }
      const el = document.createElement('div');
      el.innerHTML = `<h2>${geraet().name}</h2><p>Wie lautet dein Prüfergebnis?</p>
        <div style="display:flex;gap:16px;margin-top:14px">
          <button type="button" class="ja" style="flex:1;background:#16a34a;font-size:18px;padding:18px">Grün: Gerät besteht</button>
          <button type="button" class="nein" style="flex:1;background:#c81e1e;font-size:18px;padding:18px">Rot: Gerät fällt durch</button></div>`;
      el.querySelector('.ja').onclick = () => { ctx.schliessePanel(); entscheide(true); };
      el.querySelector('.nein').onclick = () => { ctx.schliessePanel(); entscheide(false); };
      ctx.zeigePanel(el);
    } });

  // ---------- Klebestation (nach dem Pult, vor der Weiche) ----------
  // Grün und richtig: Das Gerät fährt zur Klebestation. Die SuS legen das Prüfintervall fest
  // (DGUV Vorschrift 3, Tabelle 1 B), beschriften die Prüfplakette mit dem Edding und kleben sie auf.
  // Bei falscher Frist kommt Hand 1 und schickt sie zum Nacharbeiten zurück.
  const KLEBE = { x: -15.2, z: -13.35 };
  ctx.box(1.8, 0.95, 0.7, 0x8a6a45, KLEBE.x, 0, KLEBE.z);
  quader(1.9, 0.05, 0.8, 0xb8946a, KLEBE.x, 0.95, KLEBE.z);
  // Plakettenrolle, Edding und Datumsanzeige auf dem Tisch
  mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 24), 0xe8801a, KLEBE.x - 0.6, 1.03, KLEBE.z + 0.05);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), 0xd9d9d9, KLEBE.x - 0.6, 1.07, KLEBE.z + 0.05);
  { const e = quader(0.03, 0.03, 0.16, 0x1a1a1a, KLEBE.x + 0.35, 1.0, KLEBE.z + 0.15); e.rotation.y = 0.5;
    const k = quader(0.032, 0.032, 0.05, 0xc81e1e, KLEBE.x + 0.35, 1.0, KLEBE.z + 0.15); k.rotation.y = 0.5; k.translateZ(0.07); }
  quader(0.5, 0.06, 0.06, 0x333333, KLEBE.x + 0.05, 1.0, KLEBE.z - 0.15);
  const datumCv = document.createElement('canvas'); datumCv.width = 256; datumCv.height = 128;
  const datumTex = new THREE.CanvasTexture(datumCv); datumTex.colorSpace = THREE.SRGBColorSpace;
  quader(0.62, 0.34, 0.04, 0x222222, KLEBE.x + 0.05, 1.2, KLEBE.z - 0.2);
  const datumAnzeige = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.28), new THREE.MeshBasicMaterial({ map: datumTex }));
  datumAnzeige.position.set(KLEBE.x + 0.05, 1.2, KLEBE.z - 0.178); G.add(datumAnzeige);
  let datumLetzt = '';
  function zeichneDatum() {
    const h = R2.klebe.heute(), t = R2.klebe.datumText(h);
    const zeit = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    if (t + zeit === datumLetzt) return; datumLetzt = t + zeit;
    const x = datumCv.getContext('2d'); x.fillStyle = '#10261a'; x.fillRect(0, 0, 256, 128);
    x.fillStyle = '#5dff9a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold 44px Consolas, monospace'; x.fillText(t, 128, 48); x.font = 'bold 34px Consolas, monospace'; x.fillText(zeit, 128, 96);
    datumTex.needsUpdate = true;
  }
  zeichneDatum();
  const sKlebe = ctx.schild('Klebestation', '#e8801a', 1.2, 0.26); sKlebe.position.set(KLEBE.x, 1.75, KLEBE.z - 0.45);
  quader(0.06, 0.7, 0.06, 0x555555, KLEBE.x, 0.95, KLEBE.z - 0.45);
  let klebeWartet = null;                  // { g, fertig, beschaeftigt } solange ein Gerät an der Klebestation steht
  // Info oben links beim Prüfling (auch bei geschlossenem Fenster, solange das Gerät wartet)
  const klebeInfo = document.createElement('div');
  klebeInfo.style.cssText = 'position:fixed;left:12px;top:56px;width:290px;background:rgba(255,255,255,.93);border-radius:8px;padding:8px 12px;box-shadow:0 2px 8px rgba(0,0,0,.25);display:none;z-index:4';
  document.body.appendChild(klebeInfo);
  let klebeInfoFuer = null;
  ctx.jedesBild(() => {
    const zeig = !!klebeWartet && !ctx.panelOffen();
    if (zeig && klebeInfoFuer !== klebeWartet.g.id) { klebeInfo.innerHTML = R2.klebe.infoHtml(klebeWartet.g); klebeInfoFuer = klebeWartet.g.id; }
    klebeInfo.style.display = zeig ? 'block' : 'none';
    if (!zeig) klebeInfoFuer = null;
    zeichneDatum();
  });
  async function klebeAblauf(g) {
    const m = aktuell.modell.gruppe;
    baender.haupt = true;
    const sx = m.position.x;
    await tween((KLEBE.x - sx) / BAND_TEMPO, p => { m.position.x = sx + (KLEBE.x - sx) * p; });
    baender.haupt = false;
    melde('Das Gerät wartet an der Klebestation. Beschrifte die Prüfplakette.', 6);
    await new Promise(fertig => { klebeWartet = { g, fertig, beschaeftigt: false }; });
    klebeWartet = null;
  }
  // Plakette als flache Scheibe auf die Vorderseite des Geräts kleben
  async function klebeAuf(canvas) {
    const m = aktuell.modell.gruppe;
    const kopie = document.createElement('canvas'); kopie.width = kopie.height = 256;
    kopie.getContext('2d').drawImage(canvas, 0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(kopie); tex.colorSpace = THREE.SRGBColorSpace;
    const scheibe = new THREE.Mesh(new THREE.CircleGeometry(0.11, 32), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    const box = new THREE.Box3().setFromObject(m), p0 = m.position;
    const ziel = new THREE.Vector3(0, Math.min(0.45, (box.max.y - box.min.y) * 0.5) + (box.min.y - p0.y), box.max.z - p0.z + 0.01);
    const start = new THREE.Vector3(KLEBE.x - p0.x - 0.6, 1.2 - p0.y, KLEBE.z - p0.z + 0.2);
    scheibe.position.copy(start); m.add(scheibe);
    await tween(0.9, p => { scheibe.position.lerpVectors(start, ziel, glatt(p)); scheibe.position.y += Math.sin(p * Math.PI) * 0.25; });
  }
  ctx.interaktion({ x: KLEBE.x, z: KLEBE.z + 1.2, reichweite: 1.7,
    aktiv: () => !!klebeWartet && !klebeWartet.beschaeftigt,
    titel: () => 'Prüfplakette beschriften und aufkleben',
    aktion() {
      const w = klebeWartet;
      R2.klebe.oeffne(ctx, w.g, { async beiKleben(res) {
        w.beschaeftigt = true;
        ctx.schliessePanel(); ctx.schliesseEbene();
        if (!res.ok) {
          zaehle(w.g.id, 'plakette');
          statistik.plakette = (statistik.plakette || 0) + 1; ctx.fortschritt.schreiben('r2_statistik', statistik);
          // erster Fehlversuch: nur Hinweis auf die Tabelle mit Stichwörtern, ab dem zweiten: Erklärung mit richtigem Wert
          w.fehlversuche = (w.fehlversuche || 0) + 1;
          await handErklaert(w.fehlversuche < 2
            ? `<h2>Hand 1</h2><p>Stopp! So kann ich das Gerät nicht eintüten.</p><p>${R2.klebe.hinweis(w.g, res)}</p><p>Arbeite die Plakette bitte noch einmal nach. Mit „DGUV-Tabelle ansehen“ an der Klebestation kannst du die Tabelle aufklappen.</p>`
            : `<h2>Hand 1</h2><p>Stopp! Das stimmt leider immer noch nicht.</p><p>${res.text}</p><p>${R2.klebe.loesungText(w.g)}</p><p>Arbeite die Plakette bitte noch einmal nach.</p>`);
          w.beschaeftigt = false;
          return;
        }
        await klebeAuf(res.canvas);
        melde(`Plakette aufgeklebt. Nächste Prüfung: ${String(res.monat).padStart(2, '0')}/${res.jahr}`, 4);
        await warte(0.6);
        w.fertig();
      } });
    } });

  async function druecke(knopf) {
    await tween(0.15, p => { knopf.position.y = 1.09 - 0.05 * p; });
    await tween(0.15, p => { knopf.position.y = 1.04 + 0.05 * p; });
  }

  // ---------- Hinweise nach Fehlabgaben (gestaffelt) ----------
  // Geräte 1 bis 3: bei jeder Fehlabgabe der genaue Grund mit Lösung (Einführung).
  // Geräte 4 und 5: grober Hinweis, ab der 3. Fehlabgabe an diesem Gerät die Lösung.
  // Ab Gerät 6: kein Hinweis, ab der 3. Fehlabgabe ein grober Hinweis, ab der 5. die Lösung.
  // Verratene Lösungen ab Gerät 4 stehen im Zertifikat.
  const fehlabgaben = (g) => { const s = statistik.geraete[g.id] || {}; return (s.gruen || 0) + (s.rot || 0) + (s.protokoll || 0); };
  function hinweisStufe(g) {
    const pos = R2.GERAETE.indexOf(g), n = fehlabgaben(g);
    if (pos < 3) return 'einfuehrung';
    if (pos < 5) return n >= 3 ? 'loesung' : 'grob';
    return n >= 5 ? 'loesung' : n >= 3 ? 'grob' : 'keine';
  }
  // genau/grob: Listen mit Texten, art: Anlass fürs Zertifikat. Rückgabe: HTML fürs Fenster oder ''
  function hinweisHtml(g, genau, grob, art) {
    const stufe = hinweisStufe(g);
    if (stufe === 'keine') return '';
    if (stufe === 'loesung') {
      (statistik.verraten ||= []).push({ id: g.id, nr: fehlabgaben(g), art, texte: genau });
      zaehle(g.id, 'loesung');
    }
    const kopf = stufe === 'grob' ? 'Ein Hinweis von Hand 1' : stufe === 'loesung' ? 'Hand 1 verrät dir die Lösung' : 'Hand 1 erklärt dir, was nicht gestimmt hat';
    const liste = (stufe === 'grob' ? grob : genau).map(t => `<li>${t}</li>`).join('');
    return `<h2>${kopf}</h2><ul>${liste}</ul>`;
  }
  function entscheidungsHinweis(g, besteht) {
    const genau = besteht ? [`Das Gerät war defekt: ${g.grund}.`] : ['Das Gerät war in Ordnung. Sichtprüfung und alle Messwerte liegen innerhalb der Grenzwerte.'];
    const grob = besteht ? ['Das Gerät hatte einen Mangel. Schau dir Sichtprüfung und Messwerte noch einmal an.']
      : ['Vergleiche deine Messwerte noch einmal mit den Grenzwerten. Liegt wirklich ein Mangel vor?'];
    const h = hinweisHtml(g, genau, grob, 'Falsche Entscheidung');
    if (h) ctx.zeigePanel(h);
  }

  async function entscheide(besteht) {
    const g = geraet();
    phase = 'auswertung';
    const richtig = besteht === !g.defekt;
    await druecke(besteht ? knopfG : knopfR);
    if (weltKabel) { weltKabel.weg(); weltKabel = null; } weltSpitze.visible = false;
    // Fehlerfreies Gerät abgenommen: Protokoll muss vollständig und richtig sein.
    // Defektes Gerät aussortiert: Der Mangel muss im Protokoll stehen.
    if (besteht !== g.defekt) {
      const daten = ctx.fortschritt.lesen('r2_prot_' + g.id, {});
      const fehler = besteht ? R2.protokoll.pruefe(g, daten) : R2.protokoll.pruefeMangel(g, daten);
      if (fehler.length) {
        console.info('Prüfprotokoll fehlerhaft:', fehler);
        zaehle(g.id, 'protokoll');
        for (const k of new Set(fehler.map(f => f.split(':')[0]))) statistik.gruende[k] = (statistik.gruende[k] || 0) + 1;
        ctx.fortschritt.schreiben('r2_statistik', statistik);
        ctx.fortschritt.schreiben('r2_frei_' + g.id, false);
        await protokollSchelte(hinweisHtml(g, R2.protokoll.fehlerTexte(g, fehler, true), R2.protokoll.fehlerTexte(g, fehler, false), 'Falsches Protokoll'));
        phase = 'bereit';
        kabelWelt();
        return;
      }
    }
    sirene(richtig ? 'gruen' : 'rot', richtig ? 7 : 9);
    aktuell.modell.setzeBetrieb(false);
    await stelleWeiche(besteht);
    if (besteht && !g.defekt) await klebeAblauf(g);
    if (besteht) await wichtelAblauf(g.defekt); else await katapultAblauf();
    G.remove(aktuell.modell.gruppe); aktuell = null;
    const warWiederholung = wiederholung !== null;
    if (richtig) {
      if (warWiederholung) wiederholung = null;
      else { index++; ctx.fortschritt.schreiben('r2_index', index); }
    } else {
      ctx.fortschritt.schreiben('r2_frei_' + g.id, false);
      zaehle(g.id, besteht ? 'gruen' : 'rot');
      if (besteht) {
        await zeigeBinde('Das Gerät war defekt und ist beim Anheben explodiert.<br><span style="font-size:18px;font-weight:600">Prüfe das Gerät noch einmal. Ein Ersatzgerät mit demselben Fehler kommt gleich.</span>', 7);
        entscheidungsHinweis(g, besteht);
      } else {
        await zeigeBinde('Das Gerät war in Ordnung. Für die Neuanschaffung bekommst du minus 1000 Aura.<br><span style="font-size:18px;font-weight:600">Prüfe das Gerät noch einmal.</span>', 8);
        entscheidungsHinweis(g, besteht);
      }
    }
    if (index >= R2.GERAETE.length && wiederholung === null) {
      phase = 'fertig';
      if (warWiederholung) { melde('Wiederholungsprüfung abgeschlossen.'); return; }
      ctx.fortschritt.erledigt('raum2');
      ctx.zeigePanel('<h2>Prüfhalle geschafft</h2><p>Du hast alle Geräte richtig beurteilt. Die Veranstaltungswichtel sind stolz auf dich.</p><p>Dein Zertifikat holst du am Drucker neben der Tür ab.</p>');
      return;
    }
    await warte(1.0);
    liefereAn();
  }

  // Ein Wichtel reißt der Figur das Protokoll aus der Hand und haut es ihr auf den Kopf
  // Hand 1 kommt von ihrem Platz zur Spielfigur, erklärt etwas im Fenster und geht danach zurück
  async function handErklaert(inhalt) {
    const sp = ctx.spieler;
    ctx.steuerung(false);
    const w = wichtel[0];
    const heim = w.position.clone().setY(0);
    const vorBand = new THREE.Vector3(heim.x, 0, PRUEFPLATZ.z - 1.4);
    const hinterBand = new THREE.Vector3(heim.x, 0, PRUEFPLATZ.z + 1.4);
    const richt = new THREE.Vector3(hinterBand.x - sp.x, 0, hinterBand.z - sp.z);
    if (richt.lengthSq() < 0.01) richt.set(0, 0, -1);
    richt.normalize();
    const ziel = new THREE.Vector3(sp.x + richt.x * 1.1, 0, sp.z + richt.z * 1.1);
    sp.richtung = Math.atan2(richt.x, richt.z);
    const lauf = (a, b, hopsen = false) => {
      w.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      return tween(a.distanceTo(b) / 4.5 + 0.01, (p, dt) => {
        w.position.lerpVectors(a, b, p); w.position.y = hopsen ? Math.sin(p * Math.PI) * 1.4 : 0;
        laufAnim(w, dt, 2.8);
      });
    };
    await lauf(heim, vorBand); await lauf(vorBand, hinterBand, true); await lauf(hinterBand, ziel);
    stehAnim(w);
    w.rotation.y = Math.atan2(sp.x - w.position.x, sp.z - w.position.z);
    w.userData.armR.rotation.x = -1.4;                 // zeigt auf das Klemmbrett
    await warte(0.3);
    ctx.steuerung(true);
    ctx.zeigePanel(inhalt, async () => {
      w.userData.armR.rotation.x = 0;
      const a = w.position.clone().setY(0);
      await lauf(a, hinterBand); await lauf(hinterBand, vorBand, true); await lauf(vorBand, heim);
      w.position.y = 0; w.rotation.y = 0; stehAnim(w);
    });
  }

  async function protokollSchelte(hinweis = '') {
    const sp = ctx.spieler;
    const { kopf, gesicht } = ctx.figur;
    ctx.steuerung(false);
    // Hand 1 kommt von ihrem Platz, hüpft über das Förderband und läuft zur Spielfigur
    const w = wichtel[0];
    const heim = w.position.clone().setY(0);
    const vorBand = new THREE.Vector3(heim.x, 0, PRUEFPLATZ.z - 1.4);
    const hinterBand = new THREE.Vector3(heim.x, 0, PRUEFPLATZ.z + 1.4);
    const richt = new THREE.Vector3(hinterBand.x - sp.x, 0, hinterBand.z - sp.z);
    if (richt.lengthSq() < 0.01) richt.set(0, 0, -1);
    richt.normalize();
    const ziel = new THREE.Vector3(sp.x + richt.x * 0.95, 0, sp.z + richt.z * 0.95);
    sp.richtung = Math.atan2(richt.x, richt.z);
    // Klemmbrett: aus der Hand der Figur, sonst bringt der Wichtel eins von der Wand mit
    const kb = baueKlemmbrett(); kb.scale.setScalar(0.8); G.add(kb);
    const hand = () => w.position.clone().add(new THREE.Vector3(Math.sin(w.rotation.y) * 0.2, 0.55, Math.cos(w.rotation.y) * 0.2));
    const hatteKB = hatKlemmbrett;
    kb.visible = !hatteKB;
    const lauf = (a, b, hopsen = false) => {
      w.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      return tween(a.distanceTo(b) / 4.5 + 0.01, (p, dt) => {
        w.position.lerpVectors(a, b, p); w.position.y = hopsen ? Math.sin(p * Math.PI) * 1.4 : 0;
        laufAnim(w, dt, 2.8); kb.position.copy(hand()); kb.rotation.set(0, w.rotation.y, 0);
      });
    };
    await lauf(heim, vorBand); await lauf(vorBand, hinterBand, true); await lauf(hinterBand, ziel);
    stehAnim(w);
    w.rotation.y = Math.atan2(sp.x - w.position.x, sp.z - w.position.z);
    await warte(0.25);
    if (hatteKB) {
      const von = handKB.getWorldPosition(new THREE.Vector3());
      hatKlemmbrett = false; ausruestung(); wandKB.visible = false;
      kb.visible = true;
      await tween(0.25, p => { kb.position.lerpVectors(von, hand(), glatt(p)); });
    }
    // hochspringen und zuschlagen
    const kopfOben = new THREE.Vector3(sp.x, sp.y + 2.13, sp.z);
    await tween(0.35, p => {
      w.position.y = Math.sin(p * Math.PI / 2) * 1.3;
      kb.position.copy(w.position).add(new THREE.Vector3(0, 1.55, 0));
      kb.rotation.set(0.6 * p, w.rotation.y, 0);
    });
    const oben = kb.position.clone();
    await tween(0.12, p => {
      kb.position.lerpVectors(oben, kopfOben, p);
      kb.rotation.set(0.6 - (Math.PI / 2 + 0.6) * p, w.rotation.y, 0);
    });
    const k0 = kopf.position.y, g0 = gesicht.position.y;
    kopf.scale.y = 0.6; kopf.position.y = k0 - 0.1; gesicht.position.y = g0 - 0.1;
    await tween(0.35, p => { w.position.y = 1.3 * (1 - p * p); });
    // Sternchen kreisen über dem Kopf
    const form = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.08 : 0.2, a = i * Math.PI / 5 - Math.PI / 2;
      i ? form.lineTo(Math.cos(a) * r, Math.sin(a) * r) : form.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const sterne = new THREE.Group(); sterne.position.set(sp.x, sp.y + 2.45, sp.z); G.add(sterne);
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Mesh(new THREE.ShapeGeometry(form), new THREE.MeshBasicMaterial({ color: 0xffd23f, side: THREE.DoubleSide }));
      const a = i * Math.PI * 2 / 5; s.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55); sterne.add(s);
    }
    await tween(2.2, (p, dt) => {
      sterne.rotation.y += dt * 5;
      sterne.children.forEach((s, i) => { s.rotation.y -= dt * 5; s.position.y = Math.sin(p * 20 + i) * 0.05; });
    });
    G.remove(sterne);
    // Kopf richten, Klemmbrett zurück in die Hand
    await tween(0.3, p => { kopf.scale.y = 0.6 + 0.4 * p; kopf.position.y = k0 - 0.1 * (1 - p); gesicht.position.y = g0 - 0.1 * (1 - p); });
    const kv = kb.position.clone();
    await tween(0.3, p => { kb.position.lerpVectors(kv, handKB.getWorldPosition(new THREE.Vector3()), p); });
    G.remove(kb);
    hatKlemmbrett = true; ausruestung();
    ctx.steuerung(true);
    // Hand 1 geht zurück auf ihren Platz
    (async () => {
      const a = w.position.clone().setY(0);
      await lauf(a, hinterBand); await lauf(hinterBand, vorBand, true); await lauf(vorBand, heim);
      w.position.y = 0; w.rotation.y = 0; stehAnim(w);
    })();
    await zeigeBinde('Prüfprotokoll bitte neu ausfüllen.<br>Und zwar vollständig!', 6);
    if (hinweis) ctx.zeigePanel(hinweis);
  }

  async function katapultAblauf() {
    const m = aktuell.modell.gruppe;
    // Band zum Katapult
    baender.haupt = true;
    const sx = m.position.x;
    await tween((BAND_ENDE_X - 0.6 - sx) / BAND_TEMPO, p => { m.position.x = sx + (BAND_ENDE_X - 0.6 - sx) * p; });
    baender.haupt = false;
    // in den Löffel heben, dabei geht der Rollladen hoch
    rollladen(true, 1.0);
    const loeffelWelt = () => loeffel.getWorldPosition(new THREE.Vector3());
    const a = m.position.clone();
    await tween(0.8, p => { const b = loeffelWelt(); m.position.lerpVectors(a, b.setY(b.y + 0.08), glatt(p)); m.position.y += Math.sin(p * Math.PI) * 0.6; });
    await warte(0.4);
    // Abschuss
    let los = false; const v = new THREE.Vector3(); let vorher = loeffelWelt();
    await tween(0.45, (p, dt) => {
      arm.rotation.x = ARM_RUHE + (-2.0 - ARM_RUHE) * (p * p);
      const jetzt = loeffelWelt();
      if (!los) {
        m.position.copy(jetzt).setY(jetzt.y + 0.08);
        if (arm.rotation.x < -1.45) { los = true; v.copy(jetzt).sub(vorher).divideScalar(Math.max(dt, 0.001)); v.set(0, 4, -13); }
      }
      vorher = jetzt;
    });
    // Flug durchs Fenster
    const drall = new THREE.Vector3(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3);
    await tween(2.2, (p, dt) => {
      if (!m.visible) return;
      v.y -= 9.81 * dt; m.position.addScaledVector(v, dt);
      if (m.position.z < NORD - 2.2) { m.visible = false; ofenFauchen(); return; }
      m.rotation.x += drall.x * dt; m.rotation.y += drall.y * dt; m.rotation.z += drall.z * dt;
      if (m.position.y < 0) { m.position.y = 0; v.multiplyScalar(0.4); v.y = Math.abs(v.y); }
    });
    tween(1.2, p => { arm.rotation.x = -2.0 + (ARM_RUHE + 2.0) * glatt(p); });
    rollladen(false, 1.0);
  }

  async function wichtelAblauf(defekt) {
    const m = aktuell.modell.gruppe;
    // Hauptband bis zur Weiche, dann in den Abzweig
    baender.haupt = true;
    const sx = m.position.x;
    await tween((WEICHE_X - sx) / BAND_TEMPO, p => { m.position.x = sx + (WEICHE_X - sx) * p; m.rotation.y = -0.6 * Math.max(0, p - 0.7) / 0.3; });
    baender.haupt = false;
    baender.zweig = true;
    const sz = m.position.z, ez = ZWEIG_ENDE_Z + 0.5;
    await tween((sz - ez) / BAND_TEMPO, p => { m.position.z = sz + (ez - sz) * p; m.rotation.y = -0.6 * (1 - p); });
    baender.zweig = false;
    stelleWeiche(false);
    // Wichtel holen das Gerät
    await wichtelGehen([{ x: WEICHE_X - 1.0, z: ZWEIG_ENDE_Z + 0.2 }, { x: WEICHE_X + 1.0, z: ZWEIG_ENDE_Z + 0.2 }]);
    wichtel.forEach((w, i) => { w.rotation.y = i ? -Math.PI / 2 : Math.PI / 2; w.userData.armL.rotation.x = w.userData.armR.rotation.x = -2.2; });
    if (defekt) { await explosion(m); return; }
    const kiste = baueCase(); kiste.position.set(CASE_POS.x, 0, CASE_POS.z);
    const a = m.position.clone(), b = new THREE.Vector3(CASE_POS.x, 0.12, CASE_POS.z);
    await tween(1.4, p => { m.position.lerpVectors(a, b, glatt(p)); m.position.y += Math.sin(p * Math.PI) * 0.5; m.scale.setScalar(1 - 0.3 * p); });
    await tween(0.6, p => { kiste.userData.deckel.rotation.x = -1.8 * (1 - p); });
    // Wichtel stellen sich hinter das Case und schieben es nach Norden durch ihre Tür
    await wichtelGehen([{ x: CASE_POS.x - 0.3, z: CASE_POS.z + 0.75 }, { x: CASE_POS.x + 0.3, z: CASE_POS.z + 0.75 }]);
    wichtel.forEach(w => { w.rotation.y = Math.PI; w.userData.armL.rotation.x = w.userData.armR.rotation.x = -1.5; });
    const strecke = (WICHTELTUER.z - 3) - kiste.position.z;
    const kz = kiste.position.z, mz = m.position.z, wz = wichtel.map(w => w.position.z);
    await tween(Math.abs(strecke) / 2.2, (p, dt) => {
      kiste.position.z = kz + strecke * p; m.position.z = mz + strecke * p;
      wichtel.forEach((w, i) => { w.position.z = wz[i] + strecke * p; laufAnim(w, dt); w.userData.armL.rotation.x = w.userData.armR.rotation.x = -1.5; });
    });
    G.remove(kiste);
    wichtel.forEach(w => G.remove(w));
    await warte(1.2);
    wichtelKommen();
  }

  async function explosion(m) {
    const pos = m.position.clone();
    await tween(0.5, p => { m.position.y = pos.y + 0.4 * p; });
    G.remove(m);
    // Feuerball und Rauch
    const teile = [];
    for (let i = 0; i < 60; i++) {
      const feuer = i < 40;
      const k = new THREE.Mesh(new THREE.SphereGeometry(feuer ? 0.18 : 0.3, 8, 6),
        new THREE.MeshBasicMaterial({ color: feuer ? [0xffd23f, 0xff8c1a, 0xff3b1a][i % 3] : 0x444444, transparent: true, opacity: 1 }));
      k.position.copy(pos).add(new THREE.Vector3(0, 0.5, 0));
      k.userData.v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + (feuer ? 0.2 : 0.6), Math.random() - 0.5).multiplyScalar(feuer ? 7 : 3);
      G.add(k); teile.push(k);
    }
    const blitz = new THREE.PointLight(0xffa040, 200, 25, 1.5); blitz.position.copy(pos).setY(2); G.add(blitz);
    // Wichtel verkohlen
    for (const w of wichtel) for (const t of w.userData.teile) { t.material = t.material.clone(); t.material.color.set(0x161616); }
    await tween(1.6, (p, dt) => {
      blitz.intensity = 200 * (1 - p);
      for (const k of teile) { k.position.addScaledVector(k.userData.v, dt); k.userData.v.multiplyScalar(0.94); k.scale.setScalar(1 + p * 3); k.material.opacity = 1 - p; }
    });
    teile.forEach(k => G.remove(k)); G.remove(blitz);
    // kurz verdattert stehen, dann weinen und weglaufen
    wichtel.forEach(w => { w.rotation.y = 0; stehAnim(w); });
    await warte(1.4);
    const traenen = [];
    const traenenTimer = { an: true };
    const traenenLoop = () => {
      if (!traenenTimer.an) return;
      for (const w of wichtel) for (const dx of [-0.06, 0.06]) {
        const t = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0x4fb3ff }));
        const off = new THREE.Vector3(dx, 0.8, 0.14).applyAxisAngle(new THREE.Vector3(0, 1, 0), w.rotation.y);
        t.position.copy(w.position).add(off);
        t.userData.v = off.clone().setY(0).normalize().multiplyScalar(0.8).setY(1.2);
        G.add(t); traenen.push(t);
      }
      setTimeout(traenenLoop, 120);
    };
    traenenLoop();
    const tropfen = ctx.jedesBild;
    let traenenUpdate = true;
    tropfen(dt => {
      if (!traenenUpdate) return;
      for (const t of [...traenen]) {
        t.userData.v.y -= 9.81 * dt; t.position.addScaledVector(t.userData.v, dt);
        if (t.position.y < 0) { G.remove(t); traenen.splice(traenen.indexOf(t), 1); }
      }
    });
    await warte(1.2);
    await wichtelGehen([{ x: WICHTELTUER.x - 0.3, z: WICHTELTUER.z + 1 }, { x: WICHTELTUER.x + 0.3, z: WICHTELTUER.z + 1 }], 4.5);
    await wichtelGehen([{ x: WICHTELTUER.x - 0.3, z: WICHTELTUER.z - 3 }, { x: WICHTELTUER.x + 0.3, z: WICHTELTUER.z - 3 }], 4.5);
    traenenTimer.an = false;
    wichtel.forEach(w => G.remove(w));
    await warte(1.0);
    traenen.forEach(t => G.remove(t)); traenen.length = 0; traenenUpdate = false;
    handNr = ((handNr + 1) % 10) + 1;
    ctx.fortschritt.schreiben('r2_hand', handNr);
    wichtelKommen();
  }

  // Lamellenvorhang wackelt, wenn etwas durchfährt; HUD aktualisieren
  ctx.jedesBild(() => {
    zeigeHud();
    const naeh = aktuell && aktuell.modell.gruppe.position.x < WEST + 1.5 && phase === 'anliefern';
    G.children.forEach(o => { if (o.userData.lamelle) o.rotation.z = naeh ? Math.sin(performance.now() / 90 + o.position.z * 3) * 0.3 : 0; });
  });

  // Zugriff für Tests in der Browserkonsole
  R2.test = { entscheide, klebe: () => klebeWartet, klebeAuf, klebeAblauf, phase: () => phase, aktuell: () => aktuell, zustaende,
    ausruesten() { hatMessgeraet = hatKlemmbrett = true; ausruestung(); },
    frei(id) { ctx.fortschritt.schreiben('r2_frei_' + id, true); },
    zeige(i) { const g = R2.GERAETE[i]; R2.ansicht.oeffne(ctx, g, R2.neuerZustand(), { hatMessgeraet: true }); } };

  // ---------- Aufsteller am Eingang: erst die Gemälde ansehen ----------
  {
    const AUF = { x: -6, z: -7.0 };
    const c = document.createElement('canvas'); c.width = 512; c.height = 720; const x = c.getContext('2d');
    x.fillStyle = '#fff6d6'; x.fillRect(0, 0, 512, 720);
    x.fillStyle = '#004993'; x.fillRect(0, 0, 512, 120);
    x.fillStyle = '#fff'; x.font = 'bold 60px Segoe UI, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Willkommen', 256, 62);
    x.fillStyle = '#202020'; x.font = 'bold 50px Segoe UI, Arial';
    x.fillText('Sieh dir erst', 256, 200); x.fillText('die Gemälde', 256, 262); x.fillText('an der Wand an', 256, 324);
    x.fillStyle = '#f39100'; x.beginPath();
    x.moveTo(60, 530); x.lineTo(210, 410); x.lineTo(210, 490); x.lineTo(450, 490); x.lineTo(450, 570); x.lineTo(210, 570); x.lineTo(210, 650); x.closePath(); x.fill();
    x.strokeStyle = '#8a4f00'; x.lineWidth = 6; x.stroke();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const aufG = new THREE.Group(); aufG.position.set(AUF.x, 0, AUF.z); aufG.scale.setScalar(2.0); G.add(aufG);   // groß, direkt vor der Tür
    for (const [seite, tilt] of [[1, -0.22], [-1, 0.22]]) {
      const brett = new THREE.Group(); brett.position.set(0, 0.5, seite * 0.12); brett.rotation.x = tilt; aufG.add(brett);
      const rahmen = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.0, 0.04), mat(0xf2c200)); brett.add(rahmen);
      if (seite === 1) {
        const bild = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.9), new THREE.MeshBasicMaterial({ map: tex }));
        bild.position.z = 0.022; brett.add(bild);
      }
    }
    ctx.sperre(AUF.x - 0.8, AUF.z - 0.5, AUF.x + 0.8, AUF.z + 0.5, 2.2);
  }
  // ---------- Einrichtung: Lager und Werkstatt eines Veranstaltungstechnikers (nur Deko, bewusst nicht überladen) ----------
  {
    const kiste = (w, h, d, farbe, x, y, z, ry = 0) => { const m = quader(w, h, d, farbe, x, y + h / 2, z); m.rotation.y = ry; return m; };
    // Canva-Texturen auf Holz und Gummi (Kachelgröße in Metern)
    const O = window.LF2.optik;
    const belag = (m, name, farbe, groesse) => { if (O && O.textur(name)) { m.material = O.material(name, farbe); O.weltUV(m, groesse); } return m; };
    // Flightcases in der Südwestecke: schwarz mit Alukanten und Rollen
    const flightcase = (x, y, z, w = 1.0, h = 0.7, d = 0.8, beschriftung) => {
      ctx.box(w, h, d, 0x2a2a2e, x, y, z);
      for (const dy of [0.02, h - 0.02]) quader(w + 0.02, 0.04, d + 0.02, 0x9aa0a6, x, y + dy, z);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) quader(0.05, h, 0.05, 0x9aa0a6, x + sx * w / 2, y + h / 2, z + sz * d / 2);
      for (const sx of [-0.18, 0.18]) quader(0.1, 0.06, 0.02, 0x9aa0a6, x + sx, y + h * 0.62, z + d / 2 + 0.012);   // Schnappverschlüsse
      if (beschriftung) { const s = ctx.schild(beschriftung, '#f2c200', 0.5, 0.14); s.position.set(x, y + h * 0.3, z + d / 2 + 0.02); }
    };
    flightcase(-26.2, 0, -4.0, 1.0, 0.7, 0.8);
    flightcase(-26.2, 0, -5.25, 1.0, 0.7, 0.8);
    flightcase(-26.2, 0.7, -4.6, 0.9, 0.5, 0.7);
    // Euro-Palette mit Kisten
    belag(ctx.box(0.8, 0.14, 1.2, 0xb08a54, -25.8, 0, -6.9), 'holz', 0xe0c49a, 0.7);
    belag(ctx.box(0.7, 0.5, 0.5, 0x8a6a45, -25.8, 0.14, -7.15), 'holz', 0xb08a60, 0.5);
    ctx.box(0.5, 0.35, 0.5, 0x555a60, -25.8, 0.14, -6.55);
    // Traversenstück, liegend an der Westwand
    {
      const L = 2.0, x0 = -26.1, z0 = -10.2;
      for (const [dx, dy] of [[-0.15, 0.03], [0.15, 0.03], [-0.15, 0.33], [0.15, 0.33]]) { const r = mesh(new THREE.CylinderGeometry(0.025, 0.025, L, 8), 0xc4c9cf, x0 + dx, dy + 0.025, z0); r.rotation.x = Math.PI / 2; }
      for (let i = 0; i < 9; i++) for (const dx of [-0.15, 0.15]) { const r = quader(0.015, 0.34, 0.015, 0xc4c9cf, x0 + dx, 0.2, z0 - L / 2 + 0.1 + i * 0.225); r.rotation.z = (i % 2 ? 0.7 : -0.7) * 0; r.rotation.x = i % 2 ? 0.6 : -0.6; }
      ctx.sperre(x0 - 0.25, z0 - L / 2, x0 + 0.25, z0 + L / 2, 0.45);
    }
    // Lautsprecher-Stack an der Ostwand
    ctx.box(0.55, 0.9, 0.5, 0x1d1d1d, -3.4, 0, -7.9);
    ctx.box(0.55, 0.9, 0.5, 0x1d1d1d, -3.4, 0.9, -7.9);
    for (const y of [0.45, 1.35]) quader(0.45, 0.8, 0.01, 0x4a4d50, -3.4 - 0.14, y, -7.9).rotation.y = 0;
    // Regal an der Ostwand mit Kisten, Kabelrollen und Ersatzlampen
    {
      const x = -2.85, z1 = -12.5, z2 = -9.5, zm = (z1 + z2) / 2, L = z2 - z1;
      for (const sz of [z1, z2]) for (const sx of [-0.25, 0.25]) quader(0.05, 2.4, 0.05, 0x3a5f8f, x + sx, 1.2, sz);
      for (const y of [0.05, 0.85, 1.65, 2.4]) quader(0.55, 0.04, L, 0x8a9099, x, y, zm);
      const farben = [0x8a6a45, 0x555a60, 0x2a2a2e, 0xc9a24a, 0x3a5f8f];
      let k = 3;
      for (const y of [0.07, 0.87, 1.67]) for (let i = 0; i < 4; i++) {
        k = (k * 7 + 3) % 11;
        if (k % 4 === 0) continue;   // Lücken lassen
        const z = z1 + 0.3 + i * 0.75;
        if (k % 3 === 0) { const r = mesh(new THREE.TorusGeometry(0.16, 0.07, 8, 16), 0x1a1a1a, x, y + 0.2, z); r.rotation.y = Math.PI / 2; }
        else { const m = kiste(0.4, 0.3 + (k % 3) * 0.1, 0.5, farben[k % farben.length], x, y, z); if (farben[k % farben.length] === 0x8a6a45) belag(m, 'holz', 0xb08a60, 0.5); }
      }
      ctx.sperre(x - 0.35, z1 - 0.1, x + 0.35, z2 + 0.1, 2.5);
    }
    // Hängende Traverse über der Halle mit vier Scheinwerfern
    {
      const zT = -8.5, y = 4.1;
      for (const dz of [-0.15, 0.15]) { const r = mesh(new THREE.CylinderGeometry(0.03, 0.03, 8, 8), 0xc4c9cf, -14.5, y, zT + dz); r.rotation.z = Math.PI / 2; }
      for (let i = 0; i < 17; i++) quader(0.015, 0.015, 0.34, 0xc4c9cf, -18.4 + i * 0.46, y, zT);
      for (const x of [-18.4, -10.6]) quader(0.01, 0.9, 0.01, 0x333333, x, y + 0.5 + 0.0, zT);   // Aufhängung
      for (const x of [-17, -14.5, -12]) {
        const par = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 16), 0x161616, x, y - 0.25, zT - 0.05, {}); par.rotation.x = Math.PI / 2 + 0.5;
        quader(0.2, 0.03, 0.03, 0x222222, x, y - 0.06, zT);
      }
    }
    // Feuerlöscher und Erste-Hilfe-Kasten neben der Tür
    mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 14), 0xc81e1e, -2.85, 0.95, -5.4);
    quader(0.06, 0.08, 0.06, 0x222222, -2.85, 1.24, -5.4);
    quader(0.1, 0.04, 0.15, 0x222222, -2.7, 1.1, -5.4);
    quader(0.12, 0.3, 0.3, 0x2f9a4a, -2.58, 1.55, -5.4);
    quader(0.02, 0.18, 0.05, 0xffffff, -2.515, 1.55, -5.4); quader(0.02, 0.05, 0.18, 0xffffff, -2.515, 1.55, -5.4);
    // Gelbe Laufwegmarkierung vom Eingang in die Halle
    for (const x of [-7.6, -4.4]) quader(0.1, 0.012, 6.0, 0xf2c200, x, 0.006, -6.0);
    // Gummimatte vor dem Prüfplatz
    belag(quader(3.4, 0.015, 1.6, 0x2a2e33, PRUEFPLATZ.x + 0.2, 0.008, PRUEFPLATZ.z + 1.5), 'gummi', 0x6a7078, 0.8);
  }
  ausruestung();
  if (index < R2.GERAETE.length) liefereAn(); else phase = 'fertig';
}

window.LF2.raeume.raum2 = { aufbauen };
})();
