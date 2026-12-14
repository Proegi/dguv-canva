(() => {
const THREE = window.THREE;
// Prüfhalle: Geräteansicht. Gerät drehen und untersuchen, mit Messgerät messen.

const CSS = `
.gv{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px}
.gv-bild{position:relative;background:linear-gradient(#e9eef3,#c9d2da);border-radius:8px;overflow:hidden;height:min(68vh,600px);cursor:grab}
.gv-bild canvas{display:block;width:100%;height:100%;touch-action:none}
.gv-wie img{width:100%;border:1px solid #ddd;border-radius:4px;cursor:zoom-in;margin:4px 0}
.gv-gross{position:absolute;inset:0;background:#fff;display:none;overflow:auto;cursor:zoom-out;z-index:3;padding:8px;box-sizing:border-box}
.gv-gross img{width:100%;display:block}
.gv-info{position:absolute;left:10px;top:10px;max-width:58%;background:rgba(255,255,255,.92);border-left:5px solid #004993;border-radius:4px;padding:8px 10px;font-size:13px;pointer-events:none}
.gv-info b{display:block;color:#004993;font-size:15px;margin-bottom:4px}
.gv-info ul{margin:0;padding-left:18px}
.gv-tipp{position:absolute;pointer-events:none;background:#202020;color:#fff;font-size:12px;padding:3px 6px;border-radius:3px;display:none;white-space:nowrap}
.gv-status{position:absolute;left:10px;bottom:10px;right:10px;background:rgba(32,32,32,.85);color:#fff;border-radius:4px;padding:6px 10px;font-size:13px;pointer-events:none}
.gv-rechts{display:flex;flex-direction:column;gap:10px}
.gv-box{border:1px solid #dadada;border-radius:6px;padding:8px 10px;font-size:13px}
.gv-box h4{margin:0 0 6px;color:#004993;font-size:14px}
#panel .gv-box button{background:#004993;color:#fff;border:0;border-radius:5px;padding:6px 8px;margin:2px 2px 2px 0;font-size:12px;cursor:pointer}
#panel .gv-box button.an{background:#f39100;color:#000}
#panel .gv-box button.aus{background:#888}
.gv-wie summary{cursor:pointer;font-weight:600;padding:3px 0}
.gv-wie details{border-top:1px solid #eee}
.gv-wie details p{margin:2px 0 6px;line-height:1.35}
.gv-wie>details>summary{font-size:14px;color:#004993}
.gv-ohne{background:#fff4d6;border:1px solid #f39100;border-radius:6px;padding:10px;font-size:13px}
@keyframes gvBlink{0%,100%{box-shadow:0 0 0 0 rgba(243,145,0,0)}50%{box-shadow:0 0 0 6px rgba(243,145,0,.95)}}
.gv-blink{animation:gvBlink 1s infinite;outline:2px solid #f39100;outline-offset:1px}
.gv-links{display:flex;flex-direction:column;gap:8px;min-width:0}
#panel .gv-hilfe{align-self:flex-start;background:#fff;color:#004993;border:2px solid #004993;border-radius:6px;padding:7px 14px;font-size:14px;cursor:pointer}
.gv-leiste{position:fixed;left:50%;transform:translateX(-50%);bottom:12px;width:min(980px,calc(100vw - 24px));z-index:40;box-sizing:border-box;background:#fff4d6;border:3px solid #f39100;border-radius:10px;padding:10px 14px;box-shadow:0 6px 24px rgba(0,0,0,.4);font:15px/1.4 "Segoe UI",Arial,sans-serif;color:#202020}
.gv-l-kopf{font-size:12px;color:#7a4a00;margin-bottom:2px}
.gv-l-knoepfe{display:flex;gap:8px;margin-top:8px}
.gv-leiste button{background:#f39100;color:#000;border:0;border-radius:5px;padding:6px 12px;font-size:13px;cursor:pointer}
.gv-leiste button.aus{background:#888;color:#fff;margin-left:auto}
.gv-leiste button:disabled{opacity:.4;cursor:default}
body.gv-hilfe-an #panel,body.gv-hilfe-an #ebene{padding-bottom:var(--hilfehoehe,150px);box-sizing:border-box}
body.gv-hilfe-an #panel .karte,body.gv-hilfe-an #ebene .karte{max-height:calc(100vh - var(--hilfehoehe,150px) - 30px)}
.gv-hl{position:absolute;border:6px solid #f39100;border-radius:14px;pointer-events:none;animation:gvHl 1s infinite;box-sizing:border-box}
@keyframes gvHl{0%,100%{opacity:1}50%{opacity:.15}}
@media (max-width:900px){.gv{grid-template-columns:1fr}}
`;

// Kurzanleitung zum Prüfgerät (aufklappbar)
const WIE_MESSE_ICH = `<div class="gv-box gv-wie"><details><summary>Wie messe ich?</summary>
  <details><summary>Welche Messungen? (Ablaufdiagramm)</summary><p>Tippe das Bild an, dann wird es groß.</p><img class="dia-fluss" alt="Ablaufdiagramm"><div class="dia-erkl"></div></details>
  <details><summary>Prüfgerät bedienen</summary><p>Zieh den Netzstecker des Prüflings im Bild auf die Prüfsteckdose am Prüfgerät oder auf die Netzsteckdose hinter dem Prüfling. Zum Ausstecken ziehst du ihn daneben. Leg bei Bedarf die Prüfspitze an, indem du am Gerät auf die Stelle klickst. Stell den Drehschalter auf die Messung und drück START. Lies den Wert ab und trag ihn ins Protokoll ein (Tab).</p></details>
  <details><summary>R-PE Schutzleiterwiderstand</summary><p>Stecker in die Prüfsteckdose. Prüfspitze an blankes Metall, das mit dem Schutzleiter verbunden ist, zum Beispiel an die Erdungsschraube. Drehschalter auf R-PE, START.</p></details>
  <details><summary>R-ISO Isolationswiderstand</summary><p>Stecker in die Prüfsteckdose, Gerät einschalten. Schutzklasse I: ohne Prüfspitze. Schutzklasse II und III: Prüfspitze an berührbares Metall. Drehschalter auf R-ISO, START.</p></details>
  <details><summary>I-EA Ersatzableitstrom</summary><p>Aufbau wie bei R-ISO: Stecker in die Prüfsteckdose, Gerät einschalten, bei Schutzklasse II Prüfspitze an berührbares Metall. Drehschalter auf I-EA, START.</p></details>
  <details><summary>I-ABL Schutzleiterstrom</summary><p>Stecker in die Netzsteckdose, Gerät einschalten. Prüfspitze abnehmen. Drehschalter auf I-ABL, START. Das Gerät läuft dabei mit Netzspannung.</p></details>
  <details><summary>I-ABL Berührungsstrom</summary><p>Stecker in die Netzsteckdose, Gerät einschalten. Prüfspitze an berührbares Metall, das nicht mit dem Schutzleiter verbunden ist. Drehschalter auf I-ABL, START.</p></details>
</details></div>`;

function oeffne(ctx, g, z, { hatMessgeraet, beiSchliessen, protokoll }) {
  const R2 = window.LF2.r2;
  if (!document.getElementById('gv-css')) {
    const st = document.createElement('style'); st.id = 'gv-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  const el = document.createElement('div');
  el.className = 'gv';
  el.innerHTML = `
    <div class="gv-links"><div class="gv-bild">
      <div class="gv-info"><b>${g.name}</b><ul>${g.info.map(i => `<li>${i}</li>`).join('')}</ul></div>
      <div class="gv-tipp"></div>
      <div class="gv-status"></div>
      <div class="gv-gross" title="Tippen oder klicken zum Schließen"></div>
    </div><button type="button" class="gv-hilfe" style="display:none">Hilfe starten</button></div>
    <div class="gv-rechts"></div>`;
  const bild = el.querySelector('.gv-bild');
  const rechts = el.querySelector('.gv-rechts');
  const statusEl = el.querySelector('.gv-status');
  const tipp = el.querySelector('.gv-tipp');

  // ---------- 3D ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  bild.prepend(renderer.domElement);
  const szene = new THREE.Scene();
  // Canva-Fassung: Studiolicht mit Spiegelungen, weiche Schatten, Prüfling steht auf einer Gummimatte (Canva-Textur)
  const O = window.LF2.optik;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (O) O.umgebung(renderer, szene, 0.9);
  szene.add(new THREE.HemisphereLight(0xffffff, 0x777788, O ? 1.0 : 2.4));
  const licht = new THREE.DirectionalLight(0xfff6ea, O ? 2.2 : 1.4); licht.position.set(2, 4, 3); szene.add(licht);
  licht.castShadow = true; licht.shadow.mapSize.set(2048, 2048); licht.shadow.radius = 5; licht.shadow.bias = -0.0005; licht.shadow.normalBias = 0.01;
  Object.assign(licht.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 12 });
  const licht2 = new THREE.DirectionalLight(0xdfe9ff, O ? 0.9 : 0.6); licht2.position.set(-3, 2, -3); szene.add(licht2);
  const tellerMat = O && O.textur('gummi') ? new THREE.MeshLambertMaterial({ color: 0x6a7a6a, map: O.textur('gummi').clone() }) : new THREE.MeshLambertMaterial({ color: 0x5a6a5a });
  if (tellerMat.map) { tellerMat.map.repeat.set(3, 3); tellerMat.map.needsUpdate = true; }
  const teller = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.04, 64), tellerMat);
  teller.position.y = -0.02; teller.receiveShadow = true; szene.add(teller);
  const rand = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.025, 10, 96), new THREE.MeshLambertMaterial({ color: 0x2a2e33 }));
  rand.rotation.x = Math.PI / 2; szene.add(rand);
  const modell = R2.baueModell(g);
  szene.add(modell.gruppe);
  const kam = new THREE.PerspectiveCamera(40, 1, 0.05, 50);
  let yaw = 0.6, pitch = 0.35, abstand = 2.8;
  // Prüfgerät (nur wenn dabei) liegt rechts neben dem Prüfling, Netzsteckdose steht dahinter
  const V = R2.verkabelung;
  const pg = V.baueMessgeraetLiegend(); pg.position.copy(V.LAGE.pg); pg.rotation.y = -0.3; pg.visible = hatMessgeraet; szene.add(pg);
  const dose = V.baueNetzdose(); dose.position.copy(V.LAGE.dose); szene.add(dose);
  const staender = new THREE.Mesh(new THREE.BoxGeometry(0.06, V.LAGE.dose.y - 0.08, 0.06), new THREE.MeshLambertMaterial({ color: 0x8a9099 }));
  staender.position.set(V.LAGE.dose.x, (V.LAGE.dose.y - 0.08) / 2, V.LAGE.dose.z - 0.02); szene.add(staender);
  const verk = V.verkabelung(szene, modell, pg, dose);
  if (O) { O.schatten(szene); teller.castShadow = false; }
  const ziel = new THREE.Vector3(0, 0.3, 0);

  // Prüfspitze: rote Spitze mit Leitung nach oben
  const spitze = new THREE.Group();
  const sp1 = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 10), new THREE.MeshLambertMaterial({ color: 0xc0c0c0 }));
  sp1.rotation.x = Math.PI; sp1.position.y = 0.025;
  const sp2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 10), new THREE.MeshLambertMaterial({ color: 0xcc1111 }));
  sp2.position.y = 0.13;
  spitze.add(sp1, sp2); spitze.visible = false; szene.add(spitze);
  function setzeSpitze(punkt, normale) {
    spitze.position.copy(punkt);
    spitze.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normale.clone().normalize());
    spitze.visible = true;
  }
  if (z.sonde && z.sondePunkt) {
    // Prüfspitze nach erneutem Öffnen wiederherstellen (gleiches Teil im neuen Modell suchen)
    let neu = null;
    modell.gruppe.traverse(o => { if (!neu && o.isMesh && o.userData.name === z.sonde.userData.name) neu = o; });
    if (neu) { z.sonde = neu; setzeSpitze(new THREE.Vector3(...z.sondePunkt), new THREE.Vector3(...z.sondeNormale)); }
    else z.sonde = null;
  }

  function groesse() {
    const w = bild.clientWidth, h = bild.clientHeight;
    renderer.setSize(w, h, false); kam.aspect = w / h; kam.updateProjectionMatrix();
  }
  const ray = new THREE.Raycaster();
  function treffer(e) {
    const r = renderer.domElement.getBoundingClientRect();
    const p = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(p, kam);
    const sichtbar = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    return ray.intersectObjects(modell.gruppe.children, true).find(t => t.object.userData.teil && sichtbar(t.object));
  }
  let zug = null;
  const cv = renderer.domElement;
  // ---------- Netzstecker per Drag and Drop ----------
  const strahlVon = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), kam);
  };
  const sichtbarKette = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const steckerVon = (o) => { for (; o; o = o.parent) if (o.userData.steckerGruppe) return o; return null; };
  function steckerTreffer(e) {
    strahlVon(e);
    const t = ray.intersectObjects(szene.children, true).find(h => sichtbarKette(h.object) && h.object !== teller);
    return t && steckerVon(t.object) ? t : null;
  }
  // Ziel unter dem Mauszeiger: 'pruefdose' (Prüfgerät), 'netz' (Netzsteckdose) oder null
  function zielVon(e) {
    strahlVon(e);
    const ziele = [dose, staender, ...(hatMessgeraet ? [pg] : [])];
    const t = ray.intersectObjects(ziele, true)[0];
    if (!t) return null;
    let o = t.object; for (; o && o !== pg && o !== dose && o !== staender; o = o.parent);
    return o === pg ? 'pruefdose' : 'netz';
  }
  const info = modell.gruppe.userData.stecker;
  // für Tests: Bildschirmposition eines Objekts
  window.LF2.r2.ansichtTest = { bildpunkt(o) { const p = o.getWorldPosition(new THREE.Vector3()).project(kam); const r = cv.getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }, info, pg, dose };
  let ziehStecker = null;   // { start: Position, kabel }
  const ebeneZieh = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.12);
  function steckerZiehen(e) {
    strahlVon(e);
    const p = new THREE.Vector3();
    const ziel = zielVon(e);
    if (!ray.ray.intersectPlane(ebeneZieh, p)) return;
    if (ziel) { const t = ray.intersectObjects([ziel === 'netz' ? dose : pg], true)[0]; if (t) p.copy(t.point).add(new THREE.Vector3(0, 0.08, 0)); }
    info.gruppe.position.copy(p);
    info.gruppe.rotation.set(0, 0, 0.6);
    if (ziehStecker.kabel) { szene.remove(ziehStecker.kabel); ziehStecker.kabel.geometry.dispose(); }
    const a = ziehStecker.start.clone(), m = a.clone().lerp(p, 0.5); m.y = Math.min(a.y, p.y) - 0.03;
    ziehStecker.kabel = V.kabel(szene, [a, m, p.clone()], 0x111111, info.art === 'dc' ? 0.01 : 0.016);
    status(ziel === 'netz' ? 'Loslassen: in die Netzsteckdose' : ziel === 'pruefdose' ? 'Loslassen: in die Prüfsteckdose am Prüfgerät' : 'Zieh den Stecker auf die Netzsteckdose oder auf das Prüfgerät.');
  }

  const zeiger = new Map(); let pinch = null;
  const pinchAbstand = () => { const [a, b] = [...zeiger.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zeiger.size === 2 && !ziehStecker) { zug = null; pinch = { d: pinchAbstand(), a: abstand }; return; }
    if (zeiger.size > 1) return;
    if (info && steckerTreffer(e)) {
      verk.weg();
      ziehStecker = { start: info.gruppe.getWorldPosition(new THREE.Vector3()), pos: info.gruppe.position.clone(), rot: info.gruppe.rotation.clone(), kabel: null, x: e.clientX, y: e.clientY, weg: 0 };
      tipp.style.display = 'none';
      return;
    }
    zug = { x: e.clientX, y: e.clientY, weg: 0 };
  });
  cv.addEventListener('pointermove', e => {
    if (zeiger.has(e.pointerId)) zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && zeiger.size === 2) { abstand = Math.min(5.5, Math.max(0.7, pinch.a * pinch.d / Math.max(20, pinchAbstand()))); return; }
    if (ziehStecker) { ziehStecker.weg += Math.abs(e.clientX - ziehStecker.x) + Math.abs(e.clientY - ziehStecker.y); ziehStecker.x = e.clientX; ziehStecker.y = e.clientY; if (ziehStecker.weg > 4) steckerZiehen(e); return; }
    if (zug) {
      const dx = e.clientX - zug.x, dy = e.clientY - zug.y;
      zug.weg += Math.abs(dx) + Math.abs(dy);
      yaw -= dx * 0.01; pitch = Math.min(1.4, Math.max(-0.3, pitch + dy * 0.008));
      zug.x = e.clientX; zug.y = e.clientY;
      tipp.style.display = 'none';
      return;
    }
    const t = treffer(e);
    const st = !t && info && steckerTreffer(e);
    if (st) {
      const r = bild.getBoundingClientRect();
      tipp.textContent = 'Netzstecker: ziehen zum Ein- oder Ausstecken'; tipp.style.display = 'block';
      tipp.style.left = (e.clientX - r.left + 14) + 'px'; tipp.style.top = (e.clientY - r.top + 10) + 'px';
    } else if (t) {
      const r = bild.getBoundingClientRect();
      tipp.textContent = t.object.userData.name + (steckerVon(t.object) ? '. Ziehen: Stecker ein- oder ausstecken' : ''); tipp.style.display = 'block';
      tipp.style.left = (e.clientX - r.left + 14) + 'px'; tipp.style.top = (e.clientY - r.top + 10) + 'px';
    } else tipp.style.display = 'none';
  });
  const zeigerWeg = (e) => { zeiger.delete(e.pointerId); if (zeiger.size < 2) pinch = null; };
  cv.addEventListener('pointercancel', e => { zeigerWeg(e); zug = null; });
  cv.addEventListener('pointerup', e => {
    const warPinch = !!pinch || zeiger.size > 1;
    zeigerWeg(e);
    if (warPinch) { zug = null; return; }
    if (ziehStecker) {
      const ziel = zielVon(e);
      if (ziehStecker.kabel) { szene.remove(ziehStecker.kabel); ziehStecker.kabel.geometry.dispose(); }
      info.gruppe.position.copy(ziehStecker.pos); info.gruppe.rotation.copy(ziehStecker.rot);
      const nurKlick = ziehStecker.weg <= 4;
      ziehStecker = null;
      if (nurKlick) { aktualisiere(); klick(e); return; }
      stecke(ziel || 'aus');
      return;
    }
    const war = zug; zug = null;
    if (war && war.weg < 5) klick(e);
  });
  cv.addEventListener('pointerleave', () => { tipp.style.display = 'none'; });
  cv.addEventListener('wheel', e => { e.preventDefault(); abstand = Math.min(5.5, Math.max(0.7, abstand + e.deltaY * 0.0015)); }, { passive: false });

  function klick(e) {
    const t = treffer(e);
    if (!t) return;
    const u = t.object.userData;
    if (u.teil === 'schalter') { status(R2.schalten(g, z)); z.anzeige = null; aktualisiere(); return; }
    if (!hatMessgeraet) { status(u.name + '. Ohne Messgerät kannst du hier keine Prüfspitze anlegen.'); return; }
    let punkt = t.point, normale = t.face ? t.face.normal.clone().transformDirection(t.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
    if (u.anker) {
      // Trefferfläche um die Erdungsschraube: Prüfspitze sitzt an der Schraube selbst, von der Blickrichtung aus
      const mitte = t.object.getWorldPosition(new THREE.Vector3());
      normale = t.point.clone().sub(mitte).normalize();
      punkt = mitte.clone().addScaledVector(normale, 0.02);
    }
    z.sonde = t.object; z.sondePunkt = punkt.toArray(); z.sondeNormale = normale.toArray();
    setzeSpitze(punkt, normale);
    z.anzeige = null;
    status('Prüfspitze liegt an: ' + u.name);
    aktualisiere();
  }

  let letzterStatus = '';
  function status(t) { letzterStatus = t; zeigeStatus(); }
  function zeigeStatus() {
    const steck = { aus: 'Stecker ausgesteckt', pruefdose: 'Stecker in der Prüfsteckdose', netz: 'Stecker in der Netzsteckdose' }[z.stecker];
    const lauf = R2.imBetrieb(g, z) ? 'Gerät läuft' : 'Gerät ist aus';
    statusEl.textContent = (letzterStatus ? letzterStatus + '  |  ' : '') + steck + ', ' + lauf;
  }

  // ---------- rechte Spalte ----------
  if (protokoll) {
    const pb = document.createElement('div'); pb.className = 'gv-box';
    pb.innerHTML = '<button type="button" style="width:100%;font-size:14px;padding:9px">Prüfprotokoll öffnen (Tab)</button>';
    pb.querySelector('button').onclick = protokoll; rechts.appendChild(pb);
  }
  rechts.insertAdjacentHTML('beforeend', WIE_MESSE_ICH);
  {
    const dia = R2.diagramm.bilder(), gross = el.querySelector('.gv-gross');
    rechts.querySelector('.dia-erkl').innerHTML = R2.diagramm.erklaerungHtml();
    for (const [cls, c] of [['.dia-fluss', dia.fluss]]) {
      const img = rechts.querySelector(cls); img.src = c.toDataURL();
      img.onclick = () => { gross.innerHTML = ''; const i = img.cloneNode(); i.style.cursor = 'zoom-out'; gross.appendChild(i); gross.style.display = 'block'; };
    }
    gross.onclick = () => { gross.style.display = 'none'; };
  }
  let bedien = null, guide = null, hilfePuls = null, hilfeStop = () => {};
  if (hatMessgeraet) {
    const mgBox = document.createElement('div'); rechts.appendChild(mgBox);
    bedien = R2.baueBedienfeld(mgBox, g, z, { beiAenderung: zeigeStatus });
  } else {
    rechts.insertAdjacentHTML('beforeend', '<div class="gv-ohne">Du hast kein Messgerät dabei. Du kannst das Gerät ansehen und die Sichtprüfung machen. Zum Messen holst du dir das Messgerät von der Wandhalterung.</div>');
  }
  const anschluss = document.createElement('div');
  anschluss.className = 'gv-box';
  anschluss.innerHTML = `<h4>Netzstecker des Prüflings</h4><div class="steckText"></div>
    <h4 style="margin-top:10px">Prüfspitze</h4>
    <div class="sondeText"></div>
    <button type="button" class="sondeWeg">Prüfspitze abnehmen</button>
    <button type="button" class="steckerWeg">Netzstecker ausstecken</button>`;
  rechts.appendChild(anschluss);
  function stecke(ziel) {
    if (ziel === 'netz' && g.sk === 3) { status('Der Hohlstecker passt nicht in die Netzsteckdose. Das Gerät wird über ein externes Netzteil versorgt.'); aktualisiere(); return; }
    if (ziel === 'pruefdose' && !hatMessgeraet) { status('Ohne Messgerät gibt es keine Prüfsteckdose.'); aktualisiere(); return; }
    R2.steckeUm(g, z, ziel); z.anzeige = null;
    status(ziel === 'pruefdose' && g.sk === 3 ? 'Über den Prüfadapter an die Prüfsteckdose angeschlossen.' : '');
    aktualisiere();
  }

  anschluss.querySelector('.steckerWeg').onclick = () => {
    if (z.stecker === 'aus') { status('Der Netzstecker ist schon ausgesteckt.'); return; }
    stecke('aus');
  };
  anschluss.querySelector('.sondeWeg').onclick = () => { z.sonde = null; z.sondePunkt = null; spitze.visible = false; z.anzeige = null; status('Prüfspitze abgenommen.'); aktualisiere(); };

  function aktualisiere() {
    anschluss.querySelector('.steckText').textContent = { aus: 'ausgesteckt', pruefdose: 'steckt in der Prüfsteckdose des Prüfgeräts', netz: 'steckt in der Netzsteckdose' }[z.stecker]
      + '. Zum Umstecken ziehst du den Stecker im Bild an die neue Stelle.';
    anschluss.querySelector('.sondeText').textContent = z.sonde ? 'liegt an: ' + z.sonde.userData.name
      : (hatMessgeraet ? 'nicht angelegt. Zum Befestigen klickst du einfach im Bild auf die Stelle am Gerät, an die die Prüfspitze soll.' : 'Nur mit Messgerät.');
    modell.setzeBetrieb(R2.imBetrieb(g, z));
    verk.setze(z, { pgDa: hatMessgeraet, spitze: spitze.visible ? spitze : null });
    bedien?.aktualisiere();
    guide?.aktualisiere();
    zeigeStatus();
  }

  // ---------- Hilfe: Schritt für Schritt durch Prüfung und Protokoll ----------
  // Läuft beim ersten Mal von selbst. Mit Zurück und Weiter lässt sie sich steuern, mit "Hilfe ausblenden" schließen,
  // der weiße Knopf unter dem Bild startet sie neu. Blinkende Ziele: DOM-Elemente (Klasse gv-blink) oder 3D-Objekte { o, st, m }.
  const hilfeKnopf = el.querySelector('.gv-hilfe');
  if (hatMessgeraet) {
    const MESSNAME = R2.protokoll.MESS_NAME;
    const qs = (s) => el.querySelector(s);
    const prot = () => ctx.fortschritt.lesen('r2_prot_' + g.id, {});
    const leer = (v) => !String(v || '').trim();
    const ebeneArt = () => { const k = ctx.ebeneOffen() ? document.querySelector('#ebeneInhalt > *') : null; return k ? (k.dataset.art || 'anderes') : null; };
    const pk = () => document.querySelector('#ebeneInhalt > [data-art="protokoll"]');
    const feld = (name, was = 'td') => { const p = pk(); return p ? [...p.querySelectorAll(`[name="${name}"]`)].map(x => x.closest(was)).filter(Boolean) : []; };
    const teile = (f) => { const r = []; modell.gruppe.traverse(o => { if (o.isMesh && o.userData.teil && f(o.userData, o)) r.push(o); }); return r; };
    const pruefling = () => [{ o: modell.gruppe, st: 0.3 }, ...(info ? [{ o: info.gruppe, st: 1 }] : [])];

    // ---- Prüfspitze ----
    const sondenZiel = (art) => {
      if (art === 'pe') { const s = teile(u => u.name === 'Erdungsschraube'); return s.length ? s : teile(u => u.teil === 'pe'); }
      return teile(u => u.teil === 'metall');
    };
    const sondeOk = (art) => !!z.sonde && z.sonde.userData.teil === (art === 'pe' ? 'pe' : 'metall');
    const sondeBlink = (art) => sondenZiel(art).map((o, i) => ({ o, st: 1, m: i === 0 }));
    const sondeText = (art) => {
      const ziele = sondenZiel(art), namen = [...new Set(ziele.map(o => o.userData.name))];
      if (art === 'pe' && namen[0] === 'Erdungsschraube') return 'Leg die Prüfspitze an die Erdungsschraube. Sie blinkt und befindet sich auf der Rückseite des Geräts. Dreh das Gerät im Bild, bis du sie siehst, und klick darauf.';
      if (art === 'pe') return 'Leg die Prüfspitze an blankes Metall, das mit dem Schutzleiter verbunden ist: ' + namen.join(' oder ') + '. Es blinkt. Dreh das Gerät im Bild und klick darauf.';
      return 'Leg die Prüfspitze an berührbares Metall: ' + namen.join(' oder ') + '. Es blinkt. Dreh das Gerät im Bild und klick darauf.';
    };
    const schalterBlink = () => teile((u, o) => u.teil === 'schalter' && o.material && o.material.emissive).map(o => ({ o, st: 1, m: true }));

    // ---- Schrittliste ----
    const S = [];
    const add = (s) => S.push({ ort: '3d', blink: () => [], ...s });
    const MODUS = { rpe: 'rpe', riso: 'riso', iea: 'iea', iabl: 'iabl', ibs: 'iabl' };
    const LABEL = { rpe: 'R-PE', riso: 'R-ISO', iea: 'I-EA', iabl: 'I-ABL', ibs: 'I-ABL' };
    const STECKER = { rpe: 'pruefdose', riso: 'pruefdose', iea: 'pruefdose', iabl: 'netz', ibs: 'netz' };
    const SONDE = { rpe: 'pe', riso: g.sk === 1 ? null : 'metall', iea: g.sk === 1 ? null : 'metall', iabl: null, ibs: 'metall' };
    const sondeWegBlink = () => [anschluss.querySelector('.sondeWeg')];
    const mitProt = !!protokoll;

    add({ manuell: true, ort: 'frei', t: 'Diese Hilfe führt dich Schritt für Schritt durch die Prüfung und das Protokoll. Mit Zurück und Weiter wechselst du die Schritte, mit Hilfe ausblenden schließt du sie. Unter dem Bild startest du sie jederzeit neu. Begriffe, die du nicht kennst, erklärt dir das Glossar (Taste G).' });
    add({ t: 'Zieh den Netzstecker des Prüflings im Bild auf die Prüfsteckdose am Prüfgerät, das rechts neben dem Gerät liegt. Das Gerät und sein Netzstecker blinken.', ok: () => z.stecker === 'pruefdose', blink: pruefling });

    if (mitProt) {
      add({ manuell: true, t: 'Lies jetzt den Text oben links im Bild. Die erste Zeile nennt den Prüfanlass. Die weiteren Zeilen nennen Hinweise zum Gerät, zum Beispiel zu Typenschild und Netzanschluss. Daraus erkennst du die Schutzklasse.', blink: () => [qs('.gv-info')] });
      add({ ort: 'prot', t: 'Prüfanlass: Kreuze Neugerät oder Wiederholungsprüfung an. Die Antwort steht in der ersten Zeile des Texts oben links.', ok: () => !leer(prot().pruefart), blink: () => feld('pruefart') });
      add({ ort: 'prot', t: 'Schutzklasse: Kreuze I, II oder III an. Hinweise stehen im Text oben links und auf dem Typenschild am Gerät. Gibt es einen Schutzleiter (Schutzkontakt oder Erdungsschraube), ist es Schutzklasse I. Zwei ineinander liegende Quadrate bedeuten II. Eine Raute mit III bedeutet III.', ok: () => !leer(prot().sk), blink: () => feld('sk') });
      const SICHT = [
        ['typenschild', 'Typenschild, Warnhinweise und Kennzeichnungen: Ist das Typenschild vorhanden und lesbar? Dreh das Gerät im Bild und such es. Dafür schließt du das Protokoll mit Tab.'],
        ['gehaeuse', 'Gehäuse und Schutzabdeckungen: Sind sie unbeschädigt und vollständig?'],
        ['leitung', 'Anschlussleitung und Stecker: Sind Mantel und Stecker unbeschädigt?'],
        ['zugentlastung', 'Biegeschutz und Zugentlastung der Anschlussleitung: Sitzen sie fest? Liegen Adern frei?'],
      ];
      for (const [k, t] of SICHT) add({ ort: 'prot', t: 'Sichtprüfung. ' + t + ' Kreuze i.O. oder n.i.O. an.', ok: () => !leer(prot()['s_' + k]), blink: () => feld('s_' + k, 'tr') });
    }

    add({ ort: 'dia', t: () => lokal.offen
      ? 'Der blinkende Bereich ist der Ablauf für dein Gerät. Merk dir, welche Messungen in welcher Reihenfolge nötig sind. Schließe das Diagramm danach mit Q.'
      : 'Drück Q. Das Ablaufdiagramm zeigt, welche Messungen für dein Gerät nötig sind. Findest du bei der Sichtprüfung einen Mangel, misst du nicht mehr.', ok: () => !!lokal.gesehen });

    g.loesung.folge.forEach((item, i) => {
      const arr = [].concat(item), k = arr[0], n = i + 1, name = MESSNAME[k], alt = arr[1] ? MESSNAME[arr[1]] : null;
      const kopf = `Messung ${n}, ${name}: `;
      add({ t: kopf + (STECKER[k] === 'pruefdose'
        ? 'Zieh den Netzstecker auf die Prüfsteckdose am Prüfgerät.' + (g.sk === 3 ? ' Der Hohlstecker wird dabei über den Prüfadapter angeschlossen.' : '')
        : 'Zieh den Netzstecker auf die Netzsteckdose hinter dem Prüfling. Das Gerät läuft bei dieser Messung mit Netzspannung.'),
        ok: () => z.stecker === STECKER[k], blink: pruefling });
      if (g.schalter === 'kipp' && k !== 'rpe') add({ t: kopf + 'Schalte das Gerät ein. Klick im Bild auf den blinkenden Netzschalter.', ok: () => z.schalterEin, blink: schalterBlink });
      if (g.schalter === 'taster' && STECKER[k] === 'netz') add({ t: kopf + 'Schalte das Gerät ein. Klick im Bild auf den blinkenden Taster.', ok: () => z.relaisZu, blink: schalterBlink });
      const need = SONDE[k];
      if (need) add({ t: kopf + sondeText(need), ok: () => sondeOk(need), blink: () => sondeBlink(need) });
      else add({ t: kopf + 'Diese Messung braucht keine Prüfspitze. Nimm sie ab, falls sie noch am Gerät liegt. Klick rechts auf „Prüfspitze abnehmen“.', ok: () => !z.sonde, blink: sondeWegBlink });
      add({ t: kopf + `Stell den Drehschalter am Prüfgerät auf ${LABEL[k]}.` + (k === 'iabl' ? ' Ohne Prüfspitze misst du den Schutzleiterstrom.' : k === 'ibs' ? ' Mit Prüfspitze misst du den Berührungsstrom.' : ''),
        ok: () => z.modus === MODUS[k], blink: () => [qs(`.mg-pos[data-m="${MODUS[k]}"]`)] });
      add({ t: kopf + 'Drück START und lies den Wert im Display ab. Merk dir Wert und Einheit.' + (k === 'rpe' ? ' „> 19,99“ bedeutet: keine leitende Verbindung. Dann liegt die Prüfspitze an der falschen Stelle.' : ''),
        ok: () => !!z.anzeige && z.modus === MODUS[k], blink: () => [qs('.mg-start .start')] });
      if (mitProt && k === 'riso') {
        // Vor dem Eintrag von R-ISO: Diagramm noch einmal öffnen, auf die Abzweigung (1) hinweisen und R-ISO zeigen
        if (g.sk !== 3) add({ manuell: true, ort: 'dia', hl: 'abzweig', t: () => lokal.offen
          ? 'Vor dem Isolationswiderstand gibt es im Diagramm eine Abzweigung. Sie ist mit der Zahl 1 markiert und blinkt. Dieser Weg führt an der Isolationsmessung vorbei gleich zur Strommessung. Er gilt, wenn die Isolationsmessung technisch nicht möglich ist oder nicht alle Teile unter Netzspannung erfasst, zum Beispiel wegen eines Startrelais. Dein Gerät hat so etwas nicht. Deshalb haben wir diesen Weg nicht gewählt. Klick auf Weiter.'
          : 'Drück Q und öffne das Ablaufdiagramm noch einmal. Wir schauen uns an, wie es nach dem letzten Messschritt weitergeht.' });
        add({ ort: 'dia', hl: 'riso', t: () => lokal.offen
          ? 'Der Weg geht stattdessen zum Isolationswiderstand. Er blinkt im Diagramm. Das ist die Messung, die du gerade gemacht hast. Schließe das Diagramm mit Q und trag sie dann ins Protokoll ein.'
          : 'Drück Q, öffne das Diagramm und schau, welche Messung blinkt. Schließe es danach wieder mit Q.', ok: () => !!lokal.gesehen });
      }
      if (mitProt) {
        const z_ = 'z' + n, row = () => prot();
        add({ ort: 'prot', t: `Protokoll, Zeile ${n}: Wähle bei Messung „${name}“ aus.${alt ? ` Du darfst auch „${alt}“ wählen, das Ablaufdiagramm lässt dir die Wahl.` : ''} Die Messungen trägst du in der Reihenfolge des Ablaufdiagramms ein.`,
          ok: () => arr.includes(row()[z_ + '_art']), blink: () => feld(z_ + '_art') });
        add({ ort: 'prot', t: `Zeile ${n}: Trag den Grenzwert ein. Er steht im Ablaufdiagramm (Taste Q), und zwar in der Spalte deiner Schutzklasse.` + (k === 'rpe' ? ' Beachte die Fußnote mit dem Stern: Die Länge der Anschlussleitung steht oben im Protokoll bei den Gerätedaten.' : '') + (k === 'iea' ? ' Beachte die Nennleistung aus den Gerätedaten.' : ''),
          ok: () => !leer(row()[z_ + '_gw']), blink: () => feld(z_ + '_gw') });
        add({ ort: 'prot', t: `Zeile ${n}: Trag den Messwert ein, den das Prüfgerät angezeigt hat. Die Einheit steht schon dabei.`, ok: () => !leer(row()[z_ + '_mw']), blink: () => feld(z_ + '_mw') });
        add({ ort: 'prot', t: `Zeile ${n}: Vergleiche Messwert und Grenzwert. ${k === 'riso' ? 'Beim Isolationswiderstand muss der Messwert größer sein als der Grenzwert.' : 'Der Messwert muss kleiner sein als der Grenzwert.'} Kreuze dann i.O. oder n.i.O. an.`, ok: () => !leer(row()[z_ + '_e']), blink: () => feld(z_ + '_e') });
      }
    });

    if (mitProt) {
      add({ ort: 'prot', t: 'Prüfergebnis: Hast du bei der Sichtprüfung oder bei einer Messung ein n.i.O. gesetzt, dann sind Mängel festgestellt. Sonst sind keine Mängel festgestellt. Kreuze das an.', ok: () => !leer(prot().ergebnis), blink: () => feld('ergebnis') });
      add({ ort: 'prot', t: 'Mängel: Beschreib den Mangel kurz im Feld Mängel/Bemerkungen. Nenn, was nicht in Ordnung ist.', ok: () => prot().ergebnis !== 'maengel' || !leer(prot().maengel), blink: () => feld('maengel') });
      add({ ort: 'prot', t: 'Klick im Protokoll auf PDF speichern und leg die Datei auf deinem Rechner ab. Ist noch ein Feld offen, markiert es das Protokoll gelb.', ok: () => !!ctx.fortschritt.lesen('r2_frei_' + g.id, false), blink: () => { const p = pk(); return p ? [p.querySelector('.pdf')] : []; } });
      add({ manuell: true, ort: 'frei', t: 'Geschafft. Jetzt ist das Pult freigegeben. Schließe die Fenster, geh zum Pult und entscheide: Grün, wenn das Gerät besteht, Rot, wenn es durchfällt.' });
    } else {
      add({ manuell: true, ort: 'frei', t: 'Das Prüfprotokoll liegt auf dem Klemmbrett an der Wandhalterung. Hol es dir, dann kannst du die Messungen eintragen.' });
    }

    // ---- Blinken ----
    const blink3 = new Map();
    let marker = null, markerZiel = null;
    function setze3d(liste) {
      const neu = new Map();
      for (const { o, st = 0.8 } of liste) o.traverse(m => { if (m.isMesh && m.visible && m.material && m.material.emissive) neu.set(m, st); });
      let weg = false;
      for (const [m, w] of blink3) if (!neu.has(m)) { m.material.emissive.copy(w.orig); blink3.delete(m); weg = true; }
      for (const [m, st] of neu) blink3.set(m, { orig: blink3.has(m) ? blink3.get(m).orig : m.material.emissive.clone(), st });
      const mk = liste.find(x => x.m);
      markerZiel = mk ? mk.o : null;
      if (marker) marker.visible = !!markerZiel;
      if (weg) modell.setzeBetrieb(R2.imBetrieb(g, z));
    }
    marker = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf39100, transparent: true, opacity: 0.6 }));
    marker.visible = false; szene.add(marker);
    hilfePuls = (t) => {
      if (!blink3.size && !markerZiel) return;
      const p = 0.5 + 0.5 * Math.sin(t * 0.008);
      for (const [m, w] of blink3) m.material.emissive.setRGB(p * w.st, p * w.st * 0.55, 0);
      if (markerZiel) { markerZiel.getWorldPosition(marker.position); marker.scale.setScalar(0.8 + p * 0.9); }
    };
    let domBlink = [];
    function setzeBlink(ziele) {
      const gut = ziele.filter(Boolean), dom = gut.filter(x => x instanceof Element);
      domBlink.filter(x => !dom.includes(x)).forEach(x => x.classList.remove('gv-blink'));
      dom.forEach(x => x.classList.add('gv-blink')); domBlink = dom;
      setze3d(gut.filter(x => !(x instanceof Element)));
    }

    // ---- Leiste und Steuerung ----
    let idx = 0, lokal = {};
    const leiste = document.createElement('div');
    leiste.className = 'gv-leiste'; leiste.style.display = 'none';
    leiste.innerHTML = '<div class="gv-l-text"></div><div class="gv-l-knoepfe"><button type="button" class="zur">Zurück</button><button type="button" class="vor">Weiter</button><button type="button" class="aus">Hilfe ausblenden</button></div>';
    document.body.appendChild(leiste);
    let sichtbar = false;
    function zeige(an) {
      sichtbar = an;
      leiste.style.display = an ? '' : 'none';
      document.body.classList.toggle('gv-hilfe-an', an);
      hilfeKnopf.style.display = an ? 'none' : '';
      if (!an) setzeBlink([]);
      document.body.style.setProperty('--hilfehoehe', an ? (leiste.offsetHeight + 24) + 'px' : '0px');
    }
    function gehe(i) { idx = Math.max(0, Math.min(S.length - 1, i)); lokal = { ok0: !!(S[idx].ok && S[idx].ok()) }; tick(); }
    function vorwaerts() {
      if (idx >= S.length - 1) { ende(); return; }
      let i = idx + 1;
      while (i < S.length - 1 && !S[i].manuell && S[i].ok && S[i].ok()) i++;
      gehe(i);
    }
    function ende() { ctx.fortschritt.schreiben('r2_guide_fertig', true); zeige(false); }
    function starte() { gehe(0); zeige(true); tick(); }
    leiste.querySelector('.zur').onclick = () => gehe(idx - 1);
    leiste.querySelector('.vor').onclick = vorwaerts;
    leiste.querySelector('.aus').onclick = ende;
    hilfeKnopf.onclick = () => { hilfeKnopf.classList.remove('gv-blink'); ctx.fortschritt.schreiben('r2_guide_fertig', true); starte(); };

    function tick() {
      if (!sichtbar) return;
      const s = S[idx], art = ebeneArt();
      // Diagramm: Zustand verfolgen und den Bereich der Schutzklasse blinken lassen
      if (s.ort === 'dia') {
        if (art === 'diagramm') {
          lokal.offen = true;
          const d = document.querySelector('#ebeneInhalt > [data-art="diagramm"]'), img = d && d.querySelector('img');
          if (img) {
            let wrap = img.parentElement;
            if (!wrap.classList.contains('gv-wrap')) { wrap = document.createElement('div'); wrap.className = 'gv-wrap'; wrap.style.position = 'relative'; img.replaceWith(wrap); wrap.appendChild(img); }
            const art = s.hl || 'sk';
            if (wrap.dataset.hl !== art) {
              wrap.dataset.hl = art; wrap.querySelectorAll('.gv-hl').forEach(x => x.remove());
              // Bereiche im Ablaufdiagramm (Bildpunkte des 2400 x 2050 großen Diagramms): Schutzklasse, Abzweigung (1), Isolationswiderstand
              const SATZ = {
                sk: { 1: [[90, 1000, 300, 1900]], 2: [[1010, 1960, 300, 1700]], 3: [[1960, 2400, 300, 1100]] },
                abzweig: { 1: [[330, 470, 740, 860]], 2: [[1290, 1430, 740, 860]], 3: [] },
                riso: { 1: [[230, 810, 870, 1030]], 2: [[1230, 1730, 870, 1030]], 3: [[1930, 2370, 870, 1030]] },
              };
              for (const R of SATZ[art][g.sk] || []) {
                const h = document.createElement('div'); h.className = 'gv-hl';
                h.style.cssText = `left:${R[0] / 24}%;width:${(R[1] - R[0]) / 24}%;top:${R[2] / 20.5}%;height:${(R[3] - R[2]) / 20.5}%`;
                wrap.appendChild(h);
              }
            }
          }
        } else if (lokal.offen) lokal.gesehen = true;
      }
      const fertig = !!(s.ok && s.ok());
      if (!s.manuell && fertig && !lokal.ok0) { vorwaerts(); return; }
      if (!fertig) lokal.ok0 = false;
      let text = typeof s.t === 'function' ? s.t() : s.t, ziele = s.blink ? s.blink() : [];
      const zu = document.getElementById('ebeneZu');
      if (s.ort === 'dia') { if (art !== 'diagramm') ziele = []; }
      else if (s.ort === '3d' && art) { text = 'Schließe zuerst das offene Fenster. ' + text; ziele = [zu]; }
      else if (s.ort === 'prot' && art !== 'protokoll') {
        if (art) { text = 'Schließe zuerst das offene Fenster. ' + text; ziele = [zu]; }
        else { text = 'Öffne das Protokoll mit Tab. ' + text; ziele = [rechts.firstElementChild]; }
      }
      leiste.querySelector('.gv-l-text').textContent = text + (!s.manuell && fertig ? ' Das hast du schon erledigt.' : '');
      leiste.querySelector('.zur').disabled = idx === 0;
      leiste.querySelector('.vor').textContent = idx === S.length - 1 ? 'Fertig' : 'Weiter';
      document.body.style.setProperty('--hilfehoehe', (leiste.offsetHeight + 24) + 'px');
      setzeBlink(ziele);
    }
    const takt = setInterval(tick, 150);
    guide = { aktualisiere: tick };
    hilfeStop = () => {
      clearInterval(takt); setzeBlink([]); zeige(false); leiste.remove(); szene.remove(marker);
      document.body.classList.remove('gv-hilfe-an'); document.body.style.removeProperty('--hilfehoehe'); hilfePuls = null;
    };
    hilfeKnopf.style.display = '';
    // Beim ersten Öffnen blinkt der Knopf, damit die SuS die Hilfe bemerken. Gestartet wird sie nur per Klick.
    if (!ctx.fortschritt.lesen('r2_guide_fertig', false)) hilfeKnopf.classList.add('gv-blink');
  }

  // ---------- Schleife ----------
  let offen = true;
  function bildchen() {
    if (!offen) return;
    kam.position.set(ziel.x + Math.sin(yaw) * Math.cos(pitch) * abstand, ziel.y + Math.sin(pitch) * abstand, ziel.z + Math.cos(yaw) * Math.cos(pitch) * abstand);
    kam.lookAt(ziel);
    hilfePuls?.(performance.now());
    renderer.render(szene, kam);
    requestAnimationFrame(bildchen);
  }
  ctx.zeigePanel(el, () => {
    offen = false;
    hilfeStop();
    verk.weg();
    removeEventListener('resize', groesse);
    renderer.dispose(); renderer.forceContextLoss();
    beiSchliessen?.();
  }, { breit: true });
  addEventListener('resize', groesse);
  groesse();
  aktualisiere();
  bildchen();
}

window.LF2.r2 = window.LF2.r2 || {};
Object.assign(window.LF2.r2, { ansicht: { oeffne } });
})();
