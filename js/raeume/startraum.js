(() => {
const THREE = window.THREE;
// Startraum: Begrüßung, Übersicht über den Fortschritt.
function aufbauen(ctx) {
  const { mitte, raum } = ctx;
  const tafel = ctx.schild('LF2 Prüfhalle', '#004993', 6, 1.2);
  tafel.position.set(mitte.x, 2.6, raum.z2 - 0.17);
  tafel.rotation.y = Math.PI;

  ctx.station({
    x: raum.x1 + 1.5, z: raum.z2 - 2, titel: 'Infotafel lesen', farbe: 0x004993,
    aktion() {
      const f = ctx.fortschritt;
      const zeile = (id, name) => `<li>${name}: ${f.istErledigt(id) ? 'erledigt' : 'offen'}</li>`;
      const el = document.createElement('div');
      el.innerHTML = `<h2>Willkommen in der Prüfhalle</h2>
        <p>Über den Flur erreichst du drei Räume. In jedem Raum wartet ein Auftrag aus dem Lernfeld 2.</p>
        <ul>${zeile('raum1', 'Raum 1')}${zeile('raum2', 'Raum 2')}${zeile('raum3', 'Raum 3')}</ul>
        <p><button id="reset">Spielstand löschen</button></p>`;
      el.querySelector('#reset').onclick = () => {
        if (confirm('Spielstand wirklich löschen?')) { f.allesLoeschen(); ctx.schliessePanel(); }
      };
      ctx.zeigePanel(el);
    },
  });
}
window.LF2.raeume.start = { aufbauen };
})();
