(() => {
const THREE = window.THREE;
// Raum 1: Platzhalter. Hier entstehen Aufbau und Aufgabe dieses Raums.
// Alles über ctx bauen (ctx.box, ctx.station, ctx.schild, ctx.zeigePanel, ctx.fortschritt).
function aufbauen(ctx) {
  const { mitte } = ctx;
  ctx.station({
    x: mitte.x, z: mitte.z, titel: 'Raum 1 untersuchen',
    aktion() {
      ctx.zeigePanel('<h2>Raum 1</h2><p>Dieser Raum ist noch im Bau.</p>');
    },
  });
}
window.LF2.raeume.raum1 = { aufbauen };
})();
