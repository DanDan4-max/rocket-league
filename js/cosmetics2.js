'use strict';
// Rocket League (fan remake) - a new set of car items (2026-11-28, "look at decals, goal explosions and boosts from
// the real game, at least ten of each, and add them"). The real game's items were the guide to the KINDS of thing
// people like (tribal, animal print, waves, skulls, digital camo; nitro, embers, coins, rings; neon rings, paint,
// lightning, a comet, a phoenix...), but every pattern, effect and name here is drawn in this file, not copied.
//   decals      painted on the body canvas through BL.Models.registerDecal (vinyl edges, sheen and paint colours
//               like every other decal, on the built-in bodies and projected onto the real car models)
//   boosts      BL.BoostFX.STYLES entries: a jet and particle emitters from the shared particle pool
//   explosions  BL.FX.EX entries: the shared glow / ring / sprite / burst pieces, so Very Low gets them cheaply too
// Like every new item, none is unlocked: they come from drops, the shop and trade-ins.
(function (BL) {
  const U = BL.util, V3 = THREE.Vector3;
  const push = (it) => { if (!BL.ITEM_BY_ID[it.id]) { BL.ITEMS.push(it); BL.ITEM_BY_ID[it.id] = it; } };
  const item = (cat, id, name, rarity, extra) => push(Object.assign({ id: cat + '_' + id, cat, name, rarity }, extra || {}));
  const dark = (acc) => (acc === '#f5f5f5' ? '#111111' : acc);

  // ---------- decals ----------
  const D = (BL.Models && BL.Models.registerDecal) || (() => {});
  // Tribal Edge: sweeping blades along the sides, sharp hooks pointing back
  D('tribal', (g, W, H, base, acc) => {
    g.fillStyle = dark(acc);
    for (const [y0, k] of [[0.5, 1], [0.78, 0.7]]) {
      g.beginPath(); g.moveTo(W * 0.96, H * y0);
      g.bezierCurveTo(W * 0.7, H * (y0 - 0.22 * k), W * 0.45, H * (y0 + 0.18 * k), W * 0.08, H * (y0 - 0.06 * k));
      g.bezierCurveTo(W * 0.4, H * (y0 + 0.05 * k), W * 0.62, H * (y0 - 0.02 * k), W * 0.96, H * (y0 + 0.08 * k));
      g.fill();
      for (let i = 0; i < 5; i++) { const x = W * (0.25 + i * 0.15), y = H * (y0 + (i % 2 ? -0.02 : 0.03) * k); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - W * 0.06, y - H * 0.14 * k, x - W * 0.1, y - H * 0.05 * k); g.quadraticCurveTo(x - W * 0.04, y - H * 0.04 * k, x + W * 0.02, y + H * 0.01); g.fill(); }
    }
  });
  // Wild Spots: big-cat rosettes, a broken ring round a darker centre
  D('leopard', (g, W, H, base, acc) => {
    const rnd = U.rng(31), c = dark(acc);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W, y = H * (0.2 + rnd() * 0.75), r = H * (0.03 + rnd() * 0.025);
      g.fillStyle = U.hexA(c, 0.35); g.beginPath(); g.ellipse(x, y, r * 0.8, r * 0.6, rnd() * 3, 0, 7); g.fill();
      g.fillStyle = c;
      for (let k = 0; k < 5; k++) { if (rnd() < 0.2) continue; const a = (k / 5) * 6.28 + rnd(); g.beginPath(); g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, r * 0.38, r * 0.22, a + 1.57, 0, 7); g.fill(); }
    }
  });
  // Zebra Run: wavy stripes from the roof line down the sides
  D('zebra', (g, W, H, base, acc) => {
    g.fillStyle = dark(acc);
    for (let x = W * 0.02, i = 0; x < W; x += W * 0.055, i++) {
      const w = W * (0.012 + (i % 3) * 0.006);
      g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= H; y += H / 16) g.lineTo(x + Math.sin(y / H * 7 + i) * W * 0.018, y);
      for (let y = H; y >= 0; y -= H / 16) g.lineTo(x + w + Math.sin(y / H * 7 + i + 0.6) * W * 0.018, y);
      g.fill();
    }
  });
  // Great Wave: big curling crests along the lower sides with spray dots, deep water under them
  D('greatwave', (g, W, H, base, acc) => {
    const sea = acc === '#f5f5f5' ? '#1f5fa8' : acc;
    g.fillStyle = U.hexA(sea, 0.85);
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) g.lineTo(x, H * (0.62 + 0.08 * Math.sin(x / W * 12)));
    g.lineTo(W, H); g.fill();
    for (let i = 0; i < 6; i++) {
      const cx = W * (0.08 + i * 0.16), cy = H * 0.6, r = H * 0.16;
      g.strokeStyle = '#ffffff'; g.lineWidth = H * 0.025;
      g.beginPath(); g.arc(cx, cy, r, Math.PI * 1.1, Math.PI * 2.05); g.stroke();
      g.beginPath(); g.arc(cx + r * 0.45, cy - r * 0.15, r * 0.5, Math.PI * 1.2, Math.PI * 2.2); g.stroke();
      g.fillStyle = '#ffffff';
      for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(cx + r * (0.6 + k * 0.12), cy - r * (0.9 - k * 0.1), H * 0.008, 0, 7); g.fill(); }
    }
  });
  // Bone Zone: rows of little skulls and crossed bones
  D('skulls', (g, W, H, base, acc) => {
    const c = dark(acc), s = H * 0.07;
    for (let row = 0; row < 4; row++) for (let i = 0; i < 12; i++) {
      const x = W * (i + (row % 2) * 0.5) / 12 + s, y = H * (0.25 + row * 0.19);
      g.fillStyle = c;
      if ((i + row) % 2) {
        g.beginPath(); g.arc(x, y, s * 0.5, Math.PI, 0); g.lineTo(x + s * 0.5, y + s * 0.25); g.lineTo(x + s * 0.32, y + s * 0.55); g.lineTo(x - s * 0.32, y + s * 0.55); g.lineTo(x - s * 0.5, y + s * 0.25); g.fill();
        g.fillStyle = base; g.beginPath(); g.arc(x - s * 0.2, y + s * 0.05, s * 0.13, 0, 7); g.arc(x + s * 0.2, y + s * 0.05, s * 0.13, 0, 7); g.fill();
      } else {
        g.lineWidth = s * 0.16; g.strokeStyle = c; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - s * 0.5, y - s * 0.3); g.lineTo(x + s * 0.5, y + s * 0.4); g.moveTo(x + s * 0.5, y - s * 0.3); g.lineTo(x - s * 0.5, y + s * 0.4); g.stroke();
      }
    }
  });
  // Digital Camo: square pixels in three shades
  D('digicamo', (g, W, H, base, acc) => {
    const rnd = U.rng(77), px = Math.max(3, W / 96), cols = [U.shade(base, -0.35), U.shade(base, 0.25), dark(acc)];
    for (let i = 0; i < 160; i++) {
      const cx = rnd() * W, cy = rnd() * H, n = 3 + Math.floor(rnd() * 8);
      g.fillStyle = cols[i % 3];
      for (let k = 0; k < n; k++) g.fillRect(Math.floor((cx + (rnd() - 0.5) * px * 6) / px) * px, Math.floor((cy + (rnd() - 0.5) * px * 4) / px) * px, px * (1 + Math.floor(rnd() * 2)), px);
    }
  });
  // Shattered: cracks running out from an impact by the front wheel, a few shards knocked loose
  D('shattered', (g, W, H, base, acc) => {
    const rnd = U.rng(13), cx = W * 0.82, cy = H * 0.62, c = dark(acc);
    g.strokeStyle = c; g.lineWidth = Math.max(1.5, W / 400);
    const ends = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.28 + rnd() * 0.3; let x = cx, y = cy;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += Math.cos(a + (rnd() - 0.5) * 0.5) * W * 0.06; y += Math.sin(a + (rnd() - 0.5) * 0.5) * H * 0.12; g.lineTo(x, y); }
      g.stroke(); ends.push([x, y]);
    }
    for (let r = 1; r <= 3; r++) { g.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * 6.28; g.lineTo(cx + Math.cos(a) * W * 0.05 * r * (0.8 + rnd() * 0.4), cy + Math.sin(a) * H * 0.1 * r * (0.8 + rnd() * 0.4)); } g.stroke(); }
    g.fillStyle = U.hexA(c, 0.6);
    for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = 0.05 + rnd() * 0.15; g.beginPath(); g.moveTo(cx + Math.cos(a) * W * d, cy + Math.sin(a) * H * d * 2); g.lineTo(cx + Math.cos(a + 0.2) * W * (d + 0.04), cy + Math.sin(a + 0.2) * H * (d + 0.04) * 2); g.lineTo(cx + Math.cos(a - 0.15) * W * (d + 0.05), cy + Math.sin(a - 0.15) * H * (d + 0.05) * 2); g.fill(); }
  });
  // Speed Lines: streaks thinning toward the back, like a comic car at full tilt
  D('speedlines', (g, W, H, base, acc) => {
    const rnd = U.rng(5);
    g.fillStyle = dark(acc);
    for (let i = 0; i < 26; i++) {
      const y = H * (0.25 + rnd() * 0.68), th = H * (0.008 + rnd() * 0.02), x1 = W * (0.55 + rnd() * 0.45), len = W * (0.25 + rnd() * 0.45);
      g.beginPath(); g.moveTo(x1, y - th); g.lineTo(x1, y + th); g.lineTo(x1 - len, y); g.fill();
    }
  });
  // Barcode: a block of bars on each side with a serial under it
  D('barcode', (g, W, H, base, acc) => {
    const rnd = U.rng(42), c = dark(acc);
    for (const x0 of [W * 0.28, W * 0.62]) {
      let x = x0;
      g.fillStyle = c;
      while (x < x0 + W * 0.2) { const w = W * (0.002 + rnd() * 0.008); if (rnd() < 0.7) g.fillRect(x, H * 0.45, w, H * 0.3); x += w + W * (0.002 + rnd() * 0.005); }
      g.font = 'bold ' + Math.round(H * 0.06) + 'px monospace'; g.fillText((BL.CG ? 'PL-' : 'RL-') + Math.floor(rnd() * 9000 + 1000) + '-' + Math.floor(rnd() * 90 + 10), x0, H * 0.83);
    }
  });
  // Polka Pop: rows of dots, every other row nudged over
  D('polka', (g, W, H, base, acc) => {
    g.fillStyle = dark(acc);
    const r = H * 0.035;
    for (let row = 0; row < 7; row++) for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(W * (i + (row % 2) * 0.5) / 26, H * (0.18 + row * 0.12), r, 0, 7); g.fill(); }
  });
  // Sunburst: rays fanning back from the front corner
  D('sunburst', (g, W, H, base, acc) => {
    const cx = W * 1.02, cy = H * 0.6;
    g.fillStyle = dark(acc);
    for (let i = 0; i < 18; i++) { const a = Math.PI * 0.55 + (i / 18) * Math.PI * 0.9, a2 = a + 0.06; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * W * 1.2, cy + Math.sin(a) * W * 1.2); g.lineTo(cx + Math.cos(a2) * W * 1.2, cy + Math.sin(a2) * W * 1.2); g.fill(); }
    g.beginPath(); g.arc(cx, cy, H * 0.16, 0, 7); g.fill();
  });
  for (const [id, name, r] of [['tribal', 'Tribal Edge', 'rare'], ['leopard', 'Wild Spots', 'uncommon'], ['zebra', 'Zebra Run', 'uncommon'], ['greatwave', 'Great Wave', 'veryrare'], ['skulls', 'Bone Zone', 'rare'],
    ['digicamo', 'Digital Camo', 'uncommon'], ['shattered', 'Shattered', 'veryrare'], ['speedlines', 'Speed Lines', 'rare'], ['barcode', 'Barcode', 'uncommon'], ['polka', 'Polka Pop', 'common'], ['sunburst', 'Sunburst', 'rare']]) item('decal', id, name, r, { pattern: id });

  // ---------- boosts ----------
  const BF = BL.BoostFX;
  if (BF && BF.STYLES && BF.mk) {
    const T = BF.T, { fire, smoke, glint } = BF.mk, S = BF.STYLES;
    // Nitro Rush: a long white-blue jet with shock diamonds and fast sparks
    S.nitro = { jet: { core: '#ffffff', mid: '#7fd6ff', edge: '#1e5bff', len: 1.9, w: 0.7, bands: 0.75, scroll: 4.6, gain: 1.8, rough: 0.4 },
      emit: [fire(['#ffffff', '#bfeaff', '#5cb8ff'], '#123dff', { rate: 230, size: [0.36, 0.06], life: 0.26, speed: 13, spread: 0.06 }), glint(['#ffffff', '#9fdcff'], { rate: 50, size: [0.2, 0.02], life: 0.3, speed: 14, spread: 0.12, grav: 0 })], ribbon: { col: '#6ec6ff', w: 0.34 } };
    // Ember Trail: a short flame and glowing embers that drift up and away
    S.embers = { jet: { core: '#fff0c8', mid: '#ff8a3d', edge: '#c62800', len: 0.9, w: 0.9, rough: 1.2, scroll: 2 },
      emit: [fire(['#ffd28a', '#ff8a3d', '#e64a19'], '#7a1400', { rate: 140, size: [0.42, 0.1] }), { s: T.fire, rate: 55, size: [0.16, 0.05], life: 1.3, speed: 3, spread: 0.4, cols: ['#ffb74d', '#ff7043', '#ffd54f'], end: '#5a0d00', grav: -1.4, drag: 1.4, hi: true }], ribbon: { col: '#ff7a33', w: 0.36 } };
    // Neon Rider: hot pink into cyan with sparks of both
    S.neonrider = { jet: { core: '#ffffff', mid: '#ff3fd8', edge: '#18e0ff', len: 1.35, w: 0.8, bands: 0.4, scroll: 3.4, gain: 1.7 },
      emit: [fire(['#ffffff', '#ff7ae6', '#3fe8ff'], '#7a10ff', { rate: 190, size: [0.38, 0.08], speed: 10 }), glint(['#ff3fd8', '#18e0ff'], { rate: 60, size: [0.28, 0.03], life: 0.5, speed: 6, spread: 0.35, tw: 1 })], ribbon: { col: '#ff3fd8', w: 0.38 } };
    // Snow Flurry: a pale jet throwing off tumbling snowflakes
    S.snowflurry = { jet: { core: '#ffffff', mid: '#cfeeff', edge: '#7fb8e6', len: 0.9, w: 0.95, rough: 0.8, alpha: 0.8, scroll: 1.6 },
      emit: [{ s: T.flake, rate: 46, size: [0.3, 0.22], life: 1.2, speed: 3.5, spread: 0.35, cols: ['#ffffff', '#e3f4ff', '#bfe3ff'], grav: 1.2, drag: 1.6, spin: 3 }, smoke(['#f2f8ff', '#dfeefa'], '#a9c6de', { rate: 22, alpha: 0.22 })], ribbon: { col: '#d8efff', w: 0.32 } };
    // Sand Blaster: a gritty tan blast of dust and grains
    S.sandblast = { jet: { core: '#fff2d6', mid: '#d9b27a', edge: '#8a6232', len: 0.8, w: 1.1, rough: 1.6, solid: true, alpha: 0.75, gain: 1 },
      emit: [smoke(['#e6c99a', '#d4b07a', '#c49a62'], '#7a5a32', { rate: 60, size: [0.4, 1.6], life: 0.9, speed: 4.5, alpha: 0.45, hi: false, grav: -0.3 }), { s: T.pixel, rate: 70, size: [0.07, 0.04], life: 0.6, speed: 7, spread: 0.3, cols: ['#f3dcae', '#c79a5e'], grav: 6, drag: 0.8, rot: 'none' }], ribbon: { col: '#d4b07a', w: 0.46, solid: true } };
    // Void Walker: a dark violet flame, inky smoke and rings opening into nothing
    S.void = { jet: { core: '#b388ff', mid: '#3a0a6e', edge: '#08000f', len: 1.2, w: 1, rough: 1.3, solid: true, alpha: 0.9, gain: 1.2, scroll: 2.2 },
      emit: [smoke(['#2a0a4e', '#14052a'], '#020005', { rate: 50, size: [0.4, 1.4], life: 0.8, alpha: 0.65, hi: false }), { s: T.ring, rate: 5, size: [0.3, 1.6], life: 0.6, speed: 1, spread: 0.02, cols: ['#b388ff'], end: '#3a0a6e', drag: 2.5, rot: 'none', alpha: 0.7 }, glint(['#d1b3ff'], { rate: 22, life: 0.6 })], ribbon: { col: '#5b1fa8', w: 0.42, solid: true } };
    // Jackpot: a golden flame spilling coins that bounce away behind
    S.jackpot = { jet: { core: '#fffbe0', mid: '#ffd54f', edge: '#e0a000', len: 1.05, w: 0.85, scroll: 2.4, gain: 1.4 },
      emit: [{ s: T.coin, rate: 30, size: [0.36, 0.32], life: 1.0, speed: 4.5, spread: 0.35, cols: ['#ffe082', '#ffca28', '#ffd54f'], grav: 7, drag: 0.8, spin: 6, rot: 'none' }, glint(['#fff8c4', '#ffe082'], { rate: 50, tw: 1 }), fire(['#fff3b0', '#ffd54f'], '#b37a00', { rate: 90, hi: true })], ribbon: { col: '#ffd54f', w: 0.34 } };
    // Lucky Clover: a green flame, leaves and gold glints
    S.lucky = { jet: { core: '#efffe8', mid: '#43d65a', edge: '#0f7a2a', len: 1, w: 0.85, scroll: 2 },
      emit: [{ s: T.leaf, rate: 30, size: [0.28, 0.24], life: 1.1, speed: 3.6, spread: 0.35, cols: ['#43d65a', '#7be36b', '#2fae4a'], grav: 0.8, drag: 1.6, spin: 4, blend: 'alpha', alpha: 0.95 }, glint(['#ffe57a', '#ffffff'], { rate: 30, tw: 1 }), fire(['#c8ffb8', '#43d65a'], '#0b5a1e', { rate: 100 })], ribbon: { col: '#43d65a', w: 0.34 } };
    // Sonic Boom: a white-hot jet that throws off a shock ring now and then
    S.sonic = { jet: { core: '#ffffff', mid: '#ffe0b0', edge: '#ff8a3d', len: 1.6, w: 0.75, bands: 0.5, scroll: 4, gain: 1.7 },
      emit: [{ s: T.ring, rate: 4, size: [0.4, 2.6], life: 0.45, speed: 0.6, spread: 0.01, cols: ['#ffffff'], end: '#ffb07a', drag: 3, rot: 'none', alpha: 0.85 }, fire(['#ffffff', '#ffd9a0', '#ff9a50'], '#c43a00', { rate: 180, size: [0.36, 0.08], speed: 12 })], ribbon: { col: '#ffd0a0', w: 0.32 } };
    // Candy Cane: red and white bands and little stars
    S.candycane = { jet: { core: '#ffffff', mid: '#ff4a5a', edge: '#c80020', len: 1.1, w: 0.85, bands: 0.9, scroll: 3, gain: 1.4 },
      emit: [{ s: T.star, rate: 34, size: [0.3, 0.2], life: 0.8, speed: 4, spread: 0.32, cols: ['#ffffff', '#ff4a5a'], grav: 1, drag: 1.5, spin: 4 }, fire(['#ffffff', '#ff8a96'], '#b0001a', { rate: 110 })], ribbon: { col: '#ff4a5a', w: 0.34 } };
    // Spectral: a pale see-through jet and drifting wisps
    S.spectral = { jet: { core: '#f2fffd', mid: '#9ffff0', edge: '#3fb8c8', len: 1.15, w: 0.95, rough: 1.1, alpha: 0.55, scroll: 1.4 },
      emit: [smoke(['#d6fff8', '#a6f5ec'], '#3f8a96', { rate: 34, size: [0.4, 1.5], life: 1.2, alpha: 0.28, grav: -1 }), glint(['#ffffff', '#bfffff'], { rate: 24, life: 0.9, speed: 2, grav: -0.8, tw: 1 })], ribbon: { col: '#9ffff0', w: 0.4 } };
  }
  for (const [id, name, r, cols] of [['nitro', 'Nitro Rush', 'rare', ['#ffffff', '#7fd6ff', '#1e5bff']], ['embers', 'Ember Trail', 'uncommon', ['#ffd28a', '#ff8a3d', '#c62800']], ['neonrider', 'Neon Rider', 'veryrare', ['#ffffff', '#ff3fd8', '#18e0ff']],
    ['snowflurry', 'Snow Flurry', 'rare', ['#ffffff', '#cfeeff', '#7fb8e6']], ['sandblast', 'Sand Blaster', 'uncommon', ['#fff2d6', '#d9b27a', '#8a6232']], ['void', 'Void Walker', 'import', ['#b388ff', '#3a0a6e', '#08000f']],
    ['jackpot', 'Jackpot', 'veryrare', ['#fffbe0', '#ffd54f', '#e0a000']], ['lucky', 'Lucky Clover', 'rare', ['#efffe8', '#43d65a', '#0f7a2a']], ['sonic', 'Sonic Boom', 'import', ['#ffffff', '#ffe0b0', '#ff8a3d']],
    ['candycane', 'Candy Cane', 'uncommon', ['#ffffff', '#ff4a5a', '#c80020']], ['spectral', 'Spectral', 'veryrare', ['#f2fffd', '#9ffff0', '#3fb8c8']]]) item('boost', id, name, r, { fx: { colors: cols, flame: cols[1] } });

  // ---------- goal explosions ----------
  const FX = BL.FX, EX = FX && FX.EX;
  if (EX) {
    const BT = () => (BL.BoostFX ? BL.BoostFX.T : {});
    const at = (p, x, y, z) => new V3(p.x + x, p.y + y, p.z + z);
    // Neon Pulse: ring after ring of neon light racing out, sparks of each colour
    EX.neonpulse = (p, a, b, dir) => {
      const cols = ['#ff3fd8', '#18e0ff', '#a6ff00', '#ffe600'];
      FX.flash(p, '#ffffff', 10, 0.4);
      FX.glow(p, '#ff3fd8', 28, 22, 1.0, { core: 1, grow: [0.3, 1.3] });
      cols.forEach((c, i) => FX.after(i * 0.12, () => { FX.ring(p, c, 18 + i * 8, 0.8, i % 2 ? 'z' : 'y'); FX.burst(p, 50, { colors: [c, '#ffffff'], speed: [10, 24], size: [0.7, 0.1], life: [0.5, 1.0], drag: 1, shape: FX.S.flare }); }));
      FX.lightFlash(p, '#ff3fd8', 12, 5);
    };
    // Sandstorm: a wall of sand whirls up and blows out over the pitch
    EX.sandstorm = (p, a, b, dir) => {
      FX.flash(p, '#ffe9c0', 8, 0.4);
      FX.burst(p, 90, { colors: ['#e6c99a', '#d4b07a', '#c49a62', '#f2dcb0'], speed: [6, 18], size: [3, 7], life: [1.6, 2.8], grav: -0.6, drag: 1.2, blend: 'alpha', alpha: 0.6, shape: FX.pick(FX.S.billow), spin: 1.4, vary: 4 });
      FX.burst(p, 220, { colors: ['#f3dcae', '#c79a5e'], speed: [10, 26], size: [0.25, 0.1], life: [0.8, 1.6], grav: 3, drag: 0.8, shape: BT().pixel || 1 });
      FX.sprite(at(p, 0, 2, 0), FX.S.twirl, '#d4b07a', 26, 2.4, { spin: 0.7, grow: [0.3, 1.3], fade: 1.2, alpha: true });
      FX.ring(p, '#e6c99a', 30, 1.0, 'y');
    };
    // Bubble Pop: a cloud of bubbles that pop one after another
    EX.bubblepop = (p, a, b, dir) => {
      FX.flash(p, '#e8fbff', 8, 0.4);
      FX.burst(p, 120, { colors: ['#d9f6ff', '#a6e6ff', '#ffffff', a], speed: [5, 16], size: [0.6, 1.6], life: [1.0, 2.0], grav: -1.2, drag: 1.3, shape: BT().bubble || 1 });
      for (let i = 0; i < 6; i++) FX.after(0.4 + i * 0.15, () => FX.burst(at(p, U.rand(-6, 6), U.rand(1, 6), U.rand(-6, 6)), 18, { colors: ['#ffffff', '#bfeaff'], speed: [4, 9], size: [0.5, 0.05], life: [0.3, 0.5], shape: FX.S.flare }));
      FX.ring(p, '#a6e6ff', 22, 0.8, 'y');
      FX.glow(p, '#a6e6ff', 22, 16, 0.8, { core: 0.6 });
    };
    // Laser Show: beams sweep out of the goal in every colour
    EX.lasershow = (p, a, b, dir) => {
      const cols = ['#ff1744', '#00e676', '#2979ff', '#ffea00', '#d500f9', a];
      FX.flash(p, '#ffffff', 9, 0.4);
      for (let i = 0; i < 14; i++) FX.after(i * 0.05, () => { const c = cols[i % cols.length], ang = (i / 14) * Math.PI * 2; FX.sprite(at(p, Math.cos(ang) * 6, 3 + Math.sin(ang) * 4, 0), FX.S.streak, c, 30, 0.7, { grow: [0.4, 1.4], fade: 0.6, rot: ang }); });
      FX.burst(p, 120, { colors: cols, speed: [12, 30], size: [0.5, 0.05], life: [0.6, 1.2], drag: 0.6, shape: FX.S.flare });
      FX.ring(p, '#ffffff', 20, 0.6, 'z');
      FX.lightFlash(p, a, 12, 5);
    };
    // Paint Bomb: blobs of paint fly everywhere and splat on the floor
    EX.paintbomb = (p, a, b, dir) => {
      const cols = [a, '#ff1744', '#ffea00', '#00e676', '#2979ff', '#ff4081'];
      FX.flash(p, '#ffffff', 8, 0.4);
      FX.burst(p, 140, { colors: cols, speed: [8, 24], size: [0.9, 0.6], life: [0.8, 1.6], grav: 12, drag: 0.6, blend: 'alpha', alpha: 1, shape: FX.S.splat, spin: 3 });
      if (!(BL.App && BL.App.potato)) for (let i = 0; i < 6; i++) FX.sprite(new V3(p.x + U.rand(-10, 10), 0.08, p.z).addScaledVector(dir, 4 + U.rand(0, 10)), FX.S.splat, cols[i % cols.length], 6 + Math.random() * 6, 4, { flat: true, alpha: true, grow: [0.3, 1], fade: 0.8, rot: Math.random() * 6, peak: 0.9 });
      FX.ring(p, a, 22, 0.7, 'y');
    };
    // Tesla Coil: arcs of lightning crackle out sideways, sparks rain down
    EX.tesla = (p, a, b, dir) => {
      FX.flash(p, '#e8f4ff', 10, 0.3);
      for (let i = 0; i < 6; i++) FX.after(i * 0.08, () => { if (FX.bolt) FX.bolt(p.clone(), at(p, U.rand(-14, 14), U.rand(-1, 10), U.rand(-4, 4)).addScaledVector(dir, U.rand(2, 12)), i % 2 ? '#bfe0ff' : '#e0c8ff', 0.3); });
      FX.burst(p, 160, { colors: ['#ffffff', '#9fc4ff', '#c8a8ff'], speed: [10, 26], size: [0.6, 0.05], life: [0.4, 0.9], grav: 6, shape: FX.S.spark });
      FX.glow(p, '#9fc4ff', 24, 18, 0.7, { core: 1 });
      FX.ring(p, '#cfe0ff', 24, 0.5, 'y');
      FX.lightFlash(p, '#bfe0ff', 13, 4);
    };
    // Smoke Rings: three fat rings of smoke roll out one after another
    EX.smokerings = (p, a, b, dir) => {
      FX.flash(p, '#f0f0f0', 7, 0.3);
      for (let i = 0; i < 3; i++) FX.after(i * 0.25, () => {
        const c = at(p, 0, 1 + i * 1.5, 0);
        for (let k = 0; k < 16; k++) { const ang = (k / 16) * Math.PI * 2; FX.burst(c.clone().add(new V3(Math.cos(ang) * 2, Math.sin(ang) * 2, 0)), 2, { colors: ['#e0e0e0', '#bdbdbd', U.shade(a, 0.4)], speed: [6, 9], size: [2.5, 4.5], life: [1.4, 2.2], grav: -0.5, drag: 1.2, blend: 'alpha', alpha: 0.55, shape: FX.pick(FX.S.puff), radius: 0.2 }); }
      });
      FX.glow(p, a, 18, 12, 0.5, { core: 0.5 });
    };
    // Comet Strike: a comet streaks down from the sky into the goal and goes up in a fireball
    EX.cometstrike = (p, a, b, dir) => {
      const sky = at(p, -18, 45, 0).addScaledVector(dir, -10);
      FX.stream(0.35, (k) => { const q = sky.clone().lerp(p, k); FX.burst(q, 6, { colors: ['#ffffff', '#bfe8ff', a], speed: [1, 4], size: [1.6, 0.2], life: [0.4, 0.7], drag: 1, shape: FX.S.flare }); });
      FX.after(0.35, () => {
        FX.flash(p, '#ffffff', 13, 0.5);
        FX.burst(p, 14, { colors: ['#fff3c4', '#ffb347', '#ff5a1f'], endColor: '#6e1600', speed: [4, 12], size: [3, 7], life: [0.6, 1.1], drag: 1.5, shape: FX.pick(FX.S.boom), vary: 4, spin: 1.6 });
        FX.burst(p, 160, { colors: ['#ffffff', '#ffd54f', a], speed: [12, 30], size: [0.7, 0.1], life: [0.6, 1.2], grav: 5, shape: FX.S.spark });
        if (FX.debris) FX.debris(p, 20, { colors: ['#4a3a30', '#2a201a'], size: [0.3, 0.7], speed: [8, 20], life: 1.6, grav: 14 });
        FX.ring(p, '#ffd54f', 30, 0.8, 'y');
        FX.lightFlash(p, '#ffb347', 14, 5);
      });
    };
    // Jackpot: a fountain of gold coins and glitter, the floor lit gold
    EX.jackpot = (p, a, b, dir) => {
      FX.flash(p, '#fff8c4', 9, 0.4);
      FX.burst(p, 160, { colors: ['#ffe082', '#ffca28', '#ffd54f', '#fff3b0'], speed: [10, 24], size: [0.9, 0.7], life: [1.4, 2.4], grav: 14, drag: 0.5, up: 0.9, shape: BT().coin || FX.S.star, spin: 6 });
      FX.burst(p, 120, { colors: ['#ffffff', '#fff3b0'], speed: [6, 18], size: [0.4, 0.05], life: [0.6, 1.2], grav: 2, shape: FX.S.star });
      FX.glow(p, '#ffd54f', 26, 20, 1.0, { core: 1, grow: [0.3, 1.2] });
      FX.ring(p, '#ffd54f', 26, 0.9, 'y');
      FX.lightFlash(p, '#ffd54f', 12, 6);
    };
    // Phoenix Rise: a column of fire rises out of the goal and spreads like wings
    EX.phoenix = (p, a, b, dir) => {
      FX.flash(p, '#fff0c8', 11, 0.5);
      FX.burst(p, 200, { colors: ['#fff3c4', '#ffb347', '#ff5a1f', '#e0230a'], speed: [6, 18], size: [1.4, 0.3], life: [0.8, 1.6], grav: -9, drag: 1.0, up: 1, shape: FX.S.flame });
      for (const s of [-1, 1]) FX.after(0.25, () => FX.burst(at(p, 0, 7, 0), 90, { colors: ['#ffd28a', '#ff7a1f', '#ff3d00'], speed: [3, 9], vx: s * 16, vy: 4, size: [1.1, 0.2], life: [0.7, 1.3], grav: -1, drag: 1.2, shape: FX.S.flame }));
      FX.after(0.4, () => FX.burst(at(p, 0, 9, 0), 60, { colors: ['#ffb74d', '#ffd54f'], speed: [2, 8], size: [0.3, 0.05], life: [1.4, 2.4], grav: -1.5, drag: 1.4, shape: FX.S.spark }));
      FX.glow(p, '#ff7a1f', 30, 24, 1.2, { core: 1, grow: [0.3, 1.3] });
      FX.ring(p, '#ffb347', 26, 0.8, 'y');
      FX.lightFlash(p, '#ff7a1f', 14, 6);
    };
  }
  for (const [id, name, r, extra] of [['neonpulse', 'Neon Pulse', 'veryrare'], ['sandstorm', 'Sandstorm', 'rare'], ['bubblepop', 'Bubble Pop', 'uncommon'], ['lasershow', 'Laser Show', 'import'], ['paintbomb', 'Paint Bomb', 'rare'],
    ['tesla', 'Tesla Coil', 'import'], ['smokerings', 'Smoke Rings', 'uncommon'], ['cometstrike', 'Comet Strike', 'exotic'], ['jackpot', 'Jackpot', 'veryrare'], ['phoenix', 'Phoenix Rise', 'exotic']]) item('explosion', id, name, r, Object.assign({ fx: id }, extra || {}));
})(window.BL);
