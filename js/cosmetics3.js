'use strict';
// Rocket League (fan remake) - the second set of new car items (2026-11-29): the owner's screenshots of their real-game
// garage (decals, wheels, boosts, goal explosions) were the brief, "try your hardest". Each item here takes the IDEA of
// one of those (a half-and-half paint job with a big number, hearts all over, goo dripping off the roof, a glowing
// outline, hazard camo, a buzzsaw rim, a glowing gear, a golden beam of a boost, a galaxy swirling out of the goal...)
// and draws it fresh, with its own name: none is a copy of the game's artwork, names or logos.
//   decals      BL.Models.registerDecal (vinyl edges, sheen, paint colours, projected onto the real car models)
//   wheels      BL.Models.RIM_STYLES: rim shapes built from merged pieces, a glow layer, chunky off-road tyres
//   boosts      BL.BoostFX.STYLES: a jet and emitters from the shared particle pool
//   explosions  BL.FX.EX: the shared glow / ring / sprite / burst pieces (cheap on Very Low too)
// None is unlocked: they come from drops, the shop and trade-ins like every other item.
(function (BL) {
  const U = BL.util, V3 = THREE.Vector3;
  const push = (it) => { if (!BL.ITEM_BY_ID[it.id]) { BL.ITEMS.push(it); BL.ITEM_BY_ID[it.id] = it; } };
  const item = (cat, id, name, rarity, extra) => push(Object.assign({ id: cat + '_' + id, cat, name, rarity }, extra || {}));
  const dark = (acc) => (acc === '#f5f5f5' ? '#111111' : acc);
  const pick = (acc, d) => (acc === '#f5f5f5' ? d : acc);

  // =============================================================== decals
  // (most of these are drawn, named and set moving in js/decals3.js, redone side by side with the screenshots; the
  // three below have no screenshot of their own)
  const D = (BL.Models && BL.Models.registerDecal) || (() => {});
  const TD = (name, fn) => D(name, (g, W, H, base, acc) => { for (const dx of [-W, 0, W]) { g.save(); g.translate(dx, 0); fn(g, W, H, base, acc); g.restore(); } });
  // Slime Drip: a coat of goo over the roof, dripping down the sides, with wet highlights
  TD('slimedrip', (g, W, H, base, acc) => {
    const rnd = U.rng(8), c = pick(acc, '#6dff2a');
    g.fillStyle = c;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0);
    for (let x = W; x >= 0; x -= W / 90) { const y = H * (0.26 + 0.05 * Math.sin(x / W * Math.PI * 10)) + (rnd() < 0.18 ? H * (0.1 + rnd() * 0.32) : 0); g.lineTo(x, y); }
    g.closePath(); g.fill();
    for (let i = 0; i < 26; i++) { const x = rnd() * W, y = H * (0.3 + rnd() * 0.45), r = H * (0.01 + rnd() * 0.025); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(rnd() * W, H * (0.05 + rnd() * 0.2), H * 0.02, H * 0.008, 0.3, 0, 7); g.fill(); }
  });
  // Ribbon Wrap: wrapped like a present, a ribbon round the middle and a bow on the roof
  D('ribbonwrap', (g, W, H, base, acc) => {
    const c = pick(acc, '#ffd23f'), e = U.shade(c, -0.3);
    g.fillStyle = c; g.fillRect(W * 0.5, 0, W * 0.07, H); g.fillRect(0, H * 0.5, W, H * 0.09);
    g.fillStyle = e; for (const x of [W * 0.5, W * 0.565]) g.fillRect(x, 0, W * 0.006, H); for (const y of [H * 0.5, H * 0.585]) g.fillRect(0, y, W, H * 0.008);
    g.fillStyle = c; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W * 0.535 + s * W * 0.05, H * 0.08, W * 0.05, H * 0.07, s * 0.4, 0, 7); g.fill(); }
    g.fillStyle = e; g.beginPath(); g.arc(W * 0.535, H * 0.08, H * 0.04, 0, 7); g.fill();
  });
  // Neon Horizon: a striped sunset over a neon grid racing toward you
  TD('synthgrid', (g, W, H, base, acc) => {
    const c1 = '#ff2bd6', c2 = '#00e5ff';
    g.fillStyle = 'rgba(14,2,34,0.82)'; g.fillRect(0, H * 0.46, W, H * 0.54);
    for (const sx of [0.25, 0.75]) {
      const cx = W * sx, cy = H * 0.46, r = H * 0.3, gr = g.createLinearGradient(0, cy - r, 0, cy);
      gr.addColorStop(0, '#ffe066'); gr.addColorStop(1, '#ff3d7f'); g.fillStyle = gr;
      g.save(); g.beginPath(); g.arc(cx, cy, r, Math.PI, 0); g.closePath(); g.clip(); g.fillRect(cx - r, cy - r, r * 2, r);
      g.fillStyle = 'rgba(14,2,34,0.9)'; for (let k = 0; k < 6; k++) g.fillRect(cx - r, cy - r * (0.08 + k * 0.15), r * 2, r * (0.025 + k * 0.012));
      g.restore();
    }
    g.save(); g.shadowColor = c1; g.shadowBlur = H * 0.02; g.strokeStyle = c1; g.lineWidth = Math.max(1.5, H * 0.008);
    for (let k = 0; k < 9; k++) { const y = H * 0.46 + H * 0.54 * Math.pow(k / 8, 1.8); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = c2; g.shadowColor = c2;
    for (let i = 0; i < 16; i++) { const x = (i / 16) * W; g.beginPath(); g.moveTo(x, H * 0.46); g.lineTo(x + (i % 2 ? -1 : 1) * W * 0.01, H); g.stroke(); }
    g.restore();
  });
  for (const [id, name, r] of [['splitshift', 'Split Shift', 'rare'], ['slimedrip', 'Slime Drip', 'veryrare'], ['contour', 'Contour', 'uncommon'], ['glowedge', 'Glow Edge', 'import'],
    ['hazardcamo', 'Hazard Camo', 'veryrare'], ['neuralweb', 'Neural Web', 'import'], ['butterflies', 'Butterfly Garden', 'exotic'], ['stickerbomb', 'Sticker Bomb', 'veryrare'], ['snowcap', 'Snowcap', 'rare'],
    ['ribbonwrap', 'Ribbon Wrap', 'rare'], ['coralbrain', 'Coral Brain', 'rare'], ['paintsweep', 'Paint Sweep', 'uncommon'], ['anglecut', 'Angle Cut', 'uncommon'], ['starspeck', 'Star Speck', 'import'],
    ['synthgrid', 'Neon Horizon', 'blackmarket'], ['tigerrush', 'Tiger Rush', 'import'], ['tendon', 'Tendon', 'veryrare'], ['tripout', 'Trip Out', 'import'], ['glitchcamo', 'Glitch Camo', 'import'], ['glarestrike', 'Glare Strike', 'veryrare']]) item('decal', id, name, r, { pattern: id });

  // =============================================================== wheels
  // (sizes go by the rim's radius rr; the rim face is C.face, the barrel's end, so a piece sits on it rather than in
  // it; back: 'dark' puts dark metal behind, so the spokes stand out from the gaps between them)
  const RS = BL.Models && BL.Models.RIM_STYLES;
  if (RS) {
    const TAU = Math.PI * 2;
    // a piece pointing out from the middle at angle a: from d to d + len, wid wide, dep deep, turned by tilt
    const P = (C, a, d, len, wid, dep, o) => {
      o = o || {}; const g = new THREE.BoxGeometry(dep, len, wid);
      if (o.tilt) g.rotateX(o.tilt);
      g.translate(0, d + len / 2, 0); g.rotateX(a); g.translate(C.face + dep / 2 + (o.dx || 0), 0, 0); (o.to || C.metal).push(g);
    };
    // a flat disc, a ring, a blade (a flat triangle pointing out)
    const disc = (C, r, dep, o) => { o = o || {}; (o.to || C.metal).push(C.cyl(r, o.r2 || r, dep, o.segs || C.segs, C.face + dep / 2 + (o.dx || 0), 0, 0, 0, 0, Math.PI / 2)); };
    const ring = (C, r, t, o) => { o = o || {}; const g = new THREE.TorusGeometry(r, t, 6, Math.max(12, C.segs)); g.rotateY(Math.PI / 2); g.translate(C.face + t + (o.dx || 0), 0, 0); (o.to || C.metal).push(g); };
    const blade = (C, a, d, len, wid, dep, o) => {
      o = o || {}; const g = new THREE.BufferGeometry(), h = dep / 2, b = (o.back || 0) * wid;
      // a wedge: the base across at d, the point at d + len (swept sideways by b for a hooked blade)
      const v = [[-h, 0, -wid / 2], [-h, 0, wid / 2], [-h, len, b], [h, 0, -wid / 2], [h, 0, wid / 2], [h, len, b]];
      const tri = [[3, 5, 4], [0, 1, 2], [0, 3, 4], [0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 3], [2, 3, 0]], pos = [];
      for (const t of tri) for (const k of t) pos.push(v[k][0], v[k][1], v[k][2]);
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      g.translate(0, d, 0); g.rotateX(a); g.translate(C.face + h + (o.dx || 0), 0, 0); (o.to || C.metal).push(g);
    };
    const glowOr = (C) => (C.rim.glow ? C.glow : C.metal);
    // Buzzsaw: a saw blade, raked teeth all round a solid plate, a glowing hub
    RS.buzzsaw = (C) => {
      const R = C.rr; C.back = 'dark'; C.ring = false;
      disc(C, R * 0.7, 0.01);
      for (let i = 0; i < 18; i++) blade(C, (i / 18) * TAU, R * 0.62, R * 0.36, R * 0.34, 0.01, { back: 0.55 });
      for (let i = 0; i < 6; i++) P(C, (i / 6) * TAU + 0.26, R * 0.32, R * 0.22, R * 0.06, 0.006, { dx: 0.01, to: C.dark });
      ring(C, R * 0.2, 0.012, { dx: 0.008, to: glowOr(C) }); disc(C, R * 0.14, 0.012, { dx: 0.008 });
    };
    // Cogwork: a gear wheel - square teeth round a thick band, six spokes, a glowing inner ring
    RS.cogwork = (C) => {
      const R = C.rr; C.back = 'dark'; C.ring = false;
      ring(C, R * 0.74, R * 0.08);
      for (let i = 0; i < 14; i++) P(C, (i / 14) * TAU, R * 0.78, R * 0.2, R * 0.2, 0.02);
      for (let i = 0; i < 6; i++) P(C, (i / 6) * TAU, R * 0.2, R * 0.5, R * 0.12, 0.014);
      ring(C, R * 0.42, 0.01, { dx: 0.012, to: glowOr(C) });
      disc(C, R * 0.22, 0.018);
    };
    // Aero Disc: a smooth closed disc, a raised ring and three dark cooling slots
    RS.aerodisc = (C) => {
      const R = C.rr; C.ring = !!C.rim.glow;
      disc(C, R * 0.98, 0.008);
      ring(C, R * 0.62, R * 0.05, { dx: 0.004 });
      for (let i = 0; i < 3; i++) P(C, (i / 3) * TAU + 0.5, R * 0.72, R * 0.16, R * 0.36, 0.004, { dx: 0.008, to: C.dark });
      disc(C, R * 0.2, 0.016, { dx: 0.006 });
    };
    // Crossbit: four fat spokes in a cross, bolts and a big centre cap
    RS.crossbit = (C) => {
      const R = C.rr; C.back = 'dark';
      for (let i = 0; i < 4; i++) P(C, (i / 4) * TAU + 0.785, 0, R * 0.96, R * 0.36, 0.02);
      ring(C, R * 0.94, R * 0.06);
      disc(C, R * 0.34, 0.022, { r2: R * 0.4 });
      for (let i = 0; i < 4; i++) P(C, (i / 4) * TAU, R * 0.22, R * 0.06, R * 0.06, 0.008, { dx: 0.022, to: C.dark });
    };
    // Halo Blade: a ring blade with three hooked fins on thin struts, open in the middle
    RS.haloblade = (C) => {
      const R = C.rr; C.back = 'dark'; C.ring = false;
      ring(C, R * 0.8, R * 0.09);
      ring(C, R * 0.3, R * 0.05);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; blade(C, a, R * 0.3, R * 0.62, R * 0.4, 0.012, { back: 1.0 }); blade(C, a + Math.PI / 3, R * 0.82, R * 0.16, R * 0.3, 0.012, { back: 0.6 }); }
      ring(C, R * 0.8, 0.006, { dx: R * 0.1, to: glowOr(C) });
    };
    // Twin Spoke: pairs of slim spokes running out to a deep lip
    RS.twinspoke = (C) => {
      const R = C.rr; C.back = 'dark';
      for (let i = 0; i < C.n; i++) { const a = (i / C.n) * TAU; P(C, a - 0.13, R * 0.18, R * 0.8, R * 0.13, 0.02); P(C, a + 0.13, R * 0.18, R * 0.8, R * 0.13, 0.02); }
      ring(C, R * 0.97, R * 0.07); disc(C, R * 0.26, 0.022);
    };
    // Wire Classic: forty fine laced spokes crossing over, a chrome knock-off cap
    RS.wireclassic = (C) => {
      const R = C.rr; C.back = 'dark';
      for (let i = 0; i < 40; i++) P(C, (i / 40) * TAU, R * 0.12, R * 0.86, R * 0.035, 0.006, { tilt: i % 2 ? 0.2 : -0.2, dx: (i % 2) * 0.004 });
      ring(C, R * 0.98, R * 0.05);
      disc(C, R * 0.18, 0.03, { r2: R * 0.24, segs: 8 });
      for (let i = 0; i < 2; i++) P(C, (i / 2) * TAU, R * 0.1, R * 0.22, R * 0.07, 0.01, { dx: 0.02 });
    };
    // Afterburner: a jet engine - curved fan blades round a glowing cone
    RS.afterburner = (C) => {
      const R = C.rr; C.back = 'dark'; C.ring = false;
      for (let i = 0; i < 14; i++) blade(C, (i / 14) * TAU, R * 0.2, R * 0.74, R * 0.3, 0.008, { back: 1.2 });
      ring(C, R * 0.95, R * 0.06);
      disc(C, R * 0.22, 0.03, { r2: R * 0.04, to: glowOr(C), dx: 0.004 });
      ring(C, R * 0.22, R * 0.04);
    };
    // Throwing Star: four long blade points on a ring
    RS.throwingstar = (C) => {
      const R = C.rr; C.back = 'dark'; C.ring = false;
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; blade(C, a, R * 0.1, R * 0.88, R * 0.5, 0.014, { back: 0.3 }); blade(C, a + Math.PI, R * 0.1, R * 0.1, R * 0.5, 0.014); }
      ring(C, R * 0.3, R * 0.06);
      disc(C, R * 0.16, 0.02, { to: glowOr(C) });
    };
    // Coldfront: an outer ring and ten frozen glowing spokes round a frosted disc
    RS.coldfront = (C) => {
      const R = C.rr; C.back = 'dark'; C.ring = false;
      disc(C, R * 0.42, 0.014);
      ring(C, R * 0.93, R * 0.06);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; blade(C, a, R * 0.4, R * 0.5, R * 0.16, 0.012, { to: glowOr(C) }); blade(C, a + Math.PI / 10, R * 0.52, R * 0.36, R * 0.1, 0.008); }
      for (let i = 0; i < 6; i++) P(C, (i / 6) * TAU, R * 0.1, R * 0.24, R * 0.05, 0.006, { dx: 0.014, to: glowOr(C) });
    };
    // Kiln: flames licking outward from a hot glowing core
    RS.kiln = (C) => {
      const R = C.rr; C.back = 'dark'; C.ring = false;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; blade(C, a, R * 0.22, R * 0.76, R * 0.34, 0.012, { back: 0.9, to: glowOr(C) }); blade(C, a + 0.39, R * 0.22, R * 0.46, R * 0.22, 0.014, { back: 0.7 }); }
      ring(C, R * 0.95, R * 0.05);
      disc(C, R * 0.24, 0.02, { to: glowOr(C) });
    };
    // Gilt Line: a dark rim with thin glowing lines round it and five slim spokes
    RS.giltline = (C) => {
      const R = C.rr; C.ring = false;
      disc(C, R * 0.97, 0.008);
      for (let i = 0; i < 5; i++) P(C, (i / 5) * TAU, R * 0.2, R * 0.74, R * 0.18, 0.014, { dx: 0.008 });
      for (const k of [0.94, 0.62, 0.3]) ring(C, R * k, 0.005, { dx: 0.014, to: glowOr(C) });
      disc(C, R * 0.2, 0.02, { dx: 0.008 });
    };
    // Mud Crawler: a plain steel rim with big bolts, for the off-road tyres
    RS.mudcrawler = (C) => {
      const R = C.rr; C.back = 'dark';
      disc(C, R * 0.58, 0.012);
      for (let i = 0; i < 6; i++) P(C, (i / 6) * TAU, R * 0.56, R * 0.42, R * 0.3, 0.016);
      ring(C, R * 0.96, R * 0.06);
      for (let i = 0; i < 6; i++) P(C, (i / 6) * TAU + 0.52, R * 0.36, R * 0.1, R * 0.1, 0.01, { dx: 0.012, to: C.dark });
    };
    // Mirrorball: a disc covered in little mirror tiles, some of them lit
    RS.mirrorball = (C) => {
      const R = C.rr; C.back = 'dark'; C.ring = false;
      disc(C, R * 0.97, 0.006);
      const rows = [[0.2, 6], [0.42, 12], [0.64, 18], [0.86, 24]];
      rows.forEach(([d, n], k) => { for (let i = 0; i < n; i++) P(C, (i / n) * TAU + k * 0.2, R * (d - 0.09), R * 0.17, R * Math.min(0.2, (TAU * d) / n * 0.8), 0.008, { dx: 0.007, to: C.rim.glow && (i + k) % 3 === 0 ? C.glow : C.metal }); });
    };
    // Token: a big coin - a milled edge, a raised ring and a star stamped in the middle
    RS.token = (C) => {
      const R = C.rr; C.ring = false;
      disc(C, R * 0.98, 0.01);
      for (let i = 0; i < 36; i++) P(C, (i / 36) * TAU, R * 0.9, R * 0.1, R * 0.06, 0.008, { dx: 0.01 });
      ring(C, R * 0.78, R * 0.04, { dx: 0.008 });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; blade(C, a, R * 0.16, R * 0.44, R * 0.26, 0.006, { dx: 0.01, to: C.dark }); }
      disc(C, R * 0.2, 0.006, { dx: 0.01, segs: 5, to: C.dark });
    };
  }
  for (const [id, name, r, rim] of [
    ['buzzsaw', 'Buzzsaw', 'import', { style: 'buzzsaw', color: '#d8dce2', glow: '#ff3b30' }],
    ['cogwork', 'Cogwork', 'exotic', { style: 'cogwork', color: '#c9a66b', glow: '#5cf2ff', anim: 'pulse' }],
    ['aerodisc', 'Aero Disc', 'rare', { style: 'aerodisc', color: '#ffc21a' }],
    ['crossbit', 'Crossbit', 'rare', { style: 'crossbit', color: '#8f96a3' }],
    ['haloblade', 'Halo Blade', 'veryrare', { style: 'haloblade', color: '#d2d6de', glow: '#ff2a6d' }],
    ['twinspoke', 'Twin Spoke', 'uncommon', { style: 'twinspoke', spokes: 6, color: '#e4e6ea' }],
    ['wireclassic', 'Wire Classic', 'rare', { style: 'wireclassic', color: '#f1f3f6' }],
    ['afterburner', 'Afterburner', 'exotic', { style: 'afterburner', color: '#9aa1ad', glow: '#ff8a1a', anim: 'pulse' }],
    ['throwingstar', 'Throwing Star', 'veryrare', { style: 'throwingstar', color: '#c3c7cf', glow: '#b46bff' }],
    ['coldfront', 'Coldfront', 'import', { style: 'coldfront', color: '#e6eef7', glow: '#5ce1ff', anim: 'pulse' }],
    ['kiln', 'Kiln', 'exotic', { style: 'kiln', color: '#4a2a1a', glow: '#ff6a00', anim: 'pulse' }],
    ['giltline', 'Gilt Line', 'blackmarket', { style: 'giltline', color: '#1d1d22', glow: '#ffc21a' }],
    ['mudcrawler', 'Mud Crawler', 'uncommon', { style: 'mudcrawler', color: '#a7adb6', tire: 'chunky' }],
    ['mirrorball', 'Mirrorball', 'blackmarket', { style: 'mirrorball', color: '#e3e6ec', glow: '#ffffff', anim: 'hue' }],
    ['token', 'Token', 'rare', { style: 'token', color: '#e8b83a' }],
  ]) item('wheels', id, name, r, { rim });

  // =============================================================== boosts
  // (matched side by side with the screenshots, 2026-11-29: the beam ones are long beams, not puffs: a long jet
  // carries the beam, streaks and sparks ride along it; bolts: lightning arcs off the outlet)
  const BF = BL.BoostFX;
  if (BF && BF.STYLES && BF.mk) {
    const T = BF.T, { fire, smoke, glint } = BF.mk, S = BF.STYLES;
    const ST = (BL.FX && BL.FX.S && BL.FX.S.streak) || T.shard, LT = (BL.FX && BL.FX.S && BL.FX.S.light) || T.twinkle;
    const streak = (cols, o) => Object.assign({ s: LT, rate: 70, size: [0.9, 0.45], life: 0.4, speed: 20, spread: 0.025, cols, drag: 0.3, alpha: 0.55 }, o || {}, { size: [0.75, 0.3], rate: Math.round(((o && o.rate) || 70) * 1.5), alpha: 0.4 });
    // Sunbeam (Sun Ray): a long, blinding white-gold beam with streaks of light racing down it
    S.sunbeam = { jet: { core: '#ffffff', mid: '#fff0a0', edge: '#ffb300', len: 5.2, w: 3.0, bands: 0.12, scroll: 4, gain: 2.3, rough: 0.35 },
      emit: [streak(['#ffffff', '#fff2b0', '#ffd54f'], { rate: 90, size: [1.5, 0.5] }), glint(['#fff8c4', '#ffd54f'], { rate: 50, size: [0.3, 0.03], life: 0.6, speed: 14, spread: 0.08, grav: 0 })], ribbon: { col: '#ffd54f', w: 0.6 } };
    // Synaptic (Synapse): a crackling cyan beam, a bright orb at the outlet and lightning arcing off it
    S.synaptic = { bolts: 6, jet: { core: '#ffffff', mid: '#6ff6ff', edge: '#0a8cff', len: 3.8, w: 2.0, rough: 1.6, bands: 0.35, scroll: 4.6, wob: 0.22, gain: 2.1 },
      emit: [{ s: LT, rate: 30, size: [1.5, 0.9], life: 0.12, speed: 0.5, spread: 0.2, cols: ['#9ff8ff'], drag: 3 }, { s: T.shard, rate: 50, size: [0.34, 0.06], life: 0.25, speed: 12, spread: 0.35, cols: ['#ffffff', '#9ff6ff', '#5cf2ff'], drag: 1, spin: 9, hi: true }, streak(['#bff9ff', '#5cf2ff'], { rate: 40 })], ribbon: { col: '#5cf2ff', w: 0.34 } };
    // Comet Spirit (Spiritus): a blazing orange comet head, ghostly teal wisps streaming off it
    S.cometspirit = { jet: { core: '#fff6d8', mid: '#ff9a3c', edge: '#ff3d00', len: 1.8, w: 1.05, rough: 1.3, scroll: 2.8, gain: 1.7 },
      emit: [fire(['#fff1c4', '#ffb347', '#ff5a1f'], '#7a1400', { rate: 200, size: [0.6, 0.12], life: 0.42 }), { s: T.fire, rate: 55, size: [0.9, 0.2], life: 1.0, speed: 6, spread: 0.22, cols: ['#8ffcff', '#2fd0d0', '#ffffff'], end: '#0a4a5a', grav: -0.3, drag: 1.0, spin: 2 }], ribbon: { col: '#5fe8e8', w: 0.44 } };
    // Shooting Stars (Star Trails): barely a glow, a thin trickle of golden sparks and the odd star
    S.shootingstars = { jet: { core: '#ffffff', mid: '#ffe9a8', edge: '#ffb300', len: 0.5, w: 0.5, alpha: 0.6 },
      emit: [glint(['#ffffff', '#ffe27a', '#ffc94a'], { rate: 50, tw: 1, size: [0.22, 0.03], life: 0.9, speed: 4 }), { s: T.star, rate: 10, size: [0.3, 0.1], life: 0.9, speed: 4, spread: 0.3, cols: ['#fff3c4', '#ffd54f'], drag: 1.3, spin: 3 }], ribbon: { col: '#ffe27a', w: 0.16 } };
    // Tachyon Beam (Tachyon): a very long thin blue-white beam, streaks shooting down it
    S.tachyon = { jet: { core: '#ffffff', mid: '#7fd0ff', edge: '#2962ff', len: 5.6, w: 2.2, bands: 0.5, scroll: 5.5, gain: 2.2, rough: 0.25 },
      emit: [streak(['#ffffff', '#a6d8ff', '#5ab4ff'], { rate: 100, size: [1.4, 0.4], speed: 26 }), glint(['#ffffff', '#a6d8ff'], { rate: 40, size: [0.24, 0.02], life: 0.35, speed: 18, spread: 0.06, grav: 0 })], ribbon: { col: '#6ec6ff', w: 0.3 } };
    // Crystal Trinity (Trinity): triangle shards, pale and slate, tumbling away like a broken constellation
    S.crystaltrinity = { jet: { core: '#ffffff', mid: '#d8e4f0', edge: '#6a7a90', len: 0.9, w: 0.75, rough: 0.6, alpha: 0.8, scroll: 2 },
      emit: [{ s: T.shard, rate: 40, size: [0.75, 0.3], life: 1.1, speed: 5, spread: 0.32, cols: ['#ffffff', '#c8d0dc', '#4a5468'], drag: 1.4, spin: 4 }, glint(['#ffffff'], { rate: 30, tw: 1 })], ribbon: { col: '#c8d0dc', w: 0.26 } };
    // Sketch Smoke (Toon Sketch): cartoon smoke in white and inky black, with spiky white bursts
    S.sketchsmoke = { jet: { core: '#ffffff', mid: '#f0f0f0', edge: '#bdbdbd', len: 0.7, w: 1.2, rough: 1.6, solid: true, alpha: 0.95, gain: 1 },
      emit: [smoke(['#ffffff', '#f5f5f5'], '#d0d0d0', { rate: 32, size: [0.7, 2.0], life: 0.9, speed: 4, alpha: 0.85, hi: false, grav: -0.3 }),
        { s: T.puff, blend: 'alpha', rate: 16, size: [0.7, 1.5], life: 0.8, speed: 4, spread: 0.3, cols: ['#141414', '#2a2a2a'], alpha: 0.9, drag: 1.4, grav: -0.2 },
        { s: T.star, rate: 10, size: [1.0, 0.4], life: 0.35, speed: 5, spread: 0.4, cols: ['#ffffff'], drag: 2 }], ribbon: { col: '#ffffff', w: 0.5, solid: true } };
    // Data Stream (Virtual Wave): a pixelated blue beam shedding glowing squares
    S.datastream = { jet: { core: '#e8fbff', mid: '#3fc8ff', edge: '#2a40ff', len: 3.8, w: 2.4, pix: 10, rough: 1.0, scroll: 3.4, gain: 1.9 },
      emit: [{ s: T.pixel, rate: 55, size: [0.42, 0.22], life: 0.9, speed: 6, spread: 0.3, cols: ['#40c4ff', '#7c9dff', '#ffffff'], drag: 1.2, rot: 'none' }, streak(['#bfefff', '#40c4ff'], { rate: 40 })], ribbon: { col: '#40c4ff', w: 0.32 } };
    // Tidal Beam (Tsunami Beam): a long rush of white-blue water with spray streaking off it
    S.tidalbeam = { jet: { core: '#ffffff', mid: '#aeeeff', edge: '#1e88e5', len: 4.6, w: 3.0, rough: 1.0, bands: 0.25, scroll: 4.2, gain: 2 },
      emit: [streak(['#ffffff', '#d6f4ff', '#8fdcff'], { rate: 90, size: [1.3, 0.4], speed: 18, spread: 0.08 }), { s: T.bubble, rate: 16, size: [0.14, 0.4], life: 0.8, speed: 6, spread: 0.3, cols: ['#e3f7ff', '#b3e5fc'], grav: 1.5, drag: 1.4, rot: 'none' }, smoke(['#e1f5fe', '#b3e5fc'], '#4fa3d9', { rate: 16, alpha: 0.25 })], ribbon: { col: '#81d4fa', w: 0.42 } };
    // Slime Splash (Xenosplash): a glaring neon yellow-green beam spitting a few gooey drops
    S.slimesplash = { jet: { core: '#fbffe0', mid: '#d4ff3a', edge: '#5ad000', len: 4.2, w: 3.0, rough: 0.9, scroll: 3.4, gain: 2.1 },
      emit: [streak(['#f6ffc0', '#d4ff3a', '#8cff2a'], { rate: 70 }), { s: T.bubble, rate: 12, size: [0.26, 0.4], life: 0.8, speed: 4, spread: 0.3, cols: ['#c8ff4a', '#6ad01a'], grav: 6, drag: 0.8, rot: 'none' }], ribbon: { col: '#c8ff2a', w: 0.44 } };
    // Retrowave (Throwback): a trail of little dashes in every arcade colour, a bright triangle at the outlet
    S.retrowave = { jet: { core: '#ffffff', mid: '#ff2bd6', edge: '#00e5ff', len: 0.9, w: 0.7, bands: 0.85, pix: 6, scroll: 3.4, gain: 1.5 },
      emit: [{ s: T.pixel, rate: 120, size: [0.26, 0.26], life: 1.0, speed: 8, spread: 0.12, cols: ['#ff3b3b', '#ffd23f', '#3bff6a', '#3bc8ff', '#b46bff', '#ff7ad9'], drag: 0.6, rot: 'none' }, { s: T.shard, rate: 6, size: [0.7, 0.5], life: 0.3, speed: 1, spread: 0.2, cols: ['#3bff6a'], drag: 2 }], ribbon: { col: '#ff2bd6', w: 0.34 } };
    // Golden Thread (Sparkles): a thin golden thread of light flecked with glints
    S.goldthread = { jet: { core: '#fffbe0', mid: '#ffe27a', edge: '#d99a00', len: 4.8, w: 0.55, rough: 0.3, scroll: 3.6, gain: 2.2 },
      emit: [glint(['#fff8c4', '#ffd54f', '#ffb300'], { rate: 80, size: [0.28, 0.03], life: 0.7, speed: 10, spread: 0.06, grav: 0 })], ribbon: { col: '#ffd54f', w: 0.22 } };
    // Toon Rainbow: a fat cartoon rainbow pouring out behind, little white stars in it
    S.toonrainbow = { hue: true, jet: { core: '#ffffff', mid: '#ff0000', edge: '#ff8000', len: 3.4, w: 1.15, gain: 1.4, rough: 0.4 },
      emit: [fire(['#ffffff'], '#ffffff', { rate: 170, size: [0.5, 0.3], life: 0.8, speed: 7, spread: 0.06, hue: true }), { s: T.star, rate: 14, size: [0.5, 0.4], life: 1.0, speed: 5, spread: 0.25, cols: ['#ffffff'], drag: 1.4 }], ribbon: { col: '#ffffff', w: 0.9, life: 0.9, rainbow: true } };
  }
  for (const [id, name, r, cols] of [['sunbeam', 'Sunbeam', 'import', ['#ffffff', '#ffe27a', '#ffae00']], ['synaptic', 'Synaptic', 'exotic', ['#ffffff', '#5cf2ff', '#0077ff']], ['cometspirit', 'Comet Spirit', 'import', ['#fff6d8', '#ff9a3c', '#ff3d00']],
    ['shootingstars', 'Shooting Stars', 'veryrare', ['#ffffff', '#ffe9a8', '#ffb300']], ['tachyon', 'Tachyon Beam', 'exotic', ['#ffffff', '#6ec6ff', '#2962ff']], ['crystaltrinity', 'Crystal Trinity', 'blackmarket', ['#ffffff', '#cfefff', '#6ab7ff']],
    ['sketchsmoke', 'Sketch Smoke', 'import', ['#ffffff', '#f0f0f0', '#bdbdbd']], ['datastream', 'Data Stream', 'veryrare', ['#e8fbff', '#00b0ff', '#2a00ff']], ['tidalbeam', 'Tidal Beam', 'import', ['#ffffff', '#9be7ff', '#1e88e5']],
    ['slimesplash', 'Slime Splash', 'veryrare', ['#f2ffcc', '#7dff2a', '#1f9e00']], ['retrowave', 'Retrowave', 'rare', ['#ffffff', '#ff2bd6', '#00e5ff']],
    ['goldthread', 'Golden Thread', 'uncommon', ['#fffbe0', '#ffe27a', '#d99a00']], ['toonrainbow', 'Toon Rainbow', 'rare', ['#ffffff', '#ff0000', '#ff8000']]]) item('boost', id, name, r, { fx: { colors: cols, flame: cols[1] } });

  // =============================================================== goal explosions
  // (matched side by side with the screenshots, 2026-11-29: the ones that are a shape - a galaxy, a dotted sphere,
  // a sword, a ring of fire - get that shape as one mesh with a painted picture, the rest of the show is the shared
  // glow / ring / burst pieces. One mesh and a small picture each, so Very Low draws them too)
  const FX = BL.FX, EX = FX && FX.EX;
  if (EX) {
    const BT = () => (BL.BoostFX ? BL.BoostFX.T : {});
    const at = (p, x, y, z) => new V3(p.x + x, p.y + y, p.z + z);
    const low = () => !!(BL.App && BL.App.potato) || FX.quality === 'low';
    // pictures for the shapes, drawn once
    const pics = {};
    const pic = (key, S, draw) => {
      if (pics[key]) return pics[key];
      const { c, g } = U.canvas(S, S); draw(g, S);
      const t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.userData.shared = true;
      return (pics[key] = t);
    };
    // a flat picture facing out of the goal (toward the pitch), glowing; o: size [from, to], spin, fade (when it
    // starts fading, 0-1), rise, delay
    const card = (p, dir, tex, dur, o) => {
      if (!FX.scene) return;
      o = o || {};
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: o.alpha ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0, toneMapped: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat), s0 = (o.size || [4, 16])[0], s1 = (o.size || [4, 16])[1];
      m.position.copy(p); m.lookAt(p.clone().add(dir)); m.renderOrder = 5;
      const sp = o.spin || 0, fade = o.fade == null ? 0.55 : o.fade, base = m.quaternion.clone(), q = new THREE.Quaternion(), ax = new V3(0, 0, 1);
      FX.mesh(m, dur, (k) => {
        const e = 1 - Math.pow(1 - Math.min(1, k / (o.grow || 0.35)), 3);
        m.scale.setScalar(s0 + (s1 - s0) * e);
        mat.opacity = Math.min(1, k * 12) * (k < fade ? 1 : Math.max(0, 1 - (k - fade) / (1 - fade))) * (o.opacity || 1);
        m.quaternion.copy(base).multiply(q.setFromAxisAngle(ax, sp * k * dur));
        if (o.rise) m.position.y = p.y + o.rise * k;
      }, () => { mat.dispose(); m.geometry.dispose(); });
    };
    // the galaxy: a spiral of pink and violet arms round a bright gold ring and a dark heart
    const galaxyPic = () => pic('galaxy', low() ? 256 : 512, (g, S) => {
      g.translate(S / 2, S / 2); const R = S * 0.48, rnd = U.rng(12);
      for (let i = 0; i < 2600; i++) {
        const arm = i % 3, t = Math.pow(rnd(), 0.7), a = arm * (Math.PI * 2 / 3) + t * 7 + (rnd() - 0.5) * 0.7, r = R * (0.12 + 0.88 * t);
        const x = Math.cos(a) * r, y = Math.sin(a) * r, s = S * (0.004 + rnd() * 0.012) * (1.3 - t);
        g.fillStyle = ['#ff4fd8', '#c050ff', '#ff8af0', '#8a3cff', '#ffffff'][i % 5]; g.globalAlpha = 0.25 + 0.6 * (1 - t);
        g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.32); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.45, 'rgba(255,200,120,0.95)'); gr.addColorStop(0.7, 'rgba(255,140,60,0.6)'); gr.addColorStop(1, 'rgba(255,80,200,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.32, 0, Math.PI * 2); g.fill();
    });
    // a dotted globe: rows of glowing dashes, like lights round a sphere
    const globePic = () => pic('globe', low() ? 256 : 512, (g, S) => {
      g.fillStyle = 'rgba(20,70,170,0.28)'; g.fillRect(0, 0, S, S);
      for (let row = 1; row < 34; row++) { const y = (row / 34) * S; for (let x = (row % 2) * S / 120; x < S; x += S / 60) { g.fillStyle = row % 4 ? '#3f9cff' : '#bfe6ff'; g.fillRect(x, y - S * 0.0045, S / 100, S * 0.009); } }
    });
    // a ring of fire round a deep violet disc
    const hoopPic = () => pic('hoop', low() ? 256 : 512, (g, S) => {
      g.translate(S / 2, S / 2); const R = S * 0.46, rnd = U.rng(4);
      let gr = g.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, 'rgba(120,60,200,0.55)'); gr.addColorStop(0.78, 'rgba(60,20,140,0.75)'); gr.addColorStop(0.86, 'rgba(255,120,40,1)'); gr.addColorStop(0.92, 'rgba(255,220,150,1)'); gr.addColorStop(1, 'rgba(255,80,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 90; i++) { const a = rnd() * Math.PI * 2, r = R * (0.84 + rnd() * 0.14), l = S * (0.02 + rnd() * 0.05); g.strokeStyle = ['#fff2b0', '#ffb347', '#ff6a1a'][i % 3]; g.lineWidth = S * (0.004 + rnd() * 0.008); g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + 0.05) * (r + l), Math.sin(a + 0.05) * (r + l)); g.stroke(); }
    });
    // rays of light shooting out from c: o.n, o.cols, o.len [a, b], o.th [a, b], o.dur, o.flat (in the plane facing
    // the pitch, like a starburst; otherwise every way), o.fwd (lean toward the pitch), o.speed (how fast they shoot)
    const rays = (c, dir, o) => {
      if (!FX.scene) return;
      const n = low() ? Math.ceil(o.n / 2) : o.n, side = new V3(dir.z, 0, -dir.x), up = new V3(0, 1, 0), dur = o.dur || 1.2;
      for (let i = 0; i < n; i++) {
        let d;
        if (o.flat) { const a = (i / n) * Math.PI * 2 + Math.random() * 0.3; d = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a) * 0.75).addScaledVector(dir, o.fwd || 0.3).normalize(); }
        else d = new V3(U.rand(-1, 1), U.rand(-1, 1), U.rand(-1, 1)).normalize().addScaledVector(dir, o.fwd || 0).normalize();
        const col = o.cols[i % o.cols.length], len = U.rand(o.len[0], o.len[1]), th = U.rand(o.th[0], o.th[1]), sp = o.speed || 0.25, off = o.start || 0;
        const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
        const m = new THREE.Mesh(trailGeo(), mat), st = c.clone().addScaledVector(d, off);
        m.position.copy(st); m.lookAt(st.clone().add(d)); m.renderOrder = 5;
        FX.mesh(m, dur, (k) => { const t = k * dur, e = Math.min(1, t / sp); m.scale.set(th * (1 - 0.5 * k), th * (1 - 0.5 * k), 0.01 + len * e * (2 - e)); if (o.slide) m.position.copy(st).addScaledVector(d, o.slide * k); mat.opacity = k < 0.55 ? 1 : Math.max(0, 1 - (k - 0.55) / 0.45); }, () => mat.dispose());
      }
    };
    // Galaxy Swirl (Big Bang): a spiral galaxy spins open in the goal mouth, sparkles drifting off it
    EX.galaxyswirl = (p, a, b, dir) => {
      FX.flash(p, '#f3d8ff', 7, 0.35);
      card(at(p, 0, 3.2, 0).addScaledVector(dir, 1.5), dir, galaxyPic(), 2.6, { size: [3, 20], spin: 1.2, fade: 0.6, grow: 0.3 });
      FX.glow(at(p, 0, 2.2, 0), '#ff6ad5', 18, 14, 1.8, { core: 0.4 });
      FX.burst(at(p, 0, 2.2, 0), 160, { colors: ['#ffffff', '#ffc0f0', '#ff6ad5', '#b388ff'], speed: [2, 9], size: [0.7, 0.1], life: [1.4, 2.4], drag: 1.6, shape: FX.S.flare });
      FX.lightFlash(p, '#c06bff', 12, 6);
    };
    // Glass Rays (Blue Chip): long rays of red, gold, blue and white blast out of a dark cloud
    EX.glassrays = (p, a, b, dir) => {
      const cols = ['#ffffff', '#3a7bff', '#ffd23f', '#ff3b4a', '#ff9a2a', a];
      FX.flash(p, '#ffffff', 10, 0.35);
      rays(at(p, 0, 3, 0), dir, { n: 30, cols, len: [18, 34], th: [0.35, 1.3], dur: 1.5, flat: true, fwd: 0.45, start: 1.2, speed: 0.18 });
      FX.burst(at(p, 0, 3, 0), 24, { colors: ['#0a0a12', '#16162a'], speed: [1, 4], size: [4, 7], life: [1.0, 1.8], drag: 1.6, blend: 'alpha', alpha: 0.9, shape: FX.pick(FX.S.billow) });
      FX.burst(p, 140, { colors: ['#ffffff', '#cfefff', '#ffd23f'], speed: [12, 30], size: [1.2, 0.2], life: [0.6, 1.2], drag: 0.8, shape: FX.S.spark });
      FX.lightFlash(p, '#ffffff', 15, 4);
    };
    // Sky Blade (Divine Intervention): a giant golden sword drops out of the sky into the goal, lightning forks,
    // the floor bursts into a lake of fire
    const swordMat = () => new THREE.MeshStandardMaterial({ color: 0xd4a640, metalness: 0.9, roughness: 0.3, emissive: 0x6a4a10, emissiveIntensity: 0.6, transparent: true });
    EX.skyblade = (p, a, b, dir) => {
      if (FX.scene) {
        const mat = swordMat(), gp = new THREE.Group(), parts = [[0.9, 13, 0.25, 0, 6.5], [4.2, 0.6, 0.6, 0, 0], [0.6, 3, 0.6, 0, -1.8], [1.2, 1.2, 1.2, 0, -3.6]];
        for (const [w, h, d, x, y] of parts) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, 0); gp.add(m); }
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.64, 2, 4), mat); tip.position.y = 14; tip.rotation.y = Math.PI / 4; gp.add(tip);
        gp.rotation.set(Math.PI, 0, 0.42); gp.position.copy(p).add(new V3(-2, 34, 0));
        const end = new V3(p.x - 1, 12, p.z);
        FX.mesh(gp, 3.2, (k) => {
          const e = Math.min(1, k / 0.09); gp.position.lerpVectors(new V3(p.x - 6, 40, p.z), end, e * e);
          mat.opacity = k < 0.7 ? 1 : Math.max(0, 1 - (k - 0.7) / 0.3);
        }, () => { mat.dispose(); gp.children.forEach((c) => c.geometry.dispose()); });
      }
      FX.after(0.28, () => {
        FX.flash(p, '#fff8c4', 14, 0.6);
        for (let i = 0; i < 5; i++) FX.after(i * 0.12, () => { if (FX.bolt) FX.bolt(at(p, U.rand(-10, 10), 30, U.rand(-4, 4)), at(p, U.rand(-14, 14), -p.y + 0.2, U.rand(-6, 6)).addScaledVector(dir, U.rand(2, 12)), '#ffe94a', 0.45); });
        FX.glow(new V3(p.x, 0.08, p.z).addScaledVector(dir, 6), '#ff9a1a', 46, 46, 2.4, { flat: true, core: 0.7, grow: [0.3, 1.1], fade: 1.2, peak: 0.85 });
        FX.burst(new V3(p.x, 0.6, p.z), 220, { colors: ['#fff3b0', '#ffd54f', '#ff9800', '#ff6a00'], speed: [6, 22], size: [3.0, 0.6], life: [1.0, 2.0], grav: -3, drag: 1.2, flat: 0.12, shape: FX.S.flame });
        FX.ring(p, '#ffd54f', 34, 1.0, 'y', 2);
        FX.lightFlash(p, '#ffb020', 16, 6);
      });
    };
    // Holo Dome (Drone Dome): a huge globe of glowing dotted lines swells out of the goal
    EX.holodome = (p, a, b, dir) => {
      FX.flash(p, '#9fd0ff', 5, 0.3);
      if (FX.scene) {
        const mat = new THREE.MeshBasicMaterial({ map: globePic(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0, toneMapped: false });
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, low() ? 20 : 36, low() ? 14 : 24), mat), c = at(p, 0, 4, 0).addScaledVector(dir, 3);
        m.position.copy(c);
        FX.mesh(m, 2.4, (k) => { const e = 1 - Math.pow(1 - Math.min(1, k / 0.3), 3); m.scale.setScalar(1 + 5.6 * e); m.rotation.y = k * 1.4; mat.opacity = Math.min(1, k * 10) * (k < 0.6 ? 1 : Math.max(0, 1 - (k - 0.6) / 0.4)); }, () => { mat.dispose(); m.geometry.dispose(); });
      }
      FX.glow(at(p, 0, 4, 0), '#2a7cff', 22, 18, 1.4, { core: 0.25 });
      FX.burst(at(p, 0, 4, 0), 90, { colors: ['#ffffff', '#9fd8ff', '#40a8ff'], speed: [3, 10], size: [0.8, 0.1], life: [1.2, 2.0], drag: 1.3, shape: FX.S.flare });
      FX.lightFlash(p, '#40a8ff', 12, 6);
    };
    // Fire Hoop (Kitty Up): a ring of fire bursts open in the goal mouth round a deep violet heart
    EX.firehoop = (p, a, b, dir) => {
      FX.flash(p, '#fff0c8', 7, 0.3);
      card(at(p, 0, 4, 0).addScaledVector(dir, 1), dir, hoopPic(), 2.2, { size: [2, 10], spin: 0.6, fade: 0.65, grow: 0.22 });
      for (let i = 0; i < 26; i++) { const ang = (i / 26) * Math.PI * 2; FX.burst(at(p, Math.cos(ang) * 4.6, 4 + Math.sin(ang) * 4.6, 0).addScaledVector(dir, 1), 3, { colors: ['#fff3c4', '#ffb347', '#ff5a1f'], speed: [0.5, 2.5], size: [1.8, 0.4], life: [0.6, 1.2], grav: -2, drag: 1.5, shape: FX.S.flame }); }
      FX.burst(at(p, 0, 4, 0), 60, { colors: ['#ffd28a', '#ff7a1f'], speed: [6, 14], size: [0.8, 0.1], life: [0.6, 1.2], drag: 1.2, shape: FX.S.spark });
      FX.lightFlash(p, '#ff7a1f', 13, 6);
    };
    // Ooze Splat (Phantom Ooze): a glossy blob of red jelly swells and wobbles in the goal, then bursts, splattering
    // drops everywhere and leaving a shiny pool on the floor
    const jellyMat = (op) => (low() ? new THREE.MeshLambertMaterial({ color: 0xd0101e, emissive: 0x400006, transparent: true, opacity: op })
      : new THREE.MeshStandardMaterial({ color: 0xd0101e, roughness: 0.15, metalness: 0.1, emissive: 0x3a0005, envMap: BL.Models && BL.Models.envMap, envMapIntensity: 1.2, transparent: true, opacity: op }));
    EX.oozesplat = (p, a, b, dir) => {
      const c = '#e0112b';
      if (FX.scene) {
        const geo = new THREE.SphereGeometry(1, low() ? 14 : 28, low() ? 10 : 20), base = geo.attributes.position.array.slice(), pos = geo.attributes.position;
        const mat = jellyMat(0.95), m = new THREE.Mesh(geo, mat), c0 = at(p, 0, 3.4, 0).addScaledVector(dir, 1.5);
        m.position.copy(c0);
        FX.mesh(m, 0.55, (k) => {
          const t = k * 0.55, r = 0.6 + 3.2 * Math.min(1, k / 0.6);
          // (a wobble that grows until it bursts)
          for (let i = 0; i < pos.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], w = 1 + (0.06 + 0.2 * k) * Math.sin(x * 3 + t * 22) * Math.cos(y * 4 - t * 17) + 0.08 * Math.sin(z * 5 + t * 30); pos.setXYZ(i, x * r * w, y * r * w * (1 - 0.15 * k), z * r * w); }
          pos.needsUpdate = true; geo.computeVertexNormals();
        }, () => { mat.dispose(); geo.dispose(); });
        // the pool on the floor: spreads out and stays a while
        const pg = new THREE.CircleGeometry(1, low() ? 20 : 40), pb = pg.attributes.position.array.slice(), pp = pg.attributes.position, rnd = U.rng(7), wob = [];
        for (let i = 0; i < pp.count; i++) wob.push(0.75 + rnd() * 0.5);
        for (let i = 1; i < pp.count; i++) pp.setXYZ(i, pb[i * 3] * wob[i], pb[i * 3 + 1] * wob[i], 0);
        const pm = jellyMat(0.92), pool = new THREE.Mesh(pg, pm);
        pool.rotation.x = -Math.PI / 2; pool.position.copy(new V3(p.x, 0.05, p.z).addScaledVector(dir, 3.5)); pool.renderOrder = 2;
        FX.mesh(pool, 4.2, (k) => { const e = 1 - Math.pow(1 - Math.min(1, Math.max(0, (k - 0.1) / 0.25)), 3); pool.scale.set(0.1 + 9 * e, 0.1 + 5.5 * e, 1); pm.opacity = 0.92 * (k < 0.75 ? 1 : Math.max(0, 1 - (k - 0.75) / 0.25)); }, () => { pm.dispose(); pg.dispose(); });
      }
      FX.after(0.5, () => {
        FX.burst(at(p, 0, 3.4, 0).addScaledVector(dir, 1.5), 120, { colors: [c, '#ff2a40', '#9e0018'], speed: [6, 20], size: [1.4, 0.8], life: [0.8, 1.6], grav: 16, drag: 0.5, blend: 'alpha', alpha: 1, shape: FX.S.splat, spin: 2 });
        if (!low()) for (let i = 0; i < 6; i++) FX.sprite(new V3(p.x + U.rand(-10, 10), 0.07, p.z).addScaledVector(dir, 4 + U.rand(0, 10)), FX.S.splat, c, 4 + Math.random() * 5, 3.8, { flat: true, alpha: true, grow: [0.3, 1], fade: 0.8, rot: Math.random() * 6, peak: 0.95 });
        FX.glow(at(p, 0, 3, 0), c, 14, 10, 0.5, { core: 0.4 });
      });
    };
    // Reaper's Shroud (Reaper): a tall black hooded shape rises out of the goal, wisps of white at its edges
    const shroudPic = () => pic('shroud', low() ? 256 : 512, (g, S) => {
      const rnd = U.rng(31);
      g.fillStyle = '#060608'; g.beginPath(); g.moveTo(S * 0.5, S * 0.06); g.bezierCurveTo(S * 0.7, S * 0.06, S * 0.72, S * 0.3, S * 0.68, S * 0.38);
      g.bezierCurveTo(S * 0.86, S * 0.42, S * 0.98, S * 0.62, S * 0.94, S * 0.7); g.lineTo(S * 0.8, S * 0.62); g.lineTo(S * 0.76, S * 0.96); g.lineTo(S * 0.62, S * 0.84); g.lineTo(S * 0.5, S * 0.98); g.lineTo(S * 0.38, S * 0.84); g.lineTo(S * 0.24, S * 0.96); g.lineTo(S * 0.2, S * 0.62); g.lineTo(S * 0.06, S * 0.7);
      g.bezierCurveTo(S * 0.02, S * 0.62, S * 0.14, S * 0.42, S * 0.32, S * 0.38); g.bezierCurveTo(S * 0.28, S * 0.3, S * 0.3, S * 0.06, S * 0.5, S * 0.06); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = S * 0.006;
      for (let i = 0; i < 26; i++) { const x = S * (0.15 + rnd() * 0.7), y = S * (0.2 + rnd() * 0.7); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + S * 0.04, y + S * 0.06, x + (rnd() - 0.5) * S * 0.1, y + S * 0.14); g.stroke(); }
      g.fillStyle = '#ffffff'; for (const x of [0.45, 0.55]) { g.beginPath(); g.ellipse(S * x, S * 0.22, S * 0.018, S * 0.01, 0, 0, Math.PI * 2); g.fill(); }
    });
    EX.reaper2 = (p, a, b, dir) => {
      FX.flash(p, '#d8d8d8', 6, 0.3);
      card(at(p, 0, 6, 0).addScaledVector(dir, 2), dir, shroudPic(), 2.4, { size: [3, 13], fade: 0.6, grow: 0.3, alpha: true, rise: 2 });
      FX.burst(p, 50, { colors: ['#0a0a0c', '#16161a', '#24242a'], speed: [3, 8], size: [4, 8], life: [1.4, 2.4], grav: -2, drag: 1.2, blend: 'alpha', alpha: 0.85, shape: FX.pick(FX.S.billow), up: 0.8 });
      FX.burst(p, 24, { colors: ['#e8e8f0', '#b0b0c0'], speed: [2, 6], size: [1.6, 1.0], life: [1.4, 2.4], grav: -2, drag: 1.3, up: 0.9, shape: BT().skull || 1 });
    };
    // Street Lights (Street Racer): long red light trails race out of the goal toward you like tail lights on a night
    // street, a few white headlight trails, tyre smoke rolling behind
    const trailGeo = (() => { let g = null; return () => g || (g = (() => { const b = new THREE.BoxGeometry(1, 1, 1); b.translate(0, 0, 0.5); b.userData.shared = true; return b; })()); })();
    EX.streetlights = (p, a, b, dir) => {
      FX.flash(p, '#ffffff', 7, 0.3);
      if (FX.scene) {
        const n = low() ? 6 : 11, side = new V3(dir.z, 0, -dir.x);
        for (let i = 0; i < n; i++) {
          const col = i % 4 === 3 ? 0xfff2e0 : 0xff2020, x = (i / (n - 1) - 0.5) * 16 + U.rand(-1, 1), y = 0.8 + Math.random() * 5.5, curve = U.rand(-0.25, 0.25);
          const start = at(p, 0, 0, 0).addScaledVector(side, x); start.y = y;
          for (const [th, op] of [[0.16, 1], [0.7, 0.28]]) {
            const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
            const m = new THREE.Mesh(trailGeo(), mat), d = dir.clone().addScaledVector(side, curve).normalize();
            m.position.copy(start); m.lookAt(start.clone().add(d)); m.renderOrder = 5;
            const delay = i * 0.025;
            FX.mesh(m, 1.5 + delay, (k) => {
              const t = Math.max(0, k * (1.5 + delay) - delay), e = Math.min(1, t / 0.35);
              m.scale.set(th, th, 0.01 + 34 * e * e * (3 - 2 * e));
              mat.opacity = op * (t <= 0 ? 0 : t < 1.0 ? 1 : Math.max(0, 1 - (t - 1.0) / 0.5));
            }, () => mat.dispose());
          }
        }
      }
      FX.burst(new V3(p.x, 0.6, p.z), 26, { colors: ['#e0e0e0', '#b0b0b0'], speed: [4, 12], size: [3, 6], life: [1.2, 2.2], grav: -0.5, drag: 1.4, blend: 'alpha', alpha: 0.45, shape: FX.pick(FX.S.puff), flat: 0.2 });
      FX.burst(at(p, 0, 2, 0), 16, { colors: ['#ffffff', '#ffd0c0'], speed: [10, 26], size: [1.8, 1.2], life: [0.4, 0.8], drag: 0.6, shape: FX.S.light });
      FX.glow(at(p, 0, 2, 0), '#ff3030', 30, 9, 0.9, { core: 0.6 });
      FX.lightFlash(p, '#ff3030', 13, 5);
    };
    // Portal Rift (Singularity): a ball of white-hot sparks round a dark violet heart, flung out and drawn back in
    EX.portalrift = (p, a, b, dir) => {
      const c = at(p, 0, 3.5, 0);
      FX.flash(p, '#f0e0ff', 9, 0.4);
      FX.sprite(c, FX.S.halo, '#ffd6f5', 16, 1.6, { grow: [0.3, 1.1], fade: 1.2 });
      rays(c, dir, { n: 70, cols: ['#ffffff', '#ffe0f8', '#ffc8a0', '#e8d0ff'], len: [2.5, 6], th: [0.05, 0.14], dur: 1.3, start: 1.4, speed: 0.12, slide: 2 });
      FX.burst(c, low() ? 90 : 200, { colors: ['#ffffff', '#ffe0f8', '#ffc0a0', '#e0c8ff'], speed: [8, 20], size: [1.2, 0.1], life: [0.8, 1.5], drag: 1.8, shape: FX.S.spark });
      FX.burst(c, 6, { colors: ['#1a0630', '#2a0a50'], speed: [0.1, 0.4], size: [3.6, 3.2], life: [1.3, 1.6], blend: 'alpha', alpha: 0.95, shape: FX.S.light });
      FX.lightFlash(p, '#c58cff', 14, 6);
    };
    // Star Party (Starmax): a big cloud of twinkling stars in every colour hangs in the goal, a green ribbon flies off
    EX.starparty = (p, a, b, dir) => {
      const cols = ['#ff4fd8', '#5cf2ff', '#ffe600', '#7dff8a', '#ff7a33', '#b388ff', '#ffffff'];
      FX.flash(p, '#ffffff', 7, 0.3);
      FX.burst(at(p, 0, 4, 0), low() ? 140 : 280, { colors: cols, speed: [4, 14], size: [2.6, 1.2], life: [1.6, 2.6], grav: 0.6, drag: 1.6, shape: FX.S.star, spin: 3 });
      FX.burst(at(p, 0, 4, 0), 140, { colors: cols, speed: [3, 12], size: [1.2, 0.3], life: [1.2, 2.2], drag: 1.6, shape: FX.S.flare });
      FX.stream(0.8, (k) => FX.burst(at(p, -6 + k * 3, 2 + k * 9, 0), 4, { colors: ['#3dff8a', '#7dffb0'], speed: [0.2, 1], size: [1.4, 0.4], life: [0.6, 1.0], shape: FX.S.flare }));
    };
    // Sparkle Pop (Anipop): one bright star twinkles in the goal inside a ring of white dashes
    const dashPic = () => pic('dashes', 256, (g, S) => { g.translate(S / 2, S / 2); g.strokeStyle = '#ffffff'; g.lineWidth = S * 0.02; g.setLineDash([S * 0.06, S * 0.05]); g.beginPath(); g.arc(0, 0, S * 0.44, 0, Math.PI * 2); g.stroke(); });
    EX.sparklepop = (p, a, b, dir) => {
      FX.flash(p, '#ffffff', 8, 0.3);
      card(at(p, 0, 3.5, 0).addScaledVector(dir, 2), dir, dashPic(), 1.6, { size: [3, 10], spin: 1.5, fade: 0.5, grow: 0.25 });
      FX.sprite(at(p, 0, 3.5, 0).addScaledVector(dir, 2), FX.S.flare, '#ffffff', 12, 1.2, { grow: [0.3, 1.2], fade: 0.8 });
      rays(at(p, 0, 3.5, 0).addScaledVector(dir, 2), dir, { n: 8, cols: ['#ffffff'], len: [3, 5], th: [0.08, 0.16], dur: 0.9, flat: true, fwd: 0.1, start: 0.6, speed: 0.15 });
      FX.burst(at(p, 0, 3, 0), 60, { colors: ['#ffffff', '#fff8d0', a], speed: [4, 12], size: [0.6, 0.05], life: [0.5, 1.0], drag: 1.6, shape: FX.S.flare });
    };
    // Cold Fury (Hellfire): a burst of cyan smoke and electric sparks, dark cracks shooting out from it
    EX.coldfury = (p, a, b, dir) => {
      FX.flash(p, '#d0ffff', 4, 0.25);
      FX.burst(at(p, 0, 2.5, 0), 34, { colors: ['#2fd8e8', '#1aa8c0', '#6ff0ff'], speed: [2, 6], size: [4, 7], life: [1.2, 2.0], drag: 1.6, blend: 'alpha', alpha: 0.85, shape: FX.pick(FX.S.billow), vary: 4 });
      for (let i = 0; i < 10; i++) FX.after(i * 0.02, () => { if (FX.bolt) FX.bolt(at(p, 0, 2, 0), at(p, U.rand(-14, 14), U.rand(-2, 12), 0).addScaledVector(dir, U.rand(2, 8)), '#3ff4ff', 0.35); });
      FX.burst(at(p, 0, 2, 0), 120, { colors: ['#ffffff', '#3ff4ff'], speed: [8, 20], size: [0.8, 0.05], life: [0.5, 1.0], drag: 1.2, shape: FX.S.spark });
      FX.lightFlash(p, '#3ff4ff', 13, 6);
    };
    // Rift Bloom (Blue Chip's cousin): a burst of sharp violet shards round a glowing core
    EX.riftbloom = (p, a, b, dir) => {
      FX.flash(p, '#f0d8ff', 8, 0.3);
      FX.debris(at(p, 0, 3, 0), 24, { shape: 'shard', colors: ['#ea80fc', '#7c4dff', '#ffffff'], size: [0.4, 1.0], speed: [8, 20], life: 1.6, grav: 4, glow: 0.9, stretch: [0.6, 1.6, 0.6] });
      FX.glow(at(p, 0, 3, 0), '#c060ff', 16, 14, 1.0, { core: 0.8 });
      FX.ring(at(p, 0, 3, 0), '#ea80fc', 14, 0.8, 'z', 2);
      FX.lightFlash(p, '#c060ff', 13, 6);
    };
  }
  for (const [id, name, r] of [['galaxyswirl', 'Galaxy Swirl', 'exotic'], ['glassrays', 'Glass Rays', 'import'], ['skyblade', 'Sky Blade', 'blackmarket'], ['holodome', 'Holo Dome', 'exotic'], ['firehoop', 'Fire Hoop', 'import'],
    ['oozesplat', 'Ooze Splat', 'veryrare'], ['reaper2', "Reaper's Shroud", 'exotic'], ['streetlights', 'Street Lights', 'import'], ['portalrift', 'Portal Rift', 'blackmarket'], ['starparty', 'Star Party', 'veryrare'], ['sparklepop', 'Sparkle Pop', 'rare'],
    ['coldfury', 'Cold Fury', 'blackmarket'], ['riftbloom', 'Rift Bloom', 'import']]) item('explosion', id, name, r, { fx: id });
})(window.BL);
