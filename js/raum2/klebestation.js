(() => {
// Prüfhalle: Klebestation. Nach der Abnahme beschriften die SuS die Prüfplakette mit dem Edding
// (Monat und Jahr der nächsten Prüfung) und kleben sie auf das Gerät.
// Das heutige Datum kommt aus der Systemzeit. Grundlage ist DGUV Vorschrift 3, Tabelle 1 B
// (ortsveränderliche elektrische Betriebsmittel, Bild in bilder/dguv3_tabelle_1b.png):
//   Richtwert 6 Monate, auf Baustellen 3 Monate.
//   Bei einer Fehlerquote unter 2 Prozent darf die Frist verlängert werden, höchstens auf
//   ein Jahr (Baustellen, Fertigungsstätten, Werkstätten oder ähnliche Bedingungen)
//   oder zwei Jahre (Büros oder ähnliche Bedingungen).
// Spielraum: Richtig ist die zulässige Frist (Höchstwert) oder bis zu 1 Monat kürzer, nie länger.
//   Deutlich kürzer belastet den Betrieb unnötig, deutlich länger ist nicht zulässig.
// Je Gerät steht in js/raum2/geraete.js ein Eintrag `plakette` (nur nötig für fehlerfreie Geräte).

const pad2 = (n) => String(n).padStart(2, '0');
const heute = () => { const d = new Date(); return { t: d.getDate(), m: d.getMonth() + 1, j: d.getFullYear() }; };
const datumText = (h) => `${pad2(h.t)}.${pad2(h.m)}.${h.j}`;

const BEREICH = {
  baustelle: { richt: 3, name: 'Baustellen' },
  werkstatt: { richt: 6, name: 'Fertigungsstätten, Werkstätten oder ähnliche Bedingungen', max: 12 },
  buero: { richt: 6, name: 'Büros oder ähnliche Bedingungen', max: 24 },
};

function regel(g) {
  const p = g.plakette, b = BEREICH[p.bereich];
  const quote = p.auffaellig / p.geprueft * 100;
  const ok = quote < 2;
  const hoechst = ok ? (b.max || 12) : b.richt;
  return { quote, ok, richt: b.richt, hoechst, min: Math.ceil(b.richt / 2), bereich: p.bereich };
}
const prozent = (q) => q.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %';
const monate = (n) => n === 1 ? '1 Monat' : n + ' Monate';

// Monate zwischen heute und dem eingetragenen Monat
const abstand = (h, monat, jahr) => (jahr - h.j) * 12 + (monat - h.m);

function pruefe(g, monat, jahr, h = heute()) {
  const r = regel(g), i = abstand(h, monat, jahr);
  const eingetragen = `Du hast ${pad2(monat)}/${jahr} eingetragen, das sind ${monate(i)}.`;
  if (i <= 0) return { ok: false, i, text: 'Der Prüftermin auf der Plakette liegt nicht in der Zukunft. Die Plakette zeigt, wann das Gerät das nächste Mal geprüft werden muss.' };
  if (i > r.hoechst) {
    if (!r.ok) return { ok: false, i, text: `In diesem Betriebsbereich liegt die Fehlerquote über 2 Prozent. Dann darf die Prüffrist nicht verlängert werden und es gilt der Richtwert von ${monate(r.richt)}. ${eingetragen}` };
    const b = BEREICH[r.bereich];
    return { ok: false, i, text: `Auch bei einer Fehlerquote unter 2 Prozent darf die Prüffrist nicht beliebig verlängert werden. Für ${b.name} nennt die Tabelle höchstens ${r.hoechst === 12 ? 'ein Jahr' : 'zwei Jahre'}. ${eingetragen}` };
  }
  if (i < r.hoechst - 1) return { ok: false, i, text: `Es wäre nicht schlau, früher zu prüfen als nötig. Jede zusätzliche Prüfung bindet Personal und nimmt das Gerät aus dem Betrieb, das belastet den Betrieb unnötig. Für diesen Einsatzort und diese Fehlerquote darf die Frist ${monate(r.hoechst)} betragen. ${eingetragen}` };
  return { ok: true, i, text: '' };
}

// Erster Fehlversuch: Hand 1 verweist nur auf die Tabelle und nennt Stichwörter, keinen Wert
const STICHWORT = { baustelle: '„Baustellen“', werkstatt: '„Fertigungsstätten“ und „Werkstätten“', buero: '„Büros“' };
function hinweis(g, res) {
  const r = regel(g);
  const richtung = res.i <= 0 ? res.text : res.i > r.hoechst ? 'Deine Prüffrist ist zu lang.' : 'Deine Prüffrist ist kürzer als nötig.';
  const quote = r.ok
    ? `Die Fehlerquote in diesem Betriebsbereich liegt unter 2 Prozent. Achte deshalb auf die Stichwörter „Fehlerquote < 2 Prozent“ und „Maximalwerte“ und such dort nach ${STICHWORT[r.bereich]}.`
    : `Die Fehlerquote in diesem Betriebsbereich liegt über 2 Prozent. Achte deshalb auf das Stichwort „Richtwert“${r.bereich === 'baustelle' ? ' und den Zusatz „auf Baustellen“' : ''}.`;
  return `${richtung} Schau in der DGUV Vorschrift 3, Tabelle 1 B in die Spalte „Prüffrist Richt und Maximalwerte“. ${quote} Den Einsatzort und die Fehlerquote findest du links in der Info zum Prüfling.`;
}
// Ab dem zweiten Fehlversuch: Hand 1 nennt den richtigen Wert
function loesungText(g, h = heute()) {
  const r = regel(g), n = h.m - 1 + r.hoechst;
  return `Richtig wäre eine Prüffrist von ${r.hoechst === 1 ? '1 Monat' : r.hoechst + ' Monaten'}, die nächste Prüfung also im ${pad2(n % 12 + 1)}/${h.j + Math.floor(n / 12)}.`;
}

// ---------- Prüfplakette zeichnen ----------
const GROESSE = 520, MITTE = 260;
function positionen(h) {
  const liste = [];
  const pol = (grad, r) => ({ x: MITTE + r * Math.sin(grad * Math.PI / 180), y: MITTE - r * Math.cos(grad * Math.PI / 180) });
  for (let m = 1; m <= 12; m++) { const w = -126.5 + (m - 1) * 23; liste.push({ art: 'monat', wert: m, text: String(m), w, ...pol(w, 190) }); }
  for (let k = 0; k < 6; k++) { const w = 213.75 - k * 13.5; liste.push({ art: 'jahr', wert: h.j + k, text: String((h.j + k) % 100).padStart(2, '0'), w, ...pol(w, 196) }); }
  return liste;
}
function edding(x, el, seed) {
  // unregelmäßige Schleife um die Zahl, wie von Hand mit dem Edding gezogen
  x.save(); x.strokeStyle = '#111'; x.lineWidth = 6; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath();
  for (let a = 0; a <= 7.0; a += 0.18) {
    const r = 25 + 2.5 * Math.sin(a * 2.3 + seed) + a * 0.45;
    const px = el.x + r * 1.05 * Math.cos(a + seed), py = el.y + r * 0.95 * Math.sin(a + seed);
    a === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
  }
  x.stroke(); x.restore();
}
function zeichnePlakette(cv, h, st) {
  const x = cv.getContext('2d');
  x.clearRect(0, 0, GROESSE, GROESSE);
  x.fillStyle = '#e8801a'; x.beginPath(); x.arc(MITTE, MITTE, 250, 0, 7); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3;
  // Trennlinien
  for (let m = 0; m <= 12; m++) {
    const w = (-138 + m * 23) * Math.PI / 180;
    x.beginPath(); x.moveTo(MITTE + 160 * Math.sin(w), MITTE - 160 * Math.cos(w)); x.lineTo(MITTE + 236 * Math.sin(w), MITTE - 236 * Math.cos(w)); x.stroke();
  }
  for (let k = 0; k <= 6; k++) {
    const w = (220.5 - k * 13.5) * Math.PI / 180;
    x.beginPath(); x.moveTo(MITTE + 168 * Math.sin(w), MITTE - 168 * Math.cos(w)); x.lineTo(MITTE + 236 * Math.sin(w), MITTE - 236 * Math.cos(w)); x.stroke();
  }
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '600 44px Arial'; x.fillText('Geprüft', MITTE, MITTE - 70);
  x.font = '600 40px Arial'; x.fillText('nach VDE', MITTE, MITTE - 18);
  x.font = '600 38px Arial'; x.fillText('0701/0702', MITTE, MITTE + 30);
  x.font = '17px Arial'; x.fillText('Monat oben, Jahr unten', MITTE, MITTE + 72);
  const el = positionen(h);
  for (const e of el) {
    const aktiv = st.hover && st.hover.art === e.art && st.hover.wert === e.wert;
    if (aktiv) { x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(e.x, e.y, 24, 0, 7); x.fill(); }
    x.save(); x.translate(e.x, e.y); x.rotate((e.art === 'jahr' ? e.w - 180 : e.w) * Math.PI / 180);
    x.fillStyle = '#fff'; x.font = e.art === 'monat' ? 'bold 34px Arial' : 'bold 26px Arial'; x.fillText(e.text, 0, 0); x.restore();
  }
  for (const e of el) {
    if ((e.art === 'monat' && st.monat === e.wert) || (e.art === 'jahr' && st.jahr === e.wert)) edding(x, e, e.wert * 1.7);
  }
}

// Mauszeiger: Edding (Spitze unten links)
const EDDING = (() => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44'><polygon points='11,31 32,10 39,17 18,38' fill='#2b2b2b' stroke='#fff' stroke-width='1.5'/><polygon points='3,41 11,31 18,38' fill='#111' stroke='#fff' stroke-width='1'/><polygon points='20,23 27,16 31,20 24,27' fill='#fff'/><polygon points='32,10 36,6 43,13 39,17' fill='#c81e1e'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 3 41, crosshair`;
})();

// ---------- Fenster ----------
function infoHtml(g) {
  const p = g.plakette, r = regel(g), h = heute();
  return `<div style="font-size:13.5px;line-height:1.45">
    <div style="font-weight:700;color:#004993;margin-bottom:4px">${g.name}</div>
    <div>Ident.-Nr. ${g.daten.ident}</div>
    <div>Einsatzort: ${p.ort}</div>
    <div style="margin-top:4px">Letzte Prüfungen in diesem Betriebsbereich: ${p.auffaellig} von ${p.geprueft} Geräten mit Abweichungen von den Grenzwerten (${prozent(r.quote)}).</div>
    <div style="margin-top:4px;padding:4px 8px;border-radius:5px;background:${r.ok ? '#dff3e3' : '#fde2e2'};color:${r.ok ? '#14602b' : '#8a1c1c'}">
      Fehlerquote höchstens 2 Prozent: ${r.ok ? 'eingehalten' : 'nicht eingehalten'}</div>
    <div style="margin-top:4px">Heute ist der ${datumText(h)}.</div>
    <div style="margin-top:4px;color:#555">Prüffristen ortsveränderlicher Betriebsmittel stehen in der DGUV Vorschrift 3, Tabelle 1 B.</div></div>`;
}

// ctx.zeigePanel mit Plakette. beiKleben({ ok, text, i, canvas, monat, jahr }) wird beim Klick auf "Plakette aufkleben" gerufen.
function oeffne(ctx, g, { beiKleben }) {
  const h = heute();
  const st = { monat: 0, jahr: 0, hover: null };
  const el = document.createElement('div');
  el.innerHTML = `<h2 style="margin-bottom:6px">Klebestation</h2>
    <p style="margin:0 0 12px">Lege das Prüfintervall fest. Markiere mit dem Edding Monat und Jahr der nächsten Prüfung auf der Plakette.</p>
    <div style="display:flex;gap:22px;align-items:flex-start;flex-wrap:wrap">
      <div class="kl-info" style="flex:1 1 250px;max-width:320px;background:#f4f7fb;border:1px solid #c9d6e6;border-radius:8px;padding:10px 12px">${infoHtml(g)}</div>
      <div style="flex:1 1 330px;text-align:center">
        <canvas width="${GROESSE}" height="${GROESSE}" style="width:min(400px,100%);cursor:${EDDING}"></canvas>
        <div class="kl-ziel" style="min-height:24px;margin:4px 0 10px;font-size:15px"></div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button type="button" class="tab">DGUV-Tabelle ansehen</button>
          <button type="button" class="weg" style="background:#5b6770">Markierungen abwischen</button>
          <button type="button" class="kleb" style="background:#e8801a">Plakette aufkleben</button></div></div></div>`;
  const cv = el.querySelector('canvas'), ziel = el.querySelector('.kl-ziel');
  const neu = () => {
    zeichnePlakette(cv, h, st);
    ziel.textContent = st.monat && st.jahr ? `Nächste Prüfung: ${pad2(st.monat)}/${st.jahr}` : 'Markiere einen Monat und ein Jahr.';
  };
  const treffer = (e) => {
    const r = cv.getBoundingClientRect(), s = GROESSE / r.width;
    const px = (e.clientX - r.left) * s, py = (e.clientY - r.top) * s;
    let best = null, d0 = 30;
    for (const p of positionen(h)) { const d = Math.hypot(p.x - px, p.y - py); if (d < d0) { d0 = d; best = p; } }
    return best;
  };
  cv.onpointermove = (e) => { const t = treffer(e); const n = t ? { art: t.art, wert: t.wert } : null; if (JSON.stringify(n) !== JSON.stringify(st.hover)) { st.hover = n; neu(); } };
  cv.onpointerleave = () => { st.hover = null; neu(); };
  cv.onclick = (e) => { const t = treffer(e); if (!t) return; st[t.art === 'monat' ? 'monat' : 'jahr'] = t.wert; neu(); };
  el.querySelector('.weg').onclick = () => { st.monat = st.jahr = 0; neu(); };
  el.querySelector('.tab').onclick = () => {
    const t = document.createElement('div');
    t.innerHTML = `<h2 style="margin:0 0 8px;color:#004993">DGUV Vorschrift 3, Tabelle 1 B</h2>
      <img src="bilder/dguv3_tabelle_1b.png" alt="DGUV Vorschrift 3, Tabelle 1 B: Wiederholungsprüfungen ortsveränderlicher elektrischer Betriebsmittel" style="width:100%;display:block;border:1px solid #ddd">`;
    ctx.zeigeEbene(t);
  };
  el.querySelector('.kleb').onclick = () => {
    if (!st.monat || !st.jahr) { ziel.textContent = 'Markiere zuerst Monat und Jahr mit dem Edding.'; ziel.style.color = '#b32c22'; return; }
    ziel.style.color = '';
    const res = pruefe(g, st.monat, st.jahr, h);
    const kopie = document.createElement('canvas'); kopie.width = kopie.height = GROESSE;
    zeichnePlakette(kopie, h, { monat: st.monat, jahr: st.jahr, hover: null });
    beiKleben({ ...res, monat: st.monat, jahr: st.jahr, canvas: kopie });
  };
  // Versteckter Debug (dreimal auf den Rand über dem Fenster klicken, siehe js/raum2/protokoll.js):
  // markiert die zulässige Frist, aufkleben muss man selbst
  el.dataset.debug = '1';
  el.debugAusfuellen = () => {
    const n = h.m - 1 + regel(g).hoechst;
    st.monat = n % 12 + 1; st.jahr = h.j + Math.floor(n / 12); neu();
  };
  window.LF2.r2.protokoll?.debugRandEinbauen?.();
  neu();
  ctx.zeigePanel(el, null, { breit: true });
}

window.LF2.r2 = window.LF2.r2 || {};
Object.assign(window.LF2.r2, { klebe: { regel, pruefe, hinweis, loesungText, oeffne, infoHtml, heute, datumText, zeichnePlakette } });
})();
