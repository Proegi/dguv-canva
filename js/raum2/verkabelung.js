(() => {
const THREE = window.THREE;
// Prüfhalle: Prüfgerät, Netzsteckdose und Prüfspitze als 3D-Modelle sowie die Kabel zum Prüfling.
// Wird in der Geräteansicht und auf dem Prüfplatz in der Halle benutzt.
//
// Lage relativ zum Prüfling (Prüfling steht im Ursprung und schaut nach +z):
//   Prüfgerät liegt rechts vorne, Doppelsteckdose steht hinter dem Prüfling.
//   Links steckt der Prüfling (bei Netzbetrieb), rechts das Netzkabel des Prüfgeräts.
const LAGE = {
  pg: new THREE.Vector3(1.05, 0, 0.35),
  dose: new THREE.Vector3(-0.55, 0.45, -0.85),
};
const STECKER_TIEFE = { schuko: 0.17, euro: 0.12, dc: 0.08 };

const mat = (farbe, extra = {}) => new THREE.MeshLambertMaterial({ color: farbe, ...extra });

// Prüfgerät, aufrecht (Front zeigt nach +z). userData.dose und userData.buchse = Anschlusspunkte (lokal)
function baueMessgeraet({ mitSpitze = true } = {}) {
  const m = new THREE.Group();
  const add = (geo, farbe, x, y, z, extra) => { const o = new THREE.Mesh(geo, mat(farbe, extra)); o.position.set(x, y, z); m.add(o); return o; };
  add(new THREE.BoxGeometry(0.34, 0.46, 0.14), 0xf2b600, 0, 0, 0);
  add(new THREE.BoxGeometry(0.28, 0.38, 0.02), 0x2a2d31, 0, 0, 0.075);
  add(new THREE.BoxGeometry(0.2, 0.09, 0.01), 0xb9c9a8, 0, 0.11, 0.087, { emissive: 0x2a3322 });
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16), 0x111111, -0.06, -0.06, 0.09).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), 0x1e8a3c, 0.08, -0.04, 0.09).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16), 0x111111, 0.07, -0.13, 0.09).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 10), 0xcc1111, -0.09, -0.155, 0.09).rotation.x = Math.PI / 2;
  if (mitSpitze) add(new THREE.CylinderGeometry(0.012, 0.012, 0.25, 8), 0xcc1111, 0.2, 0, 0);
  m.userData.dose = new THREE.Vector3(0.07, -0.13, 0.1);
  m.userData.buchse = new THREE.Vector3(-0.09, -0.155, 0.1);
  return m;
}
// Prüfgerät liegend (Front nach oben) für den Prüfplatz
function baueMessgeraetLiegend() {
  const h = new THREE.Group();
  const m = baueMessgeraet({ mitSpitze: false });
  m.rotation.x = -Math.PI / 2; m.position.y = 0.07; h.add(m);
  h.userData.innen = m;
  return h;
}
// Doppelsteckdose (Aufputz, Öffnungen nach +z). userData.dose = Steckpunkt Prüfling, userData.dose2 = Steckpunkt Prüfgerät (lokal)
function baueNetzdose() {
  const d = new THREE.Group();
  const k = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.16, 0.08), mat(0xeeeeee)); k.position.x = 0.085; d.add(k);
  for (const x of [0, 0.17]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 20), mat(0xf8f8f8)); r.rotation.x = Math.PI / 2; r.position.set(x, 0, 0.045); d.add(r);
  }
  const rot = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.025, 0.082), mat(0xb32c22)); rot.position.set(0.085, 0.0925, 0); d.add(rot);
  d.userData.dose = new THREE.Vector3(0, 0, 0.055);
  d.userData.dose2 = new THREE.Vector3(0.17, 0, 0.055);
  return d;
}
// Schukostecker des Prüfgeräts, Steckrichtung -z (Stifte vorne)
function bauePgStecker() {
  const s = new THREE.Group();
  const k = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.07, 16), mat(0x222222)); k.rotation.x = Math.PI / 2; k.position.z = 0.035; s.add(k);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.05, 10), mat(0x222222)); t.rotation.x = Math.PI / 2; t.position.z = 0.095; s.add(t);
  return s;
}
// Prüfspitze, Spitze im Ursprung, Griff entlang +y
function baueSpitze() {
  const s = new THREE.Group();
  const a = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 10), mat(0xc0c0c0)); a.rotation.x = Math.PI; a.position.y = 0.025;
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 10), mat(0xcc1111)); b.position.y = 0.13;
  s.add(a, b);
  return s;
}
function kabel(container, punkte, farbe, r = 0.014) {
  const kurve = new THREE.CatmullRomCurve3(punkte.map(p => container.worldToLocal(p.clone())));
  const m = new THREE.Mesh(new THREE.TubeGeometry(kurve, 40, r, 8, false), mat(farbe));
  container.add(m); return m;
}

// Verbindet Prüfling, Prüfgerät und Netzsteckdose. container: Gruppe, in die die Kabel kommen.
// setze(z, { pgDa, spitze }) zeichnet alles passend zum Messzustand z neu.
function verkabelung(container, modell, pg, dose) {
  const teile = [];
  const info = modell.gruppe.userData.stecker;
  function weg() { teile.forEach(o => { o.parent?.remove(o); o.geometry?.dispose(); }); teile.length = 0; if (info) info.gruppe.visible = true; }
  function setze(z, { pgDa = true, spitze = null } = {}) {
    weg();
    container.updateMatrixWorld(true);
    // Netzkabel des Prüfgeräts in die rechte Steckdose
    if (pgDa && dose.userData.dose2) {
      const innen = pg.userData.innen || pg;
      const d2 = dose.localToWorld(dose.userData.dose2.clone());
      const n2 = new THREE.Vector3(0, 0, 1).transformDirection(dose.matrixWorld);
      const st = bauePgStecker();
      container.add(st);
      st.position.copy(container.worldToLocal(d2.clone()));
      st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n2);
      teile.push(st);
      const ende = d2.clone().addScaledVector(n2, 0.12);
      const aus = innen.localToWorld(new THREE.Vector3(0.1, 0.23, 0));
      const ausN = new THREE.Vector3(0, 1, 0).transformDirection(innen.matrixWorld);
      const mitte = aus.clone().lerp(ende, 0.5); mitte.y = Math.min(aus.y, ende.y) - 0.05;
      mitte.z -= 0.55;   // Netzkabel weiter hinten, damit es die Sicht auf die Rückseite des Prüflings nicht verdeckt
      teile.push(kabel(container, [aus, aus.clone().addScaledVector(ausN, 0.1), mitte, ende.clone().addScaledVector(n2, 0.15), ende], 0x222222, 0.012));
    }
    if (!info) return;
    let ziel = null;
    if (z.stecker === 'pruefdose' && pgDa) ziel = pg.userData.innen || pg;
    if (z.stecker === 'netz') ziel = dose;
    if (ziel) {
      const p = ziel.localToWorld(ziel.userData.dose.clone());
      const n = new THREE.Vector3(0, 0, 1).transformDirection(ziel.matrixWorld);
      const kopie = info.gruppe.clone();
      kopie.traverse(o => { delete o.userData.teil; });
      info.gruppe.visible = false;
      const tiefe = STECKER_TIEFE[info.art] ?? 0.15;
      const hinten = p.clone().addScaledVector(n, tiefe);
      container.add(kopie);
      kopie.position.copy(container.worldToLocal(hinten.clone()));
      kopie.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), n.clone().negate());
      teile.push(kopie);
      const a = info.gruppe.getWorldPosition(new THREE.Vector3());
      const mitte = a.clone().lerp(hinten, 0.5); mitte.y = Math.min(a.y, hinten.y) - 0.02;
      teile.push(kabel(container, [a, mitte, hinten.clone().addScaledVector(n, 0.15), hinten], 0x111111, info.art === 'dc' ? 0.01 : 0.016));
    }
    if (spitze && pgDa) {
      const innen = pg.userData.innen || pg;
      const b = innen.localToWorld(innen.userData.buchse.clone());
      const nb = new THREE.Vector3(0, 0, 1).transformDirection(innen.matrixWorld);
      const oben = spitze.localToWorld(new THREE.Vector3(0, 0.21, 0));
      const ns = new THREE.Vector3(0, 1, 0).transformDirection(spitze.matrixWorld);
      const mitte = b.clone().lerp(oben, 0.5); mitte.y = Math.max(b.y, oben.y) + 0.15;
      teile.push(kabel(container, [b, b.clone().addScaledVector(nb, 0.12), mitte, oben.clone().addScaledVector(ns, 0.12), oben], 0xcc1111, 0.008));
    }
  }
  return { setze, weg };
}

window.LF2.r2 = window.LF2.r2 || {};
Object.assign(window.LF2.r2, { verkabelung: { LAGE, kabel, baueMessgeraet, baueMessgeraetLiegend, baueNetzdose, baueSpitze, verkabelung } });
})();
