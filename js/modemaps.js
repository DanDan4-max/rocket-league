'use strict';
// Rocket League (fan remake) - the extra modes' own arenas (2026-12-02, user: "make custom maps for hoops dropshot and
// rumble, add dropshot and hoops, and a custom map for survival"). Our own designs:
//   Skyline Court (Hoops)       a rooftop court above the city at dusk: a wooden court, a big D-shaped hoop on each
//                               back wall (rim and net only stop the ball, like the real game)
//   Shatter Station (Dropshot)  a platform in orbit: the floor is hexagonal panels, 70 a side. A charged ball cracks
//                               them, then breaks them; through a hole is a goal
//   Funfair (Rumble)            a carnival: striped big tops, a Ferris wheel, a carousel, bunting and balloons
//   Scrapyard Pit (Survival)    an octagonal pit in a junkyard: stacks of crushed cars, tyres, a crane, floodlights
// The modes' rules are the real game's (RocketSim): Hoops' arena size, hoop, ball and kickoff launch; Dropshot's
// panels, charge (25 / 110 m/s of hits), damage (coming down at 2.5 m/s or more, at most every 0.1 s) and goal.
// Runs on the server too (the Dropshot floor is the host's): no THREE at load.
(function (BL) {
  const U = BL.util, TAU = Math.PI * 2;
  const MM = BL.ModeMaps = {};
  const layer = (k, col, H, R, o) => Object.assign({ k, col, H, R, haze: 0.45 }, o);

  // ---------------------------------------------------------------------------- the arenas
  // Hoops (RocketSim): 59.3 x 71.6 m, 18.2 m high; the hoop's ellipse is 7.16 x 7.96 m round 30.78 m from the middle,
  // its rim 3.65 m up, a goal under 2.7 m; the ball 0.964 m; pads and spawns are RocketSim's (cm -> m)
  const HOOPS = {
    hw: 29.67, hl: 35.81, h: 18.2, cornerR: 9, cornerRound: 2.5, noGoals: true, ballR: 0.9638,
    hoop: { z: 30.78, rx: 7.16, rz: 7.96, rimH: 3.65, tube: 0.18, scoreY: 2.7 },
    launch: { delay: 0.265, v: 10 },
    pads: [[15.36, -10.24, 0], [-12.8, -23.04, 0], [0, -28.16, 0], [-15.36, -10.24, 0], [12.8, -23.04, 0], [-5.12, 5.12, 0], [-15.36, 10.24, 0], [15.36, 10.24, 0],
      [12.8, 23.04, 0], [0, 28.16, 0], [5.12, 5.12, 0], [5.12, -5.12, 0], [-5.12, -5.12, 0], [-12.8, 23.04, 0],
      [-21.76, 29.44, 1], [21.76, -29.44, 1], [-21.76, -29.44, 1], [-24.32, 0, 1], [24.32, 0, 1], [21.76, 29.44, 1]],
    kick: [[-15.36, -30.72], [15.36, -30.72], [-2.56, -28.16], [2.56, -28.16], [0, -32]],
    respawn: [[-19.2, -30.72], [-11.52, -30.72], [19.2, -30.72], [11.52, -30.72]],
  };
  // Dropshot: the panels are the real game's grid (rows of 13 down to 7, 7.66 m across, 6.64 m apart); the arena
  // round them is ours (our usual eight-sided stadium, wide enough for the widest row)
  const DROPSHOT = {
    hw: 50.5, hl: 48, h: 20.24, cornerR: 25.5, cornerRound: 3, noGoals: true, holes: true, ballR: 1.0026,
    launch: { delay: 0.26, v: 9.85 }, pads: [],
    kick: [[-18.67, -23.8], [18.67, -23.8], [-2.56, -35.76], [2.56, -35.76], [0, -40.88]],
    respawn: [[-21.76, -34.1], [-11.52, -31], [21.76, -34.1], [11.52, -31]],
  };
  // Survival: a smaller eight-sided pit, no goals; the ring starts at its corners
  const PIT = { hw: 36, hl: 36, h: 16, cornerR: 22, cornerRound: 3, noGoals: true, svR0: 46 };

  const MAPS = [
    {
      id: 'skycourt', name: 'Skyline Court', desc: 'A rooftop court above the city at dusk', modeOnly: 'hoops',
      sky: ['#2a2152', '#ff9466'], fog: '#a86a86', fogDensity: 0.0016,
      floor: { type: 'court', paint: 'court', a: '#c48a52', b: '#b57a43', line: 'rgba(255,255,255,0.92)', rough: 0.5, metal: 0.05 },
      wall: { alpha: 0.2, base: '#ffd6b8' },
      light: { sun: '#ffb47e', sunI: 1.05, sunDir: [-0.75, 0.42, 0.5], hemiSky: '#ffbcd0', hemiGround: '#4a3040', hemiI: 0.74 },
      stands: { color: '#2d2a40', crowd: ['#ffffff', '#ff8a65', '#2f7bff', '#ffd54f', '#7e57c2'] }, decor: null, time: 'dusk',
      backdrop: { top: '#1c1740', bottom: '#ff9c66', clouds: 0.32, cloudCol: '#ffc4a8', glow: ['#ff7a40', 0.36], sun: 320,
        layers: [layer('city', '#3b2d55', 440, 875, { seed: 701, dense: 0.85, tall: true, lights: 0.35, haze: 0.5 }), layer('city', '#241a3a', 300, 835, { seed: 702, dense: 0.75, lights: 0.7, haze: 0.25 })] },
      arena: HOOPS, noGround: true, groundCol: '#1b1524', // (a rooftop: the city's far below)
    },
    {
      id: 'shatter', name: 'Shatter Station', desc: 'A platform in orbit with a breakable floor', modeOnly: 'dropshot',
      sky: ['#02030c', '#141c40'], fog: '#060818', fogDensity: 0.0012,
      floor: { type: 'metal', paint: 'tiles', a: '#1c2130', b: '#232a3c', line: 'rgba(140,210,255,0.8)', glow: '#59c9ff', rough: 0.45, metal: 0.5 },
      wall: { alpha: 0.24, base: '#9fd8ff' },
      light: { sun: '#e8f0ff', sunI: 1.0, sunDir: [0.5, 0.85, -0.3], hemiSky: '#6a74c8', hemiGround: '#141428', hemiI: 0.62 },
      stands: { color: '#1a1d2c', crowd: ['#80d8ff', '#ffffff', '#b388ff', '#ff8a65'] }, decor: null, time: 'night',
      backdrop: { top: '#000006', bottom: '#0b1236', clouds: 0, stars: 1, nebula: 0.7, nebA: '#7a2a9a', nebB: '#1f5fb8', planet: [-0.55, 0.16, 0.62], planetCol: '#e0884a', planetSize: 0.3, layers: [] },
      arena: DROPSHOT, noGround: true, groundCol: '#05060d', // (in orbit: a dark deck)
    },
    {
      id: 'funfair', name: 'Funfair', desc: 'A carnival with big tops, rides and balloons', modeOnly: 'rumble',
      sky: ['#3d8be0', '#e9f4ff'], fog: '#cfe4f7', fogDensity: 0.0014,
      floor: { type: 'grass', paint: 'funfair', a: '#4c9a3a', b: '#438c33', line: 'rgba(255,250,235,0.92)' },
      wall: { alpha: 0.2, base: '#ffe9b0' },
      light: { sun: '#fff0d4', sunI: 1.15, sunDir: [0.4, 1, 0.35], hemiSky: '#d6eaff', hemiGround: '#3f5a2c', hemiI: 0.74 },
      stands: { color: '#7a2a3a', crowd: ['#ffffff', '#ff5252', '#ffd740', '#40c4ff', '#69f0ae'] }, decor: null, time: 'day',
      backdrop: { top: '#3a88e0', bottom: '#eaf5ff', clouds: 0.38, cloudScale: 2.2, sun: 420,
        layers: [layer('hills', '#9cc59a', 150, 870, { seed: 711, haze: 0.55 }), layer('woods', '#4f8a43', 70, 812, { seed: 712, haze: 0.3 })] },
    },
    {
      id: 'scrapyard', name: 'Scrapyard Pit', desc: 'A junkyard pit with stacks of crushed cars', modeOnly: 'survival',
      sky: ['#3b2a3a', '#e89a5c'], fog: '#8a6656', fogDensity: 0.0022,
      floor: { type: 'metal', paint: 'scrap', a: '#7a6c5a', b: '#6a5d4c', line: 'rgba(255,196,40,0.85)', rough: 0.8, metal: 0.2 },
      wall: { alpha: 0.18, base: '#ffd9a8' },
      light: { sun: '#ffb27a', sunI: 1.05, sunDir: [0.8, 0.35, -0.45], hemiSky: '#e8a6a0', hemiGround: '#3a2f26', hemiI: 0.72 },
      stands: { color: '#3a3330', crowd: ['#ffffff', '#ffb74d', '#90a4ae', '#e57373'] }, decor: null, time: 'dusk',
      backdrop: { top: '#2a1f36', bottom: '#f09a58', clouds: 0.3, cloudCol: '#ffb890', glow: ['#ff8040', 0.3], sun: 300,
        layers: [layer('hills', '#5a4a48', 120, 870, { seed: 721, haze: 0.5 }), layer('city', '#3a302e', 160, 840, { seed: 722, dense: 0.45, low: true, lights: 0.4, warm: true, haze: 0.3 })] },
      arena: PIT,
    },
  ];
  for (const m of MAPS) {
    Object.assign(m, { noVariant: true, ownScenery: true, themed: true, modeMap: true });
    BL.MAP_BY_ID[m.id] = m;
  }
  // the map each of these modes is always played on
  BL.MODE_MAPS = Object.assign(BL.MODE_MAPS || {}, { snowday: 'snowglobe', hoops: 'skycourt', dropshot: 'shatter', rumble: 'funfair', survival: 'scrapyard' });
  MM.has = (map) => !!(map && map.modeMap);

  // ---------------------------------------------------------------------------- Dropshot's panels
  // (Orange's side, +z; Blue's are the same turned round. The first row is cut off 1.27 m from the halfway line.)
  const DS = MM.DS = { W: 7.6643, R: 4.425, ROW: 6.6375, OFF: 1.2737, ROWS: 7, FIRST: 13, N: 70 };
  const TILES = [];
  {
    let z = DS.OFF;
    for (let r = 0, n = DS.FIRST; r < DS.ROWS; r++, n--) {
      const x0 = -(n * DS.W) / 2 + DS.W / 2;
      for (let j = 0; j < n; j++) TILES.push({ x: x0 + j * DS.W, z, row: r, col: j });
      z += DS.ROW;
    }
  }
  // neighbours: 7 for a charged ball, 19 for a supercharged one (RocketSim: within 1.2 and 2.4 panel widths)
  for (const t of TILES) {
    t.n1 = []; t.n2 = [];
    TILES.forEach((o, j) => { const d = Math.hypot(o.x - t.x, o.z - t.z); if (d < DS.W * 1.2) t.n1.push(j); if (d < DS.W * 2.4) t.n2.push(j); });
  }
  MM.TILES = TILES;
  const inHex = (dx, dz) => { const ax = Math.abs(dx), az = Math.abs(dz), a = DS.W / 2; return ax <= a && az <= DS.R - (ax * DS.R) / (2 * a); };
  // the panel at (x, z): { team, i } or null (the strip along the halfway line and the floor outside the grid)
  const _hit = { team: 0, i: 0 };
  MM.tileAt = function (x, z) {
    const team = z > 0 ? 1 : 0, lx = team ? x : -x, lz = team ? z : -z;
    if (lz < DS.OFF) return null;
    const rf = (lz - DS.OFF) / DS.ROW, r0 = Math.max(0, Math.floor(rf)), r1 = Math.min(DS.ROWS - 1, r0 + 1);
    let idx0 = 0;
    for (let r = 0; r < r0 && r < DS.ROWS; r++) idx0 += DS.FIRST - r;
    for (let r = r0, base = idx0; r <= r1 && r < DS.ROWS; base += DS.FIRST - r, r++) {
      const n = DS.FIRST - r, x0 = -(n * DS.W) / 2 + DS.W / 2, jc = Math.round((lx - x0) / DS.W);
      for (let j = jc - 1; j <= jc + 1; j++) {
        if (j < 0 || j >= n) continue;
        const t = TILES[base + j];
        if (inHex(lx - t.x, lz - t.z)) { _hit.team = team; _hit.i = base + j; return _hit; }
      }
    }
    return null;
  };
  const freshTiles = () => [new Uint8Array(DS.N), new Uint8Array(DS.N)];
  // a new Dropshot match / kickoff: every panel back (the real game restores the floor after each goal)
  MM.dsReset = function (g) {
    g.dsTiles = freshTiles(); g.dsBroken = 0; g.dsLast = -1;
    const A = BL.Physics.arena;
    // (only the flat floor opens up: a panel under the curve up to the wall keeps its curve)
    A.holeAt = (x, z) => { if (!g.dsBroken || BL.Physics.wall2d(x, z) > -A.floorR) return false; const h = MM.tileAt(x, z); return !!h && g.dsTiles[h.team][h.i] >= 2; };
    if (g.ball) g.ball.ds = { acc: 0, level: 1, dir: 0 };
    MM.dsVisual(g);
  };
  // the ball came down on the floor (host): break panels if it's charged for that side
  MM.dsFloorHit = function (g, hit) {
    const b = g.ball, ds = b.ds;
    if (!ds || !ds.dir || hit.v < 2.5 || g.time - g.dsLast < 0.1) return false;
    const h = MM.tileAt(hit.x, hit.z);
    if (!h || (h.team === 1) !== (ds.dir > 0)) return false;
    const T = g.dsTiles[h.team];
    if (T[h.i] >= 2) return false;
    const list = ds.level >= 3 ? TILES[h.i].n2 : ds.level === 2 ? TILES[h.i].n1 : [h.i];
    for (const j of list) if (T[j] < 2) { T[j]++; if (T[j] === 2) g.dsBroken++; }
    g.dsLast = g.time;
    const lvl = ds.level;
    ds.acc = 0; ds.level = 1; ds.dir = 0;
    MM.dsVisual(g, { team: h.team, i: h.i, level: lvl });
    return true;
  };
  // the floor and the ball's charge for a snapshot, and back
  MM.dsPack = (g) => (g.dsTiles ? g.dsTiles[0].join('') + g.dsTiles[1].join('') : '') + ':' + (g.ball.ds ? g.ball.ds.level + ',' + g.ball.ds.dir + ',' + Math.round(g.ball.ds.acc) : '');
  MM.dsUnpack = function (g, s) {
    if (!s || !g.dsTiles) return;
    const [t, b] = s.split(':');
    let changed = false, broken = 0;
    for (let k = 0; k < 2 * DS.N && k < t.length; k++) {
      const team = k < DS.N ? 0 : 1, i = k % DS.N, v = +t[k];
      if (g.dsTiles[team][i] !== v) { g.dsTiles[team][i] = v; changed = true; }
      if (v >= 2) broken++;
    }
    g.dsBroken = broken;
    if (b && g.ball.ds) { const [l, d, a] = b.split(',').map(Number); g.ball.ds.level = l; g.ball.ds.dir = d; g.ball.ds.acc = a; }
    if (changed) MM.dsVisual(g);
  };
  // where a bot wants to put the ball: on the other side's floor, at its weakest spot (a hole, else a cracked panel)
  MM.aim = function (g, team) {
    const A = BL.Physics.arena;
    if (A.hoop) return { x: 0, z: (team === 0 ? 1 : -1) * A.hoop.z };
    if (!g || !g.dsTiles) return null;
    const side = team === 0 ? 1 : 0, T = g.dsTiles[side], s = side ? 1 : -1;
    let best = -1, bv = 0;
    for (let i = 0; i < DS.N; i++) { const v = T[i] * 10 - TILES[i].row * 0.4; if (v > bv) { bv = v; best = i; } }
    const t = best >= 0 ? TILES[best] : TILES[DS.N - 10];
    return { x: s * t.x, z: s * t.z };
  };

  // ---------------------------------------------------------------------------- the floors (painted)
  MM.paint = function (kind, g, o) {
    const { T, A, X, Z, sx, sz, rnd, map } = o, f = map.floor, lw = Math.max(1.5, 0.17 * sx);
    const ex = A.hw - A.floorR - 0.6, ez = A.hl - A.floorR - 0.6;
    const outline = () => {
      const sum = A.hw + A.hl - A.cornerR - (A.floorR + 0.6) * Math.SQRT2, cx = sum - ez, cz = sum - ex;
      g.beginPath(); g.moveTo(X(-cx), Z(-ez)); g.lineTo(X(cx), Z(-ez)); g.lineTo(X(ex), Z(-cz)); g.lineTo(X(ex), Z(cz));
      g.lineTo(X(cx), Z(ez)); g.lineTo(X(-cx), Z(ez)); g.lineTo(X(-ex), Z(cz)); g.lineTo(X(-ex), Z(-cz)); g.closePath();
    };
    const words = (a, b, alpha) => {
      g.save(); g.translate(X(0), Z(0)); g.scale(sx / sz, 1);
      g.font = '900 ' + Math.round(2.1 * sz) + 'px "Russo One", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(255,255,255,' + (alpha || 0.3) + ')'; g.fillText(a, 0, -1.7 * sz); g.fillText(b, 0, 1.7 * sz); g.restore();
    };
    if (kind === 'court') {
      // boards of a sprung wooden court (long planks, joins staggered), then the court lines and each hoop's key
      g.fillStyle = f.a; g.fillRect(0, 0, T, T);
      const pw = 0.42;
      for (let x = -A.hw, i = 0; x < A.hw; x += pw, i++) {
        g.fillStyle = 'rgba(' + (i % 3 === 0 ? '90,50,20,0.08' : i % 3 === 1 ? '255,220,170,0.06' : '60,30,10,0.05') + ')';
        g.fillRect(X(x), 0, pw * sx + 0.5, T);
        let z = -A.hl + rnd() * 6;
        while (z < A.hl) { g.fillStyle = 'rgba(60,30,10,0.18)'; g.fillRect(X(x), Z(z), pw * sx, 1); z += 3 + rnd() * 5; }
      }
      for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(70,35,10,' + (0.03 + rnd() * 0.05) + ')'; const x = rnd() * T, y = rnd() * T; g.fillRect(x, y, 1 + rnd() * 2, 6 + rnd() * 30); }
      // the varnish catches the light in long soft bands
      const sh = g.createLinearGradient(0, 0, T, T); sh.addColorStop(0, 'rgba(255,240,220,0)'); sh.addColorStop(0.45, 'rgba(255,240,220,0.12)'); sh.addColorStop(0.55, 'rgba(255,240,220,0)'); sh.addColorStop(1, 'rgba(255,240,220,0.06)');
      g.fillStyle = sh; g.fillRect(0, 0, T, T);
      const H = A.hoop;
      // each end's painted key in the team's colour (the hoop's own shape on the floor) and a three-point arc
      for (const sd of [-1, 1]) {
        const col = BL.TEAM_MAIN[sd < 0 ? 0 : 1];
        g.save(); g.beginPath(); g.ellipse(X(0), Z(sd * H.z), H.rx * sx, H.rz * sz, 0, 0, TAU); g.clip();
        g.fillStyle = U.hexA(col, 0.55); g.fillRect(0, 0, T, T); g.restore();
        g.strokeStyle = f.line; g.lineWidth = lw;
        g.beginPath(); g.ellipse(X(0), Z(sd * H.z), H.rx * sx, H.rz * sz, 0, 0, TAU); g.stroke();
        g.beginPath(); g.ellipse(X(0), Z(sd * H.z), (H.rx + 9) * sx, (H.rz + 9) * sz, 0, sd > 0 ? Math.PI : 0, sd > 0 ? TAU : Math.PI); g.stroke();
        // a little team-coloured stripe all along the end line
        g.fillStyle = U.hexA(col, 0.4); g.fillRect(X(-ex), Math.min(Z(sd * ez), Z(sd * (ez - 1.2))), 2 * ex * sx, 1.2 * sz);
      }
      g.strokeStyle = f.line; g.lineWidth = lw; outline(); g.stroke();
      g.beginPath(); g.moveTo(X(-ex), Z(0)); g.lineTo(X(ex), Z(0)); g.stroke();
      g.beginPath(); g.ellipse(X(0), Z(0), 6 * sx, 6 * sz, 0, 0, TAU); g.stroke();
      g.fillStyle = 'rgba(255,140,60,0.5)'; g.beginPath(); g.ellipse(X(0), Z(0), 2.2 * sx, 2.2 * sz, 0, 0, TAU); g.fill();
      words('SKYLINE', 'COURT', 0.22);
    } else if (kind === 'tiles') {
      // under the panels: dark plating with a glowing seam down the middle (the panels themselves are meshes)
      g.fillStyle = f.a; g.fillRect(0, 0, T, T);
      for (let x = -A.hw; x < A.hw; x += 4) for (let z = -A.hl; z < A.hl; z += 4) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.12)'; g.fillRect(X(x) + 1, Z(z + 4) + 1, 4 * sx - 2, 4 * sz - 2); }
      g.shadowColor = f.glow; g.shadowBlur = 12; g.strokeStyle = f.line; g.lineWidth = lw * 1.4;
      g.beginPath(); g.moveTo(X(-ex), Z(0)); g.lineTo(X(ex), Z(0)); g.stroke();
      outline(); g.stroke(); g.shadowBlur = 0;
    } else if (kind === 'funfair') {
      // grass mown in wide stripes with a red-and-white circus ring in the middle, star bursts at each end
      for (let z = -A.hl, i = 0; z < A.hl; z += 5.12, i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.1)'; g.fillRect(0, Z(z + 5.12), T, 5.12 * sz + 1); }
      for (let i = 0; i < T * 5; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)'; g.fillRect(rnd() * T, rnd() * T, 1.5, 3); }
      const ring = 11;
      for (let k = 0; k < 24; k++) {
        g.fillStyle = k % 2 ? 'rgba(235,45,45,0.85)' : 'rgba(255,250,240,0.9)';
        g.beginPath(); g.moveTo(X(0), Z(0));
        g.ellipse(X(0), Z(0), ring * sx, ring * sz, 0, (k / 24) * TAU, ((k + 1) / 24) * TAU); g.closePath(); g.fill();
      }
      g.fillStyle = f.a; g.beginPath(); g.ellipse(X(0), Z(0), (ring - 1.6) * sx, (ring - 1.6) * sz, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,214,64,0.9)'; g.beginPath(); g.ellipse(X(0), Z(0), (ring - 1.6) * sx, (ring - 1.6) * sz, 0, 0, TAU); g.lineWidth = lw; g.strokeStyle = 'rgba(255,214,64,0.9)'; g.stroke();
      for (const sd of [-1, 1]) {
        const cz = sd * A.hl * 0.55, col = BL.TEAM_MAIN[sd < 0 ? 0 : 1];
        g.fillStyle = U.hexA(col, 0.45);
        g.beginPath();
        for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU - Math.PI / 2, r = k % 2 ? 2.6 : 6; g.lineTo(X(Math.cos(a) * r), Z(cz + Math.sin(a) * r)); }
        g.closePath(); g.fill();
      }
      g.strokeStyle = f.line; g.lineWidth = lw; outline(); g.stroke();
      g.beginPath(); g.moveTo(X(-ex), Z(0)); g.lineTo(X(-ring), Z(0)); g.moveTo(X(ring), Z(0)); g.lineTo(X(ex), Z(0)); g.stroke();
      for (const sd of [-1, 1]) { const gz = sd * ez, bw = A.goalHW + 6, bd = 9 * A.sz; g.strokeRect(X(-bw), Math.min(Z(gz), Z(gz - sd * bd)), 2 * bw * sx, bd * sz); }
      words('FUN', 'FAIR', 0.35);
    } else if (kind === 'scrap') {
      // rusty steel plates bolted together, oil stains, tyre marks, hazard stripes round the edge
      for (let x = -A.hw, i = 0; x < A.hw; x += 6, i++) for (let z = -A.hl, k = 0; z < A.hl; z += 6, k++) {
        g.fillStyle = 'rgba(' + (150 + ((i * 7 + k * 13) % 50)) + ',' + (90 + ((i * 5 + k * 3) % 40)) + ',55,' + (0.14 + ((i + k) % 3) * 0.06) + ')';
        g.fillRect(X(x) + 1, Z(z + 6) + 1, 6 * sx - 2, 6 * sz - 2);
        g.fillStyle = 'rgba(30,25,20,0.5)'; for (const [bx, bz] of [[0.4, 0.4], [5.6, 0.4], [0.4, 5.6], [5.6, 5.6]]) g.fillRect(X(x + bx) - 1.5, Z(z + bz) - 1.5, 3, 3);
      }
      for (let i = 0; i < 40; i++) { const x = rnd() * T, y = rnd() * T, r = T * (0.01 + rnd() * 0.035); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(10,8,6,0.45)'); gr.addColorStop(1, 'rgba(10,8,6,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      g.strokeStyle = 'rgba(15,12,10,0.25)'; g.lineWidth = 0.35 * sx;
      for (let k = 0; k < 18; k++) { let x = (rnd() - 0.5) * 2 * A.hw * 0.8, z = (rnd() - 0.5) * 2 * A.hl * 0.8, a = rnd() * TAU; g.beginPath(); g.moveTo(X(x), Z(z)); for (let s = 0; s < 20; s++) { a += (rnd() - 0.5) * 0.5; x += Math.cos(a) * 1.2; z += Math.sin(a) * 1.2; g.lineTo(X(x), Z(z)); } g.stroke(); }
      // the hazard band along the walls
      g.save(); outline(); g.lineWidth = 1.6 * sx; g.strokeStyle = 'rgba(255,196,40,0.85)'; g.stroke();
      g.setLineDash([1.6 * sx, 1.6 * sx]); g.strokeStyle = 'rgba(25,20,15,0.85)'; g.stroke(); g.restore();
      g.strokeStyle = f.line; g.lineWidth = lw; g.beginPath(); g.ellipse(X(0), Z(0), 8 * sx, 8 * sz, 0, 0, TAU); g.stroke();
      words('SCRAP', 'PIT', 0.25);
    }
  };

  // ---------------------------------------------------------------------------- the scenery (client only)
  // (built once with the arena; everything that moves is in H.anim; Very Low gets fewer, simpler pieces)
  MM.build = function (root, H, map, A, low, o) {
    const T3 = THREE, V3 = T3.Vector3;
    const lit = (c, x) => new T3.MeshStandardMaterial(Object.assign({ color: new T3.Color(c), roughness: 0.7, metalness: 0.1 }, x || {}));
    const flat = (c, x) => new T3.MeshBasicMaterial(Object.assign({ color: new T3.Color(c) }, x || {}));
    const merge = (parts, mat) => { const m = new T3.Mesh(T3.BufferGeometryUtils.mergeBufferGeometries(parts), mat); root.add(m); return m; };
    const RC = Math.hypot(A.hw + o.ST.d1, A.hl + o.ST.d1) + 6; // (outside the stands)
    const rnd = U.rng(U.hash(map.id + ':scenery'));
    if (map.id === 'skycourt') buildHoops(root, H, A, low, lit, flat, merge);
    if (map.id === 'shatter') buildDropshot(root, H, A, low, lit, flat);
    if (map.id === 'funfair') buildFunfair(root, H, A, low, lit, flat, merge, RC, rnd);
    if (map.id === 'scrapyard') buildScrap(root, H, A, low, lit, flat, merge, RC, rnd);
    if (map.id === 'skycourt' && !low) buildRooftops(root, H, A, lit, flat, merge, RC, rnd);
    void V3;
  };

  // ---- Hoops: the two hoops (rim, net, backboard), as goals so they flash on a goal
  function buildHoops(root, H, A, low, lit, flat, merge) {
    const T3 = THREE, HP = A.hoop;
    H.goals = [];
    for (const team of [0, 1]) {
      const s = team === 0 ? -1 : 1, col = BL.TEAM_MAIN[team];
      const g = new T3.Group();
      // the ellipse in front of the back wall: from where it meets the wall, round the front, back to the wall
      const tMax = Math.asin(Math.min(1, (A.hl - HP.z) / HP.rz)), N = low ? 28 : 56, pts = [];
      for (let i = 0; i <= N; i++) {
        const t = tMax - (i / N) * (Math.PI + 2 * tMax) + Math.PI * 2; // (round the field side)
        pts.push(new T3.Vector3(HP.rx * Math.cos(t), HP.rimH, s * (HP.z + HP.rz * Math.sin(t))));
      }
      // keep only the part in front of the wall
      const arc = pts.filter((p) => Math.abs(p.z) <= A.hl + 0.01);
      const curve = new T3.CatmullRomCurve3(arc);
      const rimMat = flat(col);
      g.add(new T3.Mesh(new T3.TubeGeometry(curve, low ? 40 : 90, HP.tube, low ? 6 : 10, false), rimMat));
      // the net: from the rim all the way down to the floor, straight down round the hoop's outline (the same wall the
      // ball meets in the physics; cars drive through it, like the real game), drawn in from the rim a little at first
      const net = [], uv = [], idx = [], rows = low ? 5 : 8;
      for (let i = 0; i < arc.length; i++) for (let r = 0; r <= rows; r++) {
        const k = r / rows, sh = 1 - 0.06 * Math.sin(k * Math.PI), p = arc[i], lz = Math.abs(p.z) - HP.z;
        net.push(p.x * sh, HP.rimH * (1 - k) + 0.02, s * (HP.z + lz * sh));
        uv.push(i / 3, k * 5);
      }
      for (let i = 0; i < arc.length - 1; i++) for (let r = 0; r < rows; r++) { const a = i * (rows + 1) + r, b = a + rows + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const ng = new T3.BufferGeometry();
      ng.setAttribute('position', new T3.Float32BufferAttribute(net, 3)); ng.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); ng.setIndex(idx);
      const nc = document.createElement('canvas'); nc.width = nc.height = 64; const x = nc.getContext('2d');
      x.strokeStyle = '#ffffff'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); x.stroke();
      const nt = new T3.CanvasTexture(nc); nt.wrapS = nt.wrapT = T3.RepeatWrapping; H.disposables.push(nt);
      g.add(new T3.Mesh(ng, flat('#ffffff', { map: nt, transparent: true, opacity: 0.5, side: T3.DoubleSide, depthWrite: false })));
      // the backboard on the wall above the rim: a glowing team-coloured panel in a dark frame
      const bw = HP.rx * 1.5, bh = 4.2, by = HP.rimH + 2.6;
      const frame = new T3.Mesh(new T3.BoxGeometry(bw + 0.6, bh + 0.6, 0.25), lit('#20232c', { roughness: 0.4, metalness: 0.6 }));
      frame.position.set(0, by, s * (A.hl - 0.2)); g.add(frame);
      const glowPanel = new T3.Mesh(new T3.PlaneGeometry(bw, bh), new T3.MeshBasicMaterial({ color: new T3.Color(col), transparent: true, opacity: 0.35, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide }));
      glowPanel.position.set(0, by, s * (A.hl - 0.36)); g.add(glowPanel);
      // the target square over the hoop
      const sq = new T3.Mesh(new T3.PlaneGeometry(bw * 0.4, bh * 0.45), flat('#ffffff', { transparent: true, opacity: 0.55, side: T3.DoubleSide }));
      sq.position.set(0, by - 0.4, s * (A.hl - 0.38)); g.add(sq);
      root.add(g);
      H.goals.push({ group: g, frameMat: rimMat, glowPanel, base: new T3.Color(col), flash: 0 });
    }
  }

  // ---- the city round the rooftop: a few tall towers close by with lit windows, a water tower, string lights
  function buildRooftops(root, H, A, lit, flat, merge, RC, rnd) {
    const T3 = THREE, parts = [], tops = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + rnd() * 0.3, r = RC + 60 + rnd() * 70, w = 18 + rnd() * 18, h = 60 + rnd() * 110;
      const b = new T3.BoxGeometry(w, h, w * (0.7 + rnd() * 0.6)); b.translate(Math.cos(a) * r, h / 2 - 30, Math.sin(a) * r); parts.push(b);
      if (rnd() < 0.5) { const t = new T3.CylinderGeometry(0.4, 0.4, 10, 5); t.translate(Math.cos(a) * r, h - 30 + 5, Math.sin(a) * r); tops.push(t); }
    }
    const wc = document.createElement('canvas'); wc.width = 64; wc.height = 128; const x = wc.getContext('2d');
    x.fillStyle = '#231c30'; x.fillRect(0, 0, 64, 128);
    for (let yy = 6; yy < 128; yy += 12) for (let xx = 6; xx < 64; xx += 12) { x.fillStyle = rnd() < 0.22 ? 'rgba(255,190,110,' + (0.35 + rnd() * 0.4) + ')' : 'rgba(40,32,56,1)'; x.fillRect(xx, yy, 6, 7); }
    const wt = new T3.CanvasTexture(wc); wt.wrapS = wt.wrapT = T3.RepeatWrapping; wt.repeat.set(2, 3); wt.encoding = T3.sRGBEncoding; H.disposables.push(wt);
    merge(parts, new T3.MeshBasicMaterial({ map: wt, fog: true }));
    if (tops.length) merge(tops, flat('#ff4060'));
  }

  // ---- Dropshot: the panels (one instanced mesh each for panels and holes) and the glow under the floor
  function hexGeo(r, a, y) {
    const T3 = THREE, s = new T3.Shape();
    const v = [[0, -r], [a, -r / 2], [a, r / 2], [0, r], [-a, r / 2], [-a, -r / 2]];
    s.moveTo(v[0][0], v[0][1]); for (let i = 1; i < 6; i++) s.lineTo(v[i][0], v[i][1]); s.closePath();
    const g = new T3.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * a) + 0.5, p.getZ(i) / (2 * r) + 0.5);
    return g;
  }
  function tileTexture(hole) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const hexPath = (k) => { x.beginPath(); const r = 64 * k, a = 64 * k * 0.866; const v = [[0, -r], [a, -r / 2], [a, r / 2], [0, r], [-a, r / 2], [-a, -r / 2]]; v.forEach(([px, py], i) => (i ? x.lineTo(64 + px, 64 + py) : x.moveTo(64 + px, 64 + py))); x.closePath(); };
    if (hole) {
      const gr = x.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, '#000000'); gr.addColorStop(0.7, '#05030a'); gr.addColorStop(1, '#ff9a40');
      x.fillStyle = gr; hexPath(1); x.fill();
      x.strokeStyle = '#ffd080'; x.lineWidth = 5; hexPath(0.97); x.stroke();
    } else {
      x.fillStyle = '#5a5a5a'; hexPath(1); x.fill();
      const gr = x.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0.2)');
      x.fillStyle = gr; hexPath(0.9); x.fill();
      x.strokeStyle = '#ffffff'; x.lineWidth = 6; hexPath(0.94); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 2; hexPath(0.6); x.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  function buildDropshot(root, H, A, low, lit, flat) {
    const T3 = THREE, gap = 0.12;
    const tTex = tileTexture(false), hTex = tileTexture(true); H.disposables.push(tTex, hTex);
    const tiles = new T3.InstancedMesh(hexGeo(DS.R - gap, DS.W / 2 - gap, 0.02), new T3.MeshBasicMaterial({ map: tTex, fog: true }), 2 * DS.N);
    const holes = new T3.InstancedMesh(hexGeo(DS.R - gap * 0.5, DS.W / 2 - gap * 0.5, 0.025), new T3.MeshBasicMaterial({ map: hTex, fog: true }), 2 * DS.N);
    tiles.frustumCulled = holes.frustumCulled = false;
    root.add(tiles); root.add(holes);
    H.ds = { tiles, holes, m: new T3.Matrix4(), c: new T3.Color(), flash: new Float32Array(2 * DS.N) };
    // the first row is cut off at the halfway strip: its panels are squashed toward their outer half
    MM.dsPaint(H, null);
    // the halfway strip: a glowing seam
    const seam = new T3.Mesh(new T3.PlaneGeometry(2 * A.hw, DS.OFF * 2), flat('#59c9ff', { transparent: true, opacity: 0.18, blending: T3.AdditiveBlending, depthWrite: false }));
    seam.rotation.x = -Math.PI / 2; seam.position.y = 0.03; root.add(seam);
    // flashing panels after a hit fade back
    H.anim.push((dt) => {
      const D = H.ds; let any = false;
      for (let k = 0; k < D.flash.length; k++) if (D.flash[k] > 0) { D.flash[k] = Math.max(0, D.flash[k] - dt * 1.6); any = true; }
      if (any || D.dirty) { MM.dsPaint(H, D.state); D.dirty = false; }
    });
  }
  // draw the floor: each panel in its team's colour (brighter when cracked), the broken ones as holes
  MM.dsPaint = function (H, state) {
    const D = H && H.ds;
    if (!D) return;
    const m = D.m, c = D.c, T3 = THREE;
    const sq = new T3.Vector3(), q = new T3.Quaternion(), p = new T3.Vector3();
    for (let team = 0; team < 2; team++) {
      const s = team ? 1 : -1, base = new T3.Color(BL.TEAM_MAIN[team]);
      for (let i = 0; i < DS.N; i++) {
        const t = TILES[i], k = team * DS.N + i, v = state ? state[team][i] : 0;
        // (row 0 is cut at the strip: only its outer half is a panel, so it's drawn half as long, moved out)
        const zc = t.row === 0 ? DS.OFF + DS.R / 2 : t.z, kz = t.row === 0 ? 0.5 : 1;
        p.set(s * t.x, 0, s * zc); sq.set(1, 1, kz);
        q.setFromAxisAngle(new T3.Vector3(0, 1, 0), team ? 0 : Math.PI);
        m.compose(p, q, v >= 2 ? sq.set(0, 0, 0) : sq); D.tiles.setMatrixAt(k, m);
        m.compose(p, q, v >= 2 ? sq.set(1, 1, kz) : sq.set(0, 0, 0)); D.holes.setMatrixAt(k, m);
        const fl = D.flash[k];
        c.copy(base).multiplyScalar(v === 1 ? 1.25 : 0.55).lerp(new T3.Color('#ffffff'), Math.min(0.85, fl));
        D.tiles.setColorAt(k, c);
      }
    }
    D.tiles.instanceMatrix.needsUpdate = true; D.holes.instanceMatrix.needsUpdate = true;
    if (D.tiles.instanceColor) D.tiles.instanceColor.needsUpdate = true;
    D.state = state;
  };
  // after the floor changed: repaint, flash what was hit
  MM.dsVisual = function (g, hit) {
    const H = g.arena;
    if (!H || !H.ds) return;
    if (hit) {
      const list = hit.level >= 3 ? TILES[hit.i].n2 : hit.level === 2 ? TILES[hit.i].n1 : [hit.i];
      for (const j of list) H.ds.flash[hit.team * DS.N + j] = 1;
    }
    H.ds.state = g.dsTiles; H.ds.dirty = true;
    if (!hit) MM.dsPaint(H, g.dsTiles);
  };
  // the ball's look: its team's colour once a team has it, glowing more as it charges
  MM.dsBallLook = function (g, dt) {
    const b = g.ball, mesh = g.ballMesh;
    if (!b || !b.ds || !mesh) return;
    if (!g.dsGlow) {
      const T3 = THREE;
      g.dsGlow = new T3.Mesh(new T3.SphereGeometry(b.r * 1.18, 20, 14), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T3.AdditiveBlending, depthWrite: false }));
      mesh.add(g.dsGlow);
    }
    const ds = b.ds, col = ds.dir ? BL.TEAM_MAIN[ds.dir > 0 ? 0 : 1] : '#ffffff';
    g.dsT = (g.dsT || 0) + dt;
    const pulse = 0.5 + 0.5 * Math.sin(g.dsT * (ds.level >= 3 ? 14 : 7));
    g.dsGlow.material.color.set(col);
    g.dsGlow.material.opacity = !ds.dir ? 0.05 : ds.level >= 3 ? 0.55 + 0.3 * pulse : ds.level === 2 ? 0.35 + 0.15 * pulse : 0.18;
    g.dsGlow.scale.setScalar(ds.level >= 3 ? 1.12 + 0.06 * pulse : ds.level === 2 ? 1.05 : 1);
  };

  // ---- Funfair: big tops, a Ferris wheel, a carousel, bunting and balloons
  function buildFunfair(root, H, A, low, lit, flat, merge, RC, rnd) {
    const T3 = THREE;
    // striped big tops round the stadium
    const stripe = (a, b) => { const c = document.createElement('canvas'); c.width = 64; c.height = 8; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(i * 8, 0, 8, 8); } const t = new T3.CanvasTexture(c); t.wrapS = T3.RepeatWrapping; t.encoding = T3.sRGBEncoding; H.disposables.push(t); return t; };
    const tents = low ? 4 : 7;
    const tentMats = [lit('#ffffff', { map: stripe('#e53935', '#fff6e8') }), lit('#ffffff', { map: stripe('#1e63d6', '#fff6e8') }), lit('#ffffff', { map: stripe('#ffb300', '#c62828') })];
    // (merged: one draw per stripe colour, one for the flags)
    const byMat = [[], [], []], flags = [];
    for (let i = 0; i < tents; i++) {
      const a = (i / tents) * TAU + 0.3, r = RC + 26 + rnd() * 18, R = 20 + rnd() * 8, hgt = 20 + rnd() * 8, x = Math.cos(a) * r, z = Math.sin(a) * r;
      const wall = new T3.CylinderGeometry(R, R, hgt * 0.45, low ? 12 : 24, 1, true); wall.translate(x, hgt * 0.225 - 0.5, z); byMat[i % 3].push(wall);
      const roof = new T3.ConeGeometry(R * 1.08, hgt * 0.7, low ? 12 : 24); roof.translate(x, hgt * 0.8 - 0.5, z); byMat[i % 3].push(roof);
      const flag = new T3.ConeGeometry(0.9, 2.4, 4); flag.translate(x, hgt * 1.2, z); flags.push(flag);
    }
    byMat.forEach((list, k) => { if (list.length) merge(list, tentMats[k]); });
    merge(flags, flat('#ffd740'));
    // the Ferris wheel, turning
    const fw = new T3.Group(), WR = 40, wheelMat = lit('#f5f5f5', { metalness: 0.4, roughness: 0.4 });
    const spokes = [new T3.TorusGeometry(WR, 0.5, 6, low ? 32 : 64), new T3.TorusGeometry(WR * 0.94, 0.5, 6, low ? 32 : 64)];
    for (let k = 0; k < 16; k++) { const s = new T3.CylinderGeometry(0.18, 0.18, WR * 2, 4); s.rotateZ((k / 16) * Math.PI); spokes.push(s); }
    fw.add(new T3.Mesh(T3.BufferGeometryUtils.mergeBufferGeometries(spokes), wheelMat));
    const cabCols = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa', '#fb8c00'];
    const cabs = new T3.InstancedMesh(new T3.BoxGeometry(4, 3.6, 4), lit('#ffffff'), 16);
    for (let k = 0; k < 16; k++) cabs.setColorAt(k, new T3.Color(cabCols[k % 6]));
    cabs.frustumCulled = false; fw.add(cabs);
    const _m = new T3.Matrix4(), _p = new T3.Vector3(), _q = new T3.Quaternion(), _s = new T3.Vector3(1, 1, 1), _z = new T3.Vector3(0, 0, 1);
    const legs = [];
    for (const sx of [-1, 1]) { const l = new T3.CylinderGeometry(0.6, 0.9, WR + 6, 6); l.rotateZ(sx * 0.35); l.translate(sx * 5, (WR + 6) / 2 - 3, 0); legs.push(l); }
    const wa = 2.2, wr = RC + 50;
    const fwRoot = new T3.Group(); fwRoot.position.set(Math.cos(wa) * wr, 0, Math.sin(wa) * wr); fwRoot.lookAt(0, 0, 0);
    fw.position.y = WR + 4; fwRoot.add(fw);
    const legMesh = new T3.Mesh(T3.BufferGeometryUtils.mergeBufferGeometries(legs), wheelMat); fwRoot.add(legMesh);
    root.add(fwRoot); H.live.push(fwRoot, fw);
    // lights round the wheel (one draw)
    if (!low) {
      const lp = [];
      for (let k = 0; k < 64; k++) { const a = (k / 64) * TAU; lp.push(Math.cos(a) * WR, Math.sin(a) * WR, 0); }
      const lg = new T3.BufferGeometry(); lg.setAttribute('position', new T3.Float32BufferAttribute(lp, 3));
      fw.add(new T3.Points(lg, new T3.PointsMaterial({ color: 0xffe08a, size: 1.4, sizeAttenuation: true })));
    }
    // a carousel with a striped canopy, turning
    const car = new T3.Group();
    const base = new T3.Mesh(new T3.CylinderGeometry(9, 9, 1, low ? 16 : 32), lit('#c62828')); car.add(base);
    const canopy = new T3.Mesh(new T3.ConeGeometry(10, 4, low ? 16 : 32), tentMats[2]); canopy.position.y = 7.5; car.add(canopy);
    const pole = new T3.Mesh(new T3.CylinderGeometry(0.8, 0.8, 7, 8), lit('#ffd54f', { metalness: 0.6, roughness: 0.3 })); pole.position.y = 3.5; car.add(pole);
    const horses = new T3.InstancedMesh(new T3.BoxGeometry(0.8, 1.4, 2.2), lit('#ffffff'), 8);
    for (let k = 0; k < 8; k++) horses.setColorAt(k, new T3.Color(cabCols[k % 6]));
    horses.frustumCulled = false; car.add(horses);
    const _y = new T3.Vector3(0, 1, 0);
    const ca = -0.9, cr = RC + 20;
    car.position.set(Math.cos(ca) * cr, 0, Math.sin(ca) * cr);
    root.add(car); H.live.push(car);
    // bunting along the top of the stands (one draw) and balloons drifting up (one draw)
    const bunt = [], bc = [], cols = ['#e53935', '#fdd835', '#1e88e5', '#43a047', '#ffffff'].map((h) => new T3.Color(h));
    const ring = (r, y, n) => { for (let k = 0; k < n; k++) { const a = (k / n) * TAU, a2 = ((k + 0.5) / n) * TAU; const x0 = Math.cos(a) * r, z0 = Math.sin(a) * r * (A.hl / A.hw), x1 = Math.cos(a2) * r, z1 = Math.sin(a2) * r * (A.hl / A.hw); const c = cols[k % cols.length];
      bunt.push(x0, y, z0, x1, y, z1, (x0 + x1) / 2, y - 1.6, (z0 + z1) / 2); for (let v = 0; v < 3; v++) bc.push(c.r, c.g, c.b); } };
    ring(A.hw + 14, 13.5, low ? 60 : 120); // (along the top of the stands)
    const bg = new T3.BufferGeometry(); bg.setAttribute('position', new T3.Float32BufferAttribute(bunt, 3)); bg.setAttribute('color', new T3.Float32BufferAttribute(bc, 3));
    root.add(new T3.Mesh(bg, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.DoubleSide })));
    const NB = low ? 30 : 80, bp = [], bcol = [], seeds = [];
    for (let k = 0; k < NB; k++) { const a = rnd() * TAU, r = RC + rnd() * 60; bp.push(Math.cos(a) * r, rnd() * 80, Math.sin(a) * r); const c = cols[k % 4]; bcol.push(c.r, c.g, c.b); seeds.push(0.6 + rnd() * 0.8); }
    const balG = new T3.BufferGeometry(); balG.setAttribute('position', new T3.Float32BufferAttribute(bp, 3)); balG.setAttribute('color', new T3.Float32BufferAttribute(bcol, 3));
    // (round balloons with a shine: a little sprite, not square points)
    const bcv = document.createElement('canvas'); bcv.width = bcv.height = 32; const bx = bcv.getContext('2d');
    bx.fillStyle = '#ffffff'; bx.beginPath(); bx.ellipse(16, 14, 11, 13, 0, 0, TAU); bx.fill(); bx.beginPath(); bx.moveTo(14, 27); bx.lineTo(18, 27); bx.lineTo(16, 31); bx.fill();
    bx.fillStyle = 'rgba(0,0,0,0.25)'; bx.beginPath(); bx.ellipse(19, 17, 7, 9, 0, 0, TAU); bx.fill(); bx.fillStyle = 'rgba(255,255,255,0.9)'; bx.beginPath(); bx.ellipse(12, 9, 3, 4, -0.5, 0, TAU); bx.fill();
    const btx = new T3.CanvasTexture(bcv); H.disposables.push(btx);
    const balloons = new T3.Points(balG, new T3.PointsMaterial({ size: 4.5, vertexColors: true, sizeAttenuation: true, map: btx, alphaTest: 0.5, transparent: false }));
    root.add(balloons);
    H.anim.push((dt) => {
      fw.rotation.z += dt * 0.08;
      // (the cabins hang level as the wheel turns)
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + fw.rotation.z; _p.set(Math.cos(a) * WR, Math.sin(a) * WR - 2.2, 0); _q.setFromAxisAngle(_z, -fw.rotation.z); cabs.setMatrixAt(i, _m.compose(_p, _q, _s)); }
      cabs.instanceMatrix.needsUpdate = true;
      car.rotation.y += dt * 0.35;
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; _p.set(Math.cos(a) * 6.5, 2.2 + Math.sin(car.rotation.y * 3 + k * 1.7) * 0.6, Math.sin(a) * 6.5); _q.setFromAxisAngle(_y, -a); horses.setMatrixAt(k, _m.compose(_p, _q, _s)); }
      horses.instanceMatrix.needsUpdate = true;
      const p = balG.attributes.position;
      for (let k = 0; k < NB; k++) { let y = p.getY(k) + dt * 2.2 * seeds[k]; if (y > 90) y = 0; p.setY(k, y); }
      p.needsUpdate = true;
    });
  }
  // ---- Scrapyard: stacks of crushed cars, tyre piles, a crane with a magnet, floodlights on poles
  function buildScrap(root, H, A, low, lit, flat, merge, RC, rnd) {
    const T3 = THREE;
    const carCols = ['#8d3a2a', '#3a5a8d', '#6a6a3a', '#9a8a7a', '#4a6a4a', '#7a2a5a', '#b07a3a', '#5a5a64'];
    const stacks = low ? 10 : 22, boxes = [], colsArr = [];
    for (let i = 0; i < stacks; i++) {
      const a = (i / stacks) * TAU + rnd() * 0.2, r = RC + 6 + rnd() * 26, n = 2 + Math.floor(rnd() * 5);
      for (let k = 0; k < n; k++) {
        const b = new T3.BoxGeometry(4.2, 1.2, 2), c = new T3.Color(carCols[Math.floor(rnd() * carCols.length)]);
        b.rotateY(rnd() * 0.5 - 0.25 + a); b.rotateZ((rnd() - 0.5) * 0.12);
        b.translate(Math.cos(a) * r + (rnd() - 0.5), 0.6 + k * 1.22, Math.sin(a) * r + (rnd() - 0.5));
        const cc = []; for (let v = 0; v < b.attributes.position.count; v++) cc.push(c.r, c.g, c.b);
        b.setAttribute('color', new T3.Float32BufferAttribute(cc, 3)); boxes.push(b);
      }
    }
    merge(boxes, lit('#ffffff', { vertexColors: true, roughness: 0.85, metalness: 0.3 }));
    // tyre piles
    const tyres = [];
    for (let i = 0; i < (low ? 6 : 14); i++) {
      const a = rnd() * TAU, r = RC + 2 + rnd() * 30, n = 3 + Math.floor(rnd() * 4);
      for (let k = 0; k < n; k++) { const t = new T3.TorusGeometry(1, 0.42, 6, low ? 10 : 14); t.rotateX(Math.PI / 2); t.translate(Math.cos(a) * r + (rnd() - 0.5) * 0.4, 0.42 + k * 0.8, Math.sin(a) * r + (rnd() - 0.5) * 0.4); tyres.push(t); }
    }
    merge(tyres, lit('#1a1a1a', { roughness: 0.95 }));
    // the crane: a lattice tower, a jib, a cable and a swinging magnet
    const crane = new T3.Group(), yellow = lit('#f2b632', { roughness: 0.6, metalness: 0.3 });
    const tower = new T3.Mesh(new T3.BoxGeometry(3, 46, 3), yellow); tower.position.y = 23; crane.add(tower);
    const jib = new T3.Group(); jib.position.y = 46; crane.add(jib);
    const arm = new T3.Mesh(new T3.BoxGeometry(2, 2, 44), yellow); arm.position.z = 14; jib.add(arm);
    const cable = new T3.Mesh(new T3.CylinderGeometry(0.08, 0.08, 18, 4), lit('#222222')); cable.position.set(0, -9, 30); jib.add(cable);
    const magnet = new T3.Mesh(new T3.CylinderGeometry(2.4, 2.4, 0.8, 16), lit('#333840', { metalness: 0.7, roughness: 0.4 })); magnet.position.set(0, -18.4, 30); jib.add(magnet);
    const held = new T3.Mesh(new T3.BoxGeometry(4.2, 1.4, 2), lit('#3a5a8d')); held.position.set(0, -19.6, 30); jib.add(held);
    const ca = 0.8, cr = RC + 24; crane.position.set(Math.cos(ca) * cr, 0, Math.sin(ca) * cr);
    root.add(crane); H.live.push(crane, jib);
    H.anim.push((dt, t) => { jib.rotation.y = Math.sin(t * 0.12) * 0.9 - 2.2; });
    // floodlights on poles at the four diagonals
    const poles = [], heads = [];
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2, r = RC - 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      const p = new T3.CylinderGeometry(0.5, 0.7, 34, 6); p.translate(x, 17, z); poles.push(p);
      const h = new T3.BoxGeometry(5, 2.4, 1); h.lookAt(new T3.Vector3(-x, 0, -z)); h.translate(x * 0.98, 34, z * 0.98); heads.push(h);
    }
    merge(poles, lit('#4a4a50', { metalness: 0.5 }));
    merge(heads, flat('#fff2c8'));
  }
})(window.BL);
