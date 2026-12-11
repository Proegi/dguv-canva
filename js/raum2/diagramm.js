(() => {
// Prüfhalle: Ablaufdiagramm der Messungen nach DIN VDE 0701/0702, selbst gezeichnet
// nach: Amprobe Europe GmbH, Ein kurzer Leitfaden durch die VDE 0701/0702, Seite 4.
// zeichneFluss() und zeichneErklaerung() liefern je ein Canvas (Textur für die Metaplanwände, Bild für "Wie messe ich?").

const BLAU = '#1f3fd6', ROT = '#d42020', GELB = '#ffe21a';
const QUELLE = 'nach: Amprobe Europe GmbH, Ein kurzer Leitfaden durch die VDE 0701/0702, Seite 4';
const ERKLAERUNG = [
  ['*', 'Grenzwert gilt für Anschlussleitungen bis 5 m. Je weitere 7,5 m kommen 0,1 Ω dazu, höchstens aber 1 Ω.'],
  ['1', 'Wenn die Isolationsmessung technisch nicht möglich ist oder nicht sichergestellt ist, dass sie alle Teile unter Netzspannung erfasst (zum Beispiel elektrisches Startrelais): Gleich den Strom messen.'],
  ['2', 'Die Messmethode ist frei wählbar.'],
  ['3', 'Nur an berührbaren leitfähigen Teilen messen, die nicht mit dem Schutzleiter verbunden sind.'],
];
// Erklärungen als Text (markier- und kopierbar) für Q und "Wie messe ich?"
function erklaerungHtml() {
  return `<div class="dia-text" style="border:1px solid #ddd;padding:10px 14px;background:#fff;user-select:text">
    <h3 style="margin:0 0 6px;color:#004993">Erklärungen zum Ablaufdiagramm</h3>
    <table style="border-collapse:collapse">${ERKLAERUNG.map(([n, t]) => `<tr><td style="vertical-align:top;padding:3px 10px 3px 0;font-weight:700">${n === '*' ? '*' : '(' + n + ')'}</td><td style="padding:3px 0">${t.replace(/ /g, ' ')}</td></tr>`).join('')}</table>
    <p style="margin:6px 0 0;font-size:11px;color:#666">${QUELLE}</p></div>`;
}

function rund(x, X, Y, W, H, r) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
}
// Kasten mit Mitte (mx, my)
function kasten(x, mx, my, w, h, zeilen, { fill = '#fff', farbe = '#111', titel = 52, text = 44 } = {}) {
  x.save();
  x.fillStyle = 'rgba(0,0,0,.28)'; rund(x, mx - w / 2 + 10, my - h / 2 + 10, w, h, 26); x.fill();
  x.fillStyle = fill; rund(x, mx - w / 2, my - h / 2, w, h, 26); x.fill();
  x.lineWidth = 4; x.strokeStyle = '#444'; x.stroke();
  x.fillStyle = farbe; x.textAlign = 'center'; x.textBaseline = 'middle';
  const hz = zeilen.length, ab = text * 1.2;
  zeilen.forEach((z, i) => { x.font = `bold ${i ? text : titel}px Arial`; x.fillText(z, mx, my + (i - (hz - 1) / 2) * ab); });
  x.restore();
}
function pfeil(x, punkte, spitze = true) {
  x.save(); x.strokeStyle = BLAU; x.fillStyle = BLAU; x.lineWidth = 9; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(...punkte[0]); for (const p of punkte.slice(1)) x.lineTo(...p); x.stroke();
  if (spitze) {
    const [a, b] = punkte.slice(-2), w = Math.atan2(b[1] - a[1], b[0] - a[0]);
    x.beginPath(); x.moveTo(...b);
    x.lineTo(b[0] - 34 * Math.cos(w - 0.42), b[1] - 34 * Math.sin(w - 0.42));
    x.lineTo(b[0] - 34 * Math.cos(w + 0.42), b[1] - 34 * Math.sin(w + 0.42)); x.fill();
  }
  x.restore();
}
function nummer(x, mx, my, n, r = 34) {
  x.save(); x.fillStyle = '#fff'; x.strokeStyle = '#111'; x.lineWidth = 6;
  x.beginPath(); x.arc(mx, my, r, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#111'; x.font = `bold ${r * 1.3}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, mx, my + 2);
  x.restore();
}

function zeichneFluss() {
  const c = document.createElement('canvas'); c.width = 2400; c.height = 2050;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  const KW = 500, KH = 150, SKY = 380;
  const sk1 = 520, sk2 = 1480, sk3 = 2150;
  // Kopf und Schutzklassen
  pfeil(x, [[1200, 250], [sk1, SKY - 80]]); pfeil(x, [[1200, 250], [sk2, SKY - 80]]); pfeil(x, [[1200, 250], [sk3, SKY - 80]]);
  kasten(x, 1200, 150, 760, 190, ['DIN VDE 0701/0702', 'Prüfung nach Schutzklasse'], { fill: GELB, titel: 64, text: 46 });
  for (const [mx, t] of [[sk1, 'SK I'], [sk2, 'SK II'], [sk3, 'SK III']]) kasten(x, mx, SKY, 340, 140, [t], { fill: ROT, farbe: '#fff', titel: 64 });
  // ---- SK I ----
  const y1 = 640, yN1 = 800, yIso = 950, yN2 = 1120, ySub = 1330, yN3 = 1590, yBs = 1790;
  pfeil(x, [[sk1, SKY + 70], [sk1, y1 - KH / 2]]);
  kasten(x, sk1, y1, KW + 80, KH, ['Schutzleiterwiderstand', '< 0,3 Ω *'], { titel: 48 });
  pfeil(x, [[sk1, y1 + KH / 2], [sk1, yIso - KH / 2]]);
  pfeil(x, [[sk1, yN1], [150, yN1], [150, ySub - KH / 2 - 10]]);
  nummer(x, sk1 - 120, yN1, '1');
  kasten(x, sk1, yIso, KW + 80, KH, ['Isolationswiderstand', '> 1 MΩ'], { titel: 48 });
  pfeil(x, [[sk1, yIso + KH / 2], [sk1, yN2]], false);
  pfeil(x, [[300, yN2], [300, ySub - KH / 2 - 10]]); pfeil(x, [[300, yN2], [760, yN2], [760, ySub - KH / 2 - 10]]);
  nummer(x, sk1, yN2, '2');
  kasten(x, 290, ySub, 440, KH + 70, ['Schutzleiter- oder', 'Differenzstrom', '< 3,5 mA'], { titel: 44, text: 44 });
  kasten(x, 760, ySub, 440, KH + 70, ['Ersatzableitstrom', 'bis 3,5 kW: < 3,5 mA', 'ab 3,5 kW: < 1 mA/kW'], { titel: 44, text: 38 });
  pfeil(x, [[290, ySub + (KH + 70) / 2], [290, yN3], [760, yN3], [760, ySub + (KH + 70) / 2]], false);
  pfeil(x, [[sk1, yN3], [sk1, yBs - KH / 2 - 10]]);
  nummer(x, sk1, yN3, '3');
  kasten(x, sk1, yBs, KW, KH, ['Berührungsstrom', '< 0,5 mA'], { titel: 48 });
  // ---- SK II ----
  pfeil(x, [[sk2, SKY + 70], [sk2, yIso - KH / 2]]);
  pfeil(x, [[sk2, yN1], [1110, yN1], [1110, ySub + 40 - (KH + 70) / 2 - 10]]);
  nummer(x, sk2 - 120, yN1, '1');
  kasten(x, sk2, yIso, KW, KH, ['Isolationswiderstand', '> 2 MΩ'], { titel: 46 });
  pfeil(x, [[sk2, yIso + KH / 2], [sk2, yN2]], false);
  pfeil(x, [[sk2, yN2], [1250, yN2], [1250, ySub + 40 - (KH + 70) / 2 - 10]]); pfeil(x, [[sk2, yN2], [1720, yN2], [1720, ySub + 40 - (KH + 70) / 2 - 10]]);
  nummer(x, sk2, yN2, '2');
  kasten(x, 1230, ySub + 40, 440, KH + 70, ['Berührungs- oder', 'Differenzstrom', '< 0,5 mA'], { titel: 44, text: 44 });
  kasten(x, 1730, ySub + 40, 420, KH, ['Ersatzableitstrom', '< 0,5 mA'], { titel: 44 });
  // ---- SK III ----
  pfeil(x, [[sk3, SKY + 70], [sk3, yIso - KH / 2]]);
  kasten(x, sk3, yIso, 440, KH, ['Isolationswiderstand', '> 0,25 MΩ'], { titel: 42 });
  // Hinweis und Quelle
  x.fillStyle = '#333'; x.font = 'bold 44px Arial'; x.textAlign = 'right';
  x.fillText('* , 1 , 2 , 3: Erklärung auf der Tafel daneben', 2360, 1800);
  x.font = '30px Arial'; x.fillText(QUELLE, 2360, 2010);
  return c;
}

function zeichneErklaerung() {
  const c = document.createElement('canvas'); c.width = 2400; c.height = 1180;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#004993'; x.font = 'bold 84px Arial'; x.fillText('Erklärungen zum Ablaufdiagramm', 70, 130);
  x.fillStyle = '#f39100'; x.fillRect(70, 160, 300, 12);
  const zeilen = ERKLAERUNG;
  let y = 290;
  x.font = '62px Arial';
  for (const [n, t] of zeilen) {
    if (n === '*') { x.fillStyle = '#111'; x.font = 'bold 90px Arial'; x.fillText('*', 92, y + 38); x.font = '62px Arial'; }
    else nummer(x, 110, y, n, 42);
    x.fillStyle = '#111';
    let zeile = '', yy = y + 20;
    for (const w of t.split(' ')) {
      const test = zeile ? zeile + ' ' + w : w;
      if (x.measureText(test).width > 2120) { x.fillText(zeile, 200, yy); yy += 76; zeile = w; } else zeile = test;
    }
    x.fillText(zeile, 200, yy);
    y = yy + 125;
  }
  x.fillStyle = '#555'; x.font = '30px Arial'; x.fillText(QUELLE, 70, 1150);
  return c;
}

let cache = null;
function bilder() { return cache ||= { fluss: zeichneFluss(), erkl: zeichneErklaerung() }; }

window.LF2.r2 = window.LF2.r2 || {};
Object.assign(window.LF2.r2, { diagramm: { bilder, erklaerungHtml } });
})();
