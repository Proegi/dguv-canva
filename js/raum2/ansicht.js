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
.gv-guide{position:absolute;left:10px;right:10px;bottom:46px;background:#fff4d6;border:2px solid #f39100;border-radius:6px;padding:8px 10px;font-size:14px;z-index:2;display:flex;gap:10px;align-items:center;cursor:default}
.gv-guide span{flex:1}
#panel .gv-guide button{background:#f39100;color:#000;border:0;border-radius:5px;padding:6px 10px;font-size:12px;cursor:pointer;white-space:nowrap}
#panel .gv-guide button.aus{background:#888;color:#fff}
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
    <div class="gv-bild">
      <div class="gv-info"><b>${g.name}</b><ul>${g.info.map(i => `<li>${i}</li>`).join('')}</ul></div>
      <div class="gv-tipp"></div>
      <div class="gv-status"></div>
      <div class="gv-gross" title="Tippen oder klicken zum Schließen"></div>
    </div>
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
    const normale = t.face ? t.face.normal.clone().transformDirection(t.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
    z.sonde = t.object; z.sondePunkt = t.point.toArray(); z.sondeNormale = normale.toArray();
    setzeSpitze(t.point, normale);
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
  let bedien = null, guide = null;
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
    <button type="button" class="sondeWeg">Prüfspitze abnehmen</button>`;
  rechts.appendChild(anschluss);
  function stecke(ziel) {
    if (ziel === 'netz' && g.sk === 3) { status('Der Hohlstecker passt nicht in die Netzsteckdose. Das Gerät wird über ein externes Netzteil versorgt.'); aktualisiere(); return; }
    if (ziel === 'pruefdose' && !hatMessgeraet) { status('Ohne Messgerät gibt es keine Prüfsteckdose.'); aktualisiere(); return; }
    R2.steckeUm(g, z, ziel); z.anzeige = null;
    status(ziel === 'pruefdose' && g.sk === 3 ? 'Über den Prüfadapter an die Prüfsteckdose angeschlossen.' : '');
    aktualisiere();
  }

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

  // ---------- Blinkende Einführung bei der allerersten Messung ----------
  if (hatMessgeraet && !ctx.fortschritt.lesen('r2_guide_fertig', false)) {
    const q = (s) => el.querySelector(s);
    const SCHRITTE = [
      { text: 'Zieh den Netzstecker des Prüflings im Bild auf die Prüfsteckdose am Prüfgerät.', fertig: () => z.stecker !== 'aus', blink: () => [anschluss, q('.mg-dose .dose')] },
      { text: 'Braucht deine Messung eine Prüfspitze, klick im Bild auf die Stelle am Gerät, an die sie soll.', fertig: () => !!z.sonde, weiter: 'Ohne Prüfspitze weiter', blink: () => [anschluss, q('.mg-dose .buchse')] },
      { text: 'Stell den Drehschalter am Prüfgerät auf die Messung, die du machen willst. Welche das ist, zeigt dir das Ablaufdiagramm.', fertig: () => z.modus !== 'aus', blink: () => [q('.mg-dreh')] },
      { text: 'Drück START und lies den Wert am Display ab.', fertig: () => !!z.anzeige, blink: () => [q('.mg-start .start')] },
      { text: 'Trag Grenzwert, Messwert und Bewertung ins Protokoll ein. Das Protokoll öffnest du mit Tab.', weiter: 'Verstanden', blink: () => [protokoll ? rechts.firstElementChild : null] },
    ];
    const leiste = document.createElement('div'); leiste.className = 'gv-guide';
    leiste.innerHTML = '<span></span><button type="button" class="weiter"></button><button type="button" class="aus">Hilfe ausblenden</button>';
    bild.appendChild(leiste);
    let s = 0, blinkend = [];
    const ende = () => { blinkend.forEach(b => b.classList.remove('gv-blink')); leiste.remove(); guide = null; ctx.fortschritt.schreiben('r2_guide_fertig', true); };
    guide = { aktualisiere() {
      while (s < SCHRITTE.length - 1 && SCHRITTE[s].fertig()) s++;
      const st = SCHRITTE[s];
      blinkend.forEach(b => b.classList.remove('gv-blink'));
      blinkend = st.blink().filter(Boolean); blinkend.forEach(b => b.classList.add('gv-blink'));
      leiste.querySelector('span').textContent = `Schritt ${s + 1} von ${SCHRITTE.length}: ${st.text}`;
      const w = leiste.querySelector('.weiter'); w.style.display = st.weiter ? '' : 'none'; w.textContent = st.weiter || '';
    } };
    leiste.querySelector('.weiter').onclick = () => { if (s === SCHRITTE.length - 1) ende(); else { s++; guide.aktualisiere(); } };
    leiste.querySelector('.aus').onclick = ende;
  }

  // ---------- Schleife ----------
  let offen = true;
  function bildchen() {
    if (!offen) return;
    kam.position.set(ziel.x + Math.sin(yaw) * Math.cos(pitch) * abstand, ziel.y + Math.sin(pitch) * abstand, ziel.z + Math.cos(yaw) * Math.cos(pitch) * abstand);
    kam.lookAt(ziel);
    renderer.render(szene, kam);
    requestAnimationFrame(bildchen);
  }
  ctx.zeigePanel(el, () => {
    offen = false;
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
