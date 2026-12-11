// Einstellungen: Esc öffnet ein Fenster mit der Mausempfindlichkeit (gilt auch für Ziehen mit Finger oder Stift).
// Ist die Maus gefangen (Pointer Lock), gibt der Browser sie mit Esc frei. Dann öffnet sich das Fenster beim Freigeben.
// Der Wert steht in window.LF2.mausEmpfindlichkeit (main.js rechnet damit) und bleibt in localStorage gespeichert.
(() => {
  const SCHLUESSEL = 'lf2spiel_maus';
  const MIN = 0.2, MAX = 3;
  let wert = parseFloat(localStorage.getItem(SCHLUESSEL));
  if (!(wert >= MIN && wert <= MAX)) wert = 1;
  window.LF2.mausEmpfindlichkeit = wert;

  const S = window.LF2.spiel;
  const sichtbar = id => { const el = document.getElementById(id); return el && el.style.display === 'flex'; };
  const irgendwasOffen = () => (S.fensterOffen ? S.fensterOffen() : false) || sichtbar('panel') || sichtbar('ebene');
  let geoeffnetUm = 0;

  function oeffne() {
    if (irgendwasOffen()) return;
    geoeffnetUm = performance.now();
    const el = document.createElement('div'); el.dataset.art = 'einstellungen';
    el.innerHTML = `<h2>Einstellungen</h2>
      <label style="display:block;font-weight:600;margin:6px 0 8px">Mausempfindlichkeit: <span class="ew-wert"></span></label>
      <div style="display:flex;align-items:center;gap:12px">
        <span style="color:#545454">langsam</span>
        <input type="range" min="${MIN}" max="${MAX}" step="0.05" style="flex:1;accent-color:#004993">
        <span style="color:#545454">schnell</span></div>
      <p style="margin:14px 0 0;display:flex;gap:10px;justify-content:flex-end">
        <button type="button" class="ew-standard" style="background:#777">Standard</button>
        <button type="button" class="ew-fertig">Weiterspielen</button></p>
      <p style="margin:10px 0 0;color:#545454;font-size:13px">Esc öffnet dieses Fenster jederzeit wieder.</p>`;
    const regler = el.querySelector('input'), anzeige = el.querySelector('.ew-wert');
    const setze = v => {
      wert = Math.round(Math.min(MAX, Math.max(MIN, v)) * 100) / 100;
      window.LF2.mausEmpfindlichkeit = wert; localStorage.setItem(SCHLUESSEL, String(wert));
      regler.value = wert; anzeige.textContent = wert.toLocaleString('de-DE', { minimumFractionDigits: 2 });
    };
    regler.addEventListener('input', () => setze(parseFloat(regler.value)));
    el.querySelector('.ew-standard').onclick = () => setze(1);
    el.querySelector('.ew-fertig').onclick = () => S.schliessePanel();
    setze(wert);
    S.zeigePanel(el);
  }

  // Esc ohne gefangene Maus: Fenster öffnen. Läuft vor main.js (capture), damit Esc das Fenster nicht gleich wieder schließt.
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (performance.now() - geoeffnetUm < 400) { e.stopImmediatePropagation(); return; }   // gerade über die Mausfreigabe geöffnet
    if (irgendwasOffen()) return;   // offene Fenster schließt main.js wie bisher
    e.stopImmediatePropagation(); e.preventDefault();
    oeffne();
  }, true);
  // Esc bei gefangener Maus: Der Browser gibt die Maus frei, das Fenster öffnet sich dabei
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement || !document.hasFocus()) return;
    setTimeout(() => { if (!irgendwasOffen()) oeffne(); }, 0);
  });
})();
