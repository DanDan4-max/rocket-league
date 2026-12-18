'use strict';
// Rocket League (fan remake) - an emblem for every Competitive rank: Bronze I to Grand Champion III and Supersonic
// Legend (22), plus Unranked. Original artwork drawn as SVG here (nothing loaded), redone 2026-11-30 to feel like a
// real ranked ladder: every rank in its familiar colour, getting fancier from I to III, the top ranks the flashiest.
// The set's own idea: the game's ball sits at the heart of every emblem, inside a frame of the rank's material.
//   Bronze   a milled copper coin          Silver    a bevelled steel octagon     Gold     a sun medallion
//   Platinum a hexagon with crystals       Diamond   a cut gem                    Champion a crowned, faceted kite
//   Grand Champion  a crowned crest with flame wings      Supersonic Legend  a star burst in orbit rings
// Within a rank: I the frame alone, II adds side blades, III adds a top piece and a glow behind; 1-3 pips below.
// Grand Champion III and Supersonic Legend move (a slow flicker, turning rings) except on Very Low.
// Each one is built once and kept as a data: URL (shown in an <img>, so the ids inside never clash).
(function (BL) {
  const RA = BL.RankArt = {};
  // [highlight, light, mid, dark, outline, glow, trim]
  const PAL = [
    ['#ffe6cf', '#eaa46f', '#b8692f', '#5e2c0e', '#241005', '#ff9a4a', '#ffd2a8'],
    ['#ffffff', '#e3e9f0', '#9eabb9', '#4a5665', '#1b222b', '#dfeaff', '#ffffff'],
    ['#fffbe2', '#ffe27a', '#e3a71a', '#7f5100', '#352100', '#ffd23f', '#fff3b0'],
    ['#f0fffd', '#a2f4e8', '#35c1b0', '#0d6158', '#052b27', '#5fffe6', '#dafff9'],
    ['#f2f9ff', '#acd5ff', '#4189f2', '#143a96', '#071841', '#6fb2ff', '#e2f1ff'],
    ['#fcedff', '#dbaaff', '#9c47ea', '#46128a', '#1c053b', '#c77dff', '#f2ddff'],
    ['#fff1eb', '#ff9e8a', '#e2283c', '#740616', '#2b0207', '#ff4d4d', '#ffd23f'],
    ['#ffffff', '#f5f7ff', '#cbd4ff', '#7a84c6', '#252a50', '#ffffff', '#ffd6f5'],
  ];
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const P = (pts) => 'M' + pts.map(([x, y]) => f1(x) + ' ' + f1(y)).join(' L') + ' Z';
  const polar = (cx, cy, r, deg) => [cx + Math.cos((deg * Math.PI) / 180) * r, cy + Math.sin((deg * Math.PI) / 180) * r];
  const ngon = (n, r, rot, cx, cy) => { const o = []; for (let i = 0; i < n; i++) o.push(polar(cx == null ? 50 : cx, cy == null ? 50 : cy, r, rot + (i * 360) / n)); return o; };
  const burst = (n, r1, r2, rot, cx, cy) => { const o = []; for (let i = 0; i < n * 2; i++) o.push(polar(cx == null ? 50 : cx, cy == null ? 50 : cy, i % 2 ? r2 : r1, rot + (i * 180) / n)); return o; };
  const mirror = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, x, y) => f1(100 - +x) + ' ' + y);
  const about = (k, cx, cy) => `transform="translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})"`;
  function mixHex(a, b, k) {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = p(a), B = p(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
  }

  function emblem(tier, lv, still) {
    const [hi, lt, md, dk, ol, gl, tr] = PAL[tier], out = [];
    const anim = !still && (tier === 7 || (tier === 6 && lv === 2));
    // materials: the metal (a bright top, a hard horizon, a reflected bottom), a darker one for what's behind, the
    // recessed face, the gloss, the glow, the ball
    out.push('<defs>'
      + `<linearGradient id="m" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset="0.24" stop-color="${lt}"/><stop offset="0.5" stop-color="${md}"/><stop offset="0.52" stop-color="${mixHex(md, dk, 0.45)}"/><stop offset="0.82" stop-color="${dk}"/><stop offset="1" stop-color="${mixHex(dk, lt, 0.35)}"/></linearGradient>`
      + `<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mixHex(lt, md, 0.5)}"/><stop offset="0.55" stop-color="${mixHex(md, dk, 0.6)}"/><stop offset="1" stop-color="${mixHex(dk, ol, 0.4)}"/></linearGradient>`
      + `<radialGradient id="f" cx="0.5" cy="0.38" r="0.62"><stop offset="0" stop-color="${mixHex(md, dk, 0.25)}"/><stop offset="1" stop-color="${mixHex(dk, ol, 0.5)}"/></radialGradient>`
      + '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'
      + `<radialGradient id="h"><stop offset="0.35" stop-color="${gl}" stop-opacity="0.75"/><stop offset="0.7" stop-color="${gl}" stop-opacity="0.22"/><stop offset="1" stop-color="${gl}" stop-opacity="0"/></radialGradient>`
      + '<radialGradient id="w" cx="0.36" cy="0.3" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#e4e9f2"/><stop offset="1" stop-color="#8f9bb0"/></radialGradient>'
      + (tier === 7 ? '<linearGradient id="i" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe0f6"/><stop offset="0.3" stop-color="#ffffff"/><stop offset="0.55" stop-color="#d2fff5"/><stop offset="0.8" stop-color="#d9dcff"/><stop offset="1" stop-color="#b9c2ff"/></linearGradient>' : '')
      + (tier === 6 ? '<linearGradient id="fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3a1a"/><stop offset="0.55" stop-color="#ff8a1a"/><stop offset="1" stop-color="#ffe27a"/></linearGradient>' : '')
      + '</defs>');
    const fill = tier === 7 ? 'url(#i)' : 'url(#m)';
    // a part: its shadow, the part, a light bevel just inside its edge
    const part = (d, opt) => {
      const o = opt || {}, k = o.k || 0.9, cx = o.cx || 50, cy = o.cy || 50;
      return (o.noShadow ? '' : `<path d="${d}" fill="#000" fill-opacity="0.35" transform="translate(1.4 2.4)"/>`)
        + `<path d="${d}" fill="${o.fill || fill}" stroke="${ol}" stroke-width="${o.w || 3}" stroke-linejoin="round"/>`
        + (o.bevel === false ? '' : `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${o.bo || 0.45}" stroke-width="1.1" stroke-linejoin="round" ${about(k, cx, cy)}/>`);
    };
    const back = (d) => part(d, { fill: tier === 7 ? 'url(#i)' : 'url(#b)', bevel: false, w: 2.6 });
    // the shape's right half a little darker, a gloss over its top
    const shade = (d, id) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><rect x="50" y="0" width="60" height="110" fill="#000" fill-opacity="0.13"/><path d="M-10 -10 H110 V34 C70 24 30 24 -10 40 Z" fill="url(#s)" opacity="0.75"/></g>`;
    const halo = (r, cy) => `<circle cx="50" cy="${cy || 48}" r="${r}" fill="url(#h)">${anim ? '<animate attributeName="opacity" values="0.75;1;0.75" dur="2.4s" repeatCount="indefinite"/>' : ''}</circle>`;
    const sparkle = (x, y, s) => `<path d="M${f1(x)} ${f1(y - s)} L${f1(x + s * 0.22)} ${f1(y - s * 0.22)} L${f1(x + s)} ${f1(y)} L${f1(x + s * 0.22)} ${f1(y + s * 0.22)} L${f1(x)} ${f1(y + s)} L${f1(x - s * 0.22)} ${f1(y + s * 0.22)} L${f1(x - s)} ${f1(y)} L${f1(x - s * 0.22)} ${f1(y - s * 0.22)} Z" fill="#fff"/>`;
    // the ball: white, a dark hexagon in the middle, seams out to dark panels round the edge, a shine
    const ball = (cx, cy, r) => {
      let s = `<circle cx="${f1(cx + 0.8)}" cy="${f1(cy + 1.6)}" r="${f1(r + 1.4)}" fill="#000" fill-opacity="0.35"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#w)" stroke="${ol}" stroke-width="${f1(r * 0.13)}"/>`;
      s += `<clipPath id="bc"><circle cx="${cx}" cy="${cy}" r="${f1(r * 0.95)}"/></clipPath><g clip-path="url(#bc)" fill="${mixHex(ol, dk, 0.35)}" stroke="${ol}" stroke-width="${f1(r * 0.05)}">`;
      s += `<path d="${P(ngon(6, r * 0.36, -90, cx, cy))}"/>`;
      for (let k = 0; k < 6; k++) {
        const a = -90 + k * 60, v = polar(cx, cy, r * 0.36, a), e = polar(cx, cy, r * 0.74, a);
        s += `<path d="M${f1(v[0])} ${f1(v[1])} L${f1(e[0])} ${f1(e[1])}" fill="none" stroke-opacity="0.55"/>`;
        if (k % 2 === 0) s += `<path d="${P(ngon(5, r * 0.3, a + 90, ...polar(cx, cy, r * 1.02, a + 30)))}"/>`;
      }
      s += `</g><ellipse cx="${f1(cx - r * 0.32)}" cy="${f1(cy - r * 0.38)}" rx="${f1(r * 0.42)}" ry="${f1(r * 0.24)}" transform="rotate(-28 ${f1(cx - r * 0.32)} ${f1(cy - r * 0.38)})" fill="#fff" fill-opacity="0.75"/>`;
      return s;
    };
    // speed streaks behind the ball (Gold and up): it's flying
    const trail = (cx, cy, r, col) => [[-0.5, 1.5, 0.15], [0.05, 2.1, 0.19], [0.55, 1.3, 0.13]].map(([dy, l, w]) => {
      const x0 = cx - r * 0.55, y = cy + r * dy;
      return `<path d="M${f1(x0)} ${f1(y - r * w)} L${f1(x0 - r * l)} ${f1(y)} L${f1(x0)} ${f1(y + r * w)} Z" fill="${col}" fill-opacity="0.9" stroke="${ol}" stroke-width="1.1" stroke-linejoin="round"/>`;
    }).join('');
    const recess = (d, k, cx, cy) => `<path d="${d}" fill="url(#f)" stroke="${ol}" stroke-opacity="0.6" stroke-width="1.6" ${about(k, cx || 50, cy || 50)}/>`
      + `<path d="${d}" fill="none" stroke="${hi}" stroke-opacity="0.5" stroke-width="0.9" ${about(k * 0.97, cx || 50, cy || 50)}/>`;

    const two = lv >= 1, three = lv >= 2;
    let pipY = 92;
    switch (tier) {
      case 0: { // Bronze: a coin with a milled edge
        if (three) out.push(halo(50), back(P([[38, 16], [41, 6], [59, 6], [62, 16]])), `<circle cx="50" cy="8.5" r="2.4" fill="${tr}" stroke="${ol}" stroke-width="1"/>`);
        if (two) { const tab = 'M16 40 L6 38 Q2 48 6 58 L16 56 Z'; out.push(back(tab), back(mirror(tab))); }
        const coin = P(burst(30, 37, 35.2, -90, 50, 48));
        out.push(part(coin, { cy: 48, k: 0.92 }), shade(coin, 'c0'), recess(P(ngon(40, 28, 0, 50, 48)), 1, 50, 48));
        for (let k = 0; k < 8; k++) { const [x, y] = polar(50, 48, 32, k * 45 + 22.5); out.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="1.5" fill="${tr}" stroke="${ol}" stroke-width="0.8"/>`); }
        out.push(ball(50, 48, 16));
        pipY = 93;
        break;
      }
      case 1: { // Silver: a bevelled octagon
        if (three) { out.push(halo(50)); const sp = 'M40 16 L50 0 L60 16 Z'; out.push(back(sp)); }
        if (two) { const bl = 'M16 28 L3 20 L6 54 L16 62 Z'; out.push(back(bl), back(mirror(bl))); }
        const oct = P([[29, 12], [71, 12], [86, 27], [86, 69], [71, 84], [29, 84], [14, 69], [14, 27]]);
        out.push(part(oct, { cy: 48, k: 0.9 }), shade(oct, 'c1'), recess(oct, 0.78, 50, 48));
        for (const [x, y] of [[24, 22], [76, 22], [24, 74], [76, 74]]) out.push(`<circle cx="${x}" cy="${y}" r="1.7" fill="${hi}" stroke="${ol}" stroke-width="0.9"/>`);
        out.push(ball(50, 48, 16.5));
        break;
      }
      case 2: { // Gold: a sun medallion
        if (three) out.push(halo(51), `<circle cx="50" cy="48" r="46" fill="none" stroke="${tr}" stroke-opacity="0.75" stroke-width="1.6"/>`);
        const rays = (n, r1, r2, wdeg, rot) => { let s = ''; for (let k = 0; k < n; k++) { const a = rot + (k * 360) / n; s += back(P([polar(50, 48, r1, a - wdeg), polar(50, 48, r2, a), polar(50, 48, r1, a + wdeg)])); } return s; };
        if (two) out.push(rays(12, 30, 40, 5, 15));
        out.push(rays(12, 28, 45, 8, -90));
        const disc = P(ngon(48, 31, 0, 50, 48));
        out.push(part(disc, { cy: 48, k: 0.9 }), shade(disc, 'c2'), recess(P(ngon(48, 25, 0, 50, 48)), 1, 50, 48));
        out.push(trail(50, 48, 15, tr), ball(50, 48, 15.5));
        if (three) out.push(sparkle(18, 20, 4), sparkle(84, 74, 3.4));
        pipY = 93;
        break;
      }
      case 3: { // Platinum: a hexagon with crystals growing out of it
        const shard = (x, y, w, h, rot) => `<g transform="rotate(${rot} ${x} ${y + h})">${part(P([[x - w, y + h], [x - w, y + w * 1.6], [x, y], [x + w, y + w * 1.6], [x + w, y + h]]), { bevel: false, w: 2.2 })}<path d="M${x} ${y} L${x} ${y + h}" stroke="#fff" stroke-opacity="0.55" stroke-width="1"/></g>`;
        if (three) out.push(halo(50), shard(30, 6, 3.6, 22, -28), shard(70, 6, 3.6, 22, 28));
        out.push(shard(50, -2, 5.2, 30, 0), shard(38, 4, 4, 22, -12), shard(62, 4, 4, 22, 12));
        if (two) out.push(shard(12, 30, 3.6, 22, -62), shard(88, 30, 3.6, 22, 62), shard(10, 46, 3.2, 18, -96), shard(90, 46, 3.2, 18, 96));
        const hex = P(ngon(6, 37, -90, 50, 52));
        out.push(part(hex, { cy: 52, k: 0.9 }), shade(hex, 'c3'), recess(P(ngon(6, 29, -90, 50, 52)), 1, 50, 52));
        out.push(trail(50, 52, 15, tr), ball(50, 52, 15.5));
        if (three) out.push(sparkle(16, 76, 3.4), sparkle(85, 22, 3));
        pipY = 94;
        break;
      }
      case 4: { // Diamond: a cut gem
        if (three) out.push(halo(50), back(P([[36, 14], [33, 2], [42, 10]])), back(P([[50, 14], [50, 0], [55, 10], [45, 10]])), back(mirror(P([[36, 14], [33, 2], [42, 10]]))));
        if (two) { const pr = 'M14 34 L2 24 L4 44 L20 48 Z'; out.push(back(pr), back(mirror(pr))); }
        const gem = P([[29, 14], [71, 14], [89, 34], [50, 90], [11, 34]]);
        out.push(part(gem, { cy: 40, k: 0.9 }));
        // the facets: light and dark in turn
        const G = [[29, 14], [71, 14], [89, 34], [50, 90], [11, 34]], gird = [[11, 34], [24, 34], [37, 34], [50, 34], [63, 34], [76, 34], [89, 34]];
        const crownF = [[[29, 14], [11, 34], [24, 34]], [[29, 14], [24, 34], [37, 34], [40, 14]], [[40, 14], [37, 34], [50, 34], [50, 14]], [[50, 14], [50, 34], [63, 34], [60, 14]], [[60, 14], [63, 34], [76, 34], [71, 14]], [[71, 14], [76, 34], [89, 34]]];
        crownF.forEach((q, i) => out.push(`<path d="${P(q)}" fill="#fff" fill-opacity="${[0.32, 0.12, 0.42, 0.18, 0.08, 0.2][i]}"/>`));
        for (let i = 0; i < 6; i++) out.push(`<path d="${P([gird[i], gird[i + 1], [50, 90]])}" fill="${i % 2 ? '#000' : '#fff'}" fill-opacity="${i % 2 ? 0.16 : 0.12}"/>`);
        out.push(`<path d="M11 34 H89 M24 34 L50 90 M37 34 L50 90 M63 34 L50 90 M76 34 L50 90 M29 14 L24 34 M40 14 L37 34 M60 14 L63 34 M71 14 L76 34" fill="none" stroke="${ol}" stroke-opacity="0.5" stroke-width="1.2" stroke-linejoin="round"/>`);
        void G;
        out.push(`<circle cx="50" cy="45" r="14" fill="url(#f)" stroke="${ol}" stroke-width="1.6"/>`, ball(50, 45, 11.5));
        if (three) out.push(sparkle(86, 18, 4), sparkle(16, 60, 3.2), sparkle(64, 70, 2.6));
        pipY = 94;
        break;
      }
      case 5: { // Champion: a crowned, faceted kite
        if (three) out.push(halo(52, 50));
        if (two) {
          const blade = (y, l) => `M20 ${y} L${20 - l} ${y - 8} L${22 - l * 0.6} ${y + 6} L22 ${y + 10} Z`;
          out.push(back(blade(34, 16)), back(mirror(blade(34, 16))), back(blade(48, 13)), back(mirror(blade(48, 13))));
          if (three) out.push(back(blade(60, 10)), back(mirror(blade(60, 10))));
        }
        const crown = P([[27, 26], [29, 6], [38, 15], [50, 0], [62, 15], [71, 6], [73, 26]]);
        out.push(part(crown, { fill: 'url(#b)', cy: 16, k: 0.86, bo: 0.35 }));
        for (const [x, y, r] of [[29, 6, 2.6], [50, 0, 3.2], [71, 6, 2.6]]) out.push(`<circle cx="${x}" cy="${y}" r="${three ? r + 0.6 : r}" fill="${tr}" stroke="${ol}" stroke-width="1"/>`);
        const kite = P([[50, 14], [84, 32], [78, 68], [50, 92], [22, 68], [16, 32]]);
        out.push(part(kite, { cy: 52, k: 0.9 }), shade(kite, 'c5'));
        const K = [[50, 14], [84, 32], [78, 68], [50, 92], [22, 68], [16, 32]];
        K.forEach((v, i) => { if (i % 2) out.push(`<path d="${P([[50, 53], v, K[(i + 1) % 6]])}" fill="#000" fill-opacity="0.12"/>`); });
        out.push(`<path d="${K.map((v) => `M50 53 L${v[0]} ${v[1]}`).join(' ')}" stroke="${ol}" stroke-opacity="0.35" stroke-width="1.1"/>`);
        out.push(`<circle cx="50" cy="53" r="19" fill="url(#f)" stroke="${ol}" stroke-width="1.6"/>`, trail(50, 53, 14.5, tr), ball(50, 53, 14.5));
        if (three) out.push(sparkle(88, 56, 3.6), sparkle(13, 80, 3));
        pipY = 97;
        break;
      }
      case 6: { // Grand Champion: a crowned crest with flame wings
        if (three) out.push(halo(53, 50));
        // flames rising up each side of the crest, one more each level
        const wing = (k) => { const x = 22 - k * 7, y = 66 - k * 4, t = 6 + k * 5; return `M${x + 4} ${y} C${x - 10} ${y - 6} ${x - 12} ${y - 24} ${x - 4} ${t + 18} C${x - 3} ${t + 26} ${x} ${t + 30} ${x + 3} ${t + 30} C${x - 1} ${t + 20} ${x + 1} ${t + 8} ${x + 8} ${t} C${x + 7} ${t + 12} ${x + 10} ${t + 20} ${x + 14} ${t + 22} C${x + 12} ${t + 30} ${x + 12} ${y - 12} ${x + 10} ${y - 2} Z`; };
        const wings = [wing(0)].concat(two ? [wing(1)] : []).concat(three ? [wing(2)] : []);
        for (let i = wings.length - 1; i >= 0; i--) out.push(part(wings[i], { fill: 'url(#fl)', bevel: false, w: 2.2 }), part(mirror(wings[i]), { fill: 'url(#fl)', bevel: false, w: 2.2 }));
        const crown = P([[30, 26], [32, 8], [40, 17], [50, 3], [60, 17], [68, 8], [70, 26]]);
        out.push(part(crown, { fill: '#ffc93a', cy: 16, k: 0.86, bo: 0.5 }), `<path d="${crown}" fill="url(#s)" opacity="0.5"/>`);
        for (const [x, y] of [[32, 8], [50, 3], [68, 8]]) out.push(`<circle cx="${x}" cy="${y}" r="2.8" fill="#fff4c2" stroke="${ol}" stroke-width="1"/>`);
        const crest = P([[50, 16], [80, 26], [80, 60], [50, 92], [20, 60], [20, 26]]);
        out.push(part(crest, { cy: 54, k: 0.9 }), shade(crest, 'c6'), recess(P([[50, 24], [72, 31], [72, 58], [50, 82], [28, 58], [28, 31]]), 1, 50, 54));
        out.push(trail(52, 54, 14.5, '#ff8a1a'), ball(52, 54, 14.5));
        if (three) {
          let em = ''; for (const [x, y, r, d] of [[14, 60, 1.6, 0], [88, 52, 1.4, 0.6], [22, 84, 1.2, 1.1], [80, 82, 1.5, 1.6]]) em += `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd23f">${anim ? `<animate attributeName="opacity" values="1;0.2;1" dur="1.6s" begin="${d}s" repeatCount="indefinite"/>` : ''}</circle>`;
          out.push(em);
        }
        pipY = 97;
        break;
      }
      default: { // Supersonic Legend: a star burst in orbit rings
        out.push(halo(52, 50));
        const ring = (rx, ry, rot, col, dur) => `<g transform="rotate(${rot} 50 50)"><ellipse cx="50" cy="50" rx="${rx}" ry="${ry}" fill="none" stroke="${col}" stroke-width="2.2" stroke-opacity="0.9">${anim ? `<animateTransform attributeName="transform" type="rotate" from="0 50 50" to="${rot > 0 ? 360 : -360} 50 50" dur="${dur}s" repeatCount="indefinite"/>` : ''}</ellipse></g>`;
        out.push(ring(47, 15, -22, '#9fb3ff', 9), ring(42, 12, 18, '#ffc6ee', 12));
        const tail = (y, l, w) => `<path d="M40 ${y} C${40 - l * 0.5} ${y - w} ${40 - l} ${y - w * 0.4} ${40 - l * 1.15} ${y + w * 1.4} C${40 - l * 0.7} ${y + w * 0.4} ${40 - l * 0.4} ${y + w * 0.9} 40 ${y + w} Z" fill="#fff" fill-opacity="0.8" stroke="${ol}" stroke-width="1.2"/>`;
        out.push(tail(42, 32, 5), tail(52, 38, 5.5), tail(62, 28, 4.5));
        const st = P(burst(8, 44, 18, -90, 50, 50));
        out.push(part(st, { k: 0.86, bo: 0.6 }), shade(st, 'c7'));
        out.push(`<path d="${P(burst(8, 30, 14, -67.5, 50, 50))}" fill="#fff" fill-opacity="0.35"/>`);
        out.push(`<circle cx="50" cy="50" r="17" fill="#fff" fill-opacity="0.55"/>`, ball(50, 50, 13.5));
        out.push(sparkle(14, 18, 4.6), sparkle(88, 80, 4), sparkle(86, 16, 3), sparkle(16, 84, 2.6));
        break;
      }
    }
    // the level's pips along the bottom (Supersonic Legend has no levels)
    if (tier < 7) {
      const n = lv + 1, gap = 8.5;
      for (let i = 0; i < n; i++) { const x = 50 + (i - (n - 1) / 2) * gap, y = pipY; out.push(`<path d="M${f1(x)} ${f1(y - 4.2)} L${f1(x + 3.8)} ${f1(y)} L${f1(x)} ${f1(y + 4.2)} L${f1(x - 3.8)} ${f1(y)} Z" fill="${tr}" stroke="${ol}" stroke-width="1.3"/>`); }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 108 108">${out.join('')}</svg>`;
  }
  // The same emblems drawn straight onto a canvas (decals need them at once; an SVG image would load too late):
  // simpler (flat bevels, no glow), the same shapes and colours. size: across, kx: how much wider than high (a decal on
  // the side of a car is drawn 1.3-1.5 times wider so it looks round there)
  RA.draw = function (g, tier, cx, cy, size, kx) {
    tier = Math.max(0, Math.min(7, tier | 0));
    const [hi, lt, md, dk, ol, , tr] = PAL[tier], k = size / 100;
    g.save(); g.translate(cx, cy); g.scale(k * (kx || 1), k); g.translate(-50, -50);
    g.lineJoin = 'round';
    const metal = () => { const gr = g.createLinearGradient(0, 0, 25, 100); gr.addColorStop(0, hi); gr.addColorStop(0.25, lt); gr.addColorStop(0.5, md); gr.addColorStop(0.53, mixHex(md, dk, 0.45)); gr.addColorStop(0.85, dk); gr.addColorStop(1, mixHex(dk, lt, 0.35)); return gr; };
    const back = () => { const gr = g.createLinearGradient(0, 0, 0, 100); gr.addColorStop(0, mixHex(lt, md, 0.5)); gr.addColorStop(1, mixHex(dk, ol, 0.4)); return gr; };
    const poly = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
    const part = (pts, fill, w) => { poly(pts); g.fillStyle = fill || (tier === 7 ? '#f3f5ff' : metal()); g.fill(); g.lineWidth = w || 3; g.strokeStyle = ol; g.stroke(); };
    const circ = (x, y, r, fill, w) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = ol; g.stroke(); } };
    const recessFill = mixHex(dk, ol, 0.45);
    // the ball as a football: a dark panel in the middle with seams out to five more round the edge (one dark spot in
    // the middle on its own looks like an eye at decal size)
    const ball = (x, y, r) => {
      const dark = mixHex(ol, dk, 0.35), sh = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
      sh.addColorStop(0, '#ffffff'); sh.addColorStop(1, '#c4cad6');
      circ(x, y, r, sh);
      g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
      g.fillStyle = dark; g.strokeStyle = dark; g.lineWidth = r * 0.1; g.lineCap = 'round';
      const mid = ngon(5, r * 0.32, -90, x, y); poly(mid); g.fill();
      g.beginPath(); for (let i = 0; i < 5; i++) { const [px, py] = mid[i], [qx, qy] = polar(x, y, r * 0.74, -90 + i * 72); g.moveTo(px, py); g.lineTo(qx, qy); } g.stroke();
      for (let i = 0; i < 5; i++) { const a = -90 + i * 72; poly(ngon(5, r * 0.3, a + 180, ...polar(x, y, r * 1.0, a))); g.fill(); }
      g.restore();
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.lineWidth = r * 0.12; g.strokeStyle = ol; g.stroke();
    };
    switch (tier) {
      case 0: part(burst(30, 37, 35.2, -90, 50, 48)); circ(50, 48, 28, recessFill); ball(50, 48, 16); break;
      case 1: { const oct = [[29, 12], [71, 12], [86, 27], [86, 69], [71, 84], [29, 84], [14, 69], [14, 27]]; part(oct); poly(oct.map(([x, y]) => [50 + (x - 50) * 0.78, 48 + (y - 48) * 0.78])); g.fillStyle = recessFill; g.fill(); ball(50, 48, 16.5); break; }
      case 2:
        for (let i = 0; i < 12; i++) { const a = -90 + i * 30; part([polar(50, 48, 28, a - 8), polar(50, 48, 45, a), polar(50, 48, 28, a + 8)], back(), 2.2); }
        part(ngon(40, 31, 0, 50, 48)); circ(50, 48, 25, recessFill); ball(50, 48, 15.5); break;
      case 3:
        for (const [x, y, w, h, rot] of [[50, -2, 5.2, 30, 0], [38, 4, 4, 22, -12], [62, 4, 4, 22, 12]]) { g.save(); g.translate(x, y + h); g.rotate((rot * Math.PI) / 180); part([[-w, 0], [-w, -h + w * 1.6], [0, -h], [w, -h + w * 1.6], [w, 0]], null, 2.2); g.restore(); }
        part(ngon(6, 37, -90, 50, 52)); poly(ngon(6, 29, -90, 50, 52)); g.fillStyle = recessFill; g.fill(); ball(50, 52, 15.5); break;
      case 4: {
        part([[29, 14], [71, 14], [89, 34], [50, 90], [11, 34]]);
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.2; g.beginPath();
        for (const [a, b] of [[[11, 34], [89, 34]], [[24, 34], [50, 90]], [[37, 34], [50, 90]], [[63, 34], [50, 90]], [[76, 34], [50, 90]], [[29, 14], [24, 34]], [[40, 14], [37, 34]], [[60, 14], [63, 34]], [[71, 14], [76, 34]]]) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
        g.stroke(); circ(50, 45, 14, recessFill, 1.6); ball(50, 45, 11.5); break;
      }
      case 5:
        part([[27, 26], [29, 6], [38, 15], [50, 0], [62, 15], [71, 6], [73, 26]], back());
        for (const [x, y] of [[29, 6], [50, 0], [71, 6]]) circ(x, y, 3, tr, 1);
        part([[50, 14], [84, 32], [78, 68], [50, 92], [22, 68], [16, 32]]); circ(50, 53, 19, recessFill, 1.6); ball(50, 53, 14.5); break;
      case 6: {
        const fl = (s) => { g.save(); g.translate(50, 0); g.scale(s, 1); g.translate(-50, 0); const gr = g.createLinearGradient(0, 80, 0, 10); gr.addColorStop(0, '#ff3a1a'); gr.addColorStop(0.55, '#ff8a1a'); gr.addColorStop(1, '#ffe27a');
          g.beginPath(); g.moveTo(26, 72); g.bezierCurveTo(8, 64, 6, 40, 14, 20); g.bezierCurveTo(16, 32, 20, 36, 24, 36); g.bezierCurveTo(18, 24, 20, 12, 28, 6); g.bezierCurveTo(28, 20, 32, 28, 36, 30); g.lineTo(30, 70); g.closePath();
          g.fillStyle = gr; g.fill(); g.lineWidth = 2.2; g.strokeStyle = ol; g.stroke(); g.restore(); };
        fl(1); fl(-1);
        part([[30, 26], [32, 8], [40, 17], [50, 3], [60, 17], [68, 8], [70, 26]], '#ffc93a');
        part([[50, 16], [80, 26], [80, 60], [50, 92], [20, 60], [20, 26]]); poly([[50, 24], [72, 31], [72, 58], [50, 82], [28, 58], [28, 31]]); g.fillStyle = recessFill; g.fill(); ball(51, 54, 14.5); break;
      }
      default:
        g.lineWidth = 2.4;
        for (const [rx, ry, rot, c] of [[47, 15, -22, '#9fb3ff'], [42, 12, 18, '#ffc6ee']]) { g.save(); g.translate(50, 50); g.rotate((rot * Math.PI) / 180); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.strokeStyle = c; g.stroke(); g.restore(); }
        part(burst(8, 44, 18, -90, 50, 50), '#f6f7ff'); poly(burst(8, 30, 14, -67.5, 50, 50)); g.fillStyle = 'rgba(200,210,255,0.45)'; g.fill();
        circ(50, 50, 17, 'rgba(255,255,255,0.6)'); ball(50, 50, 13.5);
    }
    g.restore();
  };

  const cache = {};
  // (Very Low: no moving parts)
  const still = () => !!(BL.App && BL.App.potato);
  // tier 0-7 (BL.RANKS), level 0-2 (I-III; Supersonic Legend has one); tier < 0 = Unranked
  RA.svg = (tier, lv) => (tier < 0 ? UNRANKED : emblem(Math.min(7, tier), tier >= 7 ? 0 : Math.max(0, Math.min(2, lv | 0)), still()));
  RA.url = function (tier, lv) {
    const k = (tier < 0 ? 'u' : tier + ':' + (tier >= 7 ? 0 : lv | 0)) + (still() ? 's' : '');
    return cache[k] || (cache[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(RA.svg(tier, lv)));
  };
  // Unranked: a dark plate with the ball's outline and a question mark
  const UNRANKED = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 108 108">'
    + '<path d="M50 9 L85 29 L85 69 L50 89 L15 69 L15 29 Z" fill="#000" fill-opacity="0.35" transform="translate(1.4 2.4)"/>'
    + '<path d="M50 9 L85 29 L85 69 L50 89 L15 69 L15 29 Z" fill="#232a38" stroke="#8892a4" stroke-width="3" stroke-dasharray="7 4.5" stroke-linejoin="round"/>'
    + '<circle cx="50" cy="49" r="20" fill="none" stroke="#5d6678" stroke-width="2.2" stroke-dasharray="3 3"/>'
    + '<text x="50" y="62" font-family="Arial, sans-serif" font-size="36" font-weight="900" text-anchor="middle" fill="#aab3c2">?</text></svg>';
})(window.BL);
