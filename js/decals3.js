'use strict';
// Rocket League (fan remake) - the decals from the owner's garage screenshots (2026-11-29), redrawn side by side with
// each screenshot on the same car (the Fennec) from the same angle: the same colours, the same idea in the same place
// on the car, moving if the screenshot's tag says "Animated Decal". Each one is drawn here from scratch with its own
// name; none copies the game's artwork, names or logos.
//
// Where things land on a car (the decal canvas, W wide by H high): left to right runs from the back of the car to
// the front (the hood is the last 28%, the roof about 30-66%), top to bottom runs from the middle of the roof and
// hood (top edge) out over the sides to the sills (bottom edge). Both sides of the car get the same picture.
// The "decal colour" (acc) is white unless the decal is painted; the car's own colour is base.
(function (BL) {
  const U = BL.util, TAU = Math.PI * 2;
  const push = (it) => { if (!BL.ITEM_BY_ID[it.id]) { BL.ITEMS.push(it); BL.ITEM_BY_ID[it.id] = it; } };
  const item = (cat, id, name, rarity, extra) => push(Object.assign({ id: cat + '_' + id, cat, name, rarity }, extra || {}));
  const D = (BL.Models && BL.Models.registerDecal) || (() => {});
  // the moving ones scroll round the body, so they're drawn three times a width apart: whatever runs off one edge
  // comes back in on the other (each draw makes the same random numbers, so the copies match)
  // (drawn once on a bigger canvas with a margin all round, then laid down three times a width apart, so whatever ran
  // into the margin comes back in on the other side; TD2 wraps top and bottom too, for the ones that move up, down
  // and round. One drawing instead of three: cheaper on the old Chromebooks)
  const wrapCanvas = {};
  const wrapped = (both) => (fn) => (g, W, H, base, acc) => {
    const mx = Math.round(W * 0.35), my = both ? Math.round(H * 0.35) : 0, key = W + 'x' + H + (both ? 'b' : '');
    const B = wrapCanvas[key] || (wrapCanvas[key] = U.canvas(W + 2 * mx, H + 2 * my));
    B.g.setTransform(1, 0, 0, 1, 0, 0); B.g.clearRect(0, 0, W + 2 * mx, H + 2 * my);
    B.g.save(); B.g.translate(mx, my); fn(B.g, W, H, base, acc); B.g.restore();
    for (const dx of [-1, 0, 1]) for (const dy of (both ? [-1, 0, 1] : [0])) g.drawImage(B.c, dx * W - mx, dy * H - my);
  };
  const TD = (name, fn) => D(name, wrapped(false)(fn));
  const TD2 = (name, fn) => { D(name, wrapped(true)(fn)); if (BL.Models && BL.Models.MOVE2D) BL.Models.MOVE2D.add(name); };
  const WHITE = '#f5f5f5';
  const dark = (acc) => (acc === WHITE ? '#111111' : acc);
  const pick = (acc, d) => (acc === WHITE ? d : acc);
  // paint-coloured parts: the decal's paint if it has one, otherwise the car's colour
  const P = (base, acc) => (acc === WHITE ? base : acc);
  const sh = (c, k) => U.shade(c, k);
  // a closed shape from points given as fractions of the canvas
  const poly = (g, W, H, pts) => { g.beginPath(); pts.forEach(([u, v], i) => (i ? g.lineTo(u * W, v * H) : g.moveTo(u * W, v * H))); g.closePath(); };
  // an uneven blob
  const blob = (g, x, y, rx, ry, rnd, n) => {
    n = n || 10; const pts = [];
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU, f = 0.65 + rnd() * 0.55; pts.push([x + Math.cos(a) * rx * f, y + Math.sin(a) * ry * f]); }
    g.beginPath(); g.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
    for (let k = 0; k < n; k++) { const p = pts[k], q = pts[(k + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    g.closePath();
  };
  // a soft round glow
  const glowDot = (g, x, y, r, col, core) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, core || '#ffffff'); gr.addColorStop(0.25, col); gr.addColorStop(1, U.hexA(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  };
  const heart = (g, x, y, s, rot) => { g.save(); g.translate(x, y); g.rotate(rot || 0); g.beginPath(); g.moveTo(0, s * 0.3); g.bezierCurveTo(-s, -s * 0.35, -s * 0.45, -s * 1.05, 0, -s * 0.45); g.bezierCurveTo(s * 0.45, -s * 1.05, s, -s * 0.35, 0, s * 0.3); g.closePath(); g.restore(); };
  const star4 = (g, x, y, s, t) => { g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU - Math.PI / 2, r = k % 2 ? s * (t || 0.28) : s; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };
  const star5 = (g, x, y, s, t) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU - Math.PI / 2, r = k % 2 ? s * (t || 0.45) : s; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };
  // Voronoi cells (each point's patch of the canvas), the points also seen a width to each side so the cells join
  // up across the seam
  const cells = (pts, W, H) => {
    const all = pts.concat(pts.map(([x, y]) => [x - W, y]), pts.map(([x, y]) => [x + W, y]));
    return pts.map((p) => {
      let pl = [[p[0] - W, -H], [p[0] + W, -H], [p[0] + W, 2 * H], [p[0] - W, 2 * H]];
      for (const q of all) {
        if (q === p) continue;
        const dx = q[0] - p[0], dy = q[1] - p[1];
        if (dx * dx + dy * dy > H * H * 0.25) continue;
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, o = [];
        for (let i = 0; i < pl.length; i++) {
          const a = pl[i], b = pl[(i + 1) % pl.length], da = (a[0] - mx) * dx + (a[1] - my) * dy, db = (b[0] - mx) * dx + (b[1] - my) * dy;
          if (da <= 0) o.push(a);
          if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
        }
        pl = o; if (!pl.length) break;
      }
      return pl;
    });
  };

  // (measured with a labelled grid on the Fennec: x 0.1-0.5 is the roof, 0.5-0.7 the windscreen, 0.7-1 the hood with
  // the nose at the right edge; y 0 is the centre line over the roof and hood, ~0.3 the edge of the top, 0.3-0.72
  // the sides, below that the sills. Both sides of the car get the same picture, mirrored about the centre line)
  // ======================================================================= the animated ones
  // Brain Coral (Brainfog): the whole body a dense knot of fleshy folds, dark creases and pale ridges
  TD2('coralbrain', (g, W, H, base, acc) => {
    const c = P(base, acc), rnd = U.rng(71), lw = H * 0.022;
    g.fillStyle = sh(c, 0.38); g.fillRect(0, 0, W, H);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const worms = [];
    for (let i = 0; i < 300; i++) {
      let x = rnd() * W, y = rnd() * H, a = rnd() * TAU; const pts = [[x, y]];
      for (let k = 0; k < 10; k++) { a += (rnd() - 0.5) * 2.4; x += Math.cos(a) * lw * 1.5; y += Math.sin(a) * lw * 1.5; pts.push([x, y]); }
      worms.push(pts);
    }
    const path = (pts, dy) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1] + dy); for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1] + dy); g.stroke(); };
    g.strokeStyle = sh(c, -0.55); g.lineWidth = lw * 1.2; for (const w of worms) path(w, lw * 0.3);
    g.strokeStyle = sh(c, 0.0); g.lineWidth = lw * 0.85; for (const w of worms) path(w, 0);
    g.strokeStyle = U.hexA(sh(c, 0.7), 0.85); g.lineWidth = lw * 0.3; for (const w of worms) path(w, -lw * 0.22);
  });
  // Butterfly Garden (Flutterby): the body a soft pink, glittering butterflies in purple, sky blue and white
  TD2('butterflies', (g, W, H, base, acc) => {
    const rnd = U.rng(17);
    g.fillStyle = U.hexA(sh(base, 0.38), 0.75); g.fillRect(0, 0, W, H);
    const sets = [['#b23cff', '#ff4fc8', '#4a0a7a'], ['#36d4ff', '#2a62ff', '#0e2a6e'], ['#ffffff', '#ffc2ea', '#8a4a8a'], ['#d062ff', '#6a3cff', '#2c0a5e']];
    for (let i = 0; i < 40; i++) {
      const x = W * (0.06 + rnd() * 0.9), y = H * (0.03 + rnd() * 0.9), s = H * (0.05 + rnd() * 0.07), [c1, c2, vein] = sets[i % sets.length];
      g.save(); g.translate(x, y); g.rotate((rnd() - 0.5) * 1.8);
      for (const sx of [-1, 1]) {
        for (const [ox, oy, rx, ry, rot] of [[0.55, -0.3, 0.6, 0.45, 0.55], [0.4, 0.38, 0.38, 0.3, -0.45]]) {
          const gr = g.createLinearGradient(0, -s, sx * s, s); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
          g.fillStyle = gr; g.beginPath(); g.ellipse(sx * s * ox, s * oy, s * rx, s * ry, sx * rot, 0, TAU); g.fill();
          g.strokeStyle = '#ffffff'; g.lineWidth = s * 0.06; g.stroke();
        }
        g.strokeStyle = vein; g.lineWidth = s * 0.045;
        for (const a of [-0.9, -0.45, -0.05, 0.35]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(sx * Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.75); g.stroke(); }
      }
      g.fillStyle = '#1a1020'; g.beginPath(); g.ellipse(0, 0, s * 0.07, s * 0.5, 0, 0, TAU); g.fill();
      g.restore();
    }
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 60; i++) { star4(g, rnd() * W, rnd() * H, H * (0.004 + rnd() * 0.008)); g.fill(); }
  });
  // Hearts & Crowns (Full Hearted): a black body scattered with silver heart outlines, little crowns and stars
  // (its own pattern: 'heartthrob' is the older Heart Throb decal, js/decals2.js)
  TD2('heartscrowns', (g, W, H, base, acc) => {
    const rnd = U.rng(21), sil = pick(acc, '#d6d6dc');
    g.fillStyle = 'rgba(16,16,18,0.96)'; g.fillRect(0, 0, W, H);
    // silver icons on a loose grid so they never pile up: hearts (outline and solid), crowns, sparkles, stars
    const cols = 11, rows = 5;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = W * (i + 0.2 + rnd() * 0.6) / cols, y = H * (j + 0.25 + rnd() * 0.5) / rows, s = H * (0.065 + rnd() * 0.03), k = (i * 3 + j * 5) % 5;
      const gr = sil;
      g.fillStyle = gr; g.strokeStyle = gr; g.lineWidth = s * 0.24; g.lineJoin = 'round';
      if (k === 0) { heart(g, x, y, s, (rnd() - 0.5) * 0.5); g.stroke(); heart(g, x, y + s * 0.05, s * 0.42, 0); g.fill(); }
      else if (k === 1) { heart(g, x, y, s, (rnd() - 0.5) * 0.5); g.fill(); }
      else if (k === 2) { g.save(); g.translate(x, y); g.rotate((rnd() - 0.5) * 0.4); g.beginPath(); g.moveTo(-s, s * 0.45); g.lineTo(-s, -s * 0.35); g.lineTo(-s * 0.5, s * 0.05); g.lineTo(0, -s * 0.6); g.lineTo(s * 0.5, s * 0.05); g.lineTo(s, -s * 0.35); g.lineTo(s, s * 0.45); g.closePath(); g.fill(); g.fillRect(-s, s * 0.55, s * 2, s * 0.22); g.restore(); }
      else if (k === 3) { star4(g, x, y, s * 0.95, 0.2); g.fill(); }
      else { g.save(); g.translate(x, y); g.rotate(rnd() * TAU); star5(g, 0, 0, s * 0.6); g.fill(); g.restore(); }
    }
  });
  // Contour (Goop): a white body covered in tight wavy lines of the car's colour, like a contour map
  TD2('contour', (g, W, H, base, acc) => {
    const rnd = U.rng(55), c = base;
    g.fillStyle = U.hexA(acc === WHITE ? '#ece7e4' : acc, 0.97); g.fillRect(0, 0, W, H);
    g.strokeStyle = c; g.lineCap = 'round';
    const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
    for (let k = -2; k < 62; k++) {
      g.lineWidth = Math.max(1.2, H * (0.005 + 0.005 * (0.5 + 0.5 * Math.sin(k * 1.7))));
      g.beginPath();
      for (let x = 0; x <= W + 4; x += 4) {
        const t = x / W, y = H * (k / 58) + H * 0.022 * Math.sin(t * TAU * 2 + ph[0] + k * 0.18) + H * 0.012 * Math.sin(t * TAU * 5 + ph[1] + k * 0.1) + H * 0.005 * Math.sin(t * TAU * 13 + ph[2]);
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
  });
  // Star Speck (Hyperspace): a pitch-black body with glowing red sparks and bright white stars
  TD('starspeck', (g, W, H, base, acc) => {
    const rnd = U.rng(3), c = P(base, acc);
    g.fillStyle = 'rgba(4,4,6,0.97)'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) glowDot(g, rnd() * W, rnd() * H, H * (0.012 + rnd() * 0.022), c, sh(c, 0.55));
    for (let i = 0; i < 160; i++) { g.fillStyle = U.hexA(c, 0.5 + rnd() * 0.5); g.beginPath(); g.arc(rnd() * W, rnd() * H, H * (0.002 + rnd() * 0.004), 0, TAU); g.fill(); }
    for (let i = 0; i < 16; i++) { const x = rnd() * W, y = rnd() * H, r = H * (0.03 + rnd() * 0.025); glowDot(g, x, y, r * 1.5, '#ffffff'); g.fillStyle = '#ffffff'; star4(g, x, y, r * 1.6, 0.1); g.fill(); }
    // the edges of the body glow in the colour, like the screenshot's red rim
    g.fillStyle = U.hexA(c, 0.8); g.fillRect(0, H * 0.29, W, H * 0.02); g.fillRect(0, H * 0.7, W, H * 0.02);
  });
  // Mist Cap (Mystic Mist): thick white mist rolling over the back of the roof and dripping down, dark wisps on the hood
  TD('snowcap', (g, W, H, base, acc) => {
    const rnd = U.rng(4), c = acc === WHITE ? '#ffffff' : acc;
    // dark wisps over the hood
    g.save(); g.filter = 'blur(' + Math.max(1, Math.round(H * 0.01)) + 'px)';
    for (let i = 0; i < 26; i++) { g.strokeStyle = U.hexA(sh(base, -0.55), 0.25 + rnd() * 0.25); g.lineWidth = H * (0.01 + rnd() * 0.022); g.beginPath(); const x0 = W * (0.72 + rnd() * 0.26), y0 = H * rnd() * 0.28; g.moveTo(x0, y0); g.bezierCurveTo(x0 - W * 0.03, y0 + H * 0.05, x0 + W * 0.02, y0 + H * 0.1, x0 - W * 0.04, y0 + H * (0.12 + rnd() * 0.12)); g.stroke(); }
    g.restore();
    // a heap of white mist over the back of the roof, running down the back of the sides
    g.save(); g.filter = 'blur(' + Math.max(1, Math.round(H * 0.004)) + 'px)';
    for (let i = 0; i < 120; i++) { const x = W * (0.03 + rnd() * 0.3), y = H * (rnd() * 0.3), r = H * (0.02 + rnd() * 0.05); g.fillStyle = U.hexA(c, 0.5 + rnd() * 0.45); blob(g, x, y, r * 2, r, rnd); g.fill(); }
    g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { g.strokeStyle = U.hexA(c, 0.5 + rnd() * 0.45); g.lineWidth = H * (0.005 + rnd() * 0.012); const x = W * (0.03 + rnd() * 0.3), y = H * (0.25 + rnd() * 0.06); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + W * 0.01, y + H * 0.08, x - W * 0.005, y + H * (0.1 + rnd() * 0.22)); g.stroke(); }
    g.restore();
  });
  // Shard Camo (Mogger): angular shards in shades of the car's colour and carbon black, a white chevron badge on the hood
  TD('glitchcamo', (g, W, H, base, acc) => {
    const rnd = U.rng(77), cols = [sh(base, -0.18), sh(base, -0.45), '#121214', base, '#1c1c20', sh(base, -0.3)];
    g.fillStyle = sh(base, -0.1); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) {
      const x = rnd() * W, y = rnd() * H, s = H * (0.06 + rnd() * 0.16), a = rnd() * TAU, n = 3 + Math.floor(rnd() * 2);
      g.fillStyle = cols[i % cols.length]; g.beginPath();
      for (let k = 0; k < n; k++) { const b = a + (k / n) * TAU + (rnd() - 0.5) * 0.8, r = s * (0.5 + rnd() * 0.7); k ? g.lineTo(x + Math.cos(b) * r * 1.6, y + Math.sin(b) * r) : g.moveTo(x + Math.cos(b) * r * 1.6, y + Math.sin(b) * r); }
      g.closePath(); g.fill();
    }
    // (a fine carbon weave over all of it)
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = Math.max(1, H * 0.003);
    for (let x = -H; x < W + H; x += H * 0.014) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke(); g.beginPath(); g.moveTo(x + H, 0); g.lineTo(x, H); g.stroke(); }
    const x = W * 0.86, y = H * 0.03, s = H * 0.22;
    g.save(); g.translate(x, y); g.rotate(-Math.PI / 2);
    const cv = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(-s * k, -s * 0.5 * k); g.lineTo(0, s * 0.35 * k); g.lineTo(s * k, -s * 0.5 * k); g.lineTo(s * k, 0); g.lineTo(0, s * 0.85 * k); g.lineTo(-s * k, 0); g.closePath(); g.fill(); };
    cv(1, '#121214'); cv(0.86, '#ffffff'); cv(0.62, '#121214'); cv(0.48, '#ffffff');
    g.restore();
  });
  // Cell Net (Neural Network): a web of glowing white cell walls over darker paint
  TD2('neuralweb', (g, W, H, base, acc) => {
    const rnd = U.rng(91), c = acc === WHITE ? '#ffffff' : acc, pts = [];
    g.fillStyle = U.hexA(sh(base, -0.3), 0.35); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 64; i++) pts.push([rnd() * W, rnd() * H]);
    const cs = cells(pts, W, H);
    g.lineJoin = 'round';
    g.save(); g.shadowColor = c; g.shadowBlur = H * 0.008; g.strokeStyle = c; g.lineWidth = Math.max(1.2, H * 0.0045);
    for (const pl of cs) { if (pl.length < 3) continue; g.beginPath(); pl.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); }
    g.restore();
  });
  // Blade Strike (Sidestrike): dark red with white and bright red blades slashed across the sides and an X
  TD('anglecut', (g, W, H, base, acc) => {
    const rnd = U.rng(29), c = acc === WHITE ? '#ffffff' : acc;
    g.fillStyle = U.hexA(sh(base, -0.42), 0.92); g.fillRect(0, 0, W, H);
    const slash = (u, v, len, wid, ang, col) => { g.save(); g.translate(u * W, v * H); g.rotate(ang); g.fillStyle = col; g.beginPath(); g.moveTo(-len / 2, -wid / 2); g.lineTo(len / 2, -wid * 0.1); g.lineTo(len / 2, wid * 0.1); g.lineTo(-len / 2, wid / 2); g.closePath(); g.fill(); g.restore(); };
    for (let i = 0; i < 16; i++) slash(rnd(), 0.2 + rnd() * 0.65, H * (0.3 + rnd() * 0.5), H * (0.04 + rnd() * 0.07), -0.9 + rnd() * 0.5, i % 3 ? c : sh(base, 0.15));
    for (const a of [0.8, -0.8]) slash(0.2, 0.5, H * 0.6, H * 0.08, a, c);
    for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? sh(base, 0.15) : c; poly(g, W, H, [[0.76 + i * 0.07, 0.02], [0.82 + i * 0.07, 0.15], [0.76 + i * 0.07, 0.3], [0.79 + i * 0.07, 0.3], [0.85 + i * 0.07, 0.15], [0.79 + i * 0.07, 0.02]]); g.fill(); }
  });
  // Sinew: a black body with ribbons of the car's colour winding over it, fibres running along them
  TD2('tendon', (g, W, H, base, acc) => {
    const rnd = U.rng(28), c = P(base, acc);
    g.fillStyle = 'rgba(12,12,14,0.95)'; g.fillRect(0, 0, W, H);
    g.lineCap = 'round';
    for (let b = 0; b < 8; b++) {
      const x0 = W * (0.05 + rnd() * 0.9), y0 = H * (0.05 + rnd() * 0.85), x3 = x0 + W * (0.2 + rnd() * 0.25), y3 = H * (0.05 + rnd() * 0.85), w = H * (0.025 + rnd() * 0.04);
      const x1 = x0 + W * 0.1, y1 = y0 + (rnd() - 0.5) * H * 0.6, x2 = x3 - W * 0.1, y2 = y3 + (rnd() - 0.5) * H * 0.6;
      const curve = (o) => { g.beginPath(); g.moveTo(x0, y0 + o); g.bezierCurveTo(x1, y1 + o, x2, y2 + o, x3, y3 + o); g.stroke(); };
      g.strokeStyle = sh(c, -0.35); g.lineWidth = w * 1.2; curve(0);
      g.strokeStyle = c; g.lineWidth = w; curve(0);
      for (let k = -2; k <= 2; k++) { g.strokeStyle = k % 2 ? U.hexA(sh(c, -0.45), 0.55) : U.hexA(sh(c, 0.4), 0.5); g.lineWidth = Math.max(1, w * 0.07); curve(k * w * 0.17); }
    }
    // (and the edges of the hood and the pillars picked out in the car's colour)
    g.fillStyle = c; poly(g, W, H, [[0.7, 0.24], [1, 0.26], [1, 0.32], [0.7, 0.3]]); g.fill(); poly(g, W, H, [[0.62, 0.1], [0.68, 0.1], [0.72, 0.3], [0.66, 0.3]]); g.fill();
  });
  // Tiger Flow (Tiger Torrent): thin wavy white tiger stripes all over, down the sides and along the hood
  TD2('tigerrush', (g, W, H, base, acc) => {
    const rnd = U.rng(14), c = acc === WHITE ? '#ffffff' : acc;
    g.fillStyle = c;
    // (down the sides; over the hood they start lower, so the hood keeps its own stripes)
    for (let i = 0; i < 44; i++) {
      const x = (i / 44) * W + rnd() * W * 0.01, top = H * ((x > W * 0.7 ? 0.46 : 0.1) + rnd() * (x > W * 0.7 ? 0.08 : 0.18)), bot = H * (0.75 + rnd() * 0.24), w = W * (0.004 + rnd() * 0.005), wob = W * 0.012;
      g.beginPath(); g.moveTo(x, top);
      for (let k = 1; k <= 8; k++) { const t = k / 8; g.lineTo(x + Math.sin(t * 5 + i) * wob + w * (1 - t * 0.7), top + (bot - top) * t); }
      for (let k = 8; k >= 0; k--) { const t = k / 8; g.lineTo(x + Math.sin(t * 5 + i) * wob - w * (1 - t * 0.7), top + (bot - top) * t); }
      g.closePath(); g.fill();
    }
    // (on the hood they run back from the nose, fanning out a little)
    for (let i = 0; i < 6; i++) {
      const y0 = H * (0.02 + i * 0.045), x0 = W * 0.995, x1 = W * (0.74 + rnd() * 0.05), y1 = y0 + H * (0.02 + i * 0.01), w = H * (0.008 + rnd() * 0.005);
      g.beginPath(); g.moveTo(x0, y0 - w); g.quadraticCurveTo((x0 + x1) / 2, y0 + H * 0.02, x1, y1); g.quadraticCurveTo((x0 + x1) / 2, y0 + H * 0.02 + w * 2, x0, y0 + w); g.closePath(); g.fill();
    }
  });
  // Fever Swirl (Tripped Up): a white body with molten swirls of red, orange and yellow, glowing at their cores
  TD2('tripout', (g, W, H, base, acc) => {
    const rnd = U.rng(51);
    g.fillStyle = acc === WHITE ? '#fbf6f0' : acc; g.fillRect(0, 0, W, H);
    g.lineCap = 'round';
    g.save(); g.filter = 'blur(' + Math.max(1, Math.round(H * 0.004)) + 'px)';
    for (let i = 0; i < 22; i++) {
      const x0 = rnd() * W, y0 = rnd() * H, x3 = x0 + W * (0.12 + rnd() * 0.2), y3 = rnd() * H, x1 = x0 + W * 0.08, y1 = y0 + (rnd() - 0.5) * H, x2 = x3 - W * 0.08, y2 = y3 + (rnd() - 0.5) * H, w = H * (0.08 + rnd() * 0.08);
      for (const [col, k] of [['#a80c18', 1], ['#e8202a', 0.8], ['#ff6a1a', 0.55], ['#ffb81a', 0.32], ['#fff2a8', 0.12]]) { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x1, y1, x2, y2, x3, y3); g.stroke(); }
    }
    g.restore();
  });
  // Pale Fade (Vistatic): the front of the car fades to a pale pearl that melts into the car's colour toward the back
  TD('glarestrike', (g, W, H, base, acc) => {
    const c = acc === WHITE ? '#f7e9e4' : acc;
    // pale pearl over the front (the hood is the right-hand end; the nose wraps round to the left edge), fading back
    // into the car's colour along the sides
    const gr = g.createLinearGradient(W * 0.36, 0, W * 0.74, 0);
    gr.addColorStop(0, U.hexA(c, 0)); gr.addColorStop(0.6, U.hexA(c, 0.8)); gr.addColorStop(1, U.hexA(c, 0.97));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = U.hexA(c, 0.97); g.fillRect(W * 0.74, 0, W * 0.26, H);
    const g2 = g.createLinearGradient(0, 0, W * 0.09, 0); g2.addColorStop(0, U.hexA(c, 0.97)); g2.addColorStop(1, U.hexA(c, 0));
    g.fillStyle = g2; g.fillRect(0, H * 0.25, W * 0.09, H * 0.75);
    for (let i = 0; i < 4; i++) { const x = W * (0.42 + i * 0.13), gw = W * 0.05, s2 = g.createLinearGradient(x - gw, 0, x + gw, 0); s2.addColorStop(0, 'rgba(255,255,255,0)'); s2.addColorStop(0.5, 'rgba(255,255,255,0.3)'); s2.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s2; g.beginPath(); g.moveTo(x - gw, H); g.lineTo(x + gw * 0.2, 0); g.lineTo(x + gw * 1.6, 0); g.lineTo(x + gw, H); g.closePath(); g.fill(); }
  });
  // Cyber Slash (20XX): fine diagonal hatching over the car's colour, long teal blades cut across the hood and sides
  TD2('cyberslash', (g, W, H, base, acc) => {
    const rnd = U.rng(20), t1 = pick(acc, '#1fb3a0'), t2 = sh(t1, -0.4);
    const slash = (u, v, len, wid, ang) => { g.save(); g.translate(u * W, v * H); g.rotate(ang); const gr = g.createLinearGradient(-len / 2, 0, len / 2, 0); gr.addColorStop(0, t2); gr.addColorStop(1, t1); g.fillStyle = gr; g.beginPath(); g.moveTo(-len / 2, wid / 2); g.lineTo(-len / 2 + wid, -wid / 2); g.lineTo(len / 2, -wid / 2); g.lineTo(len / 2 - wid, wid / 2); g.closePath(); g.fill(); g.restore(); };
    // teal over the front of the sides and the nose, long blades over the hood and roof, a scratched hatching over it all
    g.fillStyle = U.hexA(t2, 0.9); poly(g, W, H, [[0.86, 0.3], [1, 0.3], [1, 0.75], [0.8, 0.75]]); g.fill();
    for (let i = 0; i < 12; i++) slash(0.45 + rnd() * 0.55, 0.03 + rnd() * 0.3, H * (0.25 + rnd() * 0.35), H * (0.012 + rnd() * 0.02), -0.32 + rnd() * 0.12);
    for (let i = 0; i < 6; i++) slash(0.1 + rnd() * 0.8, 0.35 + rnd() * 0.3, H * (0.2 + rnd() * 0.3), H * (0.01 + rnd() * 0.015), -0.5 + rnd() * 0.2);
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = Math.max(1, H * 0.003);
    for (let x = -H; x < W + H; x += H * 0.011) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + H * 0.6, 0); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.08)'; for (let x = -H; x < W + H; x += H * 0.033) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + H * 0.6, 0); g.stroke(); }
  });
  // Liquid Marble (Aquariel): a glossy white body with flowing marbled veins of the car's colour and wet highlights
  TD2('liquidmarble', (g, W, H, base, acc) => {
    const rnd = U.rng(5), pale = U.shade(base, 0.42);
    // a pale wash of the car's colour, marbled with deeper veins and glossy white streams
    g.fillStyle = acc === WHITE ? pale : acc; g.fillRect(0, 0, W, H);
    g.lineCap = 'round';
    g.save(); g.filter = 'blur(' + Math.max(1, Math.round(H * 0.006)) + 'px)';
    for (let k = 0; k < 34; k++) {
      const y0 = rnd() * H, a1 = H * (0.03 + rnd() * 0.08), p1 = rnd() * 6, f = 1 + Math.floor(rnd() * 3), white = k % 3 === 0;
      g.strokeStyle = white ? U.hexA('#ffffff', 0.85) : U.hexA(sh(base, (rnd() - 0.6) * 0.5), 0.45 + rnd() * 0.45); g.lineWidth = H * (white ? 0.01 + rnd() * 0.02 : 0.008 + rnd() * 0.04);
      g.beginPath(); for (let x = 0; x <= W + 6; x += 6) { const y = y0 + a1 * Math.sin((x / W) * TAU * f + p1) + H * 0.02 * Math.sin((x / W) * TAU * 4 + k); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    }
    g.restore();
  });
  // Chrome Streak (Demo Disc): bright silver with streaks of pink and violet light racing along the body
  TD2('chromestreak', (g, W, H, base, acc) => {
    const rnd = U.rng(9), c1 = pick(acc, '#ff4f6a'), c2 = '#ff8ad0';
    g.fillStyle = '#6c6c76'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,0.28)' : 'rgba(40,40,50,0.22)'; g.fillRect(0, H * (k / 12), W, H * (0.02 + rnd() * 0.05)); }
    g.save(); g.filter = 'blur(' + Math.max(1, Math.round(H * 0.008)) + 'px)';
    for (let k = 0; k < 40; k++) { const y = rnd() * H, h = H * (0.015 + rnd() * 0.06), x = W * (rnd() - 0.15), len = W * (0.2 + rnd() * 0.3); const st = g.createLinearGradient(x, 0, x + len, 0); const col = k % 3 ? c1 : c2; st.addColorStop(0, U.hexA(col, 0)); st.addColorStop(0.5, U.hexA(col, 1)); st.addColorStop(1, U.hexA(col, 0)); g.fillStyle = st; g.fillRect(x, y, len, h); }
    g.restore();
    for (let k = 0; k < 10; k++) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(rnd() * W, rnd() * H, W * (0.1 + rnd() * 0.2), Math.max(1, H * 0.006)); }
  });
  // Fire Lanes (Flame-Lane): two wide stripes over the hood and roof, flames and smoke burning inside them
  TD('firelanes', (g, W, H, base, acc) => {
    const rnd = U.rng(13), c = pick(acc, '#8a2be2'), v0 = 0.05, v1 = 0.17;
    // two wide stripes down the hood and over the roof (one each side of the centre line), flames burning inside
    g.fillStyle = c; g.fillRect(0, H * v0, W, H * (v1 - v0));
    g.fillRect(W * 0.94, H * v0, W * 0.06, H * 0.62);
    g.save(); g.beginPath(); g.rect(0, H * v0, W, H * (v1 - v0)); g.rect(W * 0.94, H * v0, W * 0.06, H * 0.62); g.clip();
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W * 1.05, y = H * (v0 + 0.015 + rnd() * (v1 - v0 - 0.03)), len = W * (0.05 + rnd() * 0.08), h = H * (0.018 + rnd() * 0.025);
      g.fillStyle = i % 3 ? U.hexA('#ffb8de', 0.9) : '#ffffff'; g.beginPath(); g.moveTo(x, y - h * 0.2);
      g.bezierCurveTo(x - len * 0.3, y - h * 1.4, x - len * 0.7, y - h * 0.6, x - len, y - h * 0.9); g.bezierCurveTo(x - len * 0.6, y + h * 0.2, x - len * 0.3, y + h * 0.9, x, y + h * 0.4); g.closePath(); g.fill();
    }
    g.restore();
  });
  // Splatter Camo (Show-Cal): a black body dry-brushed with rough patches of white and the car's colour, flecks of teal
  TD2('splattercamo', (g, W, H, base, acc) => {
    const rnd = U.rng(28), c = acc === WHITE ? '#f4f2ee' : acc;
    g.fillStyle = 'rgba(16,16,18,0.96)'; g.fillRect(0, 0, W, H);
    // big dry-brushed patches: torn horizontal strokes of white and the car's colour
    for (let i = 0; i < 16; i++) {
      const x = rnd() * W, y = H * (0.08 + rnd() * 0.85), w = W * (0.08 + rnd() * 0.14), h = H * (0.1 + rnd() * 0.18), col = i % 3 === 1 ? c : base;
      for (let k = 0; k < 46; k++) { const yy = y + (rnd() - 0.5) * h, xx = x + (rnd() - 0.5) * w * 0.4, len = w * (0.4 + rnd() * 0.6); g.fillStyle = U.hexA(col, 0.65 + rnd() * 0.35); g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + len, yy + (rnd() - 0.5) * H * 0.02); g.lineTo(xx + len * 0.9, yy + H * (0.01 + rnd() * 0.02)); g.lineTo(xx + len * 0.05, yy + H * (0.012 + rnd() * 0.02)); g.closePath(); g.fill(); }
    }
    for (let i = 0; i < 24; i++) { g.fillStyle = '#2fc6b0'; g.fillRect(rnd() * W, rnd() * H, H * (0.02 + rnd() * 0.05), H * (0.008 + rnd() * 0.01)); }
  });
  // Tech Panel (Vextor): a white body with panels of the car's colour, traced with thin parallel lines
  TD('techpanel', (g, W, H, base, acc) => {
    const c = acc === WHITE ? '#f6f4f2' : acc, p = base;
    g.fillStyle = c; g.fillRect(0, 0, W, H);
    g.fillStyle = p;
    poly(g, W, H, [[0.72, 0], [1, 0], [1, 0.24], [0.76, 0.26]]); g.fill();
    poly(g, W, H, [[0.05, 0.56], [0.92, 0.5], [0.95, 0.64], [0.08, 0.72]]); g.fill();
    poly(g, W, H, [[0.04, 0.14], [0.27, 0.14], [0.2, 0.46], [0.04, 0.48]]); g.fill();
    poly(g, W, H, [[0.3, 0], [0.66, 0], [0.64, 0.08], [0.32, 0.08]]); g.fill();
    g.strokeStyle = sh(base, -0.15); g.lineWidth = Math.max(1.5, H * 0.007);
    for (const o of [0, 0.025]) {
      g.beginPath(); g.moveTo(W * 0.04, H * (0.79 + o)); g.lineTo(W * 0.96, H * (0.73 + o)); g.stroke();
      g.beginPath(); g.moveTo(W * 0.7, H * (0.2 + o)); g.lineTo(W * 0.98, H * (0.18 + o)); g.stroke();
      g.beginPath(); g.moveTo(W * (0.29 + o), H * 0.12); g.lineTo(W * (0.22 + o), H * 0.5); g.stroke();
    }
  });
  // Smoke Swirl (Borealis): soft swirls of white and near-black smoke drifting over the car's colour
  TD2('smokeswirl', (g, W, H, base, acc) => {
    const rnd = U.rng(6), c = acc === WHITE ? '#ffffff' : acc;
    g.save(); g.filter = 'blur(' + Math.max(1, Math.round(H * 0.02)) + 'px)'; g.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const x0 = rnd() * W, y0 = rnd() * H, x3 = x0 + W * (0.15 + rnd() * 0.2), y3 = rnd() * H;
      g.strokeStyle = U.hexA(i % 2 ? c : '#160808', 0.55 + rnd() * 0.35); g.lineWidth = H * (0.04 + rnd() * 0.08);
      g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 + W * 0.1, y0 + (rnd() - 0.5) * H, x3 - W * 0.1, y3 + (rnd() - 0.5) * H, x3, y3); g.stroke();
    }
    g.restore();
  });

  // Vortex: spiral arms of the decal colour wheeling round the door, faster the faster you go
  TD2('vortex', (g, W, H, base, acc) => {
    const c = acc === WHITE ? '#ffffff' : acc, cx = W * 0.5, cy = H * 0.55;
    g.fillStyle = U.hexA(sh(base, -0.45), 0.9); g.fillRect(0, 0, W, H);
    for (let k = 0; k < 6; k++) {
      g.fillStyle = k % 2 ? U.hexA(c, 0.85) : U.hexA(sh(base, 0.35), 0.8); g.beginPath();
      for (let t = 0; t <= 1.001; t += 0.02) { const a = k * (TAU / 6) + t * 5.2, r = H * (0.03 + 0.62 * t); g.lineTo(cx + Math.cos(a) * r * 2, cy + Math.sin(a) * r); }
      for (let t = 1; t >= -0.001; t -= 0.02) { const a = k * (TAU / 6) + t * 5.2 + 0.32 * (0.3 + t), r = H * (0.03 + 0.62 * t); g.lineTo(cx + Math.cos(a) * r * 2, cy + Math.sin(a) * r); }
      g.closePath(); g.fill();
    }
    glowDot(g, cx, cy, H * 0.08, c);
  });
  // Hypno Rings: rings round the door in the decal colour and the paint's, breathing in and out
  TD2('hypnorings', (g, W, H, base, acc) => {
    const c = acc === WHITE ? '#ffffff' : acc, cx = W * 0.5, cy = H * 0.55;
    g.fillStyle = '#121216'; g.fillRect(0, 0, W, H);
    for (let k = 14; k >= 1; k--) { g.fillStyle = k % 2 ? c : sh(base, 0.1); g.beginPath(); g.ellipse(cx, cy, H * 0.075 * k * 2, H * 0.075 * k, 0, 0, TAU); g.fill(); }
  });

  // ======================================================================= the plain ones
  // Half Split (Half-Fit): black at the back, white at the front, a red split and a red stripe down the middle, a big 7
  D('splitshift', (g, W, H, base, acc) => {
    const wh = acc === WHITE ? '#f2f2f4' : acc, red = '#e01e26';
    g.fillStyle = '#16161a'; poly(g, W, H, [[0, 0], [0.5, 0], [0.42, 1], [0, 1]]); g.fill();
    g.fillStyle = wh; poly(g, W, H, [[0.5, 0], [1, 0], [1, 1], [0.42, 1]]); g.fill();
    g.fillStyle = red; poly(g, W, H, [[0.495, 0], [0.512, 0], [0.432, 1], [0.415, 1]]); g.fill();
    // a red stripe right down the middle of the roof and hood
    g.fillRect(0, 0, W, H * 0.022);
    // a big number across the middle of the hood: drawn on its side with its middle on the centre line, so the two
    // mirrored halves make the whole figure (an 8 reads the same both ways)
    g.save(); g.translate(W * 0.86, 0); g.rotate(-Math.PI / 2); g.scale(1.9, 1);
    g.font = '900 ' + Math.round(H * 0.44) + 'px Arial Black, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = H * 0.03; g.strokeStyle = '#16161a'; g.strokeText('8', 0, 0); g.fillStyle = red; g.fillText('8', 0, 0);
    g.restore();
  });
  // Neon Outline (Outer Shine): a black body with yellow and cyan lines tracing its edges
  D('glowedge', (g, W, H, base, acc) => {
    const c1 = pick(acc, '#f2ff3c'), c2 = '#3ff4ff';
    g.fillStyle = 'rgba(20,20,22,0.95)'; g.fillRect(0, 0, W, H);
    const paths = [[[0.965, 0], [0.965, 0.18], [0.92, 0.26]], [[0.79, 0], [0.79, 0.1], [0.75, 0.18]],
      [[0.99, 0.3], [0.7, 0.3], [0.66, 0.14], [0.3, 0.12], [0.22, 0.42], [0.04, 0.46]], [[0.98, 0.64], [0.04, 0.64]]];
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const [col, off, lw, blur] of [[c2, 0.016, 0.02, 0.016], [c1, 0, 0.014, 0.016], ['#ffffff', 0, 0.004, 0]]) {
      g.save(); g.shadowColor = col; g.shadowBlur = H * blur; g.strokeStyle = col; g.lineWidth = H * lw;
      for (const p of paths) { g.beginPath(); p.forEach(([u, v], i) => (i ? g.lineTo(u * W - off * W * 0.4, (v + off) * H) : g.moveTo(u * W - off * W * 0.4, (v + off) * H))); g.stroke(); }
      g.restore();
    }
  });
  // Hazard Rust (Radioactive): grimy rust and toxic green, a radiation sign on the hood
  const trefoil = (g, x, y, s, col, bg) => {
    g.fillStyle = bg; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.fillStyle = col;
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; g.beginPath(); g.moveTo(x, y); g.arc(x, y, s * 0.85, a - 0.52, a + 0.52); g.closePath(); g.fill(); }
    g.fillStyle = bg; g.beginPath(); g.arc(x, y, s * 0.24, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, s * 0.15, 0, TAU); g.fill();
  };
  D('hazardcamo', (g, W, H, base, acc) => {
    const rnd = U.rng(66);
    // rust: orange-brown with darker grime
    g.fillStyle = '#93431a'; g.fillRect(0, 0, W, H);
    g.save(); g.filter = 'blur(' + Math.max(1, Math.round(H * 0.01)) + 'px)';
    for (let i = 0; i < 70; i++) { g.fillStyle = U.hexA(['#5a2410', '#b4561e', '#3a1a0a', '#c86a24'][i % 4], 0.5 + rnd() * 0.4); blob(g, rnd() * W, rnd() * H, H * (0.04 + rnd() * 0.08), H * (0.03 + rnd() * 0.06), rnd); g.fill(); }
    g.restore();
    // toxic green patches with hard ragged edges and bright rims
    for (let i = 0; i < 38; i++) {
      const x = rnd() * W, y = rnd() * H, rx = H * (0.05 + rnd() * 0.12), ry = H * (0.04 + rnd() * 0.09);
      g.fillStyle = '#2e8a1a'; blob(g, x, y, rx * 1.08, ry * 1.08, rnd, 14); g.fill();
      g.fillStyle = '#52c42a'; blob(g, x, y, rx, ry, rnd, 14); g.fill();
      g.fillStyle = U.hexA('#a6f04a', 0.7); blob(g, x - rx * 0.2, y - ry * 0.2, rx * 0.45, ry * 0.4, rnd, 10); g.fill();
    }
    for (let i = 0; i < 1400; i++) { g.fillStyle = rnd() < 0.55 ? 'rgba(30,12,0,0.4)' : 'rgba(210,255,140,0.22)'; const s2 = H * (0.003 + rnd() * 0.006); g.fillRect(rnd() * W, rnd() * H, s2, s2); }
    trefoil(g, W * 0.9, H * 0.05, H * 0.08, '#141410', '#e8c21a');
  });
  // Sticker Swirl (Kawaiistickers): a cream body with big pastel swooshes and a few cute stickers
  D('stickerbomb', (g, W, H, base, acc) => {
    const rnd = U.rng(33);
    g.fillStyle = '#c9a56a'; g.fillRect(0, 0, W, H);
    g.lineCap = 'round';
    const cols = ['#7a3cf0', '#ff4fae', '#ffc21a', '#14b8a6', '#1a1a1a', '#ff7a1a', '#9b5cff', '#ff4fae'];
    for (let i = 0; i < 12; i++) { g.strokeStyle = cols[i % cols.length]; g.lineWidth = H * (0.06 + rnd() * 0.1); const x0 = rnd() * W, y0 = rnd() * H; g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 + W * 0.1, y0 - H * 0.5, x0 + W * 0.2, y0 + H * 0.5, x0 + W * (0.25 + rnd() * 0.15), y0 + (rnd() - 0.5) * H * 0.4); g.stroke(); }
    const outline = (fn) => { g.lineWidth = H * 0.01; g.strokeStyle = '#ffffff'; fn(); g.stroke(); g.lineWidth = H * 0.005; g.strokeStyle = '#1a1a1a'; fn(); g.stroke(); };
    for (let i = 0; i < 16; i++) {
      const x = rnd() * W, y = H * (0.1 + rnd() * 0.8), s = H * (0.05 + rnd() * 0.045), k = i % 4;
      g.save(); g.translate(x, y); g.rotate((rnd() - 0.5) * 0.8);
      if (k === 0) {
        const f = () => { g.beginPath(); g.moveTo(-s, s * 0.6); g.lineTo(-s, -s * 0.4); g.lineTo(-s * 0.7, -s); g.lineTo(-s * 0.3, -s * 0.5); g.lineTo(s * 0.3, -s * 0.5); g.lineTo(s * 0.7, -s); g.lineTo(s, -s * 0.4); g.lineTo(s, s * 0.6); g.closePath(); };
        g.fillStyle = '#ffffff'; f(); g.fill(); outline(f);
        g.strokeStyle = '#1a1a1a'; g.lineWidth = s * 0.12; g.beginPath(); g.moveTo(-s * 0.55, 0); g.lineTo(-s * 0.35, -s * 0.15); g.lineTo(-s * 0.15, 0); g.moveTo(s * 0.15, 0); g.lineTo(s * 0.35, -s * 0.15); g.lineTo(s * 0.55, 0); g.stroke();
        g.fillStyle = '#ff7a1a'; g.fillRect(-s, s * 0.35, s * 2, s * 0.25);
      } else if (k === 1) {
        g.fillStyle = '#f0e6d2'; g.fillRect(-s * 0.25, 0, s * 0.5, s * 0.7);
        const f = () => { g.beginPath(); g.arc(0, 0, s * 0.85, Math.PI, 0); g.closePath(); };
        g.fillStyle = '#ff3d6a'; f(); g.fill(); outline(f);
        g.fillStyle = '#ffffff'; for (const [a, b] of [[-0.4, -0.35], [0.3, -0.5], [0.05, -0.2]]) { g.beginPath(); g.arc(a * s, b * s, s * 0.12, 0, TAU); g.fill(); }
      } else if (k === 2) { const f = () => star5(g, 0, 0, s); g.fillStyle = '#ffd23f'; f(); g.fill(); outline(f); }
      else { const f = () => { g.beginPath(); g.arc(0, 0, s * 0.8, 0, TAU); }; g.fillStyle = '#4ee06a'; f(); g.fill(); outline(f); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(-s * 0.28, -s * 0.15, s * 0.1, 0, TAU); g.arc(s * 0.28, -s * 0.15, s * 0.1, 0, TAU); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = s * 0.08; g.beginPath(); g.arc(0, s * 0.05, s * 0.4, 0.4, 2.74); g.stroke(); }
      g.restore();
    }
  });
  // Color Sweep (Sweet Sweep): a white front, sweeping into blue then violet and red along the sides
  D('paintsweep', (g, W, H, base, acc) => {
    const rnd = U.rng(12);
    g.fillStyle = acc === WHITE ? '#f4f4f6' : acc; g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(W * 0.72, 0, 0, 0);
    gr.addColorStop(0, 'rgba(31,79,224,0)'); gr.addColorStop(0.16, '#1f4fe0'); gr.addColorStop(0.5, '#4a2fb8'); gr.addColorStop(0.8, '#b0163e'); gr.addColorStop(1, '#c8143c');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(W * 0.82, H); g.bezierCurveTo(W * 0.66, H * 0.55, W * 0.5, H * 0.18, W * 0.04, H * 0.1); g.lineTo(W * 0.04, H); g.closePath(); g.fill();
    g.lineCap = 'round';
    for (let k = 0; k < 34; k++) { g.strokeStyle = U.hexA(k % 3 ? '#1f4fe0' : '#ffffff', 0.4 + rnd() * 0.5); g.lineWidth = H * (0.005 + rnd() * 0.014); const y = H * (0.15 + rnd() * 0.8), x0 = W * (0.45 + rnd() * 0.4); g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(x0 - W * 0.2, y - H * 0.06, x0 - W * (0.35 + rnd() * 0.25), y - H * 0.1); g.stroke(); }
    for (let k = 0; k < 3; k++) { g.strokeStyle = '#1f4fe0'; g.lineWidth = H * 0.012; const y = H * (0.2 + k * 0.03); g.beginPath(); g.moveTo(W * 0.99, y); g.lineTo(W * (0.6 - k * 0.06), y + H * 0.03); g.stroke(); }
  });
  // Pinline (Nitty-Gritty): thin double pinstripes tracing the hood, the roof edge and along the sides
  D('pinline', (g, W, H, base, acc) => {
    const c = acc === WHITE ? '#ffffff' : acc;
    g.strokeStyle = c; g.lineWidth = Math.max(2, H * 0.011); g.lineJoin = 'miter';
    const paths = [[[0.985, 0.04], [0.985, 0.2], [0.93, 0.27], [0.74, 0.27], [0.72, 0.2]], [[0.97, 0.36], [0.7, 0.36], [0.64, 0.15], [0.28, 0.13], [0.2, 0.4], [0.04, 0.42]], [[0.97, 0.6], [0.45, 0.6], [0.4, 0.66], [0.04, 0.66]]];
    for (const o of [0, 0.028]) for (const p of paths) { g.beginPath(); p.forEach(([u, v], i) => (i ? g.lineTo(u * W, (v + o) * H) : g.moveTo(u * W, (v + o) * H))); g.stroke(); }
  });
  // Rear Quarter (Bluster Bar): white panels over the back quarters, cut at a sharp angle, and a white roof edge
  D('rearquarter', (g, W, H, base, acc) => {
    g.fillStyle = acc === WHITE ? '#f4f4f6' : acc;
    poly(g, W, H, [[0, 0.16], [0.3, 0.16], [0.36, 0.5], [0.3, 1], [0, 1]]); g.fill();
    poly(g, W, H, [[0, 0], [0.22, 0], [0.18, 0.06], [0, 0.06]]); g.fill();
  });
  // Hood Band (Ribbon HBF): a wide white band down the middle of the hood and white lower rear panels
  D('hoodband', (g, W, H, base, acc) => {
    g.fillStyle = acc === WHITE ? '#f4f4f6' : acc;
    // a wide band down the middle of the hood and white lower rear quarters
    poly(g, W, H, [[0.69, 0], [1, 0], [1, 0.2], [0.72, 0.18]]); g.fill();
    poly(g, W, H, [[0.02, 0.46], [0.3, 0.46], [0.26, 0.74], [0.02, 0.74]]); g.fill();
  });
  // Flame Front (Flames): the front of the car white, licked by flames of the car's colour coming from the back
  D('flamefront', (g, W, H, base, acc) => {
    const wh = acc === WHITE ? '#f4f4f6' : acc;
    g.fillStyle = wh; g.fillRect(W * 0.58, 0, W * 0.42, H * 0.8);
    // classic hot-rod flames: fat tongues of the car's colour licking forward over the white, each curling to a point
    g.fillStyle = base;
    const flame = (y, len, w, curl) => {
      const x = W * 0.57;
      g.beginPath(); g.moveTo(x, y - w);
      g.bezierCurveTo(x + len * 0.35, y - w * 1.15, x + len * 0.55, y - w * 0.2 + curl, x + len * 0.78, y - w * 0.35 + curl);
      g.quadraticCurveTo(x + len * 0.92, y - w * 0.45 + curl, x + len, y - w * 0.95 + curl);
      g.quadraticCurveTo(x + len * 0.86, y + w * 0.15 + curl, x + len * 0.62, y + w * 0.35 + curl * 0.5);
      g.bezierCurveTo(x + len * 0.4, y + w * 0.55, x + len * 0.2, y + w * 1.05, x, y + w);
      g.closePath(); g.fill();
    };
    const rnd = U.rng(8);
    for (let i = 0; i < 9; i++) { const y = H * (0.02 + i * 0.085), top = i < 4; flame(y, W * (top ? 0.24 + rnd() * 0.12 : 0.14 + rnd() * 0.1), H * (top ? 0.05 : 0.042), H * (rnd() - 0.5) * 0.04); }
  });
  // Bolt Strike (Lightning): big white lightning bolts on the hood, the sides and the roof
  D('boltstrike', (g, W, H, base, acc) => {
    g.fillStyle = acc === WHITE ? '#ffffff' : acc;
    // (a classic bolt: a slanted block, a notch, then a long point)
    const bolt = (u, v, s, a) => { g.save(); g.translate(u * W, v * H); g.rotate(a); g.beginPath(); for (const [x, y] of [[-0.2, -0.5], [0.25, -0.5], [0.05, -0.1], [0.32, -0.1], [-0.18, 0.55], [-0.02, 0.06], [-0.3, 0.06]]) g.lineTo(x * s, y * s); g.closePath(); g.fill(); g.restore(); };
    bolt(0.87, 0.22, H * 0.5, Math.PI / 2 + 0.45); bolt(0.64, 0.55, H * 0.5, 0.45); bolt(0.42, 0.08, H * 0.28, Math.PI / 2 + 0.4); bolt(0.2, 0.55, H * 0.42, 0.4);
  });
  // Twin Stripes (Stripes): two white racing stripes along the hood and roof, a thin line along the bumper
  D('twinstripes', (g, W, H, base, acc) => {
    g.fillStyle = acc === WHITE ? '#ffffff' : acc;
    g.fillRect(0, H * 0.05, W, H * 0.15);
    g.fillRect(W * 0.94, H * 0.5, W * 0.06, H * 0.03);
  });
  // Spike Burst (Edge Burst): a white body with sharp spikes of the car's colour bursting back from the nose
  D('spikeburst', (g, W, H, base, acc) => {
    const wh = acc === WHITE ? '#f4f4f6' : acc;
    // white sides, the car's colour over the top, white spikes shooting back over the hood from the nose
    g.fillStyle = wh; g.fillRect(0, 0, W, H);
    g.fillStyle = base; g.fillRect(0, 0, W, H * 0.31);
    poly(g, W, H, [[0.62, 0.31], [0.74, 0.31], [0.66, 0.44], [0.56, 0.44]]); g.fill();
    g.fillRect(W * 0.9, H * 0.62, W * 0.1, H * 0.12);
    g.fillStyle = wh;
    for (const [v, len, w] of [[0.07, 0.26, 0.016], [0.16, 0.2, 0.016], [0.25, 0.24, 0.018]]) { poly(g, W, H, [[1, v - w], [1 - len, v], [1, v + w]]); g.fill(); }
    // and a pair on the roof
    for (const v of [0.06, 0.16]) { poly(g, W, H, [[0.48, v - 0.025], [0.2, v], [0.48, v + 0.025]]); g.fill(); }
  });

  // ======================================================================= the items
  // (anim: how each one moves, see CarModel.updateDecal; react: flies past with the car's speed. The tags in the
  // screenshots: Luxury / Deluxe / Import / Black Market "Animated Decal" move, Base / Special / Luxury "Decal" don't)
  const ANIM = { heartscrowns: 'beat', slimedrip: 'flow', contour: 'flow', neuralweb: 'pulse', butterflies: 'drift', snowcap: 'drift', coralbrain: 'flow', anglecut: 'race', starspeck: 'space',
    synthgrid: 'race', tigerrush: 'race', tendon: 'flow', tripout: 'flow', glitchcamo: 'glitch', glarestrike: 'scan',
    cyberslash: 'flow', liquidmarble: 'flow', chromestreak: 'flow', firelanes: 'flow', splattercamo: 'flow', techpanel: 'scan', smokeswirl: 'flow', vortex: 'pulse', hypnorings: 'pulse' };
  const REACT = { starspeck: true };
  // (x: + streams back along the car, - forward; y: + down the sides, - up; spin and swirl turn round the door)
  const MOVE = {
    butterflies: { x: -0.05, y: -0.09, wave: 1 },       // fluttering up and forward
    heartscrowns: { y: -0.07, zoom: 0.05 },                // hearts floating up, beating
    contour: { x: 0.03, wave: 1.6 },                     // the lines rippling
    coralbrain: { swirl: 0.9, spin: 0.04 },              // the folds writhing
    neuralweb: { spin: 0.12, zoom: 0.04 },               // the net turning slowly
    tendon: { x: 0.05, wave: 1.2 },                      // the strands rippling back
    tigerrush: { x: 0.16, wave: 0.5 },                   // the stripes streaming back
    tripout: { swirl: 2.2, spin: 0.15 },                 // a hot swirl
    cyberslash: { x: 0.12, y: 0.06 },                    // the blades sliding back and down
    liquidmarble: { x: 0.04, swirl: 1.4 },               // marble swirling
    chromestreak: { x: 0.3 },                            // the light racing back
    splattercamo: { x: -0.06, y: 0.05 },                 // drifting forward and down
    smokeswirl: { spin: 0.3, swirl: 1.2 },               // smoke wheeling round
    vortex: { spin: 0.55, swirl: 0.6 },                  // spinning
    hypnorings: { zoom: 0.22, spin: 0.05 },              // breathing in and out
  };
  for (const [id, name, r] of [['heartscrowns', 'Hearts & Crowns', 'veryrare'], ['cyberslash', 'Cyber Slash', 'blackmarket'], ['liquidmarble', 'Liquid Marble', 'import'], ['chromestreak', 'Chrome Streak', 'import'], ['firelanes', 'Fire Lanes', 'import'],
    ['splattercamo', 'Splatter Camo', 'blackmarket'], ['techpanel', 'Tech Panel', 'import'], ['smokeswirl', 'Smoke Swirl', 'import'],
    ['pinline', 'Pinline', 'common'], ['rearquarter', 'Rear Quarter', 'common'], ['hoodband', 'Hood Band', 'common'], ['flamefront', 'Flame Front', 'common'], ['boltstrike', 'Bolt Strike', 'common'],
    ['twinstripes', 'Twin Stripes', 'common'], ['spikeburst', 'Spike Burst', 'rare'], ['vortex', 'Vortex', 'exotic'], ['hypnorings', 'Hypno Rings', 'import']]) item('decal', id, name, r, { pattern: id });
  // (the ones js/cosmetics3.js made take their new names and how they move from here)
  const RENAME = { coralbrain: 'Brain Coral', snowcap: 'Mist Cap', glitchcamo: 'Shard Camo', neuralweb: 'Cell Net', anglecut: 'Blade Strike', tendon: 'Sinew Strands', tigerrush: 'Tiger Flow', tripout: 'Fever Swirl', glarestrike: 'Pale Fade', splitshift: 'Half Split', glowedge: 'Neon Outline', hazardcamo: 'Hazard Rust', stickerbomb: 'Sticker Swirl', paintsweep: 'Color Sweep' };
  for (const [id, a] of Object.entries(ANIM)) { const d = BL.ITEM_BY_ID['decal_' + id]; if (d) { d.animated = true; d.anim = a; if (REACT[id]) d.react = true; if (MOVE[id]) d.move = MOVE[id]; } }
  for (const [id, n] of Object.entries(RENAME)) { const d = BL.ITEM_BY_ID['decal_' + id]; if (d) d.name = n; }
})(window.BL);
