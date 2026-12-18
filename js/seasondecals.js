'use strict';
// Rocket League (fan remake) - Competitive Season Rewards (2026-12-01: "let's make each season have its own animated
// decal; bronze would be bronze colour and have the bronze icon floating around, and so on for every rank").
// How they're earned, like the real game: your Season Reward Level goes up a rank for every 10 Competitive wins at that
// rank or higher (in any Competitive playlist). When the season ends you get the reward for your level AND every level
// below it, and the level starts again for the next season. Each season has its own set: one animated decal per rank
// in that rank's colours, with the rank's emblem (js/rankart.js, our own art) floating across the car.
// Season rewards never come from drops, the shop, trade-ins or bot loadouts (item.sr).
(function (BL) {
  const U = BL.util, TAU = Math.PI * 2, M = BL.Models;
  const WEEK = 7 * 86400000, SEASON_WEEKS = 10;

  // ---------------------------------------------------------------------------- the seasons
  const SR = BL.SeasonRewards = {};
  const START = (BL.RELEASE && BL.RELEASE.start) || new Date(2026, 10, 18).getTime();
  // the season it is now (or at time t): { no, start, end }
  SR.season = function (t) {
    const now = t || Date.now(), no = Math.max(1, Math.floor((now - START) / (SEASON_WEEKS * WEEK)) + 1);
    const start = START + (no - 1) * SEASON_WEEKS * WEEK;
    return { no, start, end: start + SEASON_WEEKS * WEEK };
  };
  // every season has its own set (registered below for each season so far and the next one): the style goes round
  // (1 floating, 2 comets, 3 monogram, 4 floating again in a new layout...)
  SR.STYLES = ['float', 'comet', 'mono'];
  SR.style = (season) => SR.STYLES[(season - 1) % SR.STYLES.length];
  SR.rewardId = (season, tier) => 'decal_s' + season + 'r' + tier;
  SR.has = (season) => !!BL.ITEM_BY_ID[SR.rewardId(season, 0)];

  // this season's progress: { season, level (-1 none .. 7 Supersonic Legend), wins (towards the next level) }
  SR.state = function () {
    const S = BL.Save, p = S && S.p;
    if (!p) return { season: 1, level: -1, wins: 0 };
    if (!p.sr2) {
      // (from the old counter: its tier 0 was Bronze before any wins; now Bronze takes 10 wins like the rest)
      const old = p.seasonReward || { tier: 0, wins: 0 };
      p.sr2 = { season: SR.season().no, level: old.tier > 0 ? old.tier : -1, wins: old.wins || 0 };
    }
    return p.sr2;
  };
  // a Competitive win in a playlist where you're at rank `tier`: returns the new level's rank name when it goes up
  SR.onWin = function (tier) {
    const st = SR.state(), top = BL.RANKS.length - 1;
    if (st.level >= top || tier < st.level + 1) return null;
    st.wins++;
    if (st.wins < 10) return null;
    st.level++; st.wins = 0;
    return BL.RANKS[st.level].name;
  };
  // the season's over: hand out the rewards for the level reached and every one below, start the new season.
  // Returns what was handed out (once), or null
  SR.settle = function () {
    const S = BL.Save, st = SR.state(), now = SR.season();
    if (st.season >= now.no) return null;
    const got = [];
    if (SR.has(st.season)) for (let t = 0; t <= st.level; t++) { const id = SR.rewardId(st.season, t); if (BL.ITEM_BY_ID[id] && !S.owns(id)) { S.addItem(id); got.push(id); } }
    const done = { season: st.season, level: st.level, got };
    S.p.sr2 = { season: now.no, level: -1, wins: 0 };
    S.p.srLast = done;
    S.save();
    return done;
  };

  // ---------------------------------------------------------------------------- the Season 1 decals
  if (!M || !M.registerDecal) return;
  const D = M.registerDecal;
  // a layer that tiles both ways (the decal moves up, down and round: whatever runs off one edge comes back on the
  // other); its own flat background is painted first, outside the tiling, so the copies don't cover what wrapped
  const wrapCanvas = {};
  const tiled = (fn) => (g, W, H) => {
    const mx = Math.round(W * 0.3), my = Math.round(H * 0.3), key = W + 'x' + H;
    const B = wrapCanvas[key] || (wrapCanvas[key] = U.canvas(W + 2 * mx, H + 2 * my));
    B.g.setTransform(1, 0, 0, 1, 0, 0); B.g.globalAlpha = 1; B.g.globalCompositeOperation = 'source-over'; B.g.clearRect(0, 0, W + 2 * mx, H + 2 * my);
    B.g.save(); B.g.translate(mx, my); fn(B.g, W, H); B.g.restore();
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) g.drawImage(B.c, dx * W - mx, dy * H - my);
  };
  const hexA = (c, a) => U.hexA(c, a);
  const soft = (g, x, y, r, c0, c1, k) => { g.save(); g.translate(x, y); g.scale(k || 1.3, 1); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); };
  const sparkle = (g, x, y, s, c) => { g.fillStyle = c || '#ffffff'; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.22, y - s * 0.22); g.lineTo(x + s * 1.3, y); g.lineTo(x + s * 0.22, y + s * 0.22); g.lineTo(x, y + s); g.lineTo(x - s * 0.22, y + s * 0.22); g.lineTo(x - s * 1.3, y); g.lineTo(x - s * 0.22, y - s * 0.22); g.closePath(); g.fill(); };
  const KX = 1.3; // (a little wider than high: round on the sides of the car, not too wide on top)

  // per rank: [name, rarity, background, glow colour, emblems, smallest and largest emblem (share of the height)]
  const RANKS = [
    ['Bronze', 'common', '#6e3d1f', '#ff9a4a', 6, 0.2, 0.27],
    ['Silver', 'common', '#7c8898', '#e6efff', 6, 0.2, 0.28],
    ['Gold', 'uncommon', '#a87509', '#ffd23f', 7, 0.2, 0.29],
    ['Platinum', 'rare', '#16756a', '#5fffe6', 7, 0.2, 0.3],
    ['Diamond', 'veryrare', '#1b3f9e', '#6fb2ff', 8, 0.2, 0.3],
    ['Champion', 'import', '#3d1078', '#c77dff', 8, 0.21, 0.31],
    ['Grand Champion', 'exotic', '#5c0612', '#ff4d4d', 9, 0.21, 0.32],
    ['Supersonic Legend', 'blackmarket', '#c9cdef', '#ffffff', 9, 0.22, 0.33],
  ];
  // what each rank's background is made of (drawn in the tiled layer, under the emblems)
  function texture(g, W, H, tier, rnd) {
    const [, , bg, glow] = RANKS[tier];
    if (tier === 0) { // brushed copper
      for (let i = 0; i < 70; i++) { const y = rnd() * H, x = rnd() * W, l = W * (0.08 + rnd() * 0.25); g.fillStyle = rnd() < 0.5 ? 'rgba(255,190,140,0.08)' : 'rgba(40,15,0,0.1)'; g.fillRect(x - l / 2, y, l, Math.max(1, H * 0.004)); }
    } else if (tier === 1) { // steel: short diagonal sheens
      for (let i = 0; i < 18; i++) { const x = rnd() * W, y = rnd() * H, l = H * (0.12 + rnd() * 0.18); g.strokeStyle = 'rgba(255,255,255,' + (0.06 + rnd() * 0.08) + ')'; g.lineWidth = H * (0.01 + rnd() * 0.03); g.beginPath(); g.moveTo(x - l, y + l * 0.6); g.lineTo(x + l, y - l * 0.6); g.stroke(); }
    } else if (tier === 2) { // gold: faint suns
      for (let i = 0; i < 7; i++) { const x = rnd() * W, y = rnd() * H, r = H * (0.08 + rnd() * 0.08); g.fillStyle = 'rgba(255,230,140,0.12)'; for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a - 0.1) * r * KX * 2, y + Math.sin(a - 0.1) * r * 2); g.lineTo(x + Math.cos(a + 0.1) * r * KX * 2, y + Math.sin(a + 0.1) * r * 2); g.closePath(); g.fill(); } }
    } else if (tier === 3) { // platinum: crystal shards
      for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * H, h = H * (0.03 + rnd() * 0.06), w = h * 0.35, a = rnd() * TAU; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(200,255,248,' + (0.08 + rnd() * 0.1) + ')'; g.beginPath(); g.moveTo(0, -h); g.lineTo(w, 0); g.lineTo(0, h); g.lineTo(-w, 0); g.closePath(); g.fill(); g.restore(); }
    } else if (tier === 4) { // diamond: facets
      for (let i = 0; i < 40; i++) { const x = rnd() * W, y = rnd() * H, s = H * (0.04 + rnd() * 0.07); g.fillStyle = rnd() < 0.5 ? 'rgba(200,230,255,' + (0.05 + rnd() * 0.1) + ')' : 'rgba(0,10,40,0.12)'; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * KX * (0.5 + rnd()), y + s * rnd()); g.lineTo(x - s * KX * (0.5 + rnd()), y + s * (0.3 + rnd() * 0.7)); g.closePath(); g.fill(); }
    } else if (tier === 5) { // champion: purple haze and stars
      for (let i = 0; i < 9; i++) soft(g, rnd() * W, rnd() * H, H * (0.1 + rnd() * 0.12), hexA(i % 3 ? glow : '#ff6fd8', 0.2), hexA(glow, 0), 1.6);
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + rnd() * 0.5) + ')'; g.fillRect(rnd() * W, rnd() * H, 1.5, 1.5); }
    } else if (tier === 6) { // grand champion: embers and flame wisps
      for (let i = 0; i < 16; i++) { const x = rnd() * W, y = rnd() * H, h = H * (0.05 + rnd() * 0.07), w = h * 0.45; const gr = g.createLinearGradient(0, y + h, 0, y - h); gr.addColorStop(0, 'rgba(255,60,20,0.25)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, y + h); g.quadraticCurveTo(x - w, y - h * 0.2, x, y - h); g.quadraticCurveTo(x + w, y - h * 0.2, x + w, y + h); g.closePath(); g.fill(); }
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,' + (120 + Math.floor(rnd() * 120)) + ',40,' + (0.3 + rnd() * 0.5) + ')'; g.beginPath(); g.arc(rnd() * W, rnd() * H, Math.max(0.8, H * 0.004 * (0.5 + rnd())), 0, TAU); g.fill(); }
    } else { // supersonic legend: iridescent clouds, stars, orbit rings
      for (let i = 0; i < 12; i++) soft(g, rnd() * W, rnd() * H, H * (0.1 + rnd() * 0.14), ['rgba(255,150,230,0.3)', 'rgba(120,255,230,0.25)', 'rgba(150,160,255,0.3)'][i % 3], 'rgba(255,255,255,0)', 1.6);
      for (let i = 0; i < 6; i++) { const x = rnd() * W, y = rnd() * H, r = H * (0.06 + rnd() * 0.06); g.strokeStyle = 'rgba(140,150,255,0.35)'; g.lineWidth = Math.max(1, H * 0.004); g.beginPath(); g.ellipse(x, y, r * KX * 1.8, r * 0.6, -0.35, 0, TAU); g.stroke(); }
      for (let i = 0; i < 30; i++) sparkle(g, rnd() * W, rnd() * H, H * (0.006 + rnd() * 0.012), 'rgba(255,255,255,0.9)');
    }
    void bg;
  }
  // the emblems, spread out (each tries a few spots and takes the one furthest from the others)
  function spread(rnd, W, H, count, s0, s1) {
    const placed = [];
    for (let i = 0; i < count; i++) {
      const s = H * (s0 + (s1 - s0) * rnd());
      let best = null, bd = -1;
      for (let k = 0; k < 14; k++) {
        const x = rnd() * W, y = rnd() * H;
        let d = Infinity;
        for (const p of placed) for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) d = Math.min(d, Math.hypot((x - p.x + ox) / KX, y - p.y + oy) - p.s * 0.5);
        if (d > bd) { bd = d; best = { x, y, s }; }
      }
      placed.push(best);
    }
    return placed;
  }
  function seasonDecal(season, tier) {
    const [, , bg, glow, count, s0, s1] = RANKS[tier], style = SR.style(season);
    D('s' + season + 'r' + tier, (g, W, H) => {
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      tiled((tg) => {
        const rnd = U.rng(1000 * season + tier * 37 + 5);
        texture(tg, W, H, tier, rnd);
        const emblem = (p, tilt) => {
          // (gold and up: a glow behind each one)
          if (tier >= 2) soft(tg, p.x, p.y, p.s * 0.75, hexA(glow, tier >= 6 ? 0.55 : 0.35), hexA(glow, 0), KX);
          tg.save(); tg.translate(p.x, p.y); tg.rotate(tilt); tg.translate(-p.x, -p.y);
          BL.RankArt.draw(tg, tier, p.x, p.y, p.s, KX);
          tg.restore();
          if (tier >= 2 && rnd() < 0.6) sparkle(tg, p.x + p.s * KX * 0.45, p.y - p.s * 0.4, p.s * 0.08, '#ffffff');
        };
        if (style === 'comet') {
          // comets: speed lines, each emblem streaking towards the back of the car with its trail behind it (towards
          // the front)
          tg.fillStyle = hexA(glow, 0.12);
          for (let i = 0; i < 26; i++) { const y = rnd() * H, x = rnd() * W, l = W * (0.06 + rnd() * 0.16); tg.fillRect(x, y, l, Math.max(1, H * (0.003 + rnd() * 0.004))); }
          for (const p of spread(rnd, W, H, count - 1, s0, s1)) {
            const L = p.s * KX * (2 + rnd()), w = p.s * 0.34, gr = tg.createLinearGradient(p.x, 0, p.x + L, 0);
            gr.addColorStop(0, hexA(glow, tier >= 5 ? 0.75 : 0.55)); gr.addColorStop(1, hexA(glow, 0));
            tg.fillStyle = gr; tg.beginPath(); tg.moveTo(p.x, p.y - w); tg.quadraticCurveTo(p.x + L * 0.5, p.y - w * 0.45, p.x + L, p.y); tg.quadraticCurveTo(p.x + L * 0.5, p.y + w * 0.45, p.x, p.y + w); tg.closePath(); tg.fill();
            tg.fillStyle = 'rgba(255,255,255,0.35)'; tg.fillRect(p.x, p.y - w * 0.12, L * 0.55, w * 0.24);
            emblem(p, -0.12);
          }
        } else if (style === 'mono') {
          // monogram: neat staggered rows, little diamonds in between
          const rows = 4, ch = H / rows, cols = Math.max(3, Math.round(W / (ch * KX * 1.25))), cw = W / cols, s = ch * (0.74 + 0.01 * tier);
          tg.fillStyle = hexA(glow, 0.35);
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const x = (c + (r % 2 ? 0.5 : 0)) * cw, y = (r + 0.5) * ch;
            emblem({ x, y, s }, 0);
            const dx = x + cw * 0.5, dy = y + ch * 0.5, d = ch * 0.07; tg.beginPath(); tg.moveTo(dx, dy - d); tg.lineTo(dx + d * KX, dy); tg.lineTo(dx, dy + d); tg.lineTo(dx - d * KX, dy); tg.closePath(); tg.fill();
          }
        } else {
          for (const p of spread(rnd, W, H, count, s0, s1)) emblem(p, (rnd() - 0.5) * 0.5);
        }
      })(g, W, H);
    });
    if (M.MOVE2D) M.MOVE2D.add('s' + season + 'r' + tier);
    if (M.NOFINISH) M.NOFINISH.add('s' + season + 'r' + tier);
  }
  // how each style moves (x: + slides the pattern towards the back of the car; y: - drifts it up the sides)
  const MOVES = {
    // drifting up and a little back, bobbing; the top ranks quicker, Supersonic Legend's swirl gently too
    float: (t, k) => ({ x: k * (0.015 + 0.002 * t), y: -(0.035 + 0.006 * t), wave: 0.5 + 0.1 * t, swirl: t === 7 ? 0.35 : 0 }),
    // streaking back along the car, a slight wobble
    comet: (t, k) => ({ x: 0.07 + 0.01 * t, y: k * 0.004, wave: 0.25 }),
    // gliding diagonally, steady
    mono: (t, k) => ({ x: 0.025 + 0.003 * t, y: -k * (0.018 + 0.002 * t), wave: t >= 6 ? 0.2 : 0 }),
  };

  // each season's set, from Season 1 to the one after this (so one that starts while the game's open has its set)
  const push = (it) => { if (!BL.ITEM_BY_ID[it.id]) { BL.ITEMS.push(it); BL.ITEM_BY_ID[it.id] = it; } };
  SR.addSeason = function (sea) {
    if (SR.has(sea)) return;
    const style = SR.style(sea), k = Math.floor((sea - 1) / SR.STYLES.length) % 2 ? -1 : 1; // (every other time round: the other way)
    RANKS.forEach(([name, rarity], tier) => {
      seasonDecal(sea, tier);
      push({ id: SR.rewardId(sea, tier), cat: 'decal', name: 'Season ' + sea + ' ' + name, rarity, pattern: 's' + sea + 'r' + tier, animated: true,
        anim: tier >= 6 ? 'floatglow' : 'float', move: MOVES[style](tier, k), sr: { season: sea, tier } });
    });
  };
  for (let sea = 1; sea <= SR.season().no + 1; sea++) SR.addSeason(sea);
})(window.BL);
