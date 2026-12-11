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
      l.shadow.mapSize.set(4096, 4096);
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

window.LF2.optik = { textur, weltUV, material, toenung, einrichten, schatten };
})();
