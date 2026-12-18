'use strict';
// Pocket League - the Christmas look for the menus (2026-12-12, user: "add new christmas ui"), 1 December - 6 January:
// a string of twinkling lights along the top of the screen, snow on the menu buttons, holly on the dialogs, candy-cane
// stripes, red-and-gold accents, the menu snowfall, and a MERRY CHRISTMAS greeting on the 24th-26th. All CSS and one
// small SVG (css/festive.css): nothing in the 3D scene, so it costs nothing in a match. Very Low: the lights hold still.
// Settings > Interface > Christmas Look turns it off.
(function (BL) {
  const XM = BL.Xmas = { offset: 0 };
  XM.now = () => Date.now() + XM.offset;
  XM.season = () => { const d = new Date(XM.now()), m = d.getMonth(), day = d.getDate(); return (m === 11 && day >= 1) || (m === 0 && day <= 6); };
  XM.on = () => XM.season() && !(BL.Save && BL.Save.p && BL.Save.p.settings && BL.Save.p.settings.xmasUi === false) && !BL.CG;
  const COLS = ['#ff3b3b', '#ffd23f', '#2fd36b', '#3fa9ff', '#ff7ad9'];
  let lights = null, built = 0;
  // the string of lights: a drooping wire with bulbs, drawn to the screen's width
  function buildLights() {
    const w = Math.max(320, innerWidth), n = Math.max(10, Math.round(w / 58)), step = w / n;
    let wire = 'M0 6', bulbs = '';
    for (let i = 0; i < n; i++) {
      const x0 = i * step, x1 = x0 + step;
      wire += ` Q${(x0 + x1) / 2} 26 ${x1} 6`;
      const bx = x0 + step / 2, by = 16 + 0.5;
      bulbs += `<g class="xm-b" style="--c:${COLS[i % COLS.length]};--d:${((i * 0.37) % 1.6).toFixed(2)}s"><rect x="${bx - 3}" y="${by - 1}" width="6" height="5" rx="1" fill="#2c3a2c"/><ellipse cx="${bx}" cy="${by + 11}" rx="6.5" ry="9.5"/></g>`;
    }
    return `<svg width="${w}" height="44" viewBox="0 0 ${w} 44" preserveAspectRatio="none"><path d="${wire}" fill="none" stroke="#1d2b1d" stroke-width="2.2"/>${bulbs}</svg>`;
  }
  XM.apply = function () {
    const on = XM.on() && !BL.game;
    document.body.classList.toggle('xmas', XM.on());
    if (on && !lights) { lights = document.createElement('div'); lights.className = 'xm-lights'; document.body.appendChild(lights); built = 0; }
    if (lights) {
      lights.style.display = on ? '' : 'none';
      if (on && built !== innerWidth) { lights.innerHTML = buildLights(); built = innerWidth; }
    }
  };
  // a Christmas greeting, once on each of the 24th, 25th and 26th
  function greet() {
    const d = new Date(XM.now());
    if (!XM.on() || d.getMonth() !== 11 || d.getDate() < 24 || d.getDate() > 26 || BL.game || !BL.Save || !BL.Save.p) return;
    const k = 'xg' + d.getFullYear() + '-' + d.getDate(), p = BL.Save.p;
    if (p.xmasGreet === k || !BL.Menu || BL.Menu.screen !== 'main') return;
    p.xmasGreet = k; BL.Save.save();
    BL.Menu.toast(d.getDate() === 24 ? 'Merry Christmas Eve!' : d.getDate() === 25 ? 'MERRY CHRISTMAS from Pocket League!' : 'Happy Boxing Day!');
  }
  const tick = () => { try { XM.apply(); greet(); } catch (e) { /* menus not ready */ } };
  if (typeof document !== 'undefined') {
    const start = () => { tick(); setInterval(tick, 1500); addEventListener('resize', () => { built = 0; tick(); }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
})(window.BL);
