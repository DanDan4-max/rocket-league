'use strict';
// Rocket League (fan remake) - every arena's own background, by day and by night (2026-11-28: "not all the maps can
// have the same background"). For each map, and each time of day it comes in:
//   the sky      one shared shader (no new shader per map), set per map: its colours, how cloudy and what the clouds
//                look like, the sun's size, stars, a moon, an aurora, a glow along the horizon (city lights, a sunset,
//                lava), a nebula and a planet in space. Maps whose sky suits one of the downloaded sky photos use it
//                on Medium / High (the clear day over Champions Field, the aurora over Frostbite at night, the Milky Way
//                over the desert at night); the rest are drawn.
//   the horizon  one to three rings of distant scenery painted in code round the stadium (rolling hills and a city,
//                snowy mountain ranges, desert mesas, a neon skyline, volcanoes with glowing craters, a snow-capped
//                peak behind pink blossom hills, harbour cranes, autumn woods, farms with barns and silos, a lit pine
//                village...), with lit windows and lights at night. Each ring is one texture and one draw (alpha-tested,
//                so no blending), tall enough that the big ones show above the stands from the pitch.
//   the ground   the land outside the stadium on Medium / High: one of the downloaded ground textures (Poly Haven,
//                CC0: sparse grass, gray rocks, brick gravel, sandy gravel, snow, cracked mud), tinted to suit the map;
//                and the pitch of the snow, rock and desert arenas gets its photo too.
// Very Low: a plain sky (gradient, glow, sun, moon) and one small ring.
(function (BL) {
  const B = BL.Backdrops = {};
  const U = BL.util;
  const C = (h) => new THREE.Color(h);

  // ---------- the scenery rings ----------
  // L: { k: kind, col, H: height in metres, R: radius, haze: 0..1 toward the fog at its foot, seed, ... }
  const hills = (col, H, R, o) => Object.assign({ k: 'hills', col, H, R, haze: 0.55 }, o);
  const mtn = (col, H, R, o) => Object.assign({ k: 'mountains', col, H, R, haze: 0.5 }, o);
  const city = (col, H, R, o) => Object.assign({ k: 'city', col, H, R, haze: 0.45 }, o);
  const woods = (col, H, R, o) => Object.assign({ k: 'woods', col, H, R, haze: 0.4 }, o);

  // what each map looks like at each time of day (map.variantOf / map.id, then map.time)
  const SPEC = {
    champions: {
      ground: 'grass', tint: [0.78, 1.28, 0.55],
      day: { photo: 'DaySkyHDRI066B', clouds: 0.45, layers: [hills('#93ae9e', 170, 875, { seed: 3 }), city('#a8b6cc', 260, 850, { seed: 7, dense: 0.35 }), hills('#6c9658', 95, 815, { seed: 11, haze: 0.3 })] },
      night: { top: '#030714', bottom: '#1a2648', stars: 0.85, moon: [-0.45, 0.42, 0.62], glow: ['#ff9a55', 0.2], clouds: 0.16, cloudCol: '#232c4a',
        layers: [hills('#101a2c', 170, 875, { seed: 3, lights: 0.15 }), city('#0b1222', 260, 850, { seed: 7, dense: 0.35, lights: 1 }), hills('#0a1420', 95, 815, { seed: 11, haze: 0.25 })] },
    },
    speedway: {
      ground: 'grass', tint: [0.82, 1.25, 0.55],
      day: { top: '#3a86e0', bottom: '#e6f1ff', clouds: 0.25, cloudScale: 2.2, sun: 420, layers: [hills('#a9bea0', 130, 870, { seed: 21 }), city('#b8c0ca', 120, 845, { seed: 22, dense: 0.25, low: true }), woods('#567f45', 70, 810, { seed: 23 })] },
      night: { top: '#04060f', bottom: '#2c2238', stars: 0.35, glow: ['#ffa040', 0.38], clouds: 0.22, cloudCol: '#3d2c30',
        layers: [hills('#0e0f18', 130, 870, { seed: 21 }), city('#0a0b12', 120, 845, { seed: 22, dense: 0.25, low: true, lights: 0.8, warm: true }), woods('#08100a', 70, 810, { seed: 23 })] },
    },
    neon: {
      ground: 'brick', tint: [0.55, 0.5, 0.75],
      night: { top: '#07001a', bottom: '#3d0b60', clouds: 0.62, cloudCol: '#5c1a7c', glow: ['#ff2bd6', 0.32], stars: 0,
        layers: [city('#1c1240', 330, 875, { seed: 31, dense: 0.8, lights: 0.6, neon: true, haze: 0.35 }), city('#100a24', 470, 830, { seed: 32, dense: 0.65, lights: 1, neon: true, tall: true, haze: 0.15 })] },
      day: { top: '#5a6cb0', bottom: '#ffc8da', clouds: 0.35, cloudCol: '#ffe2ee', glow: ['#ffb08a', 0.15],
        layers: [city('#a39fc4', 330, 875, { seed: 31, dense: 0.8, haze: 0.55 }), city('#6c6894', 470, 830, { seed: 32, dense: 0.65, tall: true, haze: 0.3 })] },
    },
    arctic: {
      ground: 'snow', tint: [1, 1, 1.04], pitch: 'snow',
      day: { top: '#5a8cc4', bottom: '#f0f7ff', clouds: 0.18, cloudScale: 2.6, sun: 700,
        layers: [mtn('#8fa6c2', 520, 880, { seed: 41, snow: 0.45 }), mtn('#5f7896', 330, 835, { seed: 42, snow: 0.55, haze: 0.35 }), { k: 'pines', col: '#2c4a40', H: 55, R: 795, haze: 0.25, seed: 43, snowy: true }] },
      night: { photo: 'NightSkyHDRI007', top: '#020611', bottom: '#14203a', stars: 0.9, aurora: 0.9, moon: [0.5, 0.35, -0.6],
        layers: [mtn('#1a2639', 520, 880, { seed: 41, snow: 0.45, snowCol: '#6f82a8' }), mtn('#111a2a', 330, 835, { seed: 42, snow: 0.55, snowCol: '#5a6d92', haze: 0.3 }), { k: 'pines', col: '#070d12', H: 55, R: 795, haze: 0.2, seed: 43, snowy: true, lights: 0.25 }] },
    },
    dunes: {
      ground: 'mud', tint: [1.08, 0.96, 0.84], pitch: 'sandgravel',
      day: { top: '#c46f2a', bottom: '#ffdcaa', clouds: 0.05, sun: 260, glow: ['#ffb060', 0.22],
        layers: [{ k: 'mesas', col: '#b5653c', H: 290, R: 870, haze: 0.5, seed: 51 }, { k: 'dunes', col: '#d8a466', H: 95, R: 815, haze: 0.3, seed: 52 }] },
      night: { photo: 'NightSkyHDRI008', top: '#03040c', bottom: '#1d1830', stars: 1, moon: [-0.3, 0.25, 0.7],
        layers: [{ k: 'mesas', col: '#140d16', H: 290, R: 870, haze: 0.35, seed: 51 }, { k: 'dunes', col: '#2a2030', H: 95, R: 815, haze: 0.2, seed: 52 }] },
    },
    starbase: {
      night: { top: '#000004', bottom: '#0a0f2c', clouds: 0, stars: 1, nebula: 0.65, nebA: '#5a1f9a', nebB: '#1b4fb0', planet: [0.62, 0.22, -0.55], planetCol: '#5f8fd8', planetSize: 0.17, layers: [] },
      day: { top: '#02040e', bottom: '#18264e', clouds: 0, stars: 0.6, nebula: 0.25, nebA: '#3a2a7a', nebB: '#2a5a9a', sun: 160, planet: [-0.5, 0.3, 0.55], planetCol: '#d9a25a', planetSize: 0.24, layers: [] },
    },
    sunset: {
      ground: 'grass', tint: [0.85, 1.2, 0.55],
      dusk: { top: '#48308a', bottom: '#ff9858', clouds: 0.42, cloudCol: '#ff8e6a', sun: 180, glow: ['#ff6a3a', 0.3],
        layers: [city('#3a2442', 270, 860, { seed: 71, dense: 0.5, lights: 0.25, warm: true }), woods('#2a2430', 75, 805, { seed: 72 })] },
      night: { top: '#050515', bottom: '#2a1e46', stars: 0.6, moon: [0.6, 0.4, 0.4], glow: ['#ff8a50', 0.22], clouds: 0.2, cloudCol: '#2c2440',
        layers: [city('#0e0a18', 270, 860, { seed: 71, dense: 0.5, lights: 1, warm: true }), woods('#08070c', 75, 805, { seed: 72 })] },
    },
    magma: {
      ground: 'rocks', tint: [0.42, 0.34, 0.32], pitch: 'rocks',
      night: { top: '#0b0101', bottom: '#5c1306', clouds: 0.58, cloudCol: '#3e1008', glow: ['#ff4a10', 0.5],
        layers: [{ k: 'volcano', col: '#1a0c0a', H: 520, R: 870, haze: 0.3, seed: 81, lava: 1 }, mtn('#110706', 230, 820, { seed: 82, jag: 1.6, lava: 0.6, haze: 0.15 })] },
      day: { top: '#56504e', bottom: '#d6a27c', clouds: 0.55, cloudCol: '#8a7f78', glow: ['#ff7030', 0.16],
        layers: [{ k: 'volcano', col: '#3c2c29', H: 520, R: 870, haze: 0.45, seed: 81, lava: 0.35 }, mtn('#2a201e', 230, 820, { seed: 82, jag: 1.6, haze: 0.3 })] },
    },
    blossom: {
      ground: 'grass', tint: [0.8, 1.25, 0.6],
      day: { top: '#5a96e6', bottom: '#ffe8f2', clouds: 0.3,
        layers: [{ k: 'peak', col: '#94a8cc', H: 560, R: 885, haze: 0.45, seed: 91, snow: 0.55 }, woods('#d98db0', 115, 825, { seed: 92, haze: 0.35, round: true })] },
      night: { top: '#05071b', bottom: '#2a2448', stars: 0.7, moon: [-0.5, 0.45, -0.5], moonSize: 1.5, glow: ['#ff9ac0', 0.12],
        layers: [{ k: 'peak', col: '#141a30', H: 560, R: 885, haze: 0.3, seed: 91, snow: 0.55, snowCol: '#5d6890' }, woods('#1a1428', 115, 825, { seed: 92, haze: 0.2, round: true, lights: 0.5, warm: true })] },
    },
    harbor: {
      ground: 'brick', tint: [0.55, 0.58, 0.66],
      night: { top: '#060c16', bottom: '#33465f', clouds: 0.85, cloudCol: '#2a3649', glow: ['#ffb070', 0.3],
        layers: [city('#121c2c', 260, 880, { seed: 101, dense: 0.6, lights: 1, warm: true, haze: 0.3 }), { k: 'cranes', col: '#0c131e', H: 290, R: 830, haze: 0.15, seed: 102, lights: 1 }] },
    },
    lights: {
      ground: 'snow', tint: [0.96, 0.98, 1.05], pitch: 'snow',
      night: { top: '#040a1c', bottom: '#1c2c52', stars: 0.5, moon: [0.4, 0.5, 0.6], clouds: 0.3, cloudCol: '#2a3555',
        layers: [mtn('#141f36', 320, 875, { seed: 131, snow: 0.5, snowCol: '#5a6c92' }), { k: 'pines', col: '#0b1322', H: 120, R: 820, haze: 0.2, seed: 132, snowy: true, lights: 1, warm: true }] },
    },
    // (js/newmaps.js)
    clocktower: { ground: 'brick', tint: [0.95, 0.72, 0.55], dusk: { top: '#33224a', bottom: '#ffa060', clouds: 0.5, cloudCol: '#e08a6a', sun: 160, glow: ['#ff8a3a', 0.35], layers: [city('#3a2630', 300, 865, { seed: 201, dense: 0.65, lights: 0.4, warm: true }), city('#291a1e', 190, 820, { seed: 202, dense: 0.8, low: true, lights: 0.6, warm: true, haze: 0.2 })] } },
    playroom: { day: { clouds: 0, layers: [] } },
    temple: { ground: 'grass', tint: [0.62, 1.1, 0.5],
      day: { top: '#3f8fd8', bottom: '#e6f6e4', clouds: 0.35, sun: 360, layers: [mtn('#7fa88a', 360, 875, { seed: 211 }), woods('#3f7a3f', 170, 825, { seed: 212, round: true, haze: 0.3 })] },
      night: { top: '#040a14', bottom: '#16302e', stars: 0.85, moon: [0.4, 0.4, 0.6], clouds: 0.15, cloudCol: '#1c2c34', layers: [mtn('#10201e', 360, 875, { seed: 211 }), woods('#081410', 170, 825, { seed: 212, round: true, haze: 0.2, lights: 0.1, warm: true })] } },
    cloudtop: { day: { top: '#2a78e4', bottom: '#f6fbff', clouds: 0.4, cloudScale: 2, sun: 420, layers: [hills('#f4faff', 150, 860, { seed: 221, haze: 0.2 })] },
      night: { top: '#050a22', bottom: '#2a3a6a', stars: 0.95, moon: [-0.4, 0.4, 0.6], moonSize: 1.5, clouds: 0.2, cloudCol: '#35436e', layers: [hills('#5a6a98', 150, 860, { seed: 221, haze: 0.2 })] } },
    nightmarket: { ground: 'brick', tint: [0.5, 0.42, 0.5], night: { top: '#0a0618', bottom: '#4a1a3a', clouds: 0.4, cloudCol: '#4a2340', glow: ['#ff6a3a', 0.4], stars: 0.2, layers: [city('#1c1020', 330, 875, { seed: 231, dense: 0.7, lights: 0.8, warm: true }), city('#120a16', 230, 825, { seed: 232, dense: 0.85, lights: 1, warm: true, haze: 0.15 })] } },
    digsite: { ground: 'mud', tint: [1.1, 0.78, 0.58], pitch: 'sandgravel',
      day: { top: '#3a8ae0', bottom: '#ffe8cc', clouds: 0.18, sun: 320, layers: [{ k: 'mesas', col: '#b5603a', H: 340, R: 870, haze: 0.45, seed: 241 }, { k: 'mesas', col: '#9a4c2c', H: 190, R: 820, haze: 0.25, seed: 242 }] },
      night: { top: '#04060f', bottom: '#2a2036', stars: 1, moon: [0.3, 0.3, -0.7], layers: [{ k: 'mesas', col: '#1a0f14', H: 340, R: 870, haze: 0.35, seed: 241 }, { k: 'mesas', col: '#120a0e', H: 190, R: 820, haze: 0.2, seed: 242 }] } },
    // (under the sea: no clouds, no scenery; it keeps its own sand outside)
    reef: { day: { clouds: 0, layers: [] } },
    mini: { ground: 'grass', tint: [0.78, 1.3, 0.6], day: { clouds: 0.35, layers: [hills('#86b8a8', 140, 860, { seed: 151 })] } },
    pillars: { ground: 'rocks', tint: [0.8, 0.8, 0.82], day: { clouds: 0.5, cloudCol: '#a3acb2', layers: [city('#5a646e', 260, 860, { seed: 161, dense: 0.7, low: true })] } },
  };
  const timeOf = (m) => (m.time === 'night' ? 'night' : m.time === 'dusk' ? 'dusk' : 'day');
  // a map's background: its own time of day, or the nearest one it has (dusk falls back to day)
  // (the weather map types, map.wx: the base map's own horizon under a grey storm sky, a white snow sky, or its night
  // sky with snow clouds for the festive one; the scenery rings get snow on the snowy ones)
  const WXSKY = {
    rainy: { photo: null, top: '#36424f', bottom: '#8893a1', clouds: 0.95, cloudCol: '#59636f', sun: 0, stars: 0, glow: null, moon: null, aurora: 0 },
    snowy: { photo: null, top: '#8ea2b8', bottom: '#e9eff6', clouds: 0.85, cloudCol: '#d3dbe5', sun: 0, stars: 0, glow: null, moon: null, aurora: 0 },
    festive: { photo: null, clouds: 0.4, cloudCol: '#2a3450', stars: 0.6 },
  };
  // (2026-12-12, "make snowy maps better": the snowy and festive types kept the base map's green hills and woods;
  // now the hills are under snow with pines dotted over them, woods turn to snowy pines and roofs get snow)
  const mixHex = (a, b, k) => '#' + C(a).lerp(C(b), k).getHexString();
  function snowLayer(L, night) {
    if (L.k === 'mountains') return Object.assign({}, L, { snow: 0.8, snowy: true });
    if (L.k === 'hills') return Object.assign({}, L, { col: night ? mixHex(L.col, '#34415e', 0.75) : mixHex(L.col, '#e6edf6', 0.82), snowCover: true, snowy: true });
    if (L.k === 'woods') return Object.assign({}, L, { k: 'pines', col: night ? '#070d12' : '#2f4944', snowy: true, round: false, autumn: false });
    if (L.k === 'city') return Object.assign({}, L, { snowRoofs: true, snowy: true });
    return Object.assign({}, L, { snowy: true });
  }
  B.spec = function (map) {
    if (map && map.backdrop) return map.backdrop;
    const s = map && SPEC[map.variantOf || map.id];
    if (!s) return null;
    const t = timeOf(map);
    const base = s[t] || (t === 'dusk' ? s.day : null) || (t === 'night' ? null : s.dusk) || null;
    if (base && map.wx && WXSKY[map.wx]) {
      const v = Object.assign({}, base, WXSKY[map.wx]);
      if (map.wx !== 'rainy') v.layers = (base.layers || []).map((L) => snowLayer(L, map.wx === 'festive'));
      return v;
    }
    return base;
  };
  B.ground = (map) => { if (map && (map.wx === 'snowy' || map.wx === 'festive')) return { key: 'snow', tint: [1, 1, 1.04] }; if (map && map.community) return map.groundKey ? { key: map.groundKey, tint: map.groundTint || [1, 1, 1] } : null; const s = map && SPEC[map.variantOf || map.id]; return s && s.ground ? { key: s.ground, tint: s.tint || [1, 1, 1] } : null; };
  B.pitch = (map) => { if (map && (map.wx === 'snowy' || map.wx === 'festive')) return 'snow'; if (map && map.community) return map.pitchKey || null; const s = map && SPEC[map.variantOf || map.id]; return (s && s.pitch) || null; };
  B.groundPath = (key, normal) => BL.HQ && BL.HQ.list('ground').find((p) => p.split('/').pop().toLowerCase() === (key + (normal ? '_normalgl.jpg' : '_color.jpg'))) || null;
  B.photo = (map) => { const s = B.spec(map); return s && s.photo ? BL.HQ.images('sky').find((p) => p.indexOf(s.photo) >= 0) || null : null; };

  // ---------- the sky ----------
  const V3 = THREE.Vector3;
  const dirOf = (a) => (a ? new V3(a[0], a[1], a[2]).normalize() : new V3(0, -1, 0));
  B.skyMaterial = function (map, sunDir, L, plain) {
    const s = B.spec(map) || {}, night = timeOf(map) === 'night';
    // (night clouds without a colour of their own are dark ones, a little lighter than the sky behind them)
    const cloudCol = s.cloudCol ? C(s.cloudCol) : night ? C(s.bottom || map.sky[1]).lerp(C('#8090b0'), 0.18) : null;
    const u = {
      top: { value: C(s.top || map.sky[0]) }, bottom: { value: C(s.bottom || map.sky[1]) }, sunDir: { value: sunDir }, sunCol: { value: C(L.sun) },
      sunSize: { value: s.sun || 900 }, uTime: { value: 0 },
      cloudAmt: { value: s.clouds == null ? (night ? 0.2 : 0.35) : s.clouds }, cloudCol: { value: cloudCol || C('#ffffff') }, cloudScale: { value: s.cloudScale || 1.6 }, cloudTint: { value: cloudCol ? 1 : 0 },
      starAmt: { value: s.stars || 0 }, moonDir: { value: dirOf(s.moon) }, moonAmt: { value: s.moon ? 1 : 0 }, moonSize: { value: s.moonSize || 1 },
      auroraAmt: { value: s.aurora || 0 }, glowCol: { value: C((s.glow || ['#000000'])[0]) }, glowAmt: { value: s.glow ? s.glow[1] : 0 },
      nebAmt: { value: s.nebula || 0 }, nebA: { value: C(s.nebA || '#000000') }, nebB: { value: C(s.nebB || '#000000') },
      planetDir: { value: dirOf(s.planet) }, planetAmt: { value: s.planet ? 1 : 0 }, planetCol: { value: C(s.planetCol || '#ffffff') }, planetSize: { value: s.planetSize || 0.15 },
    };
    const head = `uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunSize; uniform float uTime;
      uniform float cloudAmt; uniform vec3 cloudCol; uniform float cloudScale; uniform float cloudTint; uniform float starAmt; uniform vec3 moonDir; uniform float moonAmt; uniform float moonSize;
      uniform float auroraAmt; uniform vec3 glowCol; uniform float glowAmt; uniform float nebAmt; uniform vec3 nebA; uniform vec3 nebB;
      uniform vec3 planetDir; uniform float planetAmt; uniform vec3 planetCol; uniform float planetSize; varying vec3 vD;`;
    const base = `vec3 d = normalize(vD); float h = d.y, s = max(dot(d, sunDir), 0.0);
      vec3 c = mix(bottom, top, pow(smoothstep(-0.03, 0.62, h), 0.75));
      c = mix(c, bottom * 1.12, exp(-max(h, 0.0) * 16.0) * 0.55);
      c += glowCol * glowAmt * exp(-max(h, 0.0) * 7.0);`;
    const moon = `if (moonAmt > 0.0) { float md = dot(d, moonDir), mr = 0.99965 - 0.00012 * (moonSize - 1.0);
        c = mix(c, vec3(0.92, 0.94, 1.0), smoothstep(mr, mr + 0.00006, md)); c += vec3(0.5, 0.55, 0.75) * pow(max(md, 0.0), 300.0) * 0.18; }`;
    const sun = 'c += sunCol * (pow(s, sunSize) * 2.5 + pow(s, 60.0) * 0.4 + pow(s, 6.0) * 0.16);';
    const frag = plain
      ? `${head} void main() { ${base} ${moon} ${sun} gl_FragColor = linearToOutputTexel(vec4(c, 1.0)); }`
      : `${head}
      float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        ${base}
        float az = atan(d.x, d.z);
        // space: a nebula and a planet
        if (nebAmt > 0.0) { float n1 = vn(vec2(az * 2.2, h * 3.0) + 4.0) * vn(vec2(az * 5.3 + 1.7, h * 6.1)), n2 = vn(vec2(az * 3.1 - 2.0, h * 4.0));
          c += mix(nebA, nebB, n2) * nebAmt * pow(n1, 1.6) * 1.6; }
        // stars (one in a few hundred cells, twinkling), fading into the horizon haze
        if (starAmt > 0.0) { vec3 q = d * 190.0, ci = floor(q), fq = fract(q) - 0.5; float r = h3(ci);
          vec3 off = vec3(h3(ci + 1.3), h3(ci + 2.7), h3(ci + 5.1)) - 0.5;
          float st = step(1.0 - 0.018 * starAmt, r) * smoothstep(0.32, 0.0, length(fq - off * 0.5)) * (0.6 + 0.4 * sin(uTime * (1.0 + r * 3.0) + r * 40.0));
          c += vec3(0.9, 0.93, 1.0) * st * starAmt * 1.3 * smoothstep(0.02, 0.2, h); }
        if (auroraAmt > 0.0) { float band = vn(vec2(az * 2.0 + uTime * 0.02, 1.0));
          float cur = pow(vn(vec2(az * 16.0 + band * 5.0 + uTime * 0.05, h * 1.6)), 3.0);
          float a = auroraAmt * cur * smoothstep(0.05, 0.22, h) * smoothstep(0.75, 0.3, h) * smoothstep(0.25, 0.6, band);
          c += mix(vec3(0.1, 1.0, 0.45), vec3(0.65, 0.2, 0.9), smoothstep(0.15, 0.55, h)) * a * 1.5; }
        if (planetAmt > 0.0) { float pd = dot(d, planetDir), pr = cos(planetSize);
          vec3 o = d - planetDir * pd; float uu = clamp(length(o) / sin(planetSize), 0.0, 1.0);
          vec3 nn = normalize(o / sin(planetSize) + planetDir * sqrt(max(0.0, 1.0 - uu * uu)));
          float lit = clamp(dot(nn, sunDir) * 0.9 + 0.12, 0.0, 1.0), bands = 0.85 + 0.15 * sin(nn.y * 22.0 + vn(nn.xz * 6.0) * 3.0);
          float m = smoothstep(pr, pr + 0.0008, pd);
          c = mix(c, planetCol * lit * bands, m); c += planetCol * 0.35 * smoothstep(pr - 0.01, pr, pd) * (1.0 - m) * lit; }
        ${moon}
        // clouds: three layers of noise, drifting; a tint of their own (lit by the city, the sunset, the lava) or
        // the horizon colour toward white
        if (cloudAmt > 0.0) { vec2 cp = d.xz / (h + 0.18) * cloudScale + vec2(uTime * 0.004, uTime * 0.0015);
          float cl = vn(cp) * 0.55 + vn(cp * 2.1 + 3.1) * 0.28 + vn(cp * 4.3 + 7.7) * 0.17;
          vec3 cc = mix(mix(bottom, vec3(1.0), 0.6) + sunCol * 0.12, cloudCol, cloudTint);
          float k = smoothstep(0.78 - cloudAmt * 0.36, 0.95 - cloudAmt * 0.3, cl) * smoothstep(0.0, 0.2, h);
          c = mix(c, cc * (0.82 + 0.25 * smoothstep(0.5, 0.95, cl)), k * 0.85); }
        ${sun}
        gl_FragColor = linearToOutputTexel(vec4(c, 1.0));
      }`;
    return new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: frag, side: THREE.BackSide, depthWrite: false, fog: false });
  };

  // ---------- painting a ring ----------
  // (everything in a ring is periodic in x, so it joins up seamlessly all the way round)
  function wave(rnd, terms, maxK) {
    const T = [];
    for (let i = 0; i < terms; i++) { const k = 1 + Math.floor(rnd() * maxK); T.push([k, rnd() * 6.283, (0.4 + rnd() * 0.6) / Math.sqrt(k)]); }
    const sum = T.reduce((a, t) => a + t[2], 0);
    return (x) => { let v = 0; for (const [k, p, a] of T) v += Math.sin(6.2832 * k * x + p) * a; return v / sum; };
  }
  const css = (c) => '#' + c.getHexString();
  function paint(L, fog, night, W, Hh) {
    const { c, g } = U.canvas(W, Hh);
    const rnd = U.rng(L.seed || 1), col = C(L.col), hz = C(fog);
    const foot = col.clone().lerp(hz, L.haze == null ? 0.5 : L.haze);
    let prof;
    const w1 = wave(rnd, 6, 5), w2 = wave(rnd, 10, 22), w3 = wave(rnd, 14, 70);
    switch (L.k) {
      case 'mountains': { const j = L.jag || 1; prof = (x) => 0.28 + 0.42 * (0.5 + 0.5 * w1(x)) + 0.22 * j * (1 - Math.abs(w2(x))) + 0.06 * j * w3(x); break; }
      case 'peak': prof = (x) => { const dx = Math.min(Math.abs(x - 0.3), 1 - Math.abs(x - 0.3)); return Math.max(0.1 + 0.08 * (0.5 + 0.5 * w1(x)), 0.98 - dx * 3.4 + 0.02 * w3(x)); }; break;
      case 'dunes': prof = (x) => 0.35 + 0.35 * Math.pow(0.5 + 0.5 * w1(x), 1.4) + 0.12 * Math.abs(w2(x)); break;
      case 'mesas': prof = (x) => { const n = 0.5 + 0.5 * w2(x); return 0.18 + 0.1 * (0.5 + 0.5 * w1(x)) + 0.62 * Math.max(0, Math.min(1, (n - 0.55) * 9)) + 0.02 * w3(x); }; break;
      case 'volcano': prof = (x) => { let v = 0.22 + 0.16 * (0.5 + 0.5 * w1(x)) + 0.06 * w3(x); for (const [x0, hh, wd] of [[0.12, 0.98, 0.09], [0.47, 0.72, 0.07], [0.78, 0.86, 0.08]]) { const dx = Math.min(Math.abs(x - x0), 1 - Math.abs(x - x0)); v = Math.max(v, Math.min(hh, hh * 1.06 - dx / wd * hh * 0.9)); } return v; }; break;
      case 'pines': case 'woods': case 'farm': case 'cranes': prof = (x) => 0.3 + 0.3 * (0.5 + 0.5 * w1(x)) + 0.08 * w2(x); break;
      case 'city': prof = (x) => 0.05; break;
      default: prof = (x) => 0.3 + 0.45 * (0.5 + 0.5 * w1(x)) + 0.1 * w2(x);
    }
    const yOf = (x) => Hh - Math.max(0.02, Math.min(1, prof(x))) * Hh;
    const grad = g.createLinearGradient(0, 0, 0, Hh);
    grad.addColorStop(0, css(col)); grad.addColorStop(1, css(foot));
    g.fillStyle = grad;
    // the ground line itself
    g.beginPath(); g.moveTo(0, Hh);
    for (let x = 0; x <= W; x += 2) g.lineTo(x, yOf(x / W));
    g.lineTo(W, Hh); g.closePath(); g.fill();
    const lights = night ? (L.lights || 0) : 0;
    const lamp = (x, y, w, h) => { g.fillStyle = L.neon ? (rnd() < 0.5 ? '#29f3ff' : '#ff3fd8') : L.warm || rnd() < 0.7 ? (rnd() < 0.5 ? '#ffd27a' : '#ffb24d') : '#cfe6ff'; g.fillRect(x, y, w, h); };
    if (L.k === 'mountains' || L.k === 'peak') {
      // snow on the tops: a band down from the ridge line, deeper on the high peaks
      if (L.snow) {
        const sc = C(L.snowCol || '#f4f8ff').lerp(hz, (L.haze || 0.5) * 0.5), line = 1 - L.snow;
        g.fillStyle = css(sc);
        for (let x = 0; x < W; x += 2) { const p = prof(x / W); if (p > line) { const y = yOf(x / W), dep = (p - line) / (1 - line) * Hh * 0.32 * (0.7 + 0.3 * Math.sin(x * 0.37)); g.fillRect(x, y, 2, dep); } }
      }
      if (L.lava) { // glowing cracks down the slopes
        g.strokeStyle = night ? 'rgba(255,90,20,0.9)' : 'rgba(255,110,40,0.5)'; g.lineWidth = 2;
        for (let i = 0; i < 30 * L.lava; i++) { let x = rnd() * W, y = yOf(x / W) + 4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 10; y += 6 + rnd() * 10; g.lineTo(x, y); } g.stroke(); }
      }
    } else if (L.k === 'volcano') {
      for (const x0 of [0.12, 0.47, 0.78]) {
        const x = x0 * W, y = yOf(x0), r = Hh * 0.35;
        const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, night ? 'rgba(255,120,30,0.95)' : 'rgba(255,120,40,0.45)'); gr.addColorStop(1, 'rgba(255,60,10,0)');
        g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
        g.strokeStyle = night ? 'rgba(255,100,20,0.9)' : 'rgba(255,120,40,0.5)'; g.lineWidth = 3;
        for (let k = 0; k < 5; k++) { let lx = x + (rnd() - 0.5) * 12, ly = y + 3; g.beginPath(); g.moveTo(lx, ly); for (let s = 0; s < 8; s++) { lx += (rnd() - 0.5) * 16 + (k - 2) * 3; ly += 8 + rnd() * 8; g.lineTo(lx, ly); } g.stroke(); }
        if (!night) { g.fillStyle = 'rgba(120,110,105,0.55)'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(x + (rnd() - 0.4) * 30 + k * 4, y - 10 - k * 9, 10 + k * 3, 0, 7); g.fill(); } }
      }
    } else if (L.k === 'city') {
      // a skyline: buildings side by side, the odd tower, antennas, and windows that light up at night
      const top = (L.tall ? 0.95 : L.low ? 0.45 : 0.7);
      let x = 0;
      while (x < W) {
        const bw = 6 + rnd() * (L.low ? 30 : 22), dense = rnd() < (L.dense == null ? 0.5 : L.dense);
        const bh = (dense ? 0.25 + rnd() * 0.75 : 0.08 + rnd() * 0.25) * top * Hh * (rnd() < 0.06 ? 1.25 : 1);
        const y = Hh - bh;
        g.fillStyle = grad; g.fillRect(x, y, bw, bh);
        if (bh > Hh * 0.5 && rnd() < 0.3) g.fillRect(x + bw / 2 - 1, y - Hh * 0.06, 2, Hh * 0.06);
        if (L.snowRoofs) { g.fillStyle = night ? '#7d8eb0' : '#f2f6fc'; g.fillRect(x, y, bw, Math.max(1.5, Hh * 0.012)); }
        if (lights) for (let wy = y + 3; wy < Hh - 4; wy += 4) for (let wx = x + 2; wx < x + bw - 2; wx += 3) if (rnd() < 0.32 * lights) lamp(wx, wy, 1.6, 1.8);
        if (L.neon && night && rnd() < 0.25) { g.fillStyle = rnd() < 0.5 ? '#29f3ff' : '#ff3fd8'; g.fillRect(x, y, bw, 1.5); }
        x += bw + (rnd() < 0.2 ? rnd() * 6 : 0);
      }
    } else if (L.k === 'pines' || L.k === 'woods') {
      // trees along the hills: pointed pines (snowy tips on the snowy maps) or round crowns (blossom, autumn)
      for (let x = 0; x < W; x += L.k === 'pines' ? 3 : 4) {
        const y = yOf(x / W), s = (L.k === 'pines' ? 8 : 7) + rnd() * 9;
        if (L.k === 'pines') {
          g.fillStyle = grad; g.beginPath(); g.moveTo(x - s * 0.4, y + 2); g.lineTo(x, y - s * 1.4); g.lineTo(x + s * 0.4, y + 2); g.fill();
          if (L.snowy) { g.fillStyle = night ? 'rgba(150,170,210,0.7)' : 'rgba(255,255,255,0.85)'; g.beginPath(); g.moveTo(x - s * 0.15, y - s * 0.85); g.lineTo(x, y - s * 1.4); g.lineTo(x + s * 0.15, y - s * 0.85); g.fill(); }
        } else {
          const cc = col.clone().offsetHSL((rnd() - 0.5) * (L.autumn ? 0.08 : 0.03), 0, (rnd() - 0.5) * 0.12).lerp(hz, (L.haze || 0.4) * 0.4);
          g.fillStyle = css(cc); g.beginPath(); g.arc(x, y - s * 0.4, s * 0.75, 0, 7); g.fill();
        }
        if (lights && rnd() < 0.05 * lights) lamp(x, y + 4 + rnd() * 10, 2, 2);
      }
    } else if (L.k === 'farm') {
      for (let i = 0; i < 9; i++) {
        const x = rnd() * W, y = yOf(x / W) + 4, bw = 14 + rnd() * 12, bh = 10 + rnd() * 8;
        g.fillStyle = i % 3 ? '#7a2a1e' : '#6b6e72'; g.fillRect(x, y - bh, bw, bh);
        g.beginPath(); g.moveTo(x - 2, y - bh); g.lineTo(x + bw / 2, y - bh - 7); g.lineTo(x + bw + 2, y - bh); g.fill();
        if (i % 2) { g.fillStyle = '#8c9094'; g.fillRect(x + bw + 3, y - bh * 1.9, 7, bh * 1.9); g.beginPath(); g.arc(x + bw + 6.5, y - bh * 1.9, 3.5, Math.PI, 0); g.fill(); }
      }
    } else if (L.k === 'cranes') {
      for (let i = 0; i < 7; i++) {
        const x = (i + rnd() * 0.6) / 7 * W, y = yOf(x / W) + 2, h = Hh * (0.45 + rnd() * 0.3), arm = 40 + rnd() * 30;
        g.fillStyle = grad; g.fillRect(x, y - h, 3, h); g.fillRect(x - arm * 0.3, y - h, arm, 3); g.fillRect(x + arm * 0.55, y - h + 3, 1, h * 0.35);
        if (lights) { g.fillStyle = '#ff3b30'; g.fillRect(x, y - h - 3, 3, 3); g.fillRect(x + arm * 0.68, y - h - 2, 2, 2); }
      }
      if (lights) for (let x = 0; x < W; x += 2) if (rnd() < 0.18 * lights) lamp(x, yOf(x / W) + 2 + rnd() * 18, 1.6, 1.6);
    } else if (L.k === 'hills' && (lights || L.snowCover)) {
      if (L.snowCover) {
        // snow-covered hills: blue shade on the slopes that fall away, and little dark pines dotted over them
        g.fillStyle = night ? 'rgba(8,14,28,0.32)' : 'rgba(118,142,184,0.26)';
        for (let x = 0; x < W; x += 2) { const y = yOf(x / W), d = prof(x / W) - prof((x + 8) / W); if (d > 0) g.fillRect(x, y, 2, Math.min(Hh - y, d * Hh * 7)); }
        g.fillStyle = night ? 'rgba(5,9,16,0.85)' : 'rgba(44,66,62,0.75)';
        for (let i = 0; i < W / 7; i++) {
          const x = rnd() * W, top = yOf(x / W), y = top + 3 + Math.pow(rnd(), 1.6) * (Hh - top) * 0.6, s2 = 2.5 + rnd() * 4;
          g.beginPath(); g.moveTo(x - s2 * 0.4, y); g.lineTo(x, y - s2 * 1.5); g.lineTo(x + s2 * 0.4, y); g.fill();
        }
      }
      if (lights) for (let x = 0; x < W; x += 3) if (rnd() < 0.08 * lights) lamp(x, yOf(x / W) + 3 + rnd() * Hh * 0.3, 1.8, 1.8);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // the rings round a stadium (after its sky; fog colour from the map)
  B.build = function (root, map, H, low) {
    const s = B.spec(map);
    if (!s || !s.layers || !s.layers.length || map.globeR) return;
    const potato = BL.App && BL.App.potato, night = timeOf(map) === 'night';
    const list = potato ? [s.layers[s.layers.length > 1 ? 1 : 0]] : low ? s.layers.slice(0, 2) : s.layers;
    for (const L of list) {
      const W = potato ? 1024 : 2048, Hh = potato ? 128 : 256;
      const tex = paint(L, map.fog, night, W, Hh);
      if (BL.App && BL.App.renderer) tex.anisotropy = potato ? 1 : 4;
      const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, fog: false, toneMapped: false, side: THREE.BackSide });
      const geo = new THREE.CylinderGeometry(L.R, L.R, L.H, potato ? 48 : 96, 1, true);
      const m = new THREE.Mesh(geo, mat);
      m.position.y = L.H / 2 - 3; m.rotation.y = (L.seed || 0) * 0.7; m.renderOrder = -9; m.name = 'backdrop';
      root.add(m);
      H.disposables.push(tex);
    }
  };
})(window.BL);
