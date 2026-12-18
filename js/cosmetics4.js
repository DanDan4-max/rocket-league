'use strict';
// Pocket League - the third set of new car items (2026-12-06, the owner: "make more goal celes and more good decals").
// Six goal explosions and twelve decals, each an idea of its own with its own name, drawn here from scratch (none is
// a copy of another game's item, artwork or name):
//   explosions  Lantern Drift, Paper Flock, Bass Quake, Ink Circle, Totality, Rose Window
//   decals      Paw Trail, Highland Plaid, Halftone Fade, Pinstripe Scroll, Timber Panel, Paisley Bloom, Overgrowth,
//               Plumage, Ink Peaks, Koi Pond, Stained Glass, Gold Mend
// Every part of an explosion is made the moment the goal goes in (hidden until its time), so the warm-up before a
// match (FX.warm) builds all their shaders and the first goal doesn't stall. Each is a handful of draw calls; Very Low
// gets fewer pieces. Pictures are drawn in code (canvas), so it all works opened straight from disk (file://).
// None is unlocked: they come from drops, the shop and trade-ins like every other item.
(function (BL) {
  const U = BL.util, V3 = THREE.Vector3, TAU = Math.PI * 2;
  const push = (it) => { if (!BL.ITEM_BY_ID[it.id]) { BL.ITEMS.push(it); BL.ITEM_BY_ID[it.id] = it; } };
  const item = (cat, id, name, rarity, extra) => push(Object.assign({ id: cat + '_' + id, cat, name, rarity }, extra || {}));

  // =============================================================== goal explosions
  const FX = BL.FX, EX = FX && FX.EX;
  if (EX) {
    const potato = () => !!(BL.App && BL.App.potato);
    const low = () => potato() || FX.quality === 'low';
    // how much: 0 Very Low, 1 Low, 2 Medium / High
    const lv = () => (potato() ? 0 : FX.quality === 'low' ? 1 : 2);
    const C = FX.C;
    const at = (p, x, y, z) => new V3(p.x + x, p.y + y, p.z + z);
    const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    const ramp = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
    // pictures, drawn once per size
    const pics = {};
    const pic = (key, S, draw) => {
      const k = key + '@' + S;
      if (pics[k]) return pics[k];
      const { c, g } = U.canvas(S, S); draw(g, S);
      const t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.userData.shared = true;
      return (pics[k] = t);
    };
    const quad = (() => { let q = null; return () => q || (q = (() => { const g = new THREE.PlaneGeometry(1, 1); g.userData.shared = true; return g; })()); })();
    const box = (() => { let q = null; return () => q || (q = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); g.userData.shared = true; return g; })()); })();
    // a flat picture card (glowing when add, else solid), unlit
    const cardMat = (tex, add) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, opacity: 0, toneMapped: false });
    const card = (parent, tex, add, order) => { const m = new THREE.Mesh(quad(), cardMat(tex, add)); m.renderOrder = order || 5; m.scale.setScalar(0.001); parent.add(m); return m; };
    // a group standing in the goal mouth facing the pitch (its +x is the viewer's right, +y up)
    const facing = (c, dir) => { const gp = new THREE.Group(); gp.position.copy(c); gp.lookAt(c.clone().add(dir)); gp.updateMatrixWorld(true); return gp; };
    const disposeAll = (gp) => () => gp.traverse((o) => { if (o.material) o.material.dispose(); if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });

    // ---------------------------------------------------------------- Lantern Drift
    // A cloud of glowing paper sky lanterns lifts out of the goal and floats up and away over the pitch, swaying, each
    // with its own warm halo, embers rising round them. One instanced mesh for all the lanterns; the halos are
    // particles that travel with them.
    const lanternTex = () => pic('lantern', 128, (g, S) => {
      // (the canvas top is the lantern's top) warm paper: dim at the top, white-hot low down where the flame is
      const gr = g.createLinearGradient(0, 0, 0, S);
      gr.addColorStop(0, '#9a5a32'); gr.addColorStop(0.14, '#d9955c'); gr.addColorStop(0.5, '#ffe2b4'); gr.addColorStop(0.8, '#ffffff'); gr.addColorStop(0.92, '#fff1d6'); gr.addColorStop(1, '#6a3418');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
      // a soft glow round the flame on each panel, then the bamboo ribs and the paper seams
      for (let i = 0; i < 8; i++) { const x = ((i + 0.5) / 8) * S, r = g.createRadialGradient(x, S * 0.82, 0, x, S * 0.82, S * 0.14); r.addColorStop(0, 'rgba(255,255,236,0.7)'); r.addColorStop(1, 'rgba(255,255,236,0)'); g.fillStyle = r; g.fillRect(x - S * 0.14, S * 0.6, S * 0.28, S * 0.36); }
      g.fillStyle = 'rgba(90,40,10,0.3)'; for (let i = 0; i < 8; i++) g.fillRect((i / 8) * S, 0, Math.max(1, S / 64), S);
      g.fillStyle = 'rgba(90,40,10,0.18)'; for (const y of [0.3, 0.56]) g.fillRect(0, y * S, S, Math.max(1, S / 96));
    });
    const lanternGeo = {};
    const lanternG = (n) => lanternGeo[n] || (lanternGeo[n] = (() => { const g = new THREE.CylinderGeometry(0.62, 0.47, 1.35, n, 1); g.userData.shared = true; return g; })());
    EX.lanterns = (p, a, b, dir) => {
      const L = lv(), n = [12, 20, 34][L], side = new V3(dir.z, 0, -dir.x), cols = ['#ffc777', '#ffb35c', '#ffd890', '#ff9a52', '#ffcf86', '#ffa86a'];
      FX.flash(p, '#ffe7b8', 8, 0.5);
      FX.glow(at(p, 0, 2.5, 0), '#ffb24a', 28, 20, 1.8, { core: 0.5, grow: [0.4, 1.2], fade: 1.4 });
      FX.ring(new V3(p.x, 0.3, p.z), '#ffb24a', 22, 1.3, 'y', 0.7);
      FX.burst(at(p, 0, 1, 0), 110, { colors: ['#fff1c4', '#ffc46b', '#ff8a3a'], speed: [2, 8], size: [0.45, 0.08], life: [1.6, 3.0], grav: -1.2, drag: 0.9, shape: FX.S.spark, up: 0.8 });
      FX.lightFlash(p, '#ffb24a', 11, 4);
      if (!FX.scene) return;
      const mat = new THREE.MeshBasicMaterial({ map: lanternTex(), toneMapped: false });
      const mesh = new THREE.InstancedMesh(lanternG(L ? 10 : 6), mat, n);
      mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const LIFE = 3.4, list = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new V3(), pos = new V3();
      for (let i = 0; i < n; i++) {
        const st = at(p, 0, U.rand(-0.5, 3.5), 0).addScaledVector(side, U.rand(-9, 9)).addScaledVector(dir, U.rand(-0.5, 3));
        st.y = Math.max(0.9, st.y);
        const v = dir.clone().multiplyScalar(U.rand(2.5, 6.5)).addScaledVector(side, U.rand(-1.6, 1.6)); v.y = U.rand(2.6, 5.4);
        // (released one after another over the first 1.3 s)
        list.push({ st, v, d: (i / n) * 1.3 + Math.random() * 0.15, s: U.rand(1.05, 1.7), ph: Math.random() * TAU, sp: U.rand(-0.6, 0.6), lit: false });
        mesh.setColorAt(i, C(cols[i % cols.length]));
      }
      const dur = 1.5 + LIFE;
      const upd = (k) => {
        const T = k * dur;
        for (let i = 0; i < n; i++) {
          const o = list[i], t = T - o.d;
          let s = 0;
          pos.copy(o.st);
          if (t > 0 && t < LIFE) {
            // its halo: a soft light that rises with it (same start and speed)
            if (!o.lit) { o.lit = true; FX.add.spawn(o.st.x, o.st.y, o.st.z, o.v.x, o.v.y, o.v.z, C('#ffd58a'), C('#ff8a3a'), 4.2 * o.s, 3.4 * o.s, LIFE, 0, 0, FX.S.light, 0.75); }
            s = o.s * ease(t / 0.3) * Math.min(1, (LIFE - t) / 0.7);
            pos.addScaledVector(o.v, t).addScaledVector(side, Math.sin(t * 1.7 + o.ph) * 0.35);
          }
          q.setFromEuler(e.set(0.12 * Math.sin(t * 1.3 + o.ph), o.sp * t, 0.12 * Math.cos(t * 1.1 + o.ph)));
          m4.compose(pos, q, s3.setScalar(s));
          mesh.setMatrixAt(i, m4);
        }
        mesh.instanceMatrix.needsUpdate = true;
      };
      upd(0);
      FX.mesh(mesh, dur, upd, () => { mat.dispose(); mesh.dispose(); });
      FX.after(0.45, () => FX.burst(at(p, 0, 3, 0), 60, { colors: ['#fff6dc', '#ffd27a'], speed: [1, 4], size: [0.3, 0.05], life: [1.6, 2.6], grav: -1.5, drag: 0.6, shape: FX.S.flare, radius: 6 }));
    };

    // ---------------------------------------------------------------- Paper Flock
    // A flock of folded paper cranes bursts out of the goal and flies off over the pitch, wings beating, wheeling round
    // as they climb, with paper scraps fluttering down behind them. All the cranes are one mesh (nine folds each),
    // moved on the CPU; each fold is shaded by which way it faces, like paper in the light.
    const CRANE = (() => {
      // (nose along +z, up +y, wings out along x; w: 0 body, -1 / +1 the left / right wing)
      const T = [], add = (w, a, b2, c) => T.push({ w, v: [a, b2, c] });
      add(0, [0, -0.25, 0.2], [0, -0.02, 0.36], [0, 0.78, 1.12]); // neck
      add(0, [0, 0.78, 1.12], [0, 0.64, 1.06], [0, 0.6, 1.38]); // head
      add(0, [0, -0.25, -0.2], [0, -0.02, -0.38], [0, 0.86, -1.18]); // tail
      add(0, [0, -0.32, 0.36], [-0.17, 0.05, 0], [0, -0.32, -0.38]); // body
      add(0, [0, -0.32, 0.36], [0, -0.32, -0.38], [0.17, 0.05, 0]);
      for (const s of [-1, 1]) {
        add(s, [s * 0.12, 0.02, 0.32], [s * 0.12, 0.02, -0.3], [s * 1.35, 0.12, -0.3]);
        add(s, [s * 0.12, 0.02, 0.32], [s * 1.35, 0.12, -0.3], [s * 1.02, 0.08, 0.12]);
      }
      return T;
    })();
    EX.paperflock = (p, a, b, dir) => {
      const L = lv(), n = [8, 14, 22][L], side = new V3(dir.z, 0, -dir.x);
      const paper = ['#ffffff', '#ffd9e8', '#d4e9ff', '#fff2bf', '#dcf5d2', '#ffc7d6', '#e8dcff', '#ffffff'];
      FX.flash(p, '#ffffff', 8, 0.4);
      FX.glow(at(p, 0, 3, 0), '#ffe6f2', 24, 18, 1.0, { core: 0.6, grow: [0.3, 1.2] });
      FX.ring(at(p, 0, 3, 0), '#ffffff', 16, 0.7, 'z', 0.5);
      FX.burst(at(p, 0, 2.5, 0), 90, { colors: paper, speed: [5, 14], size: [0.55, 0.45], life: [1.4, 2.4], grav: 3, drag: 1.4, shape: 2, blend: 'alpha', up: 0.6, spin: 6 });
      FX.burst(at(p, 0, 2.5, 0), 70, { colors: ['#ffffff', '#fff3fa'], speed: [6, 16], size: [0.5, 0.05], life: [0.6, 1.2], drag: 1.3, shape: FX.S.flare });
      for (const s of [-1, 1]) FX.confetti(at(p, s * 3, 1, 0), 70, { spread: 2, colors: paper, vy: 15, vOut: 8, vz: dir.z * 10, vx: s * 4 });
      FX.lightFlash(p, '#fff0f6', 10, 5);
      if (!FX.scene) return;
      const NV = CRANE.length * 3, posA = new Float32Array(n * NV * 3), colA = new Float32Array(n * NV * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(posA, 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('color', new THREE.BufferAttribute(colA, 3).setUsage(THREE.DynamicDrawUsage));
      const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
      const LIFE = 3.3, list = [];
      for (let i = 0; i < n; i++) {
        const st = at(p, 0, U.rand(0.5, 5), 0).addScaledVector(side, U.rand(-5, 5)).addScaledVector(dir, U.rand(0, 3));
        const v = dir.clone().multiplyScalar(U.rand(8, 14)).addScaledVector(side, U.rand(-10, 10)); v.y = U.rand(4, 10);
        list.push({ p: st, v, d: (i / n) * 0.5, s: U.rand(1.8, 2.6), turn: U.rand(0.5, 1.2) * (Math.random() < 0.5 ? -1 : 1), f: U.rand(9, 13), ph: Math.random() * TAU, col: C(i % 7 === 3 ? a : paper[i % paper.length]) });
      }
      const LIGHT = new V3(0.3, 0.85, 0.42).normalize(), X = new V3(), Y = new V3(), Z = new V3(), X2 = new V3(), UP = new V3(0, 1, 0);
      const w3 = [new V3(), new V3(), new V3()], e1 = new V3(), e2 = new V3(), nrm = new V3();
      const dur = 0.5 + LIFE;
      const upd = (k, dt) => {
        const T = k * dur;
        let o3 = 0;
        for (let i = 0; i < n; i++) {
          const o = list[i], t = T - o.d;
          if (t <= 0 || t >= LIFE) { for (let j = 0; j < NV; j++) { posA[o3] = o.p.x; posA[o3 + 1] = o.p.y; posA[o3 + 2] = o.p.z; o3 += 3; } continue; }
          if (dt > 0) {
            // the heading wheels round, the speed eases to a cruise and the climb to a steady rise
            const an = o.turn * dt, cs = Math.cos(an), sn = Math.sin(an), vx = o.v.x * cs - o.v.z * sn, vz = o.v.x * sn + o.v.z * cs;
            const hs = Math.max(0.1, Math.hypot(vx, vz)), f = 1 + (9 / hs - 1) * Math.min(1, dt * 1.2);
            o.v.x = vx * f; o.v.z = vz * f; o.v.y += (2.4 - o.v.y) * Math.min(1, dt * 1.1);
            o.p.addScaledVector(o.v, dt);
          }
          Z.copy(o.v).normalize(); X.crossVectors(UP, Z); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X);
          // banked into the turn
          const bank = Math.max(-0.6, Math.min(0.6, -o.turn * 0.45)), cb = Math.cos(bank), sb = Math.sin(bank);
          X2.copy(X).multiplyScalar(cb).addScaledVector(Y, sb); Y.multiplyScalar(cb).addScaledVector(X, -sb); X.copy(X2);
          const th = 0.15 + 0.75 * Math.sin(t * o.f + o.ph), ct = Math.cos(th), st2 = Math.sin(th);
          const s = o.s * ease(t / 0.2) * Math.min(1, (LIFE - t) / 0.5);
          for (const tri of CRANE) {
            for (let j = 0; j < 3; j++) {
              let [x, y, z] = tri.v[j];
              if (tri.w) {
                // (a wing turns about its hinge along the body)
                const hx = tri.w * 0.12, ox = (x - hx) * tri.w, oy = y - 0.02, o2 = ox * ct - oy * st2;
                y = 0.02 + ox * st2 + oy * ct; x = hx + tri.w * o2;
              }
              w3[j].copy(o.p).addScaledVector(X, x * s).addScaledVector(Y, y * s).addScaledVector(Z, z * s);
            }
            e1.subVectors(w3[1], w3[0]); e2.subVectors(w3[2], w3[0]); nrm.crossVectors(e1, e2);
            const len = nrm.length(), sh = len > 1e-6 ? 0.5 + 0.45 * Math.abs(nrm.dot(LIGHT) / len) : 0.8;
            for (let j = 0; j < 3; j++) {
              posA[o3] = w3[j].x; posA[o3 + 1] = w3[j].y; posA[o3 + 2] = w3[j].z;
              colA[o3] = o.col.r * sh; colA[o3 + 1] = o.col.g * sh; colA[o3 + 2] = o.col.b * sh;
              o3 += 3;
            }
          }
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      };
      upd(0, 0);
      FX.mesh(mesh, dur, upd, () => { mat.dispose(); geo.dispose(); });
    };

    // ---------------------------------------------------------------- Bass Quake
    // The bass drops: two banks of equaliser bars burst up out of the pitch either side of the goal, a ring of
    // speaker light thumps in the goal mouth, and on every beat a shockwave rolls across the floor and the bars jump.
    // A short build-up first (bars twitching higher and higher), then the drop. All the bar segments and their peak
    // caps are one instanced mesh.
    const ledTex = () => pic('led', 32, (g, S) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
      g.fillStyle = '#9a9a9a'; g.fillRect(3, 3, S - 6, S - 6);
      const gr = g.createLinearGradient(0, 3, 0, S - 3); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(3, 3, S - 6, S - 6);
    });
    const speakerTex = () => pic('speaker', low() ? 128 : 256, (g, S) => {
      g.translate(S / 2, S / 2); const R = S * 0.48;
      g.globalCompositeOperation = 'lighter';
      const ring = (r, w, c, al) => { g.strokeStyle = c; g.globalAlpha = al; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
      for (const [r, w, c] of [[0.93, 0.045, '#ff2bd6'], [0.79, 0.022, '#18e0ff'], [0.63, 0.034, '#b84dff'], [0.46, 0.02, '#18e0ff']]) { ring(R * r, S * w * 2.6, c, 0.22); ring(R * r, S * w, c, 0.95); }
      g.globalAlpha = 1;
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.4); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.3, 'rgba(190,130,255,0.75)'); gr.addColorStop(1, 'rgba(90,40,200,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.4, 0, TAU); g.fill();
    });
    EX.bassdrop = (p, a, b, dir) => {
      const L = lv(), nb = [4, 6, 8][L], SEG = 12, side = new V3(dir.z, 0, -dir.x), UP = new V3(0, 1, 0);
      const segCols = ['#18e0ff', '#2fc4ff', '#4fa0ff', '#6a88ff', '#7a7cff', '#9a5cff', '#c04dff', '#e040fb', '#ff2bd6', '#ff3d9a', '#ff5470', '#ffd23f'];
      const DROP = 0.42, BEAT = 0.4, NBEAT = 6, END = DROP + BEAT * NBEAT, dur = END + 0.45, c = at(p, 0, 3.3, 0);
      // the build-up: a rising glow and sparks drawn in
      FX.glow(c, '#b84dff', 14, 12, DROP + 0.1, { core: 0.4, grow: [0.2, 1.1], fade: 0.6, rise: 0.9 });
      FX.burst(c, 40, { colors: ['#ffffff', '#18e0ff', '#ff2bd6'], speed: [1, 3], size: [0.4, 0.05], life: [0.3, 0.5], radius: 6, drag: 2, shape: FX.S.flare });
      for (let i = 1; i < 4; i++) FX.after(i * 0.1, () => FX.shake(0.12 * i)); // (a rumble building up under it)
      const bars = [];
      for (const sd of [-1, 1]) for (let i = 0; i < nb; i++) bars.push({ x: sd * (7.2 + (i + 0.5) * (14 / nb)), lvl: 0, cap: 0, ph: Math.random() * TAU, f: U.rand(5, 9), w: 1 - (i / nb) * 0.45 });
      for (let k = 0; k < NBEAT; k++) {
        FX.after(DROP + k * BEAT, () => {
          const col = k % 2 ? '#18e0ff' : '#ff2bd6';
          // (every beat shakes the screen: the drop hardest, then a thump a beat, dying down. 2026-12-09, user: "bass
          // drop shake the screen")
          FX.thump(k ? 1.05 - k * 0.09 : 1.9); FX.shake(k ? 0.75 : 1.6);
          FX.ring(new V3(p.x, 0.3, p.z), col, k ? 22 : 30, 0.7, 'y', 0.6);
          FX.ring(c, k % 2 ? '#ff2bd6' : '#18e0ff', 11, 0.45, 'z', 0.35);
          FX.burst(c, k ? 26 : 120, { colors: ['#ffffff', '#18e0ff', '#ff2bd6', '#b84dff'], speed: k ? [6, 12] : [10, 24], size: [0.8, 0.08], life: [0.4, 0.9], drag: 1.2, shape: FX.S.flare });
          // sparks off the tops of a few bars
          for (let j = 0; j < 3; j++) { const br = bars[(Math.random() * bars.length) | 0]; FX.burst(new V3(p.x, 0, p.z).addScaledVector(dir, 1.2).addScaledVector(side, br.x).add(UP.clone().multiplyScalar(0.4 + br.lvl * 1.1)), 8, { colors: ['#ffffff', segCols[Math.min(SEG - 1, br.lvl | 0)]], speed: [2, 6], size: [0.5, 0.05], life: [0.4, 0.8], grav: 6, up: 0.8, shape: FX.S.spark }); }
          if (!k) { FX.flash(c, '#ffffff', 11, 0.4); FX.glow(c, '#ff2bd6', 30, 24, 0.9, { core: 1, grow: [0.3, 1.2] }); }
          FX.lightFlash(p, col, k ? 8 : 14, 10);
        });
      }
      if (!FX.scene) return;
      // the bars: segments 1.1 m apart, each bank 14 m wide just off the goal line
      const n = bars.length * (SEG + 1), mat = new THREE.MeshBasicMaterial({ map: ledTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const mesh = new THREE.InstancedMesh(box(), mat, n);
      mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.renderOrder = 4;
      for (let i = 0; i < bars.length; i++) for (let j = 0; j <= SEG; j++) mesh.setColorAt(i * (SEG + 1) + j, C(j < SEG ? segCols[j] : '#ffffff'));
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, UP, dir)), m4 = new THREE.Matrix4(), s3 = new V3(), ps = new V3();
      const base = new V3(p.x, 0, p.z).addScaledVector(dir, 1.2), bw = (14 / nb) * 0.78;
      // the speaker in the goal mouth
      const gp = facing(at(p, 0, 3.3, 0).addScaledVector(dir, 0.4), dir), spk = card(gp, speakerTex(), true, 5);
      gp.add(mesh);
      // (the bars are placed in world space: undo the group's transform for them)
      const inv = gp.matrixWorld.clone().invert(), toLocal = new THREE.Matrix4();
      const level = (br, T) => {
        if (T < DROP) { const bu = T / DROP; return SEG * (0.08 + 0.32 * bu * bu) * (0.55 + 0.45 * Math.abs(Math.sin(T * br.f * 2.2 + br.ph))); }
        const tb = (T - DROP) % BEAT, hit = Math.exp(-tb * 4.5), env = T > END ? Math.max(0, 1 - (T - END) / 0.35) : 1;
        return SEG * env * br.w * (0.36 + 0.64 * hit) * (0.84 + 0.16 * Math.sin(T * br.f + br.ph));
      };
      const upd = (k, dt) => {
        const T = k * dur;
        for (let i = 0; i < bars.length; i++) {
          const br = bars[i], lvl = Math.min(SEG, level(br, T));
          br.lvl = lvl; br.cap = lvl > br.cap ? lvl : Math.max(lvl, br.cap - (dt || 0) * 7);
          for (let j = 0; j <= SEG; j++) {
            let y = 0.4 + j * 1.1, h = 0;
            if (j < SEG) h = 0.82 * Math.max(0, Math.min(1, lvl - j));
            else { y = 0.55 + br.cap * 1.1; h = br.cap > 0.4 ? 0.22 : 0; }
            ps.copy(base).addScaledVector(side, br.x); ps.y = y;
            m4.compose(ps, q, s3.set(h > 0 ? bw : 0, h, h > 0 ? 0.8 : 0));
            mesh.setMatrixAt(i * (SEG + 1) + j, toLocal.multiplyMatrices(inv, m4));
          }
        }
        mesh.instanceMatrix.needsUpdate = true;
        // the speaker thumps on every beat
        const tb = T < DROP ? 1 : (T - DROP) % BEAT, hit = T < DROP ? 0 : Math.exp(-tb * 9);
        spk.scale.setScalar(8.2 * (0.55 + 0.45 * ease(T / 0.3)) * (1 + 0.3 * hit));
        spk.material.opacity = (T < DROP ? 0.35 + 0.4 * (T / DROP) : 0.75 + 0.25 * hit) * Math.max(0, Math.min(1, (dur - T) / 0.35));
      };
      upd(0, 0);
      FX.mesh(gp, dur, upd, disposeAll(gp));
    };

    // ---------------------------------------------------------------- Ink Circle
    // A sheet of rice paper opens in the goal mouth and one sweep of a big brush paints a circle of black ink on it,
    // heavy and wet where it starts, dry and broken where it lifts off; ink spatters everywhere and a red seal is
    // stamped beside it. The stroke is a ring revealed round its length (its draw range grows), so it's one draw call.
    const INK0 = Math.PI * 0.62, INKSPAN = TAU * 0.92;
    const inkRingTex = () => pic('inkring', low() ? 256 : 512, (g, S) => {
      const cx = S / 2, R = S / 2, rnd = U.rng(21), pt = (r, th) => [cx + r * Math.cos(th), cx - r * Math.sin(th)];
      // the stroke's middle line and width along it (0 = where the brush lands, 1 = where it lifts)
      const mid = (s) => R * (0.79 + 0.025 * Math.sin(s * 9.5) + 0.02 * s), wid = (s) => R * (0.16 + 0.12 * Math.pow(1 - s, 0.8)) * (s < 0.04 ? 0.75 + s * 6 : 1);
      const N = S > 300 ? 260 : 150;
      // the wet body: filled between its two edges, the edges a little ragged
      g.fillStyle = '#0b0b0d'; g.beginPath();
      for (let i = 0; i <= N; i++) { const s = (i / N) * 0.82, th = INK0 + s * INKSPAN, [x, y] = pt(mid(s) + wid(s) * (0.5 + (rnd() - 0.5) * 0.06), th); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      for (let i = N; i >= 0; i--) { const s = (i / N) * 0.82, th = INK0 + s * INKSPAN, [x, y] = pt(mid(s) - wid(s) * (0.5 + (rnd() - 0.5) * 0.06), th); g.lineTo(x, y); }
      g.closePath(); g.fill();
      // the blob where the brush landed
      { const [x, y] = pt(mid(0.01), INK0 + 0.01 * INKSPAN); g.beginPath(); g.arc(x, y, wid(0.02) * 0.62, 0, TAU); g.fill(); }
      // the bristles: lines through the stroke, breaking up toward its end (the dry brush)
      const nb = S > 300 ? 44 : 26;
      g.lineCap = 'round';
      for (let k = 0; k < nb; k++) {
        const off = k / (nb - 1) - 0.5, dry = 0.55 + rnd() * 0.4, lw = (R * 0.3 / nb) * (0.9 + rnd() * 0.9);
        g.strokeStyle = '#0b0b0d'; g.lineWidth = lw;
        let on = false;
        for (let i = 0; i <= N; i++) {
          const s = 0.6 + (i / N) * 0.4, th = INK0 + s * INKSPAN, gone = s > dry ? (s - dry) / (1.02 - dry) : 0;
          const draw = rnd() > gone * 1.25 && Math.abs(off) < 0.5 * (1 - 0.35 * Math.max(0, (s - 0.8) / 0.2));
          const [x, y] = pt(mid(s) + off * wid(s), th);
          if (draw && on) g.lineTo(x, y); else if (draw) { g.beginPath(); g.moveTo(x, y); on = true; }
          if ((!draw || i === N) && on) { g.stroke(); on = false; }
        }
      }
      // pale streaks through the wet part where the bristles parted
      g.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < (S > 300 ? 16 : 9); k++) {
        const off = (rnd() - 0.5) * 0.8, s0 = rnd() * 0.5, s1 = s0 + 0.08 + rnd() * 0.25;
        g.strokeStyle = 'rgba(0,0,0,' + (0.25 + rnd() * 0.35) + ')'; g.lineWidth = Math.max(1, R * 0.006); g.beginPath();
        for (let s = s0; s <= s1; s += 0.01) { const [x, y] = pt(mid(s) + off * wid(s), INK0 + s * INKSPAN); s === s0 ? g.moveTo(x, y) : g.lineTo(x, y); }
        g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
      // a few flicks of ink thrown off the stroke
      g.fillStyle = '#0b0b0d';
      for (let i = 0; i < 26; i++) { const s = rnd(), th = INK0 + s * INKSPAN + (rnd() - 0.5) * 0.08, r = mid(s) + (rnd() < 0.5 ? -1 : 1) * (wid(s) * 0.55 + rnd() * R * 0.08), [x, y] = pt(r, th); g.beginPath(); g.arc(x, y, R * (0.004 + rnd() * 0.012), 0, TAU); g.fill(); }
    });
    const paperTex = () => pic('ricepaper', low() ? 128 : 256, (g, S) => {
      const c = S / 2, rnd = U.rng(5);
      const gr = g.createRadialGradient(c, c, 0, c, c, c);
      gr.addColorStop(0, 'rgba(250,244,228,0.96)'); gr.addColorStop(0.82, 'rgba(244,236,214,0.94)'); gr.addColorStop(0.93, 'rgba(236,226,200,0.6)'); gr.addColorStop(1, 'rgba(236,226,200,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
      // fibres
      g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(170,150,110,0.16)'; g.lineWidth = 1;
      for (let i = 0; i < 90; i++) { const x = rnd() * S, y = rnd() * S, a = rnd() * TAU, l = S * (0.02 + rnd() * 0.05); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 1) * l, y + Math.sin(a + 1) * l, x + Math.cos(a) * l * 2, y + Math.sin(a) * l * 2); g.stroke(); }
    });
    const sealTex = () => pic('seal', 128, (g, S) => {
      const rnd = U.rng(9), m = S * 0.08;
      g.fillStyle = '#c4161c';
      g.beginPath(); g.moveTo(m, m); g.lineTo(S - m, m + 2); g.lineTo(S - m - 1, S - m); g.lineTo(m + 2, S - m - 1); g.closePath(); g.fill();
      // carved lines (an abstract mark, not lettering), the stamp's worn speckle
      g.strokeStyle = '#f6e8dc'; g.lineWidth = S * 0.06; g.lineCap = 'square';
      g.beginPath(); g.moveTo(S * 0.26, S * 0.28); g.lineTo(S * 0.74, S * 0.28); g.moveTo(S * 0.5, S * 0.28); g.lineTo(S * 0.5, S * 0.74); g.moveTo(S * 0.28, S * 0.5); g.lineTo(S * 0.42, S * 0.5); g.moveTo(S * 0.58, S * 0.5); g.lineTo(S * 0.74, S * 0.5); g.moveTo(S * 0.26, S * 0.74); g.lineTo(S * 0.74, S * 0.74); g.stroke();
      g.strokeStyle = '#f6e8dc'; g.lineWidth = S * 0.03; g.strokeRect(S * 0.15, S * 0.15, S * 0.7, S * 0.7);
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 140; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.3 + rnd() * 0.6) + ')'; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 2); }
    });
    const inkRingGeo = {};
    const inkRingG = (segs) => inkRingGeo[segs] || (inkRingGeo[segs] = (() => { const g = new THREE.RingGeometry(0.55, 1.0, segs, 1, INK0 - 0.06, INKSPAN + 0.14); g.userData.shared = true; return g; })());
    EX.inkcircle = (p, a, b, dir) => {
      const R = 7.4, cen = at(p, 0, 4.2, 0).addScaledVector(dir, 1.2), ink = ['#060608', '#111114', '#1c1c20'];
      FX.flash(cen, '#fff8ea', 7, 0.3);
      // (a soft light behind the paper, so the black ink stands out at night too; Very Low has the paper alone)
      if (!potato()) FX.glow(cen, '#fff4dc', 34, 30, 2.4, { core: 0.2, grow: [0.6, 1.05], fade: 1.2, peak: 0.55, travel: 0 });
      FX.ring(cen, '#fff2d8', 16, 0.8, 'z', 0.5);
      // ink thrown off where the brush lands, then a spray all round as it sweeps
      const land = cen.clone().add(new V3(Math.cos(INK0) * R * 0.8, Math.sin(INK0) * R * 0.8, 0));
      FX.burst(land, 40, { colors: ink, speed: [5, 14], size: [1.3, 0.8], life: [0.8, 1.4], grav: 14, drag: 0.6, blend: 'alpha', alpha: 1, shape: FX.S.splat, spin: 3 });
      FX.after(0.3, () => FX.burst(cen, 90, { colors: ink, speed: [8, 20], size: [0.7, 0.5], life: [0.8, 1.5], grav: 12, drag: 0.7, blend: 'alpha', alpha: 1, shape: FX.S.light, radius: R * 0.8 }));
      FX.after(0.68, () => FX.burst(cen.clone().add(new V3(0, -R * 0.62, 0)), 30, { colors: ['#ff3b30', '#ffffff', '#c4161c'], speed: [4, 10], size: [0.6, 0.05], life: [0.5, 0.9], drag: 1.4, shape: FX.S.flare }));
      if (!potato()) FX.after(0.5, () => { for (let i = 0; i < 5; i++) FX.sprite(new V3(p.x + U.rand(-9, 9), 0.07, p.z).addScaledVector(dir, U.rand(4, 14)), FX.S.splat, '#08080a', U.rand(2.5, 5), 2.2, { flat: true, alpha: true, grow: [0.4, 1], fade: 1.2, rot: Math.random() * TAU, peak: 0.85 }); });
      if (!FX.scene) return;
      const gp = facing(cen, dir), segs = low() ? 48 : 96;
      const paperM = card(gp, paperTex(), false, 5);
      const ring = new THREE.Mesh(inkRingG(segs), cardMat(inkRingTex(), false)); ring.renderOrder = 6; ring.scale.setScalar(R); ring.position.z = 0.05; gp.add(ring);
      const seal = card(gp, sealTex(), false, 7); seal.position.set(R * 0.62, -R * 0.66, 0.1);
      const dur = 2.9, idx = inkRingG(segs).index.count;
      const upd = (k) => {
        const T = k * dur, out = 1 - ramp(2.2, 2.85, T);
        paperM.scale.setScalar(R * 2.35 * (0.7 + 0.3 * ease(T / 0.2))); paperM.material.opacity = 0.92 * ramp(0, 0.12, T) * out;
        ring.geometry.setDrawRange(0, Math.ceil(ease(ramp(0.1, 0.62, T) * 1.02) * segs) * 6 || 0);
        ring.material.opacity = ramp(0.08, 0.12, T) * out;
        const sk = ramp(0.68, 0.8, T);
        seal.scale.setScalar(sk > 0 ? R * 0.36 * (1.7 - 0.7 * ease(sk)) : 0.001); seal.material.opacity = Math.min(1, sk * 2) * out;
      };
      upd(0);
      FX.mesh(gp, dur, upd, () => { ring.geometry.setDrawRange(0, idx); disposeAll(gp)(); });
    };

    // ---------------------------------------------------------------- Totality
    // A total eclipse over the goal: the light round it dims, a black moon slides across a blazing sun, a flash of
    // light bursts off its edge, then the sun's pearly crown of streamers flares out round the dark disc and stars
    // come out; it slides on and the light comes back with a second flash. Four cards.
    const sunTex = () => pic('sun', low() ? 128 : 256, (g, S) => {
      const c = S / 2, gr = g.createRadialGradient(c, c, 0, c, c, c);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.62, '#fff8e0'); gr.addColorStop(0.76, '#ffe08a'); gr.addColorStop(0.8, 'rgba(255,190,90,0.7)'); gr.addColorStop(0.9, 'rgba(255,150,60,0.22)'); gr.addColorStop(1, 'rgba(255,130,40,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    });
    const moonTex = () => pic('moon', low() ? 128 : 256, (g, S) => {
      const c = S / 2, gr = g.createRadialGradient(c * 0.92, c * 0.9, 0, c, c, S * 0.48);
      gr.addColorStop(0, '#0d1018'); gr.addColorStop(0.97, '#020204'); gr.addColorStop(1, 'rgba(2,2,4,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(c, c, S * 0.48, 0, TAU); g.fill();
    });
    const coronaTex = () => pic('corona', low() ? 256 : 512, (g, S) => {
      const c = S / 2, R = S / 2, rnd = U.rng(17);
      g.translate(c, c); g.globalCompositeOperation = 'lighter';
      // the inner crown: a bright glow just off the disc, fading out
      let gr = g.createRadialGradient(0, 0, R * 0.3, 0, 0, R * 0.78);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.3, 'rgba(225,235,255,0.55)'); gr.addColorStop(1, 'rgba(200,215,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.78, 0, TAU); g.fill();
      // streamers: thin tapering rays, longest in four lobes
      for (let i = 0; i < (S > 300 ? 260 : 150); i++) {
        const lobe = i % 3 === 0, a = lobe ? ((i / 3) % 4) * (Math.PI / 2) + 0.35 + (rnd() - 0.5) * 0.6 : rnd() * TAU, r0 = R * 0.36;
        const len = R * (lobe ? 0.35 + rnd() * 0.6 : 0.15 + rnd() * 0.35), w = R * (0.006 + rnd() * 0.02), cs = Math.cos(a), sn = Math.sin(a);
        const lg = g.createLinearGradient(cs * r0, sn * r0, cs * (r0 + len), sn * (r0 + len));
        lg.addColorStop(0, 'rgba(240,244,255,' + (0.25 + rnd() * 0.35) + ')'); lg.addColorStop(1, 'rgba(240,244,255,0)');
        g.fillStyle = lg; g.beginPath(); g.moveTo(cs * r0 - sn * w, sn * r0 + cs * w); g.lineTo(cs * (r0 + len), sn * (r0 + len)); g.lineTo(cs * r0 + sn * w, sn * r0 - cs * w); g.closePath(); g.fill();
      }
      // a thin rose-red rim right at the disc's edge, and a few small flames off it
      g.strokeStyle = 'rgba(255,90,130,0.85)'; g.lineWidth = R * 0.014; g.beginPath(); g.arc(0, 0, R * 0.375, 0, TAU); g.stroke();
      for (let i = 0; i < 5; i++) { const a = rnd() * TAU, h = R * (0.03 + rnd() * 0.04); g.fillStyle = 'rgba(255,80,120,0.8)'; g.beginPath(); g.ellipse(Math.cos(a) * (R * 0.375 + h * 0.5), Math.sin(a) * (R * 0.375 + h * 0.5), h, h * 0.45, a, 0, TAU); g.fill(); }
    });
    const darkTex = () => pic('eclipsedark', 128, (g, S) => {
      const c = S / 2, gr = g.createRadialGradient(c, c, 0, c, c, c);
      gr.addColorStop(0, 'rgba(2,3,10,0.95)'); gr.addColorStop(0.45, 'rgba(3,5,16,0.8)'); gr.addColorStop(1, 'rgba(4,6,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    });
    // The blackout (2026-12-09, user: "make it so that totality slowly makes the whole screen black except the little sun
    // left"): one quad over the whole view. As the moon slides across, everything else sinks into black, until all
    // that's left is a thin burning ring of sun with a bead of light on its edge. Drawn over everything where the
    // explosion is on your screen (or at the screen's edge on that side when you're looking away).
    const TOT_F = `varying vec2 vS; uniform vec2 uSun; uniform float uAsp; uniform float uR; uniform float uDark; uniform vec2 uMoon; uniform float uOn; uniform float uCor; uniform float uBead; uniform float uT; uniform float uGain;
      void main() {
        vec2 p = (vS - uSun) * vec2(uAsp, 1.0) / uR;
        float d = length(p), dm = length(p - uMoon), an = atan(p.y, p.x);
        float moon = smoothstep(0.985, 1.015, dm);
        // what's left of the sun's face, hotter toward the middle, and the light spilling off it
        float face = smoothstep(1.02, 0.97, d) * moon;
        float bare = clamp(length(uMoon) * 0.5, 0.0, 1.0);
        vec3 lit = vec3(1.0, 0.86, 0.5) * face * 2.6;
        float out1 = max(0.0, d - 1.0);
        lit += vec3(1.0, 0.6, 0.22) * exp(-out1 * 1.5) * (0.12 + 0.75 * bare) * step(1.0, d) * moon;
        // the crown: pearly streamers round the black disc, and the thin red rim
        float st = 0.55 + 0.25 * sin(an * 4.0 + 0.6) + 0.12 * sin(an * 11.0 - uT * 0.3) + 0.08 * sin(an * 23.0 + uT * 0.5);
        lit += vec3(0.82, 0.88, 1.0) * uCor * st * exp(-out1 * 2.6) * step(1.0, d) * 1.15;
        lit += vec3(1.0, 0.32, 0.36) * uCor * exp(-abs(d - 1.0) * 46.0) * 0.9;
        // the last of the sun: a bead on the edge, flaring
        vec2 b = p - vec2(0.83, 0.56); float bd = length(b);
        lit += vec3(1.0, 0.93, 0.74) * uBead * (exp(-bd * bd * 34.0) * 3.2 + 0.22 / (1.0 + bd * bd * 9.0) + 0.5 * exp(-abs(b.y) * 26.0) * exp(-abs(b.x) * 1.5));
        // the arc of sunlight left along that edge
        float arc = exp(-abs(d - 1.0) * 30.0) * pow(max(0.0, dot(normalize(p + vec2(1e-4)), vec2(0.83, 0.56))), 7.0);
        lit += vec3(1.0, 0.82, 0.5) * uBead * arc * 2.0;
        float disc = smoothstep(1.02, 0.97, d) * uOn;
        gl_FragColor = linearToOutputTexel(vec4(lit * uOn * uGain, 1.0));
        gl_FragColor.a = max(uDark, disc);
      }`;
    const blackout = (cen) => {
      const u = { uSun: { value: new THREE.Vector2() }, uAsp: { value: 1.7 }, uR: { value: 0.2 }, uDark: { value: 0 }, uMoon: { value: new THREE.Vector2(-2.6, -1.7) }, uOn: { value: 0 }, uCor: { value: 0 }, uBead: { value: 0 }, uT: { value: 0 }, uGain: { value: 1 } };
      const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vS; void main(){ vS = position.xy * 2.0; gl_Position = vec4(vS, 0.0, 1.0); }', fragmentShader: TOT_F, transparent: true, depthTest: false, depthWrite: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, toneMapped: false });
      const o = new THREE.Mesh(quad(), m), v = new V3();
      o.frustumCulled = false; o.renderOrder = 950; o.userData.sh = 0.6;
      o.onBeforeRender = (r, sc, cam) => {
        v.copy(cen).applyMatrix4(cam.matrixWorldInverse);
        const dist = Math.max(3, v.length()), pe = cam.projectionMatrix.elements, back = v.z > -0.5;
        let x = (v.x * pe[0]) / Math.max(0.5, Math.abs(v.z)), y = (v.y * pe[5]) / Math.max(0.5, Math.abs(v.z));
        // (off the screen: slide it in to the edge on the side it's on)
        if (back && Math.abs(x) < 0.9) x = x < 0 ? -0.9 : 0.9;
        u.uAsp.value = pe[5] / pe[0];
        u.uR.value = U.clamp((4.2 * pe[5]) / dist, 0.1, 0.3) * o.userData.sh;
        const mx = 1 - (u.uR.value * 1.25) / u.uAsp.value, my = 1 - u.uR.value * 1.25;
        u.uSun.value.set(U.clamp(x, -mx, mx), U.clamp(y, -my * 0.75, my));
        m.uniformsNeedUpdate = true;
      };
      return { o, u, m };
    };
    EX.eclipse = (p, a, b, dir) => {
      if (FX.quiet && !FX.warming) { eclipseCards(p, a, b, dir); return; }
      const cen = at(p, 0, 4.8, 0).addScaledVector(dir, 1.5), FULL = 2.25, dur = 4.4;
      FX.flash(cen, '#fff4d0', 6, 0.3);
      FX.glow(cen, '#ffd27a', 22, 20, 1.1, { core: 0.6, grow: [0.5, 1.1], fade: 2, travel: 0 });
      FX.burst(cen, 90, { colors: ['#fff3c4', '#ffd27a', '#ffb347', a], speed: [5, 15], size: [0.5, 0.06], life: [0.9, 1.9], drag: 1.2, shape: FX.S.spark });
      FX.ring(cen, '#ffe9b0', 22, 1.1, 'z', 0.45);
      if (!FX.scene) return;
      const B = blackout(cen), u = B.u, gain = (BL.Post && BL.Post.wanted && BL.Post.wanted()) ? 1.5 : 1;
      FX.after(FULL, () => { FX.shake(0.5); });
      FX.mesh(B.o, dur, (k) => {
        const T = k * dur, end = 1 - ramp(3.7, 4.3, T), cov = ease(ramp(0.1, FULL, T)) * 0.35 + ramp(0.1, FULL, T) * 0.65;
        u.uT.value = T; u.uOn.value = ramp(0, 0.2, T) * end; u.uGain.value = gain;
        // the moon comes in from the lower left and stops dead over the sun, a hair off to the side
        u.uMoon.value.set(-2.5 * (1 - cov) - 0.012, -1.65 * (1 - cov) - 0.008);
        u.uBead.value = ramp(FULL - 0.35, FULL + 0.1, T) * (1 - 0.35 * ramp(FULL + 0.3, 3.7, T)) * end;
        u.uCor.value = ramp(FULL - 0.2, FULL + 0.5, T) * end;
        // the dark: creeps in with the moon, all the way to black (the bright HDR picture needs to go further down before
        // it looks dark, so there it follows a steeper curve)
        const q = ramp(0.25, FULL + 0.15, T), dk = q * q * (3 - 2 * q);
        u.uDark.value = (gain > 1 ? 1 - Math.pow(1 - dk, 2.6) : dk) * end;
        B.o.userData.sh = 1 - 0.38 * ramp(0.6, FULL + 0.6, T);
      }, () => B.m.dispose());
    };
    // (the item picture in the garage: the sun, moon and crown as cards)
    const eclipseCards = (p, a, b, dir) => {
      const cen = at(p, 0, 4.4, 0).addScaledVector(dir, 1.5), TOT = 0.8, OFF = 2.35;
      FX.flash(cen, '#fff4d0', 6, 0.3);
      FX.glow(cen, '#ffd27a', 22, 20, 0.9, { core: 0.6, grow: [0.5, 1.1], fade: 2, travel: 0 });
      // second contact: the flash off the edge, the crown, stars, a ring of light
      const gp = FX.scene ? facing(cen, dir) : null, edge = (x, y) => (gp ? gp.localToWorld(new V3(x, y, 0.3)) : cen.clone());
      FX.after(TOT - 0.03, () => {
        const q = edge(3.0, 1.6);
        FX.sprite(q, FX.S.flare, '#ffffff', 11, 0.7, { grow: [0.5, 1.3], fade: 2 });
        FX.glow(q, '#fff6e0', 12, 12, 0.5, { core: 1, travel: 0 });
        FX.ring(cen, '#ffe9b0', 20, 1.1, 'z', 0.45);
        FX.burst(cen, 120, { colors: ['#fff3c4', '#ffd27a', '#ffffff'], speed: [6, 16], size: [0.5, 0.06], life: [0.8, 1.6], drag: 1.4, shape: FX.S.spark });
        FX.burst(cen, potato() ? 40 : 80, { colors: ['#ffffff', '#dfe8ff', '#fff2c8'], speed: [0.1, 0.8], size: [0.6, 0.45], life: [1.5, 2.0], radius: 24, shape: 15 });
        FX.lightFlash(cen, '#fff2d0', 12, 6);
      });
      // third contact: the other edge flashes as the light comes back
      FX.after(OFF, () => { const q = edge(-3.0, -1.4); FX.sprite(q, FX.S.flare, '#ffffff', 9, 0.6, { grow: [0.5, 1.2], fade: 2 }); FX.glow(q, '#fff6e0', 10, 10, 0.45, { core: 1, travel: 0 }); });
      if (!gp) return;
      const dark = potato() ? null : card(gp, darkTex(), false, 3);
      const sun = card(gp, sunTex(), true, 4), crown = card(gp, coronaTex(), true, 5), moon = card(gp, moonTex(), false, 6);
      sun.position.z = -0.1; crown.position.z = 0.05; moon.position.z = 0.15;
      const dur = 3.1;
      const upd = (k) => {
        const T = k * dur, back = 1 - ramp(2.5, 3.05, T);
        if (dark) { dark.scale.setScalar(52); dark.material.opacity = 0.85 * ease(ramp(0.15, TOT, T)) * (1 - ramp(OFF, 2.95, T)); }
        sun.scale.setScalar(8.6 * (0.6 + 0.4 * ease(T / 0.15))); sun.material.opacity = ramp(0, 0.1, T) * back;
        // the moon slides in from the left, rests, and slides on to the right
        const mx = T < TOT ? -7.5 * (1 - ease(ramp(0.12, TOT, T))) : 7.5 * Math.pow(ramp(OFF - 0.05, 3.0, T), 1.6);
        moon.position.x = mx; moon.scale.setScalar(7.4); moon.material.opacity = Math.pow(Math.max(0, 1 - Math.abs(mx) / 8), 0.6);
        const ck = ramp(TOT - 0.08, TOT + 0.15, T) * (1 - ramp(OFF - 0.15, OFF + 0.2, T));
        crown.scale.setScalar(8.6 + 11 * ease(ramp(TOT - 0.08, TOT + 0.9, T))); crown.material.opacity = ck; crown.rotation.z = T * 0.12;
      };
      upd(0);
      FX.mesh(gp, dur, upd, disposeAll(gp));
    };

    // ---------------------------------------------------------------- Rose Window
    // A great round window of stained glass glows into the goal mouth with beams of coloured light falling out of it
    // across the pitch, then it shatters into hundreds of shards of glass in every jewel colour. The window is one
    // card, the beams one mesh, the shards the shared tumbling debris.
    const JEWEL = ['#d81b3c', '#1e56d8', '#1f9d4a', '#f2a81d', '#8e2bd0', '#0fa3b1', '#e8590c'];
    const roseTex = () => pic('rosewindow', low() ? 256 : 512, (g, S) => {
      const c = S / 2, R = S * 0.48, rnd = U.rng(33), lead = '#121214', lw = Math.max(1.5, S * 0.008);
      g.translate(c, c);
      // the stone tracery ring and the deep blue ground of the glass
      g.fillStyle = '#d9d0bd'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
      g.fillStyle = '#163a9a'; g.beginPath(); g.arc(0, 0, R * 0.93, 0, TAU); g.fill();
      const pane = (path, col) => { path(); g.fillStyle = col; g.fill(); g.strokeStyle = lead; g.lineWidth = lw; g.stroke(); };
      // sixteen roundels round the rim, each with a little four-petal flower
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU, x = Math.cos(a) * R * 0.81, y = Math.sin(a) * R * 0.81, r = R * 0.105;
        pane(() => { g.beginPath(); g.arc(x, y, r, 0, TAU); }, i % 2 ? '#d81b3c' : '#f2a81d');
        for (let j = 0; j < 4; j++) { const b2 = a + (j / 4) * TAU + Math.PI / 4; pane(() => { g.beginPath(); g.ellipse(x + Math.cos(b2) * r * 0.42, y + Math.sin(b2) * r * 0.42, r * 0.34, r * 0.2, b2, 0, TAU); }, i % 2 ? '#ffd23f' : '#1e56d8'); }
      }
      // twelve pointed petals from the centre, each with a lighter one inside it
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU, col = JEWEL[i % JEWEL.length];
        const petal = (r0, r1, w) => () => { const cs = Math.cos(a), sn = Math.sin(a), px = -sn, py = cs; g.beginPath(); g.moveTo(cs * r0 + px * w * 0.35, sn * r0 + py * w * 0.35); g.quadraticCurveTo(cs * (r0 + r1) * 0.5 + px * w * 1.25, sn * (r0 + r1) * 0.5 + py * w * 1.25, cs * r1, sn * r1); g.quadraticCurveTo(cs * (r0 + r1) * 0.5 - px * w * 1.25, sn * (r0 + r1) * 0.5 - py * w * 1.25, cs * r0 - px * w * 0.35, sn * r0 - py * w * 0.35); g.closePath(); };
        pane(petal(R * 0.22, R * 0.69, R * 0.2), col);
        pane(petal(R * 0.33, R * 0.6, R * 0.09), U.shade(col, 0.45));
      }
      // the rosette in the middle
      pane(() => { g.beginPath(); g.arc(0, 0, R * 0.22, 0, TAU); }, '#f2a81d');
      for (let j = 0; j < 8; j++) { const b2 = (j / 8) * TAU; pane(() => { g.beginPath(); g.ellipse(Math.cos(b2) * R * 0.12, Math.sin(b2) * R * 0.12, R * 0.075, R * 0.045, b2, 0, TAU); }, j % 2 ? '#d81b3c' : '#8e2bd0'); }
      pane(() => { g.beginPath(); g.arc(0, 0, R * 0.05, 0, TAU); }, '#ffffff');
      // the glass's own streaks and bubbles, and light coming through brighter at the top left
      g.save(); g.beginPath(); g.arc(0, 0, R * 0.93, 0, TAU); g.clip();
      for (let i = 0; i < (S > 300 ? 900 : 400); i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'; g.fillRect((rnd() - 0.5) * 2 * R, (rnd() - 0.5) * 2 * R, 1 + rnd() * S * 0.012, 1 + rnd() * 2); }
      const hl = g.createRadialGradient(-R * 0.35, -R * 0.4, 0, -R * 0.35, -R * 0.4, R * 1.1); hl.addColorStop(0, 'rgba(255,255,255,0.3)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = hl; g.fillRect(-R, -R, 2 * R, 2 * R);
      g.restore();
      g.strokeStyle = '#8f8574'; g.lineWidth = lw; g.beginPath(); g.arc(0, 0, R * 0.93, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, R * 0.995, 0, TAU); g.stroke();
    });
    // the beams of light: boxes from the window out over the pitch, bright at the glass and fading away
    const beamGeo = (n, rnd) => {
      const list = [], m = new THREE.Matrix4(), col = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1); g.translate(0, 0, 0.5);
        const th = 0.3 + rnd() * 0.55, len = 20 + rnd() * 12, a = rnd() * TAU, r = 4.6 * Math.sqrt(rnd());
        g.scale(th, th, len);
        // (out of the window, a little spread, falling toward the floor)
        const d = new V3((rnd() - 0.5) * 0.35, -0.16 - rnd() * 0.12, 1).normalize(), x = new V3().crossVectors(new V3(0, 1, 0), d).normalize(), y = new V3().crossVectors(d, x);
        m.makeBasis(x, y, d).setPosition(Math.cos(a) * r, Math.sin(a) * r, 0.2);
        g.applyMatrix4(m);
        col.set(JEWEL[i % JEWEL.length]).lerp(new THREE.Color(1, 1, 1), 0.12);
        const P = g.attributes.position, cols = new Float32Array(P.count * 3), z0 = new V3();
        for (let k = 0; k < P.count; k++) { z0.fromBufferAttribute(P, k); const f = Math.max(0, 1 - z0.sub(new V3(Math.cos(a) * r, Math.sin(a) * r, 0.2)).dot(d) / len); cols[k * 3] = col.r * f * f * 0.75; cols[k * 3 + 1] = col.g * f * f * 0.75; cols[k * 3 + 2] = col.b * f * f * 0.75; }
        g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        g.deleteAttribute('uv'); g.deleteAttribute('normal');
        list.push(g);
      }
      const out = THREE.BufferGeometryUtils.mergeBufferGeometries(list); list.forEach((g) => g.dispose());
      return out;
    };
    EX.rosewindow = (p, a, b, dir) => {
      const cen = at(p, 0, 4.4, 0).addScaledVector(dir, 1.2), BREAK = 1.3, side = new V3(dir.z, 0, -dir.x);
      FX.flash(cen, '#fff6e0', 6, 0.3);
      FX.glow(cen, '#fff1d0', 30, 30, BREAK + 0.2, { core: 0.5, grow: [0.5, 1.05], fade: 0.8, peak: 0.7, travel: 0 });
      FX.burst(cen, 40, { colors: ['#ffffff', '#ffe9b0'], speed: [1, 4], size: [0.4, 0.05], life: [0.8, 1.3], radius: 6, drag: 1.5, shape: FX.S.flare });
      // (the shatter comes long after the first 0.2 s the match warm-up runs: one shard made now while warming keeps
      // the shards' shader built and kept, or the first goal would stall building it, about 0.1 s)
      if (FX.warming) FX.debris(cen, 1, { shape: 'shard', colors: ['#ffffff'], size: [0.5, 0.5], speed: [0, 0.1], life: 0.5 });
      FX.after(BREAK, () => {
        FX.flash(cen, '#ffffff', 10, 0.35);
        FX.debris(cen, potato() ? 30 : 56, { shape: 'shard', colors: JEWEL.concat(['#ffffff']), size: [0.55, 1.2], speed: [7, 20], life: 2.0, grav: 10, glow: 1.0, spec: 1.2, stretch: [1.35, 1.35, 0.14], spin: 9,
          from: (i, out) => { const an = Math.random() * TAU, r = 5.2 * Math.sqrt(Math.random()); return out.copy(cen).addScaledVector(side, Math.cos(an) * r).add(new V3(0, Math.sin(an) * r, 0)); } });
        FX.burst(cen, 140, { colors: ['#ffffff'].concat(JEWEL), speed: [8, 22], size: [0.7, 0.06], life: [0.6, 1.3], grav: 4, drag: 1, shape: FX.S.flare });
        FX.ring(cen, '#ffffff', 18, 0.6, 'z', 0.5);
        FX.lightFlash(cen, '#fff0d8', 14, 6);
      });
      if (!FX.scene) return;
      const gp = facing(cen, dir), win = card(gp, roseTex(), false, 6);
      const bg = beamGeo([3, 6, 10][lv()], U.rng(3 + ((Math.random() * 50) | 0))), bm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 });
      const beams = new THREE.Mesh(bg, bm); beams.renderOrder = 4; beams.frustumCulled = false; gp.add(beams);
      const dur = BREAK + 0.65;
      const upd = (k) => {
        const T = k * dur;
        win.scale.setScalar(T < BREAK ? 11.4 * (0.3 + 0.7 * ease(T / 0.4)) : 11.4 * (1 + (T - BREAK) * 0.6));
        win.material.opacity = T < BREAK ? ramp(0, 0.08, T) : Math.max(0, 1 - (T - BREAK) / 0.06);
        bm.opacity = ramp(0.3, 0.6, T) * (T < BREAK ? 1 : Math.max(0, 1 - (T - BREAK) / 0.4));
      };
      upd(0);
      FX.mesh(gp, dur, upd, disposeAll(gp));
    };

    // (the moment each one's item picture is taken round: js/carmodels.js explosionThumb)
    Object.assign(FX.THUMB_T || (FX.THUMB_T = {}), { lanterns: 1.5, paperflock: 0.9, bassdrop: 0.62, inkcircle: 0.85, eclipse: 1.15, rosewindow: 0.85 });
  }
  for (const [id, name, r] of [['lanterns', 'Lantern Drift', 'exotic'], ['paperflock', 'Paper Flock', 'import'], ['bassdrop', 'Bass Quake', 'veryrare'],
    ['inkcircle', 'Ink Circle', 'import'], ['eclipse', 'Totality', 'blackmarket'], ['rosewindow', 'Rose Window', 'exotic']]) item('explosion', id, name, r, { fx: id });

  // =============================================================== decals
  // Where things land (the decal canvas, W wide by H high, both sides of the car get the same picture):
  //   x  0 the tail ... 0.1-0.5 the roof ... 0.5-0.7 the windscreen ... 0.7-1 the hood, the nose at 1
  //   y  0 the centre line over the roof and hood ... ~0.3 the edge of the top ... 0.3-0.72 the sides ... 1 underneath
  // On the sides a canvas pixel is about 1.5 times taller than it is wide, so round things are drawn 1.5 times wider.
  // The all-over patterns (plaid, paisley, stained glass, gold mend) wrap round the car in one piece (M.WRAP1): their
  // picture repeats every half height, so the top-to-bottom cross-fade that makes them join (carmodels tileV) lands
  // on the same picture and leaves no ghost lines. Koi Pond swims along (M.MOVE2D, tiles both ways).
  const M = BL.Models;
  if (M && M.registerDecal) {
    const D = M.registerDecal, WHITE = '#f5f5f5';
    const pick = (acc, d) => (acc === WHITE ? d : acc);
    const col = (acc) => (acc === WHITE ? '#f6f6f8' : acc);
    const dark = (acc) => (acc === WHITE ? '#141416' : acc);
    const sh = (c, k) => U.shade(c, k), hexA = (c, a) => U.hexA(c, a);
    // (how light the car's paint is: the plain-colour ones swap black for white on dark paint and back on light paint)
    const lum = (c) => { const k = new THREE.Color(c); return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; };
    const onLight = (base, acc, light, darkC) => (acc !== WHITE ? acc : lum(base) > 0.62 ? darkC : light);
    const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // an ellipse k times wider than high (round on the car with k = 1.5)
    const E = (g, x, y, r, k) => { g.beginPath(); g.ellipse(x, y, Math.max(0.01, r * (k || 1.5)), Math.max(0.01, r), 0, 0, TAU); };
    // drawn on a wider canvas with a margin each side, then laid down three times a width apart: whatever runs off the
    // tail comes back on the nose (both: top and bottom too, for the one that moves both ways)
    const wrapC = {};
    const tiled = (both) => (fn) => (g, W, H, base, acc) => {
      const mx = Math.round(W * 0.35), my = both ? Math.round(H * 0.35) : 0, key = W + 'x' + H + (both ? 'b' : '');
      const B = wrapC[key] || (wrapC[key] = U.canvas(W + 2 * mx, H + 2 * my));
      B.g.setTransform(1, 0, 0, 1, 0, 0); B.g.globalCompositeOperation = 'source-over'; B.g.globalAlpha = 1; B.g.clearRect(0, 0, W + 2 * mx, H + 2 * my);
      B.g.save(); B.g.translate(mx, my); fn(B.g, W, H, base, acc); B.g.restore();
      for (const dx of [-1, 0, 1]) for (const dy of (both ? [-1, 0, 1] : [0])) g.drawImage(B.c, dx * W - mx, dy * H - my);
    };
    const TD = (name, fn) => D(name, tiled(false)(fn));
    // a pinstripe flourish: a line whose bend grows steadily, so it sweeps out and rolls up into a curl at the end
    // (x, y start; a heading; len length in canvas px; k how far it turns in all, in radians, + toward +y; w width)
    const flourish = (g, x, y, a, len, k, w, c) => {
      const n = 70; let th = a, px = x, py = y;
      g.strokeStyle = c; g.lineCap = 'round';
      for (let i = 1; i <= n; i++) {
        const s = i / n; th += (k * 3 * s * s) / n; // (turning faster and faster: k radians in all)
        const qx = px + (Math.cos(th) * len) / n, qy = py + (Math.sin(th) * len) / n / 1.5;
        g.lineWidth = Math.max(0.6, w * Math.pow(Math.sin(Math.PI * Math.min(1, s * 2.5)), 0.5) * (1 - 0.55 * s));
        g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke();
        px = qx; py = qy;
      }
    };
    const teardrop = (g, x, y, s, rot, c) => { g.save(); g.translate(x, y); g.scale(1.5, 1); g.rotate(rot); g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s * 0.55, -s * 0.2, s * 0.5, s * 0.55, 0, s * 0.6); g.bezierCurveTo(-s * 0.5, s * 0.55, -s * 0.55, -s * 0.2, 0, -s); g.fillStyle = c; g.fill(); g.restore(); };

    // ---- Paw Trail: a dog's paw prints trotting along each side from the tail to the front wheel, a few over the roof
    // and a pair across the hood
    const paw = (g, x, y, s, rot, c) => {
      g.save(); g.translate(x, y); g.scale(1.5, 1); g.rotate(rot); g.fillStyle = c;
      // the main pad (three soft lobes at the back), the four toes ahead of it (forward is +x)
      g.beginPath(); g.moveTo(s * 0.32, 0); g.bezierCurveTo(s * 0.34, -s * 0.5, -s * 0.1, -s * 0.62, -s * 0.34, -s * 0.42); g.quadraticCurveTo(-s * 0.5, -s * 0.2, -s * 0.4, 0);
      g.quadraticCurveTo(-s * 0.5, s * 0.2, -s * 0.34, s * 0.42); g.bezierCurveTo(-s * 0.1, s * 0.62, s * 0.34, s * 0.5, s * 0.32, 0); g.fill();
      for (const [ang, d, r] of [[-0.95, 0.66, 0.17], [-0.32, 0.78, 0.19], [0.32, 0.78, 0.19], [0.95, 0.66, 0.17]]) { g.beginPath(); g.ellipse(Math.cos(ang) * d * s, Math.sin(ang) * d * s, r * s * 1.12, r * s * 0.9, ang, 0, TAU); g.fill(); }
      g.restore();
    };
    D('pawtrail', (g, W, H, base, acc) => {
      const c = onLight(base, acc, '#f6f6f8', '#18181c'), s = H * 0.07, rnd = U.rng(4);
      for (let i = 0, x = W * 0.05; x < W * 0.68; i++, x += W * 0.066) paw(g, x, H * (0.52 + (i % 2 ? 0.075 : -0.02)) + (rnd() - 0.5) * H * 0.02, s, (rnd() - 0.5) * 0.25 + (i % 2 ? 0.08 : -0.08), c);
      for (const [u, v] of [[0.24, 0.16], [0.33, 0.07], [0.42, 0.17], [0.79, 0.07], [0.9, 0.15]]) paw(g, W * u, H * v, s * 0.95, (rnd() - 0.5) * 0.2, c);
    });

    // ---- Highland Plaid: a woven tartan in deep shades of the car's colour, crossed by fine gold and white lines
    D('plaid', (g, W, H, base, acc) => {
      const dk = sh(base, -0.58), md = sh(base, -0.28), ln = pick(acc, '#ffd23f'), nx = 8, ny = 6, px = W / nx, py = H / ny;
      // (bands as fractions of one repeat: start, end, colour, how strong) laid down both ways, so they cross
      const B = [[0, 0.3, dk, 0.5], [0.42, 0.58, md, 0.45], [0.35, 0.375, ln, 0.9], [0.625, 0.65, ln, 0.9], [0.84, 0.857, '#ffffff', 0.65]];
      for (const [a0, a1, c, al] of B) {
        g.fillStyle = hexA(c, al);
        for (let i = 0; i < nx; i++) g.fillRect((i + a0) * px, 0, Math.max(1, (a1 - a0) * px), H);
        for (let j = 0; j < ny; j++) g.fillRect(0, (j + a0) * py, W, Math.max(1, (a1 - a0) * py));
      }
      // the weave: a fine diagonal twill over it all
      g.strokeStyle = 'rgba(0,0,0,0.1)'; g.lineWidth = Math.max(1, W / 700);
      const st = W / 128;
      g.beginPath(); for (let x = -H; x < W + H; x += st) { g.moveTo(x, 0); g.lineTo(x + H, H); } g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.05)';
      g.beginPath(); for (let x = -H + st / 2; x < W + H; x += st) { g.moveTo(x, 0); g.lineTo(x + H, H); } g.stroke();
    });

    // ---- Halftone Fade: comic-book dots, big at the tail and shrinking to nothing by the doors, and a smaller fade
    // back from the nose
    D('halftone', (g, W, H, base, acc) => {
      const c = acc !== WHITE ? acc : lum(base) < 0.16 ? '#f2f2f2' : '#141416', sx = W / 60, sy = sx / 1.5;
      g.fillStyle = c;
      for (let j = 0, y = sy / 2; y < H; j++, y += sy) {
        for (let x = (j % 2) * sx / 2; x < W + sx; x += sx) {
          const u = x / W, f = Math.max(ss(0.62, 0.02, u), 0.75 * ss(0.84, 1.0, u)), r = (sx / 1.5) * 0.62 * f;
          if (r > 0.35) { E(g, x, y, r, 1.5); g.fill(); }
        }
      }
    });

    // ---- Pinstripe Scroll: hand-brushed pinstriping, a flourish spreading over the hood from the windscreen, scrolls
    // along the rear quarters and over the front wheels, in two colours
    D('pinscroll', (g, W, H, base, acc) => {
      const c1 = onLight(base, acc, '#f4f4f4', '#16161a'), c2 = acc === WHITE ? '#ff4a2e' : '#f4f4f4', w = Math.max(1.5, H * 0.015);
      // the hood (mirrored over the centre line, so it's one symmetrical flourish)
      flourish(g, W * 0.655, H * 0.012, 0, W * 0.3, 7, w, c1);
      flourish(g, W * 0.69, H * 0.045, 0.22, W * 0.2, 7.5, w * 0.85, c2);
      flourish(g, W * 0.985, H * 0.014, Math.PI, W * 0.16, -6.5, w * 0.85, c1);
      flourish(g, W * 0.835, H * 0.004, 1.1, W * 0.1, 5, w * 0.7, c2);
      teardrop(g, W * 0.78, H * 0.115, H * 0.024, 1.25, c1); teardrop(g, W * 0.94, H * 0.13, H * 0.018, -1.0, c2);
      // the rear quarter: two long sweeps back to the tail, one rolling down and one up, and a kick forward
      flourish(g, W * 0.42, H * 0.47, Math.PI, W * 0.4, -7, w, c1);
      flourish(g, W * 0.4, H * 0.52, Math.PI + 0.05, W * 0.32, 7, w * 0.85, c2);
      flourish(g, W * 0.43, H * 0.47, 0, W * 0.12, -6, w * 0.8, c1);
      teardrop(g, W * 0.445, H * 0.51, H * 0.022, 1.57, c2); teardrop(g, W * 0.2, H * 0.43, H * 0.016, 2.6, c1);
      // over the front wheel
      flourish(g, W * 0.705, H * 0.47, 0, W * 0.24, -6.5, w * 0.9, c1);
      flourish(g, W * 0.725, H * 0.515, 0.05, W * 0.18, 7, w * 0.75, c2);
      teardrop(g, W * 0.69, H * 0.495, H * 0.02, -1.57, c2);
    });

    // ---- Timber Panel: a station wagon's wooden sides, mahogany panels framed in pale ash along the doors and rear
    // quarters, every board with its own grain and the odd knot
    D('timber', (g, W, H, base, acc) => {
      const rnd = U.rng(12), ash = pick(acc, '#e8d6b0'), x0 = W * 0.06, x1 = W * 0.71, y0 = H * 0.41, y1 = H * 0.67, ft = H * 0.028;
      const rrect = (x, y, w2, h, r) => { g.beginPath(); g.moveTo(x + r * 1.5, y); g.lineTo(x + w2 - r * 1.5, y); g.quadraticCurveTo(x + w2, y, x + w2, y + r); g.lineTo(x + w2, y + h - r); g.quadraticCurveTo(x + w2, y + h, x + w2 - r * 1.5, y + h); g.lineTo(x + r * 1.5, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r * 1.5, y); g.closePath(); };
      const grain = (x, y, w2, h, cDark, n, al) => {
        g.save(); g.beginPath(); g.rect(x, y, w2, h); g.clip();
        for (let i = 0; i < n; i++) {
          const yy = y + (i / n) * h + (rnd() - 0.5) * (h / n), amp = h * (0.01 + rnd() * 0.03), f = 2 + rnd() * 5, ph = rnd() * TAU;
          g.strokeStyle = hexA(cDark, al * (0.4 + rnd() * 0.6)); g.lineWidth = Math.max(0.5, H * (0.0015 + rnd() * 0.003));
          g.beginPath(); for (let k = 0; k <= 40; k++) { const xx = x + (k / 40) * w2, v = yy + Math.sin((k / 40) * f + ph) * amp; k ? g.lineTo(xx, v) : g.moveTo(xx, v); } g.stroke();
        }
        g.restore();
      };
      // the ash frame
      rrect(x0, y0, x1 - x0, y1 - y0, H * 0.035); g.fillStyle = ash; g.fill();
      grain(x0, y0, x1 - x0, y1 - y0, sh(ash, -0.5), 26, 0.35);
      // two mahogany panels inside it, made of boards
      for (const [a0, a1] of [[x0 + ft * 1.5, W * 0.375], [W * 0.395, x1 - ft * 1.5]]) {
        const py0 = y0 + ft, py1 = y1 - ft;
        g.save(); rrect(a0, py0, a1 - a0, py1 - py0, H * 0.018); g.clip();
        const wd = g.createLinearGradient(0, py0, 0, py1); wd.addColorStop(0, '#9b5e2e'); wd.addColorStop(0.5, '#7c4520'); wd.addColorStop(1, '#5a2f12');
        g.fillStyle = wd; g.fillRect(a0, py0, a1 - a0, py1 - py0);
        const bw = W * 0.075;
        for (let bx = a0; bx < a1; bx += bw) {
          g.fillStyle = hexA(rnd() < 0.5 ? '#ffffff' : '#000000', 0.04 + rnd() * 0.05); g.fillRect(bx, py0, bw, py1 - py0);
          grain(bx, py0, bw, py1 - py0, '#2a1206', 14, 0.6);
          if (rnd() < 0.45) { const kx = bx + bw * (0.3 + rnd() * 0.4), ky = py0 + (py1 - py0) * (0.3 + rnd() * 0.4); for (let r2 = 1; r2 <= 4; r2++) { g.strokeStyle = 'rgba(40,16,4,' + (0.55 - r2 * 0.1) + ')'; g.lineWidth = Math.max(0.5, H * 0.002); E(g, kx, ky, H * 0.006 * r2, 2.2); g.stroke(); } }
          g.fillStyle = 'rgba(30,12,2,0.55)'; g.fillRect(bx, py0, Math.max(1, W * 0.0015), py1 - py0);
        }
        g.restore();
        g.strokeStyle = 'rgba(40,20,5,0.7)'; g.lineWidth = Math.max(1, H * 0.004); rrect(a0, py0, a1 - a0, py1 - py0, H * 0.018); g.stroke();
      }
    });

    // ---- Paisley Bloom: rows of paisley teardrops, each with a lighter one inside, a ring of dots round it and a
    // curled tip, little four-dot flowers between
    const paisley = (g, x, y, s, rot, cOut, cIn, cCore) => {
      g.save(); g.translate(x, y); g.scale(1.5, 1); g.rotate(rot);
      const shape = (k, dy) => { g.beginPath(); g.moveTo(0.05 * s * k, (-1.0 * k + dy) * s); g.bezierCurveTo(0.6 * s * k, (-0.6 * k + dy) * s, 0.75 * s * k, (0.1 * k + dy) * s, 0.45 * s * k, (0.6 * k + dy) * s); g.bezierCurveTo(0.2 * s * k, (0.95 * k + dy) * s, -0.45 * s * k, (0.95 * k + dy) * s, -0.55 * s * k, (0.45 * k + dy) * s); g.bezierCurveTo(-0.65 * s * k, (-0.05 * k + dy) * s, -0.2 * s * k, (-0.35 * k + dy) * s, 0.05 * s * k, (-0.55 * k + dy) * s); g.bezierCurveTo(0.2 * s * k, (-0.68 * k + dy) * s, 0.12 * s * k, (-0.9 * k + dy) * s, 0.05 * s * k, (-1.0 * k + dy) * s); g.closePath(); };
      // dots round the outline
      g.fillStyle = cOut;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, rx = 0.78 * s, ry = 0.9 * s; g.beginPath(); g.arc(Math.cos(a) * rx * 0.85 - 0.04 * s, Math.sin(a) * ry * 0.85 + 0.12 * s, s * 0.045, 0, TAU); g.fill(); }
      shape(1, 0); g.fillStyle = cOut; g.fill();
      shape(0.78, 0.06); g.fillStyle = cIn; g.fill();
      shape(0.5, 0.18); g.fillStyle = cOut; g.fill();
      g.beginPath(); g.arc(-0.02 * s, 0.3 * s, 0.13 * s, 0, TAU); g.fillStyle = cCore; g.fill();
      // the curled tip
      g.strokeStyle = cOut; g.lineWidth = s * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(0.05 * s, -1.0 * s); g.quadraticCurveTo(0.35 * s, -1.25 * s, 0.32 * s, -1.0 * s); g.quadraticCurveTo(0.28 * s, -0.86 * s, 0.18 * s, -0.95 * s); g.stroke();
      g.restore();
    };
    D('paisley', (g, W, H, base, acc) => {
      const cOut = onLight(base, acc, '#f6f6f8', sh(base, -0.72)), cIn = lum(base) > 0.62 && acc === WHITE ? sh(base, -0.22) : sh(base, -0.38), cCore = lum(base) > 0.62 ? sh(base, -0.45) : sh(base, 0.3), rows = 4, per = 6, s = (H / rows) * 0.4;
      // (rows -1 .. 4 and one extra each side so the shapes running over the edges come back in on the other side;
      // every second row is the same, so the picture repeats every half height)
      for (let j = -1; j <= rows; j++) {
        const y = (j + 0.5) * (H / rows), off = (j & 1) * (W / per / 2);
        for (let i = -1; i <= per; i++) {
          const x = (i + 0.5) * (W / per) + off;
          paisley(g, x, y, s, (j & 1) ? 0.5 : -0.5, cOut, cIn, cCore);
          // a little four-dot flower between
          const fx = x + W / per / 2, fy = y + (H / rows) * 0.02;
          g.fillStyle = cOut; for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.785; E(g, fx + Math.cos(a) * s * 0.28, fy + Math.sin(a) * s * 0.19, s * 0.09, 1.5); g.fill(); }
          g.fillStyle = cCore; E(g, fx, fy, s * 0.07, 1.5); g.fill();
        }
      }
    });

    // ---- Overgrowth: ivy climbing up out of the sills over both sides and onto the edges of the roof and hood,
    // wandering stems, five-pointed leaves with pale veins, tendrils and a few small white flowers
    const ivy = (g, x, y, s, rot, c) => {
      g.save(); g.translate(x, y); g.scale(1.5, 1); g.rotate(rot);
      g.beginPath(); g.moveTo(0, 0);
      g.quadraticCurveTo(s * 0.05, -s * 0.5, s * 0.42, -s * 0.62); g.quadraticCurveTo(s * 0.48, -s * 0.36, s * 0.66, -s * 0.3);
      g.lineTo(s * 1.12, 0); g.lineTo(s * 0.66, s * 0.3); g.quadraticCurveTo(s * 0.48, s * 0.36, s * 0.42, s * 0.62); g.quadraticCurveTo(s * 0.05, s * 0.5, 0, 0);
      g.fillStyle = c; g.fill();
      g.strokeStyle = hexA(sh(c, 0.5), 0.75); g.lineWidth = Math.max(0.5, s * 0.06);
      g.beginPath(); g.moveTo(s * 0.04, 0); g.lineTo(s * 0.98, 0); g.moveTo(s * 0.12, 0); g.lineTo(s * 0.42, -s * 0.5); g.moveTo(s * 0.12, 0); g.lineTo(s * 0.42, s * 0.5); g.stroke();
      g.restore();
    };
    TD('overgrowth', (g, W, H, base, acc) => {
      const rnd = U.rng(42), greens = acc === WHITE ? ['#1f6b2a', '#2e8b3a', '#46a84c', '#6cc36a', '#1a5a24'] : [sh(acc, -0.45), sh(acc, -0.22), acc, sh(acc, 0.25)], stem = acc === WHITE ? '#3d4f1c' : sh(acc, -0.6);
      const vine = (x, y, a, len, depth) => {
        const n = Math.round(30 * len / H) + 6, ds = len / n, pts = [[x, y]];
        for (let i = 0; i < n; i++) {
          a += (rnd() - 0.5) * 0.4 + 0.12 * Math.sin(i * 0.5 + x);
          a = Math.max(-Math.PI * 0.88, Math.min(-Math.PI * 0.12, a));
          x += Math.cos(a) * ds * 1.5; y += Math.sin(a) * ds; pts.push([x, y]);
        }
        g.strokeStyle = stem; g.lineCap = 'round';
        for (let i = 1; i < pts.length; i++) { g.lineWidth = Math.max(0.7, H * (depth ? 0.007 : 0.011) * (1 - (i / pts.length) * 0.6)); g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke(); }
        for (let i = 2; i < pts.length; i += 2) {
          const [px, py] = pts[i], dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], ang = Math.atan2(dy * 1.5, dx), sd = (i / 2) % 2 ? 1 : -1;
          ivy(g, px, py, H * (0.03 + rnd() * 0.02) * (depth ? 0.8 : 1), ang + sd * (0.9 + rnd() * 0.5), greens[(rnd() * greens.length) | 0]);
          if (rnd() < 0.12) flourish(g, px, py, ang - sd * 1.2, H * 0.12, sd * 16, Math.max(0.6, H * 0.004), stem);
        }
        const [ex, ey] = pts[pts.length - 1];
        if (!depth && rnd() < 0.6) { g.fillStyle = '#fbfaf2'; for (let k = 0; k < 5; k++) { const a2 = (k / 5) * TAU; E(g, ex + Math.cos(a2) * H * 0.012 * 1.5, ey + Math.sin(a2) * H * 0.012, H * 0.009, 1.5); g.fill(); } g.fillStyle = '#ffd23f'; E(g, ex, ey, H * 0.006, 1.5); g.fill(); }
        if (!depth) { const k = (pts.length * 0.45) | 0; vine(pts[k][0], pts[k][1], a + (rnd() < 0.5 ? 0.7 : -0.7), len * 0.4, 1); }
      };
      for (const u of [0.02, 0.15, 0.3, 0.45, 0.6, 0.74, 0.88]) vine(W * (u + rnd() * 0.04), H * 0.78, -Math.PI / 2 + (rnd() - 0.5) * 0.6, H * (0.42 + rnd() * 0.2), 0);
    });

    // ---- Plumage: shingled feathers sweeping back from the front wheels along both sides, teal to deep blue with gold
    // edges, peacock eyes at the tail, and a fan of feathers back over the hood
    const feather = (g, x, y, len, wid, ang, c1, c2, edge) => {
      g.save(); g.translate(x, y); g.rotate(ang);
      // (base at 0, tip at -len)
      const shape = () => { g.beginPath(); g.moveTo(0, -wid * 0.25); g.quadraticCurveTo(-len * 0.3, -wid * 0.62, -len * 0.62, -wid * 0.48); g.quadraticCurveTo(-len * 0.9, -wid * 0.3, -len, 0); g.quadraticCurveTo(-len * 0.9, wid * 0.3, -len * 0.62, wid * 0.48); g.quadraticCurveTo(-len * 0.3, wid * 0.62, 0, wid * 0.25); g.closePath(); };
      const gr = g.createLinearGradient(0, 0, -len, 0); gr.addColorStop(0, c1); gr.addColorStop(0.75, c2); gr.addColorStop(1, sh(c2, -0.3));
      shape(); g.fillStyle = gr; g.fill();
      g.save(); shape(); g.clip();
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = Math.max(0.5, wid * 0.05);
      for (let i = 1; i < 12; i++) { const xx = -len * (i / 12); g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx - len * 0.08, -wid * 0.6); g.moveTo(xx, 0); g.lineTo(xx - len * 0.08, wid * 0.6); g.stroke(); }
      g.restore();
      shape(); g.strokeStyle = edge; g.lineWidth = Math.max(0.7, wid * 0.08); g.stroke();
      g.strokeStyle = 'rgba(255,255,240,0.75)'; g.lineWidth = Math.max(0.5, wid * 0.06); g.beginPath(); g.moveTo(0, 0); g.lineTo(-len * 0.95, 0); g.stroke();
      g.restore();
    };
    const eye = (g, x, y, r) => { for (const [k, c] of [[1, '#d9b44a'], [0.78, '#16a3a0'], [0.56, '#1c6bd0'], [0.36, '#0d1b5c']]) { g.fillStyle = c; E(g, x, y, r * k, 1.6); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.7)'; E(g, x + r * 0.15, y - r * 0.12, r * 0.1, 1.5); g.fill(); };
    D('plumage', (g, W, H, base, acc) => {
      const c1 = pick(acc, '#20b6c9'), c2 = acc === WHITE ? '#1b3a8a' : sh(acc, -0.55), edge = '#e6c25a';
      const rnd = U.rng(23);
      // (rows from the sills up, each covering the one below; the higher rows reach further forward, like a wing)
      const rows = [[0.66, 0.74, 0.1], [0.57, 0.8, 0.07], [0.48, 0.85, 0.06], [0.39, 0.82, 0.09]];
      rows.forEach(([v, front, back], r) => {
        const cc1 = U.shade(c1, 0.02 + r * 0.06), cc2 = U.shade(c2, r * 0.05);
        for (let x = back + (r % 2) * 0.03; x < front; x += 0.068) feather(g, W * x, H * (v + (rnd() - 0.5) * 0.012), W * (0.17 + rnd() * 0.04), H * 0.1, (rnd() - 0.5) * 0.08 + (r - 1.5) * 0.03, cc1, cc2, edge);
      });
      for (const [u, v] of [[0.04, 0.41], [0.05, 0.5], [0.03, 0.59], [0.05, 0.67]]) eye(g, W * u, H * v, H * 0.034);
      // over the hood: feathers fanning back from the nose
      for (const [u, v, a] of [[0.99, 0.05, -0.05], [0.97, 0.15, -0.22], [0.93, 0.25, -0.4]]) feather(g, W * u, H * v, W * 0.2, H * 0.09, a, c1, c2, edge);
    });

    // ---- Ink Peaks: a strip of rice paper along each side with a mountain landscape brushed on it in ink washes, near
    // ridges darker than far ones, mist between them, pines on the nearest ridge, a red sun, birds and a little seal
    TD('inkpeaks', (g, W, H, base, acc) => {
      const rnd = U.rng(77), ink = acc === WHITE ? '#16171b' : acc, y0 = H * 0.37, y1 = H * 0.71;
      // the paper, its long edges torn
      const edge = (yy, n) => { const pts = []; for (let i = 0; i <= n; i++) pts.push([(i / n) * W, i === n ? pts[0][1] : yy + (rnd() - 0.5) * H * 0.012]); return pts; };
      const top = edge(y0, 80), bot = edge(y1, 80);
      const paperPath = () => { g.beginPath(); top.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x - 1, y))); for (let i = bot.length - 1; i >= 0; i--) g.lineTo(bot[i][0] + (i === bot.length - 1 ? 1 : 0), bot[i][1]); g.closePath(); };
      paperPath(); g.fillStyle = '#f2ead8'; g.fill();
      g.save(); paperPath(); g.clip();
      // the sun, behind the far hills
      g.fillStyle = '#d8322a'; E(g, W * 0.2, H * 0.47, H * 0.045, 1.5); g.fill();
      // three ranges of hills, each a wash: strongest along its ridge, paling below; mist above the nearer two
      const ridge = (base2, amp, f, ph) => (x) => base2 + amp * (0.55 * Math.sin((x / W) * TAU * f + ph) + 0.3 * Math.sin((x / W) * TAU * f * 2.3 + ph * 1.7) + 0.15 * Math.sin((x / W) * TAU * f * 5.1 + ph * 0.6));
      const range = (rf, al, mist) => {
        g.beginPath(); g.moveTo(0, y1 + 2); for (let i = 0; i <= 120; i++) { const x = (i / 120) * W; g.lineTo(x, rf(x)); } g.lineTo(W, y1 + 2); g.closePath();
        const gr = g.createLinearGradient(0, H * 0.4, 0, y1); gr.addColorStop(0, hexA(ink, al)); gr.addColorStop(1, hexA(ink, al * 0.35)); g.fillStyle = gr; g.fill();
        if (mist) { const mg = g.createLinearGradient(0, mist[0], 0, mist[1]); mg.addColorStop(0, 'rgba(242,234,216,0)'); mg.addColorStop(0.5, 'rgba(242,234,216,0.75)'); mg.addColorStop(1, 'rgba(242,234,216,0)'); g.fillStyle = mg; g.fillRect(0, mist[0], W, mist[1] - mist[0]); }
      };
      // (whole waves across the width, so the landscape joins up where the tail meets the nose)
      range(ridge(H * 0.5, H * 0.07, 3, 0.4), 0.22, [H * 0.55, H * 0.6]);
      range(ridge(H * 0.57, H * 0.05, 4, 2.1), 0.45, [H * 0.62, H * 0.66]);
      const near = ridge(H * 0.64, H * 0.035, 5, 4.0);
      range(near, 0.85, null);
      // pines along the nearest ridge
      g.fillStyle = hexA(ink, 0.9);
      for (let i = 0; i < 26; i++) { const x = W * (0.03 + rnd() * 0.94), y = near(x), h = H * (0.025 + rnd() * 0.03); for (let k = 0; k < 3; k++) { const yy = y - h * (k * 0.3), w2 = h * (0.5 - k * 0.12) * 1.5; g.beginPath(); g.moveTo(x - w2, yy); g.lineTo(x, yy - h * 0.45); g.lineTo(x + w2, yy); g.closePath(); g.fill(); } }
      // birds
      g.strokeStyle = hexA(ink, 0.8); g.lineWidth = Math.max(0.7, H * 0.003); g.lineCap = 'round';
      for (const [u, v, s] of [[0.46, 0.44, 1], [0.5, 0.42, 0.8], [0.53, 0.455, 0.7]]) { const x = W * u, y = H * v, w2 = H * 0.012 * s * 1.5; g.beginPath(); g.moveTo(x - w2, y - w2 * 0.3); g.quadraticCurveTo(x - w2 * 0.4, y - w2 * 0.5, x, y); g.quadraticCurveTo(x + w2 * 0.4, y - w2 * 0.5, x + w2, y - w2 * 0.3); g.stroke(); }
      g.restore();
      // the seal and a faint shadow under the paper's lower edge
      g.fillStyle = '#c4161c'; g.fillRect(W * 0.88, H * 0.61, H * 0.03 * 1.5, H * 0.03);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = Math.max(1, H * 0.004); g.beginPath(); bot.forEach(([x, y], i) => (i ? g.lineTo(x, y + H * 0.004) : g.moveTo(x, y + H * 0.004))); g.stroke();
    });

    // ---- Koi Pond (animated): the whole car becomes a pond - deep teal water with light dancing on it, lily pads and
    // lotus flowers, and koi in orange, white, gold and black swimming forward along it, the water rippling
    const koi = (g, x, y, L, rot, body, spot, rnd) => {
      g.save(); g.translate(x, y); g.scale(1, 1 / 1.5); g.rotate(rot);
      const bodyP = () => { g.beginPath(); g.moveTo(L * 0.5, 0); g.bezierCurveTo(L * 0.48, -L * 0.12, L * 0.2, -L * 0.13, 0, -L * 0.11); g.bezierCurveTo(-L * 0.18, -L * 0.09, -L * 0.28, -L * 0.04, -L * 0.32, 0); g.bezierCurveTo(-L * 0.28, L * 0.04, -L * 0.18, L * 0.09, 0, L * 0.11); g.bezierCurveTo(L * 0.2, L * 0.13, L * 0.48, L * 0.12, L * 0.5, 0); g.closePath(); };
      // its shadow on the bottom, the tail and fins, the body, its markings, the eyes
      g.save(); g.translate(L * 0.05, L * 0.08); bodyP(); g.fillStyle = 'rgba(0,20,30,0.3)'; g.fill(); g.restore();
      g.fillStyle = hexA(body, 0.85);
      g.beginPath(); g.moveTo(-L * 0.28, 0); g.quadraticCurveTo(-L * 0.42, -L * 0.04, -L * 0.55, -L * 0.15); g.quadraticCurveTo(-L * 0.46, 0, -L * 0.55, L * 0.15); g.quadraticCurveTo(-L * 0.42, L * 0.04, -L * 0.28, 0); g.fill();
      for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(L * 0.18, sd * L * 0.13, L * 0.08, L * 0.035, sd * 0.7, 0, TAU); g.fill(); }
      bodyP(); g.fillStyle = body; g.fill();
      if (spot) { g.save(); bodyP(); g.clip(); g.fillStyle = spot; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(L * (0.35 - i * 0.28 + (rnd() - 0.5) * 0.1), (rnd() - 0.5) * L * 0.1, L * (0.08 + rnd() * 0.07), L * (0.05 + rnd() * 0.05), rnd() * 3, 0, TAU); g.fill(); } g.restore(); }
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = Math.max(0.5, L * 0.015); g.beginPath(); g.moveTo(L * 0.42, 0); g.lineTo(-L * 0.2, 0); g.stroke();
      g.fillStyle = '#101010'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(L * 0.4, sd * L * 0.06, L * 0.018, 0, TAU); g.fill(); }
      g.restore();
    };
    // (the water goes down first, straight on the car's picture: laid down with the tiled copies it would cover
    // whatever swam over the edge of the copy next to it)
    const koiTiles = tiled(true)((g, W, H, base, acc) => {
      const rnd = U.rng(19);
      // light dancing on the water: a net of pale wavy lines
      g.strokeStyle = 'rgba(150,230,235,0.16)'; g.lineWidth = Math.max(0.7, H * 0.004);
      for (let i = 0; i < 70; i++) { const x = rnd() * W, y = rnd() * H, l = H * (0.06 + rnd() * 0.1), a = rnd() * TAU; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 1.5) * l, y + Math.sin(a + 1.5) * l * 0.5, x + Math.cos(a + 0.7) * l * 1.5, y + Math.sin(a + 0.7) * l); g.stroke(); }
      // darker patches of depth
      for (let i = 0; i < 10; i++) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, H * 0.2); gr.addColorStop(0, 'rgba(4,30,40,0.35)'); gr.addColorStop(1, 'rgba(4,30,40,0)'); g.save(); g.translate(rnd() * W, rnd() * H); g.scale(1.5, 1); g.fillStyle = gr; g.fillRect(-H * 0.2, -H * 0.2, H * 0.4, H * 0.4); g.restore(); }
      // ripples
      g.strokeStyle = 'rgba(210,250,255,0.22)'; g.lineWidth = Math.max(0.6, H * 0.003);
      for (let i = 0; i < 6; i++) { const x = rnd() * W, y = rnd() * H; for (let k = 1; k <= 3; k++) { E(g, x, y, H * 0.025 * k, 1.5); g.stroke(); } }
      // koi
      const kinds = [['#ff6a1a', '#ffffff'], ['#fafafa', '#ff4a1a'], ['#ffb21a', null], ['#ff5a1a', '#141414'], ['#f6f6f6', '#141414'], [pick(acc, '#ff7a2a'), '#ffffff']];
      for (let i = 0; i < 11; i++) { const [b1, s1] = kinds[i % kinds.length]; koi(g, ((i + rnd() * 0.5) / 11) * W, H * (0.06 + ((i * 0.37) % 1) * 0.88), W * (0.12 + rnd() * 0.04), (rnd() - 0.5) * 0.6, b1, s1, rnd); }
      // lily pads (a notch cut out, veins) and a couple of lotus flowers
      for (let i = 0; i < 7; i++) {
        const x = rnd() * W, y = rnd() * H, r = H * (0.045 + rnd() * 0.035), a0 = rnd() * TAU;
        g.save(); g.translate(x, y); g.scale(1.5, 1);
        g.fillStyle = 'rgba(0,20,10,0.3)'; g.beginPath(); g.moveTo(r * 0.12, r * 0.12); g.arc(r * 0.12, r * 0.12, r, a0 + 0.3, a0 + TAU - 0.3); g.closePath(); g.fill();
        g.fillStyle = i % 2 ? '#3f9a3a' : '#2f8a3c'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a0 + 0.3, a0 + TAU - 0.3); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(190,240,170,0.4)'; g.lineWidth = Math.max(0.5, r * 0.04); g.beginPath(); for (let k = 0; k < 7; k++) { const a = a0 + 0.6 + (k / 7) * (TAU - 1.2); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); } g.stroke();
        if (i % 3 === 0) { for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.fillStyle = k % 2 ? '#ffc3d6' : '#ff8fb3'; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, r * 0.34, r * 0.14, a, 0, TAU); g.fill(); } g.fillStyle = '#ffe066'; g.beginPath(); g.arc(0, 0, r * 0.13, 0, TAU); g.fill(); }
        g.restore();
      }
    });
    D('koipond', (g, W, H, base, acc) => { g.fillStyle = '#0f4a5a'; g.fillRect(0, 0, W, H); koiTiles(g, W, H, base, acc); });

    // ---- Stained Glass (animated): the whole car leaded like a church window, panes of jewel-coloured glass, each
    // brighter in the middle and streaked, lit from within with a slow breathing glow. Worked out per pixel (the
    // nearest and next-nearest of a grid of jittered points); the cell layout is kept per size, so a car is quick
    const GLASS = ['#e8364f', '#2f7fe8', '#2fb35a', '#ffc233', '#9b4de0', '#18b4c4', '#ff7a1f', '#e8439a', '#4a5ee0', '#8cc63f'];
    const cellMaps = {};
    const cellMap = (W, H) => {
      const key = W + 'x' + H; if (cellMaps[key]) return cellMaps[key];
      const gx = 16, gy = 6, HH = H / 2, cw = W / gx, ch = HH / gy, rnd = U.rng(64), jx = [], jy = [];
      for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { jx.push(0.12 + 0.76 * rnd()); jy.push(0.12 + 0.76 * rnd()); }
      const id = new Int16Array(W * H), edge = new Float32Array(W * H), mid = new Float32Array(W * H);
      for (let y = 0; y < H; y++) {
        const yy = y % HH, cj = Math.floor(yy / ch);
        for (let x = 0; x < W; x++) {
          const ci = Math.floor(x / cw);
          let d1 = 1e9, d2 = 1e9, best = 0;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const i = ci + di, j = cj + dj, wi = ((i % gx) + gx) % gx, wj = ((j % gy) + gy) % gy, k = wj * gx + wi;
            const px = (i + jx[k]) * cw, py = (j + jy[k]) * ch, dx = x + 0.5 - px, dy = (yy + 0.5 - py) * 1.5, d = dx * dx + dy * dy;
            if (d < d1) { d2 = d1; d1 = d; best = k; } else if (d < d2) d2 = d;
          }
          const o = y * W + x, s1 = Math.sqrt(d1), s2 = Math.sqrt(d2);
          id[o] = best; edge[o] = s2 - s1; mid[o] = Math.min(1, s1 / (cw * 0.6));
        }
      }
      return (cellMaps[key] = { id, edge, mid });
    };
    D('stainedglass', (g, W, H, base, acc) => {
      const cm = cellMap(W, H), img = g.createImageData(W, H), d = img.data, lw = Math.max(1.3, W / 230), rnd = U.rng(8);
      const pal = GLASS.map((c) => new THREE.Color(c)), lead = new THREE.Color(acc === WHITE ? '#18181c' : acc), hl = lead.clone().lerp(new THREE.Color(1, 1, 1), 0.35);
      const tint = []; for (let k = 0; k < 96; k++) tint.push(pal[(k * 7 + ((rnd() * 3) | 0)) % pal.length]);
      for (let o = 0, n = W * H; o < n; o++) {
        const e = cm.edge[o], c = tint[cm.id[o]], x = o % W, y = (o / W) | 0;
        // (the glass: brighter toward each pane's middle, with fine streaks; the lead: dark with a pale ridge)
        const streak = 0.93 + 0.07 * Math.sin(x * 0.9 + y * 0.35 + cm.id[o] * 3.1) * Math.sin(y * 0.21 - x * 0.05);
        let r = c.r, gg = c.g, b2 = c.b, k = (1.12 - 0.42 * cm.mid[o]) * streak;
        r *= k; gg *= k; b2 *= k;
        if (e < lw * 2) {
          const t = Math.max(0, Math.min(1, (e - lw) / lw)), ridge = Math.max(0, 1 - Math.abs(e - lw * 0.35) / (lw * 0.4)) * 0.6;
          const lr = lead.r + (hl.r - lead.r) * ridge, lg = lead.g + (hl.g - lead.g) * ridge, lb = lead.b + (hl.b - lead.b) * ridge;
          r = lr + (r - lr) * t; gg = lg + (gg - lg) * t; b2 = lb + (b2 - lb) * t;
        }
        const i = o * 4; d[i] = Math.min(255, r * 255); d[i + 1] = Math.min(255, gg * 255); d[i + 2] = Math.min(255, b2 * 255); d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });

    // ---- Gold Mend (animated): the paint cracked all over and every crack mended with seams of gold, branching and
    // joining, beads of gold where they meet; the gold glows and pulses like it's still molten
    D('goldmend', (g, W, H, base, acc) => {
      const rnd = U.rng(88), HH = H / 2, gold = acc === WHITE ? '#e0a82e' : acc, hi = acc === WHITE ? '#ffe98f' : sh(gold, 0.6), lo = acc === WHITE ? '#7a4e08' : sh(gold, -0.5), k = Math.max(0.6, W / 512), cracks = [];
      // the cracks: wandering lines that throw off branches (one tile, W by half the height)
      const beads = [];
      const walk = (x, y, a, n, w) => {
        const pts = [[x, y]];
        for (let i = 0; i < n; i++) {
          a += (rnd() - 0.5) * 0.5; x += Math.cos(a) * W * 0.022; y += Math.sin(a) * W * 0.022 / 1.5; pts.push([x, y]);
          // (a crack splits off at a wide angle, thinner; a bead of gold where it does)
          if (rnd() < 0.06 && w > 1.4 * k) { beads.push([x, y, w * 0.75]); walk(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.9 + rnd() * 0.4), 4 + ((rnd() * 8) | 0), w * 0.5); }
        }
        cracks.push({ pts, w });
      };
      for (let i = 0; i < 5; i++) walk(rnd() * W, rnd() * HH, rnd() * TAU, 24 + ((rnd() * 18) | 0), (3.0 + rnd() * 1.6) * k);
      // a band of gold that runs diagonally through the seams, a different shine along each
      const P = U.canvas(Math.round(W / 8), Math.round(W / 8)), ps = P.c.width, pg = P.g.createLinearGradient(0, 0, ps, ps);
      pg.addColorStop(0, lo); pg.addColorStop(0.3, gold); pg.addColorStop(0.5, hi); pg.addColorStop(0.7, gold); pg.addColorStop(1, lo);
      P.g.fillStyle = pg; P.g.fillRect(0, 0, ps, ps);
      const pat = g.createPattern(P.c, 'repeat');
      const line = (pts, ox, oy) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + ox, y + oy) : g.moveTo(x + ox, y + oy))); g.stroke(); };
      g.lineCap = 'round'; g.lineJoin = 'round';
      // (drawn a width and a half-height round each way, so it repeats across the tail-to-nose seam and every half height)
      for (const pass of [0, 1, 2]) for (const ox of [-W, 0, W]) for (const oy of [-HH, 0, HH, H]) for (const c of cracks) {
        if (pass === 0) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = c.w + 2 * k; line(c.pts, ox + k * 0.6, oy + k * 0.6); }
        else if (pass === 1) { g.strokeStyle = pat; g.lineWidth = c.w; line(c.pts, ox, oy); }
        else { g.strokeStyle = hexA(hi, 0.85); g.lineWidth = Math.max(0.5, c.w * 0.26); line(c.pts, ox - c.w * 0.16, oy - c.w * 0.16); }
      }
      // beads of gold where the seams split
      g.fillStyle = pat;
      for (const [x, y, r] of beads) for (const ox of [-W, 0, W]) for (const oy of [-HH, 0, HH, H]) { E(g, x + ox, y + oy, r, 1.5); g.fill(); }
    });

    // full pictures of their own (no vinyl edge or sheen) and the glowing gold
    if (M.NOFINISH) for (const n of ['plaid', 'koipond', 'stainedglass', 'goldmend']) M.NOFINISH.add(n);
    if (M.WRAP1) for (const n of ['plaid', 'paisley', 'stainedglass', 'goldmend']) M.WRAP1.add(n);
    if (M.MOVE2D) M.MOVE2D.add('koipond');
  }
  for (const [id, name, r, extra] of [['pawtrail', 'Paw Trail', 'common'], ['plaid', 'Highland Plaid', 'uncommon'], ['halftone', 'Halftone Fade', 'uncommon'],
    ['pinscroll', 'Pinstripe Scroll', 'rare'], ['timber', 'Timber Panel', 'rare'], ['paisley', 'Paisley Bloom', 'rare'], ['overgrowth', 'Overgrowth', 'veryrare'],
    ['plumage', 'Plumage', 'veryrare'], ['inkpeaks', 'Ink Peaks', 'import'], ['koipond', 'Koi Pond', 'exotic', { animated: true, move: { x: 0.035, wave: 0.6 } }],
    ['stainedglass', 'Stained Glass', 'exotic', { animated: true, anim: 'floatglow' }], ['goldmend', 'Gold Mend', 'blackmarket', { animated: true, anim: 'pulse' }]]) item('decal', id, name, r, Object.assign({ pattern: id }, extra || {}));
})(window.BL);
