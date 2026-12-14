(() => {
// Prüfhalle: Prüf- und Messprotokoll (abgespeckt nach dem IHK/PAL-Formular
// "Erst- und Wiederholungsprüfung ortsveränderlicher elektrischer Geräte"), nur DIN VDE 0701/0702.

const SICHT = [
  ['typenschild', 'Typenschild/Warnhinweise/Kennzeichnungen'],
  ['gehaeuse', 'Gehäuse/Schutzabdeckungen'],
  ['leitung', 'Anschlussleitung/-stecker'],
  ['zugentlastung', 'Biegeschutz/Zugentlastung der Anschlussleitung'],
];
const MESS = [
  ['rpe', 'Schutzleiterwiderstand', 'Ω'],
  ['riso', 'Isolationswiderstand', 'MΩ'],
  ['iabl', 'Schutzleiterstrom', 'mA'],
  ['ibs', 'Berührungsstrom', 'mA'],
  ['iea', 'Ersatzableitstrom', 'mA'],
];
const ZEILEN = MESS.length;                 // Messzeilen im Protokoll, Reihenfolge von oben nach unten
const MESS_NAME = Object.fromEntries(MESS.map(([k, n]) => [k, n]));
const MESS_EINHEIT = Object.fromEntries(MESS.map(([k, , e]) => [k, e]));
const MESSGERAET = { typ: 'Prüftec PT 702', ident: 'MG-0702-01' };
const PRUEFER = 'Auszubildende Fachkraft für Veranstaltungstechnik';

const CSS = `
.pk{font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#111}
.pk h2{margin:0;font-size:18px;color:#111}
.pk .rot{color:#c00;font-weight:700;font-size:12px;text-align:right}
.pk table{width:100%;border-collapse:collapse;margin-top:6px}
.pk td,.pk th{border:1px solid #333;padding:3px 5px;vertical-align:middle;text-align:left}
.pk th{background:#eee;font-weight:700}
.pk .feld{color:#004993;font-weight:600}
.pk input[type=text]{width:70px;font:inherit;border:1px solid #999;padding:2px 4px}
.pk input.lang{width:100%;box-sizing:border-box}
.pk label{white-space:nowrap;margin-right:10px;cursor:pointer}
.pk .knoepfe{display:flex;gap:8px;justify-content:flex-end;margin:8px 0}
#ebene .pk-leiste{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:10px 0 4px}
#ebene .pk-oben{display:flex;justify-content:flex-end;margin:0 90px 6px 0}
#ebene .pk-leiste button,#ebene .pk-oben button{border:0;border-radius:6px;padding:8px 14px;font-size:14px;cursor:pointer}
#ebene button.grau{background:#777}
#ebene button.debug{background:#fff;color:#8a5a00;border:1px dashed #c98a00;font-size:12px;padding:4px 10px}
.pk .offen{background:#ffe08a!important;outline:2px solid #f39100}
.pk-frage{background:#fff4d6;border:2px solid #f39100;border-radius:6px;padding:10px 12px;margin:8px 0;font-size:14px}
.pk-frage div{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}
.pk .mitte{text-align:center}
.pk select{font:inherit;padding:2px 4px;border:1px solid #999;max-width:210px}
.pk .nr{font-weight:700;white-space:nowrap}
.pk .hinweis{background:#fff4d6;border:1px solid #f39100;padding:6px 8px;margin:6px 0;border-radius:4px}
#druck{display:none}
@media print{
  body>*:not(#druck){display:none!important}
  #druck{display:block!important}
  #druck .pk{font-size:10.5pt}
  #druck table{break-inside:avoid;page-break-inside:avoid}
  #druck tr{break-inside:avoid}
  @page{margin:14mm}
}
`;

function heute() { const d = new Date(); return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
function naechsterTermin() { const d = new Date(); d.setFullYear(d.getFullYear() + 1); return d.toLocaleDateString('de-DE', { month: '2-digit', year: 'numeric' }); }
function dateistempel() { const d = new Date(); return `${d.getFullYear()}_${String(d.getMonth() + 1).padStart(2, '0')}_${String(d.getDate()).padStart(2, '0')}`; }

function cssEinbauen() {
  if (document.getElementById('pk-css')) return;
  const st = document.createElement('style'); st.id = 'pk-css'; st.textContent = CSS; document.head.appendChild(st);
  const d = document.createElement('div'); d.id = 'druck'; document.body.appendChild(d);
}

// Baut das Protokoll. daten = gespeicherte Eingaben (wird direkt verändert), speichern() sichert sie.
// druck = true liefert die statische Druckfassung.
function html(g, daten, druck = false) {
  const x = (an) => druck ? (an ? '☒' : '☐') : '';
  const radio = (name, wert, text) => druck
    ? `${x(daten[name] === wert)} ${text}`
    : `<label><input type="radio" name="${name}" value="${wert}" ${daten[name] === wert ? 'checked' : ''}> ${text}</label>`;
  const text = (name, cls = '') => druck
    ? `<span class="feld">${(daten[name] || '').replace(/[<>&]/g, '')}</span>`
    : `<input type="text" name="${name}" class="${cls}" value="${(daten[name] || '').replace(/"/g, '&quot;')}">`;
  const d = g.daten;
  return `
  <div class="pk">
    <table><tr><td style="border:0;padding:0"><h2>Erst- und Wiederholungsprüfung ortsveränderlicher elektrischer Geräte</h2>Prüf- und Messprotokoll</td>
      <td style="border:0" class="rot">Nur für Ausbildungs-<br>und Prüfungszwecke<br>zu verwenden!</td></tr></table>
    <table>
      <tr><td><b>Gerät:</b> <span class="feld">${g.name}</span></td><td><b>Prüfer/-in:</b> <span class="feld">${PRUEFER}</span></td></tr>
      <tr><td colspan="2"><b>Prüfung nach:</b> ☒ DIN VDE 0701/0702 &nbsp;&nbsp;&nbsp; ${radio('pruefart', 'neu', 'Neugerät')} ${radio('pruefart', 'wiederholung', 'Wiederholungsprüfung')}</td></tr>
    </table>
    <table>
      <tr><th colspan="6">Gerätedaten</th></tr>
      <tr><td>Hersteller:</td><td class="feld">${d.hersteller}</td><td>Nennspannung:</td><td class="feld">${d.spannung} V</td><td>Schutzklasse:</td><td>${radio('sk', '1', 'I')} ${radio('sk', '2', 'II')} ${radio('sk', '3', 'III')}</td></tr>
      <tr><td>Typ:</td><td class="feld">${d.typ}</td><td>Nennstrom:</td><td class="feld">${d.strom} A</td><td>Schutzart:</td><td class="feld">IP ${d.ip}</td></tr>
      <tr><td>Serien-Nr.:</td><td class="feld">${d.serien}</td><td>Nennleistung:</td><td class="feld">${d.leistung} W</td><td>Anschlussleitung:</td><td class="feld">${d.leitung} m</td></tr>
      <tr><td>Ident.-Nr.:</td><td class="feld">${d.ident}</td><td>Frequenz:</td><td class="feld">${d.frequenz}${d.frequenz === '–' ? '' : ' Hz'}</td><td></td><td></td></tr>
    </table>
    <table>
      <tr><th>Sichtprüfung</th><th class="mitte">i.O.</th><th class="mitte">n.i.O.</th></tr>
      ${SICHT.map(([k, t]) => `<tr><td>${t}</td>
        <td class="mitte">${druck ? x(daten['s_' + k] === 'io') : `<input type="radio" name="s_${k}" value="io" ${daten['s_' + k] === 'io' ? 'checked' : ''}>`}</td>
        <td class="mitte">${druck ? x(daten['s_' + k] === 'nio') : `<input type="radio" name="s_${k}" value="nio" ${daten['s_' + k] === 'nio' ? 'checked' : ''}>`}</td></tr>`).join('')}
    </table>
    <table>
      <tr><th>Nr.</th><th>Messung (in der Reihenfolge, in der du misst)</th><th>Grenzwert</th><th>Messwert</th><th class="mitte">i.O.</th><th class="mitte">n.i.O.</th><th>Bemerkungen</th></tr>
      ${Array.from({ length: ZEILEN }, (_, i) => {
        const z = 'z' + (i + 1), art = daten[z + '_art'] || '', e = MESS_EINHEIT[art] || '';
        const wahl = druck ? `<span class="feld">${MESS_NAME[art] || ''}</span>`
          : `<select name="${z}_art"><option value="">bitte wählen</option>${MESS.map(([k, n]) => `<option value="${k}" ${art === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
        const ein = `<span class="einheit" data-zeile="${z}">${e}</span>`;
        return `<tr><td class="nr">${i + 1}.</td><td>${wahl}</td><td>${text(z + '_gw')} ${ein}</td><td>${text(z + '_mw')} ${ein}</td>
        <td class="mitte">${druck ? x(daten[z + '_e'] === 'io') : `<input type="radio" name="${z}_e" value="io" ${daten[z + '_e'] === 'io' ? 'checked' : ''}>`}</td>
        <td class="mitte">${druck ? x(daten[z + '_e'] === 'nio') : `<input type="radio" name="${z}_e" value="nio" ${daten[z + '_e'] === 'nio' ? 'checked' : ''}>`}</td>
        <td>${text(z + '_bem', 'lang')}</td></tr>`;
      }).join('')}
    </table>
    <table>
      <tr><td style="width:30%"><b>Verwendetes Messgerät</b></td><td>Fabrikat/Typ: <span class="feld">${MESSGERAET.typ}</span> &nbsp; Ident.-Nr.: <span class="feld">${MESSGERAET.ident}</span></td></tr>
      <tr><td><b>Prüfergebnis</b></td><td>${radio('ergebnis', 'keine', 'keine Mängel festgestellt')} ${radio('ergebnis', 'maengel', 'Mängel festgestellt')}</td></tr>
      <tr><td><b>Mängel/Bemerkungen</b></td><td>${text('maengel', 'lang')}</td></tr>
      <tr><td><b>Nächster Prüftermin</b></td><td class="feld">${naechsterTermin()}</td></tr>
      <tr><td><b>Ort, Datum</b></td><td class="feld">Prüfhalle, ${heute()}</td></tr>
    </table>
  </div>`;
}

// Felder, die beim Speichern noch offen sind. Steht irgendwo n.i.O., reicht das für den Abschluss:
// dann werden die übrigen Prüfschritte nicht mehr verlangt.
function luecken(d) {
  const leer = (n) => !(d[n] || '').trim();
  const offen = ['pruefart', 'sk'].filter(leer);
  const zeilen = Array.from({ length: ZEILEN }, (_, i) => 'z' + (i + 1));
  // n.i.O. in einer Messzeile zählt nur, wenn die Zeile auch eine Messung mit Messwert enthält
  const nio = SICHT.some(([k]) => d['s_' + k] === 'nio') || zeilen.some(z => d[z + '_e'] === 'nio' && !leer(z + '_art') && !leer(z + '_mw'));
  if (!nio) {
    for (const [k] of SICHT) if (leer('s_' + k)) offen.push('s_' + k);
    const teile = (z) => [z + '_art', z + '_gw', z + '_mw', z + '_e'];
    const begonnen = zeilen.filter(z => teile(z).some(n => !leer(n)));
    if (!begonnen.length) offen.push('z1_art');
    for (const z of begonnen) offen.push(...teile(z).filter(leer));
  }
  if (leer('ergebnis')) offen.push('ergebnis');
  if (d.ergebnis === 'maengel' && leer('maengel')) offen.push('maengel');
  return offen;
}

// Versteckter Debug: dreimal kurz hintereinander auf den farbigen Rand über dem Fenster klicken,
// etwa 5 mm vom linken Ende (Klicks höchstens einen halben Zentimeter voneinander entfernt).
// Gilt für jedes Fenster mit data-debug und debugAusfuellen(): Protokoll (füllt es richtig aus, Pult frei)
// und Klebestation (markiert Monat und Jahr richtig).
function debugRandEinbauen() {
  if (debugRandEinbauen.da) return;
  debugRandEinbauen.da = true;
  const MM = 96 / 25.4;
  let klicks = [];
  document.addEventListener('pointerdown', e => {
    const karte = e.target.closest && e.target.closest('#ebene .karte, #panel .karte');
    const prot = karte && karte.querySelector('[data-debug]');
    if (!prot || !prot.debugAusfuellen) return;
    const r = karte.getBoundingClientRect();
    const rand = parseFloat(getComputedStyle(karte).borderTopWidth) || 6;
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (y < -1 || y > rand + 3 || Math.abs(x - 5 * MM) > 5 * MM) { klicks = []; return; }
    const jetzt = performance.now();
    klicks = klicks.filter(k => jetzt - k.t < 1500 && Math.hypot(k.x - x, k.y - y) <= 5 * MM);
    klicks.push({ t: jetzt, x, y });
    if (klicks.length >= 3) { klicks = []; e.preventDefault(); prot.debugAusfuellen(); }
  }, true);
}

// Öffnet das Protokoll als eigene Ebene (geht auch über der Geräteansicht).
// beiDruck() wird nach "PDF speichern" aufgerufen, beiDebug() nach dem versteckten Debug (Dreifachklick auf den Rand).
function oeffne(ctx, g, { beiDruck, beiDebug }) {
  cssEinbauen();
  debugRandEinbauen();
  const schluessel = 'r2_prot_' + g.id;
  const daten = umstellen(ctx.fortschritt.lesen(schluessel, {}));
  const el = document.createElement('div'); el.dataset.art = 'protokoll'; el.dataset.debug = '1';
  function zeichne() {
    el.innerHTML = html(g, daten)
      + `<div class="pk-frage" style="display:none"></div>
      <div class="pk-leiste"><button type="button" class="grau leeren">Protokoll leeren</button><button type="button" class="pdf">PDF speichern</button></div>`;
    el.querySelectorAll('input, select').forEach(i => i.addEventListener(i.type === 'text' ? 'input' : 'change', () => {
      daten[i.name] = i.value; ctx.fortschritt.schreiben(schluessel, daten);
      el.querySelectorAll(`[name="${i.name}"]`).forEach(x => x.closest('td').classList.remove('offen'));
      if (i.tagName === 'SELECT') {
        const z = i.name.replace('_art', '');
        el.querySelectorAll(`.einheit[data-zeile="${z}"]`).forEach(s => { s.textContent = MESS_EINHEIT[i.value] || ''; });
      }
    }));
    // Zweiter Klick auf eine schon gesetzte Auswahl nimmt sie wieder zurück
    el.querySelectorAll('input[type=radio]').forEach(r => {
      let warAn = false;
      const quelle = r.closest('label') || r;
      quelle.addEventListener('pointerdown', () => { warAn = r.checked; });
      quelle.addEventListener('pointerleave', () => { warAn = false; });
      r.addEventListener('click', () => {
        if (!warAn) return;
        warAn = false; r.checked = false; daten[r.name] = ''; ctx.fortschritt.schreiben(schluessel, daten);
        el.querySelectorAll(`[name="${r.name}"]`).forEach(x => x.closest('td').classList.remove('offen'));
      });
    });
    el.querySelector('.pdf').onclick = () => {
      const offen = luecken(daten);
      if (!offen.length) { drucken(); return; }
      el.querySelectorAll('.offen').forEach(x => x.classList.remove('offen'));
      for (const n of offen) el.querySelectorAll(`[name="${n}"]`).forEach(x => x.closest('td').classList.add('offen'));
      frage('Du hast noch nicht alles ausgefüllt. Die offenen Felder sind gelb markiert.', 'Weiter ausfüllen', 'Trotzdem speichern', drucken);
    };
    el.querySelector('.leeren').onclick = () => frage('Willst du wirklich alle Eingaben in diesem Protokoll löschen?', 'Abbrechen', 'Ja, leeren', () => {
      for (const k of Object.keys(daten)) delete daten[k];
      ctx.fortschritt.schreiben(schluessel, daten); zeichne();
    });
  }
  el.debugAusfuellen = () => {
    for (const k of Object.keys(daten)) delete daten[k];
    Object.assign(daten, musterDaten(g));
    ctx.fortschritt.schreiben(schluessel, daten); zeichne();
    beiDebug?.();
  };
  // Rückfrage direkt im Protokoll (kein Browser-Dialog)
  function frage(text, nein, ja, beiJa) {
    const f = el.querySelector('.pk-frage');
    f.innerHTML = `${text}<div><button type="button" class="grau">${nein}</button><button type="button">${ja}</button></div>`;
    f.style.display = 'block';
    const [b1, b2] = f.querySelectorAll('button');
    b1.onclick = () => { f.style.display = 'none'; };
    b2.onclick = () => { f.style.display = 'none'; beiJa(); };
    f.scrollIntoView({ block: 'nearest' });
  }
  function drucken() {
    const druck = document.getElementById('druck');
    druck.innerHTML = html(g, daten, true);
    const titel = document.title;
    document.title = `Pruefprotokoll_${g.daten.ident}_${dateistempel()}`;
    window.print();
    document.title = titel;
    beiDruck?.();
  }
  zeichne();
  ctx.zeigeEbene(el);
}

// Beliebiges HTML als PDF speichern (Druckdialog), Dateiname mit Datum
function druckeSeite(inhalt, name) {
  cssEinbauen();
  document.getElementById('druck').innerHTML = inhalt;
  const titel = document.title;
  document.title = `${name}_${dateistempel()}`;
  window.print();
  document.title = titel;
}

// ---------- Musterlösung: ausfüllen und prüfen ----------
const MEHR_IST_GUT = { riso: true };            // Isolationswiderstand: Messwert muss größer sein
const komma = (v) => String(v).replace('.', ',');
function zahlAus(text) {
  if (text == null) return NaN;
  const m = String(text).replace(/\s/g, '').replace(',', '.').match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : NaN;
}
const gleich = (a, b) => Math.abs(a - b) <= Math.max(0.011, Math.abs(b) * 0.01);
function istIO(key, mw, gw) { return MEHR_IST_GUT[key] ? mw > gw : mw < gw; }

// Alte Protokolle (feste Zeile je Messart, m_<art>_...) auf frei wählbare Zeilen z1.. umstellen
function umstellen(d) {
  if (Object.keys(d).some(k => /^z\d+_/.test(k))) return d;
  let n = 0;
  for (const [k] of MESS) {
    const teile = ['gw', 'mw', 'e', 'bem'];
    if (!teile.some(s => (d['m_' + k + '_' + s] || '').trim())) continue;
    const z = 'z' + (++n);
    d[z + '_art'] = k;
    for (const s of teile) { if (d['m_' + k + '_' + s]) d[z + '_' + s] = d['m_' + k + '_' + s]; delete d['m_' + k + '_' + s]; }
  }
  return d;
}
// Eingetragene Messungen in Protokollreihenfolge: [{ nr, k, gw, mw, e }]
function messungen(d) {
  const liste = [];
  for (let i = 1; i <= ZEILEN; i++) {
    const z = 'z' + i, k = d[z + '_art'];
    if (k) liste.push({ nr: i, k, gw: d[z + '_gw'], mw: d[z + '_mw'], e: d[z + '_e'] });
  }
  return liste;
}
// Ablauf laut Diagramm: loesung.folge, ein Eintrag ist eine Messart oder eine Gruppe [a, b] (frei wählbar)
const folgeIndex = (g, k) => g.loesung.folge.findIndex(s => Array.isArray(s) ? s.includes(k) : s === k);
const sichtOk = (g) => Object.values(g.sicht).every(Boolean);

// Liefert ein vollständig und richtig ausgefülltes Protokoll
function musterDaten(g) {
  const l = g.loesung, d = {};
  d.pruefart = g.anlass;
  d.sk = String(g.sk);
  for (const [k] of SICHT) d['s_' + k] = g.sicht[k] ? 'io' : 'nio';
  // Bei einem Mangel in der Sichtprüfung wird nicht gemessen
  if (sichtOk(g)) l.folge.forEach((s, i) => {
    const k = Array.isArray(s) ? s[0] : s, w = l.soll[k], z = 'z' + (i + 1);
    d[z + '_art'] = k;
    d[z + '_gw'] = komma(w.gw);
    d[z + '_mw'] = komma(w.mw[0]);
    d[z + '_e'] = istIO(k, w.mw[0], w.gw) ? 'io' : 'nio';
  });
  d.ergebnis = g.defekt ? 'maengel' : 'keine';
  if (g.defekt) d.maengel = g.grund;
  return d;
}

// Messungen, die laut Ablaufdiagramm nicht nötig sind (nicht im Ablauf, doppelt, oder beide Messungen einer frei wählbaren Gruppe).
// Nach einem Mangel in der Sichtprüfung wird hier nichts beanstandet.
function unnoetig(g, d) {
  if (!sichtOk(g)) return [];
  const f = [], belegt = new Set();
  // Gewertet wird nur, wo auch ein Messwert eingetragen ist
  const liste = messungen(umstellen(d)).filter(m => (m.mw || '').trim() !== '');
  const iso = liste.some(m => m.k === 'riso');
  for (const m of liste) {
    const i = folgeIndex(g, m.k);
    if (i < 0) { f.push(m); continue; }
    // Schutzklasse I mit Isolationsmessung: Schutzleiterstrom und Ersatzableitstrom gelten beide, auch zusammen
    const s = g.loesung.folge[i];
    const beide = g.sk === 1 && iso && Array.isArray(s) && s.includes('iabl') && s.includes('iea') && (m.k === 'iabl' || m.k === 'iea');
    if (belegt.has(i) && !beide) f.push(m); else belegt.add(i);
  }
  return f;
}

// Prüft ein ausgefülltes Protokoll gegen die Musterlösung. Rückgabe: Liste der Fehler (leer = richtig)
function pruefe(g, d) {
  d = umstellen(d);
  const l = g.loesung, f = [];
  if (d.pruefart !== g.anlass) f.push('Prüfanlass');
  if (d.sk !== String(g.sk)) f.push('Schutzklasse');
  for (const [k, t] of SICHT) if (d['s_' + k] !== (g.sicht[k] ? 'io' : 'nio')) f.push('Sichtprüfung: ' + t);
  const liste = messungen(d).filter(m => (m.mw || '').trim() !== '');
  if (sichtOk(g)) {
    l.folge.forEach((s, i) => { if (!liste.some(m => folgeIndex(g, m.k) === i)) f.push('Messung fehlt: ' + [].concat(s).join(' oder ')); });
    if (unnoetig(g, d).length) f.push('Unnötige Messung');
    const reihe = liste.map(m => folgeIndex(g, m.k)).filter(i => i >= 0);
    if (reihe.some((v, i) => i && v < reihe[i - 1])) f.push('Reihenfolge der Messungen');
  }
  for (const m of liste) {
    const s = l.soll[m.k];
    if (!s) { f.push('Messung passt nicht zum Gerät: ' + m.k); continue; }
    const gw = zahlAus(m.gw), mw = zahlAus(m.mw);
    if (!gleich(gw, s.gw)) f.push('Grenzwert: ' + m.k);
    if (!s.mw.some(v => gleich(mw, v))) f.push('Messwert: ' + m.k);
    const soll = istIO(m.k, isNaN(mw) ? s.mw[0] : mw, s.gw) ? 'io' : 'nio';
    if (m.e !== soll) f.push('Bewertung: ' + m.k);
  }
  if (d.ergebnis !== (g.defekt ? 'maengel' : 'keine')) f.push('Prüfergebnis');
  if (g.defekt && !(d.maengel || '').trim()) f.push('Mängel nicht beschrieben');
  return f;
}

// Defektes Gerät auf Rot: Der Mangel muss im Protokoll stehen. Bei einem fehlerhaften Messwert
// die Messung mit Grenzwert, Messwert und n.i.O., bei einem Sichtmangel der Punkt der Sichtprüfung als n.i.O.
function pruefeMangel(g, d) {
  d = umstellen(d);
  const f = [];
  const schlecht = Object.entries(g.loesung.soll).filter(([k, s]) => !istIO(k, s.mw[0], s.gw));
  if (sichtOk(g) && schlecht.length) {
    const drin = messungen(d).some(m => schlecht.some(([k, s]) => m.k === k && gleich(zahlAus(m.gw), s.gw)
      && s.mw.some(v => gleich(zahlAus(m.mw), v)) && m.e === 'nio'));
    if (!drin) f.push('Mangel nicht eingetragen: ' + schlecht.map(([k]) => k).join(' oder '));
  } else {
    for (const [k, t] of SICHT) if (!g.sicht[k] && d['s_' + k] !== 'nio') f.push('Sichtprüfung: ' + t);
  }
  return f;
}

// Erklärtexte zu den Fehlern aus pruefe() und pruefeMangel().
// genau = mit der richtigen Lösung, sonst nur ein grober Hinweis, wo man noch einmal hinschauen soll.
function fehlerTexte(g, fehler, genau) {
  const l = g.loesung, aus = new Set();
  const name = (k) => MESS_NAME[k] || k;
  const einheit = (k) => ' ' + (MESS_EINHEIT[k] || '');
  const namen = (s) => s.split(' oder ').map(name).join(' oder ');
  for (const f of fehler) {
    const i = f.indexOf(': '), art = i < 0 ? f : f.slice(0, i), rest = i < 0 ? '' : f.slice(i + 2);
    const s = l.soll[rest];
    let t = f;
    if (art === 'Prüfanlass') t = genau ? `Prüfanlass: Richtig ist ${g.anlass === 'neu' ? 'Neugerät' : 'Wiederholungsprüfung'}.`
      : 'Prüfanlass: Ist es ein Neugerät oder nicht? Lies die Infos zum Gerät noch einmal.';
    else if (art === 'Schutzklasse') t = genau ? `Schutzklasse: Richtig ist Schutzklasse ${['', 'I', 'II', 'III'][g.sk]}.`
      : 'Schutzklasse: Schau dir Typenschild, Stecker und Anschluss noch einmal an.';
    else if (art === 'Sichtprüfung') { const e = SICHT.find(([, tt]) => tt === rest);
      t = genau && e ? `Sichtprüfung „${rest}“: Richtig ist die Bewertung ${g.sicht[e[0]] ? '„i.O.“' : '„n.i.O.“'}.` : `Sichtprüfung „${rest}“: Schau dir diesen Punkt am Gerät noch einmal genau an.`; }
    else if (art === 'Messung fehlt') t = genau ? `Es fehlt die Messung ${namen(rest)}.` : 'Es fehlt eine Messung. Schau dir das Ablaufdiagramm für diese Schutzklasse noch einmal an.';
    else if (art === 'Unnötige Messung') t = genau ? `Nötig sind laut Ablaufdiagramm: ${l.folge.map(x => [].concat(x).map(name).join(' oder ')).join(', ')}.`
      : 'Eine eingetragene Messung ist laut Ablaufdiagramm nicht nötig. Schau dir die Messarten noch einmal an.';
    else if (art === 'Reihenfolge der Messungen') t = genau ? `Richtige Reihenfolge: ${l.folge.map(x => [].concat(x).map(name).join(' oder ')).join(', dann ')}.`
      : 'Schau dir die Reihenfolge der Messungen im Ablaufdiagramm noch einmal an.';
    else if (art === 'Grenzwert' && s) t = genau ? `${name(rest)}: Der Grenzwert ist ${komma(s.gw)}${einheit(rest)}.` : `${name(rest)}: Schau dir den Grenzwert noch einmal an.`;
    else if (art === 'Messwert' && s) t = genau ? `${name(rest)}: Der Messwert ist ${s.mw.map(komma).join(' oder ')}${einheit(rest)}${s.mw.length > 1 ? ' (je nach Stelle der Prüfspitze)' : ''}.`
      : `${name(rest)}: Schau dir den Messwert noch einmal an. Passen Stecker, Prüfspitze und Drehschalter zur Messung?`;
    else if (art === 'Bewertung' && s) t = genau ? `${name(rest)}: Richtig ist die Bewertung ${istIO(rest, s.mw[0], s.gw) ? '„i.O.“' : '„n.i.O.“'}.` : `${name(rest)}: Vergleiche Messwert und Grenzwert noch einmal.`;
    else if (art === 'Messung passt nicht zum Gerät') t = `${name(rest)} wird bei diesem Gerät nicht gemessen. Schau dir die Messart noch einmal an.`;
    else if (art === 'Prüfergebnis') t = genau ? `Prüfergebnis: Richtig ist „${g.defekt ? 'Mängel festgestellt' : 'keine Mängel festgestellt'}“.`
      : 'Prüfergebnis: Passt dein Kreuz zu Messwerten und Sichtprüfung?';
    else if (art === 'Mängel nicht beschrieben') t = genau ? `Beschreib den Mangel im Feld Mängel/Bemerkungen, zum Beispiel: ${g.grund}.` : 'Beschreib den Mangel im Feld Mängel/Bemerkungen.';
    else if (art === 'Mangel nicht eingetragen') t = genau ? `Trag die Messung ${namen(rest)} mit Grenzwert, Messwert und n.i.O. im Protokoll ein.`
      : 'Der Mangel steht noch nicht im Protokoll. Schau dir Messwerte und Bewertung noch einmal an.';
    aus.add(t);
  }
  return [...aus];
}

window.LF2.r2 = window.LF2.r2 || {};
Object.assign(window.LF2.r2, { protokoll: { debugRandEinbauen, oeffne, html, musterDaten, pruefe, pruefeMangel, unnoetig, messungen, luecken, druckeSeite, MESS_NAME, fehlerTexte } });
})();
