(() => {
const THREE = window.THREE;
// Optik der Canva-Fassung: Texturen (aus js/texturen.js, Bilder aus Canva), Weltkoordinaten-UVs,
// Licht mit Schatten, Himmel. Die Spiellogik bleibt unberührt, es werden nur Materialien und Licht ergänzt.

const daten = window.LF2.texturDaten || {};
const cache = {};

// Textur laden (Data-URL, damit es auch per Doppelklick über file:// klappt)
function textur(name) {
  if (!daten[name]) return null;
  if (cache[name]) return cache[name];
  const t = new THREE.TextureLoader().load(daten[name]);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; // gespiegelt, damit Kanten der KI-Bilder nicht als Naht auffallen
  t.anisotropy = 8;
  cache[name] = t;
  return t;
}

// UVs eines Quaders aus Weltkoordinaten berechnen: Muster läuft über Wandstücke hinweg weiter
// und wird nicht gestreckt. groesse = Kantenlänge einer Kachel in Metern.
function weltUV(mesh, groesse) {
  mesh.updateMatrixWorld(true);
  const geo = mesh.geometry;
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  const nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    n.fromBufferAttribute(nor, i).applyMatrix3(nm);
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    if (ay >= ax && ay >= az) uv.setXY(i, v.x / groesse, v.z / groesse);
    else if (ax >= az) uv.setXY(i, v.z / groesse, v.y / groesse);
    else uv.setXY(i, v.x / groesse, v.y / groesse);
  }
  uv.needsUpdate = true;
}

// Material mit Textur, Farbe wirkt als Tönung (helle Texturen, damit die Raumfarben erhalten bleiben)
const matCache = {};
function material(name, farbe = 0xffffff) {
  const k = name + '|' + farbe;
  if (matCache[k]) return matCache[k];
  const map = textur(name);
  return (matCache[k] = new THREE.MeshLambertMaterial({ color: farbe, map }));
}

// Mischt eine Raumfarbe zur Tönung auf: kräftig genug, um den Raum zu erkennen, hell genug für die Textur
function toenung(farbe, anteil = 0.45) {
  const c = new THREE.Color(farbe);
  return new THREE.Color(1, 1, 1).lerp(c, anteil).getHex();
}


// ---------- Prüflinge in hoher Qualität ----------
// Während ein Prüfling (oder Prüfgerät, Steckdose) gebaut wird, liefert THREE kurzzeitig abgerundete Quader,
// rundere Zylinder und physikalisch basierte Materialien (Metall glänzt, Kunststoff mit Klarlack).
// Die Modelldateien bleiben unverändert, Referenzen auf Materialien (Leuchten im Betrieb) funktionieren weiter.
const ORIGINAL = { MeshLambertMaterial: THREE.MeshLambertMaterial, BoxGeometry: THREE.BoxGeometry, CylinderGeometry: THREE.CylinderGeometry };
let feinKlassen = null;
function klassen() {
  if (feinKlassen) return feinKlassen;
  const A = window.LF2.addons || {};
  const O = ORIGINAL;
  class Material extends THREE.MeshPhysicalMaterial {
    constructor(p = {}) {
      super({ roughness: 0.55, metalness: 0, ...p });
      if (p.color !== undefined && !p.map) {
        const hsl = {}; new THREE.Color(p.color).getHSL(hsl);
        if (hsl.s < 0.1 && hsl.l > 0.35 && hsl.l < 0.85) { this.metalness = 0.8; this.roughness = 0.32; }        // grau: gebürstetes Metall
        else if (hsl.l < 0.22) { this.roughness = 0.38; this.clearcoat = 0.5; this.clearcoatRoughness = 0.25; } // dunkler Kunststoff, Lack
        else { this.clearcoat = 0.2; this.clearcoatRoughness = 0.35; }
      }
      if (p.transparent) { this.roughness = 0.05; this.clearcoat = 1; }
    }
  }
  const Box = function (w = 1, h = 1, d = 1, ...rest) {
    const m = Math.min(w, h, d);
    if (!A.RoundedBoxGeometry || !(m > 0)) return new O.BoxGeometry(w, h, d, ...rest);
    return new A.RoundedBoxGeometry(w, h, d, 3, Math.min(0.012, m * 0.25));
  };
  class Zylinder extends O.CylinderGeometry {
    constructor(rt, rb, h, rs = 8, ...rest) { super(rt, rb, h, Math.max(rs, 28), ...rest); }
  }
  return (feinKlassen = { MeshLambertMaterial: Material, BoxGeometry: Box, CylinderGeometry: Zylinder });
}
function fein(baue) {
  return function (...args) {
    const k = klassen();
    Object.assign(THREE, k);
    try { return baue.apply(this, args); } finally { Object.assign(THREE, ORIGINAL); }
  };
}
// Weiche Spiegelungen (Studio-Umgebung), wirken nur auf die physikalischen Materialien der Prüflinge
function umgebung(renderer, szene, staerke = 0.6) {
  const A = window.LF2.addons || {};
  if (!A.RoomEnvironment) return;
  const pm = new THREE.PMREMGenerator(renderer);
  szene.environment = pm.fromScene(new A.RoomEnvironment(), 0.04).texture;
  szene.environmentIntensity = staerke;
  pm.dispose();
}
function prueflingeAufwerten() {
  const R2 = window.LF2.r2, V = R2 && R2.verkabelung;
  if (R2 && R2.baueModell && !R2.baueModell.fein) { R2.baueModell = fein(R2.baueModell); R2.baueModell.fein = true; }
  if (V) for (const n of ['baueMessgeraet', 'baueMessgeraetLiegend', 'baueNetzdose'])
    if (V[n] && !V[n].fein) { V[n] = fein(V[n]); V[n].fein = true; }
}
// Handy und Tablet: weniger Pixel und kleinere Schattenkarte, damit es flüssig bleibt
const handy = matchMedia('(pointer: coarse)').matches;


// ---------- Durchsicht: Wände und Dach bekommen ein rundes Loch, wenn sie die Figur verdecken ----------
// Das Loch sitzt im Bild um die Figur, nur Flächen vor der Figur werden ausgeschnitten (weicher, gerasterter Rand).
const DS = { uMitte: { value: new THREE.Vector2() }, uRadius: { value: 0 }, uTiefe: { value: 0 } };
const dsHindernisse = [];
function durchsichtig(material) {
  if (material.userData.durchsicht) return material;
  material.userData.durchsicht = true;
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, DS);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSichtZ;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSichtZ = -mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uMitte; uniform float uRadius; uniform float uTiefe; varying float vSichtZ;')
      .replace('void main() {', `void main() {
  if (uRadius > 1.0 && vSichtZ < uTiefe) {
    float d = distance(gl_FragCoord.xy, uMitte) / uRadius;
    float n = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
    if (d < 1.0 && n < 1.0 - smoothstep(0.82, 1.0, d)) discard;
  }`);
  };
  material.customProgramCacheKey = () => 'durchsicht';
  return material;
}
function durchsichtHindernis(mesh) { dsHindernisse.push(mesh); durchsichtig(mesh.material); }
const dsStrahl = new THREE.Raycaster(), dsV = new THREE.Vector3(), dsGroesse = new THREE.Vector2();
let dsStaerke = 0;
// einmal pro Bild aus main.js: kamera, Position der Figur (Füße), dt
function durchsichtAktualisieren(renderer, kamera, figur, dt) {
  kamera.updateMatrixWorld();
  let verdeckt = false;
  for (const h of [0.3, 1.2, 2.0]) {
    dsV.set(figur.x, figur.y + h, figur.z);
    const dist = dsV.distanceTo(kamera.position);
    dsStrahl.set(kamera.position, dsV.clone().sub(kamera.position).normalize()); dsStrahl.far = dist - 0.4;
    if (dsStrahl.intersectObjects(dsHindernisse, false).length) { verdeckt = true; break; }
  }
  dsStaerke += ((verdeckt ? 1 : 0) - dsStaerke) * Math.min(1, dt * 8);
  renderer.getDrawingBufferSize(dsGroesse);
  dsV.set(figur.x, figur.y + 1.1, figur.z);
  const tiefe = -dsV.clone().applyMatrix4(kamera.matrixWorldInverse).z;
  dsV.project(kamera);
  DS.uMitte.value.set((dsV.x * 0.5 + 0.5) * dsGroesse.x, (dsV.y * 0.5 + 0.5) * dsGroesse.y);
  DS.uRadius.value = dsStaerke * dsGroesse.y * 0.26;
  DS.uTiefe.value = tiefe - 0.8;
}

// Licht, Schatten und Himmel einrichten (einmal aus main.js)
function einrichten(renderer, szene) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // vorhandene Grundbeleuchtung aus main.js abschwächen, Sonne mit Schatten
  for (const l of [...szene.children]) {
    if (l.isHemisphereLight) { l.intensity = 1.5; l.color.set(0xeef6ff); l.groundColor.set(0x8a7f70); }
    if (l.isDirectionalLight) {
      l.intensity = 2.4; l.color.set(0xfff1dc);
      l.position.set(-28, 46, 30);
      l.castShadow = true;
      l.shadow.mapSize.set(handy ? 2048 : 4096, handy ? 2048 : 4096);
      const s = l.shadow.camera; s.left = -50; s.right = 50; s.top = 50; s.bottom = -50; s.near = 1; s.far = 140;
      l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03;
      l.shadow.radius = 3;
      l.target.position.set(-6, 0, -2); szene.add(l.target);
    }
  }

  // Himmel: Panorama aus Canva als Kuppel, sonst Farbverlauf
  const himmel = textur('himmel');
  if (himmel) {
    himmel.wrapS = THREE.RepeatWrapping; himmel.wrapT = THREE.ClampToEdgeWrapping;
    himmel.mapping = THREE.EquirectangularReflectionMapping;
    szene.background = himmel;
    szene.backgroundIntensity = 0.95;
  }
  szene.fog = new THREE.Fog(0xcfe3f3, 90, 260);
  if (handy) renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  umgebung(renderer, szene, 0.5);
  prueflingeAufwerten();
}

// Schatten für alles, was schon in der Szene ist und später dazukommt
function schatten(wurzel) {
  wurzel.traverse(o => {
    if (!o.isMesh || o.userData.optikFertig) return;
    o.userData.optikFertig = true;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.isMeshBasicMaterial || m.transparent) { o.castShadow = false; o.receiveShadow = !m || !m.isMeshBasicMaterial; return; }
    o.castShadow = true; o.receiveShadow = true;
  });
}

window.LF2.optik = { textur, weltUV, material, toenung, einrichten, schatten, umgebung, fein, handy, durchsichtig, durchsichtHindernis, durchsichtAktualisieren };
})();
