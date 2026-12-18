'use strict';
// Rocket League (fan remake) - the wheels from the owner's garage screenshots (2026-11-29), made side by side with
// each screenshot: the same kind of rim (fan blades, a throwing star, a steel wheel with holes, a clock face, a skull,
// a glowing tyre...) in the same colours, drawn and built here with its own name. None copies the game's models,
// names or logos; licensed ones (car makers, shows, games) became something of the same kind with nothing of theirs.
//   rim shapes   BL.Models.RIM_STYLES (pieces merged into the rim's metal, a dark backing and a glow layer)
//   rim faces    BL.Models.RIM_FACES (a printed disc over the rim: line art, LED pixels, a coin, a football...)
//   tyres        rim.tireGlow ('ring', 'lines', 'full'), rim.tireLine, rim.tireColor / tireChrome, rim.tire 'chunky'
(function (BL) {
  const U = BL.util, TAU = Math.PI * 2;
  const push = (it) => { if (!BL.ITEM_BY_ID[it.id]) { BL.ITEMS.push(it); BL.ITEM_BY_ID[it.id] = it; } };
  const RS = BL.Models && BL.Models.RIM_STYLES, RF = BL.Models && BL.Models.RIM_FACES;
  if (!RS || !RF) return;

  // ---- pieces (sizes go by the rim's radius rr; the face is the barrel's end, so pieces sit on it) ----
  const P = (C, a, d, len, wid, dep, o) => {
    o = o || {}; const g = new THREE.BoxGeometry(dep, len, wid);
    if (o.tilt) g.rotateX(o.tilt);
    g.translate(0, d + len / 2, 0); g.rotateX(a); g.translate(C.face + dep / 2 + (o.dx || 0), 0, 0); (o.to || C.metal).push(g);
  };
  const disc = (C, r, dep, o) => { o = o || {}; (o.to || C.metal).push(C.cyl(r, o.r2 || r, dep, o.segs || C.segs, C.face + dep / 2 + (o.dx || 0), 0, 0, 0, 0, Math.PI / 2)); };
  const ring = (C, r, t, o) => { o = o || {}; const g = new THREE.TorusGeometry(r, t, 6, Math.max(14, C.segs)); g.rotateY(Math.PI / 2); g.translate(C.face + t + (o.dx || 0), 0, 0); (o.to || C.metal).push(g); };
  const blade = (C, a, d, len, wid, dep, o) => {
    o = o || {}; const g = new THREE.BufferGeometry(), h = dep / 2, b = (o.back || 0) * wid;
    const v = [[-h, 0, -wid / 2], [-h, 0, wid / 2], [-h, len, b], [h, 0, -wid / 2], [h, 0, wid / 2], [h, len, b]];
    const tri = [[3, 5, 4], [0, 1, 2], [0, 3, 4], [0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 3], [2, 3, 0]], pos = [];
    for (const t of tri) for (const k of t) pos.push(v[k][0], v[k][1], v[k][2]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    g.translate(0, d, 0); g.rotateX(a); g.translate(C.face + h + (o.dx || 0), 0, 0); (o.to || C.metal).push(g);
  };
  // a straight bar between two points on the face (y, z), given as fractions of rr
  const bar = (C, p1, p2, wid, dep, o) => {
    o = o || {}; const R = C.rr, y1 = p1[0] * R, z1 = p1[1] * R, y2 = p2[0] * R, z2 = p2[1] * R, len = Math.hypot(y2 - y1, z2 - z1);
    const g = new THREE.BoxGeometry(dep, len, wid); g.rotateX(Math.atan2(z2 - z1, y2 - y1)); g.translate(C.face + dep / 2 + (o.dx || 0), (y1 + y2) / 2, (z1 + z2) / 2); (o.to || C.metal).push(g);
  };
  const glowOr = (C) => (C.rim.glow ? C.glow : C.metal);
  const pt = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];

  // ---- rim shapes ----
  // just a hub: the printed face is the wheel
  RS.faceonly = (C) => { C.back = 'dark'; C.ring = !!(C.rim.glow && C.rim.glowRing); disc(C, C.rr * 0.13, 0.022, { dx: 0.004 }); };
  // a jet-engine fan: many thin curved blades round a big cone
  RS.turbofan = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = !!C.rim.glow;
    const n = C.rim.spokes || 20;
    for (let i = 0; i < n; i++) blade(C, (i / n) * TAU, R * 0.3, R * 0.66, R * 0.24, 0.007, { back: 1.4 });
    ring(C, R * 0.95, R * 0.055);
    disc(C, R * 0.32, 0.04, { r2: R * 0.1, dx: 0.002 });
  };
  // a solid disc with a dark three-point star set into it
  RS.tripoint = (C) => {
    const R = C.rr; C.ring = false;
    disc(C, R * 0.97, 0.01);
    for (let i = 0; i < 3; i++) blade(C, (i / 3) * TAU, R * 0.04, R * 0.8, R * 0.24, 0.006, { dx: 0.01, to: C.dark });
    disc(C, R * 0.16, 0.012, { dx: 0.01, to: C.dark }); disc(C, R * 0.08, 0.02, { dx: 0.012 });
  };
  // a thin ring and five long slim spokes
  RS.ringfive = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = false;
    ring(C, R * 0.9, R * 0.075);
    for (let i = 0; i < 5; i++) P(C, (i / 5) * TAU, R * 0.12, R * 0.76, R * 0.075, 0.014, { tilt: 0.28 });
    disc(C, R * 0.15, 0.02, { to: C.dark, dx: 0.004 });
  };
  // a pale disc swept by six dark curved blades
  RS.chopper = (C) => {
    const R = C.rr; C.ring = false;
    disc(C, R * 0.96, 0.008);
    for (let i = 0; i < 6; i++) blade(C, (i / 6) * TAU, R * 0.12, R * 0.82, R * 0.36, 0.006, { back: 1.5, dx: 0.009, to: C.dark });
    disc(C, R * 0.14, 0.02, { dx: 0.006, to: C.dark }); disc(C, R * 0.07, 0.026, { dx: 0.008 });
  };
  // a dark rim of thin spokes with something printed big in the middle (a skull)
  RS.spokeface = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = false;
    for (let i = 0; i < 16; i++) P(C, (i / 16) * TAU, R * 0.48, R * 0.48, R * 0.07, 0.012);
    ring(C, R * 0.95, R * 0.045); ring(C, R * 0.48, R * 0.035);
  };
  // a steel wheel: the printed face has the holes; a chrome cap in the middle
  RS.steelie = (C) => { const R = C.rr; C.back = 'dark'; C.ring = false; ring(C, R * 0.96, R * 0.05); disc(C, R * 0.2, 0.03, { r2: R * 0.24, dx: 0.004 }); };
  // five split spokes, glowing edges if it has a glow
  RS.splitfive = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = false;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      P(C, a - 0.11, R * 0.2, R * 0.74, R * 0.11, 0.016, { tilt: 0.16 }); P(C, a + 0.11, R * 0.2, R * 0.74, R * 0.11, 0.016, { tilt: -0.16 });
      if (C.rim.glow) P(C, a, R * 0.3, R * 0.6, R * 0.03, 0.004, { dx: 0.014, to: C.glow });
    }
    ring(C, R * 0.95, R * 0.05); disc(C, R * 0.2, 0.022, { dx: 0.002 });
  };
  // ten thin straight spokes
  RS.tenspoke = (C) => {
    const R = C.rr; C.back = 'dark';
    const n = C.rim.spokes || 10;
    for (let i = 0; i < n; i++) P(C, (i / n) * TAU, R * 0.16, R * 0.8, R * 0.07, 0.016);
    ring(C, R * 0.96, R * 0.045); disc(C, R * 0.18, 0.024, { dx: 0.002 });
  };
  // a big faceted four-point star standing out of a dish (the dish and its holes are printed)
  RS.drillstar = (C) => {
    const R = C.rr; C.ring = false;
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; blade(C, a, 0, R * 0.8, R * 0.56, 0.045, { dx: 0.004 }); }
    disc(C, R * 0.1, 0.04, { dx: 0.004 });
  };
  // a six-point star of thin bars (two triangles) inside a ring
  RS.hexstar = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = false;
    for (let i = 0; i < 6; i++) bar(C, pt((i / 6) * TAU, 0.86), pt(((i + 2) / 6) * TAU, 0.86), R * 0.06, 0.012);
    ring(C, R * 0.9, R * 0.04); disc(C, R * 0.16, 0.02, { dx: 0.002 });
  };
  // glowing cracks zig-zagging out from the middle like hot embers
  RS.ember = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = false;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU, pts = [[0.16, 0], [0.42, 0.16], [0.62, -0.12], [0.94, 0.08]];
      for (let k = 0; k < 3; k++) bar(C, pt(a + pts[k][1], pts[k][0]), pt(a + pts[k + 1][1], pts[k + 1][0]), R * 0.09, 0.01, { to: glowOr(C), dx: 0.004 });
    }
    ring(C, R * 0.96, R * 0.04); disc(C, R * 0.16, 0.022, { dx: 0.002 }); disc(C, R * 0.08, 0.03, { to: glowOr(C), dx: 0.004 });
  };
  // everything outlined in glow: each spoke a glowing outline, glowing rings
  RS.holo = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = false;
    const n = C.rim.spokes || 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      bar(C, pt(a - 0.2, 0.25), pt(a - 0.06, 0.9), R * 0.035, 0.008, { to: glowOr(C) }); bar(C, pt(a + 0.2, 0.25), pt(a + 0.06, 0.9), R * 0.035, 0.008, { to: glowOr(C) });
      P(C, a, R * 0.25, R * 0.62, R * 0.12, 0.01);
    }
    ring(C, R * 0.93, R * 0.03, { to: glowOr(C) }); ring(C, R * 0.25, R * 0.03, { to: glowOr(C) }); disc(C, R * 0.15, 0.02, { dx: 0.002 });
  };
  // a dozen fine slanted spokes
  RS.finespokes = (C) => {
    const R = C.rr; C.back = 'dark';
    const n = C.rim.spokes || 12;
    for (let i = 0; i < n; i++) P(C, (i / n) * TAU, R * 0.16, R * 0.8, R * 0.05, 0.012, { tilt: 0.3 });
    ring(C, R * 0.96, R * 0.035); disc(C, R * 0.17, 0.022, { dx: 0.002 });
  };
  // three fat spokes and a big six-sided nut
  RS.tripod = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = false;
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; bar(C, pt(a, 0.18), pt(a, 0.92), R * 0.3, 0.022); }
    ring(C, R * 0.95, R * 0.05); disc(C, R * 0.24, 0.03, { segs: 6, dx: 0.004 }); disc(C, R * 0.12, 0.036, { segs: 6, dx: 0.005, to: C.dark });
  };
  // five wide curved spokes, like a turbine
  RS.curvefive = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = false;
    for (let i = 0; i < 5; i++) blade(C, (i / 5) * TAU, R * 0.12, R * 0.82, R * 0.4, 0.016, { back: 1.0 });
    ring(C, R * 0.95, R * 0.045); disc(C, R * 0.18, 0.024, { dx: 0.002 });
  };
  // fan blades in a fancy frame, glowing rings between
  RS.ornate = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = !!C.rim.glow;
    for (let i = 0; i < 10; i++) blade(C, (i / 10) * TAU, R * 0.32, R * 0.58, R * 0.3, 0.01, { back: 1.0 });
    for (let i = 0; i < 10; i++) P(C, (i / 10) * TAU + 0.31, R * 0.86, R * 0.12, R * 0.08, 0.016);
    ring(C, R * 0.32, 0.008, { to: glowOr(C), dx: 0.012 }); disc(C, R * 0.22, 0.026, { dx: 0.002 });
  };
  // three long hooked blades round a glowing core
  RS.scepter = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = false;
    for (let i = 0; i < 3; i++) blade(C, (i / 3) * TAU, R * 0.08, R * 0.88, R * 0.32, 0.016, { back: 1.1 });
    disc(C, R * 0.16, 0.024, { to: glowOr(C), dx: 0.006 }); ring(C, R * 0.2, R * 0.03);
  };
  // three broad swirling arms
  RS.swirlthree = (C) => {
    const R = C.rr; C.back = 'dark'; C.ring = false;
    for (let i = 0; i < 3; i++) blade(C, (i / 3) * TAU, 0, R * 0.95, R * 0.6, 0.02, { back: 1.0 });
    ring(C, R * 0.96, R * 0.035); disc(C, R * 0.14, 0.028, { dx: 0.004 });
  };
  // a plain dish with a ring round it (the printed face shows on it)
  RS.dish = (C) => { const R = C.rr; C.back = 'dark'; C.ring = false; ring(C, R * 0.96, R * 0.05); disc(C, R * 0.1, 0.024, { dx: 0.004 }); };

  // ---- printed faces (g is centred; R the face's radius) ----
  const circle = (g, r) => { g.beginPath(); g.arc(0, 0, r, 0, TAU); };
  const R0 = (S) => S * 0.49;
  // line art: teal and orange triangles on black, a teal rim line
  RF.linework = (g, S, col, glow) => {
    const R = R0(S), t = glow || '#2fe0c0', o = '#ff8a2a';
    g.fillStyle = '#141416'; circle(g, R); g.fill();
    g.lineWidth = S * 0.012;
    for (let k = 0; k < 3; k++) { g.strokeStyle = k % 2 ? o : t; g.beginPath(); for (let i = 0; i <= 3; i++) { const a = (i / 3) * TAU + k * 0.7, r = R * (0.9 - k * 0.22); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; g.strokeStyle = i % 2 ? o : t; g.lineWidth = S * 0.006; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3); g.lineTo(Math.cos(a + 0.4) * R * 0.88, Math.sin(a + 0.4) * R * 0.88); g.stroke(); }
    g.strokeStyle = t; g.lineWidth = S * 0.03; circle(g, R * 0.95); g.stroke();
  };
  // a skull, bone white with dark sockets
  RF.skull = (g, S) => {
    const R = R0(S) * 0.64;
    g.fillStyle = '#e6dfcc'; g.beginPath(); g.arc(0, -R * 0.2, R, Math.PI * 0.9, Math.PI * 2.1); g.lineTo(R * 0.6, R * 0.75); g.lineTo(-R * 0.6, R * 0.75); g.closePath(); g.fill();
    g.fillStyle = '#1e1a16';
    for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * R * 0.38, -R * 0.05, R * 0.26, R * 0.3, sx * 0.25, 0, TAU); g.fill(); }
    g.beginPath(); g.moveTo(0, R * 0.2); g.lineTo(-R * 0.12, R * 0.42); g.lineTo(R * 0.12, R * 0.42); g.closePath(); g.fill();
    g.lineWidth = S * 0.008; g.strokeStyle = '#1e1a16'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * R * 0.16, R * 0.52); g.lineTo(i * R * 0.16, R * 0.75); g.stroke(); }
  };
  // a football: dark panels stitched in light lines
  RF.football = (g, S) => {
    const R = R0(S);
    g.fillStyle = '#1a1a1d'; circle(g, R); g.fill();
    const pent = (x, y, r, rot) => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = rot + (i / 5) * TAU; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };
    g.fillStyle = '#3a3a40'; g.strokeStyle = '#8a8a92'; g.lineWidth = S * 0.01;
    pent(0, 0, R * 0.26, -Math.PI / 2); g.fill(); g.stroke();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * TAU + Math.PI / 5, x = Math.cos(a) * R * 0.68, y = Math.sin(a) * R * 0.68; pent(x, y, R * 0.24, a + Math.PI); g.fill(); g.stroke(); g.beginPath(); g.moveTo(Math.cos(a) * R * 0.26, Math.sin(a) * R * 0.26); g.lineTo(Math.cos(a) * R * 0.44, Math.sin(a) * R * 0.44); g.stroke(); }
    circle(g, R * 0.97); g.stroke();
  };
  // a glowing clock: tick marks, two hands, a bright ring
  RF.clock = (g, S, col, glow) => {
    const R = R0(S), c = glow || '#9fd8ff';
    g.fillStyle = '#06101e'; circle(g, R); g.fill();
    g.strokeStyle = c; g.lineWidth = S * 0.018; circle(g, R * 0.92); g.stroke(); g.lineWidth = S * 0.008; circle(g, R * 0.78); g.stroke();
    for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, l = i % 5 ? 0.06 : 0.14; g.lineWidth = S * (i % 5 ? 0.006 : 0.016); g.beginPath(); g.moveTo(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9); g.lineTo(Math.cos(a) * R * (0.9 - l), Math.sin(a) * R * (0.9 - l)); g.stroke(); }
    g.strokeStyle = '#ffffff'; g.lineCap = 'round';
    g.lineWidth = S * 0.035; g.beginPath(); g.moveTo(0, 0); g.lineTo(R * 0.42, -R * 0.2); g.stroke();
    g.lineWidth = S * 0.022; g.beginPath(); g.moveTo(0, 0); g.lineTo(-R * 0.18, -R * 0.62); g.stroke();
    g.fillStyle = '#ffffff'; circle(g, R * 0.07); g.fill();
  };
  // a steel wheel: a pressed disc, a ring of round holes, little nuts
  RF.steelie = (g, S, col) => {
    const R = R0(S), gr = g.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
    gr.addColorStop(0, U.shade(col, 0.25)); gr.addColorStop(0.7, col); gr.addColorStop(1, U.shade(col, -0.3));
    g.fillStyle = gr; circle(g, R); g.fill();
    g.fillStyle = '#121214'; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.beginPath(); g.ellipse(Math.cos(a) * R * 0.64, Math.sin(a) * R * 0.64, R * 0.11, R * 0.14, a, 0, TAU); g.fill(); }
    g.strokeStyle = U.shade(col, -0.35); g.lineWidth = S * 0.012; circle(g, R * 0.42); g.stroke(); circle(g, R * 0.86); g.stroke();
    g.fillStyle = U.shade(col, -0.45); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.beginPath(); g.arc(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, R * 0.04, 0, TAU); g.fill(); }
  };
  // graffiti: a hot pink disc splashed with yellow and cyan, black outlines
  RF.graffiti = (g, S) => {
    const R = R0(S), rnd = U.rng(51);
    g.fillStyle = '#ff2a9a'; circle(g, R); g.fill();
    g.save(); circle(g, R); g.clip();
    for (let i = 0; i < 12; i++) { const a = rnd() * TAU, d = R * (0.3 + rnd() * 0.7), x = Math.cos(a) * d, y = Math.sin(a) * d, r = R * (0.1 + rnd() * 0.16); g.fillStyle = i % 2 ? '#ffe600' : '#00e5ff'; g.beginPath(); for (let k = 0; k < 9; k++) { const b = (k / 9) * TAU, f = 0.6 + rnd() * 0.6; g.lineTo(x + Math.cos(b) * r * f, y + Math.sin(b) * r * f); } g.closePath(); g.fill(); g.strokeStyle = '#111'; g.lineWidth = S * 0.012; g.stroke(); }
    g.restore();
    g.strokeStyle = '#111'; g.lineWidth = S * 0.03; circle(g, R * 0.97); g.stroke(); circle(g, R * 0.3); g.stroke();
    g.fillStyle = '#111'; circle(g, R * 0.16); g.fill();
  };
  // a wireframe: white lines on near-black, circles, spokes and a lattice
  RF.wire = (g, S, col, glow) => {
    const R = R0(S), c = glow || '#e8f0ff';
    g.fillStyle = '#0b0d12'; circle(g, R); g.fill();
    g.strokeStyle = c; g.lineWidth = S * 0.006;
    for (const k of [0.25, 0.5, 0.75, 0.96]) { circle(g, R * k); g.stroke(); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.25, Math.sin(a) * R * 0.25); g.lineTo(Math.cos(a) * R * 0.96, Math.sin(a) * R * 0.96); g.stroke(); g.beginPath(); g.moveTo(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5); g.lineTo(Math.cos(a + TAU / 16) * R * 0.75, Math.sin(a + TAU / 16) * R * 0.75); g.stroke(); }
  };
  // an LED panel: glowing square pixels in rings
  RF.pixels = (g, S, col, glow) => {
    const R = R0(S), n = 22, q = (2 * R) / n, c = glow || '#9fd8ff';
    g.fillStyle = '#060a14'; circle(g, R); g.fill();
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = -R + (i + 0.5) * q, y = -R + (j + 0.5) * q, d = Math.hypot(x, y) / R;
      if (d > 0.95) continue;
      const on = 0.5 + 0.5 * Math.cos(d * 18), k = 0.2 + 0.8 * on;
      g.fillStyle = k > 0.7 ? '#ffffff' : U.hexA(c, k); g.fillRect(x - q * 0.38, y - q * 0.38, q * 0.76, q * 0.76);
    }
  };
  // an orange disc with a dark hub and one bright line
  RF.bliss = (g, S, col) => {
    const R = R0(S);
    g.fillStyle = col; circle(g, R); g.fill();
    g.fillStyle = U.shade(col, 0.2); circle(g, R * 0.7); g.fill();
    g.strokeStyle = '#2a6fff'; g.lineWidth = S * 0.03; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -R * 0.25); g.lineTo(0, -R * 0.82); g.stroke();
    g.fillStyle = '#12182a'; circle(g, R * 0.25); g.fill(); g.strokeStyle = '#2a6fff'; g.lineWidth = S * 0.012; circle(g, R * 0.25); g.stroke();
    g.fillStyle = U.shade(col, -0.45); for (let i = 0; i < 6; i++) g.fillRect(-R * 0.6 + i * R * 0.05, R * 0.55, R * 0.03, R * 0.06);
  };
  // black and white swooshes swirling round the middle, like a spinning blade
  RF.swirlbw = (g, S) => {
    const R = R0(S);
    g.fillStyle = '#f2f2f4'; circle(g, R); g.fill();
    for (let i = 0; i < 4; i++) { g.save(); g.rotate((i / 4) * TAU); g.fillStyle = i % 2 ? '#1a1a1e' : '#6a6a72'; g.beginPath(); g.moveTo(R * 0.12, 0); g.bezierCurveTo(R * 0.5, -R * 0.1, R * 0.8, R * 0.25, R * 0.95, R * 0.7); g.bezierCurveTo(R * 0.6, R * 0.5, R * 0.35, R * 0.35, R * 0.12, R * 0.22); g.closePath(); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = S * 0.01; g.stroke(); g.restore(); }
    g.strokeStyle = '#1a1a1e'; g.lineWidth = S * 0.02; circle(g, R * 0.96); g.stroke();
    g.fillStyle = '#1a1a1e'; circle(g, R * 0.14); g.fill(); g.fillStyle = '#f2f2f4'; circle(g, R * 0.06); g.fill();
  };
  // a big gold coin: a milled rim, a ring of dots, a grinning face stamped in the middle
  RF.coin = (g, S, col) => {
    const R = R0(S), gr = g.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
    gr.addColorStop(0, U.shade(col, 0.45)); gr.addColorStop(0.6, col); gr.addColorStop(1, U.shade(col, -0.4));
    g.fillStyle = gr; circle(g, R); g.fill();
    const dk = U.shade(col, -0.5);
    g.strokeStyle = dk; g.lineWidth = S * 0.014; circle(g, R * 0.9); g.stroke(); circle(g, R * 0.62); g.stroke();
    g.fillStyle = dk; for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; g.beginPath(); g.arc(Math.cos(a) * R * 0.76, Math.sin(a) * R * 0.76, R * 0.03, 0, TAU); g.fill(); }
    g.fillRect(-R * 0.3, -R * 0.25, R * 0.18, R * 0.12); g.fillRect(R * 0.12, -R * 0.25, R * 0.18, R * 0.12);
    g.fillRect(-R * 0.08, -R * 0.06, R * 0.16, R * 0.16); g.fillRect(-R * 0.34, R * 0.2, R * 0.68, R * 0.14);
    g.fillStyle = gr; for (let i = 0; i < 5; i++) g.fillRect(-R * 0.3 + i * R * 0.14, R * 0.22, R * 0.06, R * 0.1);
  };
  // glowing honeycomb: hot yellow-orange cells, dark gaps
  RF.honeycomb = (g, S, col, glow) => {
    const R = R0(S), c = glow || '#ff8a1a', h = R * 0.16;
    g.fillStyle = '#1a0600'; circle(g, R); g.fill();
    g.save(); circle(g, R * 0.97); g.clip();
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
      const x = i * h * 1.5, y = j * h * 1.732 + (i % 2 ? h * 0.866 : 0), d = Math.hypot(x, y) / R;
      if (d > 1.05) continue;
      const gr = g.createRadialGradient(x, y, 0, x, y, h); gr.addColorStop(0, '#fff2a8'); gr.addColorStop(0.5, c); gr.addColorStop(1, U.shade(c, -0.5));
      g.fillStyle = gr; g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.lineTo(x + Math.cos(a) * h * 0.86, y + Math.sin(a) * h * 0.86); } g.closePath(); g.fill();
    }
    g.restore();
  };
  // an energy ring: a bright core and glowing arcs with sparks
  RF.energy = (g, S, col, glow) => {
    const R = R0(S), c = glow || '#ff2a4a';
    g.fillStyle = '#16020a'; circle(g, R); g.fill();
    for (const [k, w] of [[0.88, 0.06], [0.62, 0.035], [0.4, 0.025]]) { g.strokeStyle = c; g.lineWidth = S * w; g.beginPath(); g.arc(0, 0, R * k, 0.2, TAU - 0.6); g.stroke(); g.strokeStyle = '#ffd0da'; g.lineWidth = S * w * 0.3; g.stroke(); }
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.3); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; circle(g, R * 0.3); g.fill();
  };
  // a glowing triangle badge, nothing else (it sits over a plain rim)
  RF.triangle = (g, S, col, glow) => {
    const R = R0(S) * 0.5, c = glow || '#2fe8d0';
    g.strokeStyle = c; g.lineWidth = S * 0.04; g.lineJoin = 'round';
    g.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i / 3) * TAU; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.closePath(); g.stroke();
    g.fillStyle = U.shade(col, -0.2); g.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i / 3) * TAU; g.lineTo(Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55); } g.closePath(); g.fill();
  };
  // moss: soft green growth over the middle of a dark red rim
  RF.moss = (g, S, col) => {
    const R = R0(S), rnd = U.rng(9);
    g.fillStyle = U.shade(col, -0.35); circle(g, R); g.fill();
    for (let i = 0; i < 160; i++) { const a = rnd() * TAU, d = R * 0.62 * Math.sqrt(rnd()); g.fillStyle = ['#3fae6a', '#1f6e3a', '#6fd08a', '#2a8a4a'][i % 4]; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, R * (0.04 + rnd() * 0.06), 0, TAU); g.fill(); }
    g.strokeStyle = U.shade(col, -0.55); g.lineWidth = S * 0.03; circle(g, R * 0.66); g.stroke();
  };
  // a swirling green portal
  RF.swirl = (g, S, col, glow) => {
    const R = R0(S), c = glow || '#6dff4a';
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, '#f4ffd0'); gr.addColorStop(0.3, c); gr.addColorStop(1, U.shade(c, -0.6));
    g.fillStyle = gr; circle(g, R); g.fill();
    g.strokeStyle = U.hexA('#f4ffd0', 0.8); g.lineCap = 'round';
    for (let k = 0; k < 5; k++) { g.lineWidth = S * 0.02; g.beginPath(); for (let t = 0; t <= 1; t += 0.04) { const a = k * (TAU / 5) + t * 4, r = R * (0.1 + t * 0.85); t ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
  };
  // a ring of glowing dots round a dark rim
  RF.dots = (g, S, col, glow) => {
    const R = R0(S), c = glow || '#c8ff2a';
    g.fillStyle = '#0a0a0c'; circle(g, R); g.fill();
    g.fillStyle = c; for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; g.beginPath(); g.arc(Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.84, R * 0.035, 0, TAU); g.fill(); }
    g.strokeStyle = U.hexA(c, 0.7); g.lineWidth = S * 0.01; circle(g, R * 0.7); g.stroke();
    g.fillStyle = '#2a6fff'; circle(g, R * 0.2); g.fill();
  };
  // a white disc with dark slots and thin gold lines
  RF.slotted = (g, S) => {
    const R = R0(S);
    g.fillStyle = '#f2f2f4'; circle(g, R); g.fill();
    g.fillStyle = '#141416'; for (let i = 0; i < 4; i++) { g.save(); g.rotate((i / 4) * TAU); g.beginPath(); g.ellipse(R * 0.58, 0, R * 0.26, R * 0.1, 0, 0, TAU); g.fill(); g.restore(); }
    g.strokeStyle = '#d4a640'; g.lineWidth = S * 0.01; circle(g, R * 0.9); g.stroke(); circle(g, R * 0.3); g.stroke();
    g.strokeStyle = '#2a6fff'; g.lineWidth = S * 0.02; g.beginPath(); g.moveTo(-R * 0.9, 0); g.lineTo(-R * 0.35, 0); g.stroke();
  };
  // a white badge with a big red star outlined in black, black lines behind
  RF.star = (g, S) => {
    const R = R0(S);
    g.fillStyle = '#f4f4f6'; circle(g, R); g.fill();
    g.strokeStyle = '#141416'; g.lineWidth = S * 0.01; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5); g.lineTo(Math.cos(a + 0.3) * R * 0.95, Math.sin(a + 0.3) * R * 0.95); g.stroke(); }
    const st = (r) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k / 10) * TAU, rr = k % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); };
    g.fillStyle = '#141416'; st(R * 0.78); g.fill(); g.fillStyle = '#e01e26'; st(R * 0.66); g.fill(); g.fillStyle = '#141416'; st(R * 0.36); g.fill(); g.fillStyle = '#e01e26'; st(R * 0.26); g.fill();
  };
  // a lattice of thick pale blue struts
  RF.lattice = (g, S, col) => {
    const R = R0(S);
    g.strokeStyle = col; g.lineWidth = S * 0.035; g.lineJoin = 'round';
    const pts = []; for (const [k, n, o] of [[0.25, 6, 0], [0.6, 12, 0.26], [0.94, 18, 0]]) for (let i = 0; i < n; i++) pts.push([Math.cos((i / n) * TAU + o) * R * k, Math.sin((i / n) * TAU + o) * R * k]);
    for (const p of pts) { const near = pts.map((q) => [q, Math.hypot(q[0] - p[0], q[1] - p[1])]).sort((a, b) => a[1] - b[1]).slice(1, 4); for (const [q] of near) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); } }
    circle(g, R * 0.95); g.stroke();
  };
  // three comma-like swirls round the middle
  RF.tomoe = (g, S, col) => {
    const R = R0(S);
    g.fillStyle = '#16101e'; circle(g, R); g.fill();
    g.fillStyle = col;
    for (let i = 0; i < 3; i++) { g.save(); g.rotate((i / 3) * TAU); g.beginPath(); g.arc(0, -R * 0.42, R * 0.26, 0, TAU); g.fill(); g.beginPath(); g.moveTo(R * 0.26, -R * 0.42); g.quadraticCurveTo(R * 0.3, R * 0.15, -R * 0.5, R * 0.25); g.quadraticCurveTo(-R * 0.05, -R * 0.05, -R * 0.26, -R * 0.42); g.fill(); g.restore(); }
    g.strokeStyle = U.shade(col, -0.3); g.lineWidth = S * 0.025; circle(g, R * 0.96); g.stroke();
  };
  // a silver dish with a ring of dark holes (for the star to stand in)
  RF.drilldish = (g, S) => {
    const R = R0(S), gr = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R); gr.addColorStop(0, '#f2f2f6'); gr.addColorStop(1, '#9a9aa4');
    g.fillStyle = gr; circle(g, R); g.fill();
    g.fillStyle = '#1a1a1e'; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.beginPath(); g.ellipse(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8, R * 0.07, R * 0.12, a, 0, TAU); g.fill(); }
    g.strokeStyle = '#6a6a74'; g.lineWidth = S * 0.012; circle(g, R * 0.66); g.stroke();
  };

  // ---- the wheels ----
  // [id, name, rarity, rim] (tags in the screenshots: Base / Sport / Special / Deluxe / Luxury / Import / Exotic Wheels)
  for (const [id, name, r, rim] of [
    ['linework', 'Linework', 'import', { style: 'faceonly', face: 'linework', color: '#1d1d22', glow: '#2fe0c0', glowRing: true }],
    ['turbofan', 'Turbofan', 'import', { style: 'turbofan', color: '#d6dae0', glow: '#4fb8ff', tireColor: '#a9adb4' }],
    ['tripoint', 'Tri-Point', 'import', { style: 'tripoint', color: '#d0101c', metalness: 0.3, roughness: 0.4 }],
    ['ringfive', 'Ring Five', 'veryrare', { style: 'ringfive', color: '#e01e26' }],
    ['chopper', 'Chopper', 'import', { style: 'faceonly', face: 'swirlbw', faceDepth: 0.004, color: '#ececf0', tireColor: '#d8dade' }],
    ['skullrim', 'Skull Rim', 'uncommon', { style: 'spokeface', face: 'skull', faceDepth: 0.022, color: '#3a3d44' }],
    ['football', 'Matchball', 'veryrare', { style: 'faceonly', face: 'football', color: '#2a2a2e' }],
    ['timekeeper', 'Timekeeper', 'exotic', { style: 'faceonly', face: 'clock', faceGlow: true, color: '#1d1d22', glow: '#9fd8ff', glowRing: true, anim: 'pulse' }],
    ['steelie', 'Steelie', 'rare', { style: 'steelie', face: 'steelie', faceMetal: 0.75, color: '#c9ccd2' }],
    ['graffiti', 'Graffiti', 'import', { style: 'faceonly', face: 'graffiti', color: '#ff2a9a', glow: '#00e5ff', tireGlow: 'lines' }],
    ['wireframe', 'Wireframe', 'import', { style: 'faceonly', face: 'wire', faceGlow: true, color: '#1d1d22', glow: '#e8f0ff', tireGlow: 'lines' }],
    ['leddisc', 'LED Disc', 'exotic', { style: 'faceonly', face: 'pixels', faceGlow: true, color: '#1d1d22', glow: '#9fd8ff', glowRing: true, anim: 'pulse' }],
    ['orangedisc', 'Orange Disc', 'rare', { style: 'dish', face: 'bliss', color: '#ff9a1a' }],
    ['redline', 'Red Line', 'veryrare', { style: 'splitfive', color: '#26272c', glow: '#ff2a3a', tireGlow: 'ring' }],
    ['tenspoke', 'Ten Spoke', 'uncommon', { style: 'tenspoke', color: '#5a5d66', metalness: 0.6 }],
    ['drillstar', 'Drill Star', 'rare', { style: 'drillstar', face: 'drilldish', faceMetal: 0.8, color: '#8a2be2' }],
    ['hexstar', 'Hex Star', 'veryrare', { style: 'hexstar', color: '#e040a0' }],
    ['tikicoin', 'Tiki Coin', 'rare', { style: 'faceonly', face: 'coin', faceMetal: 0.85, color: '#d4a640' }],
    ['splitglow', 'Split Glow', 'rare', { style: 'splitfive', color: '#1f9e3c', glow: '#7dff8a' }],
    ['emberline', 'Emberline', 'import', { style: 'ember', color: '#26272c', glow: '#ff5a1f', anim: 'pulse' }],
    ['furnace', 'Furnace', 'rare', { style: 'faceonly', face: 'honeycomb', faceGlow: true, color: '#2a0a00', glow: '#ff8a1a', tireGlow: 'ring', anim: 'pulse' }],
    ['holoember', 'Holo Ember', 'rare', { style: 'holo', color: '#26272c', glow: '#ff9a1a', tireGlow: 'lines' }],
    ['goldthread', 'Gold Thread', 'rare', { style: 'finespokes', color: '#d4a640', tireLine: true }],
    ['radiantchill', 'Radiant Chill', 'rare', { style: 'holo', color: '#3a2a5a', glow: '#c050ff', tireGlow: 'full', tireGlowColor: '#2f9cff', anim: 'pulse' }],
    ['tripod', 'Tripod', 'common', { style: 'tripod', color: '#4a4d55', metalness: 0.55 }],
    ['tripodvolt', 'Tripod: Volt', 'veryrare', { style: 'tripod', color: '#e8d81a' }],
    ['jetintake', 'Jet Intake', 'rare', { style: 'turbofan', spokes: 26, color: '#c9ccd2', tireColor: '#e6e6ea' }],
    ['pinkline', 'Pink Line', 'veryrare', { style: 'finespokes', spokes: 8, color: '#2a2a2e', glow: '#ff4fd8', tireGlow: 'ring' }],
    ['musclefive', 'Muscle Five', 'rare', { style: 'curvefive', color: '#1ab8e0' }],
    ['steelblack', 'Steelie: Black', 'rare', { style: 'steelie', face: 'steelie', faceMetal: 0.5, color: '#3a3a40' }],
    ['overdrive', 'Overdrive', 'rare', { style: 'faceonly', face: 'energy', faceGlow: true, color: '#26272c', glow: '#ff2a4a', tireGlow: 'full', tireGlowColor: '#ff2a4a', anim: 'pulse' }],
    ['badge', 'Badge', 'rare', { style: 'dish', face: 'triangle', faceGlow: true, faceDepth: 0.014, color: '#8a1a1a', glow: '#2fe8d0', tire: 'chunky', tireColor: '#7a1a1a' }],
    ['mossback', 'Mossback', 'rare', { style: 'dish', face: 'moss', color: '#8a1a1a', tire: 'chunky', tireColor: '#4a1010' }],
    ['frostline', 'Frostline', 'rare', { style: 'finespokes', spokes: 6, color: '#2a2a2e', glow: '#3fd8ff', tireGlow: 'lines' }],
    ['greenten', 'Ten Spoke: Lime', 'veryrare', { style: 'tenspoke', spokes: 12, color: '#1f9e3c' }],
    ['regalfan', 'Regal Fan', 'exotic', { style: 'ornate', color: '#f2f4f8', metalness: 0.6, roughness: 0.2, glow: '#3fff9a', tireGlow: 'ring' }],
    ['portal', 'Portal', 'blackmarket', { style: 'faceonly', face: 'swirl', faceGlow: true, color: '#1d1d22', glow: '#6dff4a', anim: 'pulse' }],
    ['scepterblade', 'Scepter Blade', 'rare', { style: 'scepter', color: '#9a5a2a', glow: '#ffb020', anim: 'pulse' }],
    ['hexglow', 'Hex Glow', 'rare', { style: 'finespokes', spokes: 5, color: '#d4a640', glow: '#ff3fd0', tireGlow: 'lines' }],
    ['tomoe', 'Tomoe', 'uncommon', { style: 'dish', face: 'tomoe', color: '#9b3cff' }],
    ['neonring', 'Neon Ring', 'veryrare', { style: 'faceonly', face: 'dots', faceGlow: true, color: '#1d1d22', glow: '#c8ff2a', tireGlow: 'full', tireGlowColor: '#9adf1a' }],
    ['slotdisc', 'Slot Disc', 'rare', { style: 'dish', face: 'slotted', color: '#e8e8ec' }],
    ['swirlthree', 'Swirl Three', 'rare', { style: 'swirlthree', color: '#d6dae0' }],
    ['starbadge', 'Star Badge', 'rare', { style: 'dish', face: 'star', color: '#e8e8ec', tireColor: '#f0f0f2' }],
    ['goldrush', 'Gold Rush', 'rare', { style: 'finespokes', spokes: 14, color: '#c8862a', tireColor: '#c8862a', tireChrome: true }],
    ['greenholo', 'Green Holo', 'rare', { style: 'holo', color: '#1d3a24', glow: '#3fff6a' }],
    ['lattice', 'Lattice', 'rare', { style: 'dish', face: 'lattice', color: '#8fd8f2' }],
  ]) push({ id: 'wheels_' + id, cat: 'wheels', name, rarity: r, rim });
})(window.BL);
