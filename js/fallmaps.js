'use strict';
// Rocket League (fan remake) - Christmas lights (2026-11-22): strings of bulbs along the walls, the roof edge and the
// top of the stands, twinkling (one draw call for every bulb), on Holiday Lights and the festive maps (map.lights).
// Built from simple shapes in code (works from disk); Very Low gets fewer. The Thanksgiving maps' scenery that used to
// be here went with them on 2026-12-15.
(function (BL) {
  const FM = BL.FallMaps = {};
  const U = BL.util, V3 = THREE.Vector3;
  const m4 = new THREE.Matrix4(), pv = new V3();

  FM.build = function (root, H, map, A, low, D) {
    if (map.lights) lights(root, H, A, low, D, !!(BL.App && BL.App.potato));
  };

  // ---------- Holiday Lights: strings of bulbs round the stadium ----------
  // the arena's outline (straight walls with 45-degree corners, offset outward by `off`), sampled every `step` m
  function outline(A, off, step) {
    const hw = A.hw + off, hl = A.hl + off, c = (A.cornerR || 11.5) + off * 0.4, pts = [];
    const corners = [[hw - c, hl], [hw, hl - c], [hw, -hl + c], [hw - c, -hl], [-hw + c, -hl], [-hw, -hl + c], [-hw, hl - c], [-hw + c, hl]];
    for (let i = 0; i < corners.length; i++) {
      const a = corners[i], b = corners[(i + 1) % corners.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / step));
      for (let k = 0; k < n; k++) pts.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
    return pts;
  }
  const BULBS = ['#ff2a2a', '#2aff5a', '#2a7bff', '#ffd02a', '#ff8a1f', '#ff4fd8', '#ffffff'];
  function lights(root, H, A, low, D, potato) {
    // strings: along the top of the field walls, along the roof's edge, round the top of the stands (each sags
    // between hooks every 7 m)
    // (garlands low along the glass and the front of the stands, where you see them from the pitch, then the roof's
    // edge and the top of the stands; bulbs sized so they still read from the far end)
    const strings = [{ off: 0.6, y: 6.2, step: potato ? 2.4 : 1.4, sag: 1.6, r: 0.45 }, { off: D.ROOF.d, y: D.ROOF.y - 1.2, step: potato ? 3 : low ? 2.2 : 1.6, sag: 1.4, r: 0.5 }];
    if (!potato) strings.push({ off: D.ST.d0 - 1, y: D.ST.y0 + 1.4, step: low ? 2 : 1.5, sag: 1.1, r: 0.5 }, { off: D.ST.d1 - 2, y: D.ST.y1 + 1.5, step: low ? 2.6 : 1.8, sag: 1.2, r: 0.5 });
    const pos = [], wires = [];
    for (const s of strings) {
      const pts = outline(A, s.off, s.step), per = Math.max(2, Math.round(7 / s.step));
      pts.forEach((p, i) => {
        const f = (i % per) / per, y = s.y - s.sag * Math.sin(Math.PI * f);
        pos.push([p[0], y, p[1], s.r]);
      });
      for (let i = 0; i < pos.length - 1; i++) if (i >= pos.length - pts.length) wires.push(pos[i], pos[i + 1]);
    }
    const n = pos.length, geo = new THREE.SphereGeometry(1, potato ? 4 : 6, potato ? 3 : 4);
    const ph = new Float32Array(n);
    // bright enough to bloom on Medium / High
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(low ? 1 : 2.4, low ? 1 : 2.4, low ? 1 : 2.4), fog: false });
    const u = { uT: { value: 0 } };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uT = u.uT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPh; uniform float uT; varying float vTw;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTw = 0.55 + 0.45 * sin(uT * (1.3 + fract(aPh * 3.7) * 2.2) + aPh * 40.0);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTw;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTw;');
    };
    m.customProgramCacheKey = () => 'xmasbulbs';
    const im = new THREE.InstancedMesh(geo, m, n);
    const col = new THREE.Color(), rnd = U.rng(5);
    pos.forEach((p, i) => { pv.set(p[0], p[1], p[2]); m4.makeScale(p[3], p[3], p[3]).setPosition(pv); im.setMatrixAt(i, m4); col.set(BULBS[i % BULBS.length]); im.setColorAt(i, col); ph[i] = rnd(); });
    geo.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1));
    im.frustumCulled = false;
    root.add(im); H.disposables.push(geo, m);
    H.anim.push((dt, t) => { u.uT.value = t % 3600; });
    // a soft glow round every bulb (Medium / High: one draw call of additive points)
    if (!low) {
      const gp = new Float32Array(n * 3), gc = new Float32Array(n * 3);
      pos.forEach((p, i) => { gp[i * 3] = p[0]; gp[i * 3 + 1] = p[1]; gp[i * 3 + 2] = p[2]; col.set(BULBS[i % BULBS.length]); gc[i * 3] = col.r; gc[i * 3 + 1] = col.g; gc[i * 3 + 2] = col.b; });
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
      const { c: hc, g: hg } = U.canvas(64, 64), gr = hg.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      hg.fillStyle = gr; hg.fillRect(0, 0, 64, 64);
      const ht = new THREE.CanvasTexture(hc);
      const gm = new THREE.PointsMaterial({ size: 2.4, map: ht, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const glow = new THREE.Points(gg, gm); glow.frustumCulled = false; glow.renderOrder = 3;
      root.add(glow); H.disposables.push(gg, gm, ht);
    }
    // the wires between them
    const wp = new Float32Array(wires.length * 3);
    wires.forEach((p, i) => { wp[i * 3] = p[0]; wp[i * 3 + 1] = p[1] + 0.12; wp[i * 3 + 2] = p[2]; });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3));
    const wm = new THREE.LineBasicMaterial({ color: 0x1b2a1b });
    root.add(new THREE.LineSegments(wg, wm)); H.disposables.push(wg, wm);
  }
})(window.BL);
