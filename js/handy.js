// Handy- und Tabletsteuerung: Joystick links, Knöpfe rechts, Protokoll und Diagramm oben links.
// Schickt dieselben Tastenereignisse wie die Tastatur (KeyW, Space, KeyE, Tab, KeyQ ...), der Spielkern bleibt unverändert.
// Die Kamera dreht man wie bisher durch Ziehen im Bild. Erscheint erst, wenn das Gerät einen Touchscreen als Hauptzeiger hat
// oder der erste Finger den Bildschirm berührt.
(() => {
  const css = `
  #handy{display:none}
  body.handy #handy{display:block}
  body.handy #steuerung{display:none}
  #handy .hb{position:fixed;z-index:5;border-radius:50%;background:rgba(255,255,255,.28);border:2px solid rgba(255,255,255,.75);
    color:#fff;font:600 13px "Segoe UI",Arial,sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;
    touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 2px 10px rgba(0,0,0,.25);text-shadow:0 1px 3px rgba(0,0,0,.6)}
  #handy .hb.an{background:rgba(243,145,0,.75)}
  #handyStick{left:22px;bottom:22px;width:130px;height:130px}
  #handyKnauf{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(255,255,255,.85);pointer-events:none}
  #handySprung{right:24px;bottom:28px;width:78px;height:78px}
  #handyE{right:116px;bottom:44px;width:70px;height:70px;background:rgba(243,145,0,.6)}
  #handy .oben{position:fixed;top:8px;z-index:25;border-radius:8px;background:rgba(0,73,147,.85);color:#fff;border:0;
    font:600 13px "Segoe UI",Arial,sans-serif;padding:8px 12px;touch-action:manipulation}
  #handyTab{left:8px} #handyQ{left:104px} #handyG{left:200px}
  canvas{touch-action:none}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="handy">
    <div class="hb" id="handyStick"><div id="handyKnauf"></div></div>
    <div class="hb" id="handyE">Benutzen</div>
    <div class="hb" id="handySprung">Springen</div>
    <button type="button" class="oben" id="handyTab">Protokoll</button>
    <button type="button" class="oben" id="handyQ">Diagramm</button>
    <button type="button" class="oben" id="handyG">Glossar</button>
  </div>`);

  const zeigen = () => document.body.classList.add('handy');
  if (matchMedia('(pointer: coarse)').matches) zeigen();
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') zeigen(); }, true);

  // Taste drücken und loslassen wie auf der Tastatur
  const gedrueckt = new Set();
  const runter = code => { if (gedrueckt.has(code)) return; gedrueckt.add(code); dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true })); };
  const hoch = code => { if (!gedrueckt.delete(code)) return; dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true })); };
  const setze = (code, an) => an ? runter(code) : hoch(code);

  // Ereignisse der Bedienelemente nicht an die Kamerasteuerung weitergeben (Fenster-Listener in main.js)
  function abschirmen(el) {
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) el.addEventListener(t, e => e.stopPropagation());
  }

  // Joystick: Auslenkung ergibt W/A/S/D, weit ausgelenkt wird gerannt (Shift)
  const stick = document.getElementById('handyStick'), knauf = document.getElementById('handyKnauf');
  let stickId = null;
  function stickSetzen(e) {
    const r = stick.getBoundingClientRect(), rad = r.width / 2;
    let dx = e.clientX - (r.left + rad), dy = e.clientY - (r.top + rad);
    const l = Math.hypot(dx, dy), max = rad - 10;
    if (l > max) { dx *= max / l; dy *= max / l; }
    knauf.style.transform = `translate(${dx}px,${dy}px)`;
    const nx = dx / max, ny = dy / max, staerke = Math.min(1, l / max);
    const tot = 0.3;
    setze('KeyW', ny < -tot); setze('KeyS', ny > tot);
    setze('KeyA', nx < -tot); setze('KeyD', nx > tot);
    setze('ShiftLeft', staerke > 0.92);
  }
  function stickLos() {
    stickId = null; knauf.style.transform = '';
    for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft']) hoch(c);
  }
  abschirmen(stick);
  stick.addEventListener('pointerdown', e => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); stickSetzen(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === stickId) stickSetzen(e); });
  stick.addEventListener('pointerup', e => { if (e.pointerId === stickId) stickLos(); });
  stick.addEventListener('pointercancel', stickLos);
  stick.addEventListener('lostpointercapture', () => { if (stickId !== null) stickLos(); });

  // Halteknöpfe (gedrückt halten = Taste gedrückt halten)
  function knopf(id, code) {
    const el = document.getElementById(id);
    abschirmen(el);
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); el.classList.add('an'); runter(code); });
    const los = () => { el.classList.remove('an'); hoch(code); };
    el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los); el.addEventListener('lostpointercapture', los);
  }
  knopf('handySprung', 'Space');
  knopf('handyE', 'KeyE');
  // Protokoll, Diagramm und Glossar wirken auch bei offenem Fenster, deshalb liegen sie über den Fenstern
  for (const [id, code] of [['handyTab', 'Tab'], ['handyQ', 'KeyQ'], ['handyG', 'KeyG']]) {
    const el = document.getElementById(id);
    abschirmen(el);
    el.addEventListener('click', () => { runter(code); hoch(code); });
  }
  // Der orange Hinweis "E: ..." lässt sich auch antippen
  const hinweis = document.getElementById('hinweis');
  if (hinweis) hinweis.addEventListener('click', () => { runter('KeyE'); hoch('KeyE'); });

  // Zwei Finger im Bild: zoomen (wird als Mausrad an die Kamera gegeben), dabei dreht die Kamera nicht
  const finger = new Map();
  let pinchAbstand = 0;
  const bildflaeche = () => document.querySelector('body > canvas');
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || e.target !== bildflaeche()) return;
    finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (finger.size === 2) { const [p, q] = [...finger.values()]; pinchAbstand = Math.hypot(p.x - q.x, p.y - q.y); }
  }, true);
  addEventListener('pointermove', e => {
    if (!finger.has(e.pointerId)) return;
    finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (finger.size < 2) return;
    e.stopPropagation();
    const [p, q] = [...finger.values()], d = Math.hypot(p.x - q.x, p.y - q.y);
    const c = bildflaeche();
    if (c && pinchAbstand) c.dispatchEvent(new WheelEvent('wheel', { deltaY: (pinchAbstand - d) * 4 }));
    pinchAbstand = d;
  }, true);
  const fingerWeg = e => { finger.delete(e.pointerId); pinchAbstand = 0; };
  addEventListener('pointerup', fingerWeg, true); addEventListener('pointercancel', fingerWeg, true);

  // Fenster offen: Joystick loslassen, sonst läuft die Figur nach dem Schließen weiter
  setInterval(() => {
    const offen = ['panel', 'ebene'].some(id => { const el = document.getElementById(id); return el && el.style.display === 'flex'; });
    if (offen && stickId !== null) stickLos();
  }, 200);
})();
