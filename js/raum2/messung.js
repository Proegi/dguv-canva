(() => {
// Prüfhalle: Messlogik des Prüfgeräts (angelehnt an die Messaufbauten im Amprobe-Leitfaden zu VDE 0701/0702)
//
// R-PE   Schutzleiterwiderstand: Stecker in Prüfsteckdose, Prüfspitze an blankes Metall mit Schutzleiter
// R-ISO  Isolationswiderstand:   Stecker in Prüfsteckdose, Gerät eingeschaltet (SK II/III: Prüfspitze an berührbares Metall)
// I-EA   Ersatzableitstrom:      wie R-ISO
// I-ABL  ohne Prüfspitze = Schutzleiterstrom, mit Prüfspitze = Berührungsstrom:
//        Stecker in Netzsteckdose (Netzspannung), Gerät eingeschaltet
//
// Ein Startrelais schließt nur unter Netzspannung. Bei R-ISO und I-EA bleibt es offen,
// Fehler dahinter werden dann nicht erfasst (Fußnote 1 im Ablaufdiagramm).

const MODI = [
  { id: 'aus',  label: 'OFF' },
  { id: 'rpe',  label: 'R-PE' },
  { id: 'riso', label: 'R-ISO' },
  { id: 'iea',  label: 'I-EA' },
  { id: 'iabl', label: 'I-ABL' },
];

function neuerZustand() {
  return { stecker: 'aus', sonde: null, schalterEin: false, relaisZu: false, modus: 'aus', anzeige: null };
}

function eingeschaltet(g, z) {
  if (g.schalter === 'keiner') return true;
  if (g.schalter === 'taster') return z.relaisZu;
  return z.schalterEin;
}
function imBetrieb(g, z) { return z.stecker === 'netz' && eingeschaltet(g, z); }

// Schalter am Gerät betätigen. Rückgabe: kurzer Text, was passiert ist
function schalten(g, z) {
  if (g.schalter === 'kipp') { z.schalterEin = !z.schalterEin; return z.schalterEin ? 'Netzschalter steht auf Ein.' : 'Netzschalter steht auf Aus.'; }
  if (g.schalter === 'taster') {
    if (z.stecker !== 'netz') return 'Du drückst den Taster. Nichts passiert.';
    z.relaisZu = !z.relaisZu;
    return z.relaisZu ? 'Klick. Das Gerät schaltet ein.' : 'Klick. Das Gerät schaltet aus.';
  }
  return 'Das Gerät hat keinen Schalter.';
}
function steckeUm(g, z, ziel) {
  z.stecker = ziel;
  if (ziel !== 'netz') z.relaisZu = false; // Startrelais fällt ohne Netzspannung ab
}

const zahl = (v, st = 2) => v.toFixed(st).replace('.', ',');
function teilVon(z) { return z.sonde ? z.sonde.userData : null; }

function messe(g, z) {
  const w = g.werte;
  const sonde = teilVon(z);
  const ein = eingeschaltet(g, z);
  const kippAus = g.schalter === 'kipp' && !z.schalterEin;
  const leer = (text) => ({ wert: '- - -', einheit: '', text });

  if (z.modus === 'aus') return { wert: '', einheit: '', text: '' };

  if (z.modus === 'rpe') {
    if (z.stecker !== 'pruefdose') return leer('Kein Prüfling an der Prüfsteckdose');
    if (!sonde) return { wert: '> 19,99', einheit: 'Ω', text: 'R-PE  Prüfspitze nicht angelegt' };
    if (sonde.teil === 'steckerpe') return { wert: '0,00', einheit: 'Ω', text: 'R-PE  200 mA' };
    if (sonde.teil === 'pe' && g.sk === 1) return { wert: zahl(w.rpe), einheit: 'Ω', text: 'R-PE  200 mA' };
    return { wert: '> 19,99', einheit: 'Ω', text: 'R-PE  200 mA' };
  }

  if (z.modus === 'riso' || z.modus === 'iea') {
    if (z.stecker !== 'pruefdose') return leer('Kein Prüfling an der Prüfsteckdose');
    const istIso = z.modus === 'riso';
    let v;
    if (g.sk === 1) {
      v = istIso ? (g.startrelais ? w.relais.riso : w.riso) : (g.startrelais ? w.relais.iea : w.iea);
    } else {
      const tn = sonde && sonde.teil === 'metall' ? sonde.teilname : null;
      const tab = istIso ? w.riso : w.iea;
      if (!tn) v = istIso ? Infinity : 0;
      else v = typeof tab === 'object' ? (tab[tn] ?? (istIso ? Infinity : 0)) : tab;
    }
    // Ausgeschalteter Kippschalter: Teile dahinter werden nicht erfasst
    if (kippAus) v = istIso ? v * 6 : v * 0.2;
    if (istIso) return { wert: v >= 299 ? '> 299' : (v >= 100 ? zahl(v, 0) : v >= 10 ? zahl(v, 1) : zahl(v, 2)), einheit: 'MΩ', text: 'R-ISO  500 V DC' };
    return { wert: zahl(v), einheit: 'mA', text: 'I-EA' };
  }

  if (z.modus === 'iabl') {
    if (z.stecker !== 'netz') return leer('Keine Netzspannung am Prüfling');
    if (!ein) return { wert: '0,02', einheit: 'mA', text: sonde ? 'I-ABL  Berührungsstrom' : 'I-ABL  Schutzleiterstrom' };
    if (!sonde) return { wert: zahl(g.sk === 1 ? w.iabl : 0), einheit: 'mA', text: 'I-ABL  Schutzleiterstrom' };
    const v = sonde.teil === 'metall' ? (w.ibs[sonde.teilname] ?? 0) : 0;
    return { wert: zahl(v), einheit: 'mA', text: 'I-ABL  Berührungsstrom' };
  }
}

// ---------- Bedienfeld des Prüfgeräts (HTML) ----------
const CSS = `
.mg{background:#f2b600;border-radius:18px;padding:12px;box-shadow:inset 0 -6px 0 rgba(0,0,0,.18),0 4px 12px rgba(0,0,0,.3);font-family:Segoe UI,Arial,sans-serif;user-select:none}
.mg-kopf{display:flex;justify-content:space-between;align-items:center;color:#1a1a1a;font-weight:800;letter-spacing:.5px;margin-bottom:8px}
.mg-kopf small{font-weight:600;opacity:.75}
.mg-front{background:#2a2d31;border-radius:10px;padding:12px}
.mg-lcd{background:#b9c9a8;border-radius:6px;padding:8px 10px;font-family:Consolas,monospace;color:#1d2a14;box-shadow:inset 0 2px 6px rgba(0,0,0,.35);min-height:78px}
.mg-lcd .modus{font-size:12px;display:flex;justify-content:space-between}
.mg-lcd .wert{font-size:34px;font-weight:700;text-align:right;line-height:1.1}
.mg-lcd .wert span{font-size:18px;margin-left:6px}
.mg-lcd .status{font-size:12px;min-height:15px}
.mg-unten{display:flex;gap:12px;align-items:center;margin-top:12px}
.mg-dreh{position:relative;width:150px;height:150px;flex:none}
.mg-knopf{position:absolute;left:45px;top:45px;width:60px;height:60px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#555,#111);box-shadow:0 3px 6px rgba(0,0,0,.6)}
.mg-knopf i{position:absolute;left:28px;top:4px;width:4px;height:22px;background:#f2b600;border-radius:2px}
.mg-pos{position:absolute;color:#eee;font-size:11px;font-weight:700;cursor:pointer;padding:2px 4px;border-radius:3px;transform:translate(-50%,-50%);white-space:nowrap}
.mg-pos:hover{background:#f39100;color:#000}
.mg-pos.an{background:#f2b600;color:#000}
.mg-start{flex:1;display:flex;flex-direction:column;gap:8px;align-items:stretch}
#panel .mg-start button{background:#1e8a3c;color:#fff;border:0;border-radius:50px;padding:14px 0;font-weight:800;font-size:16px;cursor:pointer;box-shadow:0 4px 0 #11592a}
#panel .mg-start button:active{transform:translateY(3px);box-shadow:0 1px 0 #11592a}
.mg-dose{display:flex;flex-wrap:wrap;gap:8px;align-items:center;color:#ccc;font-size:11px}
.mg-dose .dose{width:46px;height:46px;border-radius:50%;background:#1a1a1a;border:3px solid #444;position:relative}
.mg-dose .dose::before,.mg-dose .dose::after{content:"";position:absolute;top:18px;width:7px;height:7px;border-radius:50%;background:#000;box-shadow:0 0 0 2px #333}
.mg-dose .dose::before{left:9px}.mg-dose .dose::after{right:9px}
.mg-dose .dose.belegt{background:#333;border-color:#f39100}
.mg-dose .buchse{width:16px;height:16px;border-radius:50%;background:#c22;border:3px solid #444}
.mg-dose .buchse.belegt{border-color:#f39100}
`;

function baueBedienfeld(container, g, z, { beiAenderung }) {
  if (!document.getElementById('mg-css')) {
    const st = document.createElement('style'); st.id = 'mg-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  const el = document.createElement('div');
  el.className = 'mg';
  el.innerHTML = `
    <div class="mg-kopf">PRÜFTEC PT 702 <small>DIN VDE 0701/0702</small></div>
    <div class="mg-front">
      <div class="mg-lcd"><div class="modus"><b class="m"></b><span class="sp"></span></div><div class="wert"></div><div class="status"></div></div>
      <div class="mg-unten">
        <div class="mg-dreh"><div class="mg-knopf"><i></i></div></div>
        <div class="mg-start">
          <button type="button" class="start">START</button>
          <div class="mg-dose"><div class="dose" title="Prüfsteckdose"></div><div>Prüf-<br>steckdose</div><div class="buchse" title="Buchse Prüfspitze"></div><div>Prüf-<br>spitze</div></div>
        </div>
      </div>
    </div>`;
  container.appendChild(el);

  const dreh = el.querySelector('.mg-dreh');
  const knopf = el.querySelector('.mg-knopf');
  const winkel = { aus: -90, rpe: -40, riso: 0, iea: 40, iabl: 90 };
  for (const m of MODI) {
    const p = document.createElement('div');
    p.className = 'mg-pos'; p.textContent = m.label; p.dataset.m = m.id;
    const a = (winkel[m.id] - 90) * Math.PI / 180;
    p.style.left = (75 + Math.cos(a) * 62) + 'px'; p.style.top = (75 + Math.sin(a) * 62) + 'px';
    p.onclick = () => { z.modus = m.id; z.anzeige = null; aktualisiere(); beiAenderung?.(); };
    dreh.appendChild(p);
  }
  el.querySelector('.start').onclick = () => {
    if (z.modus === 'aus') return;
    z.anzeige = messe(g, z);
    aktualisiere();
  };

  function aktualisiere() {
    knopf.style.transform = `rotate(${winkel[z.modus]}deg)`;
    el.querySelectorAll('.mg-pos').forEach(p => p.classList.toggle('an', p.dataset.m === z.modus));
    const lcd = el.querySelector('.mg-lcd');
    lcd.style.opacity = z.modus === 'aus' ? 0.35 : 1;
    lcd.querySelector('.m').textContent = z.modus === 'aus' ? '' : MODI.find(m => m.id === z.modus).label;
    lcd.querySelector('.sp').textContent = z.modus === 'aus' ? '' : 'bereit';
    const a = z.anzeige;
    lcd.querySelector('.wert').innerHTML = a ? `${a.wert}<span>${a.einheit}</span>` : (z.modus === 'aus' ? '' : '- - -');
    lcd.querySelector('.status').textContent = a ? a.text : (z.modus === 'aus' ? '' : 'START drücken');
    el.querySelector('.dose').classList.toggle('belegt', z.stecker === 'pruefdose');
    el.querySelector('.buchse').classList.toggle('belegt', !!z.sonde);
  }
  aktualisiere();
  return { aktualisiere };
}

window.LF2.r2 = window.LF2.r2 || {};
Object.assign(window.LF2.r2, { neuerZustand, eingeschaltet, imBetrieb, schalten, steckeUm, messe, baueBedienfeld });
})();
