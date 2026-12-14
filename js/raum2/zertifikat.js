(() => {
// Prüfhalle: Zertifikat mit Verlauf (rein informativ, keine Bewertung).
// statistik = { geraete: { <id>: { gruen, rot, protokoll, wiederholung } }, gruende: { <Kategorie>: n }, debug }

const CSS = `
.zf{font-family:Arial,Helvetica,sans-serif;color:#111;font-size:13px}
#panel .zf .kopf{margin-top:40px}
.zf .kopf{border:3px solid #004993;border-radius:10px;padding:14px 18px;text-align:center;margin-bottom:12px}
.zf .kopf h1{margin:0;font-size:28px;color:#004993;letter-spacing:1px}
.zf .kopf .unter{font-size:15px;margin-top:4px}
.zf .kopf .linie{width:160px;height:5px;background:#f39100;margin:10px auto}
.zf h3{color:#004993;margin:14px 0 6px;font-size:15px}
.zf table{width:100%;border-collapse:collapse}
.zf th,.zf td{border:1px solid #888;padding:4px 6px;text-align:left}
.zf th{background:#eef3f9}
.zf td.z{text-align:center}
.zf .klein{color:#555;font-size:11.5px;margin-top:12px}
`;

function cssEinbauen() {
  if (document.getElementById('zf-css')) return;
  const st = document.createElement('style'); st.id = 'zf-css'; st.textContent = CSS; document.head.appendChild(st);
}

function html(geraete, statistik) {
  cssEinbauen();
  const s = statistik || {}, sg = s.geraete || {};
  const w = (id, k) => (sg[id] && sg[id][k]) || 0;
  const SK = ['', 'I', 'II', 'III'];
  const summe = (k) => geraete.reduce((a, g) => a + w(g.id, k), 0);
  const ohneFehl = geraete.filter(g => !w(g.id, 'gruen') && !w(g.id, 'rot') && !w(g.id, 'protokoll')).length;
  const gruende = Object.entries(s.gruende || {}).sort((a, b) => b[1] - a[1]);
  const datum = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `<div class="zf">
    <div class="kopf"><h1>Zertifikat Prüfhalle</h1>
      <div class="unter">Prüfung ortsveränderlicher elektrischer Geräte nach DIN VDE 0701/0702</div>
      <div class="linie"></div>
      <div>Alle Geräte der Prüfhalle wurden geprüft und richtig beurteilt.</div>
      <div style="margin-top:4px">Lernspiel LF2, Prüfhalle, ${datum}</div></div>
    <h3>Verlauf je Gerät</h3>
    <table><tr><th>Gerät</th><th>Ident.-Nr.</th><th>SK</th><th>Ergebnis</th><th class="z">Grün bei defektem Gerät</th><th class="z">Rot bei fehlerfreiem Gerät</th><th class="z">Protokoll zurückgegeben</th><th class="z">Wiederholungs&shy;prüfungen</th></tr>
    ${geraete.map(g => `<tr><td>${g.name}</td><td>${g.daten.ident}</td><td>${SK[g.sk]}</td><td>${g.defekt ? 'fällt durch' : 'besteht'}</td>
      <td class="z">${w(g.id, 'gruen')}</td><td class="z">${w(g.id, 'rot')}</td><td class="z">${w(g.id, 'protokoll')}</td><td class="z">${w(g.id, 'wiederholung')}</td></tr>`).join('')}
    <tr><th colspan="4">Summe</th><th class="z">${summe('gruen')}</th><th class="z">${summe('rot')}</th><th class="z">${summe('protokoll')}</th><th class="z">${summe('wiederholung')}</th></tr></table>
    <h3>Zusammenfassung</h3>
    <table>
      <tr><td>Geräte in der Prüfhalle</td><td class="z">${geraete.length}</td></tr>
      <tr><td>Davon beim ersten Versuch richtig entschieden und protokolliert</td><td class="z">${ohneFehl}</td></tr>
      <tr><td>Entscheidungen, die korrigiert werden mussten</td><td class="z">${summe('gruen') + summe('rot')}</td></tr>
      <tr><td>Protokolle, die neu ausgefüllt werden mussten</td><td class="z">${summe('protokoll')}</td></tr>
      <tr><td>Prüfplaketten, die an der Klebestation nachgearbeitet werden mussten</td><td class="z">${s.plakette || 0}</td></tr>
      <tr><td>Debug-Knopf im Protokoll benutzt</td><td class="z">${s.debug || 0}</td></tr>
    </table>
    <h3>Verratene Lösungen</h3>
    ${(s.verraten || []).length ? `<table><tr><th>Gerät</th><th class="z">Fehlabgabe Nr.</th><th>Anlass</th><th>Verratene Lösung</th></tr>${(s.verraten || []).map(v => `<tr><td>${(geraete.find(g => g.id === v.id) || {}).name || v.id}</td><td class="z">${v.nr}</td><td>${v.art}</td><td>${v.texte.join('<br>')}</td></tr>`).join('')}</table>`
      : '<p>Es wurde keine Lösung verraten (die Hilfen bei den ersten Geräten ausgenommen).</p>'}
    <h3>Gründe für zurückgegebene Protokolle</h3>
    ${gruende.length ? `<table><tr><th>Bereich im Protokoll</th><th class="z">Anzahl</th></tr>${gruende.map(([k, n]) => `<tr><td>${k}</td><td class="z">${n}</td></tr>`).join('')}</table>`
      : '<p>Kein Protokoll musste neu ausgefüllt werden.</p>'}
    <div class="klein">Diese Übersicht zeigt den Verlauf in der Prüfhalle. Sie ist rein informativ und keine Bewertung.</div>
  </div>`;
}

window.LF2.r2 = window.LF2.r2 || {};
Object.assign(window.LF2.r2, { zertifikat: { html } });
})();
