'use strict';
// Pocket League - the pictures for Pro Tiers 301-500 (js/passdata.js has the list): little drawings shared by everything
// in a set (a gear, a paper lantern, an ammonite...), the new boost and trail sprites made from them, the textures of the
// new paint finishes, the wheel decals, the forty decals and the ten player banners. All drawn here in code, nothing is
// copied from another game, and it all works opened straight from disk.
(function (BL) {
  const U = BL.util, TAU = Math.PI * 2, WHITE = '#f5f5f5';
  const PA = BL.PassArt = {}, S = PA.S = {};
  const sh = (c, k) => U.shade(c, k), hexA = (c, a) => U.hexA(c, a);

  // ---------- drawing helpers (everything below is drawn in a space where the shape is about 1 across its radius) ----------
  const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const oval = (g, x, y, rx, ry, rot, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); g.fill(); };
  const ringL = (g, x, y, r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
  const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const line = (g, pts, w, c, close) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); g.stroke(); };
  const rrect = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); };
  const P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  Object.assign(PA, { circ, oval, ringL, poly, line, rrect, P });

  // ---------- the shapes ----------
  S.gear = (g, n, c, dk, win) => {
    g.fillStyle = c; g.beginPath();
    const w = TAU / n;
    for (let i = 0; i < n; i++) for (const [f, r] of [[0.02, 0.8], [0.16, 1], [0.5, 1], [0.64, 0.8]]) { const p = P((i + f) * w, r); if (i || f > 0.05) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }
    g.closePath();
    // windows between the spokes and the axle hole are cut right out
    const k = win == null ? 5 : win;
    for (let i = 0; i < k; i++) { const a0 = (i / k) * TAU + 0.16, a1 = ((i + 1) / k) * TAU - 0.16; g.moveTo(...P(a0, 0.62)); g.arc(0, 0, 0.62, a0, a1); g.arc(0, 0, 0.33, a1 - 0.08, a0 + 0.08, true); g.closePath(); }
    g.moveTo(0.12, 0); g.arc(0, 0, 0.12, 0, TAU);
    g.fill('evenodd');
    if (dk) { ringL(g, 0, 0, 0.71, 0.05, dk); ringL(g, 0, 0, 0.24, 0.05, dk); }
  };
  S.lantern = (g, c, hi, dk) => {
    rrect(g, -0.26, -0.98, 0.52, 0.2, 0.04, dk); rrect(g, -0.26, 0.58, 0.52, 0.16, 0.04, dk);
    oval(g, 0, -0.1, 0.86, 0.72, 0, c); oval(g, 0, -0.06, 0.46, 0.62, 0, hi);
    g.strokeStyle = dk; g.globalAlpha *= 0.45; g.lineWidth = 0.045;
    for (const k of [-0.62, -0.32, 0, 0.32, 0.62]) { g.beginPath(); g.ellipse(0, -0.1, Math.abs(k) * 0.86 + 0.001, 0.71, 0, k < 0 ? Math.PI / 2 : -Math.PI / 2, k < 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); }
    g.globalAlpha /= 0.45;
    line(g, [[0, 0.74], [0, 1.02]], 0.08, dk);
  };
  S.naruto = (g, c, pk) => {
    g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 72; i++) { const a = (i / 72) * TAU, r = 0.9 + 0.09 * Math.cos(a * 12); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
    g.strokeStyle = pk; g.lineWidth = 0.17; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * TAU * 1.65, r = 0.08 + t * 0.56; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
  };
  S.egg = (g) => { oval(g, 0, 0, 0.82, 1, 0, '#fffaf0'); circ(g, 0, 0.1, 0.48, '#ff9d1e'); circ(g, -0.12, -0.04, 0.2, '#ffc95a'); };
  // a bowl of noodles from the side
  S.bowl = (g, c, c2) => {
    for (const s of [-0.12, 0.12]) line(g, [[0.2 + s, -0.1], [0.86 + s, -1.15]], 0.07, '#6a3a1c');
    for (let i = 0; i < 9; i++) { const x = -0.78 + i * 0.195; g.strokeStyle = i % 2 ? '#ffe09a' : '#f5c25a'; g.lineWidth = 0.11; g.beginPath(); g.arc(x, -0.06, 0.17, Math.PI, TAU); g.stroke(); }
    g.save(); g.translate(-0.34, -0.26); g.scale(0.24, 0.24); S.naruto(g, '#ffffff', '#ff6f9a'); g.restore();
    g.save(); g.translate(0.22, -0.24); g.scale(0.21, 0.21); S.egg(g); g.restore();
    g.fillStyle = c; g.beginPath(); g.moveTo(-1, -0.06); g.lineTo(1, -0.06); g.bezierCurveTo(0.95, 0.5, 0.55, 0.78, 0.36, 0.8); g.lineTo(-0.36, 0.8); g.bezierCurveTo(-0.55, 0.78, -0.95, 0.5, -1, -0.06); g.fill();
    rrect(g, -0.42, 0.78, 0.84, 0.15, 0.04, sh(c, -0.35)); rrect(g, -1.04, -0.12, 2.08, 0.13, 0.05, c2);
    for (let i = 0; i < 7; i++) { const x = -0.75 + i * 0.25; line(g, [[x - 0.06, 0.24], [x - 0.06, 0.12], [x + 0.08, 0.12], [x + 0.08, 0.2], [x, 0.2]], 0.04, c2); }
  };
  S.chili = (g, c, st) => { g.fillStyle = c; g.beginPath(); g.moveTo(-0.75, -0.42); g.bezierCurveTo(-0.2, -0.7, 0.5, -0.2, 0.92, 0.62); g.bezierCurveTo(0.2, 0.5, -0.6, 0.35, -0.75, -0.42); g.fill(); line(g, [[-0.7, -0.42], [-0.92, -0.72]], 0.15, st); };
  // an umbrella from above
  S.parasol = (g, c, c2, c3) => {
    const n = 12;
    for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, m = (a0 + a1) / 2; g.fillStyle = i % 2 ? c : c2; g.beginPath(); g.moveTo(0, 0); g.lineTo(...P(a0, 1)); g.quadraticCurveTo(...P(m, 0.9), ...P(a1, 1)); g.closePath(); g.fill(); }
    ringL(g, 0, 0, 0.64, 0.09, c3); for (let i = 0; i < n; i++) line(g, [[0, 0], P((i / n) * TAU, 0.97)], 0.025, hexA('#000000', 0.35));
    circ(g, 0, 0, 0.13, c3);
  };
  S.monstera = (g, c, vein) => {
    g.fillStyle = c; g.beginPath(); g.moveTo(0, 0.86);
    const side = (s) => { const pts = [[0.42, 0.84], [0.8, 0.56], [0.2, 0.4], [0.98, 0.2], [0.22, 0.06], [0.92, -0.2], [0.2, -0.24], [0.66, -0.6], [0.16, -0.5], [0, -1]]; return s > 0 ? pts : pts.slice(0, -1).reverse().map(([x, y]) => [-x, y]); };
    for (const [x, y] of side(1)) g.lineTo(x, y); for (const [x, y] of side(-1)) g.lineTo(x, y);
    g.closePath(); g.fill();
    line(g, [[0, 1.05], [0, -0.8]], 0.06, vein);
    for (const y of [0.45, 0.15, -0.15, -0.4]) for (const s of [-1, 1]) line(g, [[0, y + 0.12], [s * 0.5, y - 0.02]], 0.035, vein);
  };
  S.feather = (g, c, dk) => {
    g.fillStyle = c; g.beginPath(); g.moveTo(0, 0.7); g.bezierCurveTo(-0.5, 0.3, -0.42, -0.55, 0.06, -1); g.bezierCurveTo(0.46, -0.45, 0.4, 0.35, 0, 0.7); g.fill();
    for (const [y, s] of [[-0.3, 1], [0.1, -1], [0.3, 1]]) { g.save(); g.globalCompositeOperation = 'destination-out'; poly(g, [[s * 0.5, y - 0.02], [s * 0.08, y + 0.16], [s * 0.5, y + 0.12]], '#000'); g.restore(); }
    line(g, [[0, 1.02], [0.02, 0.2], [0.06, -0.8]], 0.055, dk);
  };
  S.butterfly = (g, c, c2, dk) => {
    for (const s of [-1, 1]) {
      g.save(); g.scale(s, 1);
      g.fillStyle = dk; g.beginPath(); g.moveTo(0.05, -0.1); g.bezierCurveTo(0.3, -1.0, 1.05, -1.0, 0.98, -0.42); g.bezierCurveTo(0.95, 0, 0.5, 0.12, 0.05, 0.05); g.fill();
      g.beginPath(); g.moveTo(0.05, 0); g.bezierCurveTo(0.7, 0.02, 0.9, 0.5, 0.62, 0.8); g.bezierCurveTo(0.36, 1.0, 0.1, 0.5, 0.05, 0.1); g.fill();
      g.fillStyle = c; g.beginPath(); g.moveTo(0.12, -0.12); g.bezierCurveTo(0.36, -0.84, 0.92, -0.84, 0.86, -0.44); g.bezierCurveTo(0.82, -0.1, 0.46, 0.02, 0.12, -0.02); g.fill();
      g.fillStyle = c2; g.beginPath(); g.moveTo(0.12, 0.08); g.bezierCurveTo(0.6, 0.12, 0.76, 0.48, 0.55, 0.69); g.bezierCurveTo(0.38, 0.8, 0.18, 0.46, 0.12, 0.08); g.fill();
      circ(g, 0.62, -0.5, 0.11, dk); circ(g, 0.48, 0.46, 0.09, dk);
      g.restore();
    }
    oval(g, 0, 0.02, 0.07, 0.52, 0, dk); for (const s of [-1, 1]) line(g, [[0, -0.45], [s * 0.2, -0.82]], 0.035, dk);
  };
  // a luna moth: pale wings with long tails and an eye on each
  S.moth = (g, c, c2) => {
    for (const s of [-1, 1]) {
      g.save(); g.scale(s, 1); g.fillStyle = c; g.beginPath(); g.moveTo(0.04, -0.25); g.bezierCurveTo(0.35, -0.75, 0.85, -0.85, 1.05, -0.62); g.bezierCurveTo(0.95, -0.2, 0.7, 0, 0.5, 0.06); g.bezierCurveTo(0.62, 0.3, 0.45, 0.6, 0.5, 1.05); g.bezierCurveTo(0.2, 0.8, 0.28, 0.5, 0.04, 0.3); g.closePath(); g.fill();
      line(g, [[0.06, -0.28], [0.5, -0.72], [1.02, -0.62]], 0.06, c2); circ(g, 0.56, -0.36, 0.1, c2); circ(g, 0.3, 0.18, 0.07, c2); g.restore();
    }
    oval(g, 0, -0.02, 0.1, 0.34, 0, '#fffbe8'); for (const s of [-1, 1]) line(g, [[0, -0.32], [s * 0.2, -0.58]], 0.05, c2);
  };
  S.daisy = (g, c, mid, n) => { n = n || 12; for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * TAU); oval(g, 0, -0.62, 0.17, 0.38, 0, i % 2 ? c : sh(c, -0.1)); g.restore(); } circ(g, 0, 0, 0.3, mid); circ(g, -0.07, -0.08, 0.14, sh(mid, 0.25)); };
  S.bone = (g, c, dk) => { line(g, [[-0.62, 0], [0.62, 0]], 0.3, c); for (const sx of [-1, 1]) for (const sy of [-1, 1]) circ(g, sx * 0.72, sy * 0.2, 0.24, c); if (dk) { line(g, [[-0.4, 0.07], [0.35, 0.07]], 0.05, dk); } };
  S.ammonite = (g, c, dk, hi) => {
    // a ribbed shell: the spiral drawn fat to thin, ribs across it
    const N = 150, at = (t) => { const a = t * TAU * 2.6, r = 0.04 + 0.78 * Math.pow(t, 1.25); return [Math.cos(a) * r, Math.sin(a) * r, 0.025 + 0.175 * t, a]; };
    for (const [add, col] of [[0.05, dk], [0, c]]) for (let i = 0; i <= N; i++) { const [x, y, w] = at(i / N); circ(g, x, y, w + add, col); }
    for (let i = 6; i <= N; i += 4) { const [x, y, w, a] = at(i / N), ca = Math.cos(a), sa = Math.sin(a); line(g, [[x + ca * w * 0.9, y + sa * w * 0.9], [x - ca * w * 0.7, y - sa * w * 0.7]], 0.032, i % 8 === 6 ? dk : hi); }
  };
  S.mushroom = (g, c, sp, st) => {
    g.fillStyle = st; g.beginPath(); g.moveTo(-0.2, -0.1); g.bezierCurveTo(-0.16, 0.4, -0.3, 0.8, -0.3, 1); g.lineTo(0.3, 1); g.bezierCurveTo(0.3, 0.8, 0.16, 0.4, 0.2, -0.1); g.fill();
    oval(g, 0, -0.02, 0.62, 0.15, 0, sh(st, -0.2));
    g.fillStyle = c; g.beginPath(); g.moveTo(-0.92, 0.02); g.bezierCurveTo(-0.85, -0.9, 0.85, -0.9, 0.92, 0.02); g.quadraticCurveTo(0, 0.16, -0.92, 0.02); g.fill();
    for (const [x, y, r] of [[-0.48, -0.24, 0.13], [0.02, -0.46, 0.16], [0.5, -0.22, 0.12], [0.2, -0.1, 0.09], [-0.18, -0.12, 0.08]]) oval(g, x, y, r, r * 0.8, 0, sp);
  };
  S.ladybug = (g, c) => { circ(g, 0, -0.62, 0.36, '#141414'); for (const s of [-1, 1]) circ(g, s * 0.2, -0.72, 0.09, '#ffffff'); oval(g, 0, 0.1, 0.82, 0.86, 0, c); line(g, [[0, -0.7], [0, 0.94]], 0.06, '#141414'); for (const s of [-1, 1]) for (const [x, y, r] of [[0.4, -0.28, 0.17], [0.46, 0.24, 0.16], [0.26, 0.66, 0.12]]) circ(g, s * x, y, r, '#141414'); };
  S.beetle = (g, c, dk) => { for (const s of [-1, 1]) for (const y of [-0.2, 0.15, 0.5]) line(g, [[s * 0.4, y], [s * 0.85, y - 0.1], [s * 0.95, y + 0.14]], 0.07, dk); oval(g, 0, -0.72, 0.24, 0.2, 0, dk); oval(g, 0, -0.42, 0.42, 0.22, 0, c); oval(g, 0, 0.22, 0.54, 0.72, 0, c); line(g, [[0, -0.4], [0, 0.92]], 0.05, dk); for (const s of [-1, 1]) line(g, [[s * 0.1, -0.86], [s * 0.3, -1.08]], 0.05, dk); };
  S.crown = (g, c, j) => { poly(g, [[-0.9, 0.6], [-0.98, -0.5], [-0.48, 0.05], [0, -0.82], [0.48, 0.05], [0.98, -0.5], [0.9, 0.6]], c); rrect(g, -0.92, 0.46, 1.84, 0.3, 0.06, sh(c, -0.25)); for (const [x, y] of [[-0.98, -0.56], [0, -0.9], [0.98, -0.56]]) circ(g, x, y, 0.13, j); for (const x of [-0.55, 0, 0.55]) circ(g, x, 0.6, 0.09, j); };
  S.sword = (g, c, hilt, dk) => { poly(g, [[-0.13, 0.3], [-0.13, -0.72], [0, -1], [0.13, -0.72], [0.13, 0.3]], c); poly(g, [[0, 0.3], [0, -1], [0.13, -0.72], [0.13, 0.3]], dk); rrect(g, -0.42, 0.28, 0.84, 0.14, 0.05, hilt); rrect(g, -0.08, 0.4, 0.16, 0.4, 0.03, '#5a3320'); circ(g, 0, 0.88, 0.13, hilt); };
  S.shield = (g, a, b, trim, mark) => {
    const path = () => { g.beginPath(); g.moveTo(-0.8, -0.9); g.quadraticCurveTo(0, -0.74, 0.8, -0.9); g.bezierCurveTo(0.9, 0.1, 0.5, 0.75, 0, 1); g.bezierCurveTo(-0.5, 0.75, -0.9, 0.1, -0.8, -0.9); g.closePath(); };
    g.save(); path(); g.fillStyle = a; g.fill(); g.clip(); g.fillStyle = b; g.fillRect(0, -1, 1, 0.92); g.fillRect(-1, -0.08, 1, 1.2); g.restore();
    g.strokeStyle = trim; g.lineWidth = 0.12; path(); g.stroke();
    if (mark) { g.save(); g.scale(0.42, 0.42); mark(g); g.restore(); }
  };
  // a gem from above (facets in lighter and darker cuts)
  S.gem = (g, c) => { const n = 8, o = [], i2 = []; for (let i = 0; i < n; i++) { o.push(P((i / n) * TAU + TAU / 16, 1)); i2.push(P((i / n) * TAU + TAU / 16, 0.52)); } for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = 0.35 * Math.cos((i / n) * TAU + 2.4); poly(g, [o[i], o[j], i2[j], i2[i]], sh(c, k)); } poly(g, i2, sh(c, 0.35)); poly(g, [i2[4], i2[5], i2[6], i2[7]], sh(c, 0.6)); };
  S.crystal = (g, c, hi, dk) => { poly(g, [[-0.34, 0.95], [-0.42, -0.4], [0, -1], [0.42, -0.4], [0.34, 0.95]], c); poly(g, [[-0.34, 0.95], [-0.42, -0.4], [0, -1], [-0.08, -0.34], [-0.06, 0.95]], hi); poly(g, [[0.16, 0.95], [0.18, -0.36], [0, -1], [0.42, -0.4], [0.34, 0.95]], dk); };
  S.sun = (g, c, hi, face, n) => { n = n || 16; for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * TAU); if (i % 2) poly(g, [[-0.12, -0.56], [0, -0.98], [0.12, -0.56]], c); else { g.strokeStyle = c; g.lineWidth = 0.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -0.6); g.quadraticCurveTo(0.12, -0.76, 0, -0.92); g.stroke(); } g.restore(); } circ(g, 0, 0, 0.56, c); circ(g, 0, 0, 0.46, hi); if (face) { for (const s of [-1, 1]) { g.strokeStyle = face; g.lineWidth = 0.05; g.beginPath(); g.arc(s * 0.18, -0.06, 0.1, Math.PI, TAU); g.stroke(); circ(g, s * 0.29, 0.1, 0.06, hexA(face, 0.35)); } g.beginPath(); g.arc(0, 0.05, 0.2, 0.25, Math.PI - 0.25); g.stroke(); } };
  S.moon = (g, c, dk) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, 0.95, 0.75, TAU - 0.75); g.arc(0.42, 0, 0.72, TAU - 1.1, 1.1, true); g.closePath(); g.fill(); if (dk) for (const [x, y, r] of [[-0.62, -0.3, 0.1], [-0.7, 0.2, 0.14], [-0.42, 0.56, 0.08]]) circ(g, x, y, r, dk); };
  S.star = (g, c, k) => { const n = 5; g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) g.lineTo(...P((i / n) * Math.PI - Math.PI / 2, i % 2 ? (k || 0.42) : 1)); g.closePath(); g.fill(); };
  S.star4 = (g, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; g.lineTo(...P(a, 1)); g.quadraticCurveTo(0, 0, ...P(a + TAU / 4, 1)); } g.closePath(); g.fill(); };
  S.cloud = (g, c, dk) => { for (const [x, y, r] of [[-0.6, 0.18, 0.34], [-0.2, -0.14, 0.46], [0.32, -0.04, 0.4], [0.68, 0.2, 0.3]]) circ(g, x, y + 0.06, r, dk || c); for (const [x, y, r] of [[-0.6, 0.18, 0.34], [-0.2, -0.14, 0.46], [0.32, -0.04, 0.4], [0.68, 0.2, 0.3]]) circ(g, x, y, r, c); g.fillRect(-0.6, 0.1, 1.28, 0.4); };
  S.hotair = (g, a, b, bk) => {
    g.save(); g.beginPath(); g.moveTo(-0.2, 0.52); g.bezierCurveTo(-0.9, 0, -0.78, -1, 0, -1); g.bezierCurveTo(0.78, -1, 0.9, 0, 0.2, 0.52); g.closePath(); g.clip();
    g.fillStyle = a; g.fillRect(-1, -1, 2, 2); g.fillStyle = b; for (const [x0, x1] of [[0.2, 0.56], [-0.56, -0.2]]) { g.beginPath(); g.moveTo(x0 * 0.3, -1); g.quadraticCurveTo(x0 * 1.5, -0.3, x0 * 0.3, 0.55); g.lineTo(x1 * 0.3, 0.55); g.quadraticCurveTo(x1 * 1.5, -0.3, x1 * 0.3, -1); g.fill(); }
    g.restore(); for (const s of [-1, 1]) line(g, [[s * 0.18, 0.52], [s * 0.13, 0.76]], 0.035, bk); rrect(g, -0.16, 0.74, 0.32, 0.24, 0.04, bk);
  };
  S.balloon = (g, c, hi) => { oval(g, 0, -0.22, 0.62, 0.74, 0, c); poly(g, [[-0.1, 0.62], [0.1, 0.62], [0, 0.46]], c); oval(g, -0.22, -0.48, 0.12, 0.2, 0.4, hi); g.strokeStyle = hi; g.lineWidth = 0.04; g.beginPath(); g.moveTo(0, 0.62); g.quadraticCurveTo(0.14, 0.8, 0, 1); g.stroke(); };
  S.brick = (g, c) => { rrect(g, -0.95, -0.62, 1.9, 1.24, 0.1, c); for (const x of [-0.55, 0, 0.55]) for (const y of [-0.28, 0.28]) { circ(g, x + 0.03, y + 0.04, 0.2, sh(c, -0.3)); circ(g, x, y, 0.2, sh(c, 0.12)); } };
  S.marble = (g, c, c2) => { circ(g, 0, 0, 1, c); g.save(); g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.clip(); g.fillStyle = c2; g.beginPath(); g.moveTo(-0.9, 0.5); g.bezierCurveTo(-0.3, -0.9, 0.3, 0.9, 0.95, -0.4); g.bezierCurveTo(0.4, 1.1, -0.3, -0.4, -0.9, 0.5); g.fill(); g.restore(); oval(g, -0.36, -0.46, 0.26, 0.16, -0.6, 'rgba(255,255,255,0.85)'); ringL(g, 0, 0, 0.95, 0.07, 'rgba(0,0,0,0.25)'); };
  S.kite = (g, a, b) => { poly(g, [[0, -1], [0.62, -0.2], [0, 0.62], [-0.62, -0.2]], a); poly(g, [[0, -1], [0.62, -0.2], [0, -0.2]], b); poly(g, [[0, 0.62], [-0.62, -0.2], [0, -0.2]], b); line(g, [[0, -1], [0, 0.62]], 0.04, '#ffffff'); line(g, [[-0.62, -0.2], [0.62, -0.2]], 0.04, '#ffffff'); g.strokeStyle = '#ffffff'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(0, 0.62); g.bezierCurveTo(0.3, 0.9, -0.3, 1.1, 0.1, 1.5); g.stroke(); for (const [x, y] of [[0.06, 0.86], [-0.04, 1.14], [0.06, 1.42]]) { poly(g, [[x, y], [x - 0.16, y - 0.09], [x - 0.16, y + 0.09]], a); poly(g, [[x, y], [x + 0.16, y - 0.09], [x + 0.16, y + 0.09]], b); } };
  S.foot = (g, c) => { oval(g, 0, 0.36, 0.4, 0.44, 0, c); for (const [a, l] of [[-0.62, 0.86], [0, 1.02], [0.62, 0.86]]) { g.save(); g.translate(0, 0.2); g.rotate(a); poly(g, [[-0.2, 0.1], [-0.14, -l * 0.72], [0, -l - 0.1], [0.14, -l * 0.72], [0.2, 0.1]], c); g.restore(); } };
  S.lily = (g, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(0.34, -0.55, 0.3, -0.1, 0.12, 0.2); g.bezierCurveTo(0.2, -0.2, 0.62, -0.62, 0.86, -0.2); g.bezierCurveTo(0.96, 0.16, 0.6, 0.26, 0.5, 0.06); g.bezierCurveTo(0.44, 0.3, 0.2, 0.3, 0.16, 0.36); g.lineTo(0.34, 0.86); g.lineTo(0, 0.7); g.lineTo(-0.34, 0.86); g.lineTo(-0.16, 0.36); g.bezierCurveTo(-0.2, 0.3, -0.44, 0.3, -0.5, 0.06); g.bezierCurveTo(-0.6, 0.26, -0.96, 0.16, -0.86, -0.2); g.bezierCurveTo(-0.62, -0.62, -0.2, -0.2, -0.12, 0.2); g.bezierCurveTo(-0.3, -0.1, -0.34, -0.55, 0, -1); g.fill(); rrect(g, -0.42, 0.24, 0.84, 0.13, 0.04, sh(c, -0.3)); };
  // a stepped spiral like the ones cut into old temple walls
  S.fret = (g, c, w) => line(g, [[-0.8, 0.8], [0.8, 0.8], [0.8, -0.8], [-0.5, -0.8], [-0.5, 0.36], [0.36, 0.36], [0.36, -0.36], [-0.06, -0.36], [-0.06, 0]], w || 0.2, c);
  S.idol = (g, c, dk, jade) => {
    poly(g, [[-0.95, -0.3], [-0.72, -0.98], [-0.36, -0.7], [0, -1.05], [0.36, -0.7], [0.72, -0.98], [0.95, -0.3]], jade); rrect(g, -0.74, -0.5, 1.48, 1.4, 0.22, c); rrect(g, -0.74, -0.5, 1.48, 0.24, 0.06, sh(c, -0.22));
    for (const s of [-1, 1]) { rrect(g, s * 0.38 - 0.2, -0.16, 0.4, 0.26, 0.06, dk); circ(g, s * 0.38, -0.03, 0.09, jade); rrect(g, s * 0.88 - 0.13, -0.1, 0.26, 0.42, 0.1, jade); }
    poly(g, [[-0.11, -0.06], [0.11, -0.06], [0.22, 0.32], [-0.22, 0.32]], sh(c, 0.2)); rrect(g, -0.44, 0.46, 0.88, 0.26, 0.05, dk); for (let i = 0; i < 4; i++) rrect(g, -0.38 + i * 0.2, 0.46, 0.15, 0.13, 0.02, '#fff6dc');
  };

  // ---------- boost and trail sprites ----------
  // shape in red (how solid), green = how white-hot; they're a second sheet for the particles (js/effects.js), their
  // numbers start at 61
  const R1 = '#ff0000', RH = '#ff9a00', RM = '#b80000', RD = '#500000';
  const SPR = PA.SPRITES = {
    gear: (g) => S.gear(g, 10, R1, RH), lantern: (g) => S.lantern(g, R1, '#ffc000', RD), monstera: (g) => S.monstera(g, R1, RH), feather: (g) => S.feather(g, R1, RH),
    butterfly: (g) => S.butterfly(g, R1, RH, RD), gem: (g) => { const o = U.shade; U.shade = (c, k) => { const v = Math.round(150 + 105 * Math.max(-1, Math.min(1, k * 1.6)) * 0.9); return 'rgb(' + Math.max(90, v) + ',' + (k > 0.3 ? 200 : 20) + ',0)'; }; try { S.gem(g, R1); } finally { U.shade = o; } },
    daisy: (g) => { for (let i = 0; i < 10; i++) { g.save(); g.rotate((i / 10) * TAU); oval(g, 0, -0.6, 0.19, 0.36, 0, i % 2 ? R1 : '#e00000'); g.restore(); } circ(g, 0, 0, 0.3, '#ffd000'); }, bone: (g) => S.bone(g, R1, RM),
    balloon: (g) => S.balloon(g, R1, '#ffd000'), brick: (g) => { rrect(g, -0.9, -0.6, 1.8, 1.2, 0.1, '#d00000'); for (const x of [-0.5, 0, 0.5]) for (const y of [-0.26, 0.26]) circ(g, x, y, 0.2, '#ff7000'); }, naruto: (g) => S.naruto(g, '#ffb000', '#a00000'), chili: (g) => S.chili(g, R1, RM),
    crystal: (g) => S.crystal(g, R1, '#ffb000', RM), cloud: (g) => S.cloud(g, R1, RM), crown: (g) => S.crown(g, R1, '#ffd000'), sword: (g) => S.sword(g, '#ffb000', RM, R1),
    sun: (g) => S.sun(g, R1, '#ffd000'), moon: (g) => S.moon(g, '#ff8000', RM), marble: (g) => { circ(g, 0, 0, 0.9, '#c00000'); g.fillStyle = '#ff8000'; g.beginPath(); g.ellipse(0, 0, 0.8, 0.28, -0.6, 0, TAU); g.fill(); circ(g, -0.34, -0.38, 0.18, '#ffff00'); }, foot: (g) => S.foot(g, R1),
  };
  PA.SPRITE0 = 61;
  Object.keys(SPR).forEach((k, i) => { if (BL.BoostFX) BL.BoostFX.T[k] = PA.SPRITE0 + i; });
  // painted into the atlas: tiles of T pixels, four across from x0, black behind
  PA.paintSprites = function (g, T, x0) {
    Object.values(SPR).forEach((fn, i) => { const x = x0 + (i % 4) * T, y = Math.floor(i / 4) * T; g.save(); g.beginPath(); g.rect(x, y, T, T); g.clip(); g.fillStyle = '#000'; g.fillRect(x, y, T, T); g.translate(x + T / 2, y + T / 2); g.scale(T * 0.46, T * 0.46); try { fn(g); } catch (e) { console.warn('sprite', e); } g.restore(); });
  };

  // ---------- paint finish textures: bumps that catch the light (js/look.js lays them over the car by its shape) ----------
  // each is a height map that repeats at its edges, turned into a normal map; k = how deep, s = repeats per metre
  const bumpTex = {}, FINS = { hammered: { k: 2.2, s: 3.2 }, sand: { k: 1.1, s: 2.6 }, orange: { k: 0.8, s: 5 }, cracked: { k: 2.6, s: 2.2 }, beetle: { k: 1.5, s: 2.6 }, weave: { k: 2.4, s: 5.5 }, soft: { k: 0.9, s: 1.5 }, stars: { k: 2.6, s: 2.4 } };
  function heights(kind, N) {
    const h = new Float32Array(N * N), rnd = U.rng(U.hash('bump' + kind)), wrap = (d) => d - Math.round(d);
    const pts = (n) => Array.from({ length: n }, () => [rnd(), rnd(), rnd()]);
    const near = (list, u, v) => { let a = 9, b = 9; for (const q of list) { const dx = wrap(u - q[0]), dy = wrap(v - q[1]), d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [Math.sqrt(a), Math.sqrt(b)]; };
    const waves = Array.from({ length: 10 }, () => [Math.round((rnd() - 0.5) * 8), Math.round((rnd() - 0.5) * 8), rnd() * TAU]), low = (u, v) => { let s = 0; for (const [a, b, p] of waves) s += Math.sin((u * a + v * b) * TAU + p); return s / 5; };
    const L = kind === 'hammered' ? pts(70) : kind === 'cracked' ? pts(26) : kind === 'stars' ? pts(60) : null;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N; let o = 0;
      if (kind === 'hammered') { const [a] = near(L, u, v); o = Math.min(1, a * a * 190); }
      else if (kind === 'sand') o = 0.45 * rnd() + 0.35 * Math.sin((v * 9 + 0.12 * low(u, v)) * TAU);
      else if (kind === 'orange') o = 0.5 + 0.5 * Math.sin(u * TAU * 14 + 2.2 * low(u, v)) * Math.sin(v * TAU * 14 + 2.2 * low(v, u));
      else if (kind === 'cracked') { const [a, b] = near(L, u, v); o = Math.min(1, (b - a) * 26); }
      else if (kind === 'beetle') { const r = Math.abs(Math.sin(v * TAU * 5)); o = Math.pow(r, 0.5) * 0.9 - (Math.hypot(wrap(u * 16), wrap(v * 10 + 0.5)) < 0.2 ? 0.5 : 0); }
      else if (kind === 'weave') { const n = 8, uu = u * n, vv = v * n; let m = 0; for (const [ox, oy] of [[0, 0], [0.5, 0.5]]) { const d = Math.hypot(wrap(uu + ox), wrap(vv + oy)); m = Math.max(m, 1 - Math.min(1, Math.abs(d - 0.4) * 8)); } o = m; }
      else if (kind === 'soft') o = 0.5 + 0.5 * low(u, v);
      else if (kind === 'stars') { let m = 0; for (const q of L) { const dx = wrap(u - q[0]) * 60, dy = wrap(v - q[1]) * 60; if (Math.abs(dx) < 4 && Math.abs(dy) < 4) m = Math.max(m, Math.max(0, 1 - (Math.abs(dx) * Math.abs(dy) * 3 + Math.hypot(dx, dy) * 0.28))); } o = m + 0.12 * rnd(); }
      h[y * N + x] = o;
    }
    return h;
  }
  PA.bump = function (kind) {
    if (!FINS[kind]) return null;
    if (bumpTex[kind]) return bumpTex[kind];
    const N = 128, h = heights(kind, N), d = new Uint8Array(N * N * 4), k = FINS[kind].k * 4; let lo = 9, hi = -9; for (const v of h) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * k * 0.25, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * k * 0.25, l = 1 / Math.hypot(dx, dy, 1), o = (y * N + x) * 4;
      d[o] = (0.5 - dx * l * 0.5) * 255; d[o + 1] = (0.5 - dy * l * 0.5) * 255; d[o + 2] = (0.5 + l * 0.5) * 255; d[o + 3] = ((h[y * N + x] - lo) / Math.max(0.001, hi - lo)) * 255; // (the height itself, for dark cracks, colour and sparkle)
    }
    const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.userData.shared = true;
    if (BL.App && BL.App.renderer) t.anisotropy = 4;
    return (bumpTex[kind] = t);
  };
  // the shader switches for a finish: how often the surface repeats, how dark its hollows are (cav), how much colour runs
  // through it as you move round it (hue) and how much it sparkles (spark)
  PA.finishDefines = (f) => { const o = { CAR_BUMP: FINS[f.bump].s.toFixed(2) }; for (const [k, n] of [['cav', 'CAR_CAV'], ['hue', 'CAR_HUE'], ['spark', 'CAR_SPARK']]) if (f[k]) o[n] = f[k].toFixed(2); return o; };

  const M = BL.Models;
  if (!M || !M.registerDecal) return;

  // ---------- wheel decals (rings round the tyre) ----------
  const RG = M.RINGS = M.RINGS || {};
  // n copies of a drawing round the middle of the ring (k = its size against the ring's width)
  const round = (n, k, fn) => (g, c, R0, R1) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * TAU); g.translate(0, -(R0 + R1) / 2); g.scale((R1 - R0) * k, (R1 - R0) * k); fn(g, c, i); g.restore(); } };
  RG.cogteeth = (g, c, R0, R1) => { g.beginPath(); const n = 22, w = TAU / n; for (let i = 0; i < n; i++) for (const [f, r] of [[0, 0.5], [0.14, 1], [0.48, 1], [0.62, 0.5]]) g.lineTo(...P((i + f) * w, R0 + (R1 - R0) * r)); g.closePath(); g.moveTo(R0, 0); g.arc(0, 0, R0 + (R1 - R0) * 0.12, 0, TAU, true); g.fill('evenodd'); };
  RG.noodles = (g, c, R0, R1) => { const w = R1 - R0; g.lineWidth = w * 0.15; for (let k = 0; k < 3; k++) { g.strokeStyle = k === 1 ? '#fff0c4' : c; g.beginPath(); for (let i = 0; i <= 160; i++) { const a = (i / 160) * TAU; g.lineTo(...P(a, R0 + w * (0.25 + k * 0.25) + Math.sin(a * 9 + k * 0.7) * w * 0.12)); } g.stroke(); } };
  RG.steppedfret = round(14, 0.36, (g, c) => S.fret(g, c, 0.3));
  RG.dominoes = round(13, 0.4, (g, c, i) => { rrect(g, -0.5, -1, 1, 2, 0.16, c); line(g, [[-0.4, 0], [0.4, 0]], 0.08, '#15171c'); const dots = (n, y) => { const A = { 1: [[0, 0]], 2: [[-0.22, -0.24], [0.22, 0.24]], 3: [[-0.24, -0.26], [0, 0], [0.24, 0.26]], 4: [[-0.22, -0.24], [0.22, -0.24], [-0.22, 0.24], [0.22, 0.24]] }[n]; for (const [x, yy] of A) circ(g, x, y + yy, 0.12, '#15171c'); }; dots(1 + (i % 4), -0.5); dots(1 + ((i * 3 + 1) % 4), 0.5); });
  RG.cloudring = round(9, 0.52, (g, c) => S.cloud(g, c));
  RG.backbone = round(20, 0.42, (g, c) => { rrect(g, -0.34, -0.5, 0.68, 1, 0.2, c); for (const s of [-1, 1]) poly(g, [[-0.14, s * 0.4], [0.14, s * 0.4], [0.05, s * 1.05], [-0.05, s * 1.05]], c); });
  RG.ivyring = (g, c, R0, R1) => { const m = (R0 + R1) / 2, w = R1 - R0; g.strokeStyle = sh(c, -0.35); g.lineWidth = w * 0.1; g.beginPath(); for (let i = 0; i <= 120; i++) { const a = (i / 120) * TAU; g.lineTo(...P(a, m + Math.sin(a * 10) * w * 0.14)); } g.stroke(); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; g.save(); g.translate(...P(a, m + (i % 2 ? 1 : -1) * w * 0.2)); g.rotate(a + (i % 2 ? Math.PI / 2 : -Math.PI / 2) + 1.4); g.scale(w * 0.26, w * 0.26); poly(g, [[0, -1], [0.34, -0.36], [0.95, -0.3], [0.46, 0.16], [0.5, 0.8], [0, 0.5], [-0.5, 0.8], [-0.46, 0.16], [-0.95, -0.3], [-0.34, -0.36]], i % 3 ? c : sh(c, 0.25)); g.restore(); } };
  RG.chainlinks = (g, c, R0, R1) => { const n = 18, m = (R0 + R1) / 2, w = R1 - R0; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.save(); g.rotate(a); g.translate(0, -m); g.strokeStyle = i % 2 ? c : sh(c, -0.25); g.lineWidth = w * 0.13; g.beginPath(); if (i % 2) g.ellipse(0, 0, m * 0.23, w * 0.28, 0, 0, TAU); else { g.moveTo(-m * 0.2, 0); g.lineTo(m * 0.2, 0); } g.stroke(); g.restore(); } };
  RG.facetring = (g, c, R0, R1) => { const n = 24; for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, am = (a0 + a1) / 2; poly(g, [P(a0, R0), P(a1, R0), P(am, R1)], sh(c, (i % 3) * 0.14 - 0.1)); poly(g, [P(am, R1), P(am + TAU / n, R1), P(a1, R0)], sh(c, -0.25 - (i % 2) * 0.16)); } };
  RG.phasering = (g, c, R0, R1) => { const n = 12, m = (R0 + R1) / 2, r = (R1 - R0) * 0.36; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, ph = Math.cos((i / n) * TAU); g.save(); g.rotate(a); g.translate(0, -m); circ(g, 0, 0, r, hexA('#0c1230', 0.95)); g.fillStyle = c; g.beginPath(); const right = i <= n / 2 ? 1 : -1; g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, right < 0); g.ellipse(0, 0, Math.abs(ph) * r, r, 0, Math.PI / 2, -Math.PI / 2, (ph > 0) === (right > 0)); g.fill(); ringL(g, 0, 0, r, r * 0.12, hexA(c, 0.6)); g.restore(); } };

  // ---------- the decals ----------
  // the picture lies along the car from the tail (left) to the nose (right): the roof and hood's middle line is the top
  // edge and the side runs down from about 0.3 to 0.72. Round things are drawn 1.5 times wider than high, so they come
  // out round on the car.
  const NF = [];
  // (the last few rows stay empty on the cut-out ones: the picture repeats, so a sill painted right to the edge would show
  // as a hairline down the middle of the roof)
  const D = (name, fn, o) => { const full = !!(o && o.nf); M.registerDecal(name, full ? fn : (g, W, H, base, acc) => { fn(g, W, H, base, acc); g.clearRect(0, H * 0.97, W, H * 0.04); }); if (full) NF.push(name); };
  const put = (g, x, y, s, rot, fn) => { g.save(); g.translate(x, y); g.scale(1.5 * s, s); if (rot) g.rotate(rot); fn(g); g.restore(); };
  // the ones that run along the car: drawn on a wider canvas and laid down three times a width apart, so whatever goes
  // off the tail comes back on at the nose
  const wrapC = {};
  const TD = (name, fn, o) => D(name, (g, W, H, base, acc) => {
    const mx = Math.round(W * 0.35), key = W + 'x' + H, B = wrapC[key] || (wrapC[key] = U.canvas(W + 2 * mx, H));
    B.g.setTransform(1, 0, 0, 1, 0, 0); B.g.globalCompositeOperation = 'source-over'; B.g.globalAlpha = 1; B.g.clearRect(0, 0, W + 2 * mx, H);
    if (o && o.bg) o.bg(g, W, H, base, acc);
    B.g.save(); B.g.translate(mx, 0); fn(B.g, W, H, base, acc); B.g.restore();
    for (const dx of [-1, 0, 1]) g.drawImage(B.c, dx * W - mx, 0);
  }, o);
  const pick = (acc, d) => (acc && acc !== WHITE ? acc : d);
  const lum = (c) => { const k = new THREE.Color(c); return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; };
  const onLight = (base, acc, light, dark) => (acc !== WHITE ? acc : lum(base) > 0.6 ? dark : light);
  const grad = (g, x0, y0, x1, y1, stops) => { const r = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([k, c]) => r.addColorStop(k, c)); return r; };
  const glowL = (g, pts, w, c) => { g.globalAlpha = 0.25; line(g, pts, w * 3.4, c); g.globalAlpha = 0.5; line(g, pts, w * 1.9, c); g.globalAlpha = 1; line(g, pts, w, sh(c, 0.55)); };

  // 1. Clockwork
  D('gearworks', (g, W, H, base, acc) => {
    const br = pick(acc, '#dba23c'), cs = [br, sh(br, -0.22), '#b5623a', sh(br, 0.18), '#2f8f86'], dk = '#2a1a0c';
    const L = [[0.06, 0.6, 0.12, 12, 1], [0.17, 0.46, 0.16, 14, 0], [0.315, 0.585, 0.135, 12, 2], [0.43, 0.455, 0.12, 11, 3], [0.55, 0.57, 0.14, 13, 0], [0.68, 0.45, 0.1, 10, 4], [0.785, 0.53, 0.13, 12, 1], [0.905, 0.42, 0.1, 10, 3], [0.3, 0.02, 0.17, 14, 1], [0.16, 0.12, 0.09, 9, 2], [0.44, 0.13, 0.09, 9, 4], [0.86, 0, 0.22, 16, 0], [0.735, 0.14, 0.085, 9, 2], [0.97, 0.17, 0.075, 8, 3]];
    L.forEach(([u, v, r, n, c], i) => { put(g, W * u, H * v + H * 0.008, H * r, i * 0.7, (q) => S.gear(q, n, dk, null)); put(g, W * u, H * v, H * r * 0.95, i * 0.7, (q) => S.gear(q, n, cs[c], dk, 4 + (i % 3))); put(g, W * u, H * v, H * r * 0.2, 0, (q) => { circ(q, 0, 0, 1, sh(cs[c], 0.3)); circ(q, 0, 0, 0.45, dk); }); });
  });
  D('rivetplate', (g, W, H, base, acc) => {
    const rv = pick(acc, '#d9a441'), rnd = U.rng(5), rows = 7, rh = H / rows;
    for (let j = 0; j < rows; j++) {
      const n = 5 + (j % 2), pw = W / n;
      for (let i = -1; i <= n; i++) {
        const x = (i + (j % 2) * 0.5) * pw, y = j * rh, k = (rnd() - 0.5) * 0.22 - 0.08;
        g.fillStyle = grad(g, 0, y, 0, y + rh, [[0, sh(base, k + 0.2)], [0.12, sh(base, k + 0.04)], [0.9, sh(base, k - 0.12)], [1, sh(base, -0.6)]]); g.fillRect(x, y, pw - W * 0.003, rh);
        g.fillStyle = sh(base, -0.62); g.fillRect(x + pw - W * 0.004, y, W * 0.004, rh);
        for (let q = 0; q < 6; q++) for (const yy of [0.2, 0.8]) put(g, x + pw * (0.07 + q * 0.172), y + rh * yy, H * 0.0085, 0, (h) => { circ(h, 0.15, 0.25, 1.15, 'rgba(0,0,0,0.5)'); circ(h, 0, 0, 1, rv); circ(h, -0.3, -0.35, 0.4, sh(rv, 0.5)); });
      }
    }
  }, { nf: 1 });
  D('dialface', (g, W, H, base, acc) => {
    const br = pick(acc, '#e0b050'), ink = '#1c1a22', cream = '#f6ecd2';
    const dial = (x, y, r, hands) => put(g, x, y, H * r, 0, (q) => {
      circ(q, 0, 0, 1, br); circ(q, 0, 0, 0.91, sh(br, -0.35)); circ(q, 0, 0, 0.87, cream);
      for (let i = 0; i < 60; i++) line(q, [P((i / 60) * TAU, 0.82), P((i / 60) * TAU, i % 5 ? 0.77 : 0.72)], i % 5 ? 0.012 : 0.03, ink);
      for (let i = 0; i < 12; i++) { q.save(); q.rotate((i / 12) * TAU); for (const b of i % 3 ? [0] : [-0.05, 0.05]) poly(q, [[b - 0.022, -0.66], [b + 0.022, -0.66], [b + 0.014, -0.46], [b - 0.014, -0.46]], ink); q.restore(); }
      for (let i = 0; i < 40; i++) line(q, [P((i / 40) * TAU, 0.16), P((i / 40) * TAU + 0.3, 0.38)], 0.012, hexA(br, 0.8)); ringL(q, 0, 0, 0.4, 0.02, br);
      if (hands) { q.save(); q.rotate(-1.05); poly(q, [[-0.045, 0.1], [-0.07, -0.28], [0, -0.46], [0.07, -0.28], [0.045, 0.1]], ink); q.restore(); q.save(); q.rotate(0.95); poly(q, [[-0.032, 0.14], [-0.045, -0.42], [0, -0.7], [0.045, -0.42], [0.032, 0.14]], ink); q.restore(); }
      circ(q, 0, 0, 0.07, br); circ(q, 0, 0, 0.03, ink);
    });
    dial(W * 0.37, H * 0.5, 0.22, 1); dial(W * 0.85, 0, 0.26, 0); dial(W * 0.12, H * 0.5, 0.12, 1); dial(W * 0.3, 0, 0.16, 0);
    for (const [u0, u1] of [[0.0, 0.05], [0.19, 0.24], [0.5, 1]]) for (const [v, w] of [[0.47, 0.012], [0.5, 0.026], [0.53, 0.012]]) { g.fillStyle = v === 0.5 ? br : cream; g.fillRect(W * u0, H * (v - w / 2), W * (u1 - u0), H * w); }
  });
  TD('pipework', (g, W, H, base, acc) => {
    const br = pick(acc, '#d9a441'), cu = '#c46f42', tl = '#3aa79b';
    const pipe = (pts, r, c) => { const p = pts.map(([x, y]) => [W * x, H * y]); g.lineCap = 'butt'; for (const [k, col] of [[1, sh(c, -0.55)], [0.8, sh(c, -0.1)], [0.42, sh(c, 0.18)], [0.14, sh(c, 0.6)]]) { g.strokeStyle = col; g.lineWidth = H * r * k; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y - H * r * (1 - k) * 0.12) : g.moveTo(x, y - H * r * (1 - k) * 0.12))); g.stroke(); } };
    pipe([[0, 0.62], [0.28, 0.62], [0.28, 0.48], [0.62, 0.48], [0.62, 0.62], [1, 0.62]], 0.07, br); pipe([[0, 0.42], [0.2, 0.42], [0.2, 0.34], [0.45, 0.34], [0.45, 0.56], [0.8, 0.56], [0.8, 0.42], [1, 0.42]], 0.05, cu); pipe([[0, 0.1], [0.5, 0.1], [0.5, 0.2], [0.72, 0.2], [0.72, 0.1], [1, 0.1]], 0.045, tl);
    const joint = (u, v, c, rot) => put(g, W * u, H * v, H * 0.045, rot ? Math.PI / 2 : 0, (q) => { rrect(q, -0.3, -1.05, 0.6, 2.1, 0.12, sh(c, -0.4)); rrect(q, -0.22, -0.95, 0.3, 1.9, 0.1, sh(c, 0.25)); });
    for (const [u, v, c, r] of [[0.12, 0.62, br], [0.36, 0.48, br], [0.54, 0.48, br], [0.74, 0.62, br], [0.92, 0.62, br], [0.08, 0.42, cu], [0.32, 0.34, cu], [0.6, 0.56, cu], [0.9, 0.42, cu], [0.18, 0.1, tl], [0.4, 0.1, tl], [0.86, 0.1, tl]]) joint(u, v, c, r);
    for (const [u, v, a] of [[0.2, 0.52, 0.6], [0.7, 0.4, -0.8], [0.9, 0.27, 0.2], [0.34, 0.2, -0.4]]) put(g, W * u, H * v, H * 0.062, 0, (q) => { circ(q, 0, 0, 1, sh(br, -0.3)); circ(q, 0, 0, 0.86, '#fbf6e6'); for (let i = 0; i < 9; i++) line(q, [P(2.4 + i * 0.58, 0.76), P(2.4 + i * 0.58, 0.6)], 0.06, i > 6 ? '#e53935' : '#26262c'); q.save(); q.rotate(a); poly(q, [[-0.07, 0.1], [0, -0.66], [0.07, 0.1]], '#e53935'); q.restore(); circ(q, 0, 0, 0.11, '#26262c'); });
    const rnd = U.rng(8); for (const [u, v] of [[0.28, 0.4], [0.62, 0.36], [0.45, 0.26], [0.8, 0.32], [0.04, 0.3]]) for (let i = 0; i < 7; i++) put(g, W * (u - i * 0.012 + (rnd() - 0.5) * 0.02), H * (v - i * 0.022), H * (0.018 + i * 0.006), 0, (q) => circ(q, 0, 0, 1, 'rgba(255,255,255,' + (0.5 - i * 0.06) + ')'));
  }, { nf: 1 });
  // 2. Night Market
  D('noodlebowl', (g, W, H, base, acc) => {
    const r = pick(acc, '#d8392b');
    // the broth runs back along the sills in waves
    for (const [v, c] of [[0.6, '#f0a23a'], [0.65, '#d9761f']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, H * (v + 0.016 * Math.sin((x / W) * TAU * 7 + v * 40))); g.lineTo(W, H); g.fill(); }
    for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 90; i++) { const u = i / 90; pts.push([W * u, H * (0.335 + k * 0.02 + 0.02 * Math.sin(u * TAU * 5 + k * 0.5))]); } line(g, pts, H * 0.013, k % 2 ? '#ffe09a' : '#f5c25a'); }
    for (const [u, v, s, rr] of [[0.13, 0.52, 0.135, -0.06], [0.385, 0.53, 0.17, 0.03], [0.64, 0.53, 0.13, -0.04]]) put(g, W * u, H * v, H * s, rr, (q) => S.bowl(q, r, '#ffe3a8'));
    for (const [u, v, s, t] of [[0.86, 0.05, 0.1, 0], [0.75, 0.17, 0.06, 1], [0.96, 0.16, 0.055, 2], [0.24, 0.06, 0.075, 1], [0.38, 0.13, 0.065, 0], [0.12, 0.15, 0.055, 2], [0.82, 0.46, 0.07, 0], [0.93, 0.5, 0.055, 1]]) put(g, W * u, H * v, H * s, u * 9, (q) => [() => S.naruto(q, '#ffffff', '#ff6f9a'), () => S.egg(q), () => S.chili(q, '#e5281f', '#4b9a3a')][t]());
  });
  D('parasols', (g, W, H, base, acc) => {
    const a = pick(acc, '#e5393f'), sets = [[a, '#fff1dc', '#2a1a2e'], ['#ffc23f', '#e8741f', '#5a2410'], ['#2fa8a0', '#f4fbe8', '#143a44'], ['#f48ab0', '#ffe3ee', '#7a2050'], ['#3f5fd0', '#cfe0ff', '#141f4a']];
    for (const [u, v, r, c] of [[0.02, 0.4, 0.12, 2], [0.12, 0.58, 0.15, 0], [0.235, 0.42, 0.14, 1], [0.35, 0.58, 0.16, 3], [0.47, 0.42, 0.13, 4], [0.575, 0.57, 0.14, 0], [0.69, 0.45, 0.12, 2], [0.8, 0.55, 0.12, 1], [0.92, 0.43, 0.11, 3], [0.3, 0.02, 0.17, 0], [0.16, 0.12, 0.12, 4], [0.44, 0.13, 0.11, 1], [0.86, 0, 0.2, 2], [0.74, 0.14, 0.1, 3], [0.975, 0.16, 0.1, 0]])
      put(g, W * u, H * v, H * r, u * 11, (q) => { circ(q, 0.06, 0.1, 1.02, 'rgba(0,0,0,0.35)'); S.parasol(q, ...sets[c]); });
  });
  TD('lanternrow', (g, W, H, base, acc) => {
    const c = pick(acc, '#ff3b2a'), cs = [c, '#ffb02e', c, '#ff6a8a'];
    const string = (v, sag, n, s, o) => { const pts = []; for (let i = 0; i <= n * 8; i++) { const u = i / (n * 8), f = (u * n) % 1; pts.push([W * u, H * (v + sag * 4 * f * (1 - f))]); } line(g, pts, H * 0.007, '#2a1a1a'); for (let i = 0; i < n * 2; i++) { const u = (i + 0.5) / (n * 2), f = (u * n) % 1, y = v + sag * 4 * f * (1 - f); put(g, W * u, H * (y + s * 1.02), H * s, Math.sin(i * 2.3) * 0.1, (q) => { const gr = q.createRadialGradient(0, -0.1, 0.2, 0, -0.1, 1.7); gr.addColorStop(0, hexA(cs[(i + o) % 4], 0.55)); gr.addColorStop(1, hexA(cs[(i + o) % 4], 0)); q.fillStyle = gr; q.fillRect(-1.8, -1.9, 3.6, 3.6); S.lantern(q, cs[(i + o) % 4], '#ffe9a8', '#3a1410'); }); } };
    string(0.31, 0.045, 5, 0.085, 0); string(0.51, 0.03, 4, 0.066, 1); string(0.045, 0.03, 6, 0.055, 2);
  }, { nf: 1 });
  TD('neonsigns', (g, W, H, base, acc) => {
    const p = pick(acc, '#ff3f8e'), cy = '#2fe6ff', ye = '#ffe23d', gr = '#4dff88', w = H * 0.011;
    const at = (x, y, s, pts, c, close) => glowL(g, (close ? pts.concat([pts[0]]) : pts).map(([a, b]) => [W * x + a * s * H * 1.5, H * y + b * s * H]), w, c);
    const arc = (cx, cy2, r, a0, a1, n) => Array.from({ length: (n || 24) + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (n || 24); return [cx + Math.cos(a) * r, cy2 + Math.sin(a) * r]; });
    const panel = (x, y, ww, hh, c) => { g.fillStyle = 'rgba(8,6,18,0.82)'; g.fillRect(W * x, H * y, W * ww, H * hh); glowL(g, [[W * x, H * y], [W * (x + ww), H * y], [W * (x + ww), H * (y + hh)], [W * x, H * (y + hh)], [W * x, H * y]], w * 0.8, c); };
    // a bowl of noodles with steam, an arrow, a fish, a cocktail, a star and a moon, each in its own frame
    panel(0.03, 0.35, 0.17, 0.3, cy); at(0.115, 0.53, 0.085, [[-1, -0.1], [1, -0.1], [0.6, 0.75], [-0.6, 0.75]], p, 1); for (const x of [-0.45, 0, 0.45]) at(0.115, 0.43, 0.085, [[x, 0.4], [x + 0.14, 0.1], [x - 0.14, -0.2], [x, -0.55]], ye);
    panel(0.235, 0.36, 0.2, 0.17, p); at(0.335, 0.445, 0.07, [[-1.6, -0.35], [0.4, -0.35], [0.4, -0.85], [1.7, 0], [0.4, 0.85], [0.4, 0.35], [-1.6, 0.35]], ye, 1);
    panel(0.235, 0.56, 0.2, 0.12, gr); for (let i = 0; i < 5; i++) at(0.262 + i * 0.036, 0.62, 0.04, [[-0.4, -0.8], [0.4, 0], [-0.4, 0.8]], gr);
    panel(0.475, 0.36, 0.2, 0.28, ye); at(0.565, 0.5, 0.09, arc(0, 0, 0.8, -2.5, 2.5).concat([[-1.3, 0.75], [-1.3, -0.75], [-0.64, -0.48]]), cy); at(0.565, 0.5, 0.09, arc(0.35, -0.2, 0.1, 0, TAU, 10), cy);
    panel(0.72, 0.38, 0.11, 0.26, p); at(0.775, 0.5, 0.075, [[-0.8, -0.8], [0.8, -0.8], [0, 0.2]], gr, 1); at(0.775, 0.5, 0.075, [[0, 0.2], [0, 0.95], [-0.45, 0.95], [0.45, 0.95]], gr);
    panel(0.865, 0.37, 0.11, 0.24, cy); at(0.92, 0.49, 0.085, arc(0, 0, 0.9, 0.8, TAU - 0.8).concat(arc(0.4, 0, 0.66, TAU - 1.15, 1.15).slice(1)), ye, 1);
    at(0.86, 0.1, 0.1, Array.from({ length: 10 }, (_, i) => P((i / 10) * TAU - Math.PI / 2, i % 2 ? 0.42 : 1)), p, 1); for (let i = 0; i < 4; i++) at(0.12 + i * 0.1, 0.1, 0.055, [[-0.8, 0.7], [0, -0.7], [0.8, 0.7]], i % 2 ? cy : p);
  }, { nf: 1 });
  // 3. Lost Temple
  D('carvedstone', (g, W, H, base, acc) => {
    const st = pick(acc, '#a79a7e'), rnd = U.rng(31), rows = 6, rh = H / rows;
    for (let j = 0; j < rows; j++) { let x = -(j % 2) * W * 0.06; while (x < W) { const bw = W * (0.1 + rnd() * 0.07), y = j * rh, k = (rnd() - 0.5) * 0.2; g.fillStyle = sh(st, k); g.fillRect(x, y, bw, rh); g.fillStyle = sh(st, k + 0.25); g.fillRect(x, y, bw, rh * 0.06); g.fillRect(x, y, W * 0.004, rh); g.fillStyle = sh(st, -0.62); g.fillRect(x + bw - W * 0.005, y, W * 0.005, rh); g.fillRect(x, y + rh * 0.95, bw, rh * 0.06);
      const c = x + bw / 2, t = Math.floor(rnd() * 5), dr = (q) => { const f = [() => S.fret(q, '#000', 0.2), () => { ringL(q, 0, 0, 0.7, 0.18, '#000'); circ(q, 0, 0, 0.26, '#000'); }, () => { for (const s of [-1, 0, 1]) line(q, [[-0.8, s * 0.5], [0.8, s * 0.5]], 0.18, '#000'); }, () => { for (const s of [-1, 1]) { circ(q, s * 0.4, -0.25, 0.2, '#000'); } line(q, [[-0.6, 0.45], [0.6, 0.45]], 0.2, '#000'); }, () => { for (let i = 0; i < 3; i++) line(q, [[-0.75 + i * 0.25, 0.75 - i * 0.5], [0.75 - i * 0.25, 0.75 - i * 0.5]], 0.2, '#000'); }][t]; f(); };
      const G = U.canvas(64, 64); G.g.translate(32, 32); G.g.scale(26, 26); dr(G.g); const tint = (col, dx, dy) => { const T2 = U.canvas(64, 64); T2.g.drawImage(G.c, 0, 0); T2.g.globalCompositeOperation = 'source-in'; T2.g.fillStyle = col; T2.g.fillRect(0, 0, 64, 64); const s = rh * 0.78; g.drawImage(T2.c, c - s * 0.75 + dx, y + rh * 0.5 - s / 2 + dy, s * 1.5, s); };
      tint(sh(st, 0.35), W * 0.0022, H * 0.004); tint(sh(st, -0.5), 0, 0); x += bw; } }
    for (let i = 0; i < 260; i++) { const x = rnd() * W, y = H * Math.pow(rnd(), 0.6), r = H * (0.004 + rnd() * 0.014); put(g, x, y, r, 0, (q) => circ(q, 0, 0, 1, hexA(rnd() < 0.5 ? '#5f8a3a' : '#7aa84a', 0.35))); }
  }, { nf: 1 });
  D('goldenidol', (g, W, H, base, acc) => {
    const au = pick(acc, '#e5b030'), jd = '#2fa374', dk = '#3a2208';
    for (const [u, v, s] of [[0.37, 0.49, 0.2], [0.1, 0.5, 0.12], [0.64, 0.5, 0.12]]) put(g, W * u, H * v, H * s, 0, (q) => S.idol(q, au, dk, jd));
    for (let i = 0; i < 32; i++) { const x = (i / 32) * W; g.fillStyle = i % 2 ? au : sh(au, -0.28); for (let k = 0; k < 3; k++) g.fillRect(x + (W / 32) * k * 0.17, H * (0.7 - k * 0.022), (W / 32) * (1 - k * 0.34), H * 0.022); }
    g.fillStyle = sh(au, -0.4); g.fillRect(0, H * 0.722, W, H * 0.02);
    put(g, W * 0.85, 0, H * 0.24, 0, (q) => { for (let i = 0; i < 24; i++) { q.save(); q.rotate((i / 24) * TAU); poly(q, [[-0.08, -0.6], [0, -1], [0.08, -0.6]], i % 2 ? au : jd); q.restore(); } circ(q, 0, 0, 0.62, au); ringL(q, 0, 0, 0.5, 0.05, dk); for (let i = 0; i < 12; i++) { q.save(); q.rotate((i / 12) * TAU); rrect(q, -0.04, -0.46, 0.08, 0.14, 0.02, dk); q.restore(); } circ(q, 0, 0, 0.26, jd); circ(q, 0, 0, 0.12, au); });
    for (const u of [0.14, 0.24, 0.34, 0.44]) put(g, W * u, H * 0.1, H * 0.05, 0, (q) => S.fret(q, au, 0.24));
    for (const [u, r] of [[0.8, 0.07], [0.92, 0.07]]) put(g, W * u, H * 0.5, H * r, 0, (q) => S.fret(q, au, 0.24));
  });
  D('jadejaguar', (g, W, H, base, acc) => {
    const jd = pick(acc, '#37b07c'), dk = '#0d3a2c', go = '#f0c04a', rnd = U.rng(77);
    g.fillStyle = grad(g, 0, 0, 0, H, [[0, sh(jd, 0.12)], [0.5, jd], [1, sh(jd, -0.45)]]); g.fillRect(0, 0, W, H);
    const pts = []; for (let t = 0; t < 900 && pts.length < 120; t++) { const x = rnd() * W, y = rnd() * H * 0.76; if (Math.hypot((x - W * 0.6) / 1.5, y - H * 0.48) < H * 0.17) continue; if (pts.every((q) => Math.hypot((q[0] - x) / 1.5, q[1] - y) > H * 0.066)) pts.push([x, y]); }
    for (const [x, y] of pts) put(g, x, y, H * (0.024 + rnd() * 0.012), rnd() * 6, (q) => { const n = 4 + Math.floor(rnd() * 2); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; q.strokeStyle = dk; q.lineWidth = 0.42; q.lineCap = 'round'; q.beginPath(); q.arc(0, 0, 0.95, a, a + (TAU / n) * 0.62); q.stroke(); } circ(q, 0, 0, 0.32, sh(jd, -0.35)); });
    // the jaguar's face on the door, looking forward
    put(g, W * 0.6, H * 0.48, H * 0.165, 0, (q) => {
      for (const s of [-1, 1]) { circ(q, s * 0.62, -0.72, 0.32, dk); circ(q, s * 0.62, -0.7, 0.17, sh(jd, 0.3)); } q.fillStyle = sh(jd, 0.14); q.beginPath(); q.moveTo(-0.85, -0.5); q.quadraticCurveTo(0, -1.05, 0.85, -0.5); q.quadraticCurveTo(1, 0.3, 0.45, 0.9); q.quadraticCurveTo(0, 1.1, -0.45, 0.9); q.quadraticCurveTo(-1, 0.3, -0.85, -0.5); q.fill(); line(q, [[-0.85, -0.5], [-0.9, 0.2], [-0.45, 0.9]], 0.07, dk); line(q, [[0.85, -0.5], [0.9, 0.2], [0.45, 0.9]], 0.07, dk);
      for (const s of [-1, 1]) { poly(q, [[s * 0.16, -0.06], [s * 0.36, -0.26], [s * 0.7, -0.2], [s * 0.46, 0.04]], go); circ(q, s * 0.42, -0.12, 0.08, '#10140e'); for (let i = 0; i < 3; i++) line(q, [[s * (0.2 + i * 0.2), -0.46 - i * 0.02], [s * (0.14 + i * 0.22), -0.68 + i * 0.08]], 0.08, dk); for (let i = 0; i < 3; i++) circ(q, s * (0.3 + i * 0.12), 0.46 + (i % 2) * 0.1, 0.04, dk); }
      poly(q, [[-0.2, 0.2], [0.2, 0.2], [0, 0.42]], dk); line(q, [[0, 0.42], [0, 0.56]], 0.06, dk); q.fillStyle = dk; q.beginPath(); q.moveTo(-0.36, 0.58); q.quadraticCurveTo(0, 0.5, 0.36, 0.58); q.quadraticCurveTo(0, 0.98, -0.36, 0.58); q.fill(); for (const s of [-1, 1]) poly(q, [[s * 0.2, 0.56], [s * 0.28, 0.56], [s * 0.23, 0.76]], '#fff8e6');
    });
  }, { nf: 1 });
  TD('serpent', (g, W, H, base, acc) => {
    const a = pick(acc, '#1fae8a'), N = 120, wave = (u) => H * (0.47 + 0.105 * Math.sin(u * TAU * 2)), cs = [a, '#2f6fd6', '#ffc23f', '#e5402f'];
    for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const u = i / N, y = wave(u), sl = Math.cos(u * TAU * 2) * 0.35; g.save(); g.translate(W * u, y + s * H * 0.055); g.scale(1.5, 1); g.rotate((s > 0 ? Math.PI : 0) + sl * 0.6 - s * 0.5); g.scale(H * 0.052, H * 0.075); poly(g, [[-0.34, 0.2], [-0.2, -0.6], [0, -1], [0.2, -0.6], [0.34, 0.2]], cs[i % 4]); line(g, [[0, 0.1], [0, -0.75]], 0.06, 'rgba(255,255,255,0.55)'); g.restore(); }
    const pts = []; for (let i = -8; i <= 128; i++) pts.push([(W * i) / 120, wave(i / 120)]);
    line(g, pts, H * 0.15, sh(a, -0.6)); line(g, pts, H * 0.134, sh(a, -0.12));
    for (let i = 0; i < 120; i++) for (const k of [-1, 0, 1]) { const u = (i + (k ? 0.5 : 0)) / 120, y = wave(u) + k * H * 0.036; put(g, W * u, y, H * 0.021, 0, (q) => { q.fillStyle = i % 10 < 2 ? '#ffc23f' : sh(a, 0.12 + 0.12 * k); q.beginPath(); q.moveTo(-0.9, -0.8); q.quadraticCurveTo(0.9, -0.6, 0.9, 0); q.quadraticCurveTo(0.9, 0.6, -0.9, 0.8); q.closePath(); q.fill(); }); }
    for (let i = 0; i < 16; i++) put(g, (W * (i + 0.5)) / 16, H * 0.1, H * 0.05, 0, (q) => S.fret(q, i % 2 ? '#ffc23f' : a, 0.26));
  });
  // 4. Toybox
  D('crayonday', (g, W, H, base, acc) => {
    const rnd = U.rng(12), wob = () => (rnd() - 0.5) * H * 0.008;
    const cr = (pts, c, w) => { for (let k = 0; k < 3; k++) { g.globalAlpha = 0.55; line(g, pts.map(([x, y]) => [W * x + wob(), H * y + wob()]), H * (w || 0.013), c); } g.globalAlpha = 1; };
    const fill = (x0, y0, x1, y1, c) => { const n = Math.round(((x1 - x0) * W) / (H * 0.02)), p = []; for (let i = 0; i <= n; i++) p.push([x0 + ((x1 - x0) * i) / n, i % 2 ? y0 : y1]); cr(p, c, 0.012); };
    const ci = (x, y, r, c) => cr(Array.from({ length: 20 }, (_, i) => [x + (Math.cos((i / 18) * TAU) * r * H * 1.5) / W, y + Math.sin((i / 18) * TAU) * r]), c);
    const gr = '#3fae3a'; cr(Array.from({ length: 80 }, (_, i) => [i / 79, 0.665 - (i % 2) * 0.03]), gr);
    const wall = pick(acc, '#e5393f'); fill(0.3, 0.46, 0.42, 0.655, wall); cr([[0.3, 0.46], [0.42, 0.46], [0.42, 0.66], [0.3, 0.66], [0.3, 0.46]], '#7a1f1f'); cr([[0.285, 0.465], [0.36, 0.35], [0.435, 0.465]], '#2f5fd0', 0.02); fill(0.345, 0.55, 0.375, 0.655, '#8a5a30'); cr([[0.385, 0.5], [0.41, 0.5], [0.41, 0.56], [0.385, 0.56], [0.385, 0.5]], '#2f9be6');
    ci(0.12, 0.42, 0.06, '#ffc21f'); fill(0.095, 0.385, 0.145, 0.455, '#ffd84a'); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; cr([[0.12 + (Math.cos(a) * 0.08 * H * 1.5) / W, 0.42 + Math.sin(a) * 0.08], [0.12 + (Math.cos(a) * 0.115 * H * 1.5) / W, 0.42 + Math.sin(a) * 0.115]], '#ff9a1f'); }
    const fl = (x, c, h) => { cr([[x, 0.655], [x, 0.655 - h]], gr); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ci(x + (Math.cos(a) * 0.026 * H * 1.5) / W, 0.655 - h + Math.sin(a) * 0.026, 0.017, c); } ci(x, 0.655 - h, 0.01, '#ffd84a'); }; fl(0.2, '#ff5fa2', 0.13); fl(0.245, '#8a4bff', 0.1); fl(0.48, '#ff9a1f', 0.12); fl(0.9, '#ff5fa2', 0.12);
    // a car, a person, a cloud and a rainbow over the hood
    cr([[0.56, 0.62], [0.56, 0.55], [0.6, 0.545], [0.63, 0.47], [0.7, 0.47], [0.725, 0.545], [0.77, 0.55], [0.77, 0.62], [0.56, 0.62]], '#2f5fd0', 0.016); fill(0.57, 0.56, 0.76, 0.61, '#4fa8ff'); ci(0.61, 0.625, 0.03, '#222'); ci(0.72, 0.625, 0.03, '#222');
    ['#e5393f', '#ff9a1f', '#ffd21f', '#3fae3a', '#2f8fe6', '#8a4bff'].forEach((c, i) => cr(Array.from({ length: 16 }, (_, k) => { const a = (k / 15) * Math.PI * 0.5, r = 0.27 - i * 0.028; return [0.72 + (Math.sin(a) * r * H * 1.35) / W, Math.cos(a) * r]; }), c, 0.02));
    ci(0.24, 0.1, 0.05, '#4fa8ff'); ci(0.29, 0.08, 0.06, '#4fa8ff'); ci(0.34, 0.1, 0.05, '#4fa8ff'); for (const [x, y] of [[0.14, 0.1], [0.43, 0.14], [0.47, 0.06]]) cr([[x - 0.015, y + 0.02], [x, y], [x + 0.015, y + 0.02]], '#333');
  });
  D('toybricks', (g, W, H, base, acc) => {
    const rnd = U.rng(19), cs = ['#e5393f', '#ffcf1f', '#2f7bff', '#3fb54a', '#f4f4f4', pick(acc, '#ff8a1f')], n = 40, bw = W / n, bh = H * 0.062;
    // a wall built up from the sills, uneven along the top like someone stopped halfway
    const brick = (x, y, w, c) => { g.fillStyle = c; g.fillRect(x, y, w, bh); g.fillStyle = sh(c, 0.28); g.fillRect(x, y, w, bh * 0.12); g.fillStyle = sh(c, -0.35); g.fillRect(x, y + bh * 0.9, w, bh * 0.1); g.fillRect(x + w - bw * 0.07, y, bw * 0.07, bh); };
    const stud = (x, y, c) => { g.fillStyle = sh(c, -0.12); g.fillRect(x + bw * 0.22, y - bh * 0.2, bw * 0.56, bh * 0.2); g.fillStyle = sh(c, 0.35); g.fillRect(x + bw * 0.22, y - bh * 0.2, bw * 0.56, bh * 0.06); };
    const top = Array.from({ length: n }, (_, i) => Math.round(4.6 + 1.5 * Math.sin(i * 0.5) + 1.2 * Math.sin(i * 1.3 + 2)));
    for (let r = 0; r < 8; r++) for (let i = 0; i < n;) { let w = 2 + Math.floor(rnd() * 3); const c = cs[Math.floor(rnd() * cs.length)]; let k = 0; while (k < w && i + k < n && top[i + k] > r) k++; if (k) { const y = H * 0.78 - (r + 1) * bh; for (let j = 0; j < k; j++) if (top[i + j] === r + 1) stud((i + j) * bw, y, c); brick(i * bw, y, k * bw, c); } i += Math.max(1, k || 1); }
    for (const [u, v, s, c, a] of [[0.85, 0.07, 0.085, 0, 0.2], [0.76, 0.16, 0.06, 1, -0.5], [0.95, 0.17, 0.06, 2, 0.9], [0.2, 0.08, 0.07, 3, 0.3], [0.33, 0.14, 0.06, 1, -0.2], [0.43, 0.06, 0.065, 0, 0.8]]) put(g, W * u, H * v, H * s, a, (q) => { rrect(q, -0.9, -0.54, 1.9, 1.24, 0.1, 'rgba(0,0,0,0.35)'); S.brick(q, cs[c]); });
  });
  D('marbles', (g, W, H, base, acc) => {
    const rnd = U.rng(28), cs = [['#2f7bff', '#e0f4ff'], ['#e5393f', '#ffd84a'], ['#2fae5a', '#eaffd0'], ['#ffb01f', '#e5393f'], ['#8a4bff', '#ffc4ff'], ['#26313f', '#7df9ff'], [pick(acc, '#ff7ac0'), '#ffffff']], pts = [];
    for (let t = 0; t < 4000 && pts.length < 90; t++) { const r = H * (0.024 + Math.pow(rnd(), 2) * 0.07), x = rnd() * W, y = H * 0.02 + rnd() * H * 0.68; if (pts.every((q) => Math.hypot((q[0] - x) / 1.5, q[1] - y) > (q[2] + r) * 1.04)) pts.push([x, y, r]); }
    for (const [x, y, r] of pts) { const c = cs[Math.floor(rnd() * cs.length)]; put(g, x + r * 0.2, y + r * 0.3, r, 0, (q) => circ(q, 0, 0, 1.02, 'rgba(0,0,0,0.3)')); put(g, x, y, r, rnd() * 6, (q) => S.marble(q, c[0], c[1])); }
  });
  TD('trainset', (g, W, H, base, acc) => {
    const rail = '#8d97a5', c0 = pick(acc, '#e5393f');
    for (const v of [0.655, 0.2]) { for (let i = 0; i < 50; i++) { g.fillStyle = '#8a5a30'; g.fillRect(((i + 0.2) / 50) * W, H * (v - 0.004), W * 0.011, H * 0.036); } for (const d of [0, 0.024]) { g.fillStyle = rail; g.fillRect(0, H * (v + d), W, H * 0.009); } }
    const wheel = (x, y, r) => put(g, x, y, r, 0, (q) => { circ(q, 0, 0, 1, '#1d2026'); circ(q, 0, 0, 0.62, '#ffcf1f'); circ(q, 0, 0, 0.24, '#1d2026'); });
    const car = (u, w, c, kind) => {
      const x = W * u, ww = W * w, y = H * 0.625;
      if (kind === 'engine') { rrect(g, x + ww * 0.02, y - H * 0.15, ww * 0.36, H * 0.15, H * 0.012, c); rrect(g, x, y - H * 0.175, ww * 0.42, H * 0.03, H * 0.012, sh(c, -0.35)); rrect(g, x + ww * 0.09, y - H * 0.125, ww * 0.2, H * 0.06, H * 0.01, '#cfeaff'); rrect(g, x + ww * 0.34, y - H * 0.1, ww * 0.58, H * 0.1, H * 0.04, sh(c, 0.08)); rrect(g, x + ww * 0.72, y - H * 0.17, ww * 0.1, H * 0.08, H * 0.01, '#26292f'); rrect(g, x + ww * 0.69, y - H * 0.185, ww * 0.16, H * 0.026, H * 0.008, '#ffcf1f'); put(g, x + ww * 0.9, y - H * 0.055, H * 0.022, 0, (q) => circ(q, 0, 0, 1, '#fff3b0')); poly(g, [[x + ww * 0.9, y], [x + ww * 1.03, y + H * 0.02], [x + ww * 0.9, y + H * 0.02]], '#26292f'); for (let i = 0; i < 5; i++) put(g, x + ww * (0.74 - i * 0.2), y - H * (0.22 + i * 0.014), H * (0.022 + i * 0.008), 0, (q) => circ(q, 0, 0, 1, 'rgba(255,255,255,' + (0.85 - i * 0.14) + ')')); }
      else { rrect(g, x + ww * 0.04, y - H * 0.11, ww * 0.92, H * 0.11, H * 0.012, c); rrect(g, x + ww * 0.04, y - H * 0.11, ww * 0.92, H * 0.022, H * 0.01, sh(c, 0.3)); if (kind === 'animals') for (const [k, col] of [[0.28, '#ffcf8a'], [0.7, '#b98a5a']]) { put(g, x + ww * k, y - H * 0.135, H * 0.042, 0, (q) => { for (const s of [-1, 1]) circ(q, s * 0.62, -0.62, 0.34, col); circ(q, 0, 0, 1, col); for (const s of [-1, 1]) circ(q, s * 0.34, -0.1, 0.13, '#222'); circ(q, 0, 0.26, 0.2, '#6a3a1c'); }); rrect(g, x + ww * 0.04, y - H * 0.11, ww * 0.92, H * 0.11, H * 0.012, c); } else for (let i = 0; i < 3; i++) put(g, x + ww * (0.24 + i * 0.26), y - H * 0.055, H * 0.026, i, (q) => S.star(q, '#ffffff')); }
      rrect(g, x - ww * 0.06, y - H * 0.012, ww * 0.12, H * 0.014, 0, '#26292f'); for (const k of kind === 'engine' ? [0.16, 0.42, 0.62, 0.82] : [0.24, 0.76]) wheel(x + ww * k, y + H * 0.012, H * 0.03);
    };
    car(0.02, 0.15, '#2f7bff', 'animals'); car(0.19, 0.15, '#3fb54a', 'stars'); car(0.36, 0.15, '#ffb01f', 'animals'); car(0.53, 0.18, c0, 'engine');
    car(0.76, 0.1, '#8a4bff', 'stars'); car(0.88, 0.1, '#ff6fa8', 'stars');
  });
  // 5. Skyborne
  TD('cloudline', (g, W, H, base, acc) => {
    const c = onLight(base, acc, '#ffffff', '#7fb4e6'), rnd = U.rng(3);
    g.fillStyle = hexA(c, 0.95); g.fillRect(0, H * 0.655, W, H * 0.4);
    for (const [v, s, n, k] of [[0.6, 0.075, 15, -0.12], [0.645, 0.085, 13, 0]]) for (let i = 0; i < n; i++) put(g, (W * (i + rnd() * 0.5)) / n, H * (v + (rnd() - 0.5) * 0.03), H * s * (0.8 + rnd() * 0.5), 0, (q) => S.cloud(q, k ? sh(c, k) : c, sh(c, -0.2)));
    for (const [u, v, s] of [[0.1, 0.4, 0.06], [0.34, 0.36, 0.075], [0.58, 0.41, 0.055], [0.8, 0.37, 0.065], [0.22, 0.1, 0.08], [0.43, 0.14, 0.055], [0.74, 0.12, 0.07], [0.92, 0.07, 0.085]]) put(g, W * u, H * v, H * s, 0, (q) => S.cloud(q, c, sh(c, -0.2)));
  });
  D('barnstormer', (g, W, H, base, acc) => {
    const r = pick(acc, '#d8302a'), cr = '#fff3da', nv = '#1a2a55';
    // sunburst over the hood, a checkered cowling on the nose, bands round the tail and a star on the door
    for (let i = 0; i < 14; i++) { const a0 = (i / 14) * Math.PI * 0.5, a1 = ((i + 1) / 14) * Math.PI * 0.5, R = H * 0.9, x = W * 0.665; poly(g, [[x, 0], [x + Math.cos(a0) * R, Math.sin(a0) * R * 0.5], [x + Math.cos(a1) * R, Math.sin(a1) * R * 0.5]], i % 2 ? r : cr); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 12; j++) { g.fillStyle = (i + j) % 2 ? nv : cr; g.fillRect(W * (0.93 + i * 0.0175), H * 0.06 * j, W * 0.0178, H * 0.0605); }
    for (const [u, w, c] of [[0, 0.05, nv], [0.05, 0.03, cr], [0.08, 0.05, r], [0.13, 0.03, cr], [0.16, 0.02, nv]]) { g.fillStyle = c; g.fillRect(W * u, 0, W * w, H); }
    g.fillStyle = cr; g.fillRect(W * 0.18, H * 0.49, W * 0.5, H * 0.035); g.fillStyle = r; g.fillRect(W * 0.18, H * 0.53, W * 0.5, H * 0.018);
    put(g, W * 0.42, H * 0.5, H * 0.155, 0, (q) => { circ(q, 0, 0, 1.08, cr); circ(q, 0, 0, 1, nv); circ(q, 0, 0, 0.74, cr); circ(q, 0, 0, 0.66, r); S.star(q, cr, 0.42); q.save(); q.scale(0.62, 0.62); S.star(q, cr, 0.42); q.restore(); });
    for (let i = 0; i < 5; i++) put(g, W * (0.24 + i * 0.05), H * 0.1, H * 0.034, 0, (q) => S.star(q, cr, 0.42));
  });
  D('kiteday', (g, W, H, base, acc) => {
    const cs = [[pick(acc, '#ff4f5e'), '#ffd23f'], ['#2fa8ff', '#ffffff'], ['#3fc46a', '#ffe23d'], ['#ff8a1f', '#8a2be2'], ['#ff6fc0', '#2fe0d0']];
    for (const [u, v, s, r, c] of [[0.1, 0.44, 0.13, -0.5, 1], [0.24, 0.5, 0.1, 0.3, 0], [0.4, 0.42, 0.15, -0.25, 2], [0.56, 0.5, 0.11, 0.4, 3], [0.72, 0.42, 0.12, -0.4, 4], [0.88, 0.45, 0.11, 0.2, 0], [0.2, 0.06, 0.1, 1.2, 3], [0.38, 0.1, 0.09, -1.1, 1], [0.8, 0.07, 0.12, 1.5, 2], [0.95, 0.12, 0.08, -1.3, 4]]) put(g, W * u, H * v, H * s, r, (q) => S.kite(q, ...cs[c]));
    const c = onLight(base, acc, 'rgba(255,255,255,0.75)', 'rgba(60,100,160,0.7)'); for (const [u, v] of [[0.17, 0.66], [0.47, 0.64], [0.79, 0.62]]) for (const k of [0, 1, 2]) { g.strokeStyle = acc === WHITE ? c : acc; g.lineWidth = H * 0.008; g.beginPath(); g.moveTo(W * (u - 0.07 + k * 0.012), H * (v + k * 0.018)); g.quadraticCurveTo(W * u, H * (v - 0.03 + k * 0.018), W * (u + 0.07 - k * 0.02), H * (v + k * 0.018)); g.stroke(); }
  });
  TD('jetstream', (g, W, H, base, acc) => {
    const c = pick(acc, '#9fdcff'), rnd = U.rng(21);
    for (let k = 0; k < 15; k++) { const v = 0.06 + k * 0.045, pts = [], ph = rnd() * TAU, am = 0.008 + rnd() * 0.02, f = 1 + Math.floor(rnd() * 3); for (let i = 0; i <= 80; i++) pts.push([(W * i) / 80, H * (v + am * Math.sin((i / 80) * TAU * f + ph))]); g.globalAlpha = 0.35 + rnd() * 0.5; line(g, pts, H * (0.004 + rnd() * 0.012), k % 4 ? c : '#ffffff'); } g.globalAlpha = 1;
    // curls that roll off the wind, like on an old weather map
    const curl = (x, y, s, d) => { const pts = [[x - s * 5, y]]; for (let i = 0; i <= 34; i++) { const t = i / 34, a = -Math.PI / 2 + t * Math.PI * 2.6, r = s * (1 - t * 0.72); pts.push([x + Math.cos(a) * r * 1.5, y + d * (s + Math.sin(a) * r)]); } line(g, pts, H * 0.019, c); line(g, pts, H * 0.008, '#ffffff'); };
    for (const [u, v, s, d] of [[0.2, 0.38, 0.05, 1], [0.38, 0.6, 0.045, -1], [0.55, 0.4, 0.055, 1], [0.72, 0.62, 0.05, -1], [0.94, 0.42, 0.045, 1], [0.3, 0.07, 0.04, 1], [0.85, 0.06, 0.045, 1]]) curl(W * u, H * v, H * s, d);
  }, { nf: 1 });
  // 6. Dig Site
  D('strata', (g, W, H, base, acc) => {
    const cs = ['#e8d2a2', '#c98f56', '#a8623a', '#dcb27a', '#7a4a34', '#c9a06a', '#5a3a30', '#b87a4a'], rnd = U.rng(9); let v = 0.36;
    const edge = (v0, k) => (x) => H * (v0 + 0.018 * Math.sin((x / W) * TAU * 2 + k) + 0.007 * Math.sin((x / W) * TAU * 9 + k * 3));
    for (let k = 0; k < 9; k++) { const f = edge(v, 0.5 + k * 0.25); g.fillStyle = k === 2 && acc !== WHITE ? acc : cs[k % 8]; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 5) g.lineTo(x, f(x)); g.lineTo(W, H); g.fill(); line(g, Array.from({ length: 60 }, (_, i) => [(W * i) / 59, f((W * i) / 59)]), H * 0.004, 'rgba(50,25,10,0.5)'); v += 0.03 + rnd() * 0.035; }
    for (let i = 0; i < 260; i++) put(g, rnd() * W, H * (0.4 + rnd() * 0.4), H * (0.002 + rnd() * 0.006), rnd() * 3, (q) => oval(q, 0, 0, 1.4, 0.8, 0, rnd() < 0.5 ? 'rgba(60,30,12,0.5)' : 'rgba(255,240,205,0.55)'));
    for (const [u, v2, s, r] of [[0.16, 0.56, 0.04, 0.4], [0.46, 0.6, 0.036, -0.3], [0.8, 0.55, 0.04, 0.2]]) put(g, W * u, H * v2, H * s, r, (q) => S.bone(q, '#fff3da', '#b89a70'));
    for (const [u, v2, s] of [[0.31, 0.52, 0.036], [0.63, 0.58, 0.04]]) put(g, W * u, H * v2, H * s, 0, (q) => S.ammonite(q, '#e6cfa0', '#6a4424', '#fff0d0'));
  });
  D('ribcage', (g, W, H, base, acc) => {
    const c = onLight(base, acc, '#f6eedb', '#2c2622'), dk = hexA(sh(c, -0.5), 0.8);
    // the spine along the roof line and a rib curving down from each piece of it
    for (let i = 0; i < 17; i++) { const u = 0.035 + i * 0.034, L = 0.3 + 0.34 * Math.sin(Math.PI * Math.min(1, (i + 2) / 17)); const p = (t) => [W * (u + 0.012 + 0.055 * Math.sin(t * Math.PI * 0.8)), H * (0.03 + L * t)]; for (const [w, col] of [[0.03, dk], [0.022, c]]) for (let k = 0; k < 16; k++) { const a = p(k / 16), b = p((k + 1) / 16); line(g, [a, b], H * w * (1 - 0.62 * (k / 16)), col); } put(g, W * (u + 0.008), H * 0.012, H * 0.036, 0, (q) => { rrect(q, -0.5, -1, 1, 1.9, 0.3, c); line(q, [[0.5, -0.8], [0.5, 0.8]], 0.12, dk); }); }
    // the skull comes out over the hood
    put(g, W * 0.84, 0, H * 0.2, 0, (q) => { q.fillStyle = c; q.beginPath(); q.moveTo(-1, 0); q.bezierCurveTo(-0.95, 0.7, -0.3, 0.8, 0, 0.5); q.bezierCurveTo(0.3, 0.42, 0.75, 0.42, 1.02, 0.16); q.lineTo(1.02, 0); q.closePath(); q.fill(); oval(q, -0.36, 0.34, 0.2, 0.15, 0.4, sh(base, -0.75)); oval(q, 0.66, 0.14, 0.1, 0.06, 0, sh(base, -0.75)); for (let i = 0; i < 6; i++) poly(q, [[0.18 + i * 0.13, 0.42 - i * 0.03], [0.28 + i * 0.13, 0.4 - i * 0.03], [0.23 + i * 0.13, 0.6 - i * 0.03]], c); });
  });
  D('ammonites', (g, W, H, base, acc) => {
    const a = pick(acc, '#d9b27a'), sets = [[a, '#5a3a1e', '#fff0cf'], ['#8f7bd6', '#2c1f5a', '#e6dcff'], ['#4fb0a4', '#123f44', '#dffff4']];
    for (const [u, v, s, r, c] of [[0.1, 0.5, 0.13, 0.4, 0], [0.24, 0.6, 0.075, 2, 1], [0.36, 0.47, 0.155, 4, 2], [0.5, 0.6, 0.08, 1, 0], [0.61, 0.46, 0.115, 3, 1], [0.75, 0.56, 0.095, 5, 0], [0.88, 0.46, 0.085, 0.8, 2], [0.2, 0.08, 0.1, 2.4, 2], [0.37, 0.06, 0.115, 5.4, 0], [0.86, 0.02, 0.18, 0, 0], [0.74, 0.16, 0.06, 1.5, 1], [0.97, 0.16, 0.055, 3, 2]]) put(g, W * u, H * v, H * s, r, (q) => S.ammonite(q, ...sets[c]));
  });
  D('inamber', (g, W, H, base, acc) => {
    const a = pick(acc, '#ff9a1a'), rnd = U.rng(40);
    g.fillStyle = grad(g, 0, 0, 0, H, [[0, sh(a, 0.3)], [0.35, a], [0.75, sh(a, -0.35)], [1, sh(a, -0.65)]]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * H * 0.8, r = H * (0.08 + rnd() * 0.16); put(g, x, y, r, rnd() * 3, (q) => { const gr = q.createRadialGradient(0, 0, 0, 0, 0, 1); const c = rnd() < 0.6 ? '#ffe49a' : '#6a2a04'; gr.addColorStop(0, hexA(c, 0.5)); gr.addColorStop(1, hexA(c, 0)); q.fillStyle = gr; q.fillRect(-1, -1, 2, 2); }); }
    for (let i = 0; i < 70; i++) put(g, rnd() * W, rnd() * H * 0.78, H * (0.004 + rnd() * 0.014), 0, (q) => { circ(q, 0, 0, 1, 'rgba(255,244,196,0.3)'); ringL(q, 0, 0, 0.9, 0.2, 'rgba(255,250,220,0.85)'); circ(q, -0.3, -0.35, 0.24, '#ffffff'); });
    const ink = '#3a1604'; for (const [u, v, s, r, k] of [[0.14, 0.5, 0.11, 0.5, 0], [0.37, 0.48, 0.15, -0.35, 1], [0.6, 0.53, 0.1, 1.2, 0], [0.79, 0.5, 0.11, 0.3, 2], [0.85, 0.07, 0.14, 1.57, 1], [0.28, 0.08, 0.1, -1.2, 0], [0.94, 0.5, 0.07, 2, 0]]) put(g, W * u, H * v, H * s, r, (q) => (k === 0 ? S.beetle(q, sh(ink, 0.2), ink) : k === 1 ? (() => { for (const sx of [-1, 1]) for (const [y, a2] of [[-0.2, -0.5], [0.15, 0.1], [0.4, 0.7]]) line(q, [[0, y * 0.6], [sx * 0.5, y + a2 * 0.3 - 0.15], [sx * 0.95, y + a2 * 0.6]], 0.05, ink); for (const sx of [-1, 1]) oval(q, sx * 0.4, -0.02, 0.5, 0.17, sx * 0.5, 'rgba(90,40,10,0.45)'); oval(q, 0, 0.42, 0.14, 0.5, 0, ink); oval(q, 0, -0.16, 0.18, 0.22, 0, ink); circ(q, 0, -0.5, 0.14, ink); for (const sx of [-1, 1]) line(q, [[0, -0.6], [sx * 0.3, -0.98]], 0.04, ink); })() : S.monstera(q, hexA(ink, 0.8), hexA('#ffd27a', 0.6))));
    for (let i = 0; i < 9; i++) { const x = W * (i / 9 + 0.04), y = H * 0.34; line(g, [[x, y], [x + W * 0.05, y - H * 0.02]], H * 0.012, 'rgba(255,250,225,0.6)'); }
  }, { nf: 1 });
  // 7. Firefly Garden
  D('toadstools', (g, W, H, base, acc) => {
    const r = pick(acc, '#e5281f'), rnd = U.rng(14); for (let i = 0; i < 150; i++) { const x = rnd() * W, h = H * (0.03 + rnd() * 0.07); line(g, [[x, H * 0.72], [x + (rnd() - 0.5) * H * 0.04, H * 0.7 - h]], H * 0.007, rnd() < 0.5 ? '#3f8f3a' : '#6fbf4a'); }
    for (const [u, v, s, t, c] of [[0.06, 0.59, 0.11, -0.1, 0], [0.15, 0.625, 0.075, 0.12, 1], [0.27, 0.545, 0.16, 0.04, 0], [0.39, 0.61, 0.09, -0.12, 2], [0.48, 0.57, 0.13, 0.08, 0], [0.585, 0.63, 0.07, -0.05, 1], [0.69, 0.57, 0.125, 0.06, 0], [0.79, 0.62, 0.08, -0.1, 2], [0.9, 0.58, 0.11, 0.1, 0]]) put(g, W * u, H * v, H * s, t, (q) => S.mushroom(q, [r, '#ff9a3c', '#b06ad6'][c], '#fff8ea', '#f6ead2'));
    for (const [u, v, s] of [[0.86, 0.02, 0.085], [0.78, 0.1, 0.05], [0.93, 0.14, 0.055], [0.74, 0.19, 0.03], [0.98, 0.05, 0.035], [0.26, 0.04, 0.08], [0.36, 0.13, 0.05], [0.16, 0.14, 0.045], [0.45, 0.05, 0.04]]) put(g, W * u, H * v, H * s, 0, (q) => circ(q, 0, 0, 1, acc === WHITE ? '#fff8ea' : r));
  });
  D('beetleshell', (g, W, H, base, acc) => {
    const a = pick(acc, '#12a06a');
    g.fillStyle = grad(g, 0, 0, W, 0, [[0, sh(a, -0.35)], [0.2, a], [0.42, '#2f6fd6'], [0.62, '#7a3ad0'], [0.8, a], [1, '#c9a02e']]); g.fillRect(0, 0, W, H);
    g.fillStyle = grad(g, 0, 0, 0, H, [[0, 'rgba(255,255,255,0.1)'], [0.14, 'rgba(255,255,255,0.65)'], [0.24, 'rgba(255,255,255,0.05)'], [0.5, 'rgba(0,0,0,0)'], [0.62, 'rgba(255,255,255,0.28)'], [0.7, 'rgba(0,0,0,0.1)'], [1, 'rgba(0,0,0,0.75)']]); g.fillRect(0, 0, W, H);
    const dk = 'rgba(4,14,22,0.85)'; g.fillStyle = dk; g.fillRect(0, 0, W * 0.64, H * 0.014);
    for (let k = 1; k < 9; k++) { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([W * 0.64 * u, H * (0.085 * k) * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.76 * u)))]); } line(g, pts, H * 0.006, 'rgba(4,14,22,0.5)'); for (let i = 1; i < 40; i += 1.6) { const q = pts[Math.floor(i)]; put(g, q[0], q[1] + H * 0.036, H * 0.0065, 0, (h) => { circ(h, 0, 0, 1, 'rgba(4,14,22,0.55)'); circ(h, 0.2, 0.4, 0.5, 'rgba(255,255,255,0.45)'); }); } }
    g.strokeStyle = dk; g.lineWidth = H * 0.016; g.beginPath(); g.moveTo(W * 0.645, 0); g.quadraticCurveTo(W * 0.7, H * 0.35, W * 0.64, H * 0.8); g.stroke(); g.beginPath(); g.moveTo(W * 0.81, 0); g.quadraticCurveTo(W * 0.85, H * 0.3, W * 0.8, H * 0.8); g.stroke();
  }, { nf: 1 });
  D('lunamoths', (g, W, H, base, acc) => {
    const a = pick(acc, '#bdf59a');
    for (const [u, v, s, r] of [[0.12, 0.49, 0.14, -0.35], [0.34, 0.5, 0.19, 0.12], [0.56, 0.47, 0.14, -0.15], [0.73, 0.55, 0.1, 0.5], [0.9, 0.46, 0.1, -0.3], [0.23, 0.08, 0.11, -1.57], [0.42, 0.11, 0.09, -1.3], [0.85, 0.02, 0.19, 1.57]]) put(g, W * u, H * v, H * s, r, (q) => { const gr = q.createRadialGradient(0, 0, 0.1, 0, 0, 1.5); gr.addColorStop(0, hexA(a, 0.42)); gr.addColorStop(1, hexA(a, 0)); q.fillStyle = gr; q.fillRect(-1.6, -1.6, 3.2, 3.2); S.moth(q, a, '#ff8fc0'); });
    const rnd = U.rng(6); for (let i = 0; i < 70; i++) put(g, rnd() * W, rnd() * H * 0.72, H * (0.003 + rnd() * 0.006), 0, (q) => circ(q, 0, 0, 1, '#fffbe0'));
  }, { nf: 1 });
  TD('fireflyjar', (g, W, H, base, acc) => {
    const a = pick(acc, '#e6ff4a'), rnd = U.rng(51);
    // tall grass and seed heads along the sills, then the fireflies
    for (let i = 0; i < 260; i++) { const x = rnd() * W, h = H * (0.07 + rnd() * rnd() * 0.22), b = (rnd() - 0.5) * H * 0.12; g.strokeStyle = ['#0a1f14', '#103020', '#184a2c'][i % 3]; g.lineWidth = H * (0.005 + rnd() * 0.005); g.beginPath(); g.moveTo(x, H * 0.8); g.quadraticCurveTo(x, H * 0.8 - h * 0.6, x + b, H * 0.76 - h); g.stroke(); if (i % 17 === 0) put(g, x + b, H * 0.76 - h, H * 0.02, b * 0.02, (q) => oval(q, 0, 0, 0.5, 1.2, 0, '#123a24')); }
    for (let i = 0; i < 46; i++) { const r = H * (0.01 + rnd() * 0.017), y = H * (0.05 + rnd() * 0.6); put(g, rnd() * W, y, r, 0, (q) => { const gr = q.createRadialGradient(0, 0, 0, 0, 0, 3.4); gr.addColorStop(0, hexA(a, 0.95)); gr.addColorStop(0.3, hexA(a, 0.4)); gr.addColorStop(1, hexA(a, 0)); q.fillStyle = gr; q.fillRect(-3.5, -3.5, 7, 7); circ(q, 0, 0, 0.62, '#ffffe6'); }); }
  }, { nf: 1, bg: (g, W, H) => { g.fillStyle = grad(g, 0, 0, 0, H, [[0, '#0a1230'], [0.45, '#123a4a'], [0.75, '#0c2a22'], [1, '#04100a']]); g.fillRect(0, 0, W, H); } });
  // 8. Round Table
  D('chainmail', (g, W, H, base, acc) => {
    const c = pick(acc, '#c3ccd8'), n = 44, sx = W / n, sy = sx / 1.5; g.fillStyle = sh(base, -0.62); g.fillRect(0, 0, W, H);
    for (let j = -1; j * sy * 0.62 < H + sy; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * sx, y = j * sy * 0.62; g.strokeStyle = sh(c, -0.5); g.lineWidth = sx * 0.2; g.beginPath(); g.ellipse(x, y, sx * 0.46, sy * 0.46, 0, 0, TAU); g.stroke(); g.strokeStyle = c; g.lineWidth = sx * 0.12; g.stroke(); g.strokeStyle = sh(c, 0.6); g.lineWidth = sx * 0.06; g.beginPath(); g.ellipse(x, y, sx * 0.46, sy * 0.46, 0, Math.PI * 1.1, Math.PI * 1.6); g.stroke(); }
  }, { nf: 1 });
  D('housecolors', (g, W, H, base, acc) => {
    const a = pick(acc, '#2f4fd0'), b = '#c4202f', go = '#f0c04a';
    for (const [u, w, c] of [[0, 0.06, a], [0.06, 0.012, go], [0.072, 0.06, b], [0.132, 0.012, go]]) { g.fillStyle = c; g.fillRect(W * u, 0, W * w, H); }
    g.fillStyle = go; g.fillRect(W * 0.144, H * 0.66, W, H * 0.012); g.fillStyle = a; g.fillRect(W * 0.144, H * 0.672, W, H * 0.04);
    put(g, W * 0.37, H * 0.49, H * 0.185, 0, (q) => S.shield(q, a, b, go, (h) => S.crown(h, go, '#ffffff'))); put(g, W * 0.6, H * 0.49, H * 0.11, 0, (q) => S.shield(q, b, '#ffffff', go, (h) => S.lily(h, a))); put(g, W * 0.21, H * 0.5, H * 0.1, 0, (q) => S.shield(q, '#ffffff', a, go, (h) => S.star(h, go)));
    for (let i = 0; i < 4; i++) { const x = W * (0.72 + i * 0.07), w = W * 0.034; for (const [c, d] of [[go, 0], [i % 2 ? b : a, W * 0.006]]) poly(g, [[x + d, 0], [x + w - d, 0], [x + w - d + W * 0.05, H * 0.36], [x + d + W * 0.05, H * 0.36]], c); }
    for (let i = 0; i < 4; i++) put(g, W * (0.18 + i * 0.09), H * 0.1, H * 0.05, 0, (q) => (i % 2 ? S.lily : S.crown)(q, go, '#ffffff'));
  });
  D('tapestry', (g, W, H, base, acc) => {
    const c = pick(acc, '#7a1420'), go = '#e0b050', rnd = U.rng(4); g.fillStyle = grad(g, 0, 0, 0, H, [[0, sh(c, 0.1)], [1, sh(c, -0.4)]]); g.fillRect(0, 0, W, H);
    // a lattice of diamonds with a lily in each, a woven border and a fringe
    const nx = 14, dx = W / nx, dy = dx / 1.5; for (let j = 0; j * dy * 0.5 < H * 0.6; j++) for (let i = -1; i <= nx; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * dx, y = j * dy * 0.5; line(g, [[x - dx / 2, y], [x, y - dy / 2], [x + dx / 2, y], [x, y + dy / 2], [x - dx / 2, y]], H * 0.005, hexA(go, 0.75)); put(g, x, y, dy * 0.25, 0, (q) => S.lily(q, (i + j) % 3 ? go : '#f4e6c8')); }
    g.fillStyle = '#1c2a5a'; g.fillRect(0, H * 0.585, W, H * 0.075); g.fillStyle = go; g.fillRect(0, H * 0.58, W, H * 0.01); g.fillRect(0, H * 0.655, W, H * 0.01); for (let i = 0; i < 28; i++) put(g, (W * (i + 0.5)) / 28, H * 0.622, H * 0.024, 0, (q) => (i % 2 ? poly(q, [[0, -1], [1, 0], [0, 1], [-1, 0]], go) : S.star4(q, '#f4e6c8')));
    for (let x = 0; x < W; x += H * 0.012) { g.strokeStyle = rnd() < 0.5 ? go : sh(go, -0.25); g.lineWidth = H * 0.006; g.beginPath(); g.moveTo(x, H * 0.665); g.lineTo(x + (rnd() - 0.5) * H * 0.01, H * (0.71 + rnd() * 0.02)); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,0.07)'; for (let y = 0; y < H; y += Math.max(2, H / 128)) g.fillRect(0, y, W, 1);
  }, { nf: 1 });
  D('enchanted', (g, W, H, base, acc) => {
    const e = pick(acc, '#4fe0ff'), st = '#dfe7f2';
    // one long sword down the whole side, runes alight along the blade
    const y = H * 0.5; g.globalAlpha = 0.5; line(g, [[W * 0.3, y], [W * 0.95, y]], H * 0.16, e); g.globalAlpha = 1;
    poly(g, [[W * 0.27, y - H * 0.05], [W * 0.88, y - H * 0.042], [W * 0.985, y], [W * 0.88, y + H * 0.042], [W * 0.27, y + H * 0.05]], st); poly(g, [[W * 0.27, y], [W * 0.985, y], [W * 0.88, y + H * 0.042], [W * 0.27, y + H * 0.05]], '#9aa8bd'); g.fillStyle = '#2a3346'; g.fillRect(W * 0.28, y - H * 0.017, W * 0.56, H * 0.034);
    const runes = [[[-0.5, -1], [-0.5, 1], [0.5, 0], [-0.5, -0.2]], [[0, -1], [0, 1], [-0.6, -0.3], [0, 0], [0.6, -0.3]], [[-0.5, 1], [0, -1], [0.5, 1], [-0.3, 0.2], [0.3, 0.2]], [[-0.5, -1], [0.5, -0.4], [-0.5, 0.2], [0.5, 1]], [[-0.5, -1], [0.5, 0], [-0.5, 1]], [[0, -1], [0.6, 0], [0, 1], [-0.6, 0], [0, -1]]];
    for (let i = 0; i < 13; i++) glowL(g, runes[i % 6].map(([a, b]) => [W * (0.305 + i * 0.041) + a * H * 0.014, y + b * H * 0.012]), H * 0.005, e);
    poly(g, [[W * 0.245, y - H * 0.16], [W * 0.275, y - H * 0.14], [W * 0.275, y + H * 0.14], [W * 0.245, y + H * 0.16]], '#e2b04a'); g.fillStyle = '#4a2a1a'; g.fillRect(W * 0.12, y - H * 0.026, W * 0.126, H * 0.052); for (let i = 0; i < 8; i++) line(g, [[W * (0.125 + i * 0.015), y - H * 0.026], [W * (0.135 + i * 0.015), y + H * 0.026]], H * 0.006, '#e2b04a'); put(g, W * 0.1, y, H * 0.055, 0, (q) => { circ(q, 0, 0, 1, '#e2b04a'); circ(q, 0, 0, 0.6, e); }); for (const s of [-1, 1]) put(g, W * 0.26, y + s * H * 0.15, H * 0.03, 0, (q) => circ(q, 0, 0, 1, e));
    const rnd = U.rng(2); for (let i = 0; i < 34; i++) put(g, W * (0.25 + rnd() * 0.75), y + (rnd() - 0.5) * H * 0.34, H * (0.008 + rnd() * 0.016), 0, (q) => S.star4(q, rnd() < 0.5 ? '#ffffff' : e));
    for (const [u, r] of [[0.84, 0.15], [0.84, 0.1]]) { g.globalAlpha = 0.9; put(g, W * u, 0, H * r, 0, (q) => ringL(q, 0, 0, 1, 0.07, e)); } g.globalAlpha = 1; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; glowL(g, runes[i % 6].map(([p, q]) => [W * 0.84 + (Math.cos(a) * 0.125 * H + p * H * 0.012) * 1.5, Math.sin(a) * 0.125 * H + q * H * 0.012]), H * 0.005, e); }
  });
  // 9. Crystal Cave
  D('crystalcluster', (g, W, H, base, acc) => {
    const a = pick(acc, '#5fc8ff'), sets = [[a, sh(a, 0.55), sh(a, -0.35)], ['#b07aff', '#e6d0ff', '#5f2fb0'], ['#ff7ac8', '#ffd0ec', '#b02f7a']], rnd = U.rng(17);
    for (const [u, c] of [[0.05, 0], [0.22, 1], [0.4, 0], [0.57, 2], [0.75, 0], [0.92, 1]]) for (const [dx, s, r] of [[-0.045, 0.1, -0.55], [0.045, 0.11, 0.5], [-0.02, 0.15, -0.2], [0.022, 0.17, 0.16], [0, 0.11, 0.02]]) { const k = 0.8 + rnd() * 0.35; put(g, W * (u + dx), H * (0.71 - s * k * 0.8), H * s * k, r, (q) => S.crystal(q, ...sets[c])); }
    for (const [u, v, s, r, c] of [[0.8, 0.06, 0.12, 1.5, 0], [0.86, 0.12, 0.1, 1.2, 2], [0.9, 0.05, 0.14, 1.65, 1], [0.2, 0.08, 0.09, -1.4, 1], [0.28, 0.06, 0.12, -1.6, 0], [0.36, 0.11, 0.09, -1.8, 2]]) put(g, W * u, H * v, H * s, r, (q) => S.crystal(q, ...sets[c]));
    for (let i = 0; i < 26; i++) put(g, rnd() * W, H * rnd() * 0.6, H * (0.008 + rnd() * 0.014), 0, (q) => S.star4(q, '#ffffff'));
  });
  D('geodecut', (g, W, H, base, acc) => {
    const a = pick(acc, '#7a3ad0'), bands = ['#3a3440', '#8d8794', '#e9e4dc', '#c9b6e6', sh(a, 0.35), a, sh(a, -0.35), sh(a, 0.5), '#ffffff'], rnd = U.rng(8);
    g.fillStyle = '#3a3440'; g.fillRect(0, 0, W, H);
    const cent = [[0.22, 0.5, 0.36, 1], [0.62, 0.46, 0.33, 4], [0.95, 0.12, 0.34, 7], [0.36, 0.02, 0.2, 2.5]];
    for (let k = 0; k < bands.length; k++) for (const [u, v, r, ph] of cent) { const R = H * r * (1 - k * 0.105); g.fillStyle = bands[k]; g.beginPath(); for (let i = 0; i <= 72; i++) { const t = (i / 72) * TAU, w = 1 + 0.07 * Math.sin(t * 3 + ph) + 0.045 * Math.sin(t * 7 + ph * 2) + (k > 6 ? 0.05 * Math.sin(t * 19) : 0); g.lineTo(W * u + Math.cos(t) * R * w * 1.5, H * v + Math.sin(t) * R * w); } g.fill(); }
    for (const [u, v, r] of cent) for (let i = 0; i < 46; i++) { const t = rnd() * TAU, R = H * r * 0.16 * Math.sqrt(rnd()) * 1.2; put(g, W * u + Math.cos(t) * R * 1.5, H * v + Math.sin(t) * R, H * 0.02, rnd() * 6, (q) => poly(q, [[-0.6, 0.5], [0, -0.9], [0.6, 0.5]], rnd() < 0.5 ? '#ffffff' : sh(a, 0.55 - rnd() * 0.4))); }
  }, { nf: 1 });
  D('cutgem', (g, W, H, base, acc) => {
    const c = pick(acc, base), rnd = U.rng(64), nx = 15, ny = 9, pts = []; for (let j = 0; j <= ny; j++) { pts.push([]); for (let i = 0; i <= nx; i++) pts[j].push([((i + (i && i < nx ? (rnd() - 0.5) * 0.7 : 0)) / nx) * W, ((j + (j && j < ny ? (rnd() - 0.5) * 0.7 : 0)) / ny) * H]); }
    const f = (t) => { const k = rnd(), col = k > 0.93 ? '#ffffff' : sh(c, k * 0.95 - 0.5); poly(g, t, col); line(g, t, Math.max(0.6, H * 0.0025), hexA(sh(c, 0.7), 0.4), 1); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = pts[j][i], b = pts[j][i + 1], d = pts[j + 1][i], e = pts[j + 1][i + 1]; if ((i + j) % 2) { f([a, b, d]); f([b, e, d]); } else { f([a, b, e]); f([a, e, d]); } }
    for (let i = 0; i < 18; i++) put(g, rnd() * W, rnd() * H * 0.7, H * (0.016 + rnd() * 0.03), 0, (q) => S.star4(q, '#ffffff'));
  }, { nf: 1 });
  D('glowveins', (g, W, H, base, acc) => {
    const e = pick(acc, '#2fe6ff'), rnd = U.rng(91); g.fillStyle = '#191b26'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { const x = rnd() * W, y = rnd() * H, r = H * (0.02 + rnd() * 0.06); put(g, x, y, r, rnd() * 6, (q) => poly(q, [[-1, -0.3], [-0.2, -0.9], [0.9, -0.4], [0.7, 0.6], [-0.4, 0.8]], ['#20222f', '#151722', '#282b3a'][i % 3])); }
    const vein = (x, y, a, n, w) => { const pts = [[x, y]]; for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * W * 0.022; y += (Math.sin(a) * W * 0.022) / 1.5; pts.push([x, y]); if (rnd() < 0.22 && w > 0.5) vein(x, y, a + (rnd() < 0.5 ? 1 : -1) * 0.9, 3 + Math.floor(rnd() * 5), w * 0.55); } glowL(g, pts, H * 0.011 * w, e); };
    for (let i = 0; i < 8; i++) vein((W * i) / 8, H * (0.2 + rnd() * 0.45), rnd() < 0.5 ? 0.2 : -0.3, 10, 1); for (const v of [0.04, 0.14]) vein(W * 0.7, H * v, 0.1, 12, 0.9);
    for (let i = 0; i < 24; i++) put(g, rnd() * W, rnd() * H * 0.72, H * (0.018 + rnd() * 0.034), rnd() * 6, (q) => S.crystal(q, hexA(e, 0.85), sh(e, 0.7), sh(e, -0.35)));
  }, { nf: 1 });
  // 10. Zenith
  D('sunandmoon', (g, W, H, base, acc) => {
    const go = pick(acc, '#f0b93a'), nv = '#16204a', cr = '#fff3d0';
    g.fillStyle = hexA(nv, 0.94); g.beginPath(); g.moveTo(W * 0.5, 0); g.bezierCurveTo(W * 0.42, H * 0.25, W * 0.56, H * 0.5, W * 0.47, H); g.lineTo(0, H); g.lineTo(0, 0); g.fill(); for (const o of [0, 0.012]) { g.strokeStyle = go; g.lineWidth = H * (o ? 0.006 : 0.016); g.beginPath(); g.moveTo(W * (0.5 + o), 0); g.bezierCurveTo(W * (0.42 + o), H * 0.25, W * (0.56 + o), H * 0.5, W * (0.47 + o), H); g.stroke(); }
    put(g, W * 0.27, H * 0.49, H * 0.165, 0.2, (q) => { S.moon(q, cr, '#d9cba0'); ringL(q, 0, 0, 1.12, 0.035, go); }); const rnd = U.rng(7); for (let i = 0; i < 34; i++) { const x = rnd() * 0.45, y = rnd() * 0.72; if (Math.hypot((x - 0.27) * 2, (y - 0.49) * 1.5) < 0.3) continue; put(g, W * x, H * y, H * (0.006 + rnd() * 0.018), 0, (q) => S.star4(q, rnd() < 0.4 ? go : cr)); }
    put(g, W * 0.65, H * 0.49, H * 0.2, 0, (q) => S.sun(q, go, sh(go, 0.35), '#6a3a10', 20)); put(g, W * 0.86, 0, H * 0.24, 0, (q) => { for (let i = 0; i < 32; i++) { q.save(); q.rotate((i / 32) * TAU); poly(q, [[-0.05, -0.5], [0, i % 2 ? -1 : -0.78], [0.05, -0.5]], go); q.restore(); } circ(q, 0, 0, 0.48, go); circ(q, 0, 0, 0.36, sh(go, 0.4)); });
    g.fillStyle = go; g.fillRect(0, H * 0.7, W, H * 0.014); g.fillRect(0, H * 0.722, W, H * 0.005);
  });
  D('goldleaf', (g, W, H, base, acc) => {
    const a = pick(acc, '#f0bd3c'), rnd = U.rng(33);
    // torn sheets of leaf, crinkled, with flakes coming away at the edges
    for (let k = 0; k < 13; k++) { const cx = W * ((k + 0.5) / 13 + (rnd() - 0.5) * 0.05), cy = H * (k % 3 === 2 ? 0.08 : 0.36 + rnd() * 0.26), R = H * (0.1 + rnd() * 0.1), pts = []; for (let i = 0; i < 26; i++) { const t = (i / 26) * TAU, r = R * (0.62 + rnd() * 0.5); pts.push([cx + Math.cos(t) * r * 1.7, cy + Math.sin(t) * r]); }
      g.save(); poly(g, pts, a); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.clip(); for (let i = 0; i < 46; i++) { const x = cx + (rnd() - 0.5) * R * 3.6, y = cy + (rnd() - 0.5) * R * 2.2, s = R * (0.16 + rnd() * 0.3); poly(g, [[x, y], [x + s * 1.5, y + s * (rnd() - 0.5)], [x + s * rnd(), y + s]], sh(a, (rnd() - 0.45) * 0.9)); } for (let i = 0; i < 9; i++) { const x = cx + (rnd() - 0.5) * R * 3, y = cy + (rnd() - 0.5) * R * 1.8; line(g, [[x, y], [x + (rnd() - 0.5) * R * 1.4, y + (rnd() - 0.5) * R]], H * 0.004, 'rgba(255,255,255,0.8)'); } g.restore(); }
    for (let i = 0; i < 120; i++) { const x = rnd() * W, y = rnd() * H * 0.72, s = H * (0.004 + rnd() * 0.012); poly(g, [[x, y], [x + s * 2, y + s * (rnd() - 0.3)], [x + s, y + s * 1.4]], sh(a, (rnd() - 0.3) * 0.7)); }
  });
  TD('starchart', (g, W, H, base, acc) => {
    const go = pick(acc, '#ffdf8a'), rnd = U.rng(88);
    for (const [u, v, r] of [[0.3, 0.5, 0.3], [0.3, 0.5, 0.2], [0.8, 0.4, 0.26], [0.8, 0.4, 0.36]]) put(g, W * u, H * v, H * r, 0, (q) => { ringL(q, 0, 0, 1, 0.012, hexA(go, 0.45)); for (let i = 0; i < 48; i++) line(q, [P((i / 48) * TAU, 1), P((i / 48) * TAU, i % 4 ? 1.03 : 1.07)], 0.01, hexA(go, 0.5)); });
    for (let i = 0; i < 170; i++) put(g, rnd() * W, rnd() * H * 0.78, H * (0.0016 + rnd() * rnd() * 0.005), 0, (q) => circ(q, 0, 0, 1, rnd() < 0.7 ? '#ffffff' : '#a9c4ff'));
    // constellations of our own: a race car, a ball, a rocket, a crown and a goal
    const C = [[0.1, 0.5, 0.17, [[-1, 0.4], [-0.9, 0], [-0.5, -0.05], [-0.2, -0.5], [0.35, -0.45], [0.6, 0], [1, 0.1], [1, 0.42]], 1], [0.37, 0.46, 0.14, Array.from({ length: 7 }, (_, i) => P((i / 7) * TAU, 0.95)), 1], [0.56, 0.5, 0.17, [[0, -1], [0.34, -0.4], [0.3, 0.4], [0.62, 0.85], [0, 0.62], [-0.62, 0.85], [-0.3, 0.4], [-0.34, -0.4]], 1], [0.76, 0.46, 0.14, [[-0.9, 0.6], [-1, -0.5], [-0.45, 0.05], [0, -0.85], [0.45, 0.05], [1, -0.5], [0.9, 0.6]], 1], [0.93, 0.52, 0.12, [[-0.9, 0.7], [-0.9, -0.6], [0.9, -0.6], [0.9, 0.7]], 0], [0.26, 0.1, 0.1, [[-1, 0.5], [-0.3, -0.4], [0.3, 0.3], [1, -0.5]], 0], [0.86, 0.1, 0.12, [[-0.9, 0], [-0.2, -0.6], [0.5, 0], [0, 0.6], [-0.9, 0]], 0]];
    for (const [u, v, s, p, cl] of C) { const q = p.map(([x, y]) => [W * u + x * H * s * 1.5, H * v + y * H * s]); line(g, q, H * 0.005, hexA(go, 0.85), cl); for (const [x, y] of q) put(g, x, y, H * (0.013 + rnd() * 0.012), 0, (h) => { const gr = h.createRadialGradient(0, 0, 0, 0, 0, 2.2); gr.addColorStop(0, hexA(go, 0.8)); gr.addColorStop(1, hexA(go, 0)); h.fillStyle = gr; h.fillRect(-2.2, -2.2, 4.4, 4.4); S.star4(h, '#ffffff'); }); }
  }, { nf: 1, bg: (g, W, H) => { g.fillStyle = grad(g, 0, 0, 0, H, [[0, '#0b1440'], [0.5, '#141c58'], [1, '#060a22']]); g.fillRect(0, 0, W, H); } });
  TD('daybreak', (g, W, H, base, acc) => {
    const a = pick(acc, '#ff8a5c'), rnd = U.rng(5);
    // bands of cloud lit from below, drifting along the car, and shafts of light behind them
    for (let i = 0; i < 26; i++) { const x = W * (i / 26), up = 0.14 + 0.2 * ((i * 7) % 5) / 5; g.fillStyle = grad(g, 0, H * 0.66, 0, H * up, [[0, 'rgba(255,240,190,0.28)'], [1, 'rgba(255,240,190,0)']]); g.beginPath(); g.moveTo(W * 0.5, H * 0.9); g.lineTo(x, H * up); g.lineTo(x + W * 0.016, H * up); g.closePath(); g.fill(); }
    for (const [v, n, s, c, al] of [[0.2, 9, 0.05, '#6a4ab0', 0.8], [0.32, 8, 0.06, '#c4508a', 0.9], [0.45, 8, 0.065, '#ff7a6a', 0.95], [0.57, 9, 0.06, '#ffc070', 1]]) for (let i = 0; i < n; i++) { const x = (W * (i + rnd() * 0.6)) / n, w = 1.2 + rnd() * 1.6; g.globalAlpha = al; for (let k = 0; k < 4; k++) oval(g, x + (k - 1.5) * H * s * w * 0.7, H * (v + (rnd() - 0.5) * 0.03), H * s * w * (1 - Math.abs(k - 1.5) * 0.22), H * s * (0.22 + rnd() * 0.14), 0, k === 1 ? sh(c, 0.35) : c); } g.globalAlpha = 1;
    for (let i = 0; i < 40; i++) put(g, rnd() * W, rnd() * H * 0.16, H * (0.004 + rnd() * 0.01), 0, (q) => S.star4(q, '#ffffff'));
    put(g, W * 0.5, H * 0.66, H * 0.15, 0, (q) => { const gr = q.createRadialGradient(0, 0, 0.2, 0, 0, 2.4); gr.addColorStop(0, 'rgba(255,248,220,1)'); gr.addColorStop(0.3, 'rgba(255,210,120,0.7)'); gr.addColorStop(1, 'rgba(255,160,90,0)'); q.fillStyle = gr; q.fillRect(-2.4, -2.4, 4.8, 4.8); circ(q, 0, 0, 0.62, '#fffbe8'); });
    g.fillStyle = hexA(a, 0.0); g.fillRect(0, 0, 1, 1);
  }, { nf: 1, bg: (g, W, H, base, acc) => { const a = acc !== WHITE ? acc : null; g.fillStyle = grad(g, 0, 0, 0, H, a ? [[0, sh(a, -0.7)], [0.35, sh(a, -0.3)], [0.6, a], [1, sh(a, 0.5)]] : [[0, '#1a1a5a'], [0.2, '#5a2f9a'], [0.38, '#d04f8a'], [0.52, '#ff8a5c'], [0.66, '#ffd27a'], [0.8, '#c4603a'], [1, '#4a1a3a']]); g.fillRect(0, 0, W, H); } });
  // full pictures of their own (no vinyl edge or sheen)
  if (M.NOFINISH) for (const n of NF) M.NOFINISH.add(n);

  // ---------- the player banners: wide pictures, plain on the left where the name goes ----------
  PA.banners = function () {
    const art = (fn) => { const { c, g } = U.canvas(540, 180); fn(g, 540, 180); return "url('" + c.toDataURL('image/jpeg', 0.86) + "') center/cover no-repeat"; };
    const at = (g, x, y, s, r, fn) => { g.save(); g.translate(x, y); g.rotate(r || 0); g.scale(s, s); fn(g); g.restore(); };
    const bg = (g, st, x1, y1) => { g.fillStyle = grad(g, 0, 0, x1 == null ? 540 : x1, y1 || 0, st); g.fillRect(0, 0, 540, 180); };
    const L = {
      clockwork: (g) => { bg(g, [[0, '#2a1a10'], [0.6, '#5a3a1c'], [1, '#8a5a24']]); for (const [x, y, s, n, c] of [[430, 90, 92, 16, '#d9a441'], [320, 150, 54, 12, '#b5623a'], [330, 36, 46, 11, '#2f8f86'], [520, 20, 50, 12, '#b5623a'], [525, 160, 40, 10, '#e8c070'], [250, 96, 30, 9, '#d9a441']]) { at(g, x + 4, y + 6, s, x, (q) => S.gear(q, n, 'rgba(0,0,0,0.45)')); at(g, x, y, s, x, (q) => S.gear(q, n, c, '#2a1a0c')); } at(g, 430, 90, 40, 0, (q) => { circ(q, 0, 0, 1, '#f6ecd2'); for (let i = 0; i < 12; i++) line(q, [P((i / 12) * TAU, 0.88), P((i / 12) * TAU, 0.72)], 0.07, '#26202a'); line(q, [[0, 0], [0, -0.62]], 0.09, '#26202a'); line(q, [[0, 0], [0.4, 0.2]], 0.11, '#26202a'); }); },
      nightmarket: (g) => { bg(g, [[0, '#14081e'], [1, '#4a1030']]); for (let i = 0; i < 16; i++) { g.fillStyle = ['#ffd27a', '#ff3f8e', '#2fe6ff'][i % 3]; g.globalAlpha = 0.5; g.fillRect(180 + i * 24, 120 + (i * 37) % 40, 12, 60); } g.globalAlpha = 1; line(g, [[120, 0], [240, 34], [360, 0], [480, 34], [560, 10]], 3, '#2a1014'); for (const [x, y, s, c] of [[180, 52, 26, '#ff3b2a'], [240, 72, 32, '#ffb02e'], [300, 54, 26, '#ff3b2a'], [420, 60, 30, '#ff3b2a'], [482, 76, 36, '#ff6a8a']]) at(g, x, y, s, 0, (q) => { const gr = q.createRadialGradient(0, 0, 0.2, 0, 0, 2); gr.addColorStop(0, hexA(c, 0.6)); gr.addColorStop(1, hexA(c, 0)); q.fillStyle = gr; q.fillRect(-2, -2, 4, 4); S.lantern(q, c, '#ffe9a8', '#3a1410'); }); at(g, 362, 130, 46, 0, (q) => S.bowl(q, '#d8392b', '#ffe3a8')); },
      temple: (g) => { bg(g, [[0, '#0c2a1e'], [0.55, '#1f5a3a'], [1, '#e0c060']], 540); for (let i = 0; i < 5; i++) { g.fillStyle = ['#8a7a56', '#a08e64', '#b5a274', '#c9b684', '#dcca96'][i]; g.fillRect(300 + i * 22, 150 - i * 26, 220 - i * 44, 30); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(300 + i * 22, 175 - i * 26, 220 - i * 44, 5); } g.fillStyle = '#3a2c1c'; g.fillRect(398, 60, 24, 34); at(g, 410, 26, 24, 0, (q) => S.sun(q, '#ffe08a', '#fff6d0')); for (const [x, y, s, r] of [[200, 160, 60, 0.4], [260, 20, 50, 2.4], [530, 150, 62, -0.6], [526, 20, 44, -2.2], [140, 30, 40, 1.8]]) at(g, x, y, s, r, (q) => S.monstera(q, x % 3 ? '#2f8a3a' : '#1c6a2c', '#7fd06a')); },
      toybox: (g) => { bg(g, [[0, '#1f6fd6'], [1, '#6fc4ff']]); for (const [x, y, s, r, f] of [[250, 130, 34, 0.1, (q) => S.brick(q, '#e5393f')], [318, 140, 34, -0.2, (q) => S.brick(q, '#ffcf1f')], [290, 84, 34, 0.3, (q) => S.brick(q, '#3fb54a')], [400, 120, 42, 0, (q) => S.marble(q, '#8a4bff', '#ffc4ff')], [470, 60, 44, 0.6, (q) => S.marble(q, '#ff8a1f', '#ffe23d')], [380, 42, 36, 0.2, (q) => S.star(q, '#ffe23d')], [500, 142, 40, -0.3, (q) => S.balloon(q, '#ff5a8a', '#fff')]]) { at(g, x + 4, y + 6, s, r, (q) => circ(q, 0, 0, 0.8, 'rgba(0,0,0,0.18)')); at(g, x, y, s, r, f); } },
      skyborne: (g) => { bg(g, [[0, '#2f7bd6'], [1, '#cfeaff']], 0, 180); for (const [x, y, s] of [[220, 150, 60], [360, 166, 70], [500, 150, 66], [280, 40, 26], [520, 40, 30]]) at(g, x, y, s, 0, (q) => S.cloud(q, '#ffffff', '#b9d8f2')); for (const [x, y, s, a, b] of [[430, 76, 66, '#ff5a4d', '#ffd23f'], [320, 70, 42, '#3fb5a0', '#ffffff'], [510, 100, 34, '#8a4bff', '#ffb0e0'], [220, 60, 28, '#ffb01f', '#e5393f']]) at(g, x, y, s, 0, (q) => S.hotair(q, a, b, '#7a4a24')); },
      fossil: (g) => { bg(g, [[0, '#5a3a24'], [0.5, '#a86f42'], [1, '#dcb27a']]); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(60,30,14,' + (0.12 + (i % 2) * 0.1) + ')'; g.beginPath(); g.moveTo(0, 30 * i); for (let x = 0; x <= 540; x += 20) g.lineTo(x, 30 * i + 8 * Math.sin(x / 60 + i)); g.lineTo(540, 30 * i + 16); g.lineTo(0, 30 * i + 18); g.fill(); } at(g, 440, 92, 72, 0.4, (q) => S.ammonite(q, '#e6cfa0', '#4a2c14', '#fff4da')); for (const [x, y, s, r] of [[300, 60, 46, -0.4], [330, 138, 40, 0.5]]) at(g, x, y, s, r, (q) => S.bone(q, '#fff3da', '#b89a70')); for (const [x, y, r] of [[220, 40, 1.4], [240, 120, 1.7], [520, 24, 2]]) at(g, x, y, 24, r, (q) => S.foot(q, 'rgba(50,26,12,0.6)')); },
      garden: (g) => { bg(g, [[0, '#071226'], [0.6, '#123a3a'], [1, '#0a2416']], 0, 180); const rnd = U.rng(3); for (let i = 0; i < 160; i++) { const x = rnd() * 540; line(g, [[x, 180], [x + (rnd() - 0.5) * 20, 150 - rnd() * 40]], 2, ['#0c2c1a', '#174a28'][i % 2]); } for (const [x, y, s, c] of [[300, 138, 40, '#e5281f'], [352, 152, 26, '#ff9a3c'], [484, 134, 46, '#e5281f']]) at(g, x, y, s, 0, (q) => S.mushroom(q, c, '#fff8ea', '#f6ead2')); at(g, 410, 68, 52, 0.15, (q) => S.moth(q, '#bdf59a', '#ff8fc0')); for (let i = 0; i < 34; i++) at(g, 130 + rnd() * 410, rnd() * 150, 3 + rnd() * 3, 0, (q) => { const gr = q.createRadialGradient(0, 0, 0, 0, 0, 3.2); gr.addColorStop(0, '#f4ff9a'); gr.addColorStop(0.3, 'rgba(220,255,80,0.5)'); gr.addColorStop(1, 'rgba(220,255,80,0)'); q.fillStyle = gr; q.fillRect(-3.2, -3.2, 6.4, 6.4); }); },
      roundtable: (g) => { bg(g, [[0, '#2a1040'], [1, '#6a2fa0']]); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(i * 70, 0, 35, 180); } for (const s of [-1, 1]) at(g, 410, 96, 92, s * 0.8, (q) => S.sword(q, '#e6edf6', '#e2b04a', '#a9b6c9')); at(g, 410, 96, 64, 0, (q) => S.shield(q, '#2f4fd0', '#c4202f', '#f0c04a', (h) => S.crown(h, '#f0c04a', '#ffffff'))); for (const [x, y] of [[250, 50], [270, 140], [520, 40], [510, 150]]) at(g, x, y, 20, 0, (q) => S.lily(q, 'rgba(240,192,74,0.7)')); },
      crystal: (g) => { bg(g, [[0, '#0c1030'], [1, '#2a1a5a']]); const st = [['#5fc8ff', '#d0f2ff', '#2a6fb0'], ['#b07aff', '#e6d0ff', '#5f2fb0'], ['#ff7ac8', '#ffd0ec', '#b02f7a']]; for (const [x, y, s, r, c] of [[230, 160, 40, -0.4, 0], [270, 150, 60, 0.1, 1], [340, 150, 70, -0.25, 0], [390, 130, 88, 0.12, 2], [450, 150, 70, 0.35, 0], [510, 150, 60, 0.1, 1], [300, 20, 46, 3.3, 1], [430, 14, 50, 2.9, 0], [520, 10, 40, 3.2, 2]]) at(g, x, y, s, r, (q) => S.crystal(q, ...st[c])); for (const [x, y, s] of [[350, 66, 12], [470, 60, 16], [250, 80, 9], [520, 84, 10]]) at(g, x, y, s, 0, (q) => S.star4(q, '#ffffff')); },
      zenith: (g) => { bg(g, [[0, '#0b1240'], [0.5, '#4a2f8a'], [0.8, '#ff8a5c'], [1, '#ffd27a']]); const rnd = U.rng(9); for (let i = 0; i < 70; i++) at(g, rnd() * 360, rnd() * 180, 1 + rnd() * 3, 0, (q) => S.star4(q, '#ffffff')); at(g, 470, 90, 82, 0, (q) => S.sun(q, '#ffc83a', '#fff0b8', '#8a4a14', 24)); at(g, 290, 84, 40, 0.3, (q) => S.moon(q, '#fff6dc', '#d9cba0')); line(g, [[150, 40], [186, 76], [232, 60], [226, 118], [180, 140]], 1.6, 'rgba(255,223,138,0.8)'); for (const [x, y] of [[150, 40], [186, 76], [232, 60], [226, 118], [180, 140]]) at(g, x, y, 6, 0, (q) => S.star4(q, '#ffffff')); },
    };
    return (BL.PASS_SETS || []).filter((s) => L[s.id]).map((s) => { let css = null; return { id: 'rp_' + s.id, name: s.name, pass: 'banner:rp_' + s.id, get css() { return css || (css = art(L[s.id])); } }; }); // (each painted the first time it's shown)
  };
})(window.BL);
