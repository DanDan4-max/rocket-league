'use strict';
// Rocket League (fan remake) - the older decals redrawn (2026-11-29: "rework the existing decals that were not fixed
// to make them better"). Same names, so everyone who owns one gets the new look. Each was looked at on the Fennec
// and drawn again for where things really land on a car (measured with a labelled grid):
//   x (left to right)  0 the tail ... 0.1-0.5 the roof ... 0.5-0.7 the windscreen ... 0.7-1 the hood, the nose at 1
//   y (top to bottom)  0 the centre line over the roof and hood ... ~0.3 the edge of the top ... 0.3-0.72 the sides
//                      ... the sills ... 1 underneath
// Both sides get the same picture (mirrored), so there's no lettering that would read backwards on one of them.
// On the sides a canvas pixel is about 1.5 times taller than it is wide, so round things are drawn 1.5 times wider.
// The moving ones still tile left to right (they scroll along the car); the ones that also move up, down and round
// tile both ways (js/carmodels.js M.MOVE2D).
(function (BL) {
  const U = BL.util, TAU = Math.PI * 2, M = BL.Models;
  const D = (M && M.registerDecal) || (() => {});
  const WHITE = '#f5f5f5';
  const pick = (acc, d) => (acc === WHITE ? d : acc);
  const sh = (c, k) => U.shade(c, k), hexA = (c, a) => U.hexA(c, a);
  const wrapCanvas = {};
  const wrapped = (both) => (fn) => (g, W, H, base, acc) => {
    const mx = Math.round(W * 0.35), my = both ? Math.round(H * 0.35) : 0, key = W + 'x' + H + (both ? 'b' : '');
    const B = wrapCanvas[key] || (wrapCanvas[key] = U.canvas(W + 2 * mx, H + 2 * my));
    B.g.setTransform(1, 0, 0, 1, 0, 0); B.g.clearRect(0, 0, W + 2 * mx, H + 2 * my);
    B.g.save(); B.g.translate(mx, my); fn(B.g, W, H, base, acc); B.g.restore();
    for (const dx of [-1, 0, 1]) for (const dy of (both ? [-1, 0, 1] : [0])) g.drawImage(B.c, dx * W - mx, dy * H - my);
  };
  const TD = (name, fn) => D(name, wrapped(false)(fn));
  const TD2 = (name, fn) => { D(name, wrapped(true)(fn)); if (M && M.MOVE2D) M.MOVE2D.add(name); };
  const col = (acc) => (acc === WHITE ? '#f6f6f8' : acc);
  // a circle as it looks on the side of the car
  const E = (g, x, y, r, k) => { g.beginPath(); g.ellipse(x, y, r * (k || 1.5), r, 0, 0, TAU); };
  const poly = (g, W, H, pts) => { g.beginPath(); pts.forEach(([u, v], i) => (i ? g.lineTo(u * W, v * H) : g.moveTo(u * W, v * H))); g.closePath(); };
  const glowDot = (g, x, y, r, c, core) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, core || '#ffffff'); gr.addColorStop(0.3, c); gr.addColorStop(1, hexA(c, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const star5 = (g, x, y, s, t) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU - Math.PI / 2, r = k % 2 ? s * (t || 0.45) : s; g.lineTo(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r); } g.closePath(); };
  const heart = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y + s * 0.3); g.bezierCurveTo(x - s * 1.5, y - s * 0.35, x - s * 0.68, y - s * 1.05, x, y - s * 0.45); g.bezierCurveTo(x + s * 0.68, y - s * 1.05, x + s * 1.5, y - s * 0.35, x, y + s * 0.3); g.closePath(); };
  // points along a cubic curve
  const bez = (p0, p1, p2, p3, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, a = 1 - t; o.push([a * a * a * p0[0] + 3 * a * a * t * p1[0] + 3 * a * t * t * p2[0] + t * t * t * p3[0], a * a * a * p0[1] + 3 * a * a * t * p1[1] + 3 * a * t * t * p2[1] + t * t * t * p3[1]]); } return o; };
  // a shape along points, w wide at the start, tapering to a point at the end
  const taper = (g, pts, w, pow) => {
    const L = [], R = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (n - 1), ww = w * Math.pow(1 - t, pow || 0.8) / 2;
      L.push([pts[i][0] - (dy / l) * ww, pts[i][1] + (dx / l) * ww]); R.push([pts[i][0] + (dy / l) * ww, pts[i][1] - (dx / l) * ww]);
    }
    g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.closePath();
  };
  // a jagged line between two points (lightning): midpoint displacement
  const jag = (x1, y1, x2, y2, disp, depth, rnd) => {
    let pts = [[x1, y1], [x2, y2]];
    for (let d = 0; d < depth; d++) {
      const o = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], nx = -(b[1] - a[1]), ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1, k = (rnd() - 0.5) * disp; o.push([(a[0] + b[0]) / 2 + (nx / l) * k, (a[1] + b[1]) / 2 + (ny / l) * k], b); }
      pts = o; disp *= 0.55;
    }
    return pts;
  };
  const line = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
  const glowLine = (g, pts, c, w, glow) => { g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = hexA(c, 0.28); g.lineWidth = w * (glow || 3.4); line(g, pts); g.stroke(); g.strokeStyle = c; g.lineWidth = w; line(g, pts); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = Math.max(1, w * 0.35); line(g, pts); g.stroke(); };

  // ======================================================================= the plain ones
  // Two-Tone: the lower body in the decal colour, sweeping up toward the nose, with a pinstripe along the join
  D('twotone', (g, W, H, base, acc) => {
    const c = col(acc), edge = (o) => { g.beginPath(); g.moveTo(0, H * (0.6 + o)); g.bezierCurveTo(W * 0.35, H * (0.64 + o), W * 0.62, H * (0.5 + o), W, H * (0.34 + o)); };
    g.fillStyle = c; edge(0); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.lineWidth = H * 0.012; g.strokeStyle = sh(base, -0.5); edge(-0.004); g.stroke();
    g.lineWidth = H * 0.007; g.strokeStyle = c; edge(-0.045); g.stroke();
  });
  // Number 88: a racing roundel on each door and stripes down the middle of the roof and hood
  D('number', (g, W, H, base, acc) => {
    const c = col(acc), dk = sh(base, -0.55);
    g.fillStyle = c; g.fillRect(0, 0, W, H * 0.035); g.fillRect(0, H * 0.062, W, H * 0.016);
    const x = W * 0.42, y = H * 0.5, r = H * 0.13;
    g.fillStyle = dk; E(g, x, y, r * 1.14); g.fill(); g.fillStyle = c; E(g, x, y, r); g.fill();
    // (88: reads the same on both sides of the car)
    g.save(); g.translate(x, y + H * 0.008); g.scale(1.5, 1); g.font = '900 ' + Math.round(H * 0.17) + 'px Arial Black, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = H * 0.012; g.strokeStyle = dk; g.strokeText('88', 0, 0); g.fillStyle = base; g.fillText('88', 0, 0); g.restore();
  });
  // Hot Rod Flames: yellow-to-red flames with black outlines licking back from the nose along the sides and hood
  D('flames', (g, W, H, base, acc) => {
    const rnd = U.rng(31);
    const tongue = (x0, y, len, w, curl) => { g.beginPath(); g.moveTo(x0, y - w); g.bezierCurveTo(x0 - len * 0.4, y - w * 1.1, x0 - len * 0.7, y - w * 0.2 + curl, x0 - len, y - w * 0.6 + curl); g.quadraticCurveTo(x0 - len * 0.75, y + w * 0.3 + curl * 0.5, x0 - len * 0.5, y + w * 0.6); g.bezierCurveTo(x0 - len * 0.3, y + w * 0.9, x0 - len * 0.1, y + w, x0, y + w); g.closePath(); };
    const fire = (x0, y, len, w, curl) => {
      const gr = g.createLinearGradient(x0, 0, x0 - len, 0); gr.addColorStop(0, '#fff3a0'); gr.addColorStop(0.3, '#ffc21a'); gr.addColorStop(0.65, '#ff6a00'); gr.addColorStop(1, '#d01010');
      tongue(x0, y, len, w, curl); g.lineJoin = 'round'; g.lineWidth = H * 0.014; g.strokeStyle = '#1a0a04'; g.stroke(); g.fillStyle = gr; g.fill();
    };
    for (let i = 0; i < 7; i++) fire(W, H * (0.36 + i * 0.05), W * (0.26 + rnd() * 0.22) * (i === 3 ? 1.25 : 1), H * 0.036, H * (rnd() - 0.5) * 0.05);
    for (let i = 0; i < 4; i++) fire(W, H * (0.04 + i * 0.065), W * (0.15 + rnd() * 0.1), H * 0.032, H * (rnd() - 0.5) * 0.03);
  });
  // Storm Bolt: one big glowing bolt down each side and one across the hood
  D('lightning', (g, W, H, base, acc) => {
    const c = col(acc), bolt = (pts, w0, w1) => {
      const P = pts.map(([u, v]) => [u * W, v * H]);
      g.lineCap = 'round'; g.lineJoin = 'miter';
      for (const [k, cc] of [[2.6, hexA(c, 0.25)], [1, c]]) for (let i = 0; i < P.length - 1; i++) { const t = i / Math.max(1, P.length - 2); g.strokeStyle = cc; g.lineWidth = (w0 + (w1 - w0) * t) * k; g.beginPath(); g.moveTo(P[i][0], P[i][1]); g.lineTo(P[i + 1][0], P[i + 1][1]); g.stroke(); }
    };
    bolt([[0.04, 0.38], [0.2, 0.53], [0.27, 0.44], [0.45, 0.61], [0.52, 0.5], [0.7, 0.67], [0.76, 0.57], [0.96, 0.7]], H * 0.05, H * 0.014);
    bolt([[0.45, 0.61], [0.5, 0.7], [0.47, 0.73]], H * 0.018, H * 0.006);
    bolt([[0.27, 0.44], [0.33, 0.37]], H * 0.016, H * 0.006);
    bolt([[0.72, 0.24], [0.8, 0.1], [0.84, 0.18], [0.97, 0.03]], H * 0.04, H * 0.012);
  });
  // Tiger Claw: three torn claw gouges on each side, the rear quarter and the hood
  D('tiger', (g, W, H, base, acc) => {
    const c = col(acc), dk = sh(base, -0.62);
    const gouge = (u, v, len, w, ang, cc) => { g.save(); g.translate(u * W, v * H); g.rotate(ang); g.beginPath(); g.moveTo(-len / 2, 0); g.quadraticCurveTo(-len * 0.1, -w, len / 2, -w * 0.1); g.quadraticCurveTo(0, w * 0.35, -len / 2, 0); g.closePath(); g.fillStyle = cc; g.fill(); g.restore(); };
    const set = (u, v, len, w, ang, gap) => { for (let k = 0; k < 3; k++) { const du = Math.sin(ang) * gap * k * 0.5, dv = gap * k; gouge(u + du, v + dv, len * (k === 1 ? 1.1 : 0.92), w * 1.25, ang, dk); gouge(u + du, v + dv, len * (k === 1 ? 1.1 : 0.92) * 0.94, w, ang, c); } };
    set(0.62, 0.4, W * 0.24, H * 0.05, -0.42, 0.075);
    set(0.18, 0.42, W * 0.16, H * 0.04, -0.5, 0.07);
    set(0.86, 0.05, W * 0.14, H * 0.035, 0.25, 0.07);
  });
  // Chevron Rush: chevrons pointing forward along the sides, growing toward the nose, and down the hood
  D('chevron', (g, W, H, base, acc) => {
    const c = col(acc);
    const chev = (x, y, s, t) => { g.beginPath(); g.moveTo(x - s * 0.9, y - s); g.lineTo(x, y); g.lineTo(x - s * 0.9, y + s); g.lineTo(x - s * 0.9 - t, y + s); g.lineTo(x - t, y); g.lineTo(x - s * 0.9 - t, y - s); g.closePath(); };
    for (let i = 0; i < 8; i++) { const s = H * (0.05 + i * 0.011); g.fillStyle = hexA(c, 0.35 + i * 0.09); chev(W * (0.1 + i * 0.105), H * 0.52, s, W * (0.014 + i * 0.002)); g.fill(); }
    // (on the hood each is half a chevron from the centre line: the two sides make the whole one)
    g.fillStyle = c;
    for (const u of [0.78, 0.86, 0.94]) { const s = H * 0.22, t = W * 0.022, x = W * u; g.beginPath(); g.moveTo(x, 0); g.lineTo(x - s * 0.9, s); g.lineTo(x - s * 0.9 - t, s); g.lineTo(x - t, 0); g.closePath(); g.fill(); }
  });
  // Shockwaves: rings rippling out from the front wheel along the side, and from the nose over the hood
  D('waves', (g, W, H, base, acc) => {
    const c = col(acc);
    g.save(); g.beginPath(); g.rect(0, H * 0.3, W, H * 0.46); g.clip();
    for (let k = 1; k <= 9; k++) { g.strokeStyle = hexA(c, Math.max(0.15, 1 - k * 0.09)); g.lineWidth = H * Math.max(0.005, 0.024 - k * 0.002); E(g, W * 0.82, H * 0.8, H * (0.06 + k * 0.065)); g.stroke(); }
    g.restore();
    g.save(); g.beginPath(); g.rect(W * 0.7, 0, W * 0.3, H * 0.3); g.clip();
    for (let k = 1; k <= 6; k++) { g.strokeStyle = hexA(c, 1 - k * 0.12); g.lineWidth = H * (0.02 - k * 0.002); E(g, W, 0, H * (0.05 + k * 0.045)); g.stroke(); }
    g.restore();
  });
  // Star Spangled: a navy top full of white stars, white stripes along the sides
  D('stars', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(5);
    g.fillStyle = '#1f2f78'; g.fillRect(W * 0.06, 0, W * 0.94, H * 0.29);
    g.fillStyle = c;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 26; i++) { const x = W * (0.08 + (i + (r % 2) * 0.5) * 0.035), y = H * (0.035 + r * 0.065); if (x < W * 0.99) { star5(g, x, y, H * 0.018); g.fill(); } }
    for (const v of [0.42, 0.52, 0.62]) g.fillRect(0, H * v, W, H * 0.045);
    g.fillStyle = hexA(c, 0.5); for (let i = 0; i < 6; i++) { star5(g, W * (0.2 + rnd() * 0.6), H * (0.34 + rnd() * 0.06), H * 0.012); g.fill(); }
  });
  // Blockade: blocks stacked up from the sills, thinning out toward the top, and a row along the hood edge
  D('blocks', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(19), cw = W / 48, ch = H / 28;
    for (let r = 0; r < 11; r++) for (let i = 0; i < 49; i++) { if (rnd() > 0.95 - r * 0.085) continue; const x = (i + (r % 2) * 0.5) * cw, y = H * 0.74 - (r + 1) * ch, w = cw * (rnd() < 0.25 ? 2 : 1); g.fillStyle = hexA(c, 0.55 + rnd() * 0.45); g.fillRect(x + cw * 0.08, y + ch * 0.1, w - cw * 0.16, ch * 0.8); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 14; i++) { if (rnd() > 0.8 - r * 0.2) continue; g.fillStyle = c; g.fillRect(W * 0.72 + (i + (r % 2) * 0.5) * cw, H * 0.28 - (r + 1) * ch, cw * 0.84, ch * 0.8); }
  });
  // Sawtooth: big saw teeth up from the sills and in from the hood edges
  D('tri', (g, W, H, base, acc) => {
    const c = col(acc), n = 26;
    g.fillStyle = c; g.fillRect(0, H * 0.72, W, H * 0.05);
    for (let i = 0; i < n; i++) { const x = (i / n) * W, w = W / n, h = H * (i % 2 ? 0.14 : 0.24); g.beginPath(); g.moveTo(x, H * 0.73); g.lineTo(x + w * 0.5, H * 0.73 - h); g.lineTo(x + w, H * 0.73); g.closePath(); g.fill(); }
    for (let i = 0; i < 8; i++) { const x = W * (0.72 + i * 0.035), w = W * 0.035; g.beginPath(); g.moveTo(x, H * 0.3); g.lineTo(x + w * 0.5, H * (i % 2 ? 0.2 : 0.15)); g.lineTo(x + w, H * 0.3); g.closePath(); g.fill(); }
  });
  // Tidal: a big wave rolling along the lower sides, layered, with foam on the crests
  D('wave2', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(23);
    const crest = (x, b, a, ph) => H * (b + a * Math.sin((x / W) * TAU * 2.5 + ph) + a * 0.35 * Math.sin((x / W) * TAU * 6 + ph * 2));
    for (const [b, a, ph, al] of [[0.48, 0.06, 0.4, 0.35], [0.55, 0.05, 1.6, 0.6], [0.62, 0.04, 2.9, 1]]) {
      g.fillStyle = hexA(c, al); g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += W / 120) g.lineTo(x, crest(x, b, a, ph));
      g.lineTo(W, H); g.closePath(); g.fill();
      g.fillStyle = hexA('#ffffff', Math.min(1, al + 0.3));
      for (let i = 0; i < 40; i++) { const x = rnd() * W, y = crest(x, b, a, ph) - H * rnd() * 0.03; E(g, x, y, H * (0.004 + rnd() * 0.008)); g.fill(); }
    }
  });
  // Scribbles: marker doodles all over: loops, spirals, zigzags, stars, smileys, arrows
  D('scribble', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(44);
    g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 30; i++) {
      const x = W * (0.05 + rnd() * 0.9), y = H * (0.06 + rnd() * 0.64), s = H * (0.05 + rnd() * 0.05), k = i % 6;
      g.lineWidth = H * (0.008 + rnd() * 0.006); g.beginPath();
      if (k === 0) { let a = rnd() * TAU, px = x, py = y; g.moveTo(px, py); for (let j = 0; j < 30; j++) { a += 0.6 + rnd() * 0.4; px += Math.cos(a) * s * 0.35 * 1.5 + s * 0.08; py += Math.sin(a) * s * 0.35; g.lineTo(px, py); } }
      else if (k === 1) { for (let t = 0; t < 14; t += 0.2) { const r = s * t / 14; g.lineTo(x + Math.cos(t) * r * 1.5, y + Math.sin(t) * r); } }
      else if (k === 2) { g.moveTo(x - s * 1.5, y); for (let j = 1; j <= 7; j++) g.lineTo(x - s * 1.5 + j * s * 0.45, y + (j % 2 ? -s * 0.5 : s * 0.5)); }
      else if (k === 3) { for (let j = 0; j <= 5; j++) { const a = -Math.PI / 2 + j * (TAU * 2 / 5); g.lineTo(x + Math.cos(a) * s * 1.5, y + Math.sin(a) * s); } }
      else if (k === 4) { g.ellipse(x, y, s * 1.5, s, 0, 0, TAU); g.moveTo(x - s * 0.5, y - s * 0.25); g.lineTo(x - s * 0.45, y - s * 0.2); g.moveTo(x + s * 0.5, y - s * 0.25); g.lineTo(x + s * 0.45, y - s * 0.2); g.moveTo(x - s * 0.8, y + s * 0.2); g.quadraticCurveTo(x, y + s * 0.8, x + s * 0.8, y + s * 0.2); }
      else { g.moveTo(x - s * 1.5, y + s * 0.4); g.quadraticCurveTo(x, y - s * 0.6, x + s * 1.5, y); g.moveTo(x + s * 1.1, y - s * 0.4); g.lineTo(x + s * 1.5, y); g.lineTo(x + s * 1.0, y + s * 0.35); }
      g.stroke();
    }
  });
  // Turbo Script: bold italic swooshes sweeping up from the front fender along each side, a turbine roundel on the
  // door, a swoosh over the hood
  D('turbo', (g, W, H, base, acc) => {
    const c = col(acc), dk = sh(base, -0.55);
    for (const [o, w] of [[0, 0.07], [0.075, 0.045], [0.135, 0.028]]) { taper(g, bez([W * 0.96, H * (0.66 - o * 0.4)], [W * 0.7, H * (0.7 - o)], [W * 0.45, H * (0.5 - o)], [W * 0.06, H * (0.4 - o * 0.6)], 50), H * w, 0.9); g.fillStyle = c; g.fill(); }
    // the turbine: blades round a hub on the door
    const x = W * 0.44, y = H * 0.56, r = H * 0.085;
    g.fillStyle = dk; E(g, x, y, r * 1.18); g.fill(); g.fillStyle = c; E(g, x, y, r); g.fill();
    g.fillStyle = dk; for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.25 * 1.5, y + Math.sin(a) * r * 0.25); g.quadraticCurveTo(x + Math.cos(a + 0.5) * r * 0.75 * 1.5, y + Math.sin(a + 0.5) * r * 0.75, x + Math.cos(a + 0.9) * r * 0.92 * 1.5, y + Math.sin(a + 0.9) * r * 0.92); g.lineTo(x + Math.cos(a + 1.15) * r * 0.9 * 1.5, y + Math.sin(a + 1.15) * r * 0.9); g.quadraticCurveTo(x + Math.cos(a + 0.6) * r * 0.55 * 1.5, y + Math.sin(a + 0.6) * r * 0.55, x + Math.cos(a + 0.3) * r * 0.25 * 1.5, y + Math.sin(a + 0.3) * r * 0.25); g.fill(); }
    g.fillStyle = c; E(g, x, y, r * 0.22); g.fill();
    taper(g, bez([W * 0.99, H * 0.06], [W * 0.9, H * 0.02], [W * 0.82, H * 0.22], [W * 0.72, H * 0.24], 30), H * 0.06, 0.9); g.fillStyle = c; g.fill();
  });
  // Fangs: a monster's grin along the front of each side: dark mouth, white fangs top and bottom
  D('fang', (g, W, H, base, acc) => {
    const c = col(acc);
    g.fillStyle = sh(base, -0.6); g.beginPath(); g.moveTo(W, H * 0.32); g.lineTo(W * 0.7, H * 0.33); g.bezierCurveTo(W * 0.6, H * 0.36, W * 0.58, H * 0.66, W * 0.68, H * 0.72); g.lineTo(W, H * 0.72); g.closePath(); g.fill();
    g.fillStyle = c;
    const fangs = (u0, u1, vb, dir, n, len) => { for (let i = 0; i < n; i++) { const x = W * (u0 + (u1 - u0) * i / n), w = W * (u1 - u0) / n, h = H * len * (i % 2 ? 0.62 : 1) * (0.7 + 0.3 * i / n); g.beginPath(); g.moveTo(x, H * vb); g.quadraticCurveTo(x + w * 0.12, H * vb + dir * h * 0.6, x + w * 0.55, H * vb + dir * h); g.quadraticCurveTo(x + w * 0.9, H * vb + dir * h * 0.5, x + w, H * vb); g.closePath(); g.fill(); } };
    fangs(0.66, 1, 0.33, 1, 9, 0.2); fangs(0.69, 1, 0.72, -1, 8, 0.13);
    g.fillRect(W * 0.66, H * 0.31, W * 0.34, H * 0.025);
  });
  // Harvest: autumn maple leaves in orange, red, gold and brown, piled up toward the sills
  D('harvest', (g, W, H, base, acc) => {
    const rnd = U.rng(52), cols = ['#e8591a', '#c62d12', '#f2a31b', '#8a3a10', '#d9761e'];
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W, y = H * (0.08 + Math.pow(rnd(), 0.6) * 0.66), s = H * (0.03 + rnd() * 0.035), c = cols[i % cols.length];
      g.save(); g.translate(x, y); g.scale(1.5, 1); g.rotate(rnd() * TAU);
      g.fillStyle = c; g.beginPath();
      for (let k = 0; k <= 20; k++) { const a = -Math.PI / 2 + (k / 20) * TAU, lobe = Math.abs(Math.cos((a + Math.PI / 2) * 2.5)), r = s * (0.45 + 0.6 * lobe) * (k % 2 ? 0.82 : 1); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath(); g.fill();
      g.strokeStyle = sh(c, -0.35); g.lineWidth = s * 0.07; g.beginPath();
      for (const a of [-Math.PI / 2, -Math.PI / 2 + 1.25, -Math.PI / 2 - 1.25, -Math.PI / 2 + 2.4, -Math.PI / 2 - 2.4]) { g.moveTo(0, 0); g.lineTo(Math.cos(a) * s * 0.85, Math.sin(a) * s * 0.85); }
      g.moveTo(0, 0); g.lineTo(0, s * 0.7); g.stroke();
      g.restore();
    }
  });
  // Frostbite: frost ferns growing up from the sills and down from the roof edge, icy along the bottom
  D('frost', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(77), lw = Math.max(1, H / 320);
    const gr = g.createLinearGradient(0, H * 0.76, 0, H * 0.5); gr.addColorStop(0, hexA('#dff4ff', 0.75)); gr.addColorStop(1, hexA('#dff4ff', 0)); g.fillStyle = gr; g.fillRect(0, H * 0.5, W, H * 0.3);
    g.strokeStyle = c; g.lineCap = 'round';
    const branch = (x, y, a, len, d) => { if (d === 0 || len < 1.5) return; const x2 = x + Math.cos(a) * len * 1.5, y2 = y + Math.sin(a) * len; g.lineWidth = lw * d * 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); branch(x2, y2, a + (rnd() - 0.5) * 0.3, len * 0.78, d - 1); branch(x2, y2, a + 0.75 + rnd() * 0.2, len * 0.42, d - 1); branch(x2, y2, a - 0.75 - rnd() * 0.2, len * 0.42, d - 1); };
    for (let i = 0; i < 22; i++) branch(W * (i / 22 + rnd() * 0.03), H * 0.75, -Math.PI / 2 + (rnd() - 0.5) * 0.8, H * (0.05 + rnd() * 0.04), 5);
    for (let i = 0; i < 12; i++) branch(W * (0.05 + i / 12 * 0.95), H * 0.3, Math.PI / 2 + (rnd() - 0.5) * 0.8, H * (0.03 + rnd() * 0.025), 4);
    for (let i = 0; i < 5; i++) branch(W * (0.98 - rnd() * 0.02), H * (0.03 + i * 0.05), Math.PI + (rnd() - 0.5) * 0.6, H * 0.035, 4);
  });
  // Tribal Edge: one bold tribal blade sweeping back along each side, barbs curling off it, another over the hood
  D('tribal', (g, W, H, base, acc) => {
    const c = col(acc);
    g.fillStyle = c;
    taper(g, bez([W * 0.99, H * 0.56], [W * 0.7, H * 0.66], [W * 0.45, H * 0.34], [W * 0.1, H * 0.44], 60), H * 0.11, 0.9); g.fill();
    for (const [t, up, len] of [[0.2, -1, 0.18], [0.35, 1, 0.14], [0.5, -1, 0.16], [0.66, 1, 0.12], [0.8, -1, 0.1]]) {
      const p = bez([W * 0.99, H * 0.56], [W * 0.7, H * 0.66], [W * 0.45, H * 0.34], [W * 0.1, H * 0.44], 20)[Math.round(t * 20)];
      taper(g, bez(p, [p[0] - W * 0.03, p[1] + up * H * len * 0.4], [p[0] - W * 0.08, p[1] + up * H * len * 0.9], [p[0] - W * 0.13, p[1] + up * H * len * 0.6], 20), H * 0.05, 0.85); g.fill();
    }
    taper(g, bez([W * 0.99, H * 0.04], [W * 0.9, H * 0.02], [W * 0.82, H * 0.26], [W * 0.7, H * 0.2], 40), H * 0.07, 0.9); g.fill();
    taper(g, bez([W * 0.93, H * 0.08], [W * 0.88, H * 0.18], [W * 0.84, H * 0.28], [W * 0.78, H * 0.3], 20), H * 0.035, 0.85); g.fill();
  });
  // Wild Spots: leopard rosettes (broken dark rings round a darker middle) all over
  D('leopard', (g, W, H, base, acc) => {
    const rnd = U.rng(61), ring = pick(acc, '#1e140c'), mid = sh(base, -0.18);
    for (let i = 0; i < 150; i++) {
      const x = rnd() * W, y = rnd() * H, r = H * (0.022 + rnd() * 0.028);
      if (i % 5 === 4) { g.fillStyle = ring; E(g, x, y, r * 0.35); g.fill(); continue; }
      g.fillStyle = mid; E(g, x, y, r * 0.75); g.fill();
      g.strokeStyle = ring; g.lineWidth = r * 0.4; g.lineCap = 'round';
      const n = 3 + Math.floor(rnd() * 3), a0 = rnd() * TAU;
      for (let k = 0; k < n; k++) { const a = a0 + (k / n) * TAU; g.beginPath(); g.ellipse(x, y, r * 1.5, r, 0, a, a + (TAU / n) * (0.55 + rnd() * 0.25)); g.stroke(); }
    }
  });
  // Great Wave: a deep blue wave along each side, white foam fingers clawing forward on its crests
  D('greatwave', (g, W, H, base, acc) => {
    const rnd = U.rng(9), dk = '#173a86', md = '#3a6fc4', foam = col(acc);
    const crest = (x) => H * (0.46 + 0.07 * Math.sin((x / W) * TAU * 2 + 1.2));
    g.fillStyle = dk; g.beginPath(); g.moveTo(0, H * 0.78); for (let x = 0; x <= W; x += W / 100) g.lineTo(x, crest(x)); g.lineTo(W, H * 0.78); g.closePath(); g.fill();
    g.strokeStyle = md; g.lineWidth = H * 0.008;
    for (let k = 1; k < 6; k++) { g.beginPath(); for (let x = 0; x <= W; x += W / 100) { const y = crest(x) + H * k * 0.045; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    g.strokeStyle = foam; g.lineCap = 'round';
    for (let p = 0; p < 2; p++) {
      const x0 = W * (0.75 * 0.5 / 2 + p * 0.5 - 0.06) + W * 0.04, y0 = crest(x0);
      for (let k = 0; k < 7; k++) { g.lineWidth = H * (0.018 - k * 0.0015); g.beginPath(); g.moveTo(x0 - W * 0.02 * k, y0 + H * 0.005 * k); g.quadraticCurveTo(x0 + W * 0.03 - W * 0.02 * k, y0 - H * 0.07, x0 + W * 0.055 - W * 0.018 * k, y0 - H * 0.02 + H * 0.01 * k); g.stroke(); }
      g.lineWidth = H * 0.012; g.beginPath(); for (let t = 0; t < 9; t += 0.15) { const r = H * 0.004 * t; g.lineTo(x0 + W * 0.01 + Math.cos(t) * r * 1.5, y0 + H * 0.05 + Math.sin(t) * r); } g.stroke();
    }
    g.fillStyle = foam; for (let i = 0; i < 70; i++) { const x = rnd() * W; E(g, x, crest(x) - H * rnd() * 0.06, H * (0.003 + rnd() * 0.006)); g.fill(); }
    g.fillStyle = dk; g.beginPath(); g.moveTo(W * 0.72, H * 0.3); g.quadraticCurveTo(W * 0.84, H * 0.08, W, H * 0.12); g.lineTo(W, H * 0.3); g.closePath(); g.fill();
    g.strokeStyle = foam; g.lineWidth = H * 0.01; g.beginPath(); g.moveTo(W * 0.72, H * 0.3); g.quadraticCurveTo(W * 0.84, H * 0.08, W, H * 0.12); g.stroke();
  });
  // Bone Zone: skulls and crossbones down the sides and over the hood
  D('skulls', (g, W, H, base, acc) => {
    const c = col(acc), dk = sh(base, -0.6);
    const skull = (x, y, s) => {
      g.save(); g.translate(x, y); g.scale(1.5, 1);
      g.fillStyle = c; g.lineCap = 'round';
      for (const a of [0.7, -0.7]) { g.save(); g.rotate(a); g.fillRect(-s * 1.15, -s * 0.12, s * 2.3, s * 0.24); for (const e of [-1.15, 1.15]) { g.beginPath(); g.arc(s * e, -s * 0.12, s * 0.17, 0, TAU); g.arc(s * e, s * 0.12, s * 0.17, 0, TAU); g.fill(); } g.restore(); }
      g.beginPath(); g.arc(0, -s * 0.15, s * 0.62, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(s * 0.34, s * 0.5); g.lineTo(-s * 0.34, s * 0.5); g.closePath(); g.fill();
      g.fillStyle = dk; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * s * 0.24, -s * 0.08, s * 0.16, s * 0.19, 0, 0, TAU); g.fill(); }
      g.beginPath(); g.moveTo(0, s * 0.12); g.lineTo(-s * 0.08, s * 0.26); g.lineTo(s * 0.08, s * 0.26); g.closePath(); g.fill();
      g.restore();
    };
    for (let i = 0; i < 8; i++) { skull(W * (0.08 + i * 0.12), H * 0.45, H * 0.06); skull(W * (0.14 + i * 0.12), H * 0.62, H * 0.05); }
    skull(W * 0.86, H * 0.14, H * 0.08); skull(W * 0.3, H * 0.13, H * 0.07);
  });
  // Shattered: three impacts with cracks spidering out from each, like smashed glass
  D('shattered', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(88);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [u, v, R] of [[0.42, 0.5, 0.34], [0.86, 0.12, 0.24], [0.14, 0.24, 0.22]]) {
      const x = u * W, y = v * H, n = 14, rays = [];
      for (let k = 0; k < n; k++) { const a = (k / n) * TAU + rnd() * 0.3, pts = [[x, y]]; let r = 0; while (r < R * H) { r += H * (0.02 + rnd() * 0.03); const aa = a + (rnd() - 0.5) * 0.25; pts.push([x + Math.cos(aa) * r * 1.5, y + Math.sin(aa) * r]); } rays.push(pts); }
      g.strokeStyle = hexA(sh(base, -0.6), 0.7); g.lineWidth = H * 0.008; for (const p of rays) { line(g, p.map(([a, b]) => [a + 1, b + 1])); g.stroke(); }
      g.strokeStyle = c; g.lineWidth = H * 0.005; for (const p of rays) { line(g, p); g.stroke(); }
      for (const ring of [2, 4, 6]) { g.beginPath(); for (let k = 0; k <= n; k++) { const p = rays[k % n][Math.min(ring, rays[k % n].length - 1)]; k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.lineWidth = H * 0.004; g.stroke(); }
      g.fillStyle = hexA(c, 0.5); for (let k = 0; k < 5; k++) { const p = rays[k * 2][1], q = rays[k * 2 + 1][1]; g.beginPath(); g.moveTo(x, y); g.lineTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.closePath(); g.fill(); }
    }
  });
  // Speed Lines: long streaks along the sides and hood, thick at the front, fading out behind
  D('speedlines', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(14);
    const streak = (x1, y, len, h) => { const gr = g.createLinearGradient(x1 - len, 0, x1, 0); gr.addColorStop(0, hexA(c, 0)); gr.addColorStop(1, c); g.fillStyle = gr; g.beginPath(); g.moveTo(x1 - len, y); g.lineTo(x1, y - h / 2); g.quadraticCurveTo(x1 + h * 0.8, y, x1, y + h / 2); g.closePath(); g.fill(); };
    for (let i = 0; i < 34; i++) streak(W * (0.3 + rnd() * 0.68), H * (0.34 + rnd() * 0.36), W * (0.12 + rnd() * 0.38), H * (0.006 + rnd() * 0.02));
    for (let i = 0; i < 9; i++) streak(W * (0.85 + rnd() * 0.14), H * (0.03 + rnd() * 0.24), W * (0.08 + rnd() * 0.16), H * (0.006 + rnd() * 0.014));
  });
  // Barcode: a big barcode on each door, a small one on the hood, ticks along the sills
  D('barcode', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(12);
    const code = (x0, x1, y0, y1) => { let x = x0; const u = (x1 - x0) / 120; g.fillStyle = c; g.fillRect(x, y0, u * 2, y1 - y0 + H * 0.02); x += u * 4; while (x < x1 - u * 6) { const w = u * (1 + Math.floor(rnd() * 4)); g.fillRect(x, y0, w, y1 - y0); x += w + u * (1 + Math.floor(rnd() * 3)); } g.fillRect(x1 - u * 2, y0, u * 2, y1 - y0 + H * 0.02); };
    code(W * 0.3, W * 0.58, H * 0.4, H * 0.62);
    code(W * 0.8, W * 0.94, H * 0.06, H * 0.2);
    g.fillStyle = c; g.fillRect(0, H * 0.7, W, H * 0.008); for (let i = 0; i < 60; i++) g.fillRect((i / 60) * W, H * 0.67, W * 0.002, H * (i % 5 ? 0.03 : 0.05));
  });
  // Polka: neat white polka dots all over
  D('polka', (g, W, H, base, acc) => {
    const c = col(acc);
    g.fillStyle = c;
    for (let r = 0; r < 13; r++) for (let i = 0; i < 31; i++) { E(g, (i + (r % 2) * 0.5) * W / 30, H * (0.035 + r * 0.075), H * 0.02); g.fill(); }
  });

  // ======================================================================= the moving ones
  // Inferno: the whole car smouldering, flames roaring up the sides from the sills
  TD('inferno', (g, W, H, base, acc) => {
    const rnd = U.rng(66);
    // (near-black, warming to a deep red glow toward the sills)
    let bg = g.createLinearGradient(0, 0, 0, H * 0.8); bg.addColorStop(0, '#120303'); bg.addColorStop(0.55, '#2a0604'); bg.addColorStop(1, '#4a0a04'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    let gr = g.createLinearGradient(0, H * 0.8, 0, H * 0.25); gr.addColorStop(0, 'rgba(255,110,0,0.95)'); gr.addColorStop(0.5, 'rgba(200,30,0,0.45)'); gr.addColorStop(1, 'rgba(120,0,0,0)'); g.fillStyle = gr; g.fillRect(0, H * 0.25, W, H * 0.55);
    const flame = (x, b, h, w, curl, cols) => { const fg = g.createLinearGradient(0, b, 0, b - h); cols.forEach((cc, i) => fg.addColorStop(i / (cols.length - 1), cc)); g.fillStyle = fg; g.beginPath(); g.moveTo(x - w, b); g.bezierCurveTo(x - w * 1.1, b - h * 0.4, x + w * 0.6 + curl * 0.3, b - h * 0.6, x + curl, b - h); g.bezierCurveTo(x + w * 0.4 + curl * 0.2, b - h * 0.55, x + w * 1.2, b - h * 0.35, x + w, b); g.closePath(); g.fill(); };
    for (let i = 0; i < 40; i++) flame((i / 40) * W + rnd() * W * 0.01, H * 0.78, H * (0.28 + rnd() * 0.18), W * (0.014 + rnd() * 0.01), W * (rnd() - 0.5) * 0.02, ['rgba(255,120,0,0.9)', 'rgba(220,40,0,0.85)', 'rgba(140,0,0,0)']);
    for (let i = 0; i < 52; i++) flame((i / 52) * W + rnd() * W * 0.01, H * 0.78, H * (0.12 + rnd() * 0.14), W * (0.008 + rnd() * 0.008), W * (rnd() - 0.5) * 0.012, ['#fff6b0', '#ffc21a', 'rgba(255,90,0,0.9)', 'rgba(255,40,0,0)']);
    for (let i = 0; i < 50; i++) glowDot(g, rnd() * W, H * (0.05 + rnd() * 0.55), H * (0.006 + rnd() * 0.012), '#ff7a1a', '#fff2a0');
  });
  // Galaxy Swirl: deep space with glowing nebula clouds, spiral galaxies and stars, slowly turning
  TD2('galaxy', (g, W, H, base, acc) => {
    const rnd = U.rng(7);
    g.fillStyle = '#05040c'; g.fillRect(0, 0, W, H);
    g.save(); g.filter = 'blur(' + Math.max(2, Math.round(H * 0.04)) + 'px)';
    for (let i = 0; i < 16; i++) { g.fillStyle = hexA(['#6a1aa0', '#1a3aa8', '#b02a7a', '#2a8aa8'][i % 4], 0.45); E(g, rnd() * W, rnd() * H, H * (0.08 + rnd() * 0.12)); g.fill(); }
    g.restore();
    for (let i = 0; i < 320; i++) { g.fillStyle = hexA('#ffffff', 0.3 + rnd() * 0.7); g.fillRect(rnd() * W, rnd() * H, Math.max(1, H * 0.003), Math.max(1, H * 0.003)); }
    for (const [u, v, R] of [[0.32, 0.5, 0.17], [0.78, 0.14, 0.12], [0.88, 0.6, 0.1]]) {
      const x = u * W, y = v * H;
      for (let i = 0; i < 520; i++) { const arm = i % 2, t = Math.pow(rnd(), 0.7), a = arm * Math.PI + t * 6 + (rnd() - 0.5) * 0.6, r = H * R * (0.1 + 0.9 * t); g.fillStyle = hexA(['#ffb8f0', '#c070ff', '#80b8ff', '#ffffff'][i % 4], 0.35 + 0.6 * (1 - t)); g.fillRect(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r, Math.max(1, H * 0.004), Math.max(1, H * 0.004)); }
      glowDot(g, x, y, H * R * 0.35, '#ffd8a0');
    }
  });
  // Data Stream: rows of glowing data packets racing along the sides and hood
  TD('datastream', (g, W, H, base, acc) => {
    const c = pick(acc, '#5ff6ff'), rnd = U.rng(3);
    g.fillStyle = hexA(sh(base, -0.55), 0.55); g.fillRect(0, H * 0.32, W, H * 0.42);
    const row = (y, h) => { let x = rnd() * W * 0.05; while (x < W) { const len = W * (0.004 + rnd() * 0.05), on = rnd(); if (on > 0.25) { g.fillStyle = hexA(c, 0.2); g.fillRect(x - h * 0.4, y - h * 0.4, len + h * 0.8, h * 1.8); g.fillStyle = on > 0.9 ? '#ffffff' : hexA(c, 0.45 + on * 0.55); g.fillRect(x, y, len, h); } x += len + W * (0.004 + rnd() * 0.03); } };
    for (let r = 0; r < 14; r++) row(H * (0.34 + r * 0.028), H * 0.012);
    for (let r = 0; r < 7; r++) row(H * (0.03 + r * 0.035), H * 0.01);
  });
  // Fizz: bubbles of every size rising up the car
  TD2('fizz', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(17);
    for (let i = 0; i < 120; i++) {
      const x = rnd() * W, y = rnd() * H, r = H * (0.008 + Math.pow(rnd(), 2) * 0.04);
      g.fillStyle = hexA(c, 0.12); E(g, x, y, r); g.fill();
      g.strokeStyle = hexA(c, 0.85); g.lineWidth = Math.max(1, r * 0.18); E(g, x, y, r); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.9)'; E(g, x - r * 0.55, y - r * 0.4, r * 0.22); g.fill();
    }
  });
  // Blizzard: snowflakes and snow blowing down and back over the car
  TD2('blizzard', (g, W, H, base, acc) => {
    const c = col(acc), rnd = U.rng(29);
    for (let i = 0; i < 260; i++) { g.fillStyle = hexA(c, 0.4 + rnd() * 0.6); E(g, rnd() * W, rnd() * H, H * (0.002 + rnd() * 0.005)); g.fill(); }
    g.strokeStyle = c; g.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const x = rnd() * W, y = rnd() * H, s = H * (0.018 + rnd() * 0.035);
      g.save(); g.translate(x, y); g.scale(1.5, 1); g.rotate(rnd()); g.lineWidth = s * 0.12; g.beginPath();
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, cs = Math.cos(a), sn = Math.sin(a); g.moveTo(0, 0); g.lineTo(cs * s, sn * s); for (const f of [0.5, 0.75]) { const bx = cs * s * f, by = sn * s * f, l = s * 0.25; g.moveTo(bx, by); g.lineTo(bx + Math.cos(a + 0.8) * l, by + Math.sin(a + 0.8) * l); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a - 0.8) * l, by + Math.sin(a - 0.8) * l); } }
      g.stroke(); g.restore();
    }
  });
  // Sakura Drift: cherry blossoms and petals drifting over the car
  TD2('sakura', (g, W, H, base, acc) => {
    const rnd = U.rng(41);
    const petal = (x, y, s, a) => { g.save(); g.translate(x, y); g.scale(1.5, 1); g.rotate(a); const gr = g.createLinearGradient(0, -s, 0, s); gr.addColorStop(0, '#ffe2ee'); gr.addColorStop(1, '#ff86b8'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s * 0.8, s * 0.2, -s * 0.5, -s * 0.8, -s * 0.12, -s * 0.9); g.lineTo(0, -s * 0.7); g.lineTo(s * 0.12, -s * 0.9); g.bezierCurveTo(s * 0.5, -s * 0.8, s * 0.8, s * 0.2, 0, s); g.fill(); g.restore(); };
    for (let i = 0; i < 130; i++) petal(rnd() * W, rnd() * H, H * (0.014 + rnd() * 0.018), rnd() * TAU);
    for (let i = 0; i < 18; i++) {
      const x = rnd() * W, y = rnd() * H, s = H * (0.02 + rnd() * 0.015), a0 = rnd() * TAU;
      g.save(); g.translate(x, y); g.scale(1, 1);
      for (let k = 0; k < 5; k++) { const a = a0 + (k / 5) * TAU; petal(Math.cos(a) * s * 1.5 * 0.9, Math.sin(a) * s * 0.9, s, a + Math.PI / 2); }
      g.restore(); g.fillStyle = '#ffd23f'; E(g, x, y, s * 0.3); g.fill();
    }
  });
  // Tesla Coil: branching arcs of electricity crackling over the car
  TD('tesla', (g, W, H, base, acc) => {
    const c = pick(acc, '#8ff4ff'), rnd = U.rng(57);
    g.fillStyle = hexA(sh(base, -0.5), 0.45); g.fillRect(0, 0, W, H);
    for (let k = 0; k < 9; k++) {
      const x1 = rnd() * W, y1 = H * (0.05 + rnd() * 0.65), x2 = x1 + W * (0.12 + rnd() * 0.2), y2 = H * (0.05 + rnd() * 0.65);
      const main = jag(x1, y1, x2, y2, H * 0.12, 6, rnd); glowLine(g, main, c, H * 0.008);
      for (let b = 0; b < 3; b++) { const p = main[Math.floor(rnd() * main.length)], q = jag(p[0], p[1], p[0] + W * (rnd() - 0.3) * 0.08, p[1] + H * (rnd() - 0.5) * 0.2, H * 0.05, 4, rnd); glowLine(g, q, c, H * 0.004); }
      glowDot(g, x1, y1, H * 0.03, c); glowDot(g, x2, y2, H * 0.03, c);
    }
  });
  // Heart Throb: glossy hearts beating on a heartbeat line along each side, little hearts over the top
  TD('heartthrob', (g, W, H, base, acc) => {
    const c = pick(acc, '#ff4f9a'), rnd = U.rng(13), y = H * 0.52, u = W / 4;
    const pts = [[0, y]];
    for (let i = 0; i < 4; i++) for (const [px, py] of [[0.32, 0], [0.37, -0.03], [0.41, 0], [0.45, 0.04], [0.5, -0.17], [0.55, 0.1], [0.59, 0], [0.66, -0.03], [0.72, 0], [1, 0]]) pts.push([i * u + u * px, y + H * py]);
    glowLine(g, pts, c, H * 0.016, 3);
    for (let i = 0; i < 4; i++) {
      const x = i * u + u * 0.84, s = H * 0.11;
      const gr = g.createLinearGradient(x, y - s, x, y + s * 0.4); gr.addColorStop(0, sh(c, 0.4)); gr.addColorStop(1, sh(c, -0.25));
      g.fillStyle = gr; heart(g, x, y - s * 0.05, s); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.75)'; E(g, x - s * 0.5, y - s * 0.45, s * 0.14); g.fill();
    }
    g.fillStyle = hexA(c, 0.85); for (let i = 0; i < 26; i++) { heart(g, rnd() * W, H * (0.03 + rnd() * 0.24), H * (0.015 + rnd() * 0.015)); g.fill(); }
  });
  // Audio Wave: a big audio waveform along each side and a thin one down the hood
  TD('waveform', (g, W, H, base, acc) => {
    const c = col(acc), c2 = pick(acc, '#5fe8ff'), n = 96, y = H * 0.52;
    for (let i = 0; i < n; i++) {
      const t = i / n, h = H * 0.17 * (0.12 + Math.abs(Math.sin(t * TAU * 3) * Math.cos(t * TAU * 7)) * 0.7 + 0.18 * Math.abs(Math.sin(t * TAU * 19))), x = t * W, w = (W / n) * 0.55;
      const gr = g.createLinearGradient(0, y - h, 0, y + h); gr.addColorStop(0, c2); gr.addColorStop(0.5, c); gr.addColorStop(1, c2);
      g.fillStyle = gr; g.fillRect(x, y - h, w, h * 2);
    }
    g.strokeStyle = c; g.lineWidth = H * 0.006; g.beginPath();
    for (let x = 0; x <= W; x += W / 300) { const t = x / W, yy = H * 0.14 + H * 0.06 * Math.sin(t * TAU * 12) * Math.sin(t * TAU * 2); x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke();
  });
  // Bass Drop: equalizer bars rising from the sills in green, yellow and red, white peak caps
  TD('equalizer', (g, W, H, base, acc) => {
    const n = 44, bw = W / n, segH = H * 0.03;
    for (let i = 0; i < n; i++) {
      const t = i / n, lv = Math.round(3 + 7 * Math.abs(Math.sin(t * TAU * 2 + 0.6) * Math.cos(t * TAU * 5)) + 3 * Math.abs(Math.sin(t * TAU * 11)));
      for (let k = 0; k < lv; k++) { g.fillStyle = k < 6 ? '#3dff6a' : k < 9 ? '#ffe23a' : '#ff3b3b'; g.fillRect(i * bw + bw * 0.12, H * 0.73 - (k + 1) * segH, bw * 0.76, segH * 0.72); }
      g.fillStyle = '#ffffff'; g.fillRect(i * bw + bw * 0.12, H * 0.73 - (lv + 2) * segH, bw * 0.76, segH * 0.4);
    }
  });
  // Storm Front: dark storm clouds over the top, bolts striking down the sides, rain streaking past
  TD('storm', (g, W, H, base, acc) => {
    const c = pick(acc, '#d8ecff'), rnd = U.rng(31);
    g.strokeStyle = 'rgba(200,220,255,0.28)'; g.lineWidth = Math.max(1, H * 0.003);
    for (let i = 0; i < 110; i++) { const x = rnd() * W, y = H * (0.3 + rnd() * 0.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x - W * 0.012, y + H * 0.06); g.stroke(); }
    g.save(); g.filter = 'blur(' + Math.max(1, Math.round(H * 0.015)) + 'px)';
    const puffs = []; for (let i = 0; i < 46; i++) puffs.push([rnd() * W, H * (0.04 + rnd() * 0.26), H * (0.04 + rnd() * 0.06)]);
    for (const [x, y, r] of puffs) { g.fillStyle = hexA('#1c1f2a', 0.95); E(g, x, y, r); g.fill(); }
    for (const [x, y, r] of puffs) { g.fillStyle = hexA('#5a6378', 0.55); E(g, x - r * 0.3, y - r * 0.35, r * 0.6); g.fill(); }
    g.restore();
    for (let k = 0; k < 5; k++) { const x = W * (k / 5 + rnd() * 0.1), p = jag(x, H * 0.3, x + W * (rnd() - 0.5) * 0.08, H * 0.74, H * 0.1, 5, rnd); glowLine(g, p, c, H * 0.007); }
  });
  // Grid Runner: a neon grid on a dark body, light trails turning hard corners along it
  TD('tron', (g, W, H, base, acc) => {
    const c = pick(acc, '#3ff4ff'), rnd = U.rng(8);
    g.fillStyle = 'rgba(6,10,18,0.9)'; g.fillRect(0, 0, W, H);
    g.strokeStyle = hexA(c, 0.3); g.lineWidth = Math.max(1, H * 0.003);
    for (let i = 0; i <= 32; i++) { g.beginPath(); g.moveTo((i / 32) * W, 0); g.lineTo((i / 32) * W, H); g.stroke(); }
    for (let j = 0; j <= 16; j++) { g.beginPath(); g.moveTo(0, (j / 16) * H); g.lineTo(W, (j / 16) * H); g.stroke(); }
    for (let k = 0; k < 6; k++) {
      let x = Math.floor(rnd() * 32) * W / 32, y = Math.floor(rnd() * 12 + 2) * H / 16; const pts = [[x, y]];
      for (let s = 0; s < 8; s++) { if (s % 2) y = Math.max(H / 16, Math.min(H * 12 / 16, y + (rnd() < 0.5 ? -1 : 1) * Math.ceil(rnd() * 3) * H / 16)); else x += Math.ceil(rnd() * 5) * W / 32; pts.push([x, y]); }
      glowLine(g, pts, k % 2 ? '#ff9a1a' : c, H * 0.008, 3);
    }
  });
  // Heartbeat: a glowing monitor line beating along each side, a faint grid behind it
  TD('heartbeat', (g, W, H, base, acc) => {
    const c = pick(acc, '#3dff8a'), u = W / 4;
    g.strokeStyle = hexA(c, 0.15); g.lineWidth = Math.max(1, H * 0.002);
    for (let i = 0; i <= 48; i++) { g.beginPath(); g.moveTo((i / 48) * W, H * 0.34); g.lineTo((i / 48) * W, H * 0.7); g.stroke(); }
    for (let j = 0; j <= 9; j++) { g.beginPath(); g.moveTo(0, H * (0.34 + j * 0.04)); g.lineTo(W, H * (0.34 + j * 0.04)); g.stroke(); }
    const beat = (y, a) => { const p = [[0, y]]; for (let i = 0; i < 4; i++) for (const [px, py] of [[0.3, 0], [0.34, -0.03], [0.38, 0], [0.42, 0.03], [0.46, -0.2], [0.5, 0.12], [0.54, 0], [0.62, -0.05], [0.7, 0], [1, 0]]) p.push([i * u + u * px, y + H * py * a]); return p; };
    glowLine(g, beat(H * 0.52, 1), c, H * 0.012, 3.2);
    glowLine(g, beat(H * 0.16, 0.5), c, H * 0.007, 3);
  });
  // Overload: thick jagged cracks of electricity tearing across the whole car
  TD('overload', (g, W, H, base, acc) => {
    const c = col(acc), cg = pick(acc, '#9fdcff'), rnd = U.rng(71);
    for (let k = 0; k < 7; k++) {
      const y = H * (0.06 + k * 0.1), p = jag(0, y, W, y + H * (rnd() - 0.5) * 0.08, H * 0.16, 7, rnd);
      g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = hexA(cg, 0.3); g.lineWidth = H * 0.04; line(g, p); g.stroke(); g.strokeStyle = c; g.lineWidth = H * 0.012; line(g, p); g.stroke();
      for (let b = 0; b < 3; b++) { const q = p[Math.floor(rnd() * p.length)], r = jag(q[0], q[1], q[0] + W * (rnd() - 0.5) * 0.1, q[1] + H * (rnd() - 0.5) * 0.18, H * 0.05, 4, rnd); glowLine(g, r, c, H * 0.005); }
    }
  });
  // Lava Lamp: glowing blobs of wax rising and wobbling up the car
  TD2('lavalamp', (g, W, H, base, acc) => {
    const rnd = U.rng(5);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * W, y = rnd() * H, r = H * (0.03 + rnd() * 0.08), gr = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r * 1.6);
      gr.addColorStop(0, '#fff6a0'); gr.addColorStop(0.35, '#ffa01a'); gr.addColorStop(0.75, '#ff2a6a'); gr.addColorStop(1, 'rgba(255,40,106,0)');
      g.fillStyle = gr; g.beginPath(); for (let k = 0; k <= 16; k++) { const a = (k / 16) * TAU, f = 1 + 0.18 * Math.sin(a * 3 + i); g.lineTo(x + Math.cos(a) * r * 1.5 * f, y + Math.sin(a) * r * f * (1.1 + 0.2 * Math.sin(a))); } g.closePath(); g.fill();
    }
    for (let i = 0; i < 40; i++) glowDot(g, rnd() * W, rnd() * H, H * (0.008 + rnd() * 0.012), '#ff8a1a', '#fff2a0');
  });
  // Night Rider: a black band along each shoulder with a red scanner light sweeping back and forth in it
  TD('scanner', (g, W, H, base, acc) => {
    const c = pick(acc, '#ff2020');
    // (on the doors, below the windows, where the light shows from the side)
    const y0 = 0.4, hh = 0.12;
    g.fillStyle = '#0a0a0c'; g.fillRect(0, H * y0, W, H * hh);
    for (let i = -8; i <= 8; i++) { const k = Math.max(0, 1 - Math.abs(i) / 8.5), x = W * (0.45 + i * 0.012); g.fillStyle = hexA(c, 0.12 + 0.88 * Math.pow(k, 2)); g.fillRect(x, H * (y0 + 0.03), W * 0.009, H * 0.06); }
    glowDot(g, W * 0.45, H * (y0 + 0.06), H * 0.1, c, '#ffd0c0');
    g.fillStyle = hexA(c, 0.5); g.fillRect(0, H * y0, W, H * 0.006); g.fillRect(0, H * (y0 + hh - 0.006), W, H * 0.006);
  });
  // Double Helix: a twisting double helix along each side and the hood, rungs of colour between the strands
  TD('dna', (g, W, H, base, acc) => {
    const c = col(acc), rungs = ['#5fe8ff', '#ff4f9a', '#ffd23f', '#7dff8a'];
    const helix = (yc, A, n, lw) => {
      for (let i = 0; i < n; i++) { const t = i / n, a = t * TAU * 4, x = t * W, y1 = yc + A * Math.sin(a), y2 = yc - A * Math.sin(a); g.strokeStyle = hexA(rungs[i % 4], 0.55 + 0.45 * Math.abs(Math.cos(a))); g.lineWidth = lw * 0.6; g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y2); g.stroke(); }
      for (const s of [1, -1]) for (let pass = 0; pass < 2; pass++) { g.beginPath(); for (let x = 0; x <= W; x += W / 400) { const a = (x / W) * TAU * 4, y = yc + s * A * Math.sin(a), front = Math.cos(a) * s > 0; if ((pass === 1) === front) { g.lineTo(x, y); } else g.moveTo(x, y); } g.strokeStyle = pass ? c : sh(c, -0.45); g.lineWidth = lw * (pass ? 1.2 : 0.8); g.lineCap = 'round'; g.stroke(); }
    };
    helix(H * 0.52, H * 0.11, 64, H * 0.014);
    helix(H * 0.15, H * 0.07, 64, H * 0.01);
  });

  // ======================================================================= how they move
  // (up, down, round: these tile both ways; see js/carmodels.js updateDecal)
  const MOVE = { fizz: { y: -0.1, wave: 0.5 }, blizzard: { x: 0.03, y: 0.1 }, sakura: { x: -0.05, y: 0.06, wave: 0.8 }, lavalamp: { y: -0.06, swirl: 0.5 }, galaxy: { spin: 0.05, swirl: 0.5 } };
  for (const [id, mv] of Object.entries(MOVE)) { const d = BL.ITEM_BY_ID['decal_' + id]; if (d && d.animated) d.move = mv; }
  const num = BL.ITEM_BY_ID.decal_number; if (num) num.name = 'Number 88';
})(window.BL);
