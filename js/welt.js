(() => {
const THREE = window.THREE;
// Grundriss: Flur (Ost-West) in der Mitte, Raum 2 und Raum 3 im Norden,
// Raum 1 und Startraum im Süden. Koordinaten in Metern, y ist oben, Norden = -z.
// Alle Wände achsenparallel.

const WANDHOEHE = 5;
const TUERBREITE = 3;
const TUERHOEHE = 3;
const DICKE = 0.3;

// Räume mit Bereich und Tür (Türmitte auf der Flurseite)
const RAEUME = [
  { id: 'start', name: 'Startraum',  farbe: 0x8fd18f, x1: -10, x2: 10,  z1: 3,   z2: 21, tuer: { x: 0,   z: 3 } },
  { id: 'raum1', name: 'Raum 1',     farbe: 0x7fb2e5, x1: -36, x2: -10, z1: 3,   z2: 27, tuer: { x: -23, z: 3 } },
  { id: 'raum2', name: 'Prüfhalle',  tuerschild: 'DIN VDE 0701/0702', schildbreite: 4.2, farbe: 0xb9b9b4, schildfarbe: 0x004993, x1: -27, x2: -2.5, z1: -19, z2: -3, tuer: { x: -6,  z: -3 } },
  { id: 'raum3', name: 'Raum 3',     farbe: 0xc39be0, x1: 0,   x2: 36,  z1: -31, z2: -3, tuer: { x: 6,   z: -3 } },
];
const FLUR = { id: 'flur', name: 'Flur', farbe: 0xd0d0d0, x1: -36, x2: 36, z1: -3, z2: 3 };

// Zusätzliche Öffnungen (Fenster, Klappen) je Wand: Schlüssel 'x1,z1,x2,z2'
// m = Mitte entlang der Wand, b = Breite, u = Unterkante, o = Oberkante, sperre = für Spieler nicht passierbar
const OEFFNUNGEN = {
  '-27,-19,-2.5,-19':  [{ m: -7, b: 4, u: 1.8, o: 4.3 },                        // Fenster Prüfhalle (Katapult)
                     { m: -12, b: 1.6, u: 0, o: 1.4, sperre: true }],         // Wichteltür
  '-27,-19,-27,-3': [{ m: -15, b: 2.4, u: 0.6, o: 2.6 }],                     // Anlieferklappe Förderband
};

const SOCKEL = new THREE.MeshLambertMaterial({ color: 0x5a5d63 });

function wand(welt, x1, z1, x2, z2, tueren = [], farbe = 0xf2f2f2) {
  const horizontal = z1 === z2;
  const a = horizontal ? Math.min(x1, x2) : Math.min(z1, z2);
  const b = horizontal ? Math.max(x1, x2) : Math.max(z1, z2);
  const luecken = [
    ...tueren.map(t => ({ m: t, b: TUERBREITE, u: 0, o: TUERHOEHE })),
    ...(OEFFNUNGEN[[x1, z1, x2, z2].join(',')] || []),
  ].sort((p, q) => p.m - q.m);
  const stuecke = []; // [von, bis, unten, oben, kollision]
  let start = a;
  for (const l of luecken) {
    const s = l.m - l.b / 2, e = l.m + l.b / 2;
    stuecke.push([start, s, 0, WANDHOEHE, true]);
    if (l.u > 0) stuecke.push([s, e, 0, l.u, true]);
    stuecke.push([s, e, l.o, WANDHOEHE, false]);
    if (l.sperre) stuecke.push([s, e, 0, l.o, true, true]); // unsichtbare Sperre
    start = e;
  }
  stuecke.push([start, b, 0, WANDHOEHE, true]);
  const O = window.LF2.optik;
  const mat = O && O.textur('wand') ? O.material('wand', farbe) : new THREE.MeshLambertMaterial({ color: farbe });
  for (const [s, e, y0, y1, kollision, unsichtbar] of stuecke) {
    const laenge = e - s;
    if (laenge <= 0.01) continue;
    const h = y1 - y0;
    const geo = horizontal
      ? new THREE.BoxGeometry(laenge + DICKE, h, DICKE)
      : new THREE.BoxGeometry(DICKE, h, laenge + DICKE);
    const m = new THREE.Mesh(geo, mat);
    const mitte = (s + e) / 2;
    if (horizontal) m.position.set(mitte, y0 + h / 2, z1);
    else m.position.set(x1, y0 + h / 2, mitte);
    if (kollision) {
      const bb = new THREE.Box3().setFromObject(m);
      welt.kollider.push({ x1: bb.min.x, x2: bb.max.x, z1: bb.min.z, z2: bb.max.z, y2: unsichtbar ? 99 : bb.max.y });
    }
    if (unsichtbar) continue;
    if (mat.map && y0 === 0) {
      const sl = horizontal ? new THREE.BoxGeometry(laenge + DICKE + 0.04, 0.14, DICKE + 0.04) : new THREE.BoxGeometry(DICKE + 0.04, 0.14, laenge + DICKE + 0.04);
      const leiste = new THREE.Mesh(sl, SOCKEL);
      leiste.position.set(m.position.x, 0.07, m.position.z);
      O.durchsichtig(SOCKEL);
      welt.szene.add(leiste);
    }
    if (mat.map) O.weltUV(m, 1.2);
    if (O && O.durchsichtHindernis) O.durchsichtHindernis(m);
    welt.szene.add(m);
    welt.kameraHindernisse.push(m);
  }
}

function boden(welt, r) {
  const geo = new THREE.BoxGeometry(r.x2 - r.x1, 0.2, r.z2 - r.z1);
  const O = window.LF2.optik;
  // Bodenbelag je Raum (Canva-Texturen), Raumfarbe als leichte Tönung
  const BELAG = { start: ['holz', 0.2, 3], raum1: ['gummi', 0.35, 2], raum2: ['hallenboden', 0.15, 5], raum3: ['hallenboden', 0.3, 5], flur: ['terrazzo', 0.1, 3] };
  const b = BELAG[r.id];
  let mat = O && b && O.textur(b[0]) ? O.material(b[0], O.toenung(r.farbe, b[1])) : new THREE.MeshLambertMaterial({ color: r.farbe });
  // Hallenboden und Terrazzo: versiegelt, mit leichtem Glanz und Spiegelung
  if (mat.map && (b[0] === 'hallenboden' || b[0] === 'terrazzo'))
    mat = new THREE.MeshPhysicalMaterial({ color: mat.color.clone().multiplyScalar(0.9), map: mat.map, roughness: 0.75, metalness: 0,
      clearcoat: 0.3, clearcoatRoughness: 0.3, envMap: O.textur('himmel'), envMapIntensity: 0.18 });   // eigene, schwache Spiegelung statt der Studio-Umgebung
  const m = new THREE.Mesh(geo, mat);
  m.position.set((r.x1 + r.x2) / 2, -0.1, (r.z1 + r.z2) / 2);
  if (mat.map) O.weltUV(m, b[2]);
  welt.szene.add(m);
}

function schild(text, farbe = '#004993', breite = 2.8, hoehe = 0.7) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round(512 * hoehe / breite);
  const g = c.getContext('2d');
  g.fillStyle = farbe; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.font = `bold ${Math.round(c.height * 0.55)}px Segoe UI, Arial`;
  const passt = (c.width * 0.92) / g.measureText(text).width;
  if (passt < 1) g.font = `bold ${Math.round(c.height * 0.55 * passt)}px Segoe UI, Arial`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(breite, hoehe), new THREE.MeshBasicMaterial({ map: tex }));
}

function baueWelt(szene) {
  const welt = { szene, kollider: [], kameraHindernisse: [] };

  // Außengelände, damit man durch Fenster und Klappen nicht ins Leere schaut
  const O = window.LF2.optik;
  const gras = new THREE.Mesh(new THREE.BoxGeometry(400, 0.2, 400),
    O && O.textur('rasen') ? O.material('rasen', 0xffffff) : new THREE.MeshLambertMaterial({ color: 0x7cae5a }));
  gras.position.y = -0.12;
  if (gras.material.map) O.weltUV(gras, 6);
  szene.add(gras);

  for (const r of [...RAEUME, FLUR]) boden(welt, r);

  const W = 0xf2f2f2;
  // Flur
  wand(welt, -36, -3, 0, -3, [-6], W);           // Prüfhalle
  wand(welt, 0, -3, 36, -3, [6], W);             // Raum 3
  wand(welt, -36, 3, -10, 3, [-23], W);          // Raum 1
  wand(welt, -10, 3, 10, 3, [0], W);             // Startraum
  wand(welt, 10, 3, 36, 3, [], W);
  wand(welt, -36, -3, -36, 3, [], W);
  wand(welt, 36, -3, 36, 3, [], W);
  // Prüfhalle und Raum 3
  wand(welt, -27, -19, -2.5, -19, [], W);
  wand(welt, 0, -31, 36, -31, [], W);
  wand(welt, -27, -19, -27, -3, [], W);
  wand(welt, -2.5, -19, -2.5, -3, [], W);
  wand(welt, 0, -31, 0, -3, [], W);
  wand(welt, 36, -31, 36, -3, [], W);
  // Raum 1
  wand(welt, -36, 3, -36, 27, [], W);
  wand(welt, -36, 27, -10, 27, [], W);
  wand(welt, -10, 3, -10, 27, [], W);
  // Startraum
  wand(welt, 10, 3, 10, 21, [], W);
  wand(welt, -10, 21, 10, 21, [], W);

  // Canva-Fassung: Dach über allen Räumen und dem Flur. Es wirft keinen Schatten, damit die Sonne weiter
  // in die Räume scheint. Verdeckt es die Figur, schneidet die Durchsicht ein Loch hinein (js/optik.js).
  if (O && O.durchsichtHindernis) {
    const dachMat = O.textur('hallenboden') ? O.material('hallenboden', 0x9aa0a8) : new THREE.MeshLambertMaterial({ color: 0x9aa0a8 });
    const attikaMat = new THREE.MeshLambertMaterial({ color: 0x6d737b });
    O.durchsichtig(attikaMat);
    for (const r of [...RAEUME, FLUR]) {
      const w = r.x2 - r.x1 + DICKE, d = r.z2 - r.z1 + DICKE;
      const dach = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), dachMat);
      dach.position.set((r.x1 + r.x2) / 2, WANDHOEHE + 0.125, (r.z1 + r.z2) / 2);
      dach.castShadow = false; dach.receiveShadow = true; dach.userData.optikFertig = true;
      if (dachMat.map) O.weltUV(dach, 5);
      O.durchsichtHindernis(dach);
      szene.add(dach);
      // Attika: schmaler Rand ums Dach
      for (const [aw, ad, ax, az] of [[w, 0.2, 0, -d / 2], [w, 0.2, 0, d / 2], [0.2, d, -w / 2, 0], [0.2, d, w / 2, 0]]) {
        const a = new THREE.Mesh(new THREE.BoxGeometry(aw, 0.35, ad), attikaMat);
        a.position.set(dach.position.x + ax, WANDHOEHE + 0.42, dach.position.z + az);
        a.castShadow = false; a.userData.optikFertig = true;
        szene.add(a);
      }
    }
  }

  // Türschilder auf der Flurseite
  for (const r of RAEUME) {
    const s = schild(r.tuerschild ?? r.name, '#' + (r.schildfarbe ?? r.farbe).toString(16).padStart(6, '0'), r.schildbreite);
    if (r.tuer.z > 0) { s.position.set(r.tuer.x, TUERHOEHE + 0.5, r.tuer.z - 0.17); s.rotation.y = Math.PI; }
    else s.position.set(r.tuer.x, TUERHOEHE + 0.5, r.tuer.z + 0.17);
    if (O && O.durchsichtig) O.durchsichtig(s.material);
    szene.add(s);
  }
  return welt;
}

function ortVon(x, z) {
  for (const r of [...RAEUME, FLUR]) {
    if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) return r;
  }
  return { id: 'draussen', name: 'Draußen' };
}

window.LF2.welt = { WANDHOEHE, TUERBREITE, TUERHOEHE, RAEUME, FLUR, schild, baueWelt, ortVon };
})();
