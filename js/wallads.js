'use strict';
// Pocket League - the ad screens on the side walls (2026-12-16, the owner: "add ads on the sidewalls that switch"). Big LED
// screens along both side walls that change every few seconds, each to a different ad, the new one sliding up over the
// old. Every brand is made up for this game. One picture sheet with all twelve ads on it and one mesh for every screen
// in the stadium, so it's a single draw call on any quality level; the switching is done in the shader.
(function (BL) {
  const WA = BL.WallAds = {}, U = BL.util;
  const EVERY = 7; // seconds an ad stays up
  // (2026-12-17, the owner: "adds should just be the name") each ad is just the brand's name, big, on its colours:
  // [name, background from, to, lettering]
  const ADS = [
    ['FIZZBANG', '#ff2f6d', '#ff8a1f', '#ffffff'], ['PISTON PIZZA', '#1a1a1e', '#b5281e', '#ffd23f'], ['SKYHOP AIR', '#1f7be0', '#8fd6ff', '#ffffff'],
    ['WHEELIE GOOD TYRES', '#ffd21f', '#ff9a1f', '#15171c'], ['NIGHT OWL RADIO', '#1a0f3a', '#5a2fa0', '#8ff0ff'], ['DENT BUSTERS', '#0f8a5f', '#3fd08a', '#ffffff'],
    ['CHOMP CHIPS', '#e5281f', '#ffb01f', '#ffffff'], ['GLOWBERRY', '#0a1030', '#0f5fd0', '#ffffff'], ['MOLEHILL COFFEE', '#3a2216', '#8a5a34', '#ffe9c8'],
    ['KICKOFF KICKS', '#f4f4f4', '#c9d4e6', '#15171c'], ['BUMPER MUTUAL', '#12305f', '#2f6fd6', '#ffffff'], ['POCKET PASS', '#2a1040', '#ff8a5c', '#ffe9a8'],
  ];
  let sheet = null, sheetLow = null;
  function ads(low) {
    if (low ? sheetLow : sheet) return low ? sheetLow : sheet;
    const W = low ? 512 : 1024, H = W / 4, { c, g } = U.canvas(W * 2, H * 6);
    ADS.forEach(([name, a, b, ink], i) => {
      g.save(); g.translate((i % 2) * W, Math.floor(i / 2) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      // (as big as fits: most of the screen's height, never closer than 6% to either end)
      let px = H * 0.62; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.font = `900 ${px}px "Russo One", "Arial Black", Arial`; const w = g.measureText(name).width, room = W * 0.88; if (w > room) { px *= room / w; g.font = `900 ${px}px "Russo One", "Arial Black", Arial`; }
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillText(name, W / 2 + px * 0.05, H * 0.53 + px * 0.06); g.fillStyle = ink; g.fillText(name, W / 2, H * 0.53);
      g.restore();
    });
    const t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.userData.shared = true; if (BL.App && BL.App.renderer) t.anisotropy = low ? 2 : Math.min(8, BL.App.renderer.capabilities.getMaxAnisotropy());
    return low ? (sheetLow = t) : (sheet = t);
  }
  // the strip's ads: the same twelve, each a long thin panel (8 to 1), one under another
  let strip = null, stripLow = null;
  function stripSheet(low) {
    if (low ? stripLow : strip) return low ? stripLow : strip;
    const W = low ? 512 : 1024, H = W / 8, { c, g } = U.canvas(W, H * 12);
    ADS.forEach(([name, a, b, ink], i) => {
      g.save(); g.translate(0, i * H);
      const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      let px = H * 0.7; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.font = `900 ${px}px "Russo One", "Arial Black", Arial`; const w = g.measureText(name).width, room = W * 0.9; if (w > room) { px *= room / w; g.font = `900 ${px}px "Russo One", "Arial Black", Arial`; }
      g.fillStyle = ink; g.fillText(name, W / 2, H * 0.54);
      g.restore();
    });
    const t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.userData.shared = true; if (BL.App && BL.App.renderer) t.anisotropy = low ? 2 : Math.min(8, BL.App.renderer.capabilities.getMaxAnisotropy());
    return low ? (stripLow = t) : (strip = t);
  }
  const VS = 'attribute float aId; varying vec2 vU; varying float vId; varying float vF; void main() { vU = uv; vId = aId; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = -mv.z; gl_Position = projectionMatrix * mv; }';
  // (ph: which ad this screen is on and how far into it; the last stretch slides the next one up, a bright line at the join;
  // uW turns every screen white)
  const FS = `uniform sampler2D tAds; uniform float uT; uniform float uW; uniform float uGain; varying vec2 vU; varying float vId; varying float vF;
    vec4 ad(float n, vec2 u) { n = mod(n, 12.0); vec2 c = vec2(mod(n, 2.0), floor(n / 2.0)); return texture2D(tAds, vec2((c.x + clamp(u.x, 0.003, 0.997)) / 2.0, 1.0 - (c.y + 1.0 - clamp(u.y, 0.012, 0.988)) / 6.0)); }
    void main() {
      float ph = uT / ${EVERY.toFixed(1)} + vId * 0.37, n = floor(ph), f = smoothstep(0.9, 1.0, fract(ph)), y = vU.y + f - 1.0;
      float a = n * 5.0 + vId * 2.0;
      vec4 col = y < 0.0 ? ad(a, vec2(vU.x, vU.y)) : ad(a + 5.0, vec2(vU.x, y));
      if (f > 0.0) col.rgb += exp(-abs(vU.y - (1.0 - f)) * 60.0) * 0.7 * step(0.001, 1.0 - f);
      col.rgb = mix(col.rgb, vec3(1.0), uW); // (white after a goal)
      // the LEDs themselves, only close up
      float led = 1.0 - 0.16 * smoothstep(38.0, 12.0, vF) * (step(0.72, fract(vU.x * 190.0)) + step(0.72, fract(vU.y * 48.0)));
      vec2 e = min(vU, 1.0 - vU) * vec2(16.0, 4.0); float edge = smoothstep(0.0, 0.1, min(e.x, e.y));
      gl_FragColor = linearToOutputTexel(vec4(mix(vec3(0.02, 0.025, 0.035), col.rgb * led * uGain, edge), 1.0));
    }`;
  // One clock for every ad in the stadium (the big screens and the strip under the glass).
  // (the owner: "when a goal is scored it goes white and waits") a goal turns every ad white, and they stay white, not
  // moving on, through the replay until the kickoff, when they come back where they left off. A replay shows them the
  // way they were at each moment (js/replay.js records state(), the game plays it back through show())
  function clock(H) {
    if (H.adClock) return H.adClock;
    const u = { uT: { value: 0 }, uW: { value: 0 } }, st = { t: Math.random() * 84, w: 0, held: null };
    H.anim.push((dt) => {
      if (st.held) { u.uT.value = st.held[0]; u.uW.value = st.held[1]; return; }
      const g = BL.game, white = !!g && (g.phase === 'goal' || g.phase === 'replay');
      st.w = Math.max(0, Math.min(1, st.w + (white ? dt / 0.18 : -dt / 0.5)));
      if (!white && st.w <= 0) st.t = (st.t + dt) % 5040;
      u.uT.value = st.t; u.uW.value = st.w;
    });
    H.wallAds = { state: () => [st.t, st.w], show: (t, w) => { st.held = t == null ? null : [t, w]; } };
    return (H.adClock = u);
  }
  // screens along both side walls, just outside the glass: three a side (one on a small pitch), facing in
  WA.build = function (root, H, map, A, low) {
    if (map.labs || A.hw < 22) return;
    const k = Math.min(1, A.hl / 51.2), w = 17 * k, h = w / 4, y = 3.1 + h / 2 + 0.4, x = A.hw + 0.35, pos = [], uv = [], id = [], idx = []; let n = 0;
    const span = A.hl - (A.cornerR || 11.5), zs = span > 30 ? [-span * 0.62, 0, span * 0.62] : [0];
    for (const s of [-1, 1]) for (const z of zs) {
      // (left to right as you face that wall from the pitch, so the lettering reads the right way round)
      const z0 = z - s * (w / 2), z1 = z + s * (w / 2), b = n * 4;
      pos.push(s * x, y - h / 2, z0, s * x, y - h / 2, z1, s * x, y + h / 2, z1, s * x, y + h / 2, z0); uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (let i = 0; i < 4; i++) id.push(n); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); n++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aId', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(idx);
    const night = map.time === 'night', ck = clock(H), u = { tAds: { value: ads(low) }, uT: ck.uT, uW: ck.uW, uGain: { value: low ? 0.95 : night ? 1.0 : 1.12 } };
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'wall-ads'; root.add(mesh); H.disposables.push(g, m);
  };

  // (2026-12-17, the owner: "MAKE adds on the little strip seperating the glass wall from the ground") the neon strip
  // along the top of the ramp, under the glass, is an LED ribbon now: the brands' names on their colours, one after
  // another all the way round, creeping along, with the strip's team-colour neon left as a thin line along its top and
  // bottom. It takes the place of the plain strip (the same mesh, one draw call, Very Low too). The sweep's u is metres
  // round the arena and v goes 0 to 1 up the strip; `color` is the neon's colour as before.
  const SVS = `attribute vec4 color; varying vec2 vU; varying vec3 vC; varying float vF;
    void main() { vU = uv; vC = color.rgb; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const SFS = `uniform sampler2D tStrip; uniform float uT; uniform float uW; uniform float uGain; uniform float uL; uniform float uDir; uniform vec3 uFogC; uniform vec3 uFog;
    varying vec2 vU; varying vec3 vC; varying float vF;
    void main() {
      float s = (vU.x * uDir + uT * 0.55) / uL, n = floor(s), f = fract(s), v = clamp((vU.y - 0.09) / 0.82, 0.0, 1.0);
      float id = mod(n * 5.0, 12.0);
      vec3 col = texture2D(tStrip, vec2(clamp(f, 0.004, 0.996), 1.0 - (id + 1.0 - clamp(v, 0.03, 0.97)) / 12.0)).rgb * uGain;
      col *= 0.12 + 0.88 * smoothstep(0.0, 0.01, f) * smoothstep(1.0, 0.99, f); // (a dark gap between two ads)
      col = mix(col, vec3(1.0), uW);
      col = mix(col, vC, clamp(1.0 - smoothstep(0.05, 0.09, vU.y) + smoothstep(0.91, 0.95, vU.y), 0.0, 1.0));
      col *= 1.0 - 0.14 * smoothstep(12.0, 4.0, vF) * (step(0.7, fract(vU.x * 50.0)) + step(0.7, fract(vU.y * 26.0))); // (the LEDs, close up)
      float fg = uFog.x > 0.0 ? 1.0 - exp(-uFog.x * uFog.x * vF * vF) : (uFog.z > uFog.y ? smoothstep(uFog.y, uFog.z, vF) : 0.0);
      gl_FragColor = linearToOutputTexel(vec4(mix(col, uFogC, fg), 1.0));
    }`;
  WA.stripMat = function (H, map, low, height) {
    const ck = clock(H), u = { tStrip: { value: stripSheet(low) }, uT: ck.uT, uW: ck.uW, uGain: { value: low ? 0.95 : map.time === 'night' ? 1.0 : 1.1 },
      uL: { value: height * 0.82 * 8 }, uDir: { value: WA.STRIP_DIR }, uFogC: { value: new THREE.Color() }, uFog: { value: new THREE.Vector3() } };
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: SVS, fragmentShader: SFS, side: THREE.BackSide, toneMapped: false });
    // (its own fog, the scene's, so it fades into the far end like the ramp it sits on)
    let scene = null;
    H.anim.push(() => {
      if (!scene || !scene.isScene) { scene = H.group; while (scene && scene.parent) scene = scene.parent; }
      const fo = scene && scene.fog;
      if (!fo) { u.uFog.value.set(0, 0, 0); return; }
      u.uFogC.value.copy(fo.color);
      if (fo.isFogExp2) u.uFog.value.set(fo.density, 0, 0); else u.uFog.value.set(0, fo.near, fo.far);
    });
    H.disposables.push(m);
    return m;
  };
  WA.STRIP_DIR = -1; // (the sweep runs right to left as you face a wall from the pitch)
})(window.BL);
