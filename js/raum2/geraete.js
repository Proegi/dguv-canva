(() => {
const THREE = window.THREE;
// Prüfhalle: Gerätedaten und 3D-Modelle der Prüflinge.
//
// Teiltypen (userData.teil) entscheiden, was die Prüfspitze misst:
//   pe        blankes Metall, mit dem Schutzleiter verbunden (z. B. Erdungsschraube)
//   metall    berührbares leitfähiges Teil OHNE Schutzleiterverbindung
//   lack      lackiertes Metall (Lack isoliert die Prüfspitze)
//   kunststoff, glas, leitung   nicht leitfähig
//   steckerpe Schutzkontakt am eigenen Stecker
//   schalter  Netzschalter oder Taster (Klick schaltet)
//
// werte: tatsächliche Messwerte des Geräts (erfunden, aber plausibel).
//   rpe [Ohm], riso [MOhm] (Zahl oder je Teilname), iea/iabl [mA], ibs [mA je Teilname]
//   relais: Werte, solange das Startrelais offen ist (ohne Netzspannung)
// sicht: true = i.O. (Typenschild, Gehäuse, Leitung, Zugentlastung)
// loesung: richtig ausgefülltes Protokoll. folge = Messungen laut Ablaufdiagramm in dieser Reihenfolge,
//   eine Gruppe [a, b] heißt: genau eine davon (Messmethode frei wählbar). Andere Messungen gelten
//   als unnötig. Nach einem Mangel in der Sichtprüfung wird nicht gemessen. soll = Grenzwert und
//   zulässige Messwerte (mehrere, wenn es auf die Stelle der Prüfspitze ankommt)

const GERAETE = [
  {
    id: 'mh', modell: 'movinghead', sk: 1, schalter: 'kipp', startrelais: false,
    name: 'Moving Head Spot',
    anlass: 'neu',
    daten: { hersteller: 'Lumatec', typ: 'Vortex Spot 400', serien: 'VX4-221873', ident: 'BT-0417',
             spannung: '230', strom: '2,1', leistung: '480', frequenz: '50', ip: '20', leitung: '3' },
    info: [
      'Neu angeliefert, wurde noch nie geprüft.',
      'Typenschild: Schutzklasse I',
      'Netzeingang: powerCON mit Schutzkontakt',
      'An der Rückseite sitzt eine Erdungsschraube.',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.17, riso: 185, iea: 0.41, iabl: 0.36, ibs: {} },
    defekt: false,
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.17] }, riso: { gw: 1, mw: [185] }, iabl: { gw: 3.5, mw: [0.36] }, iea: { gw: 3.5, mw: [0.41] } } },
  },
  {
    id: 'ls', modell: 'ladeschale', sk: 3, schalter: 'keiner', startrelais: false,
    name: 'Ladestation für Akku-Uplights',
    anlass: 'wiederholung',
    daten: { hersteller: 'Glowbox', typ: 'UpCharge 6', serien: 'UC6-30418', ident: 'BT-0233',
             spannung: '12 DC', strom: '3,0', leistung: '36', frequenz: '–', ip: '20', leitung: '1,5' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Typenschild: römische III in einer Raute',
      'Versorgung: 12 V DC über ein externes Netzteil',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { riso: { bodenplatte: 12.5 }, iea: 0, iabl: 0, ibs: {} },
    defekt: false,
    loesung: { folge: ['riso'], soll: { riso: { gw: 0.25, mw: [12.5] } } },
  },
  {
    id: 'pa', modell: 'lautsprecher', sk: 2, schalter: 'kipp', startrelais: false,
    name: 'Aktivlautsprecher',
    anlass: 'wiederholung',
    daten: { hersteller: 'Soundforge', typ: 'PA 12A', serien: 'SF12-77120', ident: 'BT-0158',
             spannung: '230', strom: '1,3', leistung: '300', frequenz: '50', ip: '20', leitung: '5' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Auf dem Typenschild sind zwei ineinander liegende Quadrate abgebildet.',
      'Netzeingang: zweipolige Buchse ohne Schutzkontakt',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { riso: { gitter: 1.4, rueckplatte: 1.4 }, iea: { gitter: 0.19, rueckplatte: 0.17 }, iabl: 0,
             ibs: { gitter: 0.11, rueckplatte: 0.09 } },
    defekt: true, grund: 'Isolationswiderstand zu klein (Schutzklasse II verlangt mehr als 2 MΩ)',
    loesung: { folge: ['riso', ['ibs', 'iea']], soll: { riso: { gw: 2, mw: [1.4] }, ibs: { gw: 0.5, mw: [0.11, 0.09] }, iea: { gw: 0.5, mw: [0.19, 0.17] } } },
  },
  {
    id: 'fl', modell: 'fluter', sk: 1, schalter: 'keiner', startrelais: false,
    name: 'LED-Fluter mit Montagebügel',
    anlass: 'wiederholung',
    daten: { hersteller: 'Brightline', typ: 'FL 200 W', serien: 'BL200-55871', ident: 'BT-0512',
             spannung: '230', strom: '0,9', leistung: '200', frequenz: '50', ip: '65', leitung: '10' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Anschlussleitung dreiadrig mit Schutzkontaktstecker',
      'Gehäuse aus blankem Aluminium',
      'Der Montagebügel ist über Kunststoffbuchsen am Gehäuse befestigt.',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.33, riso: 240, iea: 0.52, iabl: 0.47, ibs: { buegel: 0.06 } },
    defekt: false,
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea'], 'ibs'], soll: { rpe: { gw: 0.4, mw: [0.33] }, riso: { gw: 1, mw: [240] }, iabl: { gw: 3.5, mw: [0.47] }, iea: { gw: 3.5, mw: [0.52] }, ibs: { gw: 0.5, mw: [0.06] } } },
  },
  {
    id: 'hz', modell: 'hazer', sk: 1, schalter: 'taster', startrelais: true,
    name: 'Hazer',
    anlass: 'wiederholung',
    daten: { hersteller: 'Mistral', typ: 'Haze 1500 DMX', serien: 'MH15-09234', ident: 'BT-0361',
             spannung: '230', strom: '6,5', leistung: '1500', frequenz: '50', ip: '20', leitung: '2' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Netzeingang: Kaltgerätebuchse mit drei Kontakten',
      'Einschalten über einen Soft-Touch-Taster neben dem Display',
      'Gehäuse aus lackiertem Stahlblech',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.11, riso: 66, iea: 0.05, iabl: 4.6, ibs: {},
             relais: { riso: 66, iea: 0.05 } },
    defekt: true, grund: 'Schutzleiterstrom zu groß (Fehler hinter dem Startrelais, nur unter Netzspannung messbar)',
    loesung: { folge: ['rpe', 'iabl'], soll: { rpe: { gw: 0.3, mw: [0.11] }, iabl: { gw: 3.5, mw: [4.6] } } },
  },
  {
    id: 'par', modell: 'par', sk: 1, schalter: 'keiner', startrelais: false,
    name: 'PAR-Scheinwerfer',
    anlass: 'wiederholung',
    daten: { hersteller: 'Stagecan', typ: 'PAR 64 Long', serien: 'SC64-11872', ident: 'BT-0089',
             spannung: '230', strom: '4,4', leistung: '1000', frequenz: '50', ip: '20', leitung: '1,5' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Gehäuse aus lackiertem Blech, an der Rückseite eine Erdungsschraube',
      'Typenschild ohne Angabe zur Schutzklasse',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: false },
    werte: { rpe: 0.14, riso: 300, iea: 0.21, iabl: 0.18, ibs: {} },
    defekt: true, grund: 'Zugentlastung am Stecker herausgerutscht, Adern sichtbar',
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.14] }, riso: { gw: 1, mw: [300] }, iabl: { gw: 3.5, mw: [0.18] }, iea: { gw: 3.5, mw: [0.21] } } },
  },
];

// ---------- Bauhelfer ----------
function mat(farbe, extra = {}) { return new THREE.MeshLambertMaterial({ color: farbe, ...extra }); }
function teil(mesh, teilTyp, name) {
  mesh.userData.teil = teilTyp; mesh.userData.name = name;
  if (teilTyp === 'schalter') {
    // Unsichtbare, größere Trefferfläche: Der Schalter lässt sich klar von der Prüfspitzen-Auswahl abgrenzen
    mesh.geometry.computeBoundingBox();
    const s = mesh.geometry.boundingBox.getSize(new THREE.Vector3()).toArray();
    const duenn = s.indexOf(Math.min(...s));
    const m = s.map((v, i) => i === duenn ? v + 0.03 : Math.max(v + 0.05, 0.09));
    const treffer = new THREE.Mesh(new THREE.BoxGeometry(m[0], m[1], m[2]), new THREE.MeshBasicMaterial({ visible: false }));
    treffer.userData.teil = 'schalter'; treffer.userData.name = name; treffer.userData.teilname = name;
    mesh.add(treffer);
  }
  return mesh;
}
function box(g, w, h, d, farbe, x, y, z, teilTyp, name) {
  const m = teil(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(farbe)), teilTyp, name);
  m.position.set(x, y, z); g.add(m); return m;
}
// Zylinder, Achse 'x', 'y' oder 'z'
function zyl(g, r, l, farbe, x, y, z, achse, teilTyp, name, segmente = 20) {
  const m = teil(new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, segmente), mat(farbe)), teilTyp, name);
  if (achse === 'x') m.rotation.z = Math.PI / 2;
  if (achse === 'z') m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z); g.add(m); return m;
}
// Leitung als Folge von Zylindern durch die Punkte
function leitung(g, punkte, farbe = 0x111111, r = 0.018, name = 'Anschlussleitung') {
  // Weich geschwungene Leitung (keine Knicke, die wie ein Schaden aussehen)
  const kurve = new THREE.CatmullRomCurve3(punkte.map(p => new THREE.Vector3(...p)), false, 'centripetal');
  const m = teil(new THREE.Mesh(new THREE.TubeGeometry(kurve, 72, r, 12, false), mat(farbe)), 'leitung', name);
  g.add(m);
}
function schraube(g, x, y, z, achse = 'z', name = 'Erdungsschraube') {
  const s = zyl(g, 0.022, 0.03, 0xd8d8d8, x, y, z, achse, 'pe', name, 12);
  // Schlitz und Erdungszeichen-Plakette
  const schlitz = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.006), mat(0x555555));
  schlitz.position.set(0, 0.016, 0); s.add(schlitz);
  // Unsichtbare, größere Trefferfläche: die kleine Schraube lässt sich so leichter anklicken (Prüfspitze sitzt dann an der Schraube)
  const treffer = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
  treffer.userData.teil = 'pe'; treffer.userData.name = name; treffer.userData.teilname = name; treffer.userData.anker = true;
  s.add(treffer);
  return s;
}
function erdungszeichen() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#f2c200'; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = '#000'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(32, 8); x.lineTo(32, 32);
  x.moveTo(12, 32); x.lineTo(52, 32); x.moveTo(19, 43); x.lineTo(45, 43); x.moveTo(26, 54); x.lineTo(38, 54); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function plakette(g, tex, w, h, x, y, z, rotY = 0, name = 'Kennzeichnung') {
  const m = teil(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })), 'kunststoff', name);
  m.position.set(x, y, z); m.rotation.y = rotY; g.add(m); return m;
}
function textTextur(zeilen, { w = 256, h = 128, bg = '#e8e8e8', fg = '#111', schrift = 20 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.fillStyle = fg; x.font = `${schrift}px Arial`; x.textBaseline = 'top';
  zeilen.forEach((z, i) => {
    if (typeof z === 'function') z(x); else x.fillText(z, 8, 8 + i * (schrift + 4));
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Stecker, liegt entlang +x, Kabel kommt von -x. ende = Position der Steckerrückseite
function stecker(g, art, ende, drehY = 0, { zugentlastungDefekt = false } = {}) {
  const s = new THREE.Group(); s.position.set(...ende); s.rotation.y = drehY; g.add(s);
  g.userData.stecker = { gruppe: s, art };
  s.userData.steckerGruppe = true;
  if (art === 'schuko') {
    if (zugentlastungDefekt) {
      // Mantel endet vor dem Stecker, Einzeladern liegen frei
      const farben = [[0x7a4a1e, 'Ader braun (L)'], [0x2a5bd7, 'Ader blau (N)'], [0x3c9a2c, 'Ader grün-gelb (PE)']];
      farben.forEach(([f, n], i) => {
        const a = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8), mat(f)), 'leitung', n);
        a.rotation.z = Math.PI / 2; a.position.set(0.045, 0, (i - 1) * 0.012); s.add(a);
        if (i === 2) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.004, 0.004), mat(0xf2d200)); st.position.set(0.045, 0.006, 0.012); s.add(st); }
      });
      const k = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.068, 0.07, 20), mat(0x151515)), 'kunststoff', 'Steckerkörper (Zugentlastung herausgerutscht)');
      k.rotation.z = -Math.PI / 2; k.position.set(0.125, 0, 0); s.add(k);
    } else {
      const knick = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.07, 14), mat(0x151515)), 'kunststoff', 'Knickschutz und Zugentlastung');
      knick.rotation.z = -Math.PI / 2; knick.position.set(0.035, 0, 0); s.add(knick);
      const k = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.068, 0.07, 20), mat(0x151515)), 'kunststoff', 'Steckerkörper');
      k.rotation.z = -Math.PI / 2; k.position.set(0.105, 0, 0); s.add(k);
    }
    const front = zugentlastungDefekt ? 0.16 : 0.14;
    const kopf = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 24), mat(0x1c1c1c)), 'kunststoff', 'Steckerkörper');
    kopf.rotation.z = Math.PI / 2; kopf.position.set(front + 0.015, 0, 0); s.add(kopf);
    for (const dz of [-0.025, 0.025]) {
      const p = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 10), mat(0xc9c9c9)), 'kunststoff', 'Steckerstift');
      p.rotation.z = Math.PI / 2; p.position.set(front + 0.05, 0, dz); s.add(p);
    }
    for (const dy of [-0.06, 0.06]) {
      const c = teil(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.008, 0.02), mat(0xd0d0d0)), 'steckerpe', 'Schutzkontakt am Stecker');
      c.position.set(front + 0.02, dy, 0); s.add(c);
    }
  } else if (art === 'euro') {
    const knick = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.05, 12), mat(0x151515)), 'kunststoff', 'Knickschutz');
    knick.rotation.z = -Math.PI / 2; knick.position.set(0.025, 0, 0); s.add(knick);
    const k = teil(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.05), mat(0x151515)), 'kunststoff', 'Eurostecker (flach, ohne Schutzkontakt)');
    k.position.set(0.085, 0, 0); s.add(k);
    for (const dz of [-0.01, 0.01]) {
      const p = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.045, 8), mat(0xc9c9c9)), 'kunststoff', 'Steckerstift');
      p.rotation.z = Math.PI / 2; p.position.set(0.14, 0, dz); s.add(p);
    }
  } else if (art === 'dc') {
    const k = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 14), mat(0x151515)), 'kunststoff', 'Hohlstecker 12 V DC');
    k.rotation.z = Math.PI / 2; k.position.set(0.03, 0, 0); s.add(k);
    const h = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 12), mat(0xc9c9c9)), 'kunststoff', 'Hohlstecker 12 V DC');
    h.rotation.z = Math.PI / 2; h.position.set(0.075, 0, 0); s.add(h);
  }
  return s;
}

// ---------- Modelle ----------
// Jedes Modell steht auf y = 0, ist etwa 1 m groß und schaut nach +z.
// leuchten: Liste von Materialien, die beim Betrieb aufleuchten (emissive)
const MODELLE = {
  movinghead(g, gd) {
    const leuchten = [];
    box(g, 0.62, 0.24, 0.46, 0x1b1b1b, 0, 0.12, 0, 'kunststoff', 'Sockelgehäuse (Kunststoff)');
    const disp = box(g, 0.14, 0.08, 0.01, 0x10243d, 0.12, 0.14, 0.232, 'kunststoff', 'Display');
    leuchten.push([disp.material, 0x3d8fe0]);
    for (let i = 0; i < 4; i++) box(g, 0.035, 0.03, 0.01, 0x444444, -0.2 + i * 0.05, 0.12, 0.232, 'kunststoff', 'Menütaste');
    zyl(g, 0.17, 0.05, 0x262626, 0, 0.265, 0, 'y', 'kunststoff', 'Drehteller');
    box(g, 0.64, 0.06, 0.18, 0x222222, 0, 0.32, 0, 'kunststoff', 'Bügel (Kunststoffverkleidung)');
    for (const sx of [-0.3, 0.3]) box(g, 0.06, 0.52, 0.18, 0x222222, sx, 0.56, 0, 'kunststoff', 'Bügel (Kunststoffverkleidung)');
    const kopf = new THREE.Group(); kopf.position.set(0, 0.62, 0); kopf.rotation.x = -0.5; g.add(kopf);
    zyl(kopf, 0.21, 0.52, 0x161616, 0, 0, 0, 'z', 'kunststoff', 'Kopfgehäuse (Kunststoff)', 28);
    zyl(kopf, 0.215, 0.05, 0x2c2c2c, 0, 0, 0.25, 'z', 'kunststoff', 'Frontring', 28);
    const linse = zyl(kopf, 0.17, 0.02, 0x9fbfe0, 0, 0, 0.27, 'z', 'glas', 'Frontlinse', 28);
    leuchten.push([linse.material, 0xfff4c8]);
    for (let i = 0; i < 5; i++) box(kopf, 0.3, 0.012, 0.02, 0x050505, 0, -0.08 + i * 0.04, -0.262, 'kunststoff', 'Lüftungsschlitze');
    for (const sx of [-0.27, 0.27]) zyl(kopf, 0.06, 0.03, 0x333333, sx, 0, 0, 'x', 'kunststoff', 'Neigeachse');
    // Rückseite
    zyl(g, 0.038, 0.03, 0x1f5fbf, 0.16, 0.11, -0.24, 'z', 'kunststoff', 'Netzeingang powerCON (mit Schutzkontakt)');
    box(g, 0.05, 0.065, 0.02, 0xb02020, 0.02, 0.175, -0.235, 'schalter', 'Netzschalter (Kippschalter)');
    schraube(g, -0.2, 0.12, -0.245);
    plakette(g, erdungszeichen(), 0.045, 0.045, -0.2, 0.19, -0.231, Math.PI, 'Erdungszeichen');
    plakette(g, textTextur(['Vortex Spot 400', '230 V~ 50 Hz 480 W', (x) => { x.font = 'bold 30px Arial'; x.fillText('Schutzklasse I', 8, 60); }], { w: 256, h: 110 }),
      0.18, 0.08, -0.03, 0.06, -0.231, Math.PI, 'Typenschild');
    leitung(g, [[0.16, 0.11, -0.26], [0.2, 0.04, -0.4], [0.45, 0.025, -0.55], [0.7, 0.025, -0.45]]);
    stecker(g, 'schuko', [0.7, 0.07, -0.45], -0.4);
    return leuchten;
  },

  ladeschale(g) {
    const leuchten = [];
    box(g, 0.84, 0.03, 0.36, 0x8a8f95, 0, 0.015, 0, 'metall', 'Bodenplatte (Metall)').userData.teilname = 'bodenplatte';
    box(g, 0.8, 0.12, 0.32, 0x3a3a3a, 0, 0.09, 0, 'kunststoff', 'Gehäuse (Kunststoff)');
    for (let i = 0; i < 3; i++) {
      const x = -0.25 + i * 0.25;
      box(g, 0.16, 0.01, 0.16, 0x0c0c0c, x, 0.151, 0, 'kunststoff', 'Ladeschacht');
      if (i < 2) {
        zyl(g, 0.07, 0.22, 0x222222, x, 0.26, 0, 'y', 'kunststoff', 'Akku-Uplight (wird nicht mitgeprüft)', 20);
        const l = zyl(g, 0.055, 0.01, 0xaaaaaa, x, 0.375, 0, 'y', 'glas', 'Akku-Uplight Linse', 20);
        leuchten.push([l.material, 0xff7ad9]);
      }
      const led = box(g, 0.02, 0.012, 0.005, 0x1a3a1a, x, 0.1, 0.162, 'kunststoff', 'Lade-LED');
      leuchten.push([led.material, 0x30ff60]);
    }
    zyl(g, 0.012, 0.03, 0xaaaaaa, 0.3, 0.09, -0.17, 'z', 'kunststoff', 'Buchse 12 V DC');
    plakette(g, textTextur(['UpCharge 6', '12 V DC  3 A', (x) => {
      x.lineWidth = 4; x.strokeStyle = '#000';
      x.beginPath(); x.moveTo(200, 30); x.lineTo(235, 65); x.lineTo(200, 100); x.lineTo(165, 65); x.closePath(); x.stroke();
      x.font = 'bold 26px serif'; x.fillText('III', 186, 52);
    }], { w: 256, h: 110 }), 0.2, 0.086, -0.05, 0.09, -0.161, Math.PI, 'Typenschild');
    leitung(g, [[0.3, 0.09, -0.19], [0.35, 0.03, -0.35], [0.6, 0.02, -0.4]], 0x111111, 0.01);
    stecker(g, 'dc', [0.6, 0.03, -0.4], 0.2);
    return leuchten;
  },

  lautsprecher(g) {
    const leuchten = [];
    // Trapezgehäuse angedeutet
    box(g, 0.52, 0.82, 0.44, 0x1d1d1d, 0, 0.41, 0, 'kunststoff', 'Gehäuse (Kunststoff)');
    box(g, 0.56, 0.04, 0.48, 0x151515, 0, 0.02, 0, 'kunststoff', 'Gehäusefuß');
    const gitterTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d'); x.fillStyle = '#4a4d50'; x.fillRect(0, 0, 128, 128);
      x.fillStyle = '#1a1a1a';
      for (let i = 4; i < 128; i += 8) for (let j = 4; j < 128; j += 8) { x.beginPath(); x.arc(i, j, 2.2, 0, 7); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 5); return t;
    })();
    const gitter = teil(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.74, 0.012), new THREE.MeshLambertMaterial({ map: gitterTex })), 'metall', 'Frontgitter (Metall)');
    gitter.position.set(0, 0.43, 0.226); gitter.userData.teilname = 'gitter'; g.add(gitter);
    box(g, 0.12, 0.03, 0.005, 0xdddddd, 0, 0.74, 0.234, 'kunststoff', 'Logo');
    const led = box(g, 0.02, 0.02, 0.005, 0x203020, 0.18, 0.12, 0.234, 'kunststoff', 'Betriebsanzeige');
    leuchten.push([led.material, 0x40ff60]);
    box(g, 0.22, 0.05, 0.06, 0x2a2a2a, 0, 0.84, 0, 'kunststoff', 'Tragegriff');
    // Rückseite mit Verstärkermodul
    const rp = box(g, 0.42, 0.4, 0.012, 0x9a9ea3, 0, 0.32, -0.226, 'metall', 'Rückplatte Verstärkermodul (Metall)');
    rp.userData.teilname = 'rueckplatte';
    for (const [x, y] of [[-0.12, 0.44], [0, 0.44], [0.12, 0.44]]) zyl(g, 0.025, 0.02, 0x111111, x, y, -0.236, 'z', 'kunststoff', 'Pegelregler');
    box(g, 0.05, 0.035, 0.02, 0x222222, -0.12, 0.22, -0.236, 'kunststoff', 'Netzeingang (zweipolig, ohne Schutzkontakt)');
    box(g, 0.045, 0.065, 0.02, 0xb02020, 0.12, 0.3, -0.236, 'schalter', 'Netzschalter (Kippschalter)');
    plakette(g, textTextur(['PA 12A  230 V~  300 W', (x) => {
      x.lineWidth = 4; x.strokeStyle = '#000'; x.strokeRect(170, 40, 60, 60); x.strokeRect(184, 54, 32, 32);
    }], { w: 256, h: 110 }), 0.16, 0.07, 0.12, 0.2, -0.233, Math.PI, 'Typenschild');
    leitung(g, [[-0.12, 0.2, -0.25], [-0.15, 0.03, -0.35], [0.2, 0.02, -0.55], [0.5, 0.02, -0.5]], 0x111111, 0.012);
    stecker(g, 'euro', [0.5, 0.03, -0.5], -0.2);
    return leuchten;
  },

  fluter(g) {
    const leuchten = [];
    const kopf = new THREE.Group(); kopf.position.set(0, 0.42, 0); kopf.rotation.x = -0.25; g.add(kopf);
    box(kopf, 0.6, 0.46, 0.1, 0xb9bdc2, 0, 0, 0, 'pe', 'Gehäuse (Aluminium, blank)');
    for (let i = 0; i < 9; i++) box(kopf, 0.012, 0.42, 0.06, 0xa6aaaf, -0.26 + i * 0.065, 0, -0.08, 'pe', 'Kühlrippen (Aluminium)');
    const led = box(kopf, 0.5, 0.36, 0.01, 0x333333, 0, 0, 0.051, 'kunststoff', 'LED-Modul');
    leuchten.push([led.material, 0xfff2b0]);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++)
      box(kopf, 0.05, 0.05, 0.006, 0xe8d77a, -0.2 + i * 0.1, -0.13 + j * 0.087, 0.058, 'kunststoff', 'LED');
    const glas = teil(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.4, 0.01), new THREE.MeshLambertMaterial({ color: 0xdfefff, transparent: true, opacity: 0.35 })), 'glas', 'Frontscheibe (Glas)');
    glas.position.set(0, 0, 0.066); kopf.add(glas);
    zyl(kopf, 0.03, 0.04, 0x222222, 0.2, -0.25, -0.02, 'y', 'kunststoff', 'Kabelverschraubung');
    for (const sx of [-0.33, 0.33]) zyl(kopf, 0.045, 0.05, 0x151515, sx, 0, 0, 'x', 'kunststoff', 'Isolierbuchse mit Klemmknauf');
    // Montagebügel (nicht mit dem Schutzleiter verbunden)
    const bmat = 0x4e5359;
    for (const sx of [-0.37, 0.37]) { const b = box(g, 0.03, 0.44, 0.06, bmat, sx, 0.22, 0, 'metall', 'Montagebügel (Metall)'); b.userData.teilname = 'buegel'; }
    const bb = box(g, 0.77, 0.03, 0.12, bmat, 0, 0.015, 0, 'metall', 'Montagebügel (Metall)'); bb.userData.teilname = 'buegel';
    plakette(g, textTextur(['FL 200 W', '230 V~ 50 Hz', 'IP 65'], { w: 200, h: 90 }), 0.14, 0.063, 0, 0.42, -0.115, Math.PI, 'Typenschild');
    leitung(g, [[0.2, 0.17, -0.02], [0.25, 0.03, 0.1], [0.55, 0.02, 0.3], [0.75, 0.02, 0.15]]);
    stecker(g, 'schuko', [0.75, 0.07, 0.15], 0.3);
    return leuchten;
  },

  hazer(g) {
    const leuchten = [];
    box(g, 0.72, 0.34, 0.42, 0x232323, 0, 0.19, 0, 'lack', 'Gehäuse (Stahlblech, lackiert)');
    for (const sx of [-0.3, 0.3]) for (const sz of [-0.16, 0.16]) zyl(g, 0.03, 0.02, 0x111111, sx, 0.01, sz, 'y', 'kunststoff', 'Gummifuß');
    box(g, 0.4, 0.04, 0.05, 0x2d2d2d, 0, 0.385, 0, 'lack', 'Tragegriff (lackiert)');
    zyl(g, 0.045, 0.06, 0x777777, -0.2, 0.25, 0.235, 'z', 'kunststoff', 'Nebeldüse');
    const disp = box(g, 0.12, 0.06, 0.01, 0x10243d, 0.12, 0.26, 0.211, 'kunststoff', 'Display');
    leuchten.push([disp.material, 0x5ab0ff]);
    const taster = zyl(g, 0.025, 0.015, 0x3a3a3a, 0.26, 0.26, 0.215, 'z', 'schalter', 'Ein-Taster (Soft-Touch)');
    leuchten.push([taster.material, 0x40ff60]);
    box(g, 0.1, 0.03, 0.01, 0x333333, 0.12, 0.2, 0.211, 'kunststoff', 'Menütasten');
    // Fluidtank seitlich
    const tank = teil(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.26), new THREE.MeshLambertMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.8 })), 'kunststoff', 'Fluidtank');
    tank.position.set(0.45, 0.14, 0); g.add(tank);
    box(g, 0.17, 0.12, 0.25, 0x9fd3e8, 0.45, 0.08, 0, 'kunststoff', 'Fluid');
    // Rückseite
    box(g, 0.06, 0.045, 0.02, 0x111111, -0.2, 0.16, -0.22, 'kunststoff', 'Kaltgerätebuchse (drei Kontakte)');
    schraube(g, 0.15, 0.16, -0.225);
    plakette(g, erdungszeichen(), 0.04, 0.04, 0.15, 0.23, -0.211, Math.PI, 'Erdungszeichen');
    plakette(g, textTextur(['Haze 1500 DMX', '230 V~ 50 Hz', '1500 W'], { w: 220, h: 90 }), 0.15, 0.06, -0.02, 0.27, -0.211, Math.PI, 'Typenschild');
    for (const sx of [-0.05, 0.02]) box(g, 0.045, 0.02, 0.02, 0x111111, sx, 0.08, -0.22, 'kunststoff', 'DMX-Buchse');
    leitung(g, [[-0.2, 0.16, -0.24], [-0.25, 0.03, -0.38], [0.15, 0.02, -0.55], [0.45, 0.02, -0.5]]);
    stecker(g, 'schuko', [0.45, 0.07, -0.5], -0.1);
    return leuchten;
  },

  par(g) {
    const leuchten = [];
    const kanne = new THREE.Group(); kanne.position.set(0, 0.36, 0); kanne.rotation.x = -0.35; g.add(kanne);
    zyl(kanne, 0.18, 0.5, 0x141414, 0, 0, 0, 'z', 'lack', 'Gehäuse (Blech, lackiert)', 28);
    zyl(kanne, 0.2, 0.04, 0x1c1c1c, 0, 0, 0.25, 'z', 'lack', 'Farbfilterrahmen-Halter', 28);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; box(kanne, 0.03, 0.03, 0.03, 0x1c1c1c, Math.cos(a) * 0.185, Math.sin(a) * 0.185, 0.285, 'lack', 'Filterrahmen-Klammer'); }
    const lampe = zyl(kanne, 0.165, 0.01, 0xbcc7d4, 0, 0, 0.275, 'z', 'glas', 'Leuchtmittel (PAR 64)', 28);
    leuchten.push([lampe.material, 0xffe2a0]);
    zyl(kanne, 0.17, 0.03, 0x1e1e1e, 0, 0, -0.26, 'z', 'lack', 'Rückdeckel (lackiert)', 28);
    schraube(kanne, 0.09, 0.05, -0.28);
    plakette(kanne, erdungszeichen(), 0.04, 0.04, 0.09, -0.02, -0.276, Math.PI, 'Erdungszeichen');
    plakette(kanne, textTextur(['PAR 64 Long', '230 V~ 1000 W'], { w: 200, h: 70 }), 0.12, 0.042, -0.07, 0.03, -0.276, Math.PI, 'Typenschild');
    zyl(kanne, 0.025, 0.04, 0x222222, -0.05, -0.08, -0.285, 'z', 'kunststoff', 'Kabelverschraubung');
    // Bügel
    for (const sx of [-0.215, 0.215]) box(g, 0.025, 0.4, 0.05, 0x1a1a1a, sx, 0.2, 0, 'lack', 'Bügel (lackiert)');
    box(g, 0.455, 0.025, 0.08, 0x1a1a1a, 0, 0.012, 0, 'lack', 'Bügel (lackiert)');
    for (const sx of [-0.235, 0.235]) zyl(g, 0.035, 0.035, 0x111111, sx, 0.36, 0, 'x', 'kunststoff', 'Klemmknauf');
    leitung(g, [[-0.05, 0.36 - 0.06, -0.28], [-0.05, 0.04, -0.42], [0.25, 0.02, -0.55], [0.5, 0.02, -0.45]]);
    stecker(g, 'schuko', [0.5, 0.07, -0.45], -0.25, { zugentlastungDefekt: true });
    return leuchten;
  },
};

// Baut das Modell eines Geräts. Rückgabe: { gruppe, setzeBetrieb(an) }
function baueModell(geraet) {
  const g = new THREE.Group();
  const leuchten = MODELLE[geraet.modell](g, geraet) || [];
  g.traverse(o => { if (o.isMesh && !o.userData.teilname) o.userData.teilname = o.userData.name; });
  function setzeBetrieb(an) {
    for (const [m, farbe] of leuchten) { m.emissive = new THREE.Color(an ? farbe : 0x000000); }
  }
  return { gruppe: g, setzeBetrieb };
}

// Prüfplakette (Klebestation, nur für Geräte, die bestehen). bereich: baustelle | werkstatt | buero
// (Spalte "Prüffrist" in DGUV Vorschrift 3, Tabelle 1 B). geprueft/auffaellig = Fehlerquote im Betriebsbereich;
// bei unter 2 Prozent darf die Frist verlängert werden, sonst gilt der Richtwert. Regeln in js/raum2/klebestation.js.
const PLAKETTEN = {
  mh: { bereich: 'werkstatt', ort: 'Mietlager und Veranstaltungsbetrieb in Hallen', geprueft: 240, auffaellig: 3 },
  ls: { bereich: 'buero', ort: 'Technikbüro des Veranstaltungshauses', geprueft: 120, auffaellig: 1 },
  fl: { bereich: 'baustelle', ort: 'Bühnenaufbau im Freien (Montagestelle)', geprueft: 150, auffaellig: 6 },
};
for (const g of GERAETE) if (PLAKETTEN[g.id]) g.plakette = PLAKETTEN[g.id];

window.LF2.r2 = window.LF2.r2 || {};
Object.assign(window.LF2.r2, { GERAETE, baueModell });
})();
