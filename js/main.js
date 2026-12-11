(() => {
const THREE = window.THREE;
// Spielkern: Szene, Spielfigur, Steuerung, Kamera, Interaktion, Fortschritt.
// Räume liegen in js/raeume/*.js und werden über ctx (siehe erstelleCtx) aufgebaut.

const { baueWelt, ortVon, RAEUME, schild } = window.LF2.welt;
const RAUM_MODULE = window.LF2.raeume;
const SPEICHER = 'lf2spiel_';

// ---------- Fortschritt (localStorage) ----------
const fortschritt = {
  lesen(k, std = null) { try { const v = localStorage.getItem(SPEICHER + k); return v === null ? std : JSON.parse(v); } catch { return std; } },
  schreiben(k, v) { try { localStorage.setItem(SPEICHER + k, JSON.stringify(v)); } catch {} },
  istErledigt(raumId) { return !!this.lesen('erledigt_' + raumId, false); },
  erledigt(raumId) { this.schreiben('erledigt_' + raumId, true); zeigeStand(); },
  allesLoeschen() { Object.keys(localStorage).filter(k => k.startsWith(SPEICHER)).forEach(k => localStorage.removeItem(k)); zeigeStand(); },
};

// ---------- Renderer, Szene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const szene = new THREE.Scene();
szene.background = new THREE.Color(0x9fc7e8);
szene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 2.2));
const sonne = new THREE.DirectionalLight(0xffffff, 1.2);
sonne.position.set(10, 20, 8);
szene.add(sonne);

const kamera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 400);
addEventListener('resize', () => {
  kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

if (window.LF2.optik) window.LF2.optik.einrichten(renderer, szene);
const welt = baueWelt(szene);

// ---------- Spielfigur (Klötzchen-Avatar) ----------
function klotz(w, h, d, farbe) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: farbe }));
}
const figur = new THREE.Group();
// Figur: Fachkraft für Veranstaltungstechnik, geschlechtsneutral. Schwarze Kleidung, Cargohose mit Kniepolster, Haix-artige Sicherheitsstiefel.
const SCHWARZ = 0x2a2b2f, HOSE = 0x383a40, HAUT = 0xdfae85;
function teil(parent, w, h, d, farbe, x, y, z, rx = 0) { const m = klotz(w, h, d, farbe); m.position.set(x, y, z); m.rotation.x = rx; parent.add(m); return m; }
const torso = klotz(0.8, 0.8, 0.4, SCHWARZ); torso.position.y = 1.2;
teil(torso, 0.04, 0.8, 0.012, 0x3a3a3e, 0, 0, 0.206);                    // Reißverschluss
teil(torso, 0.2, 0.17, 0.03, 0x2a2a2d, -0.2, 0.18, 0.2);                  // Brusttasche
teil(torso, 0.84, 0.1, 0.44, 0x161618, 0, -0.35, 0);                     // Gürtel
teil(torso, 0.11, 0.07, 0.03, 0xb8bcc2, 0, -0.35, 0.225);                // Schnalle
teil(torso, 0.12, 0.2, 0.08, 0x141415, 0.32, -0.4, 0.2);                 // Multitool-Holster
const gaffa = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 20), new THREE.MeshLambertMaterial({ color: 0xa5a9ae }));
gaffa.rotation.x = Math.PI / 2; gaffa.position.set(-0.33, -0.36, 0.26); torso.add(gaffa);   // Rolle Gaffa-Tape am Gürtel
const kopf = klotz(0.5, 0.5, 0.5, HAUT); kopf.position.y = 1.85;
const HAAR = 0x3b2a20;
teil(kopf, 0.55, 0.14, 0.55, HAAR, 0, 0.22, 0);                           // Haare oben
teil(kopf, 0.55, 0.3, 0.1, HAAR, 0, 0.08, -0.225);                       // Haare hinten
for (const sx of [-0.265, 0.265]) teil(kopf, 0.05, 0.16, 0.36, HAAR, sx, 0.12, -0.06);   // Haare seitlich
teil(kopf, 0.5, 0.05, 0.06, HAAR, 0, 0.16, 0.26);                        // Pony
teil(kopf, 0.2, 0.2, 0.2, HAAR, 0, 0.4, -0.12);                          // Dutt
teil(kopf, 0.22, 0.04, 0.22, 0xe0701a, 0, 0.3, -0.12);                   // Haargummi
for (const sx of [-0.12, 0.12]) teil(kopf, 0.07, 0.08, 0.02, 0x2a2018, sx, 0.0, 0.255);   // Augen
teil(kopf, 0.05, 0.05, 0.03, 0xd2a07a, 0, -0.06, 0.26);                  // Nase
for (const sx of [-0.27, 0.27]) teil(kopf, 0.04, 0.1, 0.1, 0xcf9c74, sx, -0.03, 0);   // Ohren
const gesicht = klotz(0.15, 0.025, 0.02, 0xb8695c); gesicht.position.set(0, 1.69, 0.26);   // Mund
const arm = () => {
  const a = klotz(0.3, 0.8, 0.3, SCHWARZ); a.position.set(-0.55, 1.2, 0);
  teil(a, 0.34, 0.1, 0.34, 0x4a4b51, 0, -0.27, 0);                        // Ärmelbund
  teil(a, 0.32, 0.17, 0.32, HAUT, 0, -0.36, 0);                            // Hand
  return a;
};
const armL = arm();
const armR = arm(); armR.position.x = 0.55;
const bein = (seite) => {
  const b = klotz(0.38, 0.8, 0.38, HOSE); b.position.set(0.2 * seite, 0.4, 0);
  teil(b, 0.07, 0.28, 0.22, 0x484a51, 0.2 * seite, 0.0, 0.0);              // Cargotasche außen
  teil(b, 0.03, 0.8, 0.01, 0x5d5d63, 0.12 * seite, 0.0, 0.195);           // Ziernaht
  teil(b, 0.3, 0.2, 0.05, 0x4a4c53, 0, -0.1, 0.2);                       // Kniepolstertasche
  teil(b, 0.4, 0.05, 0.4, 0x25262a, 0, -0.38, 0);                         // Hosensaum über dem Stiefel
  // Sicherheitsstiefel (Haix-Stil): hoher Schaft, Schutzkappe, kräftige Sohle
  teil(b, 0.41, 0.3, 0.42, 0x17171a, 0, -0.52, 0.02);                      // Schaft
  teil(b, 0.41, 0.12, 0.16, 0x2a2a2e, 0, -0.64, 0.26);                     // Zehenkappe
  teil(b, 0.43, 0.1, 0.62, 0x7a7c83, 0, -0.70, 0.1);                       // Sohle
  teil(b, 0.43, 0.025, 0.62, 0xe0701a, 0, -0.655, 0.1);                    // Akzentlinie
  teil(b, 0.12, 0.22, 0.03, 0x55575e, 0, -0.5, 0.235);                     // Schnürung
  for (let i = 0; i < 4; i++) teil(b, 0.2, 0.02, 0.02, 0xe0701a, 0, -0.42 - i * 0.05, 0.255);   // Schnürhaken
  return b;
};
const beinL = bein(-1), beinR = bein(1);
for (const t of [armL, armR, beinL, beinR]) {
  // Drehpunkt an die Schulter bzw. Hüfte legen; angehängte Teile (Hände, Stiefel) wandern mit
  t.geometry = t.geometry.clone(); t.geometry.translate(0, -0.35, 0); t.position.y += 0.35;
  for (const k of t.children) k.position.y -= 0.35;
}
figur.add(torso, kopf, gesicht, armL, armR, beinL, beinR);
szene.add(figur);

const spieler = { x: -6, y: 0, z: -0.5, vy: 0, richtung: Math.PI, radius: 0.45 };

// ---------- Eingabe ----------
const tasten = new Set();
const tastenAktionen = {};   // code -> [fn], von Räumen über ctx.taste() angemeldet
const jedesBildListe = [];   // fn(dt), von Räumen über ctx.jedesBild() angemeldet
let kamYaw = 0, kamPitch = 0.45, kamAbstand = 3;   // Start ganz nah an der Figur (stärkster Zoom)
const immerTasten = {};      // code -> [fn], laufen auch bei offenem Fenster (z. B. Tab für das Protokoll)
let panelOffen = false;
let gesperrt = false;          // Steuerung während Zwischensequenzen aus
addEventListener('keydown', e => {
  const tippt = e.target.matches?.('input[type=text], textarea') && e.code !== 'Tab';
  if (immerTasten[e.code] && !tippt) {
    e.preventDefault();
    if (!gesperrt && !e.repeat) for (const f of immerTasten[e.code]) f();
    return;
  }
  if (ebeneOffen) { if (e.key === 'Escape') schliesseEbene(); return; }
  if (panelOffen) { if (e.key === 'Escape') schliessePanel(); return; }
  tasten.add(e.code);
  if (gesperrt) return;
  if (/^(Key[WASD]|Arrow)/.test(e.code)) mausFangen();
  if (e.code === 'KeyE') benutze();
  for (const f of tastenAktionen[e.code] || []) f();
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => tasten.delete(e.code));
// Fenster verliert den Fokus (z. B. Alt+Tab): losgelassene Tasten kommen nicht mehr an, also alle freigeben
addEventListener('blur', () => tasten.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden) tasten.clear(); });
// Kamera: Die Maus dreht die Kamera ohne gedrückte Taste (Pointer Lock, Esc gibt die Maus frei).
// Gefangen wird sie beim Klick ins Bild oder beim Loslaufen. Finger und Stift drehen weiter per Ziehen.
let ziehen = null;
const mausGefangen = () => document.pointerLockElement === renderer.domElement;
function mausFangen() {
  if (mausGefangen() || panelOffen || ebeneOffen || gesperrt) return;
  try { const p = renderer.domElement.requestPointerLock?.(); p?.catch?.(() => {}); } catch (_) {}
}
function mausFreigeben() { if (mausGefangen()) document.exitPointerLock(); }
renderer.domElement.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') mausFangen();
  ziehen = { x: e.clientX, y: e.clientY };
});
addEventListener('pointerup', () => { ziehen = null; });
addEventListener('pointermove', e => {
  if (panelOffen || ebeneOffen) return;
  const empf = window.LF2.mausEmpfindlichkeit || 1;   // Einstellung per Esc (js/einstellungen.js)
  if (mausGefangen()) {
    kamYaw -= e.movementX * 0.004 * empf;
    kamPitch = Math.min(1.2, Math.max(0.05, kamPitch + e.movementY * 0.003 * empf));
    return;
  }
  if (!ziehen) return;
  kamYaw -= (e.clientX - ziehen.x) * 0.006 * empf;
  kamPitch = Math.min(1.2, Math.max(0.05, kamPitch + (e.clientY - ziehen.y) * 0.004 * empf));
  ziehen = { x: e.clientX, y: e.clientY };
});
renderer.domElement.addEventListener('wheel', e => { kamAbstand = Math.min(16, Math.max(3, kamAbstand + e.deltaY * 0.005)); }, { passive: true });

// ---------- Panel (Aufgabenfenster) ----------
const panel = document.getElementById('panel');
const panelInhalt = document.getElementById('panelInhalt');
let panelBeimSchliessen = null;
function zeigePanel(html, beimSchliessen = null, { breit = false } = {}) {
  mausFreigeben();
  panel.classList.toggle('breit', breit);
  if (panelOffen && panelBeimSchliessen) { const f = panelBeimSchliessen; panelBeimSchliessen = null; f(); }
  panelInhalt.innerHTML = '';
  if (typeof html === 'string') panelInhalt.innerHTML = html; else panelInhalt.appendChild(html);
  panel.style.display = 'flex';
  panelOffen = true; tasten.clear();
  panelBeimSchliessen = beimSchliessen;
}
function schliessePanel() {
  panel.style.display = 'none';
  panelOffen = false;
  const f = panelBeimSchliessen; panelBeimSchliessen = null;
  if (f) f();
}
document.getElementById('panelZu').onclick = schliessePanel;

// ---------- Ebene: zweites Fenster über allem (z. B. Protokoll während der Messung) ----------
const ebene = document.getElementById('ebene');
const ebeneInhalt = document.getElementById('ebeneInhalt');
let ebeneOffen = false, ebeneBeimSchliessen = null;
function zeigeEbene(el, beimSchliessen = null) {
  mausFreigeben();
  if (ebeneOffen) schliesseEbene();
  ebeneInhalt.innerHTML = '';
  ebeneInhalt.appendChild(el);
  ebene.style.display = 'flex';
  ebeneOffen = true; tasten.clear();
  ebeneBeimSchliessen = beimSchliessen;
}
function schliesseEbene() {
  if (!ebeneOffen) return;
  ebene.style.display = 'none';
  ebeneOffen = false;
  const f = ebeneBeimSchliessen; ebeneBeimSchliessen = null;
  if (f) f();
}
document.getElementById('ebeneZu').onclick = schliesseEbene;

// ---------- Stationen (benutzbare Objekte) ----------
const stationen = [];
const hinweis = document.getElementById('hinweis');
function naechsteStation() {
  let beste = null, bd = Infinity;
  for (const s of stationen) {
    const d = Math.hypot(s.x - spieler.x, s.z - spieler.z);
    if (s.aktiv && !s.aktiv()) continue;
    if (d < (s.reichweite ?? 1.8) && d < bd) { beste = s; bd = d; }
  }
  return beste;
}
function benutze() { const s = naechsteStation(); if (s) s.aktion(); }

// ---------- Kontext für Raummodule ----------
function erstelleCtx(raum) {
  const gruppe = new THREE.Group();
  szene.add(gruppe);
  const ctx = {
    THREE, raum, gruppe, fortschritt,
    mitte: { x: (raum.x1 + raum.x2) / 2, z: (raum.z1 + raum.z2) / 2 },
    // Quader in Raumkoordinaten (Weltkoordinaten), y = Unterkante
    box(w, h, d, farbe, x, y, z, { kollision = true } = {}) {
      const m = klotz(w, h, d, farbe);
      m.position.set(x, y + h / 2, z);
      gruppe.add(m);
      if (kollision) welt.kollider.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, y2: y + h });
      return m;
    },
    schild(text, farbe, breite, hoehe) { const s = schild(text, farbe, breite, hoehe); gruppe.add(s); return s; },
    // Station: Sockel mit schwebendem Würfel, E zum Benutzen
    station({ x, z, titel, farbe = 0xf39100, aktion, reichweite }) {
      ctx.box(0.8, 1, 0.8, 0x545454, x, 0, z);
      const w = klotz(0.45, 0.45, 0.45, farbe); w.position.set(x, 1.6, z); gruppe.add(w);
      const s = { x, z, titel, aktion, reichweite, wuerfel: w };
      stationen.push(s);
      return s;
    },
    // Unsichtbarer Interaktionspunkt (für eigene Modelle). titel darf eine Funktion sein,
    // aktiv() kann den Punkt zeitweise abschalten.
    interaktion({ x, z, titel, aktion, reichweite, aktiv }) {
      const s = { x, z, titel, aktion, reichweite, aktiv };
      stationen.push(s);
      return s;
    },
    // Unsichtbare Sperre für den Spieler
    sperre(x1, z1, x2, z2, hoehe = 99) { welt.kollider.push({ x1, x2, z1, z2, y2: hoehe }); },
    // immer = true: Taste wirkt auch bei offenem Fenster (Standardverhalten des Browsers wird unterdrückt)
    taste(code, f, { immer = false } = {}) { ((immer ? immerTasten : tastenAktionen)[code] ||= []).push(f); },
    jedesBild(f) { jedesBildListe.push(f); },
    spieler, haende: { links: armL, rechts: armR }, figur: { gruppe: figur, kopf, gesicht },
    // Steuerung für Zwischensequenzen sperren (an = false) und wieder freigeben (an = true)
    steuerung(an) { gesperrt = !an; if (!an) tasten.clear(); },
    ortVon, kameraHindernisse: welt.kameraHindernisse,
    zeigePanel, schliessePanel, panelOffen: () => panelOffen,
    zeigeEbene, schliesseEbene, ebeneOffen: () => ebeneOffen,
  };
  return ctx;
}
for (const r of RAEUME) RAUM_MODULE[r.id]?.aufbauen(erstelleCtx(r));

// ---------- Fortschrittsanzeige ----------
function zeigeStand() {
  const ids = ['raum1', 'raum2', 'raum3'];
  document.getElementById('stand').textContent = ids.filter(i => fortschritt.istErledigt(i)).length + ' / ' + ids.length;
}
zeigeStand();

// ---------- Bewegung und Kollision ----------
const GRAVITATION = 25, SPRUNG = 8, TEMPO = 5.5, SPRINT = 1.8;
function kollidiert(x, z, y) {
  for (const k of welt.kollider) {
    if (y >= k.y2 - 0.05) continue; // auf dem Objekt stehen
    const nx = Math.max(k.x1, Math.min(x, k.x2));
    const nz = Math.max(k.z1, Math.min(z, k.z2));
    if ((x - nx) ** 2 + (z - nz) ** 2 < spieler.radius ** 2) return true;
  }
  return false;
}
function bodenhoehe(x, z, y) {
  let h = 0;
  for (const k of welt.kollider) {
    if (x > k.x1 - 0.2 && x < k.x2 + 0.2 && z > k.z1 - 0.2 && z < k.z2 + 0.2 && y >= k.y2 - 0.05) h = Math.max(h, k.y2);
  }
  return h;
}

let zuletzt = performance.now(), laufzeit = 0;
const ortAnzeige = document.getElementById('ort');
const strahl = new THREE.Raycaster();

function schritt(dt) {
  // Kamera mit Pfeiltasten
  if (tasten.has('ArrowLeft')) kamYaw += 2 * dt;
  if (tasten.has('ArrowRight')) kamYaw -= 2 * dt;
  if (tasten.has('ArrowUp')) kamPitch = Math.min(1.2, kamPitch + dt);
  if (tasten.has('ArrowDown')) kamPitch = Math.max(0.05, kamPitch - dt);

  let vor = 0, seit = 0;
  if (tasten.has('KeyW')) vor += 1;
  if (tasten.has('KeyS')) vor -= 1;
  if (tasten.has('KeyA')) seit -= 1;
  if (tasten.has('KeyD')) seit += 1;
  if (gesperrt) { vor = 0; seit = 0; }
  const laeuft = vor !== 0 || seit !== 0;
  if (laeuft) {
    const len = Math.hypot(vor, seit);
    // Kamera schaut Richtung -sin(yaw), -cos(yaw)
    const fx = -Math.sin(kamYaw), fz = -Math.cos(kamYaw);
    const rx = -fz, rz = fx;
    const tempo = TEMPO * (tasten.has('ShiftLeft') || tasten.has('ShiftRight') ? SPRINT : 1);
    const dx = (fx * vor + rx * seit) / len * tempo * dt;
    const dz = (fz * vor + rz * seit) / len * tempo * dt;
    if (!kollidiert(spieler.x + dx, spieler.z, spieler.y)) spieler.x += dx;
    if (!kollidiert(spieler.x, spieler.z + dz, spieler.y)) spieler.z += dz;
    const ziel = Math.atan2(dx, dz);
    let diff = ziel - spieler.richtung;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    spieler.richtung += diff * Math.min(1, 12 * dt);
  }
  // Springen und Schwerkraft
  const boden = bodenhoehe(spieler.x, spieler.z, spieler.y);
  if (!gesperrt && tasten.has('Space') && spieler.y <= boden + 0.001) spieler.vy = SPRUNG;
  spieler.vy -= GRAVITATION * dt;
  spieler.y += spieler.vy * dt;
  if (spieler.y < boden) { spieler.y = boden; spieler.vy = 0; }

  // Figur
  figur.position.set(spieler.x, spieler.y, spieler.z);
  figur.rotation.y = spieler.richtung;
  laufzeit += laeuft ? dt * (tasten.has('ShiftLeft') || tasten.has('ShiftRight') ? 15 : 10) : 0;
  const schwung = laeuft ? Math.sin(laufzeit) * 0.6 : 0;
  armL.rotation.x = armL.userData.halten ?? schwung; armR.rotation.x = armR.userData.halten ?? -schwung;
  beinL.rotation.x = -schwung; beinR.rotation.x = schwung;

  // Kamera hinter der Figur, nicht durch Wände
  const ziel = new THREE.Vector3(spieler.x, spieler.y + 1.6, spieler.z);
  const richtung = new THREE.Vector3(
    Math.sin(kamYaw) * Math.cos(kamPitch), Math.sin(kamPitch), Math.cos(kamYaw) * Math.cos(kamPitch));
  strahl.set(ziel, richtung); strahl.far = kamAbstand;
  // Canva-Fassung: Mit Durchsicht bleibt die Kamera auf Abstand, verdeckende Wände bekommen ein Loch (js/optik.js)
  const treffer = window.LF2.optik?.durchsichtAktualisieren ? null : strahl.intersectObjects(welt.kameraHindernisse, false)[0];
  const abstand = treffer ? Math.max(0.5, treffer.distance - 0.3) : kamAbstand;
  kamera.position.copy(ziel).addScaledVector(richtung, abstand);
  kamera.lookAt(ziel);

  // Stationen drehen, Hinweis zeigen
  for (const f of jedesBildListe) f(dt);
  for (const s of stationen) { if (!s.wuerfel) continue; s.wuerfel.rotation.y += dt; s.wuerfel.position.y = 1.6 + Math.sin(performance.now() / 400 + s.x) * 0.08; }
  const s = naechsteStation();
  if (s && !panelOffen && !ebeneOffen) { hinweis.textContent = 'E: ' + (typeof s.titel === 'function' ? s.titel() : s.titel); hinweis.style.display = 'block'; }
  else hinweis.style.display = 'none';

  ortAnzeige.textContent = ortVon(spieler.x, spieler.z).name;
}

function schleife(jetzt) {
  const dt = Math.min(0.05, (jetzt - zuletzt) / 1000);
  zuletzt = jetzt;
  if (!panelOffen && !ebeneOffen) schritt(dt);
  if (window.LF2.optik?.durchsichtAktualisieren) window.LF2.optik.durchsichtAktualisieren(renderer, kamera, spieler, dt);
  renderer.render(szene, kamera);
  requestAnimationFrame(schleife);
}
// Zugriff für Tests in der Browserkonsole
window.LF2.spiel = { spieler, kamera: (yaw, pitch, abstand) => { kamYaw = yaw; kamPitch = pitch; if (abstand) kamAbstand = abstand; }, benutze,
  zeigePanel, schliessePanel, fensterOffen: () => panelOffen || ebeneOffen };
document.getElementById('laden').remove();
// Schatten für alle Modelle, auch für später erzeugte (Geräte auf dem Förderband)
if (window.LF2.optik) { window.LF2.optik.schatten(szene); setInterval(() => window.LF2.optik.schatten(szene), 500); }
requestAnimationFrame(schleife);

})();
