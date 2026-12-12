'use strict';
// Rocket League (fan remake) - the last 43 older decals redrawn (2026-11-29: "rework the 43 other decals too"). With
// js/decals4.js that's every one of the original decals. Same names, so everyone who owns one gets the new look. Each
// was looked at on the Fennec and drawn again for where things really land on a car (the labelled grid):
//   x (left to right)  0 the tail ... 0.1-0.5 the roof ... 0.5-0.7 the windscreen ... 0.7-1 the hood, the nose at 1
//   y (top to bottom)  0 the centre line over the roof and hood ... ~0.3 the edge of the top ... 0.3-0.72 the sides
//                      ... the sills ... 1 underneath
// Both sides get the same picture (mirrored), so nothing that would read backwards on one of them (Season One is a
// crest with a numeral I now). Across the top the picture is mirrored over the centre line, so half a shape drawn
// from y = 0 shows as the whole shape. On the sides a canvas pixel is about 1.5 times taller than it is wide, so
// round things are drawn 1.5 times wider.
// The moving ones tile left to right (they scroll along the car). The ones with a background of their own paint it
// first, then the pattern is tiled over it (tiling the background as well would cover what wraps round the edge).
(function (BL) {
  const U = BL.util, TAU = Math.PI * 2, M = BL.Models;
  if (!M || !M.registerDecal) return;
  const D = M.registerDecal;
  const WHITE = '#f5f5f5';
  const pick = (acc, d) => (acc === WHITE ? d : acc);
  const col = (acc) => (acc === WHITE ? '#f6f6f8' : acc);
  const sh = (c, k) => U.shade(c, k), hexA = (c, a) => U.hexA(c, a);
  // the glowing ones: no dark rim round the pattern and no sheen over it (a glow with an outline looks like a sticker)
  if (M.NOFINISH) for (const n of ['neonpulse', 'pulsar', 'radar', 'hexcore', 'fireworkshow', 'spectrum', 'glitchy', 'hyperdrive', 'cyclone']) M.NOFINISH.add(n);

  const wrapCanvas = {};
  const tiled = (fn) => (g, W, H, base, acc) => {
    const mx = Math.round(W * 0.35), key = W + 'x' + H;
    const B = wrapCanvas[key] || (wrapCanvas[key] = U.canvas(W + 2 * mx, H));
    B.g.setTransform(1, 0, 0, 1, 0, 0); B.g.globalCompositeOperation = 'source-over'; B.g.globalAlpha = 1; B.g.clearRect(0, 0, W + 2 * mx, H);
    B.g.save(); B.g.translate(mx, 0); fn(B.g, W, H, base, acc); B.g.restore();
    for (const dx of [-1, 0, 1]) g.drawImage(B.c, dx * W - mx, 0);
  };
  const TD = (name, fn) => D(name, tiled(fn));
  const TDB = (name, bg, fn) => D(name, (g, W, H, base, acc) => { bg(g, W, H, base, acc); tiled(fn)(g, W, H, base, acc); });

  // ---- shapes
  const E = (g, x, y, r, k) => { g.beginPath(); g.ellipse(x, y, Math.max(0.01, r * (k || 1.5)), Math.max(0.01, r), 0, 0, TAU); };
  const path = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
  // a polyline with rounded corners (neon tubes, traces)
  const rpath = (g, pts, r) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) g.arcTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], r); const l = pts[pts.length - 1]; g.lineTo(l[0], l[1]); };
  // a lumpy closed blob (camo, paint, clouds), k: how much wider than high
  const blob = (g, x, y, r, rnd, n, k) => {
    n = n || 9; k = k || 1.5; const P = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, rr = r * (0.6 + 0.55 * rnd()); P.push([x + Math.cos(a) * rr * k, y + Math.sin(a) * rr]); }
    g.beginPath();
    for (let i = 0; i <= n; i++) { const p = P[i % n], q = P[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (i === 0) g.moveTo(mx, my); else g.quadraticCurveTo(p[0], p[1], mx, my); }
    g.closePath();
  };
  const glowDot = (g, x, y, r, c, core, k) => { g.save(); g.translate(x, y); g.scale(k || 1, 1); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, core || '#ffffff'); gr.addColorStop(0.3, c); gr.addColorStop(1, hexA(c, 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); };
  // a soft round glow (clouds, nebulae, embers), wider than high by k
  const soft = (g, x, y, r, css0, css1, k) => { g.save(); g.translate(x, y); g.scale(k || 1.5, 1); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, css0); gr.addColorStop(1, css1); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); };
  const star5 = (g, x, y, s, t, k) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? s * (t || 0.45) : s; g.lineTo(x + Math.cos(a) * r * (k || 1.5), y + Math.sin(a) * r); } g.closePath(); };
  // a neon tube: soft glow, the coloured tube, a white-hot core. build(g) lays down the path
  const neon = (g, build, c, w) => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [k, a] of [[7, 0.07], [4.2, 0.14], [2.3, 0.32]]) { g.strokeStyle = hexA(c, a); g.lineWidth = w * k; build(g); g.stroke(); }
    g.strokeStyle = c; g.lineWidth = w; build(g); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = Math.max(0.5, w * 0.3); build(g); g.stroke();
  };
  // a jagged line (cracks): midpoint displacement
  const jag = (x1, y1, x2, y2, disp, depth, rnd) => {
    let pts = [[x1, y1], [x2, y2]];
    for (let d = 0; d < depth; d++) {
      const o = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], nx = -(b[1] - a[1]), ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1, k = (rnd() - 0.5) * disp; o.push([(a[0] + b[0]) / 2 + (nx / l) * k, (a[1] + b[1]) / 2 + (ny / l) * k], b); }
      pts = o; disp *= 0.55;
    }
    return pts;
  };
  // a shape along a line of points, w(t) wide at each point (t 0..1)
  const ribbon = (g, pts, wf) => {
    const L = [], R = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ww = wf(i / (n - 1)) / 2;
      L.push([pts[i][0] - (dy / l) * ww, pts[i][1] + (dx / l) * ww]); R.push([pts[i][0] + (dy / l) * ww, pts[i][1] - (dx / l) * ww]);
    }
    g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.closePath();
  };
  const hueOf = (hex) => {
    const n = parseInt(String(hex).slice(1), 16), r = ((n >> 16) & 255) / 255, gg = ((n >> 8) & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn;
    if (d < 0.05) return null;
    const h = mx === r ? ((gg - b) / d) % 6 : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4;
    return (h * 60 + 360) % 360;
  };
  const hsl = (h, s, l, a) => 'hsla(' + (((h % 360) + 360) % 360).toFixed(1) + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')';
  // the hue a decal is built round: the decal colour, else the paint's, else the one given
  const hueFor = (base, acc, d) => { const h = acc !== WHITE ? hueOf(acc) : null; if (h != null) return h; const hb = hueOf(base); return hb != null ? hb : d; };

  // ======================================================================= the plain ones
  // Racing Stripes: twin stripes nose to tail over the roof and hood with pinstripes outside them, a stripe along the
  // lower doors kicking up over the rear wheel
  D('stripes', (g, W, H, base, acc) => {
    const c = col(acc);
    g.fillStyle = c;
    g.fillRect(0, H * 0.016, W, H * 0.062);
    g.fillRect(0, H * 0.092, W, H * 0.011);
    const side = (y0, h) => {
      g.beginPath(); g.moveTo(0, H * (y0 - 0.07)); g.bezierCurveTo(W * 0.08, H * (y0 - 0.07), W * 0.13, H * y0, W * 0.24, H * y0); g.lineTo(W, H * y0);
      g.lineTo(W, H * (y0 + h)); g.lineTo(W * 0.24, H * (y0 + h)); g.bezierCurveTo(W * 0.13, H * (y0 + h), W * 0.08, H * (y0 - 0.07 + h), 0, H * (y0 - 0.07 + h)); g.closePath(); g.fill();
    };
    side(0.6, 0.052); side(0.568, 0.013);
  });
  // Checkered: a checkered flag at the tail breaking up into loose, shrinking squares toward the nose, and a checkered
  // band down the middle of the top that does the same
  D('checker', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(12), s = H * 0.05, w = s * 1.5;
    g.fillStyle = c;
    for (let j = 0; j < 9; j++) for (let i = 0; i * w < W; i++) {
      if ((i + j) % 2) continue;
      const x = i * w, y = H * 0.31 + j * s, keep = 1.3 - (x / W) * 1.75 - Math.abs(j - 4) * 0.03;
      if (keep < 1 && rnd() > keep) continue;
      const k = keep >= 1 ? 1 : 0.5 + 0.5 * Math.max(0, keep);
      g.fillRect(x + (w * (1 - k)) / 2, y + (s * (1 - k)) / 2, w * k, s * k);
    }
    const t = H * 0.034;
    for (let j = 0; j < 3; j++) for (let i = 0; i * t < W; i++) if (!((i + j) % 2)) g.fillRect(i * t, j * t, t, t);
    g.fillRect(0, t * 3 + H * 0.008, W, H * 0.008);
  });
  // Zig Zag: a bold zigzag band along the sides with a dark line through it and thin zigzags either side, a zigzag
  // along each edge of the top
  D('zigzag', (g, W, H, base, acc) => {
    const c = col(acc), dk = sh(base, -0.55);
    const band = (y, a, th, n, fill) => {
      const p = W / n, top = [], bot = [];
      for (let i = 0; i <= n * 2; i++) { const x = (i * p) / 2, yy = H * (y + (i % 2 ? -a : a)); top.push([x, yy]); bot.push([x, yy + H * th]); }
      g.beginPath(); top.forEach(([x, yy], i) => (i ? g.lineTo(x, yy) : g.moveTo(x, yy))); for (let i = bot.length - 1; i >= 0; i--) g.lineTo(bot[i][0], bot[i][1]); g.closePath(); g.fillStyle = fill; g.fill();
    };
    band(0.465, 0.058, 0.075, 15, c);
    band(0.497, 0.058, 0.012, 15, dk);
    band(0.395, 0.058, 0.014, 15, c);
    band(0.6, 0.058, 0.014, 15, c);
    band(0.232, 0.022, 0.028, 34, c);
  });
  // Camo: woodland camo in three tones (dark paint, the decal colour, a light one) over the whole car
  D('camo', (g, W, H, base, acc) => {
    const rnd = U.rng(66);
    const tones = acc === WHITE ? [sh(base, -0.72), sh(base, -0.42), '#d2c8a6'] : [sh(base, -0.65), acc, sh(acc, 0.45)];
    for (let L = 0; L < 3; L++) {
      g.fillStyle = tones[L];
      const n = [56, 46, 24][L], r = H * [0.08, 0.066, 0.04][L];
      for (let i = 0; i < n; i++) { const x = rnd() * W, y = rnd() * H * 0.8; blob(g, x, y, r * (0.6 + rnd() * 0.8), rnd, 9, (y > H * 0.3 ? 1.5 : 1) * 1.35); g.fill(); }
    }
  });
  // Paint Splat: big splats with spikes, droplets and drips running down the sides, in two colours
  D('splatter', (g, W, H, base, acc) => {
    const c = col(acc), c2 = acc === WHITE ? '#ffcf2e' : sh(acc, 0.45), rnd = U.rng(81);
    const splat = (u, v, r, cc, k) => {
      const x = u * W, y = v * H; k = k || 1.5; g.fillStyle = cc;
      blob(g, x, y, r, rnd, 11, k); g.fill();
      const n = 9 + Math.floor(rnd() * 6);
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, l = r * (1.2 + rnd() * 1.1), w = r * (0.1 + rnd() * 0.12), ex = x + Math.cos(a) * l * k, ey = y + Math.sin(a) * l;
        g.beginPath(); g.moveTo(x + Math.cos(a + 0.28) * r * 0.65 * k, y + Math.sin(a + 0.28) * r * 0.65); g.lineTo(ex, ey); g.lineTo(x + Math.cos(a - 0.28) * r * 0.65 * k, y + Math.sin(a - 0.28) * r * 0.65); g.closePath(); g.fill();
        E(g, ex, ey, w * 1.25, k); g.fill();
      }
      for (let i = 0; i < 16; i++) { const a = rnd() * TAU, l = r * (1.4 + rnd() * 1.7); E(g, x + Math.cos(a) * l * k, y + Math.sin(a) * l, r * (0.04 + rnd() * 0.1), k); g.fill(); }
      if (v > 0.32) for (let i = 0, nd = 2 + Math.floor(rnd() * 2); i < nd; i++) {
        const dx = x + (rnd() - 0.5) * r * 1.5 * k, dw = r * (0.13 + rnd() * 0.12) * k, dl = r * (0.9 + rnd() * 1.7);
        g.fillRect(dx - dw / 2, y, dw, dl); E(g, dx, y + dl, (dw * 0.62) / k, k); g.fill();
      }
    };
    splat(0.42, 0.48, H * 0.09, c); splat(0.13, 0.43, H * 0.065, c2); splat(0.8, 0.5, H * 0.06, c); splat(0.62, 0.4, H * 0.04, c2);
    splat(0.86, 0.11, H * 0.08, c, 1); splat(0.3, 0.12, H * 0.07, c2, 1); splat(0.97, 0.22, H * 0.035, c2, 1);
  });
  // Hexed: a honeycomb that's solid at the tail and the sills and breaks up toward the nose; some cells filled, some
  // with a cell inside
  D('hex', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(9);
    const hexP = (x, y, r, k) => { for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6, px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); };
    // (cells sorted into five strengths, each drawn in one go)
    const grid = (y0, y1, R, k, fade) => {
      g.save(); g.beginPath(); g.rect(0, y0, W, y1 - y0); g.clip();
      const dx = R * 1.5 * k, dy = R * Math.sqrt(3), B = [0, 1, 2, 3, 4].map(() => ({ o: [], f: [], i: [] }));
      for (let i = 0; i * dx < W + dx; i++) for (let j = -1; j * dy < y1 - y0 + dy; j++) {
        const x = i * dx, y = y0 + j * dy + (i % 2 ? dy / 2 : 0), f = fade(x / W, y / H);
        if (f <= 0.03) continue;
        const b = B[Math.min(4, Math.floor(f * 5))], r = rnd();
        b.o.push([x, y]); if (r < f * 0.32) b.f.push([x, y]); else if (r < f * 0.5) b.i.push([x, y]);
      }
      B.forEach((b, n) => {
        const f = (n + 0.5) / 5;
        g.lineWidth = H * 0.006; g.strokeStyle = hexA(c, Math.min(1, f * 0.95)); g.beginPath(); for (const [x, y] of b.o) hexP(x, y, R * 0.94, k); g.stroke();
        g.fillStyle = hexA(c, 0.45 + f * 0.5); g.beginPath(); for (const [x, y] of b.f) hexP(x, y, R * 0.8, k); g.fill();
        g.lineWidth = H * 0.004; g.strokeStyle = hexA(c, f * 0.7); g.beginPath(); for (const [x, y] of b.i) hexP(x, y, R * 0.55, k); g.stroke();
      });
      g.restore();
    };
    grid(H * 0.3, H * 0.8, H * 0.048, 1.5, (u, v) => Math.min(1, 1.35 - u * 1.25 + (v - 0.5) * 1.2));
    grid(0, H * 0.3, H * 0.04, 1, (u) => Math.min(1, 1.3 - u * 1.15));
  });
  // Circuitry: circuit-board traces along the sides with pads, a chip on each door with its pins wired out, traces
  // running back over the hood from the nose
  D('circuit', (g, W, H, base, acc) => {
    const c = col(acc), dk = sh(base, -0.55), rnd = U.rng(27), lw = H * 0.0075, lane = H * 0.03;
    g.lineCap = 'round'; g.lineJoin = 'round';
    const pad = (x, y, r, k) => { g.fillStyle = c; E(g, x, y, r, k); g.fill(); g.fillStyle = dk; E(g, x, y, r * 0.42, k); g.fill(); };
    const trace = (x, lanes, len, y0, k) => {
      let li = lanes, xx = x; const pts = [[xx, y0 + li * lane]], end = x + len;
      while (xx < end) {
        xx += W * (0.03 + rnd() * 0.08);
        pts.push([Math.min(xx, end), y0 + li * lane]);
        if (xx < end && rnd() < 0.45) { const d = rnd() < 0.5 ? -1 : 1; li += d; xx += lane * k; pts.push([xx, y0 + li * lane]); }
      }
      g.strokeStyle = c; g.lineWidth = lw; rpath(g, pts, lane * 0.4); g.stroke();
      pad(pts[0][0], pts[0][1], H * 0.011, k); const l = pts[pts.length - 1]; pad(l[0], l[1], H * 0.011, k);
      for (let i = 1; i < pts.length - 1; i++) if (rnd() < 0.15) { g.fillStyle = c; E(g, pts[i][0], pts[i][1], H * 0.007, k); g.fill(); }
    };
    for (let n = 0; n < 15; n++) { const li = Math.floor(rnd() * 12); trace(rnd() * W * 0.9 - W * 0.05, li, W * (0.15 + rnd() * 0.35), H * 0.35, 1.5); }
    for (let n = 0; n < 7; n++) trace(W * (0.68 + rnd() * 0.1), Math.floor(rnd() * 8), W * 0.4, H * 0.025, 1);
    // the chip
    const cx0 = W * 0.36, cx1 = W * 0.49, cy0 = H * 0.44, cy1 = H * 0.56;
    g.strokeStyle = c; g.lineWidth = lw;
    for (let x = cx0 + W * 0.008; x < cx1 - W * 0.004; x += W * 0.013) {
      for (const [y, d] of [[cy0, -1], [cy1, 1]]) { const y2 = y + d * H * (0.03 + rnd() * 0.05); path(g, [[x, y], [x, y2], [x + d * W * 0.02 * (rnd() < 0.5 ? -1 : 1), y2 + d * H * 0.02]]); g.stroke(); }
    }
    g.fillStyle = c; g.fillRect(cx0 - lw, cy0 - lw, cx1 - cx0 + 2 * lw, cy1 - cy0 + 2 * lw);
    g.fillStyle = dk; g.fillRect(cx0 + lw, cy0 + lw, cx1 - cx0 - 2 * lw, cy1 - cy0 - 2 * lw);
    g.fillStyle = c; E(g, cx0 + W * 0.012, cy0 + H * 0.022, H * 0.008); g.fill();
    g.fillStyle = hexA(c, 0.5); g.fillRect(cx0 + W * 0.03, cy0 + H * 0.05, (cx1 - cx0) * 0.5, H * 0.012);
  });
  // Carbon Fiber: a woven carbon wrap all over, with the decal colour (or the paint's) as a stripe down the middle of
  // the top and a line along the sills
  D('carbon', (g, W, H, base, acc) => {
    const sc = acc === WHITE ? base : acc, t = Math.max(2, Math.round(H * 0.022));
    const T = U.canvas(t * 2, t * 2), tg = T.g;
    const tow = (x, y, horiz) => {
      const gr = horiz ? tg.createLinearGradient(0, y, 0, y + t) : tg.createLinearGradient(x, 0, x + t, 0);
      gr.addColorStop(0, '#0d0e11'); gr.addColorStop(0.5, '#3b3f48'); gr.addColorStop(1, '#0d0e11');
      tg.fillStyle = gr; tg.fillRect(x, y, t, t);
    };
    tow(0, 0, true); tow(t, 0, false); tow(0, t, false); tow(t, t, true);
    g.fillStyle = g.createPattern(T.c, 'repeat'); g.fillRect(0, 0, W, H);
    const gl = g.createLinearGradient(0, 0, 0, H); gl.addColorStop(0, 'rgba(255,255,255,0.1)'); gl.addColorStop(0.35, 'rgba(255,255,255,0.02)'); gl.addColorStop(0.5, 'rgba(255,255,255,0.08)'); gl.addColorStop(0.75, 'rgba(0,0,0,0.25)'); gl.addColorStop(1, 'rgba(0,0,0,0.4)');
    g.fillStyle = gl; g.fillRect(0, 0, W, H);
    g.fillStyle = sc; g.fillRect(0, 0, W, H * 0.022); g.fillRect(0, H * 0.036, W, H * 0.008);
    g.fillRect(W * 0.2, H * 0.655, W * 0.8, H * 0.016);
    g.beginPath(); g.moveTo(W * 0.2, H * 0.655); g.lineTo(W * 0.14, H * 0.6); g.lineTo(W * 0.14, H * 0.616); g.lineTo(W * 0.2, H * 0.671); g.closePath(); g.fill();
  });
  // Dragon Scales: overlapping scales over the sides and top, each lighter at its middle with a dark rim, in shades
  // of the paint (or the decal colour) with a light edge
  D('scales', (g, W, H, base, acc) => {
    const rnd = U.rng(14), tone = acc === WHITE ? base : acc, rim = acc === WHITE ? '#f6f6f8' : sh(acc, 0.55);
    // (one gradient and one stroke for each row: drawing them a scale at a time was slow on the old Chromebooks)
    const field = (y0, y1, s, k) => {
      const w = s * k, rows = Math.ceil((y1 - y0) / (s * 0.8)) + 1, h = s * 0.72, ww = w * 1.02;
      for (let j = rows; j >= 0; j--) {
        const y = y0 + j * s * 0.8, kk = 0.25 + (j / rows) * 0.4, cells = [];
        for (let i = -1; i * w < W + w; i++) cells.push(i * w + (j % 2 ? w / 2 : 0));
        const gr = g.createLinearGradient(0, y - h, 0, y + h);
        gr.addColorStop(0, sh(tone, -0.8)); gr.addColorStop(0.58, sh(tone, -0.3 + kk * 0.35)); gr.addColorStop(0.86, sh(tone, -0.55)); gr.addColorStop(1, sh(tone, -0.85));
        const shape = (x) => { g.moveTo(x - ww / 2, y - h); g.lineTo(x - ww / 2, y - h * 0.15); g.quadraticCurveTo(x - ww / 2, y + h * 0.55, x, y + h); g.quadraticCurveTo(x + ww / 2, y + h * 0.55, x + ww / 2, y - h * 0.15); g.lineTo(x + ww / 2, y - h); g.closePath(); };
        g.fillStyle = gr; g.beginPath(); for (const x of cells) shape(x); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); for (const x of cells) if (rnd() < 0.3) shape(x); g.fill();
        g.strokeStyle = hexA(rim, 0.22); g.lineWidth = Math.max(0.5, h * 0.045); g.beginPath();
        for (const x of cells) { g.moveTo(x - ww / 2, y - h * 0.15); g.quadraticCurveTo(x - ww / 2, y + h * 0.55, x, y + h); g.quadraticCurveTo(x + ww / 2, y + h * 0.55, x + ww / 2, y - h * 0.15); }
        g.stroke();
      }
    };
    g.save(); g.beginPath(); g.rect(0, H * 0.3, W, H * 0.55); g.clip(); field(H * 0.3, H * 0.85, H * 0.06, 1.5); g.restore();
    g.save(); g.beginPath(); g.rect(0, 0, W, H * 0.3); g.clip(); field(0, H * 0.3, H * 0.05, 1); g.restore();
  });
  // Season One: a crest on each door (a shield with a big numeral I and a star, laurels round it), three stripes down
  // the top, two lines running back from the crest
  D('s1', (g, W, H, base, acc) => {
    const c = col(acc), dk = sh(base, -0.5), x = W * 0.43, y = H * 0.5, s = H * 0.12, k = 1.5;
    g.fillStyle = c; g.fillRect(0, 0, W, H * 0.022); g.fillRect(0, H * 0.04, W, H * 0.012); g.fillRect(0, H * 0.066, W, H * 0.012);
    for (const [yy, h] of [[0.6, 0.016], [0.634, 0.009]]) { g.beginPath(); g.moveTo(x - s * k * 1.4, H * yy); g.lineTo(0, H * (yy - 0.02)); g.lineTo(0, H * (yy - 0.02 + h)); g.lineTo(x - s * k * 1.4, H * (yy + h)); g.closePath(); g.fill(); }
    const shield = (sc) => { g.beginPath(); g.moveTo(x - s * k * sc, y - s * sc); g.lineTo(x + s * k * sc, y - s * sc); g.lineTo(x + s * k * sc, y + s * 0.2 * sc); g.quadraticCurveTo(x + s * k * sc, y + s * 0.85 * sc, x, y + s * 1.25 * sc); g.quadraticCurveTo(x - s * k * sc, y + s * 0.85 * sc, x - s * k * sc, y + s * 0.2 * sc); g.closePath(); };
    // laurels
    for (const d of [-1, 1]) for (let i = 0; i < 7; i++) {
      const a = 2.3 - i * 0.42, lx = x + d * Math.cos(a) * s * k * 1.32, ly = y + s * 0.15 - Math.sin(a) * s * 1.2;
      g.save(); g.translate(lx, ly); g.rotate(d * (Math.PI / 2 - a) * 0.8); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, s * 0.11 * k, s * 0.22, 0, 0, TAU); g.fill(); g.restore();
    }
    g.fillStyle = c; shield(1); g.fill();
    g.fillStyle = dk; shield(0.86); g.fill();
    g.fillStyle = c; shield(0.76); g.fill();
    g.fillStyle = dk; shield(0.64); g.fill();
    // the numeral I with serifs
    g.fillStyle = c;
    g.fillRect(x - s * 0.13 * k, y - s * 0.32, s * 0.26 * k, s * 0.8);
    g.fillRect(x - s * 0.3 * k, y - s * 0.42, s * 0.6 * k, s * 0.13); g.fillRect(x - s * 0.3 * k, y + s * 0.42, s * 0.6 * k, s * 0.13);
    star5(g, x - s * 0.42 * k, y - s * 0.62, s * 0.11, 0.45, k); g.fill(); star5(g, x + s * 0.42 * k, y - s * 0.62, s * 0.11, 0.45, k); g.fill();
  });
  // 8-Bit: pixel art. The decal colour dithered up from the sills, pixel sprites along the doors (a heart, a star, a
  // ball, a bolt), a pixel arrow down the hood
  D('pixel', (g, W, H, base, acc) => {
    const c = col(acc), dk = sh(base, -0.6), p = Math.max(1, Math.round(H * 0.022)), pw = p * 1.5;
    const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    g.fillStyle = c;
    const y0 = H * 0.52, y1 = H * 0.8;
    for (let y = y0, iy = 0; y < y1; y += p, iy++) for (let x = 0, ix = 0; x < W; x += pw, ix++) { const t = (y - y0) / (y1 - y0 - H * 0.08); if (t * 16 > BAY[(iy % 4) * 4 + (ix % 4)] + 0.5) g.fillRect(x, y, pw + 0.5, p + 0.5); }
    const SP = {
      heart: ['.11.11.', '1111111', '1111111', '.11111.', '..111..', '...1...'],
      star: ['...1...', '..111..', '1111111', '.11111.', '..111..', '.11.11.', '.1...1.'],
      ball: ['..111..', '.11111.', '1122211', '1111111', '1122211', '.11111.', '..111..'],
      bolt: ['...11', '..11.', '.11..', '11111', '..11.', '.11..', '11...', '1....'],
    };
    const sprite = (rows, u, v, sc) => {
      const sx = pw * sc, sy = p * sc, x0 = u * W - (rows[0].length * sx) / 2, yy0 = v * H - (rows.length * sy) / 2;
      rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '.') continue; g.fillStyle = ch === '2' ? dk : c; g.fillRect(x0 + i * sx, yy0 + j * sy, sx + 0.5, sy + 0.5); } });
    };
    sprite(SP.heart, 0.12, 0.42, 1.2); sprite(SP.star, 0.28, 0.41, 1.2); sprite(SP.ball, 0.45, 0.42, 1.5); sprite(SP.bolt, 0.62, 0.41, 1.2); sprite(SP.heart, 0.8, 0.43, 1.1);
    // the arrow: half of it from the centre line, the other side of the hood mirrors it
    g.fillStyle = c; const q = p, tip = W * 0.97;
    for (let b = 0; b < 14; b++) { const hw = b < 6 ? b : 2; for (let r = 0; r <= hw; r++) g.fillRect(tip - (b + 1) * q, r * q, q + 0.5, q + 0.5); }
    for (let i = 0; i < 40; i++) { if (i % 3 === 2) continue; g.fillRect(W * 0.1 + i * q * 2, H * 0.27, q, q); }
  });
  // Hazard Lines (and Caution Run, which runs): a hazard band along the lower sides between two thin lines, and
  // hazard stripes down the middle of the top (mirrored over the centre line they make chevrons)
  TD('diag', (g, W, H, base, acc) => {
    const hz = acc === WHITE ? '#ffc81e' : acc, dark = '#151515', n = 40, P = W / n;
    const band = (y0, h, k) => {
      g.fillStyle = dark; g.fillRect(0, y0, W, h);
      g.save(); g.beginPath(); g.rect(0, y0, W, h); g.clip(); g.fillStyle = hz;
      for (let i = -2; i < n + 2; i++) { const x = i * P; g.beginPath(); g.moveTo(x, y0 + h); g.lineTo(x + P / 2, y0 + h); g.lineTo(x + P / 2 + h * k, y0); g.lineTo(x + h * k, y0); g.closePath(); g.fill(); }
      g.restore();
    };
    band(H * 0.585, H * 0.1, 1.5);
    g.fillStyle = hz; g.fillRect(0, H * 0.562, W, H * 0.012); g.fillRect(0, H * 0.697, W, H * 0.012);
    band(0, H * 0.06, 1);
    g.fillStyle = hz; g.fillRect(0, H * 0.07, W, H * 0.01);
  });
  // Topographic (and Contour Flow): contour lines of a made-up landscape all over the car, every fifth line heavier
  D('topo', (g, W, H, base, acc) => {
    const c = col(acc), nx = W >= 1024 ? 128 : W >= 512 ? 96 : 64, ny = nx / 2, F = new Float32Array((nx + 1) * (ny + 1));
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny;
      F[j * (nx + 1) + i] = 0.55 * Math.sin(TAU * 2 * u + 2.4 * v + 0.7 * Math.sin(TAU * u + 3 * v)) + 0.38 * Math.cos(TAU * 3 * u - 3.4 * v + 1.1) + 0.24 * Math.sin(TAU * 5 * u + 6.1 * v + 2) + 0.16 * Math.cos(TAU * 7 * u - 8.3 * v + 0.4);
    }
    const sx = W / nx, sy = H / ny;
    let li = 0;
    for (let lv = -1.25; lv <= 1.25; lv += 0.115, li++) {
      const heavy = li % 5 === 0;
      g.strokeStyle = hexA(c, heavy ? 0.95 : 0.62); g.lineWidth = H * (heavy ? 0.0075 : 0.0038); g.beginPath();
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = F[j * (nx + 1) + i], b = F[j * (nx + 1) + i + 1], d = F[(j + 1) * (nx + 1) + i], e = F[(j + 1) * (nx + 1) + i + 1];
        const cs = (a > lv ? 1 : 0) | (b > lv ? 2 : 0) | (e > lv ? 4 : 0) | (d > lv ? 8 : 0);
        if (cs === 0 || cs === 15) continue;
        const x = i * sx, y = j * sy, T = [x + sx * ((lv - a) / (b - a)), y], R = [x + sx, y + sy * ((lv - b) / (e - b))], B = [x + sx * ((lv - d) / (e - d)), y + sy], L = [x, y + sy * ((lv - a) / (d - a))];
        const seg = (p, q) => { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); };
        switch (cs) {
          case 1: case 14: seg(L, T); break;
          case 2: case 13: seg(T, R); break;
          case 3: case 12: seg(L, R); break;
          case 4: case 11: seg(R, B); break;
          case 5: seg(L, T); seg(R, B); break;
          case 6: case 9: seg(T, B); break;
          case 7: case 8: seg(L, B); break;
          case 10: seg(T, R); seg(L, B); break;
        }
      }
      g.stroke();
    }
  });
  // Tri-Stripe: three stripes in a row along the sides, sweeping up over the rear quarter to the roof, and three down
  // the top
  D('flagstripe', (g, W, H, base, acc) => {
    const cs = acc === WHITE ? ['#43b4ff', '#1c2c94', '#e01a30'] : [acc, '#ffffff', sh(acc, -0.5)];
    const h = H * 0.03, gap = H * 0.009;
    cs.forEach((cc, i) => {
      const o = i * (h + gap); g.fillStyle = cc;
      g.fillRect(0, H * 0.004 + o, W, h);
      g.beginPath(); g.moveTo(W, H * 0.42 + o); g.lineTo(W * 0.32, H * 0.42 + o); g.bezierCurveTo(W * 0.2, H * 0.42 + o, W * 0.16, H * 0.36 + o * 0.6, W * (0.1 + i * 0.022), H * 0.3);
      g.lineTo(W * (0.1 + i * 0.022) + h * 1.6, H * 0.3); g.bezierCurveTo(W * 0.18 + h, H * 0.36 + o * 0.6 + h * 0.6, W * 0.2 + h, H * 0.42 + o + h, W * 0.32, H * 0.42 + o + h); g.lineTo(W, H * 0.42 + o + h); g.closePath(); g.fill();
    });
  });
  // Zebra Run: zebra stripes, organic and tapering at both ends, some forking, down the sides and in from the edges of
  // the top
  D('zebra', (g, W, H, base, acc) => {
    const dk = acc === WHITE ? '#101012' : acc, rnd = U.rng(52);
    g.fillStyle = dk;
    const stripe = (x0, y0, x1, y1, w, bend) => {
      const pts = []; for (let t = 0; t <= 1.001; t += 1 / 18) pts.push([x0 + (x1 - x0) * t + bend * Math.sin(t * Math.PI), y0 + (y1 - y0) * t]);
      ribbon(g, pts, (t) => w * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.55) + 0.5); g.fill();
    };
    for (let i = 0; i < 24; i++) {
      const x = (i + 0.3 + rnd() * 0.4) * (W / 24), w = H * (0.028 + rnd() * 0.03), lean = W * (rnd() - 0.4) * 0.05;
      stripe(x, H * (0.29 + rnd() * 0.04), x + lean, H * (0.66 + rnd() * 0.12), w * 1.5, W * (rnd() - 0.5) * 0.03);
      if (rnd() < 0.4) stripe(x + lean * 0.5, H * 0.48, x + lean + W * 0.025, H * (0.62 + rnd() * 0.1), w, W * 0.01);
    }
    for (let i = 0; i < 30; i++) { const x = (i + 0.2 + rnd() * 0.6) * (W / 30), w = H * (0.02 + rnd() * 0.02); stripe(x, H * (0.02 + rnd() * 0.08), x - W * 0.025, H * 0.31, w, W * (rnd() - 0.5) * 0.02); }
  });
  // Digital Camo: pixel camo in three tones, in blocks
  D('digicamo', (g, W, H, base, acc) => {
    const rnd = U.rng(73), nyy = 56, ch = H / nyy, cw = ch * 1.5, nxx = Math.ceil(W / cw);
    const tones = acc === WHITE ? [sh(base, -0.62), '#d6d0bd', sh(base, -0.32)] : [sh(base, -0.62), acc, sh(acc, 0.5)];
    const terms = [0, 1, 2].map(() => [0, 1, 2, 3].map(() => [4 + rnd() * 9, 4 + rnd() * 9, rnd() * TAU, rnd() < 0.5 ? 1 : -1]));
    const noise = (L, u, v) => { let s = 0; for (const [a, b, p, d] of terms[L]) s += Math.sin(a * u + d * b * v + p); return s / 4; };
    const cells = [[], [], []];
    for (let j = 0; j < nyy; j++) for (let i = 0; i < nxx; i++) {
      const u = (i * cw) / W * 4, v = (j * ch) / H * 2, jit = (rnd() - 0.5) * 0.12;
      let t = -1;
      if (noise(0, u, v) + jit > 0.18) t = 0; else if (noise(2, u, v) + jit > 0.14) t = 2; else if (noise(1, u, v) + jit > 0.42) t = 1;
      if (t >= 0) cells[t].push(i, j);
    }
    cells.forEach((cl, t) => { g.fillStyle = tones[t]; g.beginPath(); for (let k = 0; k < cl.length; k += 2) g.rect(cl[k] * cw, cl[k + 1] * ch, cw + 0.5, ch + 0.5); g.fill(); });
  });
  // Sunburst: rays fanning out from a half sun low on the rear quarter over the sides, and from the nose back over
  // the hood
  D('sunburst', (g, W, H, base, acc) => {
    const c = col(acc);
    const burst = (ox, oy, a0, a1, n, len, k, clipY0, clipY1) => {
      g.save(); g.beginPath(); g.rect(0, clipY0, W, clipY1 - clipY0); g.clip();
      const gr = g.createRadialGradient(ox, oy, 0, ox, oy, len); gr.addColorStop(0, hexA(c, 1)); gr.addColorStop(0.55, hexA(c, 0.85)); gr.addColorStop(1, hexA(c, 0.15));
      g.fillStyle = gr;
      for (let i = 0; i < n; i++) {
        const a = a0 + ((a1 - a0) * i) / n, b = a + ((a1 - a0) / n) * 0.5;
        g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(a) * len * k, oy + Math.sin(a) * len); g.lineTo(ox + Math.cos(b) * len * k, oy + Math.sin(b) * len); g.closePath(); g.fill();
      }
      g.restore();
    };
    const ox = W * 0.09, oy = H * 0.74;
    burst(ox, oy, -Math.PI * 0.98, 0.15, 22, H * 0.62, 1.5, H * 0.3, H * 0.8);
    g.fillStyle = c; E(g, ox, oy, H * 0.1); g.fill();
    g.fillStyle = sh(base, -0.5); E(g, ox, oy, H * 0.075); g.fill();
    g.fillStyle = c; E(g, ox, oy, H * 0.06); g.fill();
    burst(W, 0, Math.PI * 0.5, Math.PI, 9, W * 0.3, 1, 0, H * 0.3);
  });

  // ======================================================================= the moving and glowing ones
  // Nebula: deep space with glowing gas clouds in the decal (or paint) colour and its neighbours, dark dust lanes,
  // stars and a few bright ones with flares
  TDB('nebula', (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#06040f'); bg.addColorStop(0.55, '#0c0719'); bg.addColorStop(1, '#030209');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
  }, (g, W, H, base, acc) => {
    const rnd = U.rng(3), h0 = hueFor(base, acc, 280);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 30; i++) {
      const h = h0 + [0, 35, -45, 160][i % 4] + (rnd() - 0.5) * 20, x = rnd() * W, y = H * (0.05 + rnd() * 0.75), r = H * (0.08 + rnd() * 0.2);
      soft(g, x, y, r, hsl(h, 90, 55, 0.18 + rnd() * 0.22 * (i % 4 === 3 ? 0.5 : 1)), hsl(h, 90, 40, 0), 1.6 + rnd());
    }
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 10; i++) soft(g, rnd() * W, H * (0.1 + rnd() * 0.7), H * (0.04 + rnd() * 0.08), 'rgba(0,0,0,0.45)', 'rgba(0,0,0,0)', 2.5);
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 280; i++) { const r = H * (0.0015 + rnd() * rnd() * 0.006); g.globalAlpha = 0.4 + rnd() * 0.6; g.fillRect(rnd() * W, rnd() * H, r * 1.5 + 0.5, r + 0.5); }
    g.globalAlpha = 1;
    for (let i = 0; i < 7; i++) {
      const x = rnd() * W, y = H * (0.05 + rnd() * 0.7), r = H * (0.025 + rnd() * 0.02);
      glowDot(g, x, y, r, hsl(h0 + 30, 80, 75), '#ffffff', 1.5);
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(x - r * 3, y - 0.5, r * 6, 1); g.fillRect(x - 0.5, y - r * 2, 1, r * 4);
    }
  });
  // Warp Drive: star streaks racing past in the dark, white, blue and the decal colour, brightest at their heads
  TDB('warp', (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#02030c'); bg.addColorStop(0.5, '#040a26'); bg.addColorStop(1, '#010208');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
  }, (g, W, H, base, acc) => {
    const rnd = U.rng(41), cs = ['#ffffff', '#9fd2ff', '#5a8cff', pick(acc, '#c38bff')];
    soft(g, W * 0.5, H * 0.5, H * 0.3, 'rgba(60,110,255,0.22)', 'rgba(60,110,255,0)', 6);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0, n = W <= 256 ? 130 : 240; i < n; i++) {
      const y = H * Math.min(0.98, Math.abs(rnd() + rnd() - 1) * 0.9 + (rnd() < 0.5 ? 0.02 : 0.4)), x = rnd() * W, len = W * (0.03 + rnd() * rnd() * 0.32), t = H * (0.002 + rnd() * 0.006), cc = cs[i % 4];
      const gr = g.createLinearGradient(x - len, 0, x, 0); gr.addColorStop(0, hexA(cc, 0)); gr.addColorStop(0.8, hexA(cc, 0.55)); gr.addColorStop(1, hexA(cc, 1));
      g.fillStyle = gr; g.fillRect(x - len, y - t / 2, len, t);
      if (len > W * 0.12) { g.fillStyle = '#ffffff'; E(g, x, y, t * 0.9, 1.6); g.fill(); }
    }
    g.globalCompositeOperation = 'source-over';
  });
  // Molten Core: a dark cracked crust with lava glowing up through every crack, hot spots where they meet
  TDB('molten', (g, W, H) => { g.fillStyle = '#140906'; g.fillRect(0, 0, W, H); }, (g, W, H) => {
    const rnd = U.rng(57), nc = 12, nr = 6, P = [];
    for (let i = 0; i <= nc; i++) { P.push([]); for (let j = 0; j <= nr; j++) P[i].push([(i + (i < nc ? (rnd() - 0.5) * 0.7 : 0)) * (W / nc), (j + (j > 0 && j < nr ? (rnd() - 0.5) * 0.7 : 0)) * (H / nr) - (j === 0 ? H * 0.05 : 0) + (j === nr ? H * 0.05 : 0)]); }
    for (let j = 0; j <= nr; j++) P[nc][j] = [P[0][j][0] + W, P[0][j][1]];
    for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) {
      const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]], v = rnd();
      g.fillStyle = `rgb(${24 + v * 22 | 0},${11 + v * 9 | 0},${7 + v * 5 | 0})`; path(g, q); g.closePath(); g.fill();
      const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2;
      soft(g, cx, cy, H * 0.07, 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0)', 1.5);
    }
    const edges = [];
    for (let i = 0; i < nc; i++) for (let j = 0; j <= nr; j++) {
      if (j < nr && rnd() < 0.92) edges.push(jag(P[i][j][0], P[i][j][1], P[i][j + 1][0], P[i][j + 1][1], H * 0.06, 3, rnd));
      if (i < nc && rnd() < 0.85) edges.push(jag(P[i][j][0], P[i][j][1], P[i + 1][j][0], P[i + 1][j][1], H * 0.06, 3, rnd));
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, css] of [[0.05, 'rgba(255,60,0,0.16)'], [0.026, 'rgba(255,90,0,0.45)'], [0.012, '#ff7a10'], [0.0055, '#ffd24a']]) { g.strokeStyle = css; g.lineWidth = H * w; g.beginPath(); for (const e of edges) { g.moveTo(e[0][0], e[0][1]); for (let k = 1; k < e.length; k++) g.lineTo(e[k][0], e[k][1]); } g.stroke(); }
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i <= nc; i++) for (let j = 0; j <= nr; j++) if (rnd() < 0.35) soft(g, P[i][j][0], P[i][j][1], H * (0.03 + rnd() * 0.04), 'rgba(255,170,40,0.55)', 'rgba(255,60,0,0)', 1.5);
    g.globalCompositeOperation = 'source-over';
  });
  // Aurora: the northern lights. Curtains of green fading up into violet over a night sky full of stars, mountains
  // along the sills
  TDB('aurora', (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#02050f'); bg.addColorStop(0.45, '#061828'); bg.addColorStop(0.72, '#0a2230'); bg.addColorStop(1, '#02070c');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
  }, (g, W, H, base, acc) => {
    const rnd = U.rng(29), h1 = acc !== WHITE && hueOf(acc) != null ? hueOf(acc) : 140, h2 = h1 + 140;
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 160; i++) { g.globalAlpha = 0.3 + rnd() * 0.7; const r = H * (0.0015 + rnd() * rnd() * 0.004); g.fillRect(rnd() * W, rnd() * H * 0.62, r * 1.5 + 0.4, r + 0.4); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    const curtain = (yb0, amp, tall, hA, hB, alpha, k1, k2, ph) => {
      const dx = W / (W <= 256 ? 110 : W <= 512 ? 170 : 260);
      const gr = g.createLinearGradient(0, 0, 0, -1);
      gr.addColorStop(0, hsl(hA, 100, 62, 0)); gr.addColorStop(0.08, hsl(hA, 100, 60, 1)); gr.addColorStop(0.45, hsl((hA + hB) / 2, 90, 55, 0.45)); gr.addColorStop(1, hsl(hB, 90, 55, 0));
      g.fillStyle = gr;
      for (let x = 0; x < W; x += dx) {
        const u = x / W, yb = H * (yb0 + amp * Math.sin(TAU * k1 * u + ph) + amp * 0.5 * Math.sin(TAU * k2 * u + ph * 2.3));
        const ray = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(TAU * 37 * u + 3 * Math.sin(TAU * 4 * u)), 2) * (0.5 + 0.5 * Math.sin(TAU * 11 * u + ph));
        const tallH = H * tall * (0.6 + 0.4 * Math.sin(TAU * 3 * u + ph * 1.7));
        g.globalAlpha = Math.min(1, alpha * ray);
        g.save(); g.translate(x, yb + H * 0.01); g.scale(dx + 0.6, tallH + H * 0.01); g.fillRect(0, -1, 1, 1); g.restore();
      }
      g.globalAlpha = 1;
    };
    curtain(0.62, 0.045, 0.4, h1, h2, 1, 2, 5, 0.4);
    curtain(0.46, 0.035, 0.26, h1 + 25, h2 + 20, 0.55, 3, 4, 1.2);
    curtain(0.25, 0.03, 0.24, h1 + 20, h2 + 30, 0.6, 3, 7, 2.1);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#01050a'; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += W / 160) { const u = x / W; g.lineTo(x, H * (0.73 - 0.05 * Math.abs(Math.sin(TAU * 3 * u + 0.6)) - 0.03 * Math.abs(Math.sin(TAU * 8 * u + 1.7)))); }
    g.lineTo(W, H); g.closePath(); g.fill();
  });
  // Prismatic: a crystal mosaic of rainbow facets with light edges, two beams of light crossing it
  TDB('prism', (g, W, H) => { g.fillStyle = '#0c0c14'; g.fillRect(0, 0, W, H); }, (g, W, H) => {
    const rnd = U.rng(61), nc = 18, nr = 7, P = [];
    for (let i = 0; i <= nc; i++) { P.push([]); for (let j = 0; j <= nr; j++) P[i].push([(i + (i < nc ? (rnd() - 0.5) * 0.8 : 0)) * (W / nc), (j + (j > 0 && j < nr ? (rnd() - 0.5) * 0.8 : 0)) * (H / nr)]); }
    for (let j = 0; j <= nr; j++) P[nc][j] = [P[0][j][0] + W, P[0][j][1]];
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = Math.max(0.6, H * 0.0035);
    for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) {
      const a = P[i][j], b = P[i + 1][j], c2 = P[i + 1][j + 1], d = P[i][j + 1], tris = (i + j) % 2 ? [[a, b, c2], [a, c2, d]] : [[a, b, d], [b, c2, d]];
      for (const t of tris) {
        const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3, h = (cx / W) * 360 + (cy / H) * 70 + rnd() * 25;
        const l2 = 44 + rnd() * 14;
        if (W > 256) { const gr = g.createLinearGradient(t[0][0], t[0][1], cx, cy); gr.addColorStop(0, hsl(h, 95, 72, 0.95)); gr.addColorStop(1, hsl(h + 12, 90, l2, 0.92)); g.fillStyle = gr; } else g.fillStyle = hsl(h + 6, 92, l2 + 8, 0.94); path(g, t); g.closePath(); g.fill(); g.stroke();
      }
    }
    g.globalCompositeOperation = 'lighter';
    for (const [y0, y1, w] of [[0.15, 0.75, 0.05], [0.7, 0.2, 0.03]]) {
      const gr = g.createLinearGradient(0, H * y0, 0, H * y1); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = gr; g.lineWidth = H * w; path(g, [[-W * 0.1, H * y0], [W * 1.1, H * y1]]); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  });
  // Code Rain: falling columns of green code on black, each with a bright head and a fading trail (falls down the
  // sides, out from the middle of the top)
  D('coderain', (g, W, H, base, acc) => {
    const rnd = U.rng(17), h0 = acc !== WHITE && hueOf(acc) != null ? hueOf(acc) : 130;
    g.fillStyle = '#020a05'; g.fillRect(0, 0, W, H);
    const fs = H * 0.036, cwid = fs * 1.5 * 0.82, ncol = Math.floor(W / cwid), rows = Math.floor(H / fs), big = W >= 400;
    const GL = '0123456789ABCDEF<>=+*#%$&?';
    g.save(); g.scale(1.5, 1);
    if (big) { g.font = '700 ' + Math.round(fs * 0.92) + 'px Consolas, "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'top'; }
    // (on the small canvas each glyph is two little blocks; the blocks for each step down a trail go in one fill)
    const steps = [];
    for (let ci = 0; ci < ncol; ci++) {
      const x = (ci + 0.5) * cwid;
      for (let d = 0, nd = 1 + (rnd() < 0.6 ? 1 : 0); d < nd; d++) {
        const head = Math.floor(rnd() * rows), len = 5 + Math.floor(rnd() * 12);
        for (let k = 0; k < len; k++) {
          const row = (((head - k) % rows) + rows) % rows, y = row * fs, a = k === 0 ? 1 : Math.max(0.08, 1 - k / len), sk = k === 0 ? 0 : Math.min(9, 1 + Math.floor((1 - a) * 9));
          if (big) { g.fillStyle = k === 0 ? '#eafff0' : hsl(h0, 100, 58 - k * 1.5, a); g.fillText(GL[Math.floor(rnd() * GL.length)], x / 1.5, y); }
          else (steps[sk] || (steps[sk] = [])).push(x / 1.5, y, rnd() < 0.5 ? 1 : 0.5, rnd() < 0.5 ? 1 : 0.6);
        }
      }
    }
    if (!big) {
      const w = fs * 0.55 / 1.5, hh = fs * 0.8;
      steps.forEach((b, sk) => {
        if (!b) return;
        g.fillStyle = sk === 0 ? '#eafff0' : hsl(h0, 100, 56 - sk * 2.5, Math.max(0.1, 1 - sk / 9.5)); g.beginPath();
        for (let i = 0; i < b.length; i += 4) { g.rect(b[i] - w / 2, b[i + 1], w * b[i + 2], hh * 0.45); g.rect(b[i] - w / 2, b[i + 1] + hh * 0.55, w * b[i + 3], hh * 0.35); }
        g.fill();
      });
    }
    g.restore();
  });
  // Neon Pulse: neon tubes bent along the sides (glow, tube, white-hot core), two down the hood with a ring at the
  // front, one along the roof edge, little dark clips holding them
  D('neonpulse', (g, W, H, base, acc) => {
    const c = pick(acc, '#12c8ff'), w = H * 0.016;
    const P = (pts) => pts.map(([u, v]) => [u * W, v * H]);
    const tubes = [
      P([[-0.02, 0.43], [0.28, 0.43], [0.34, 0.51], [0.62, 0.51], [0.68, 0.43], [1.02, 0.43]]),
      P([[-0.02, 0.48], [0.26, 0.48], [0.32, 0.56], [0.64, 0.56], [0.7, 0.48], [1.02, 0.48]]),
      P([[0.02, 0.66], [0.98, 0.66]]),
      P([[0.71, 0.07], [0.93, 0.07]]), P([[0.71, 0.13], [0.9, 0.13], [0.95, 0.2]]),
      P([[0.11, 0.21], [0.49, 0.21]]),
    ];
    g.strokeStyle = hexA(sh(base, -0.7), 0.4); g.lineWidth = w * 4.5; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const t of tubes) { rpath(g, t, H * 0.04); g.stroke(); }
    for (const t of tubes) neon(g, (gg) => rpath(gg, t, H * 0.04), c, w);
    neon(g, (gg) => { E(gg, W * 0.965, H * 0.07, H * 0.035, 1); }, c, w * 0.8);
    g.fillStyle = '#26262c';
    for (const t of tubes) for (const k of [0.25, 0.75]) { const i = Math.floor((t.length - 1) * k), a = t[i], b = t[i + 1], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; g.fillRect(x - H * 0.01, y - H * 0.018, H * 0.02, H * 0.036); }
  });
  // Hyperdrive: speed streaks streaming back off the sides and three big arrowheads pointing forward, fading back into
  // the streaks
  TD('hyperdrive', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(88);
    for (let i = 0; i < 46; i++) {
      const top = i % 4 === 0, y = top ? H * (0.02 + rnd() * 0.24) : H * (0.34 + rnd() * 0.36), x = rnd() * W, len = W * (0.1 + rnd() * 0.32), t = H * (0.007 + rnd() * 0.016);
      const gr = g.createLinearGradient(x - len, 0, x, 0); gr.addColorStop(0, hexA(c, 0)); gr.addColorStop(0.7, hexA(c, 0.7)); gr.addColorStop(1, c);
      g.fillStyle = gr; g.fillRect(x - len, y - t / 2, len, t);
    }
    const arrow = (x, y, s, th) => {
      g.fillStyle = hexA(c, 0.3); g.fillRect(x - s * 1.3 - W * 0.16, y - s * 0.16, W * 0.16, s * 0.32);
      g.fillStyle = c; g.beginPath(); g.moveTo(x - s * 1.3 - th, y - s); g.lineTo(x - s * 1.3, y - s); g.lineTo(x, y); g.lineTo(x - s * 1.3, y + s); g.lineTo(x - s * 1.3 - th, y + s); g.lineTo(x - th, y); g.closePath(); g.fill();
      g.lineJoin = 'miter'; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = Math.max(0.6, H * 0.004); g.stroke();
    };
    for (let i = 0; i < 3; i++) arrow(W * (0.6 + i * 0.12), H * 0.5, H * (0.1 + i * 0.015), W * (0.03 + i * 0.004));
    // on the hood: half an arrow from the centre line (mirrored into a whole one)
    const x = W * 0.97, s = H * 0.16, th = W * 0.035;
    const gr = g.createLinearGradient(x - s * 1.4 - W * 0.2, 0, x, 0); gr.addColorStop(0, hexA(c, 0)); gr.addColorStop(1, c);
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - W * 0.2, 0); g.lineTo(x, 0); g.lineTo(x - s * 0.9, s); g.lineTo(x - s * 0.9 - th, s); g.lineTo(x - th, H * 0.02); g.lineTo(x - W * 0.2, H * 0.02); g.closePath(); g.fill();
  });
  // Flowstate: three liquid ribbons swelling and thinning as they flow along each side, two over the top, each with a
  // highlight on its upper edge
  TD('flowstate', (g, W, H, base, acc) => {
    const c = col(acc);
    const flow = (b, a, k, w0, m, ph, cc) => {
      const pts = []; for (let x = 0; x <= W + 0.5; x += W / 120) { const u = x / W; pts.push([x, H * (b + a * Math.sin(TAU * k * u + ph))]); }
      const wf = (t) => H * w0 * (0.5 + 0.5 * Math.sin(TAU * m * t + ph * 1.7));
      const gr = g.createLinearGradient(0, H * (b - a - w0), 0, H * (b + a + w0)); gr.addColorStop(0, sh(cc, 0.35)); gr.addColorStop(0.5, cc); gr.addColorStop(1, sh(cc, -0.3));
      g.fillStyle = gr; ribbon(g, pts, (t) => wf(t) + H * 0.004); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = Math.max(0.6, H * 0.004); g.beginPath();
      pts.forEach(([x, y], i) => { const yy = y - wf(i / (pts.length - 1)) * 0.32; if (i) g.lineTo(x, yy); else g.moveTo(x, yy); }); g.stroke();
    };
    flow(0.42, 0.05, 2, 0.06, 3, 0.2, c); flow(0.53, 0.06, 1, 0.042, 2, 1.4, sh(c, -0.15)); flow(0.63, 0.035, 3, 0.03, 4, 2.6, sh(c, 0.2));
    flow(0.1, 0.04, 2, 0.05, 2, 3.1, c); flow(0.2, 0.03, 3, 0.03, 3, 0.9, sh(c, -0.15));
  });
  // Pulsar: a spinning star on each door and the hood: a white-hot core, rings rippling out from it, two beams
  // crossing through it
  D('pulsar', (g, W, H, base, acc) => {
    const c = pick(acc, '#7fd8ff');
    const star = (u, v, R, k) => {
      const x = u * W, y = v * H;
      soft(g, x, y, R * 1.1, hexA(c, 0.3), hexA(c, 0), k);
      for (let i = 7; i >= 1; i--) { g.strokeStyle = hexA(c, Math.max(0.15, 1 - i * 0.1)); g.lineWidth = H * Math.max(0.004, 0.016 - i * 0.0015); E(g, x, y, R * i * 0.16, k); g.stroke(); }
      for (const a of [-0.35, 0.42]) {
        g.save(); g.translate(x, y); g.rotate(a); g.scale(k, 1);
        const gr = g.createLinearGradient(-R * 1.6, 0, R * 1.6, 0); gr.addColorStop(0, hexA(c, 0)); gr.addColorStop(0.45, hexA(c, 0.7)); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(0.55, hexA(c, 0.7)); gr.addColorStop(1, hexA(c, 0));
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, R * 1.6, R * 0.07, 0, 0, TAU); g.fill(); g.restore();
      }
      glowDot(g, x, y, R * 0.42, c, '#ffffff', k);
    };
    star(0.42, 0.5, H * 0.24, 1.5); star(0.14, 0.45, H * 0.1, 1.5); star(0.86, 0, H * 0.18, 1);
  });
  // Hue Shift: a rainbow ribbon of six bands waving along each side and straight down the top (the glow runs through
  // the rainbow as you drive)
  TD('hueshift', (g, W, H) => {
    const bh = H * 0.02, yc = (u) => H * (0.5 + 0.075 * Math.sin(TAU * 2 * u + 0.3) + 0.02 * Math.sin(TAU * 5 * u));
    for (let i = 0; i < 6; i++) {
      g.fillStyle = hsl(i * 52, 95, 58); g.beginPath();
      for (let x = 0; x <= W + 0.5; x += W / 120) g.lineTo(x, yc(x / W) + (i - 3) * bh);
      for (let x = W; x >= -0.5; x -= W / 120) g.lineTo(x, yc(x / W) + (i - 2) * bh + 0.5);
      g.closePath(); g.fill();
      g.fillRect(0, i * bh * 0.7, W, bh * 0.7 + 0.5);
    }
  });
  // Ignition: an ember-lit body, dark on top, glowing orange at the sills, hot chevrons charging forward along the
  // sides and the hood, sparks
  TDB('ignition', (g, W, H, base) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, sh(base, -0.86)); bg.addColorStop(0.42, '#1d0a06'); bg.addColorStop(0.64, '#4a1206'); bg.addColorStop(0.76, '#c43a08'); bg.addColorStop(0.84, '#ff7a1a'); bg.addColorStop(1, '#2a0a04');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
  }, (g, W, H, base, acc) => {
    const rnd = U.rng(35), c = pick(acc, '#ffb21e');
    const chev = (x, y, s, t) => {
      const gr = g.createLinearGradient(x - s, 0, x, 0); gr.addColorStop(0, '#ff4a0a'); gr.addColorStop(1, c);
      g.beginPath(); g.moveTo(x - s * 0.9, y - s); g.lineTo(x, y); g.lineTo(x - s * 0.9, y + s); g.lineTo(x - s * 0.9 - t, y + s); g.lineTo(x - t, y); g.lineTo(x - s * 0.9 - t, y - s); g.closePath();
      g.lineJoin = 'miter'; g.lineWidth = H * 0.012; g.strokeStyle = '#120402'; g.stroke(); g.fillStyle = gr; g.fill();
    };
    for (let i = 0; i < 7; i++) chev(W * ((i + 0.6) / 7), H * 0.5, H * 0.085, W * 0.03);
    for (let i = 0; i < 3; i++) {
      const x = W * (0.8 + i * 0.07), s = H * 0.15, t = W * 0.028;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x - s * 0.9, s); g.lineTo(x - s * 0.9 - t, s); g.lineTo(x - t, 0); g.closePath(); g.fillStyle = c; g.fill();
    }
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) { const x = rnd() * W, y = H * (0.55 + rnd() * 0.3), l = H * (0.01 + rnd() * 0.04); g.strokeStyle = hsl(25 + rnd() * 25, 100, 60, 0.4 + rnd() * 0.6); g.lineWidth = Math.max(0.6, H * 0.004); g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.6, y - l); g.stroke(); }
    g.globalCompositeOperation = 'source-over';
  });
  // Synthwave: a retro sunset. A striped sun sinking behind wireframe mountains, a purple-to-pink sky with stars, a
  // neon grid racing along the lower sides
  TDB('synthwave', (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#12042c'); bg.addColorStop(0.3, '#3a0a5e'); bg.addColorStop(0.46, '#9a1a86'); bg.addColorStop(0.56, '#ff4f8b'); bg.addColorStop(0.57, '#160530'); bg.addColorStop(1, '#0b021c');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
  }, (g, W, H) => {
    const rnd = U.rng(84), hz = H * 0.565;
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) { g.globalAlpha = 0.3 + rnd() * 0.7; g.fillRect(rnd() * W, rnd() * H * 0.36, 1.2, 1.2); }
    g.globalAlpha = 1;
    // the sun
    const sx = W * 0.3, r = H * 0.15;
    g.save(); E(g, sx, hz - r * 0.25, r); g.clip();
    const sg = g.createLinearGradient(0, hz - r * 1.25, 0, hz); sg.addColorStop(0, '#fff06a'); sg.addColorStop(0.5, '#ffa33a'); sg.addColorStop(1, '#ff2e88');
    g.fillStyle = sg;
    for (let k = 0, y = hz - r * 1.25; y < hz; k++) { const band = r * 0.16, gap = k < 3 ? 0 : r * 0.018 * (k - 2); g.fillRect(sx - r * 1.6, y, r * 3.2, band - gap); y += band; }
    g.restore();
    // mountains
    const ridge = (x) => { const u = x / W; return hz - H * (0.035 + 0.05 * Math.abs(Math.sin(TAU * 2 * u + 1.2)) + 0.03 * Math.abs(Math.sin(TAU * 7 * u))); };
    g.fillStyle = '#2a0a4e'; g.beginPath(); g.moveTo(0, hz); for (let x = 0; x <= W; x += W / 80) g.lineTo(x, ridge(x)); g.lineTo(W, hz); g.closePath(); g.fill();
    g.strokeStyle = '#3ae8ff'; g.lineWidth = Math.max(0.7, H * 0.004); g.beginPath(); for (let x = 0; x <= W; x += W / 80) (x ? g.lineTo(x, ridge(x)) : g.moveTo(x, ridge(x))); g.stroke();
    // the grid
    g.strokeStyle = '#ff3fd0'; g.lineWidth = Math.max(0.7, H * 0.005);
    g.beginPath();
    for (let k = 0; k < 9; k++) { const y = hz + H * 0.012 * k * k * 0.55 + H * 0.01; g.moveTo(0, y); g.lineTo(W, y); }
    for (let i = -16; i <= 16; i++) { g.moveTo(sx + i * W * 0.012, hz); g.lineTo(sx + i * W * 0.075, H); }
    g.stroke();
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,63,208,0.25)'; g.lineWidth = Math.max(1.5, H * 0.014); g.stroke(); g.globalCompositeOperation = 'source-over';
  });
  // Radar Sweep: a radar scope on each door (rings, cross hairs, the sweep with its fading trail, blips) and half a
  // scope at the front of the hood with range lines back from it
  D('radar', (g, W, H, base, acc) => {
    const c = pick(acc, '#41ff7a'), rnd = U.rng(11);
    const scope = (x, y, R, k, a0) => {
      g.fillStyle = 'rgba(2,22,10,0.9)'; E(g, x, y, R, k); g.fill();
      for (let s = 0; s < 14; s++) {
        const a = a0 - s * 0.075; g.fillStyle = hexA(c, 0.55 * (1 - s / 14));
        g.beginPath(); g.moveTo(x, y); g.ellipse(x, y, R * k, R, 0, a - 0.075, a); g.closePath(); g.fill();
      }
      g.strokeStyle = hexA(c, 0.55); g.lineWidth = H * 0.004;
      for (let i = 1; i <= 3; i++) { E(g, x, y, (R * i) / 4, k); g.stroke(); }
      path(g, [[x - R * k, y], [x + R * k, y]]); g.stroke(); path(g, [[x, y - R], [x, y + R]]); g.stroke();
      g.strokeStyle = c; g.lineWidth = H * 0.009; path(g, [[x, y], [x + Math.cos(a0) * R * k, y + Math.sin(a0) * R]]); g.stroke();
      g.lineWidth = H * 0.012; E(g, x, y, R, k); g.stroke();
      for (let i = 0; i < 5; i++) { const a = a0 - 0.3 - rnd() * 4, rr = R * (0.25 + rnd() * 0.65); glowDot(g, x + Math.cos(a) * rr * k, y + Math.sin(a) * rr, H * 0.018, c, '#eaffea', k); }
    };
    scope(W * 0.42, H * 0.5, H * 0.16, 1.5, -0.6);
    scope(W * 0.14, H * 0.47, H * 0.08, 1.5, 2.2);
    g.strokeStyle = hexA(c, 0.5); g.lineWidth = H * 0.004;
    for (let i = 1; i <= 5; i++) { g.beginPath(); g.ellipse(W, 0, H * 0.07 * i, H * 0.07 * i, 0, Math.PI * 0.5, Math.PI); g.stroke(); }
    scope(W * 0.86, 0, H * 0.13, 1, 0.9);
  });
  // Spectrum Wave: rainbow waves of different lengths weaving through each other along the sides and over the top,
  // with bright points on their crests
  TD('spectrum', (g, W, H) => {
    const waves = [[2, 0.07, 0, 0.3], [3, 0.055, 1.1, 0.5], [4, 0.045, 2.3, 0.15], [5, 0.035, 0.6, 0.7], [6, 0.028, 1.9, 0.85]];
    const draw = (yc, scale) => waves.forEach(([k, a, ph, hf], i) => {
      const h = hf * 300, pts = []; for (let x = 0; x <= W + 0.5; x += W / 160) pts.push([x, H * (yc + a * scale * Math.sin(TAU * k * (x / W) + ph))]);
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [w, al] of [[0.03, 0.12], [0.014, 0.35], [0.006, 1]]) { g.strokeStyle = hsl(h, 100, 62, al); g.lineWidth = H * w * scale; path(g, pts); g.stroke(); }
      for (let j = 0; j < k; j++) { const x = ((j + 0.25 - ph / TAU) / k) * W, xx = ((x % W) + W) % W; glowDot(g, xx, H * (yc + a * scale * Math.sin(TAU * k * (xx / W) + ph)), H * 0.022 * scale, hsl(h, 100, 65), '#ffffff', 1.5); }
    });
    draw(0.5, 1); draw(0.14, 0.6);
  });
  // Neon Tiger: tiger stripes outlined in neon on a black body, each stripe running from the top over the edge and
  // down the side, tapering at both ends
  TDB('neontiger', (g, W, H, base) => { g.fillStyle = '#0b0b10'; g.fillRect(0, 0, W, H); g.fillStyle = hexA(base, 0.12); g.fillRect(0, 0, W, H); }, (g, W, H, base, acc) => {
    const c = pick(acc, '#ff7b1c'), rnd = U.rng(71);
    for (let i = 0; i < 18; i++) {
      const x0 = (i + 0.5) * (W / 18) + (rnd() - 0.5) * W * 0.02, len = 0.32 + rnd() * 0.18, lean = W * (rnd() - 0.5) * 0.04, w = H * (0.04 + rnd() * 0.03);
      const pts = []; for (let t = 0; t <= 1.001; t += 1 / 16) pts.push([x0 + lean * t + W * 0.012 * Math.sin(t * 5 + i), H * (0.08 + rnd() * 0.0 + len * 1.35 * t)]);
      const wf = (t) => w * 1.5 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.6) + 0.5;
      g.fillStyle = hexA(c, 0.22); ribbon(g, pts, wf); g.fill();
      neon(g, (gg) => ribbon(gg, pts, wf), c, H * 0.006);
    }
  });
  // Ghost Flames: pale, see-through flames licking back from the nose along the sides and over the hood, wisps
  // curling off them
  TD('ghostflames', (g, W, H, base, acc) => {
    const rnd = U.rng(97), hc = acc !== WHITE && hueOf(acc) != null ? hueOf(acc) : 195;
    const tongue = (x0, y, len, w, curl) => { g.beginPath(); g.moveTo(x0, y - w); g.bezierCurveTo(x0 - len * 0.4, y - w * 1.1, x0 - len * 0.7, y - w * 0.2 + curl, x0 - len, y - w * 0.6 + curl); g.quadraticCurveTo(x0 - len * 0.75, y + w * 0.3 + curl * 0.5, x0 - len * 0.5, y + w * 0.6); g.bezierCurveTo(x0 - len * 0.3, y + w * 0.9, x0 - len * 0.1, y + w, x0, y + w); g.closePath(); };
    const flame = (x0, y, len, w, curl, a) => {
      const gr = g.createLinearGradient(x0, 0, x0 - len, 0); gr.addColorStop(0, hsl(hc, 100, 85, a * 0.45)); gr.addColorStop(0.2, hsl(hc, 100, 80, a)); gr.addColorStop(0.55, hsl(hc, 100, 64, a * 0.7)); gr.addColorStop(0.8, hsl(hc + 20, 100, 60, a * 0.3)); gr.addColorStop(1, hsl(hc + 25, 100, 60, 0));
      tongue(x0, y, len, w, curl); g.fillStyle = gr; g.fill();
    };
    const x0 = W * 1.06;
    for (const [n, y0, dy, l0, l1, w, a] of [[7, 0.35, 0.055, 0.4, 0.62, 0.052, 0.85], [7, 0.37, 0.055, 0.28, 0.46, 0.03, 1], [4, 0.03, 0.07, 0.2, 0.32, 0.045, 0.8]]) for (let i = 0; i < n; i++) { const st = x0 - W * rnd() * 0.12; flame(st, H * (y0 + i * dy), W * (l0 + rnd() * (l1 - l0)), H * w, H * (rnd() - 0.5) * 0.06, a); }
    g.strokeStyle = hsl(hc, 100, 90, 0.35); g.lineWidth = Math.max(0.6, H * 0.004); g.lineCap = 'round';
    for (let i = 0; i < 14; i++) { const x = W * (0.35 + rnd() * 0.5), y = H * (0.32 + rnd() * 0.38), l = W * (0.04 + rnd() * 0.06); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - l * 0.4, y - H * 0.03, x - l * 0.7, y + H * 0.02, x - l, y - H * 0.015); g.stroke(); }
  });
  // Hex Core: dark hex plates over the lower sides with glowing seams, a reactor of hexes in hexes on each door
  D('hexcore', (g, W, H, base, acc) => {
    const c = pick(acc, '#38e8ff'), dk = sh(base, -0.62), rnd = U.rng(45), R = H * 0.055, k = 1.5;
    const hexP = (x, y, r, kk) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; g.lineTo(x + Math.cos(a) * r * kk, y + Math.sin(a) * r); } g.closePath(); };
    const dx = R * 1.5 * k, dy = R * Math.sqrt(3);
    for (let i = -1; i * dx < W + dx; i++) for (let j = 0; j < 6; j++) {
      const x = i * dx, y = H * 0.74 - j * dy + (i % 2 ? dy / 2 : 0), keep = 1.05 - j * 0.2;
      if (y < H * 0.3 || rnd() > keep) continue;
      g.fillStyle = hexA(dk, 0.92); hexP(x, y, R * 0.93, k); g.fill();
      g.strokeStyle = hexA(c, 0.3 + rnd() * 0.7); g.lineWidth = H * 0.006; g.stroke();
      if (rnd() < 0.2) { g.fillStyle = hexA(c, 0.5); hexP(x, y, R * 0.35, k); g.fill(); }
    }
    const x = W * 0.42, y = H * 0.48;
    g.fillStyle = hexA(dk, 0.95); hexP(x, y, R * 2.4, k); g.fill();
    for (let i = 4; i >= 1; i--) { g.strokeStyle = hexA(c, 0.25 + i * 0.18); g.lineWidth = H * (0.004 + i * 0.002); hexP(x, y, R * 0.55 * i, k); g.stroke(); }
    glowDot(g, x, y, R * 0.9, c, '#ffffff', k);
    g.strokeStyle = hexA(c, 0.5); g.lineWidth = H * 0.005;
    for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; path(g, [[x + Math.cos(a) * R * 0.55 * k, y + Math.sin(a) * R * 0.55], [x + Math.cos(a) * R * 2.4 * k, y + Math.sin(a) * R * 2.4]]); g.stroke(); }
  });
  // Cyclone: a storm seen from above on each door and the hood: cloud bands spiralling into a dark eye
  TD('cyclone', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(63);
    const storm = (x, y, R, k, dir) => {
      for (let arm = 0; arm < 4; arm++) for (let s = 0; s < 6; s++) {
        const a0 = (arm * TAU) / 4 + s * 0.08, pts = [];
        for (let t = 0; t <= 1.001; t += 1 / 40) { const a = a0 + dir * t * 7.5, r = R * (0.12 + 0.95 * t) * (1 + 0.06 * Math.sin(t * 13 + s)); pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r]); }
        g.strokeStyle = hexA(c, 0.12 + rnd() * 0.35); g.lineWidth = H * (0.006 + rnd() * 0.016); g.lineCap = 'round'; path(g, pts); g.stroke();
      }
      for (let i = 0; i < 18; i++) { const t = rnd(), a = rnd() * TAU, r = R * (0.2 + t * 0.8); soft(g, x + Math.cos(a) * r * k, y + Math.sin(a) * r, R * 0.14, hexA(c, 0.35), hexA(c, 0), k * 1.3); }
      g.fillStyle = sh(base, -0.55); E(g, x, y, R * 0.09, k); g.fill();
      g.strokeStyle = hexA(c, 0.9); g.lineWidth = H * 0.006; E(g, x, y, R * 0.12, k); g.stroke();
    };
    storm(W * 0.42, H * 0.5, H * 0.19, 1.5, 1); storm(W * 0.12, H * 0.48, H * 0.11, 1.5, 1); storm(W * 0.87, 0, H * 0.2, 1, -1);
  });
  // Glitch: the picture breaking up. Slices pulled sideways in red, cyan and the decal colour, dead blocks,
  // scanlines over the sides
  TD('glitchy', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(25);
    g.fillStyle = 'rgba(0,0,0,0.14)'; for (let y = H * 0.3; y < H * 0.76; y += H * 0.014) g.fillRect(0, y, W, Math.max(0.6, H * 0.004));
    const slice = (x, y, w, h) => { const o = W * 0.006; g.fillStyle = 'rgba(0,255,255,0.75)'; g.fillRect(x - o, y, w, h); g.fillStyle = 'rgba(255,0,90,0.75)'; g.fillRect(x + o, y, w, h); g.fillStyle = c; g.fillRect(x, y, w, h); };
    for (const [y0, y1, n] of [[0.36, 0.46, 12], [0.5, 0.58, 10], [0.62, 0.7, 8], [0.03, 0.26, 10]]) for (let i = 0; i < n; i++) slice(rnd() * W, H * (y0 + rnd() * (y1 - y0)), W * (0.03 + rnd() * rnd() * 0.3), H * (0.006 + rnd() * 0.03));
    for (let i = 0; i < 40; i++) { const s = H * (0.012 + rnd() * 0.02); g.fillStyle = rnd() < 0.5 ? c : '#0a0a0c'; g.fillRect(rnd() * W, H * (0.3 + rnd() * 0.45), s * 1.5, s); }
  });
  // Toxic Drip: glowing goo running over the roof edge and down the sides in drips with bulbs, a puddle at the front
  // of the hood dripping out to its edges, a hazard symbol on each door
  D('toxicdrip', (g, W, H, base, acc) => {
    const gc = pick(acc, '#5cff12'), rnd = U.rng(77), hi = 'rgba(255,255,255,0.55)';
    g.fillStyle = gc; g.beginPath(); g.moveTo(0, H * 0.25);
    for (let x = 0; x <= W; x += W / 100) g.lineTo(x, H * (0.33 + 0.015 * Math.sin(x * 0.07) + 0.01 * Math.sin(x * 0.19)));
    g.lineTo(W, H * 0.25); g.closePath(); g.fill();
    for (let i = 0; i < 24; i++) {
      const x = rnd() * W, w = H * (0.016 + rnd() * 0.022) * 1.5, l = H * (0.05 + rnd() * rnd() * 0.32), y = H * 0.32;
      g.fillStyle = gc; g.fillRect(x - w / 2, y, w, l); E(g, x, y + l, w * 0.62 / 1.5); g.fill();
      g.fillStyle = hi; g.fillRect(x - w * 0.3, y + H * 0.01, Math.max(0.6, w * 0.15), l * 0.7);
    }
    g.fillStyle = gc; blob(g, W * 0.87, H * 0.01, H * 0.09, rnd, 10, 1.6); g.fill();
    for (let i = 0; i < 6; i++) { const x = W * (0.79 + rnd() * 0.16), w = H * (0.016 + rnd() * 0.012), l = H * (0.07 + rnd() * 0.16); g.fillRect(x - w / 2, H * 0.04, w, l); E(g, x, H * 0.04 + l, w * 0.62, 1); g.fill(); }
    // the hazard symbol, drawn on its own so its cut-outs don't cut the paint
    const S = Math.ceil(H * 0.36), T = U.canvas(S, S), tg = T.g, cx = S / 2, cy = S / 2, r = S * 0.24;
    tg.fillStyle = gc;
    for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k * TAU) / 3; tg.beginPath(); tg.arc(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.72, 0, TAU); tg.fill(); }
    tg.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k * TAU) / 3; tg.beginPath(); tg.arc(cx + Math.cos(a) * r * 0.84, cy + Math.sin(a) * r * 0.84, r * 0.52, 0, TAU); tg.fill(); tg.save(); tg.translate(cx, cy); tg.rotate(a + Math.PI / 3); tg.fillRect(r * 0.05, -r * 0.05, r * 1.3, r * 0.1); tg.restore(); }
    tg.beginPath(); tg.arc(cx, cy, r * 0.2, 0, TAU); tg.fill();
    tg.globalCompositeOperation = 'source-over'; tg.strokeStyle = gc; tg.lineWidth = r * 0.12; tg.beginPath(); tg.arc(cx, cy, r * 0.42, 0, TAU); tg.stroke();
    g.drawImage(T.c, W * 0.42 - S * 0.75, H * 0.5 - S / 2, S * 1.5, S);
  });
  // Checkered Rush: a checkered flag rippling along each side (the squares catch the light as it waves) and a
  // checkered strip down the middle of the top
  TD('checkerrun', (g, W, H, base, acc) => {
    const c = col(acc), dark = '#141416', s = H * 0.05, ncol = Math.round(W / (s * 1.5)), cw = W / ncol, y0 = H * 0.42;
    const off = (x) => H * 0.03 * Math.sin(TAU * 3 * (x / W)), slope = (x) => Math.cos(TAU * 3 * (x / W));
    for (let i = 0; i < ncol; i++) for (let j = 0; j < 4; j++) {
      const xa = i * cw, xb = xa + cw, ya = y0 + j * s, light = -0.28 * slope(xa + cw / 2);
      g.fillStyle = (i + j) % 2 ? sh(dark, Math.max(0, light) * 0.6) : sh(c, light);
      g.beginPath(); g.moveTo(xa, ya + off(xa)); g.lineTo(xb + 0.4, ya + off(xb)); g.lineTo(xb + 0.4, ya + s + off(xb) + 0.4); g.lineTo(xa, ya + s + off(xa) + 0.4); g.closePath(); g.fill();
    }
    const t = H * 0.034, n2 = Math.round(W / t), tw = W / n2;
    for (let i = 0; i < n2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? dark : c; g.fillRect(i * tw, j * t, tw + 0.4, t + 0.4); }
  });
  // Fireworks Show: bursts going off over the sides and the top: streaks with sparkling tips in gold, pink, cyan and
  // the decal colour, trails rising from the sills
  TD('fireworkshow', (g, W, H, base, acc) => {
    const rnd = U.rng(19), cs = ['#ffd23f', '#ff4fb0', '#4fd8ff', pick(acc, '#9dff5a')];
    const burst = (x, y, R, k, cc) => {
      const n = 22 + Math.floor(rnd() * 8);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rnd() * 0.1, r0 = R * 0.15, r1 = R * (0.75 + rnd() * 0.3), xa = x + Math.cos(a) * r0 * k, ya = y + Math.sin(a) * r0, xb = x + Math.cos(a) * r1 * k, yb = y + Math.sin(a) * r1 + R * 0.08;
        const gr = g.createLinearGradient(xa, ya, xb, yb); gr.addColorStop(0, hexA(cc, 0)); gr.addColorStop(1, cc);
        g.strokeStyle = gr; g.lineWidth = H * 0.007; g.lineCap = 'round'; path(g, [[xa, ya], [xb, yb]]); g.stroke();
        g.fillStyle = '#ffffff'; E(g, xb, yb, H * 0.006, k); g.fill();
      }
      glowDot(g, x, y, R * 0.35, cc, '#ffffff', k);
      for (let i = 0; i < 8; i++) { g.fillStyle = hexA(cc, 0.8); E(g, x + (rnd() - 0.5) * R * k, y + R * (0.9 + rnd() * 0.6), H * 0.004, k); g.fill(); }
    };
    [[0.1, 0.44, 0.13], [0.3, 0.52, 0.16], [0.5, 0.42, 0.12], [0.67, 0.5, 0.14], [0.86, 0.43, 0.11]].forEach(([u, v, r], i) => {
      const cc = cs[i % 4], x = u * W, y = v * H, R = r * H;
      g.strokeStyle = hexA(cc, 0.45); g.lineWidth = H * 0.004; g.beginPath(); g.moveTo(x + R * 0.4, H * 0.75); g.quadraticCurveTo(x + R * 0.5, y + R, x, y); g.stroke();
      burst(x, y, R, 1.5, cc);
    });
    burst(W * 0.3, H * 0.08, H * 0.13, 1, cs[1]); burst(W * 0.84, H * 0.06, H * 0.14, 1, cs[0]);
  });
  // Starfield: a clear night sky: a milky way band across the sides, stars by the hundred, a few bright ones with
  // flares, three constellations and a couple of shooting stars
  TDB('starfield', (g, W, H, base) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, sh(base, -0.84)); bg.addColorStop(0.5, '#060a1c'); bg.addColorStop(1, '#02030a');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
  }, (g, W, H) => {
    const rnd = U.rng(5), band = (x) => H * (0.48 + 0.1 * Math.sin(TAU * (x / W) + 0.5));
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { const x = (i / 26) * W; soft(g, x, band(x), H * 0.09, 'rgba(150,170,255,0.09)', 'rgba(150,170,255,0)', 2.4); }
    g.fillStyle = '#ffffff';
    for (let i = 0, n = W <= 256 ? 200 : 360; i < n; i++) { const x = rnd() * W, y = band(x) + (rnd() + rnd() - 1) * H * 0.12, r = H * (0.0012 + rnd() * 0.003); g.globalAlpha = 0.25 + rnd() * 0.5; g.fillRect(x, y, r * 1.5 + 0.4, r + 0.4); }
    for (let i = 0, n = W <= 256 ? 130 : 220; i < n; i++) { const r = H * (0.0015 + rnd() * rnd() * 0.006); g.globalAlpha = 0.35 + rnd() * 0.65; g.fillRect(rnd() * W, rnd() * H, r * 1.5 + 0.4, r + 0.4); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) { const x = rnd() * W, y = rnd() * H * 0.8, r = H * (0.02 + rnd() * 0.015); glowDot(g, x, y, r, '#cfe0ff', '#ffffff', 1.5); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(x - r * 2.6, y - 0.5, r * 5.2, 1); g.fillRect(x - 0.5, y - r * 1.8, 1, r * 3.6); }
    for (let k = 0; k < 3; k++) {
      const x0 = W * (0.1 + k * 0.3), y0 = H * (0.3 + rnd() * 0.25), pts = [];
      for (let i = 0; i < 5; i++) pts.push([x0 + W * (i * 0.04 + rnd() * 0.02), y0 + H * (rnd() - 0.5) * 0.16]);
      g.strokeStyle = 'rgba(180,200,255,0.35)'; g.lineWidth = Math.max(0.6, H * 0.0025); path(g, pts); g.stroke();
      for (const [x, y] of pts) glowDot(g, x, y, H * 0.012, '#dfe8ff', '#ffffff', 1.5);
    }
    for (const [u, v] of [[0.2, 0.1], [0.65, 0.36]]) { const x = u * W, y = v * H, gr = g.createLinearGradient(x - W * 0.12, y - H * 0.05, x, y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)'); g.strokeStyle = gr; g.lineWidth = Math.max(0.8, H * 0.005); path(g, [[x - W * 0.12, y - H * 0.05], [x, y]]); g.stroke(); }
  });
  // (2026-12-03: the still patterns that cover the car evenly wrap round it in one piece, no mirror line on the roof:
  // js/carmodels.js M.WRAP1. The ones drawn as a layout keep their matching sides)
  if (M.WRAP1) for (const n of ['camo', 'splatter', 'hex', 'carbon', 'scales', 'nebula', 'warp', 'molten', 'prism', 'coderain', 'topo', 'polka', 'leopard', 'digicamo', 'hazardcamo', 'stickerbomb', 'glitchcamo', 'starspeck', 'starfield', 'shattered', 'anglecut', 'scribble']) M.WRAP1.add(n);
})(window.BL);
