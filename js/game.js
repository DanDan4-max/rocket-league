'use strict';
// Rocket League (fan remake) - match logic, rendering, camera, networking hooks
(function (BL) {
  const U = BL.util;
  const V3 = THREE.Vector3, Q = THREE.Quaternion;
  const Phys = BL.Physics, P = BL.PHYS;
  const _v = new V3(), _v2 = new V3(), _v3 = new V3(), _q = new Q(), _q2 = new Q(), _m4 = new THREE.Matrix4();
  const _f1 = new V3(), _f2 = new V3(), _f3 = new V3(), _fY = new V3(0, 1, 0), _held = new V3();
  // particle colours are only read: cache them instead of parsing a new colour on every spawn
  const COLS = {}, COL = (hex) => COLS[hex] || (COLS[hex] = new THREE.Color(hex));
  // the winners stand this far apart. The podium lasts until everyone's goal explosion has had its moment (podium.secs)
  const PODIUM_SECS = 6.6, PODIUM_GAP = 2.3;
  const TOUR_CAP_SECS = 11 * 60; // a tournament match's hard limit (the real game's 11 minutes)
  const _hit = { t: 0, x: 0, y: 0, z: 0 };
  const WORLD_UP = new V3(0, 1, 0);
  const hoverTex = {};
  function hoverTexture(icon) {
    if (hoverTex[icon]) return hoverTex[icon];
    const { c, g } = BL.util.canvas(128, 128);
    const glow = g.createRadialGradient(64, 64, 8, 64, 64, 62);
    const col = '255,210,90';
    glow.addColorStop(0, 'rgba(' + col + ',0.9)'); glow.addColorStop(0.55, 'rgba(' + col + ',0.35)'); glow.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = glow; g.fillRect(0, 0, 128, 128);
    if (icon === 'spikes') {
      // a metal ball covered in spikes
      g.fillStyle = '#9aa3b2';
      for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; g.beginPath(); g.moveTo(64 + Math.cos(a - 0.2) * 22, 64 + Math.sin(a - 0.2) * 22); g.lineTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); g.lineTo(64 + Math.cos(a + 0.2) * 22, 64 + Math.sin(a + 0.2) * 22); g.fill(); }
      const bg = g.createRadialGradient(56, 56, 4, 64, 64, 26); bg.addColorStop(0, '#f2f4f8'); bg.addColorStop(1, '#4a5160');
      g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 25, 0, Math.PI * 2); g.fill();
    } else {
      const src = BL.RUMBLE_ICON && BL.RUMBLE_ICON[icon];
      if (src) {
        const im = new Image();
        im.onload = () => { g.drawImage(im, 18, 18, 92, 92); t.needsUpdate = true; };
        im.src = src;
      } else { g.fillStyle = '#fff'; BL.drawIcon(g, icon, 64, 64, 70); }
    }
    const t = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    return (hoverTex[icon] = t);
  }

  let shadowTex = null;
  function getShadowTex() {
    if (shadowTex) return shadowTex;
    const { c, g } = U.canvas(64, 64);
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    shadowTex = new THREE.CanvasTexture(c);
    return shadowTex;
  }
  // under the ball, two circles: a ring the ball's size that always stays, and a dark disc inside it that grows as
  // the ball comes down (a dot when it's high, filling the ring when it lands), so you can read where and when it lands
  let ringTex = null, discTex = null;
  function circleTex(ring) {
    const { c, g } = U.canvas(128, 128);
    g.translate(64, 64);
    if (ring) { g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 58, 0, Math.PI * 2); g.stroke(); }
    else {
      const gr = g.createRadialGradient(0, 0, 44, 0, 0, 56);
      gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.fill();
    }
    return new THREE.CanvasTexture(c);
  }
  function makeBallMarks(r) {
    const mat = (map, f) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: f });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(2.2 * r, 2.2 * r), mat(discTex || (discTex = circleTex(false)), -2));
    const ring = new THREE.Mesh(disc.geometry, mat(ringTex || (ringTex = circleTex(true)), -3));
    disc.renderOrder = ring.renderOrder = 1;
    disc.add(ring);
    disc.userData.ring = ring;
    return disc;
  }

  // a headlight pool: a warm patch of light on the ground ahead of a car on night maps (Medium / High), additive
  let lampTex = null;
  function getLampTex() {
    if (lampTex) return lampTex;
    // (drawn per pixel: x across the beam, y from the car (bottom row) to the far end (top row))
    const W = 64, Hh = 128, { c, g } = U.canvas(W, Hh), img = g.createImageData(W, Hh), d = img.data;
    for (let py = 0; py < Hh; py++) {
      const v = 1 - (py + 0.5) / Hh; // 0 at the bumper, 1 at the far end
      for (let px = 0; px < W; px++) {
        const u = (px + 0.5) / W * 2 - 1; // -1..1 across
        let a = 0;
        for (const lx of [-0.32, 0.32]) {
          const spread = 0.12 + v * 0.62, dx = (u - lx * (1 - v * 0.55)) / spread;
          a += Math.exp(-dx * dx * 2.2);
        }
        // fades in from the bumper, out toward the far end, and to nothing at the sides
        a *= Math.min(1, v * 9) * Math.pow(1 - v, 1.6) * Math.max(0, 1 - Math.pow(Math.abs(u), 6));
        a = Math.min(1, a * 0.75);
        const i = (py * W + px) * 4;
        d[i] = 255; d[i + 1] = 236; d[i + 2] = 205; d[i + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
    lampTex = new THREE.CanvasTexture(c);
    return lampTex;
  }
  function makeLamp() {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7.5), new THREE.MeshBasicMaterial({ map: getLampTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.26, color: 0xfff0dc, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.renderOrder = 1; m.frustumCulled = false;
    return m;
  }
  // a car's contact shadow: a soft dark patch the shape of its footprint, darker still under the four tyres, so it
  // sits on the pitch instead of seeming to float over a round blob
  let carShadowTex = null;
  function getCarShadowTex() {
    if (carShadowTex) return carShadowTex;
    const W = 64, Hh = 96, { c, g } = U.canvas(W, Hh), img = g.createImageData(W, Hh), d = img.data;
    const box = (u, v, hu, hv, k) => { const dx = Math.max(0, Math.abs(u) - hu), dy = Math.max(0, Math.abs(v) - hv); return Math.exp(-(dx * dx + dy * dy) * k); };
    for (let py = 0; py < Hh; py++) for (let px = 0; px < W; px++) {
      const u = (px + 0.5) / W * 2 - 1, v = (py + 0.5) / Hh * 2 - 1;
      let a = 0.55 * box(u, v, 0.5, 0.62, 18) + 0.25 * box(u, v, 0.62, 0.74, 7);
      for (const [wx, wy] of [[-0.62, -0.55], [0.62, -0.55], [-0.62, 0.5], [0.62, 0.5]]) { const dx = (u - wx) / 0.17, dy = (v - wy) / 0.13; a += 0.55 * Math.exp(-(dx * dx + dy * dy) * 1.6); }
      a = Math.min(0.92, a) * Math.max(0, 1 - Math.pow(Math.max(Math.abs(u), Math.abs(v)), 8));
      const i = (py * W + px) * 4; d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = Math.round(a * 255);
    }
    g.putImageData(img, 0, 0);
    carShadowTex = new THREE.CanvasTexture(c);
    return carShadowTex;
  }
  function makeCarShadow(car) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(car.hx * 2 + 0.34, car.hz * 2 + 0.36), new THREE.MeshBasicMaterial({ map: getCarShadowTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.renderOrder = 1; m.userData.car = car;
    return m;
  }
  function makeBlob(size) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.renderOrder = 1;
    return m;
  }

  // Heatseeker's kickoff spots (RocketSim): everyone on their own goal line, 10 and 20 m either side of the middle
  function hsSpots(A, team, n, order) {
    // (the kickoff order is a shuffle of five: keep only 0-3, or two cars could get the same spot and start inside
    // each other)
    const X = [-10, 10, -20, 20], out = [], idx = order.filter((k) => k < 4);
    for (let i = 0; i < n; i++) {
      const k = idx[i % idx.length];
      let x = X[k] * A.sx, z = -46.2 * A.sz;
      if (i >= 4) x += (i - 3) * 4 * (x < 0 ? -1 : 1);
      if (team === 1) { x = -x; z = -z; }
      out.push({ x, z });
    }
    return out;
  }
  // Rumble (the real game's numbers, Rocket League wiki + Dignitas guide): a power-up every 10 s, the Freezer holds the
  // ball still until a touch, 10 s at most
  const RUMBLE_WAIT = 10, RUMBLE_FREEZE = 10;
  class Game {
    constructor(cfg) {
      this.cfg = cfg;
      this.mode = cfg.mode || 'soccar';
      this.net = cfg.net || null;
      this.isClient = !!(this.net && this.net.role === 'client');
      // Online lag handling (Settings > Controls > Online Lag): 'delay' (the default) never guesses ahead, so with
      // ping your car just answers that much later and is never pulled back; 'predict' answers at once and
      // corrects to the host (snappier, but it can snap back when the guess was wrong)
      this.netDelay = this.isClient && BL.Save.p.settings.netLag !== 'predict';
      this.ndOn = !cfg.headless && !!(BL.NewDriver && BL.NewDriver.active());
      this.sendCtl = { throttle: 0, steer: 0, pitch: 0, roll: 0, airRollFree: false, jump: false, jumpSeq: 0, boost: false, handbrake: false, itemSeq: 0 };
      this.isHost = !!(this.net && this.net.role === 'host');
      // (a casual match against bots kept open for someone searching the same playlist (js/rlmenu.js): it plays like
      // an offline one until a player takes a bot's seat, then it's online: lateJoin)
      this.online = !!this.net && !this.net.solo;
      this.netApi = cfg.netApi || BL.Net;
      this.headless = !!cfg.headless;
      // (some modes have their own arena: Snow Day's snow globe, Hoops' court, Dropshot's breakable floor, the funfair,
      // Survival's pit: BL.MODE_MAPS)
      this.map = BL.MAP_BY_ID[(BL.modeMap && BL.modeMap(cfg)) || cfg.mapId] || BL.MAPS[0];
      Phys.setArena(this.map.arena || null);
      this.A = Phys.arena;
      this.applyClubColors(cfg);
      const m = this.mut = Object.assign(BL.defaultMutators(), cfg.mutators || {});
      this.env = {
        gravity: P.gravity * m.gravity, frozen: false,
        unlimitedBoost: m.boost === 'unlimited' || this.mode === 'freeplay' || this.mode === 'heatseeker', noBoost: m.boost === 'none', rechargeBoost: m.boost === 'recharge',
        ballBounce: m.ballBounce, ballMaxSpeed: P.ballMaxSpeed * m.ballSpeed, demolish: m.demolish,
        heatseeker: this.mode === 'heatseeker', hitScale: 1, hoops: this.mode === 'hoops', dropshot: this.mode === 'dropshot',
      };
      // Dropshot has no boost pads: boost refills on its own (unless the mutator says otherwise)
      if (this.mode === 'dropshot' && m.boost === 'normal') this.env.rechargeBoost = true;
      // Survival (js/survival.js): any fast bumper hit knocks a car out, and boost refills on its own
      if (this.mode === 'survival') { this.env.demolish = 'survival'; this.env.rechargeBoost = true; this.env.unlimitedBoost = false; }
      this.timeScale = m.gameSpeed;
      this.slowmo = 1; this.slowT = 0;
      // Heatseeker has both (2026-12-10, user: "heatseeker should have 5 minutes AND first to 7"): the usual clock, and the
      // match is over early for the first team to 7 goals
      this.matchLength = this.mode === 'freeplay' || this.mode === 'survival' ? 0 : m.matchLength;
      this.goalsToWin = this.mode === 'heatseeker' ? 7 : 0;
      this.clock = this.matchLength;
      this.score = [0, 0];
      this.overtime = false; this.clockRunning = false; this.matchOver = false; this.zeroWait = 0;
      this.time = 0; this.tickN = 0; this.acc = 0;
      this.touches = [];
      this.prediction = []; this.predT = 0;
      this.ballCam = !!BL.Save.p.settings.ballCam;
      this.shake = 0;
      this.paused = false;

      this.scene = new THREE.Scene();
      this.camera = this.headless ? new THREE.PerspectiveCamera() : BL.App.camera;
      if (this.headless) BL.Models.envMap = null;
      else if (BL.App.quality !== 'low') { this.envTex = BL.App.makeEnvMap(this.map.sky[0], this.map.sky[1], this.map.floor.a); BL.Models.envMap = this.envTex; } else BL.Models.envMap = null;

      this.pads = Phys.padLayout();
      this.padState = this.pads.map((p) => ({ x: p.x, z: p.z, big: p.big, active: true, timer: 0 }));
      if (this.mode === 'rumble') BL.Rumble.attach(this);
      this.arena = this.headless ? { setPad() {}, update() {}, flashGoal() {}, setJumbotron() {}, dispose() {} } : BL.Arena.build(this.scene, this.map, this.pads);
      if (!this.headless) BL.FX.attach(this.scene);

      // (Snow Day: a hockey puck instead of the ball)
      this.ball = this.mode === 'snowday' ? Phys.makePuck(m.ballSize) : new Phys.Ball((this.A.ballR || P.ballR) * m.ballSize);
      if (!this.headless) {
        this.ballMesh = this.ball.puck && BL.Models.makePuck ? BL.Models.makePuck(this.ball.r, this.ball.hh) : BL.Models.makeBall(this.ball.r, { white: this.mode === 'heatseeker' });
        this.scene.add(this.ballMesh);
        this.ballShadow = makeBallMarks(this.ball.r);
        this.scene.add(this.ballShadow);
        if (this.mode === 'survival' && BL.Survival) BL.Survival.build(this);
      }
      this.ballVis = new V3();
      this.ballOff = new V3();
      // Dropshot: the floor's panels (js/modemaps.js)
      if (this.mode === 'dropshot' && BL.ModeMaps) BL.ModeMaps.dsReset(this);

      this.cars = [];
      U.uniqueNames(cfg.players);
      if (this.mode === 'survival' && BL.Survival) BL.Survival.prep(cfg.players);
      for (const p of cfg.players) {
        const car = new Phys.Car(p);
        if (!this.headless) {
          car.model = new BL.Models.CarModel(p.loadout, p.team);
          this.scene.add(car.model.group);
          car.shadow = makeCarShadow(car);
          this.scene.add(car.shadow);
          if (this.map.time === 'night' && BL.App.quality !== 'low') { car.lamp = makeLamp(); this.scene.add(car.lamp); }
        }
        car.stats = { score: 0, goals: 0, assists: 0, saves: 0, shots: 0, demos: 0, touches: 0, aerialHits: 0, aerialGoals: 0, longGoals: 0, epicSaves: 0, firstTouches: 0, pads: 0, bumps: 0, ownGoals: 0 };
        car.visOff = new V3(); car.rq = new Q();
        car.item = null; car.itemTimer = RUMBLE_WAIT; car.lastItemSeq = 0;
        car.ackSeq = 0;
        car.mmr = p.mmr != null ? p.mmr : null;
        // about one bot in seven is toxic, like real lobbies (always the same ones: it goes by the name; there's no
        // setting for it, the chat filter and the mute / block buttons are how you deal with them)
        car.toxic = !!car.isBot && (U.hash('toxic:' + car.name) >>> 0) % 100 < 14;
        this.cars.push(car); if (BL.Rumble) BL.Rumble.clearFx(car);
      }
      this.local = this.cars.find((c) => c.isLocal) || null;
      // splitscreen: Player 2 drives a second local car with its own camera (bottom half of the screen)
      this.local2 = this.cars.find((c) => c.isLocal2) || null;
      if (this.local2 && !this.headless) {
        BL.Input.split = true;
        this.view2 = { camera: new THREE.PerspectiveCamera(75, 1, 0.1, 2400), camPos: new V3(), camFwd: new V3(0, 0, 1), camUp: new V3(0, 1, 0), camLook: new V3(), ballCam: this.ballCam, ballEl: null, ballPull: 0 };
        this.view2.camPos.copy(this.local2.pos).add(new V3(0, 2, this.local2.team === 0 ? -4 : 4));
      }
      if (this.local) { this.local.controls.jumpSeq = BL.Input.controls.jumpSeq; this.local.controls.itemSeq = BL.Input.controls.itemSeq; this.local.lastItemSeq = BL.Input.controls.itemSeq; }
      this.sendCtl.jumpSeq = BL.Input.controls.jumpSeq; this.sendCtl.itemSeq = BL.Input.controls.itemSeq;
      this.carById = {};
      for (const c of this.cars) this.carById[c.id] = c;
      // goal explosions with a 3D model: start loading it now so the first goal has it
      for (const c of this.cars) { const ex = c.loadout && c.loadout.explosion && BL.ITEM_BY_ID[c.loadout.explosion.id]; if (ex) BL.FX.needModel(ex.fx); }

      this.replay = new BL.Replay(this, 11, 30);
      this.inputHist = []; this.inputSeq = 0; this.trustBallUntil = 0;

      this.camPos = new V3(0, 5, -20); this.camFwd = new V3(0, 0, 1); this.camUp = new V3(0, 1, 0); this.camLook = new V3();
      this._onShake = (a) => { if (BL.Save.p.settings.shake) this.shake = Math.max(this.shake, a); };
      BL.bus.on('shake', this._onShake);
      // (a bass hit: one hard jolt, js/effects.js FX.thump)
      this._onThump = (k) => { if (BL.Save.p.settings.shake) this.thump = { t: 0, k }; };
      BL.bus.on('thump', this._onThump);

      if (!this.headless) {
        BL.HUD.show(this);
        // Free Play keeps the music going the whole time (song after song); matches go quiet for the engines and crowd
        if (this.mode === 'freeplay') { if (BL.Audio.musicOn) BL.Audio.startMusic(); } else BL.Audio.stopMusic();
        BL.Audio.startEngine(); BL.Audio.startCrowd();
        BL.Input.gameActive = true;
        BL.Input.showTouch(true);
      }

      // training packs: scripted shots in Free Play (cfg.drill = 'aerial' | 'striker' | 'goalie')
      // (a custom pack: js/trainpacks.js)
      this.drill = cfg.drill === 'custom' && cfg.pack && BL.TrainPacks ? BL.TrainPacks.drill(cfg, this) : cfg.drill ? { kind: cfg.drill, name: cfg.drill.toUpperCase() + ' TRAINING', n: 10, i: 0, t: 0, seed: (Math.random() * 1e6) | 0 } : null;
      this.phase = 'countdown'; this.phaseT = 3;
      if (!this.isClient) this.kickoff();
      else this.placeForKickoff([0, 1, 2, 3, 4]);
      // match intro (first kickoff only): the camera flies over the stadium while the teams are shown,
      // then drops in behind your car for the countdown. Uses the countdown time, so clients follow the host.
      this.introLen = this.mode === 'freeplay' ? 0 : 4.5;
      if (!this.isClient) this.phaseT += this.introLen;
      // online matches give everyone a moment to load before the first countdown
      if (!this.isClient && cfg.pregame && this.phase === 'countdown') this.phaseT += cfg.pregame;
      // host/server: hold the first kickoff until every human has loaded (max 15s)
      this.waiting = new Set((!this.isClient && cfg.waitFor) || []);
      this.waitTotal = this.cars.filter((c) => !c.isBot).length;
      this.waitT = 0;
      for (const c of this.cars) if (c.isBot) c.ping = U.randInt(18, 85);
      // (offline, your own row gets a ping too: a blank next to everyone else's would give the game away)
      if (!this.online) for (const c of this.cars) if ((c.isLocal || c.isLocal2) && c.ping == null) { c.ping = U.randInt(16, 42); c.fakePing = true; }
      if (!this.headless) this.snapCamera();
      this.bakeArenaEnv();
      // tyre marks, dust, camera flashes in the crowd (js/visuals2.js)
      if (BL.Vis && !this.headless) BL.Vis.attach(this);
      // the custom training editor (js/trainpacks.js)
      if (cfg.packEdit && BL.TrainPacks) BL.TrainPacks.editStart(this, cfg.packEdit);
      if (cfg.mapEdit && BL.MapMaker) BL.MapMaker.editStart(this, cfg.mapEdit);
    }

    // Reflections from the arena itself: the cars, the ball and the roof reflect this stadium (its sky, stands,
    // floodlights and pitch) instead of a generic studio softbox. Baked once from just above the centre spot at load,
    // and on High once more a few seconds in, after the downloaded scenery has arrived. Medium / High only (Low and
    // Very Low have no reflections at all).
    bakeArenaEnv() {
      const App = BL.App, r = App && App.renderer;
      if (this.headless || !r || App.quality === 'low' || App.potato || !THREE.PMREMGenerator || !this.envTex) return;
      const hidden = [];
      const off = (o) => { if (o && o.visible) { o.visible = false; hidden.push(o); } };
      for (const c of this.cars) { off(c.model && c.model.group); off(c.shadow); off(c.lamp); }
      off(this.ballMesh); off(this.ballShadow);
      const sc = this.scene, y0 = sc.position.y;
      let rt = null;
      try {
        sc.position.y = y0 - 4; sc.updateMatrixWorld(true);
        const pm = new THREE.PMREMGenerator(r);
        rt = pm.fromScene(sc, 0.02, 0.1, 1500);
        pm.dispose();
      } catch (e) { console.warn('[game] arena reflections failed', e); }
      sc.position.y = y0; sc.updateMatrixWorld(true);
      for (const o of hidden) o.visible = true;
      if (!rt) return;
      const old = this.envTex, tex = rt.texture;
      sc.traverse((o) => {
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of ms) if (m.envMap === old) m.envMap = tex;
      });
      BL.Models.envMap = tex;
      this.envTex = tex;
      // (every bake stays until the match ends: something made between bakes may still use an earlier one)
      (this.envRTs || (this.envRTs = [])).push(rt);
      if (!this.envSoft) this.envSoft = old;
    }

    // ---------- match flow ----------
    placeForKickoff(order) {
      for (const team of [0, 1]) {
        const list = this.cars.filter((c) => c.team === team);
        const hs = this.mode === 'heatseeker';
        const spots = hs ? hsSpots(this.A, team, list.length, order) : Phys.kickoffSpots(team, list.length, order);
        list.forEach((c, i) => {
          const s = spots[i];
          // (Heatseeker: on the goal line facing straight up the pitch)
          if (hs) c.place(s.x, s.z, s.x, 0); else c.place(s.x, s.z, 0, 0);
          c.boost = 33;
          c.visOff.set(0, 0, 0);
          c.rq.copy(c.quat);
        });
      }
    }

    kickoff() {
      if (!this.headless && BL.Anthems) BL.Anthems.stop(); // anthem fades as the next kickoff starts
      const order = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);
      if (this.mode === 'freeplay') {
        this.freeplayReset(true);
        this.phase = 'play'; this.phaseT = 0;
        this.clockRunning = false; this.kickoffPending = false;
        if (this.drill) this.drillShot(false);
      } else {
        this.ball.reset(0, null, 0);
        if (this.env.heatseeker) {
          // like the real game (RocketSim's kickoff): the ball sits 22 m into one half, 10 m off the middle (the half of
          // the team that was just scored on; random for the first kickoff), pops up at GO and drifts back a little
          // toward that goal; nobody owns it until the first touch. Everyone starts on their own goal line.
          const side = this.lastConceded == null ? (Math.random() < 0.5 ? 0 : 1) : this.lastConceded, s = side === 0 ? -1 : 1;
          this.ball.reset(-s * 10 * this.A.sx, this.ball.r, s * 22.2 * this.A.sz);
          this.ball.heat = { team: side, speed: Phys.HS.initial, wait: true };
          this.hsPop = { y: 6.5, z: s * 0.65 };
        }
        // (Dropshot: a whole new floor every kickoff, like the real game)
        if (this.mode === 'dropshot' && BL.ModeMaps) BL.ModeMaps.dsReset(this);
        this.launchT = 0;
        this.placeForKickoff(order);
        this.phase = 'countdown'; this.phaseT = 3; this.lastCount = 4;
        this.kickoffPending = true; this.clockRunning = false;
        this.kickSpot = this.ball.pos.clone();
      }
      this.ballOff.set(0, 0, 0);
      for (let i = 0; i < this.padState.length; i++) { this.padState[i].active = true; this.padState[i].timer = 0; this.arena.setPad(i, true); }
      for (const c of this.cars) { c.lastJumpSeq = c.controls.jumpSeq; c.respawnTimer = 0; c.demolished = false; c.powerHit = false; c.spikesT = 0; c.magnetT = 0; c.grappleT = 0; c.powerT = 0; }
      // Rumble, like the real game (Rocket League wiki, 2026-12-04, user: "fix the fact that u keep the items if a goal is
      // scored"): every kickoff takes away everyone's power-up and anything still running, and the 10 s timer starts again
      if (this.mode === 'rumble') {
        BL.Rumble.reset(this);
      }
      this.touches = []; this.sinceKick = 0;
      this.replay.stop();
      if (this.mode === 'survival' && BL.Survival) BL.Survival.kickoff(this);
      this.refreshPrediction();
      if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'kick', o: order });
    }

    // Goal replays, like the real game's (measured from the user's own clips, 2026-11-30): the scorer's name in gold
    // for about 3.5 s while everyone can still drive, a cut through black into the replay, about 6.5 s of play
    // before the goal and 2.5 s after it (the explosion again), then a fade to black and the kickoff countdown. The
    // camera is the scorer's own ball cam (Ball Cam button: a camera that follows the ball). Boost (or jump) votes to
    // skip; it's skipped once every player has voted, and the names of who's voted show bottom right.
    startReplay() {
      if (this.mode === 'freeplay' || !this.replay.canPlay()) { this.afterReplay(); return; }
      this.phase = 'replay';
      this.phaseT = this.replay.start() + 0.3;
      this.replaySnap = true;
      this.skipVotes = new Set();
      this.beginReplayHud();
      // bots vote too, the way players do (the team that let it in skips sooner and more often); only the players'
      // votes are needed, so a bot never holds a replay up
      const gt = this.lastGoal ? this.lastGoal.team : -1;
      this.botSkips = this.cars.filter((c) => c.isBot && Math.random() < (c.team === gt ? 0.35 : 0.7)).map((c) => ({ c, t: U.rand(0.8, 4.5) }));
      this.replayClock = 0; this.replayFading = false;
      if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'replay' });
    }
    // the replay's screen and the cut through black into it (host and clients alike)
    beginReplayHud() {
      const d = this.lastGoal || {}, car = this.carById[d.scorer], m = car && BL.Anthems && BL.Anthems.forLoadout ? BL.Anthems.forLoadout(car.loadout) : null;
      this.skipNames = []; this.mySkip = false; this.replayView = 'car';
      BL.HUD.replay(true, { car, kt: d.kt, sp: d.sp, song: m ? m.name : '' });
      if (!this.headless) { BL.HUD.fade(1); BL.HUD.fade(0, 0.45); }
      BL.FX.clear();
      // (the owner: "the goal effect should not stay") a stadium takeover from the goal is put away as the replay starts,
      // so the play before the goal looks the way it did; it comes back when the ball goes in again
      if (BL.MapTheme) BL.MapTheme.stop(true);
    }
    // back from a replay: no takeover left over, and the boost pads and ad screens the way they really are now
    endReplayLook() {
      if (BL.MapTheme) BL.MapTheme.stop(true);
      if (this.padState) for (let i = 0; i < this.padState.length; i++) this.arena.setPad(i, this.padState[i].active);
      if (this.arena.wallAds) this.arena.wallAds.show(null);
    }

    humanCount() { return Math.max(1, this.cars.filter((c) => !c.isBot).length); }

    // like the real game: a replay is skipped only once every player has pressed skip (bots don't vote)
    voteSkip(who) {
      if (this.phase !== 'replay' || !this.skipVotes || this.skipVotes.has(who)) return;
      this.skipVotes.add(who);
      const car = who === 'local' ? this.local : who === 'local2' ? this.local2 : this.cars.find((c) => c.pid === who);
      if (car) this.addSkipName(car);
      const n = this.skipVotes.size, of = this.humanCount();
      this.sendSkipNames(n, of);
      // (it still fades out first)
      if (n >= of) this.phaseT = Math.min(this.phaseT, 0.45);
    }
    addSkipName(car) { if (this.skipNames && !this.skipNames.some((v) => v.id === car.id)) this.skipNames.push({ id: car.id, name: car.name, tag: car.tag || '' }); }
    sendSkipNames(n, of) {
      const names = (this.skipNames || []).map((v) => ({ id: v.id, name: v.name, tag: v.tag }));
      BL.HUD.replaySkip(n, of, this.skipNamesFor(names));
      if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'skipv', n, of, names });
    }
    skipNamesFor(names) {
      const me = this.local ? this.local.id : -1, me2 = this.local2 ? this.local2.id : -2;
      return (names || []).map((v) => ({ name: v.name, tag: v.tag, me: v.id === me || v.id === me2 }));
    }

    afterReplay() {
      BL.HUD.replay(false);
      this.replay.stop();
      BL.FX.clear();
      this.endReplayLook();
      this.botSkips = null;
      if (!this.headless) BL.HUD.fade(0, 0.45);
      if (this.matchOver) { this.endMatch(); return; }
      this.kickoff();
    }

    // ---------- per-frame ----------
    // Latency handling on clients: a lag spike can deliver a burst of host snapshots at once (or an old one late).
    // Only the newest is used, applied once per frame, so the game catches straight back up to the host instead of
    // replaying the backlog; stale ones are dropped.
    queueSnapshot(s) {
      if (this.lastSnapK != null && s.k != null && s.k <= this.lastSnapK) return;
      this.lastSnapK = s.k; this.pendingSnap = s; this.lastSnapAt = performance.now();
    }

    update(dtReal) {
      const I = BL.Input;
      // High: bake the arena reflections again once the downloaded scenery has had a few seconds to arrive
      if (!this.envRebaked && BL.App.quality === 'high') { this._envT = (this._envT || 0) + dtReal; if (this._envT > 2.5) { this.envRebaked = true; this.bakeArenaEnv(); } }
      if (this.podium && !this.podium.done && this.podium.t > 1.2 && (I.pressed('pause') || this._podiumSkip)) { this._podiumSkip = false; this.finishPodium(); }
      if (this.pendingSnap) { const s = this.pendingSnap; this.pendingSnap = null; this.applySnapshot(s); }
      if (I.pressed('pause') && this.phase !== 'ended') BL.Menu.togglePause(this);
      if (I.syncLock && !this.headless) I.syncLock();
      const frozenUI = this.paused && !this.online;
      if (I.pressed('ballcam')) { if (this.phase === 'replay') this.replayView = this.replayView === 'ball' ? 'car' : 'ball'; else this.ballCam = !this.ballCam; }
      const onPodium = this.phase === 'ended' && this.podium && !this.podium.done;
      // (in Free Play the Back button is Reset Ball, so it never opens the scoreboard: there's no one on it anyway)
      BL.HUD.scoreboard((I.held('scoreboard') && this.mode !== 'freeplay') || (this.phase === 'ended' && !BL.Menu.postShown && !onPodium));
      this.handleChatKeys();
      if (this.mode === 'freeplay') {
        if (this.packEdit) { if (!this.paused) BL.TrainPacks.editTick(this, dtReal); }
        else if (this.mapEdit) { if (!this.paused) BL.MapMaker.editTick(this, dtReal); }
        else if (this.drill) { if (I.pressed('reset')) this.drillShot(false); if (this.drill.kind === 'custom') BL.TrainPacks.keys(this); }
        else this.freeplayTick(dtReal);
      }
      // a custom pack: the ball waits for you to move, then the round's clock runs (js/trainpacks.js)
      if (this.drill && this.drill.kind === 'custom') { if (this.phase === 'play' && !this.paused) BL.TrainPacks.timer(this, dtReal); }
      // training pack: a shot that hasn't gone in after 7.5 s moves on (a save, for Goalie)
      else if (this.drill && this.phase === 'play' && !this.paused) { this.drill.t += dtReal; if (this.drill.t > 7.5) { if (this.drill.kind === 'goalie' || (this.drill.kind === 'mixed' && this.drill.i % 3 === 1)) this.drill.ok = (this.drill.ok || 0) + 1; this.drillShot(true); } }
      // team line-up over the intro, once the loading screen is gone
      if (!this.holdSim && !this.introShown && this.introLen && this.phase === 'countdown' && this.phaseT > 3.3) {
        this.introShown = true;
        const names = (t) => this.cars.filter((c) => c.team === t).map((c) => U.tagText(c)).join('  •  ');
        BL.HUD.big(this.teamName(0) + '  VS  ' + this.teamName(1), names(0) + '   |   ' + names(1), '#ffffff', Math.min(this.introLen, this.phaseT - 3) - 0.2);
      }
      // (the intro flyover can't be skipped: it always plays out, 2026-12-06, the user's call)
      if (this.phase === 'replay' && (I.pressed('boost') || I.pressed('jump'))) {
        if (!this.isClient) this.voteSkip('local');
        else if (!this.mySkip) { this.mySkip = true; this.netApi.sendToHost({ t: 'skip' }); }
      }

      if (!frozenUI && !this.holdSim) {
        if (this.slowT > 0) { this.slowT -= dtReal; this.slowmo = this.slowT > 0 ? 0.35 : 1; }
        const dt = Math.min(dtReal, 0.1) * this.timeScale * this.slowmo;
        this.acc += dt;
        let steps = 0;
        while (this.acc >= P.dt && steps < 8) { this.applyLocalInput(); this.stepTick(P.dt); this.acc -= P.dt; steps++; }
        if (steps >= 8) this.acc = 0;
        BL.FX.update(dt);
      }
      const alpha = U.clamp(this.acc / P.dt, 0, 1);
      if (this.phase === 'replay' && this.replay.playing) this.renderReplay(frozenUI ? 0 : dtReal * this.timeScale);
      else this.renderState(alpha, frozenUI ? 0 : dtReal);
      this.updateCamera(dtReal);
      if (this.view2) this.updateCamera2(dtReal);
      if (this.ndOn && this.local && this.local.boosting && !frozenUI && this.phase === 'play') { this.ndBoost = (this.ndBoost || 0) + dtReal; if (this.ndBoost >= 1) { BL.NewDriver.add('boost', this.ndBoost); this.ndBoost = 0; } }
      this.arena.update(dtReal, performance.now() / 1000);
      BL.HUD.update(this, dtReal);
      if (this.view2) BL.HUD.split(this);
      const lc = this.local;
      if (lc && !lc.demolished && this.phase !== 'replay') BL.Audio.setEngine(lc.vel.length(), lc.controls.throttle, lc.boosting, true, lc.onGround, lc.controls.handbrake, lc.supersonic);
      else BL.Audio.setEngine(0, 0, false, false);
      if (this.jumboDirty !== this.score[0] + ':' + this.score[1] + ':' + Math.ceil(this.clock)) {
        this.jumboDirty = this.score[0] + ':' + this.score[1] + ':' + Math.ceil(this.clock);
        this.arena.setJumbotron(this.score[0], this.score[1], this.matchLength ? U.fmtClock(this.clock, this.overtime) : '--');
      }
    }

    // dedicated server: advance the simulation only
    serverUpdate(dtReal) {
      const dt = Math.min(dtReal, 0.1) * this.timeScale * (this.slowT > 0 ? 0.35 : 1);
      if (this.slowT > 0) this.slowT -= dtReal;
      this.acc += dt;
      let steps = 0;
      while (this.acc >= P.dt && steps < 12) { this.stepTick(P.dt); this.acc -= P.dt; steps++; }
      if (steps >= 12) this.acc = 0;
    }

    applyLocalInput() {
      const car = this.local;
      if (!car) return;
      const ic = BL.Input.controls, c = this.netDelay ? this.sendCtl : car.controls;
      const block = this.paused || this.phase === 'ended' || this.phase === 'replay';
      if (block) {
        c.throttle = 0; c.steer = 0; c.pitch = 0; c.roll = 0; c.boost = false; c.jump = false; c.handbrake = false; c.airRollFree = false;
        // (on the podium your jumps go through: js podiumStep lets you hop on your spot)
        c.jumpSeq = ic.jumpSeq; c.itemSeq = ic.itemSeq; if (!this.netDelay) { if (!(this.podium && !this.podium.done)) car.lastJumpSeq = ic.jumpSeq; car.lastItemSeq = ic.itemSeq; }
        // splitscreen: Player 2's pad still gets read, so their jump votes to skip the replay (it needs both votes)
        if (this.local2) {
          const c2 = this.local2.controls, e = BL.Input.readPad2(c2);
          c2.throttle = 0; c2.steer = 0; c2.pitch = 0; c2.roll = 0; c2.boost = false; c2.jump = false; c2.handbrake = false; c2.airRollFree = false;
          this.local2.lastJumpSeq = c2.jumpSeq; this.local2.lastItemSeq = c2.itemSeq;
          if (this.phase === 'replay' && e.jump) this.voteSkip('local2');
        }
        return;
      }
      c.throttle = ic.throttle; c.steer = ic.steer; c.pitch = ic.pitch; c.roll = ic.roll;
      c.boost = ic.boost; c.jump = ic.jump; c.handbrake = ic.handbrake; c.airRollFree = ic.airRollFree;
      c.jumpSeq = ic.jumpSeq; c.itemSeq = ic.itemSeq;
      if (this.local2 && !this.local2.demolished) {
        const e = BL.Input.readPad2(this.local2.controls);
        if (e.ballcam && this.view2) this.view2.ballCam = !this.view2.ballCam;
      }
    }

    // Player 2's camera: run the normal camera logic with Player 2's car and view state swapped in
    updateCamera2(dt) {
      const v = this.view2;
      if (!v) return;
      // (each view keeps its own supersonic FOV kick: a shared one flickered both views)
      const keep = { local: this.local, camera: this.camera, camPos: this.camPos, camFwd: this.camFwd, camUp: this.camUp, camLook: this.camLook, ballCam: this.ballCam, ballEl: this.ballEl, ballPull: this.ballPull, camB: this.camB, ballTip: this.ballTip, camAnchor: this.camAnchor, camAnchorCar: this.camAnchorCar, lookYaw: this.lookYaw, shake: this.shake, fovExtra: this.fovExtra, hfov: BL.App.hfov };
      Object.assign(this, { local: this.local2, camera: v.camera, camPos: v.camPos, camFwd: v.camFwd, camUp: v.camUp, camLook: v.camLook, ballCam: v.ballCam, ballEl: v.ballEl, ballPull: v.ballPull, camB: v.camB, ballTip: v.ballTip, camAnchor: v.camAnchor, camAnchorCar: v.camAnchorCar, lookYaw: v.lookYaw || 0, shake: 0, fovExtra: v.fovExtra || 0 });
      const fov = BL.App.camera.fov;
      this.updateCamera(dt);
      BL.App.camera.fov = fov; BL.App.camera.updateProjectionMatrix(); BL.App.hfov = keep.hfov;
      v.ballEl = this.ballEl; v.ballPull = this.ballPull; v.camB = this.camB; v.ballTip = this.ballTip; v.camAnchor = this.camAnchor; v.camAnchorCar = this.camAnchorCar; v.lookYaw = this.lookYaw; v.fovExtra = this.fovExtra;
      delete keep.hfov;
      Object.assign(this, keep);
    }

    // draw: one full view, or top (Player 1) / bottom (Player 2) in splitscreen
    draw(r, cam) {
      if (!this.view2) { r.render(this.scene, cam); return; }
      // splitscreen side by side: Player 1 on the left half, Player 2 on the right
      const size = r.getSize(_v3), w = size.x, h = size.y, half = Math.floor(w / 2);
      const st = BL.Save.p.settings;
      const vfov = (hf, aspect) => BL.App.vfovFor(hf, aspect, true);
      const c2 = this.view2.camera;
      const keepFov = cam.fov, keepAspect = cam.aspect;
      cam.aspect = half / h; cam.fov = vfov(st.fov, cam.aspect); cam.updateProjectionMatrix();
      c2.aspect = (w - half) / h; c2.fov = cam.fov; c2.updateProjectionMatrix();
      r.setScissorTest(true);
      r.setViewport(0, 0, half, h); r.setScissor(0, 0, half, h); r.render(this.scene, cam);
      r.setViewport(half, 0, w - half, h); r.setScissor(half, 0, w - half, h); r.render(this.scene, c2);
      r.setScissorTest(false); r.setViewport(0, 0, w, h);
      cam.fov = keepFov; cam.aspect = keepAspect; cam.updateProjectionMatrix();
    }

    handleChatKeys() {
      if (BL.Input.pressed('textchat') && !this.headless) BL.HUD.openChat((m) => this.sendChat(m));
      if (this.mode === 'freeplay') return;
      // after the match: the post-game lines (gg, Well played...). On the results screen the D-pad moves round the
      // buttons, so there it's the number keys only.
      const ended = this.phase === 'ended';
      if (ended && BL.Menu.postShown && BL.Input.usingGamepad) return;
      for (let i = 0; i < 4; i++) {
        if (BL.Input.pressed('chat' + (i + 1))) {
          const g = BL.HUD.quickChatGroup();
          if (g < 0) BL.HUD.quickChat(i, ended ? BL.QUICKCHAT_POST : null);
          else {
            const msg = BL.HUD.quickChatLine(g, i);
            BL.HUD.quickChat(-1);
            if (!msg) continue;
            this.sendChat(msg);
            // bots answer a gg now and then
            if (ended && !this.isClient && /gg|well played|fun|what a game/i.test(msg)) for (const c of this.cars) if (c.isBot && Math.random() < 0.45) this.botChat(c, 'gg', 1);
          }
        }
      }
    }
    sendChat(msg) {
      if (!this.local) return;
      // (a cap on chat spam, online only: there it'd flood real people. Against computer players there's no limit at
      // all, 2026-12-13, user: "MAKE SURE IT DONT CHAT A LIMIT THINGY")
      if (this.online) {
        const now = performance.now();
        this.chatTimes = (this.chatTimes || []).filter((t) => now - t < 4000);
        if (this.chatTimes.length >= 5) { BL.HUD.chat('System', this.local.team, 'Slow down a bit, your last message didn\u2019t send.'); return; }
        this.chatTimes.push(now);
      }
      this.showChat(this.local.id, msg);
      if (this.online) this.netApi.chat(this.local.id, msg);
    }
    showChat(id, msg, quick, typed) {
      const c = this.carById[id];
      if (!c) return;
      this.chatNote(c, msg);
      // (someone who isn't a computer player said something: one of those may answer)
      if (!c.isBot && !quick && !this.isClient) this.botAnswer(c, msg);
      const Mo = BL.Mod;
      if (Mo && !c.isLocal && !c.isLocal2 && !Mo.allowed(c.name, c.team, this.local ? this.local.team : c.team, !typed && (quick || (BL.quickChatAll && BL.quickChatAll().indexOf(msg) >= 0)))) return;
      BL.HUD.chat(c.name, c.team, Mo ? Mo.clean(msg) : msg);
    }
    botChat(car, event, chance) {
      // (a toxic bot never misses a chance to say something)
      if (!car.isBot || this.isClient || Math.random() > (car.toxic ? Math.max(0.75, chance || 0.35) : (chance || 0.35))) return;
      // now and then a line of its own (the salty ones more often), otherwise a quick chat
      if (Game.AI_EVENTS.has(event) && this.aiChatOK() && Math.random() < (car.toxic ? 0.5 : 0.15)) {
        this.aiLine(car, event).then((say) => { if (say) this.sayAs(car, say, 300 + Math.random() * 900); else this.botQuick(car, event); });
        return;
      }
      this.botQuick(car, event);
    }
    botQuick(car, event) {
      const msg = BL.AI.chatter(car, event);
      if (!msg) return;
      // ...and spams it, the way people do: "What a save! What a save! What a save!"
      const n = car.toxic && BL.AI.spammy(msg) ? 2 + Math.floor(Math.random() * 3) : 1, at = 400 + Math.random() * 1400;
      for (let i = 0; i < n; i++) setTimeout(() => { if (BL.game === this) { this.showChat(car.id, msg, true); if (this.isHost) this.netApi.broadcast({ t: 'chat', id: car.id, m: msg }); } }, at + i * 280);
    }

    // ---- the computer players' own words (2026-12-13, user: "integrate an ai chatbot for like toxicity so that it can
    // actually talk and respond"): the cloud (/api/chat/bot, a small language model) writes a line in that player's
    // voice from the last few chat messages and the score: an answer when someone types something, or a reaction to
    // a goal, save or demo. The salty ones (car.toxic, about 1 in 7) trash talk, the rest are friendly. It goes through
    // the chat filter and Show Chat From like anything typed. Offline, in the CrazyGames copy, or when the cloud says
    // nothing, it's the usual quick-chat lines. Only the host's (or an offline) game asks, at most 40 times a match.
    // (no limit ever shows: when the cloud can't write one, for whatever reason, it's an ordinary line instead.
    // Only in online play: Play Offline (Exhibition, Season...) never asks, and bots there chat the old way, and with
    // the internet down it stops asking for a couple of minutes. 2026-12-13, user: "if ur offline make it not make a
    // call")
    aiChatOK(reply) {
      const cfg = this.cfg || {};
      return !this.headless && !this.isClient && !BL.CG && !!(BL.Cloud && BL.Cloud.post) && navigator.onLine !== false && !(Game.aiDown > Date.now())
        && !!(this.online || cfg.playlist || cfg.ranked || cfg.disguised) && (this.aiChats || 0) < (reply ? 90 : 45);
    }
    chatNote(car, msg) { const L = this.chatLog || (this.chatLog = []); L.push({ id: car.id, n: car.name, team: car.team, m: String(msg).slice(0, 120) }); if (L.length > 10) L.shift(); }
    aiLine(car, event) {
      if (!this.aiChatOK(event === 'reply') || this.aiBusy) return Promise.resolve('');
      this.aiBusy = true; this.aiChats = (this.aiChats || 0) + 1;
      const my = car.team, log = (this.chatLog || []).map((x) => ({ w: x.id === car.id ? 'me' : x.team === my ? 'mate' : 'opp', n: x.n, m: x.m }));
      const body = { name: car.name, toxic: !!car.toxic, event, mode: (BL.MODES[this.mode] && BL.MODES[this.mode].name) || this.mode, score: [this.score[my], this.score[1 - my]], left: this.matchLength && !this.overtime ? Math.round(this.clock) : 0, log };
      // (no answer at all, or none in 5 s: the internet's out, so no more asking for 2 minutes)
      const down = () => { Game.aiDown = Date.now() + 120000; return null; };
      return Promise.race([BL.Cloud.post('/api/chat/bot', body).then((r) => String((r && r.say) || '')), new Promise((ok) => setTimeout(() => ok(null), 5000))])
        .catch(down).then((say) => {
          this.aiBusy = false;
          if (say === null) { down(); return ''; }
          // (a line with any word the chat filter would bleep isn't used at all, whatever the filter setting)
          const NF = BL.NameFilter;
          return say && NF && NF.bad && say.split(/\s+/).some((w) => NF.bad(w) || NF.bad(w.replace(/[^A-Za-z0-9]/g, ''))) ? '' : say;
        });
    }
    // typed out at a person's speed, then shown and sent to everyone online
    sayAs(car, msg, wait) {
      setTimeout(() => { if (BL.game !== this || !msg) return; this.showChat(car.id, msg, false, true); if (this.isHost) this.netApi.broadcast({ t: 'chat', id: car.id, m: msg }); }, (wait || 0) + Math.min(3000, msg.length * 55));
    }
    // someone said something: a computer player named in it answers, otherwise sometimes one does (a salty one first)
    botAnswer(from, msg) {
      if (!this.aiChatOK(true) && !this.aiBusy) return;
      const bots = this.cars.filter((o) => o.isBot);
      if (!bots.length) return;
      const typed = !(BL.quickChatAll && BL.quickChatAll().indexOf(msg) >= 0), low = String(msg).toLowerCase();
      const bits = (n) => String(n).split(/[^A-Za-z]+|(?=[A-Z][a-z])/).filter((w) => w.length >= 4).map((w) => w.toLowerCase());
      let who = bots.find((o) => low.indexOf(o.name.toLowerCase()) >= 0 || bits(o.name).some((w) => low.indexOf(w) >= 0));
      const named = !!who;
      if (!who) {
        const salty = bots.filter((o) => o.toxic);
        if (Math.random() > (typed ? (salty.length ? 0.85 : 0.55) : salty.length ? 0.12 : 0)) return;
        const pool = salty.length && Math.random() < 0.7 ? salty : bots;
        who = pool[Math.floor(Math.random() * pool.length)];
      }
      if (this.aiAnswerAt && performance.now() - this.aiAnswerAt < 2000) return;
      this.aiAnswerAt = performance.now();
      // (named, and the cloud had nothing to say: a short ordinary answer, so it doesn't just ignore you)
      const plain = () => (named && !(Game.aiDown > Date.now()) ? U.choice(who.toxic ? ['?', 'ok', 'cope', 'lol', 'sure buddy', 'focus', 'whatever', 'k'] : ['lol', 'haha', 'fr', 'ok', 'true', 'yeah']) : '');
      setTimeout(() => {
        const go = (tries) => {
          if (BL.game !== this) return;
          if (this.aiBusy && tries < 6) { setTimeout(() => go(tries + 1), 500); return; }
          this.aiLine(who, 'reply').then((say) => { const m = say || plain(); if (m) this.sayAs(who, m, 200); });
        };
        go(0);
      }, 500 + Math.random() * 1200);
    }

    drillPackDone() {
      const d = this.drill, made = d.kind === 'goalie' ? d.ok || 0 : Math.min(d.n, this.score[0]);
      const what = d.kind === 'goalie' ? 'SAVED' : 'SCORED';
      if (!this.headless) BL.HUD.big('PACK COMPLETE', made + ' / ' + d.n + ' ' + what + ' \u2022 it keeps going, press Reset or go to the menu to stop', '#7dff9a', 3.2);
      if ((d.kind === 'striker' || d.kind === 'goalie') && BL.NewDriver && BL.NewDriver.check(d.kind, made / d.n, made + '/' + d.n) && !this.headless) setTimeout(() => BL.HUD.big('SKILL CHECK DONE', (d.kind === 'goalie' ? 'Goalie' : 'Striker') + ': ' + made + ' / ' + d.n, '#ffd23f', 2.6), 3300);
      d.packs = (d.packs || 0) + 1; d.shots = 0; this.score = [0, 0]; d.ok = 0;
    }
    drillShot(next) {
      const d = this.drill, car = this.local, b = this.ball, A = this.A;
      if (!d || !car) return;
      if (d.kind === 'custom') { BL.TrainPacks.shot(this, next); return; }
      if (next) { d.shots = (d.shots || 0) + 1; if (d.shots === d.n) this.drillPackDone(); }
      if (next) d.i = (d.i + 1) % d.n;
      d.t = 0;
      const rnd = U.rng(d.seed + d.i * 7919), R = (a, z) => a + rnd() * (z - a);
      const kind = d.kind === 'mixed' ? ['striker', 'goalie', 'aerial'][d.i % 3] : d.kind;
      if (kind === 'striker') {
        // a pass rolls across in front of you: put it in the far goal
        car.place(R(-6, 6), -26, 0, 40);
        b.reset(R(-18, 18), 1.2, R(-12, -4));
        b.vel.set(-b.pos.x * R(0.4, 0.7), R(0, 3), R(2, 6));
      } else if (kind === 'goalie') {
        // shots come at your net: keep them out
        car.place(0, -A.hl + 4, 0, 0);
        b.reset(R(-20, 20), R(1, 5), R(-6, 8));
        _v.set(R(-A.goalHW + 1.5, A.goalHW - 1.5), R(1, A.goalH - 1.2), -A.hl - 2).sub(b.pos).normalize().multiplyScalar(R(19, 27));
        b.vel.copy(_v); b.vel.y += 2.5;
      } else {
        // aerial: the ball hangs high, fly up and score
        car.place(R(-10, 10), -30, 0, 40);
        b.reset(R(-12, 12), R(9, 14), R(-12, 0));
        b.vel.set(R(-1, 1), R(2, 4), R(1, 3));
      }
      car.boost = 100; car.vel.set(0, 0, 0); car.angVel.set(0, 0, 0);
      this.phase = 'play';
      if (!this.headless) BL.HUD.big('SHOT ' + (d.i + 1) + ' / ' + d.n, d.name, '#ffffff', 1.3);
    }

    // ---------- Free Play, the way the real game's works ----------
    // Settings > Training (and the pause menu): Goal Reset, Boost (Unlimited / Standard / Auto-Refill after a delay),
    // Game Speed 50-100% and the on-screen list of the ball controls
    fpOpts() {
      const s = BL.Save.p.settings;
      return { goalReset: s.fpGoalReset !== false, boost: s.fpBoost || 'unlimited', refill: s.fpRefill != null ? +s.fpRefill : 1, speed: s.fpSpeed ? +s.fpSpeed : 1, show: s.fpControls !== false };
    }
    freeplayTick(dtReal) {
      const I = BL.Input, o = this.fpOpts();
      // (they apply straight away: they can be changed from the pause menu)
      this.env.unlimitedBoost = o.boost === 'unlimited';
      this.timeScale = o.speed;
      // Auto-Refill: stop boosting for the chosen time and the tank fills back up
      if (o.boost === 'refill' && !this.paused) for (const c of [this.local, this.local2]) {
        if (!c) continue;
        c.fpIdle = c.boosting ? 0 : (c.fpIdle || 0) + dtReal;
        if (c.fpIdle >= o.refill && c.boost < 100) c.boost = Math.min(100, c.boost + 160 * dtReal);
      }
      if (this.paused || this.holdSim) return;
      if (I.pressed('reset')) { this.freeplayReset(); return; }
      if (this.phase !== 'play' || !this.local || this.local.demolished) return;
      let launch = I.pressed('fpLaunch'), defend = I.pressed('fpDefend');
      // both on one button (the real controller default, D-pad right): launch it, then press again while it's up
      // high to send it at the goal, like a shot off the wall or ceiling
      if (launch && defend) { const high = this.ball.pos.y > 5; launch = !high; defend = high; }
      if (I.pressed('fpPossess')) this.fpBall('possess');
      else if (I.pressed('fpDribble')) this.fpBall('dribble');
      else if (I.pressed('fpPass')) this.fpBall('pass');
      else if (launch) this.fpBall('launch');
      else if (defend) this.fpBall('defend');
    }
    // the five Free Play Ball Controls (Rocket League v2.06, after the BakkesMod plugin):
    //  possess  Take Possession: the ball just in front of your car
    //  dribble  Start Dribble: the ball on your bonnet
    //  pass     Pass Ball: sent toward you from up the pitch, landing a little left or right of you
    //  launch   Launch Ball: popped straight up, like the tip-off in Hoops
    //  defend   Defend Shot: shot at the goal nearest the ball
    fpBall(kind) {
      const c = this.local, b = this.ball, A = this.A, g = this.env.gravity;
      if (!c) return;
      const fwd = _f1.set(c.fwd.x, 0, c.fwd.z);
      if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, 1);
      fwd.normalize();
      const inside = (v, m) => { v.x = U.clamp(v.x, -A.hw + m, A.hw - m); v.z = U.clamp(v.z, -A.hl + m, A.hl - m); return v; };
      const throwTo = (to, T) => b.vel.set((to.x - b.pos.x) / T, (to.y - b.pos.y + 0.5 * g * T * T) / T, (to.z - b.pos.z) / T);
      const p = _f2;
      if (kind === 'possess') {
        p.copy(c.pos).addScaledVector(fwd, c.hz + b.r + 0.7); p.y = Math.max(b.r, c.pos.y); inside(p, b.r + 0.5);
        b.reset(p.x, p.y, p.z); b.vel.set(c.vel.x, 0, c.vel.z);
      } else if (kind === 'dribble') {
        p.copy(c.pos).addScaledVector(c.up, c.hy + b.r + 0.08).addScaledVector(c.fwd, 0.2);
        b.reset(p.x, p.y, p.z); b.vel.copy(c.vel);
      } else if (kind === 'pass') {
        const T = 1.5, side = (Math.random() < 0.5 ? -1 : 1) * U.rand(0.8, 2.6);
        p.copy(fwd).applyAxisAngle(_fY, U.rand(-0.6, 0.6)).multiplyScalar(30).add(c.pos); p.y = b.r + 1; inside(p, 5);
        b.reset(p.x, p.y, p.z);
        const to = _f3.copy(c.pos).addScaledVector(c.vel, T * 0.85).addScaledVector(_v3.set(-fwd.z, 0, fwd.x), side);
        to.y = b.r + 0.4; inside(to, 3);
        throwTo(to, T);
      } else if (kind === 'launch') {
        b.hidden = false; b.frozen = 0; b.stuckTo = null; b.heat = null;
        if (b.pos.y < b.r + 0.5) b.pos.y = b.r + 0.5;
        b.vel.set(U.rand(-1, 1), 15.5, U.rand(-1, 1)); b.angVel.set(0, 0, 0);
      } else if (kind === 'defend') {
        b.hidden = false; b.frozen = 0; b.stuckTo = null; b.heat = null;
        const s = b.pos.z < 0 ? -1 : 1, to = _f3.set(U.rand(-0.8, 0.8) * A.goalHW, U.rand(b.r + 0.3, A.goalH - b.r - 0.3), s * (A.hl + 1));
        throwTo(to, U.clamp(b.pos.distanceTo(to) / 30, 0.7, 2.2)); b.angVel.set(0, 0, 0);
      }
      this.phase = 'play';
      if (!this.headless) BL.Audio.play('whoosh', 0.5);
    }
    // Reset Ball: like the real game, the ball back on the centre spot and you back at a kickoff position (a different
    // one each time, so it doubles as kickoff practice)
    freeplayReset(first) {
      this.ball.reset(0, null, 0);
      this.goalBlast = null;
      const o = this.fpOpts(), spot = Phys.kickoffSpots(0, 1, [Math.floor(Math.random() * 5)])[0];
      for (const c of [this.local, this.local2]) {
        if (!c) continue;
        const k = c === this.local ? spot : { x: spot.x + (spot.x > 0 ? -6 : 6), z: spot.z };
        c.place(k.x, k.z, 0, 0);
        c.boost = o.boost === 'standard' ? 33 : 100; c.fpIdle = 0;
        if (c.visOff) c.visOff.set(0, 0, 0);
        if (c.rq) c.rq.copy(c.quat);
      }
      this.phase = 'play';
      if (!first && !this.headless) this.snapCamera();
    }

    // ---------- simulation tick ----------
    stepTick(dt) {
      this.tickN++;
      this.time += dt;
      const ball = this.ball;
      for (const c of this.cars) { c.prevPos.copy(c.pos); c.prevQuat.copy(c.quat); }
      ball.prevPos.copy(ball.pos); ball.prevQuat.copy(ball.quat);

      if (!this.isClient) this.phaseLogic(dt);
      this.env.frozen = this.phase === 'countdown';
      if (this.phase === 'replay' || this.phase === 'ended') {
        if (this.phase === 'ended') { this.endT = (this.endT || 0) + dt; if (this.podium && !this.podium.done) this.podiumStep(dt); }
        return;
      }

      // a kickoff is over once the ball is in play, touched or not: a Rumble plunger, magnet or boot can move it
      // without a touch, and the clock and the bots waiting for the kickoff used to stay stuck until someone hit it
      if (this.kickoffPending && this.phase === 'play' && !this.isClient && this.kickSpot) {
        const b = this.ball;
        if (b.stuckTo || b.frozen > 0 || b.vel.lengthSq() > 1 || b.pos.distanceTo(this.kickSpot) > 0.5) { this.kickoffPending = false; this.clockRunning = true; }
      }
      // bots (Very Low: each bot thinks every other tick with twice the step, for half the CPU)
      if (!this.isClient) { const half = !this.headless && BL.App && BL.App.potato; for (const c of this.cars) if (c.isBot && (!half || (this.tickN + c.id) % 2 === 0)) BL.AI.think(c, this, half ? dt * 2 : dt); }

      // client: record inputs for reconciliation (delay mode: just send them)
      if (this.isClient && this.local) {
        const c = this.netDelay ? this.sendCtl : this.local.controls;
        this.inputSeq++;
        this.inputHist.push({ seq: this.inputSeq, throttle: c.throttle, steer: c.steer, pitch: c.pitch, roll: c.roll, airRollFree: c.airRollFree, jump: c.jump, jumpSeq: c.jumpSeq, boost: c.boost, handbrake: c.handbrake, itemSeq: c.itemSeq });
        if (this.inputHist.length > 180) this.inputHist.shift();
        if (this.tickN % 2 === 0) this.netApi.sendInput(this.inputSeq, c);
      }

      // the goal blast's clock (see goalBlastCar)
      if (this.goalBlast) {
        const B = this.goalBlast, o = B.o;
        B.t += dt;
        if (B.t > (o && o.end ? o.end : B.kind === 'push' ? 0.05 : B.kind === 'pull' ? 1.2 : 1.4)) this.goalBlast = null;
        // does it bite this step? (the jaws snapping shut, the shark diving, the black hole's core)
        else B.bite = !!(o && o.eat) && (o.eat === 'hold' ? B.t > o.from && B.t < o.to : o.eat.some((e) => e > B.t - dt && e <= B.t));
      }
      // (Rumble's freezer, swaps on their way and tornado: once a tick. They used to run with the first car's update, so
      // they all stood still for the 3 s that car was demolished)
      if (this.mode === 'rumble' && !this.isClient && this.phase === 'play') BL.Rumble.world(this, dt);
      // cars
      for (const c of this.cars) {
        if (c.demolished) {
          if (!this.isClient) { c.respawnTimer -= dt; if (c.respawnTimer <= 0) this.respawn(c); }
          continue;
        }
        if (this.mode === 'rumble' && !this.isClient) { BL.Rumble.tick(this, c, dt); if (c.demolished) continue; }
        if (this.goalBlast && !this.isClient) this.goalBlastCar(c, dt);
        Phys.stepCar(c, dt, this.env);
        this.carEvents(c);
      }
      // Survival: the ring, knock-outs and the end (js/survival.js)
      if (this.mode === 'survival' && BL.Survival) BL.Survival.tick(this, dt);
      // ball
      if (ball.stuckTo && !ball.stuckTo.demolished) {
        const s = ball.stuckTo;
        BL.Rumble.hold(this, ball, s, dt);
        // (the held ball is part of the car: where it would sink into the floor or a wall, both come out and the car
        // stops moving into that surface)
        if (Phys.heldBallOut && Phys.heldBallOut(ball, _held) > 0) {
          s.pos.add(_held); ball.pos.copy(s.pos).add(_v.copy(ball.stickOff).applyQuaternion(s.quat));
          _held.normalize();
          const vn = s.vel.dot(_held);
          if (vn < 0) s.vel.addScaledVector(_held, -vn);
        }
        // (when it comes off is up to js/rumble.js, on the host)
      } else {
        if (ball.stuckTo) { if (this.isClient) { ball.stuckTo = null; ball.stickOff = null; } else BL.Rumble.drop(this, 'demo'); }
        if (this.launchT > 0) { this.launchT -= dt; if (this.launchT <= 0) { ball.vel.y = this.A.launch.v; this.trustBallUntil = 0; } }
        Phys.stepBall(ball, dt, this.env);
        // Dropshot: the ball came down on the floor (the host decides what breaks)
        if (ball.floorHit) { if (!this.isClient && BL.ModeMaps && this.phase === 'play') BL.ModeMaps.dsFloorHit(this, ball.floorHit); ball.floorHit = null; }
        if (ball.bounced) { if (ball.bounced > 3 && this.phase !== 'replay') { BL.Audio.play('hit', Math.min(0.5, ball.bounced / 40)); this.replay.event({ k: 'bounce', s: ball.bounced }); } ball.bounced = 0; }
      }
      // collisions
      let touched = null;
      // (the order rotates every tick: the car checked last wins a touch on the same tick, so a fixed order would
      // hand every dead-even 50/50 and kickoff to the same team)
      const nc = this.cars.length, off = nc ? this.tickN % nc : 0;
      for (let ci = 0; ci < nc; ci++) {
        const c = this.cars[(ci + off) % nc];
        if (ball.stuckTo === c) continue;
        const t = Phys.collideCarBall(c, ball, this.env, this.time);
        if (t) { this.onTouch(c, t); touched = c; }
      }
      for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
        const ev = Phys.collideCars(this.cars[i], this.cars[j], this.env);
        if (!ev) continue;
        if (ev.type === 'demo' && !this.isClient) this.onDemo(ev.attacker, ev.victim);
        else if (ev.type === 'bump' && ev.strength > 5) {
          BL.Audio.play('bump', Math.min(1, ev.strength / 20) * this.volFor(ev.victim));
          this.replay.event({ k: 'bump', s: ev.strength });
          if (!this.isClient && ev.attacker && ev.victim && ev.attacker.team !== ev.victim.team) ev.attacker.stats.bumps = (ev.attacker.stats.bumps || 0) + 1;
          if (!this.isClient && this.phase === 'goal' && this.lastGoal && !this.lastGoal.fived) this.highFive(ev.attacker, ev.victim);
        }
      }
      if (!this.isClient) {
        this.padLogic(dt);
        // goal check
        if (this.phase === 'play' || this.phase === 'countdown') {
          const g = Phys.goalCheck(ball);
          if (g >= 0) this.onGoal(g);
        }
        this.clockLogic(dt);
        this.seatLogic();
        this.forfeitCheck(dt);
        if (this.pendingEval && touched === null) this.evalTouch();
      }
      this.predT -= dt;
      if (this.predT <= 0 || touched) { this.refreshPrediction(); if (touched && !this.isClient) this.evalTouch(); }
      // replays show play only (not the frozen kickoff countdown)
      if (this.phase === 'play' || this.phase === 'goal') this.replay.record(dt);
      if (this.isHost && this.online && this.tickN % (this.cars.filter((c) => !c.isBot).length > 4 ? 6 : 4) === 0) (this.netApi.broadcastFast || this.netApi.broadcast)(this.makeSnapshot());
    }

    volFor(car) {
      if (!this.local || car === this.local) return 1;
      const d = car.pos.distanceTo(this.local.pos);
      return U.clamp(1 - d / 60, 0.08, 1);
    }

    carEvents(c) {
      if (!c.events.length) return;
      const v = this.volFor(c);
      for (const e of c.events) {
        if (e === 'jump') BL.Audio.play('jump', v);
        else if (e === 'djump') BL.Audio.play('doublejump', v);
        else if (e === 'dodge') { BL.Audio.play('dodge', v); this.gasPuff(c, 14, 1.4); }
        else if (e === 'land' && c.airTime > 0.4) { BL.Audio.play('land', v * 0.7); if (BL.Vis) BL.Vis.land(this, c); }
        else if (e === 'flipReset') { BL.Audio.play('shutter', v); this.flipResetBurst(c); }
        else if (e === 'airroll') this.gasPuff(c, 6, 0.8);
      }
      // (the tutorial checks your moves a few times a second: it reads what you've done since it last looked)
      if (this.cfg.tutorial && c.isLocal) { const T = this.tutMoves || (this.tutMoves = {}); for (const e of c.events) T[e] = (T[e] || 0) + 1; }
      c.events.length = 0;
    }

    refreshPrediction() {
      Phys.predictBall(this.ball, 4, 1 / 30, this.env, this.prediction, this.env.heatseeker ? 4 : 1);
      this.predT = 0.1;
      // a shot ends once the ball stops heading for that goal (post, save, miss)
      if (this.lastShot && Phys.predictedGoal(this.prediction, 3.5) !== 1 - this.lastShot.team) this.lastShot = null;
    }

    playerLoaded(pid) { this.waiting.delete(pid); }

    // tournaments (like the real ones): no match runs past 11 minutes, kickoffs and replays included. Still tied at
    // the limit (a long overtime): the team with more shots wins, a coin flip if those are level too.
    capClock(dt) {
      if (!this.cfg.ctx || this.cfg.ctx.kind !== 'tour' || this.phase === 'ended' || this.matchOver) return;
      if (this.phase === 'countdown' && this.phaseT > 3) return; // (not the team intro)
      this.capT = (this.capT || 0) + dt;
      if (this.capT < TOUR_CAP_SECS) return;
      if (this.score[0] === this.score[1]) {
        const sh = [0, 1].map((t) => this.cars.filter((c) => c.team === t).reduce((a, c) => a + (c.stats.shots || 0), 0));
        this.capHow = sh[0] !== sh[1] ? 'shots' : 'coin';
        this.capWin = sh[0] !== sh[1] ? (sh[0] > sh[1] ? 0 : 1) : (Math.random() < 0.5 ? 0 : 1);
        this.bigAll('TIME LIMIT', this.capHow === 'shots' ? 'Most shots wins' : 'Shots level: coin flip', '#ffd23f', 2.5);
      }
      this.endMatch();
    }

    phaseLogic(dt) {
      this.capClock(dt);
      if (this.phase === 'countdown' && this.waiting.size && this.waitT < 15) {
        this.waitT += dt;
        this.phaseT = Math.max(this.phaseT, 3.3);
        if (Math.floor(this.waitT) !== Math.floor(this.waitT - dt)) {
          const msg = { t: 'ev', e: 'wait', n: this.waitTotal - this.waiting.size, total: this.waitTotal };
          this.netApi.broadcast(msg);
          if (!this.headless) this.onNetEvent(msg);
        }
        return;
      }
      if (this.tickN % 600 === 0) for (const c of this.cars) if (c.isBot || c.fakePing) c.ping = U.clamp((c.ping || 40) + U.randInt(-6, 6), 12, c.fakePing ? 60 : 140);
      if (this.phase === 'countdown') {
        this.phaseT -= dt;
        const n = Math.ceil(this.phaseT);
        if (n !== this.lastCount && n > 0 && n <= 3) { this.lastCount = n; this.countVisual(n); if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'count', n }); }
        if (this.phaseT <= 0) {
          this.phase = 'play';
          // (Hoops and Dropshot: the ball pops up off the floor a moment after GO; Heatseeker's at once)
          if (this.A.launch && this.mode !== 'freeplay') this.launchT = this.A.launch.delay;
          if (this.hsPop && this.env.heatseeker && this.ball.heat && this.ball.heat.wait) { this.ball.vel.set(0, this.hsPop.y, this.hsPop.z); this.hsPop = null; }
          this.countVisual(0);
          if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'count', n: 0 });
        }
      } else if (this.phase === 'goal') {
        this.phaseT -= dt;
        if (this.phaseT <= 0) {
          if (this.packEdit) BL.TrainPacks.editGoal(this);
          else if (this.drill) this.drillShot(true);
          else if (this.mode === 'freeplay') { this.ball.reset(0, null, 0); this.phase = 'play'; }
          else if (this.matchOver && !this.replay.canPlay()) this.endMatch();
          else this.startReplay();
        }
      } else if (this.phase === 'replay') {
        this.phaseT -= dt;
        this.replayClock = (this.replayClock || 0) + dt;
        if (this.botSkips) for (const b of this.botSkips) if (!b.done && this.replayClock >= b.t) { b.done = true; this.addSkipName(b.c); this.sendSkipNames(this.skipVotes ? this.skipVotes.size : 0, this.humanCount()); }
        if (this.phaseT <= 0.4 && !this.replayFading) {
          this.replayFading = true;
          if (!this.headless) BL.HUD.fade(1, 0.38);
          if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'rfade' });
        }
        if (this.phaseT <= 0) this.afterReplay();
      }
    }

    countVisual(n) {
      if (n > 0) { BL.HUD.big(String(n), this.overtime ? 'OVERTIME' : '', '#ffffff', 0.9); BL.Audio.play('count'); }
      else { BL.HUD.big('GO!', '', '#ffd23f', 0.8); BL.Audio.play('go'); }
    }

    clockLogic(dt) {
      if (this.phase === 'play') this.sinceKick = (this.sinceKick || 0) + dt;
      if (this.phase !== 'play' || !this.clockRunning) return;
      this.playTime = (this.playTime || 0) + dt; // seconds of real play (XP is earned per second, like the real game)
      if (this.matchLength <= 0) return;
      if (this.overtime) { this.clock += dt; return; }
      this.clock -= dt;
      if (this.clock <= 0) {
        this.clock = 0;
        this.zeroWait += dt;
        const onGround = this.ball.pos.y < this.ball.r + 0.4;
        if (onGround || this.zeroWait > 6) this.timeUp();
      }
    }

    timeUp() {
      if (this.score[0] === this.score[1]) {
        this.overtime = true;
        this.clock = 0;
        this.zeroWait = 0;
        this.bigAll('OVERTIME', 'Next goal wins!', '#ffd23f', 2.5);
        BL.Audio.play('buzzer');
        this.kickoff();
      } else this.endMatch();
    }

    // after a goal (while everyone can still drive), a team-mate bumping the scorer gets a Low Five (5) or, both in the
    // air, a High Five (20): once a goal, like the real game's
    highFive(a, b) {
      const sc = this.carById[this.lastGoal.scorer];
      if (!sc || !a || !b || (a !== sc && b !== sc)) return;
      const mate = a === sc ? b : a;
      if (mate.team !== sc.team || mate === sc) return;
      this.lastGoal.fived = true;
      if (!a.onGround && !b.onGround) this.addScore(mate, 20, 'HIGH FIVE'); else this.addScore(mate, 5, 'LOW FIVE');
    }

    bigAll(text, sub, color, dur) {
      BL.HUD.big(text, sub, color, dur);
      if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'big', text, sub, color, dur });
    }

    padLogic(dt) {
      const ps = this.padState;
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        if (!p.active) {
          p.timer -= dt;
          if (p.timer <= 0) { p.active = true; this.arena.setPad(i, true); }
          continue;
        }
        const r2 = p.big ? 2.08 * 2.08 : 1.44 * 1.44;
        for (const c of this.cars) {
          if (c.demolished || c.boost >= 100 || this.env.unlimitedBoost || (this.env.spikeDrop && this.ball.stuckTo === c)) continue; // (Spike Drop: no boost for whoever has the ball)
          const dx = c.pos.x - p.x, dz = c.pos.z - p.z;
          if (dx * dx + dz * dz < r2 && c.pos.y < 1.9) {
            c.boost = Math.min(100, c.boost + (p.big ? 100 : 12)); c.stats.pads = (c.stats.pads || 0) + 1;
            p.active = false; p.timer = p.big ? 10 : 4;
            this.arena.setPad(i, false);
            if (c.isLocal) BL.Audio.play(p.big ? 'padBig' : 'padSmall');
            break;
          }
        }
      }
    }

    respawn(c) {
      if (this.mode === 'survival' && BL.Survival) { BL.Survival.respawn(this, c); return; }
      const mates = this.cars.filter((o) => o.team === c.team);
      const s = Phys.respawnSpot(c.team, mates.indexOf(c));
      c.place(s.x, s.z, s.x, s.z + (c.team === 0 ? 10 : -10));
      c.boost = 33;
      if (this.env.spikeDrop) c.spikeOff = BL.Rumble.SD.respawn;
      c.visOff.set(0, 0, 0); c.rq.copy(c.quat);
      if (c.isLocal) BL.HUD.spectate(null);
    }

    // ---------- events ----------
    onTouch(car, t) {
      // (a frozen Rumble ball is let go by the first touch)
      if (this.ball.frozen > 0 && !this.isClient) this.ball.frozen = 0;
      if (t.fresh) {
        BL.Audio.play('hit', Math.min(1, t.strength / 30) * this.volFor(car));
        BL.FX.hit(t.point, t.strength);
        this.replay.event({ k: 'hit', x: t.point.x, y: t.point.y, z: t.point.z, s: t.strength });
        if (car.isLocal && !this.netDelay) this.trustBallUntil = this.time + (this.netApi.rtt || 0.1) * 1.3 + 0.05;
        if (car.isLocal && this.ndOn && this.mode === 'freeplay' && !this.drill) BL.NewDriver.add('fpTouch', 1);
      }
      if (this.isClient) return;
      if (this.kickoffPending) { this.kickoffPending = false; this.clockRunning = true; car.stats.firstTouches = (car.stats.firstTouches || 0) + 1; }
      if (!t.fresh) return;
      const aerial = !car.onGround && this.ball.pos.y > 2.5;
      this.touches.push({ car, t: this.time, aerial, x: car.pos.x, z: car.pos.z });
      if (this.touches.length > 30) this.touches.shift();
      car.stats.touches++;
      // touches earn a few points quietly (no pop-up); aerial touches more, high ones the most
      car.stats.score += 2;
      if (aerial) { car.stats.aerialHits++; car.stats.score += this.ball.pos.y > 6 ? 10 : 5; }
      // Heatseeker: the touch sends it at the other team's goal; it speeds up only if the last touch was over a second ago
      if (this.env.heatseeker) {
        const H = Phys.HS, prev = this.ball.heat, sp = prev ? prev.speed : H.initial;
        // (and, as in the real game, only when the touch sends it the other way: a team's own second touch doesn't)
        const up = prev && !prev.wait && prev.team !== car.team && this.time - (prev.hitT == null ? -9 : prev.hitT) > H.stepGap;
        this.ball.heat = { team: car.team, speed: up ? Math.min(H.maxSpeed, sp + H.step) : sp, hitT: this.time };
      }
      if (this.mode === 'rumble') BL.Rumble.touch(this, car, t);
      this.pendingEval = { car, ownDanger: Phys.predictedGoal(this.prediction, 2.5) === car.team, fast: this.ball.vel.length() };
    }

    evalTouch() {
      const e = this.pendingEval;
      this.pendingEval = null;
      if (!e) return;
      const car = e.car;
      const g = Phys.predictedGoal(this.prediction, 3.5);
      if (e.ownDanger && g !== car.team) {
        const epic = !car.onGround || e.fast > 30;
        car.stats.saves++;
        if (epic) car.stats.epicSaves++;
        this.addScore(car, epic ? 75 : 50, epic ? 'EPIC SAVE' : 'SAVE');
        // the saver's anthem plays out in the stadium for everyone (online players get it from the host)
        if (!this.headless && BL.Anthems) BL.Anthems.playNear(car, 'save');
        if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'anth', c: car.id });
        this.botChat(this.cars.find((o) => o.team !== car.team && o.isBot) || car, 'save', 0.3);
      } else if (g === 1 - car.team) {
        // one shot per attack: more touches on a ball already going in (pushing it, dribbling) don't count again
        const ls = this.lastShot;
        if (ls && ls.team === car.team && !this.touches.some((tt) => tt.t > ls.t && tt.car.team !== car.team)) return;
        this.lastShot = { team: car.team, t: this.time };
        car.stats.shots++;
        this.addScore(car, 20, 'SHOT ON GOAL');
      }
    }

    addScore(car, pts, label) {
      car.stats.score += pts;
      if (label) this.popup(car, label, pts);
      if (label && (car === this.local || car === this.local2)) BL.Audio.play('stat', 0.55);
    }

    popup(car, text, pts) {
      if (car.isLocal) BL.HUD.popup(text, pts, BL.TEAM_MAIN[car.team]);
      else if (this.isHost && !car.isBot && car.pid) this.netApi.sendTo(car.pid, { t: 'ev', e: 'pop', text, pts });
    }

    onDemo(attacker, victim) {
      victim.demolished = true;
      victim.respawnTimer = 3;
      victim.boosting = false;
      if (this.ball.stuckTo === victim) this.ball.stuckTo = null;
      if (this.mode === 'rumble') BL.Rumble.clearFx(victim);
      attacker.stats.demos++;
      this.addScore(attacker, 25, 'DEMOLITION');
      this.demoVisual(attacker.id, victim.id);
      if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'demo', a: attacker.id, v: victim.id });
      this.botChat(attacker, 'demo', 0.25);
    }
    // eaten by a goal explosion: demolished like a demo, but nobody scores for it
    blastDemo(B, victim) {
      if (victim.demolished) return;
      victim.demolished = true; victim.respawnTimer = 3; victim.boosting = false;
      if (this.ball.stuckTo === victim) this.ball.stuckTo = null;
      const by = this.carById[B.by] ? B.by : victim.id;
      this.demoVisual(by, victim.id);
      if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'demo', a: by, v: victim.id });
    }
    demoVisual(aid, vid) {
      const a = this.carById[aid], v = this.carById[vid];
      if (!a || !v) return;
      v.demolished = true;
      BL.FX.demo(v.pos.clone(), BL.TEAM_MAIN[v.team]);
      BL.Audio.play('demo', this.volFor(v));
      this.replay.event({ k: 'demo', x: v.pos.x, y: v.pos.y, z: v.pos.z, team: v.team });
      BL.HUD.feed(`<b style="color:${BL.TEAM_MAIN[a.team]}">${U.esc(a.name)}</b> ${BL.ICON('demo', 15)} <b style="color:${BL.TEAM_MAIN[v.team]}">${U.esc(v.name)}</b>`);
      if (v.isLocal) { BL.HUD.spectate('DEMOLISHED BY ' + a.name.toUpperCase() + ', respawning...'); this.shake = Math.max(this.shake, 0.6); }
    }

    onGoal(team) {
      const ball = this.ball;
      // Free Play with Goal Reset off: no explosion, the ball just goes on into the net and can be played back out
      if (this.mode === 'freeplay' && !this.drill && !this.packEdit && !this.fpOpts().goalReset) return;
      this.score[team]++;
      // scorer = last touch by scoring team
      let scorer = null, assist = null, scorerTouch = null;
      for (let i = this.touches.length - 1; i >= 0; i--) {
        if (this.touches[i].car.team === team) { scorer = this.touches[i].car; scorerTouch = this.touches[i]; break; }
      }
      if (scorerTouch) {
        for (let i = this.touches.indexOf(scorerTouch) - 1; i >= 0; i--) {
          const t = this.touches[i];
          if (t.car === scorer) continue;
          if (t.car.team === team && scorerTouch.t - t.t < 5) assist = t.car;
          break;
        }
      }
      const ownGoal = !scorer && this.touches.length > 0;
      if (ownGoal) { const og = this.touches[this.touches.length - 1].car; og.stats.ownGoals = (og.stats.ownGoals || 0) + 1; }
      if (scorer) {
        scorer.stats.goals++;
        this.addScore(scorer, 100, 'GOAL');
        if (scorerTouch.aerial) { scorer.stats.aerialGoals++; this.addScore(scorer, 25, 'AERIAL GOAL'); }
        if (this.overtime) this.addScore(scorer, 25, 'OVERTIME GOAL');
        const gz = team === 0 ? this.A.hl : -this.A.hl;
        if (Math.abs(scorerTouch.z - gz) > this.A.hl * 1.05) { scorer.stats.longGoals++; this.addScore(scorer, 20, 'LONG GOAL'); }
        if (scorer.stats.goals === 3) scorer.stats.hatTricks = (scorer.stats.hatTricks || 0) + 1; // counted, no pop-up
      }
      if (assist) { assist.stats.assists++; this.addScore(assist, 50, 'ASSIST'); }
      this.maybeAbandon();
      const lo = scorer ? scorer.loadout : null;
      const ex = lo && lo.explosion ? lo.explosion : { id: 'explosion_classic' };
      const exDef = BL.ITEM_BY_ID[ex.id] || BL.ITEM_BY_ID.explosion_classic;
      const data = { team, scorer: scorer ? scorer.id : -1, assist: assist ? assist.id : -1, x: ball.pos.x, y: ball.pos.y, z: ball.pos.z, fx: exDef.fx, paint: ex.paint || null, own: ownGoal,
        kt: Math.round(this.sinceKick || 0), sp: Math.round(ball.vel.length() * 10) / 10 };
      this.goalVisual(data);
      if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'goal', d: data });
      // the explosion moves the cars near the goal: knocked back, sucked in or slung round, by explosion
      // (grabbing ones pull toward their model: the explosion goes off 2.5 m out of the goal, the model `at` past that)
      const fz = -Math.sign(ball.pos.z || 1), bo = exDef.blast || null;
      this.goalBlast = { kind: exDef.force || 'push', x: ball.pos.x, y: Math.max(1, ball.pos.y), z: ball.pos.z, t: 0, hit: new Set(), by: scorer ? scorer.id : -1,
        o: bo, fz, ax: ball.pos.x, ay: Math.max(1.2, ball.pos.y), az: ball.pos.z + fz * (2.5 + (bo ? bo.at || 0 : 0)) };
      this.phase = 'goal';
      this.phaseT = this.mode === 'freeplay' ? 2.5 : 3.5;
      this.clockRunning = false;
      if (this.overtime) this.matchOver = true;
      if (this.goalsToWin && this.score[team] >= this.goalsToWin) this.matchOver = true;
      this.lastConceded = 1 - team;
      for (const c of this.cars) if (c.isBot && Math.random() < 0.5) this.botChat(c, c.team === team ? 'goalFor' : 'goalAgainst', 0.4);
    }

    goalVisual(d) {
      const ball = this.ball;
      ball.hidden = true;
      ball.stuckTo = null;
      _v.set(d.x, d.y, d.z);
      const paint = d.paint ? BL.PAINT_BY_ID[d.paint].color : null;
      BL.FX.goalExplosion(d.fx, _v, BL.TEAM_MAIN[d.team], paint);
      this.arena.flashGoal(1 - d.team);
      this.goalCelebration(d);
      BL.Audio.play('horn'); BL.Audio.cheer(1);
      this.slowT = this.mode === 'freeplay' ? 0 : 0.7;
      this.replay.markGoal();
      this.lastGoal = d;
      const scorer = this.carById[d.scorer];
      // the scorer's player anthem plays for everyone through the replay
      if (!this.headless && BL.Anthems && scorer) BL.Anthems.playNear(scorer, 'goal');
      // ("MOON SCORED!" in the real game's gold; the assist shows in the feed and on the assister's own pop-up)
      const title = this.mode === 'freeplay' ? 'GOAL!' : (scorer && !d.own ? scorer.name.toUpperCase() : this.teamName(d.team)) + ' SCORED!';
      BL.HUD.big(title, '', this.mode === 'freeplay' ? BL.TEAM_MAIN[d.team] : '#ffc83d', this.mode === 'freeplay' ? 2.4 : 3.3);
      if (scorer && this.mode !== 'freeplay') BL.HUD.feed(`${BL.ICON('goal', 15)} <b style="color:${BL.TEAM_MAIN[d.team]}">${U.esc(scorer.name)}</b> scored`);
    }

    // ---- forfeits, like the real game ----
    // Only online-style Casual, Competitive and Extra Modes matches can be forfeited: never private matches,
    // exhibitions, seasons, New Driver, tournaments (those only have abandoning), club scrims, Survival or Free Play. And
    // only from 3:30 on the clock (90 seconds played; any time in overtime); before that there's only abandoning.
    // Everyone on the team has a vote, bot teammates too: a bot says yes or no the way a player would (how far behind,
    // how long is left), a few seconds after the vote starts, so a vote can fail. The vote lasts 15 seconds and only
    // the team voting sees it; whoever started a vote that failed can't start another for a minute (a teammate can).
    // A bot on a team that's well behind starts a vote of its own now and then (its team still has to agree).
    forfeitable() {
      const c = this.cfg || {};
      return !!(c.playlist && this.mode !== 'freeplay' && this.mode !== 'survival' && !c.drill && !(c.ctx && (c.ctx.kind === 'tour' || c.ctx.kind === 'scrim')));
    }
    forfeitOpen() {
      if (!this.forfeitable() || this.phase === 'ended') return false;
      return !!(this.overtime || (this.matchLength > 0 ? this.clock <= 210 : (this.playTime || 0) >= 90));
    }
    // (the vote's banners go only to the team voting)
    teamBig(team, text, sub, color, dur) {
      if (!this.headless && this.local && this.local.team === team) BL.HUD.big(text, sub, color, dur);
      if (this.isHost) for (const c of this.cars) if (c.team === team && !c.isBot && c.pid && !c.isLocal && !c.isLocal2) this.netApi.sendTo(c.pid, { t: 'ev', e: 'big', text, sub, color, dur });
    }
    // how likely a bot is to vote yes: it won't give up a game it's winning or close in, and gives up a blowout
    ffChance(car) {
      const t = car.team, down = this.score[1 - t] - this.score[t], left = this.matchLength > 0 && !this.overtime ? this.clock : 999;
      let p = down <= 0 ? 0.03 : down === 1 ? 0.15 : down === 2 ? 0.45 : down === 3 ? 0.78 : 0.93;
      if (down >= 2 && left < 90) p += 0.12;
      if (this.goalsToWin && down >= 3) p += 0.12;
      if (car.toxic && down > 0) p += 0.12;
      return U.clamp(p, 0, 0.97);
    }
    forfeitCheck(dt) {
      if (this.isClient || !this.forfeitable()) return;
      const ffv = this.ffv || (this.ffv = [null, null]);
      for (const v of ffv) {
        if (!v) continue;
        for (const [id, b] of v.bots) {
          if (b.done || this.time < b.at) continue;
          b.done = true;
          const car = this.carById[id];
          if (!car || car.team !== v.team || !car.isBot) continue;
          if (b.yes) { v.yes.add(id); if (Math.random() < 0.3) this.botChat(car, 'ffYes', 1); if (!this.ffPassed(v)) this.ffShow(v); }
          else if (Math.random() < 0.55) this.botChat(car, 'ffNo', 1);
        }
        if (this.ffPassed(v)) { this.forfeitTeam(v.team); return; }
        if (this.time > v.until) {
          this.teamBig(v.team, 'FORFEIT VOTE FAILED', 'Not everyone agreed', '#ff8a8a', 1.8);
          (this.ffCool || (this.ffCool = {}))[v.by] = this.time + 60;
          (this.ffLast || (this.ffLast = {}))[v.team] = this.time;
          ffv[v.team] = null;
        }
      }
      if (this.phase !== 'play' || !this.forfeitOpen()) return;
      this.ffT = (this.ffT || 0) + dt;
      if (this.ffT < 2) return;
      this.ffT = 0;
      const last = this.ffLast || (this.ffLast = {});
      // (2026-12-05, user: "allow ais to vote to concede": bots start votes like real players do once a game is gone:
      // 4+ down any time, 3+ down with under 2:30 left, 2+ down in the last minute; a toxic one gives up sooner. Either
      // team: a team of bots you're thrashing concedes too; your own team still needs your yes)
      for (const t of [0, 1]) {
        if (ffv[t] || this.time - (last[t] == null ? -999 : last[t]) < 60) continue;
        const bots = this.cars.filter((c) => c.team === t && c.isBot);
        if (!bots.length) continue;
        const down = this.score[1 - t] - this.score[t], left = this.matchLength > 0 && !this.overtime ? this.clock : 999;
        const toxic = bots.some((c) => c.toxic);
        const ch = this.goalsToWin ? (down >= 4 ? 0.5 : 0) : down >= 4 ? 0.5 : down >= 3 && left < 150 ? 0.35 : down >= 2 && left < 60 ? 0.2 : toxic && down >= 3 ? 0.15 : 0;
        if (!ch || Math.random() > ch) continue; // (checked every 2 s: not the very moment it goes bad)
        const by = U.choice(toxic ? bots.filter((c) => c.toxic) : bots);
        last[t] = this.time;
        if (Math.random() < 0.6) this.botChat(by, 'ffStart', 1);
        this.castForfeit(by.id);
        return;
      }
    }

    // a team gives up: the other team wins
    forfeitTeam(t) {
      if (this.phase === 'ended') return;
      this.forfeited = t; this.ffv = [null, null];
      this.bigAll(this.teamName(t) + ' FORFEITED', 'The other team wins', '#ffffff', 2.5);
      this.endMatch();
    }
    // who votes: everyone on the team, bots included (a splitscreen pair counts as one)
    voters(team) {
      return this.cars.filter((c) => c.team === team && !(c.isLocal2 && this.local && this.local.team === team)).map((c) => c.id);
    }
    ffPassed(v) { const need = this.voters(v.team); return need.length > 0 && need.every((id) => v.yes.has(id)); }
    ffShow(v) {
      const need = this.voters(v.team), n = need.filter((id) => v.yes.has(id)).length, by = this.carById[v.by];
      // (your vote is in the pause menu, like the real game: the banner says so while you haven't voted)
      const ask = this.local && this.local.team === v.team && !v.yes.has(this.local.id) ? '  •  Pause > VOTE TO FORFEIT' : '';
      this.teamBig(v.team, 'FORFEIT VOTE', (by ? by.name + ' wants to forfeit  •  ' : '') + n + ' / ' + need.length + ' voted yes' + ask, '#ffd27a', ask ? 4 : 2.4);
    }
    // a vote from a player (host / offline; clients send 'ff'): { done } / { n, of } / { closed } / { cooldown }
    castForfeit(carId) {
      const car = this.carById[carId];
      if (!car || this.phase === 'ended' || this.isClient) return null;
      if (!this.forfeitable()) return { closed: 'never' };
      if (!this.forfeitOpen()) return { closed: 'early' };
      const team = car.team, need = this.voters(team), voter = car.isLocal2 && this.local ? this.local.id : carId;
      const ffv = this.ffv || (this.ffv = [null, null]);
      let v = ffv[team];
      if (!v) {
        const cool = (this.ffCool || {})[voter];
        if (cool && this.time < cool) return { cooldown: Math.ceil(cool - this.time) };
        v = ffv[team] = { team, by: voter, yes: new Set(), until: this.time + 15, bots: new Map() };
        for (const id of need) { const c = this.carById[id]; if (c && c.isBot && id !== voter) v.bots.set(id, { at: this.time + 1.5 + Math.random() * 6, yes: Math.random() < this.ffChance(c), done: false }); }
      }
      v.yes.add(voter);
      if (this.ffPassed(v)) { this.forfeitTeam(team); return { done: true }; }
      this.ffShow(v);
      return { done: false, n: need.filter((id) => v.yes.has(id)).length, of: need.length };
    }
    // the vote this player's team has going, for the pause menu: { n, of, mine }
    ffState(team) {
      const v = this.ffv && this.ffv[team];
      if (!v) return null;
      const need = this.voters(team);
      return { n: need.filter((id) => v.yes.has(id)).length, of: need.length, mine: !!(this.local && v.yes.has(this.local.id)) };
    }

    endMatch() {
      if (this.phase === 'ended') return;
      this.phase = 'ended';
      this.endT = 0;
      // a forfeit hands the win to the other team whatever the score; a tournament match that hit its time cap still
      // tied goes to the team with more shots (a coin flip if that's level too)
      // (Survival: the last car left wins, on its own: js/survival.js)
      const sv = this.mode === 'survival' && BL.Survival && this.sv ? BL.Survival.result(this) : null;
      const winner = sv ? this.carById[sv.winner].team : this.forfeited != null && this.forfeited >= 0 ? 1 - this.forfeited : this.capWin != null ? this.capWin : this.score[0] === this.score[1] ? -1 : (this.score[0] > this.score[1] ? 0 : 1);
      let mvp = sv ? this.carById[sv.winner] : null;
      if (!sv) for (const c of this.cars) if (c.team === winner && (!mvp || c.stats.score > mvp.stats.score || (c.stats.score === mvp.stats.score && String(c.name).toLowerCase() < String(mvp.name).toLowerCase()))) mvp = c;
      const results = {
        winner, score: this.score.slice(), mode: this.mode, mapId: this.map.id, ranked: this.cfg.ranked || null, casual: this.cfg.casual || null, online: this.online,
        mvp: mvp ? mvp.id : -1,
        players: this.cars.map((c) => ({ id: c.id, name: c.name, tag: c.tag, tagc: c.tagc, team: c.team, isBot: c.isBot, skill: c.isBot ? c.skill : null, mmr: c.mmr, stats: Object.assign({}, c.stats) })),
        teamNames: [this.teamName(0), this.teamName(1)],
        forfeit: this.forfeited == null ? -1 : this.forfeited, capWin: this.capWin == null ? null : this.capHow,
        localId: this.local ? this.local.id : -1, botSkill: this.cfg.botSkill, playSecs: Math.round(this.playTime || 0),
        survival: sv,
      };
      this.results = results;
      this.endVisual(results);
      if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'end', r: results });
      for (const c of this.cars) if (c.isBot) this.botChat(c, c.team === winner ? 'win' : 'lose', 0.5);
    }

    endVisual(r) {
      this.phase = 'ended';
      this.results = r;
      BL.Audio.play('buzzer');
      BL.Audio.cheer(1);
      const svw = r.survival && this.carById[r.survival.winner];
      const txt = svw ? svw.name.toUpperCase() + ' WINS!' : r.winner < 0 ? 'DRAW' : this.teamName(r.winner) + ' WINS!';
      if (svw) BL.HUD.big(txt, svw.isLocal ? 'LAST CAR STANDING: YOU SURVIVED!' : 'LAST CAR STANDING', BL.Survival.colOf(svw), 3);
      else BL.HUD.big(txt, r.score[0] + ' - ' + r.score[1] + (r.capWin ? (r.capWin === 'shots' ? '  •  TIME LIMIT: WON ON SHOTS' : '  •  TIME LIMIT: WON ON A COIN FLIP') : ''), r.winner < 0 ? '#fff' : BL.TEAM_MAIN[r.winner], 3);
      BL.Input.showTouch(false);
      // the winning team on the podium for a few seconds (dance, accolades), then the results
      this.setupPodium(r);
      const wait = this.podium ? (this.podium.secs || PODIUM_SECS) * 1000 : 3200;
      this.podiumTimer = setTimeout(() => this.finishPodium(), wait);
    }

    // the scoring end celebrates: confetti cannons fire from both posts of the net back over the pitch, and fireworks
    // go up over the stands behind it
    goalCelebration(d) {
      if (this.headless || !BL.FX.confetti) return;
      const A = this.A, s = d.z >= 0 ? 1 : -1, col = BL.TEAM_MAIN[d.team], cols = [col, col, U.shade(col, 0.35), '#ffffff', '#ffd23f'];
      for (const sx of [-1, 1]) BL.FX.confetti({ x: sx * A.goalHW, y: A.goalH * 0.85, z: s * A.hl }, 80, { spread: 0.5, colors: cols, vy: 10, vOut: 3, vz: -s * 7 });
      const n = BL.App.potato ? 2 : 4;
      for (let i = 0; i < n; i++) BL.FX.fireworkLaunch((Math.random() - 0.5) * A.hw * 1.3, s * (A.hl + 8 + Math.random() * 12), 26 + Math.random() * 8, i % 2 ? '#ffffff' : col, 0.1 + i * 0.4, 2.2);
    }

    // ---------- end-of-match podium ----------
    // The winning team lines up at centre field facing the camera, MVP in the middle, with accolades over each car.
    // The cars stay parked on their spots (nobody can drive, jump or boost); quick chat switches to the post-game
    // lines so everyone can say gg.
    setupPodium(r) {
      if (this.headless || this.mode === 'freeplay' || this.cfg.drill) return;
      const team = r.winner >= 0 ? r.winner : (this.local ? this.local.team : 0);
      // (Survival: only the winner gets the podium)
      const ranked = this.cars.filter((c) => (r.survival ? c.id === r.survival.winner : c.team === team)).sort((a, b) => (b.id === r.mvp) - (a.id === r.mvp) || b.stats.score - a.stats.score);
      if (!ranked.length) return;
      const order = [];
      ranked.forEach((c, i) => { if (i % 2) order.push(c); else order.unshift(c); });
      this.podium = { team, cars: order, t: 0, labels: null };
      const gap = PODIUM_GAP;
      order.forEach((c, i) => {
        const x = (i - (order.length - 1) / 2) * gap;
        c.demolished = false; c.respawnTimer = 0;
        c.place(x, 0, x, 30);
        c.vel.set(0, 0, 0); c.angVel.set(0, 0, 0); c.boost = 100;
        c.podiumX = x; c.boosting = false; c.supersonic = false; c.visOff && c.visOff.set(0, 0, 0);
        c.prevPos.copy(c.pos); c.prevQuat.copy(c.quat);
      });
      for (const c of this.cars) c.offPodium = order.indexOf(c) < 0;
      this.ball.hidden = true;
      // (nothing of the last play left over in the shot: boost smoke, a tornado, a rope; the camera's shake)
      BL.FX.clear(); if (BL.MapTheme) BL.MapTheme.stop(true);
      this.shake = 0; this.thump = null; this.goalBlast = null; this.tornado = null;
      // the stage (one flat floor, everyone level: 2026-12-09, user: "the podium should be level"), a shower of
      // confetti, fireworks behind (see podiumStep)
      if (!this.headless && BL.Arena.podiumStage) {
        const mi = order.indexOf(ranked[0]);
        const stage = this.podium.stage = BL.Arena.podiumStage(this.scene, BL.TEAM_MAIN[team], (mi - (order.length - 1) / 2) * gap, (order.length - 1) * gap + 3);
        order.forEach((c) => { c.podiumLift = stage.lift; });
        const col = BL.TEAM_MAIN[team];
        this.podium.confetti = [col, col, U.shade(col, 0.35), '#ffffff', '#ffd23f'];
        // (centred a little behind the cars so no piece falls right in front of the podium camera)
        BL.FX.confetti({ x: 0, y: 7, z: -6 }, 260, { spread: stage.R + 1, colors: this.podium.confetti, vy: -2 });
        this.podium.fwT = 0.4; this.podium.cfT = 0.3;
        // everyone's own goal explosion goes off behind them, the MVP's first (2026-12-09, user: "also show their goal
        // cele at the end")
        // (2 s each; one that takes over the arena a little longer, and Totality gets its blackout to itself)
        let at = 0.8;
        this.podium.booms = ranked.map((c) => {
          const ex = (c.loadout && c.loadout.explosion) || { id: 'explosion_classic' }, def = BL.ITEM_BY_ID[ex.id] || BL.ITEM_BY_ID.explosion_classic;
          BL.FX.needModel(def.fx);
          const t = at; at += def.fx === 'eclipse' ? 4.2 : BL.MapTheme && BL.MapTheme.has(def.fx) ? 2.7 : 2;
          return { t, c, def, paint: ex.paint ? BL.PAINT_BY_ID[ex.paint].color : null };
        });
        this.podium.secs = U.clamp(at + 1.6, PODIUM_SECS, 13);
        document.body.classList.add('on-podium');
      }
      // name + accolades for each car on the podium: the MVP, a Post-Game Spotlight title for how they played (like the
      // real game's, 2016: "Prodigy" for 3+ goals, "Warden" for 3+ saves, "Speed Demon" for the most boost pickups...)
      // and, without one, the match's accolades
      const st = (c) => (r.players.find((p) => p.id === c.id) || {}).stats || c.stats;
      const mates = order.map(st), most = (k, s) => (s[k] || 0) > 0 && mates.every((o) => (o[k] || 0) <= (s[k] || 0));
      const spotlight = (s, isMvp) => {
        if ((s.ownGoals || 0) >= 1 && (s.goals || 0) === 0) return 'TRAITOR';
        if ((s.goals || 0) >= 3) return 'PRODIGY';
        if ((s.saves || 0) >= 3) return 'WARDEN';
        if ((s.assists || 0) >= 2) return 'TACTICIAN';
        if ((s.bumps || 0) + (s.demos || 0) >= 4 && most('bumps', s)) return 'ENFORCER';
        if ((s.firstTouches || 0) >= 2 && most('firstTouches', s)) return 'AGGRESSOR';
        if ((s.pads || 0) >= 12 && most('pads', s)) return 'SPEED DEMON';
        if ((s.aerialHits || 0) >= 4 && most('aerialHits', s)) return 'SKY HIGH';
        // (the fewest ball hits: strictly fewer than every team-mate, never the MVP)
        if (!isMvp && mates.length > 1 && mates.filter((o) => o !== s).every((o) => (o.touches || 0) > (s.touches || 0) + 1)) return 'BENCHWARMER';
        return '';
      };
      const acc = (c) => {
        const s = st(c), out = [];
        if (c.id === r.mvp) out.push('MVP');
        const sp = spotlight(s, c.id === r.mvp);
        if (sp) { out.push(sp); return out; }
        if ((s.goals || 0) >= 3) out.push('HAT TRICK');
        if ((s.saves || 0) >= 3) out.push('SAVIOR');
        if ((s.assists || 0) >= 3) out.push('PLAYMAKER');
        if ((s.demos || 0) >= 2) out.push('DEMOLITION');
        if ((s.aerialGoals || 0) >= 1) out.push('AERIAL GOAL');
        if ((s.epicSaves || 0) >= 1) out.push('EPIC SAVE');
        if (!out.length && (s.score || 0) >= 300) out.push((s.score || 0) + ' POINTS');
        return out;
      };
      const el = document.createElement('div');
      el.id = 'podium'; el.className = 'podium';
      const pad = BL.Input.usingGamepad;
      el.innerHTML = '<div class="pd-hint">JUMP, BOOST, STEER TO SPIN &bull; QUICK CHAT ' + (pad ? 'D-PAD' : '1 - 4') + ' &bull; ' + (pad ? 'START' : 'ENTER') + ' TO SKIP</div>' +
        order.map((c) => '<div class="pd-tag t' + c.team + '" data-car="' + c.id + '"><b>' + U.tagHtml(c) + U.esc(c.name) + '</b>' + acc(c).map((a) => '<i class="' + (a === 'MVP' ? 'mvp' : '') + '">' + a + '</i>').join('') + '<em></em></div>').join('');
      document.body.appendChild(el);
      this.podium.labels = el;
      // the MVP's anthem (a different part of it from the goal one), on into the results
      const mvpCar = this.carById[r.mvp];
      if (BL.Anthems && BL.Anthems.playMvp && mvpCar) BL.Anthems.playMvp(BL.Anthems.forLoadout(mvpCar.loadout));
    }
    podiumStep(dt) {
      const P0 = this.podium;
      P0.t += dt;
      if (P0.booms && P0.booms.length && P0.t >= P0.booms[0].t) {
        // the next winner's goal explosion, out of the end of the pitch behind the stage, blasting this way
        const B = P0.booms.shift(), at = new V3(0, 3, -Math.min(34, this.A.hl - 6));
        if (BL.MapTheme) BL.MapTheme.stop(true);
        BL.FX.goalExplosion(B.def.fx, at, BL.TEAM_MAIN[P0.team], B.paint);
        if (BL.Audio.cheer) BL.Audio.cheer(0.7);
        if (P0.labels) for (const tag of P0.labels.querySelectorAll('.pd-tag')) { const on = +tag.dataset.car === B.c.id; tag.classList.toggle('boom', on); if (on) tag.querySelector('em').textContent = B.def.name; }
      }
      if (P0.stage) {
        // fireworks keep going up behind the stage, confetti keeps falling
        if ((P0.fwT -= dt) <= 0) { P0.fwT = 0.45 + Math.random() * 0.5; BL.FX.fireworkLaunch(U.rand(-24, 24), U.rand(-34, -16), U.rand(13, 21), Math.random() < 0.7 ? BL.TEAM_MAIN[P0.team] : U.choice(['#ffd23f', '#ffffff']), 0); }
        if ((P0.cfT -= dt) <= 0) { P0.cfT = 0.25; BL.FX.confetti({ x: 0, y: 7.5, z: -6 }, 16, { spread: P0.stage.R + 1, colors: P0.confetti }); }
      }
      for (const c of P0.cars) {
        // no driving off (no throttle), but, like the real Post-Game Spotlights, you can jump, boost (the flame, not the
        // push) and spin on your spot; bots hop and spin now and then too
        const ct = c.controls, ic = BL.Input.controls;
        let spin = 0, flame = false;
        ct.throttle = 0; ct.steer = 0; ct.pitch = 0; ct.roll = 0; ct.boost = false; ct.jump = false; ct.handbrake = false; ct.airRollFree = false;
        if (c.isLocal && !this.headless) {
          ct.jumpSeq = ic.jumpSeq; ct.jump = ic.jump; flame = !!ic.boost;
          // (in the air, the whole car's yours: tilt up and down, turn, roll, free air roll, dodges; 2026-12-03, "allow
          // looking up and down and air rolling as well as moving after a jump". On the ground it only spins on its spot,
          // and after landing it drifts back onto it)
          if (c.onGround) spin = ic.steer || 0;
          else { ct.pitch = ic.pitch || 0; ct.steer = ic.steer || 0; ct.roll = ic.roll || 0; ct.airRollFree = !!ic.airRollFree; ct.throttle = ic.throttle || 0; }
        }
        else if (c.isBot) {
          const b = c.podBot || (c.podBot = { t: 0.6 + Math.random() * 1.6, spin: 0, flame: 0 });
          b.t -= dt; b.flame -= dt;
          if (b.t <= 0) { b.t = 1.5 + Math.random() * 2.6; const k = Math.random(); if (k < 0.3) { ct.jumpSeq++; b.hop = 0.1; } else if (k < 0.75) b.spin = (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.4); else b.flame = 0.5 + Math.random() * 0.6; }
          if (b.spin) { spin = b.spin; b.spin *= Math.exp(-dt * 1.2); if (Math.abs(b.spin) < 0.05) b.spin = 0; }
          flame = b.flame > 0;
          ct.jump = (b.hop || 0) > 0; if (b.hop > 0) b.hop -= dt; // (held a moment: a proper hop, not a leap out of the picture)
        } else c.lastJumpSeq = ct.jumpSeq;
        Phys.stepCar(c, dt, this.env);
        c.events.length = 0;
        if (spin && c.onGround) { _q.setFromAxisAngle(WORLD_UP, -spin * dt * 3.4); c.quat.premultiply(_q); c.angVel.set(0, 0, 0); }
        c.boosting = flame && !c.demolished;
        // stay on your spot (the raised stage is only drawn: a car that drifted off it hung in the air past its edge, then
        // got yanked back when it landed). In the air it can tilt, roll and hop as it likes inside a 1.2 m circle; past
        // that the outward drift is taken off; on the ground it slides gently back to the middle
        const ox = c.pos.x - c.podiumX, oz = c.pos.z, off = Math.hypot(ox, oz), R = 0.5;
        if (off > R) {
          const nx = ox / off, nz = oz / off;
          c.pos.x = c.podiumX + nx * R; c.pos.z = nz * R;
          const vOut = c.vel.x * nx + c.vel.z * nz;
          if (vOut > 0) { c.vel.x -= nx * vOut; c.vel.z -= nz * vOut; }
        }
        if (c.onGround && off > 0.05) { const k = Math.min(1, dt * 2.5); c.pos.x -= (c.pos.x - c.podiumX) * k; c.pos.z -= c.pos.z * k; }
      }
    }
    finishPodium() {
      if (BL.game !== this || (this.podium && this.podium.done)) return;
      clearTimeout(this.podiumTimer);
      if (this.podium) {
        this.podium.done = true;
        if (this.podium.labels) this.podium.labels.remove();
        if (this.podium.stage) { this.podium.stage.dispose(); this.podium.stage = null; }
        this.podium.booms = null; document.body.classList.remove('on-podium');
        if (BL.MapTheme) BL.MapTheme.stop(false);
        for (const c of this.cars) {
          c.offPodium = false; c.podiumLift = 0;
          // (a car in the middle of a jump when the podium closes would hang there behind the results: put it down)
          if (!c.onGround && !c.demolished) { const f = new V3(0, 0, 1).applyQuaternion(c.quat); f.y = 0; if (f.lengthSq() < 1e-4) f.set(0, 0, 1); c.place(c.pos.x, c.pos.z, c.pos.x + f.x, c.pos.z + f.z); }
        }
      }
      BL.Menu.postMatch(this, this.results);
    }

    // ---------- rumble: js/rumble.js ----------

    // a soft cloud of gas around the car (dodges, starting an air roll)
    // powerslide: tyre smoke off the back wheels while the car drifts
    slideSmoke(c, dt) {
      if (this.headless || !BL.FX.alpha || !c.slideVis || !c.onGround || dt <= 0 || BL.App.potato) return;
      if (Math.random() > dt * 28) return;
      for (const sx of [-1, 1]) {
        _v.copy(c.pos).addScaledVector(c.fwd, -c.hz * 0.85).addScaledVector(c.left, sx * c.hx * 0.9).addScaledVector(c.up, -c.hy * 0.6);
        BL.FX.alpha.spawn(_v.x, _v.y, _v.z, (Math.random() - 0.5) * 1.2, 0.6 + Math.random() * 0.6, (Math.random() - 0.5) * 1.2,
          COL('#eef1f5'), COL('#a3abb8'), 0.4, 1.35, 0.6 + Math.random() * 0.3, -0.2, 2, BL.FX.pick(BL.FX.S.puff), 0.26);
      }
    }

    gasPuff(c, n, size) {
      if (this.headless || !BL.FX.alpha) return;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 2.5;
        _v.set(Math.cos(a), (Math.random() - 0.5) * 0.6, Math.sin(a)).multiplyScalar(s);
        BL.FX.alpha.spawn(c.pos.x, c.pos.y, c.pos.z, _v.x + c.vel.x * 0.3, _v.y + c.vel.y * 0.3, _v.z + c.vel.z * 0.3,
          COL('#e9eef7'), COL('#9aa5b8'), size * 0.55, size * 1.45, 0.55 + Math.random() * 0.3, -0.3, 2.5, BL.FX.pick(BL.FX.S.puff), 0.32);
      }
    }

    // a flip reset (all four wheels on the ball in the air): a glowing circle flashes in the middle of the car, between
    // its four wheels, and opens out to them
    flipResetBurst(c) {
      if (this.headless || !BL.FX.add) return;
      const ws = c.wheelDefs || [], n = ws.length || 1;
      // the middle of the four wheels, in the car's own space, and how far out they are
      let mz = 0, my = 0, reach = 0;
      for (const w of ws) { mz += w.z / n; my += (w.y - w.len) / n; }
      for (const w of ws) reach = Math.max(reach, Math.hypot(w.x, w.z - mz));
      reach = reach || 0.55;
      if (!this._frTex) {
        const { c: cv, g: cg } = U.canvas(128, 128), gr = cg.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.55, 'rgba(160,225,255,0.25)'); gr.addColorStop(0.82, 'rgba(210,245,255,0.95)'); gr.addColorStop(0.9, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        cg.fillStyle = gr; cg.fillRect(0, 0, 128, 128);
        this._frTex = new THREE.CanvasTexture(cv);
        this._frDisc = new THREE.CircleGeometry(1, 40); this._frDisc.rotateX(-Math.PI / 2);
        this._frRing = new THREE.TorusGeometry(0.93, 0.045, 6, 48); this._frRing.rotateX(Math.PI / 2);
      }
      const mat = new THREE.MeshBasicMaterial({ map: this._frTex, color: new THREE.Color(1, 1, 1).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const rmat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#d9f3ff').multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      const grp = new THREE.Group(), disc = new THREE.Mesh(this._frDisc, mat), ring = new THREE.Mesh(this._frRing, rmat);
      disc.renderOrder = ring.renderOrder = 6;
      grp.add(disc, ring);
      const put = (k) => {
        const m = c.model && c.model.group;
        if (!m) return;
        grp.quaternion.copy(m.quaternion);
        grp.position.copy(m.position).addScaledVector(c.up, my).addScaledVector(c.fwd, mz);
        grp.scale.setScalar(reach * (0.55 + 0.5 * Math.min(1, k * 4)));
        mat.opacity = rmat.opacity = 1 - k * k;
      };
      put(0);
      BL.FX.mesh(grp, 0.36, put, () => { mat.dispose(); rmat.dispose(); });
    }

    // the 3D marker hovering beside a car: its Rumble item when it has one
    updateHover(c, dt) {
      if (this.headless) return;
      const icon = this.mode === 'rumble' && c.item ? c.item : null;
      if (!icon) { if (c.hoverObj) c.hoverObj.visible = false; return; }
      if (!c.hoverObj || c.hoverIcon !== icon) {
        if (c.hoverObj) { this.scene.remove(c.hoverObj); c.hoverObj.material.dispose(); }
        c.hoverObj = new THREE.Sprite(new THREE.SpriteMaterial({ map: hoverTexture(icon), transparent: true, depthWrite: false }));
        c.hoverObj.scale.setScalar(0.75);
        c.hoverIcon = icon;
        this.scene.add(c.hoverObj);
      }
      const o = c.hoverObj, p = c.model.group.position;
      o.visible = this.phase !== 'replay';
      const bob = Math.sin(this.time * 4 + c.id) * 0.08;
      o.position.copy(p).addScaledVector(c.left, 1.05).addScaledVector(c.up, 0.55 + bob);
      o.material.rotation = Math.sin(this.time * 2 + c.id) * 0.2;
    }

    // Spikes: real metal spikes pop out all over the car while the item is on
    updateSpikes(c, dt) {
      const on = c.spikesT > 0 && !c.demolished;
      if (!on && !c.spikeMesh) return;
      if (!c.spikeMesh) {
        const hb = { W: c.hx * 2, H: c.hy * 2, L: c.hz * 2 };
        const n = BL.App.potato ? 18 : 34, cone = new THREE.ConeGeometry(0.045, 0.26, BL.App.quality === 'low' ? 5 : 8);
        cone.translate(0, 0.13, 0);
        const mat = new THREE.MeshStandardMaterial({ color: 0xb8c0cc, metalness: 0.85, roughness: 0.3, envMap: BL.Models.envMap || null });
        const mesh = new THREE.InstancedMesh(cone, mat, n), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new V3(0, 1, 0), dir = new V3(), pos = new V3(), one = new V3(1, 1, 1);
        // points spread over the top and sides of the hitbox, spikes pointing straight out from the body
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n, a = i * 2.399963; // golden-angle spiral over a half ellipsoid
          const y = 1 - t * 1.15, r = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y)));
          dir.set(Math.cos(a) * r, Math.max(-0.15, y), Math.sin(a) * r).normalize();
          pos.set(dir.x * hb.W * 0.48, dir.y * hb.H * 0.75 + 0.05, dir.z * hb.L * 0.48);
          q4.setFromUnitVectors(up, dir);
          mesh.setMatrixAt(i, m4.compose(pos, q4, one));
        }
        mesh.renderOrder = 1;
        c.model.body.add(mesh);
        c.spikeMesh = mesh; c.spikeK = 0;
      }
      // pop out fast, fold away when it ends
      c.spikeK = U.damp(c.spikeK, on ? 1 : 0, on ? 14 : 8, dt);
      c.spikeMesh.visible = c.spikeK > 0.02;
      c.spikeMesh.scale.setScalar(Math.max(0.01, c.spikeK));
    }

    // ---------- rendering ----------
    renderState(alpha, dt) {
      const net = this.isClient;
      const decay = Math.exp(-10 * dt);
      for (const c of this.cars) {
        const m = c.model;
        m.group.visible = !c.demolished && !c.offPodium;
        c.shadow.visible = !c.demolished && !c.offPodium;
        if (c.demolished) continue;
        m.group.position.lerpVectors(c.prevPos, c.pos, alpha);
        if (c.podiumLift) m.group.position.y += c.podiumLift;
        _q.copy(c.prevQuat).slerp(c.quat, alpha);
        if (net) {
          // big corrections (after a spike) are pulled in faster, small ones stay smooth
          c.visOff.multiplyScalar(c.visOff.lengthSq() > 1.44 ? Math.exp(-20 * dt) : decay);
          m.group.position.add(c.visOff);
          c.rq.slerp(_q, Math.min(1, dt * 25));
          m.group.quaternion.copy(c.rq);
        } else m.group.quaternion.copy(_q);
        m.group.updateMatrixWorld();
        m.update(dt, c);
        if (c.boosting && dt > 0) BL.FX.boost(m, c, dt);
        if (c.supersonic && dt > 0) BL.FX.supersonicTrail(c, m);
        if (c.powerHit && dt > 0 && Math.random() < 0.4) BL.FX.add.spawn(c.pos.x, c.pos.y, c.pos.z, U.rand(-1, 1), 1, U.rand(-1, 1), COL('#ff1744'), COL('#ff8a80'), 0.5, 0.1, 0.4, 0, 0, 0, 0.8);
        this.placeShadow(c.shadow, m.group.position, 1.7, c.onGround ? c.groundN : null);
        if (c.podiumLift && c.shadow.position.y < c.podiumLift + 0.02) c.shadow.position.y = c.podiumLift + 0.02; // (on the stage, not under it)
        if (c.lamp) this.placeLamp(c, m);
        if (c.isLocal && c.boosting && dt > 0 && BL.FX.light && !BL.App.potato && BL.App.quality !== 'low' && BL.FX.light.intensity <= 1.25) {
          // (a goal explosion's flash is brighter and keeps the light while it lasts)
          const L = BL.FX.light; L.position.copy(m.group.position).addScaledVector(c.fwd, -1.3).addScaledVector(c.up, 0.35);
          L.color.set(0xffb070); L.intensity = 1.2; L.distance = 14; BL.FX.lightDecay = 6;
        }
        this.updateHover(c, dt);
        this.slideSmoke(c, dt);
        if (this.mode === 'rumble') this.updateSpikes(c, dt);
      }
      const b = this.ball;
      this.ballMesh.visible = !b.hidden;
      this.ballShadow.visible = !b.hidden;
      if (!b.hidden) {
        this.ballVis.lerpVectors(b.prevPos, b.pos, alpha);
        if (net) { this.ballOff.multiplyScalar(decay); this.ballVis.add(this.ballOff); }
        this.ballMesh.position.copy(this.ballVis);
        this.ballMesh.quaternion.copy(b.prevQuat).slerp(b.quat, alpha);
        if (dt > 0) BL.FX.ballTrail(b);
        if (BL.Vis && dt > 0) BL.Vis.update(this, dt);
        this.placeShadow(this.ballShadow, this.ballVis, b.r * 2.6, null, true);
        if (this.mode === 'heatseeker') this.heatLook(b, dt);
        if (this.mode === 'dropshot' && BL.ModeMaps) BL.ModeMaps.dsBallLook(this, dt);
        if (b.frozen > 0 && dt > 0 && Math.random() < 0.5) BL.FX.add.spawn(b.pos.x + U.rand(-1, 1), b.pos.y + U.rand(-1, 1), b.pos.z + U.rand(-1, 1), 0, 0.3, 0, COL('#e0f7fa'), COL('#80deea'), 0.4, 0.05, 0.6, 0, 0, 1, 1);
      }
      if (this.mode === 'rumble') this.updateRumbleFX(dt);
      if (this.svVis) BL.Survival.render(this);
    }

    // Goal blasts (host / offline; clients see it in the snapshots). Within 30 m of where the ball went in:
    //  push  - a one-off shove away from the goal and up, strongest up close (like the real game's blast)
    //  pull  - for 1.2 s everything is dragged in toward the net, harder the closer it gets
    //  sling - for 1.4 s cars are whirled round the goal mouth and lifted, spinning as they go
    //  devour - dragged in to the model and held there; a car in its mouth when it bites is eaten (demolished)
    //  grab   - dragged in, then flung back out over the pitch (nobody is hurt)
    //  abduct - cars under the saucer float up its beam, turning slowly, and drop when it flies off
    goalBlastCar(c, dt) {
      const B = this.goalBlast, R = 30, o = B.o || {};
      if (B.kind === 'ocean') {
        // Ocean: the whole pitch goes underwater: every car is lifted off the floor and floats (a fifth of the
        // gravity, water drag, a slow tumble) until the replay; you can still boost and jump around in it
        if (!B.hit.has(c)) { B.hit.add(c); c.vel.y += 3.2 + Math.random() * 1.6; c.angVel.x += U.rand(-0.7, 0.7); c.angVel.z += U.rand(-0.7, 0.7); c.onGround = false; }
        c.vel.y += this.env.gravity * 0.8 * dt;
        const damp = Math.max(0, 1 - 0.45 * dt); c.vel.x *= damp; c.vel.y *= damp; c.vel.z *= damp;
        return;
      }
      // the themed takeovers (2026-11-22, js/maptheme.js): every car on the pitch, for as long as the blast lasts;
      // none of them kill
      if (B.kind === 'eruption') {
        // a geyser under each car at its own moment throws it up, tumbling
        if (!B.when) B.when = new Map();
        if (!B.when.has(c)) B.when.set(c, 0.35 + Math.random() * 2.2);
        if (!B.hit.has(c) && B.t >= B.when.get(c)) { B.hit.add(c); c.vel.y += 10 + Math.random() * 4; c.vel.x += U.rand(-3, 3); c.vel.z += U.rand(-3, 3); c.angVel.x += U.rand(-2.5, 2.5); c.angVel.z += U.rand(-2.5, 2.5); c.onGround = false; }
        return;
      }
      if (B.kind === 'zerog') {
        // no gravity at all: lifted off the floor, drifting and turning slowly (boost to fly about)
        if (!B.hit.has(c)) { B.hit.add(c); c.vel.y += 2 + Math.random() * 1.5; c.angVel.x += U.rand(-0.5, 0.5); c.angVel.y += U.rand(-0.5, 0.5); c.angVel.z += U.rand(-0.5, 0.5); c.onGround = false; }
        c.vel.y += this.env.gravity * dt;
        c.vel.multiplyScalar(Math.max(0, 1 - 0.08 * dt));
        return;
      }
      if (B.kind === 'freeze') {
        // frozen solid where it is: no speed, no spin, not even falling, until the ice cracks
        const k = Math.exp(-14 * dt);
        c.vel.x *= k; c.vel.z *= k; c.vel.y = c.vel.y * k + this.env.gravity * dt; c.angVel.multiplyScalar(k);
        return;
      }
      if (B.kind === 'haunt') {
        // spirits: each car rises off the floor to hang a few metres up, swaying, until the replay
        if (!B.hit.has(c)) { B.hit.add(c); c.hauntY = 4 + Math.random() * 3; c.onGround = false; }
        c.vel.y += (this.env.gravity + (c.hauntY - c.pos.y) * 3 - c.vel.y * 2) * dt;
        c.vel.x *= Math.max(0, 1 - 0.6 * dt); c.vel.z *= Math.max(0, 1 - 0.6 * dt); c.angVel.multiplyScalar(Math.max(0, 1 - 1.5 * dt));
        return;
      }
      if (B.kind === 'bounce') {
        // jelly: lighter, and every time a car touches down it boings back up
        c.vel.y += this.env.gravity * 0.35 * dt;
        if (c.onGround && c.vel.dot(c.up) < 3 && (!c.boingT || this.time - c.boingT > 0.25 || this.time < c.boingT)) { c.boingT = this.time; c.vel.addScaledVector(c.up, 6 + Math.random() * 2); c.angVel.x += U.rand(-1, 1); c.onGround = false; }
        return;
      }
      if (B.kind === 'devour' || B.kind === 'grab') {
        const ax = c.pos.x - B.ax, ay = c.pos.y - B.ay, az = c.pos.z - B.az, ad = Math.sqrt(ax * ax + ay * ay + az * az) || 0.01;
        const RR = o.r || R;
        if (ad > RR) return;
        const ka = 1 - ad / RR;
        if (!B.hit.has(c)) { B.hit.add(c); c.vel.y += 4 + 2 * ka; }
        if (o.spit != null && B.t >= o.spit) {
          if (!B.spat) B.spat = new Set();
          if (B.spat.has(c)) return;
          B.spat.add(c);
          // thrown back out of the goal, up and tumbling
          const h = Math.sqrt(ax * ax + az * az) || 1, s = 14 + 14 * ka;
          c.vel.x += (ax / h) * s * 0.6; c.vel.z += (B.fz * 0.8 + (az / h) * 0.4) * s; c.vel.y += 6 + 4 * ka;
          c.angVel.x += U.rand(-3, 3); c.angVel.z += U.rand(-3, 3);
        } else {
          const s = (24 + 40 * ka) * dt;
          c.vel.x -= (ax / ad) * s; c.vel.z -= (az / ad) * s; c.vel.y += (6 - (ay / ad) * 5) * dt;
          // held, floating, once it's got you
          if (ad < 5) { const damp = Math.max(0, 1 - 3 * dt); c.vel.x *= damp; c.vel.z *= damp; }
        }
        if (B.bite && ad < (o.er || 4)) this.blastDemo(B, c);
        c.onGround = false;
        return;
      }
      if (B.kind === 'abduct') {
        if (B.t < (o.from || 0) || B.t > (o.to || 9)) return;
        const ax = c.pos.x - B.ax, az = c.pos.z - B.az, h = Math.sqrt(ax * ax + az * az) || 0.01, RB = 16;
        if (h > RB) return;
        const ka = 1 - h / RB, w = Math.min(1, ka * 2.5), tgtY = 3.4 + 2.6 * ka;
        c.vel.x -= (ax / h) * (8 + 14 * ka) * dt; c.vel.z -= (az / h) * (8 + 14 * ka) * dt;
        const damp = Math.max(0, 1 - 1.5 * dt * w); c.vel.x *= damp; c.vel.z *= damp;
        c.vel.y += (this.env.gravity + (tgtY - c.pos.y) * 6 - c.vel.y * 3) * w * dt;
        c.angVel.y += 1.8 * ka * dt;
        c.onGround = false;
        return;
      }
      const dx = c.pos.x - B.x, dy = c.pos.y - B.y, dz = c.pos.z - B.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > R || d < 0.01) return;
      const k = 1 - d / R;
      if (B.kind === 'push') {
        if (B.hit.has(c)) return;
        B.hit.add(c);
        const s = 26 * k;
        c.vel.x += (dx / d) * s; c.vel.z += (dz / d) * s; c.vel.y += 6 + 8 * k;
        c.angVel.x += U.rand(-2, 2) * k; c.angVel.z += U.rand(-2, 2) * k;
      } else if (B.kind === 'pull') {
        // lifted off the ground first (tyre grip would cancel a pull along the floor), then dragged in, floating
        if (!B.hit.has(c)) { B.hit.add(c); c.vel.y += 3.5 + 2 * k; }
        const s = (16 + 30 * k) * dt;
        c.vel.x -= (dx / d) * s; c.vel.z -= (dz / d) * s; c.vel.y += (5.5 - (dy / d) * 4) * dt;
      } else {
        // round the goal (sideways to the line from the goal), up, and a little in so they circle rather than fly off
        const h = Math.sqrt(dx * dx + dz * dz) || 1, tx = -dz / h, tz = dx / h, s = (22 + 20 * k) * dt;
        c.vel.x += tx * s - (dx / h) * s * 0.35; c.vel.z += tz * s - (dz / h) * s * 0.35; c.vel.y += (9 + 6 * k) * dt;
        c.angVel.y += 8 * dt; c.angVel.x += U.rand(-3, 3) * dt;
      }
      c.onGround = false;
    }

    // Heatseeker: the ball glows in the colour of the team that has it (the last to touch it), pulsing faster the
    // quicker it flies, and leaves a trail in that colour; white before the first touch
    heatLook(b, dt) {
      const team = b.heat && !b.heat.wait ? b.heat.team : -1;
      this._heatT = (this._heatT || 0) + dt * (team < 0 ? 2 : 4 + (b.heat.speed || 17) * 0.15);
      const glow = (this._heatCol || (this._heatCol = new THREE.Color())), tint = (this._heatTint || (this._heatTint = new THREE.Color()));
      // (2026-12-09, user: "make the heatseeker ball have a stronger hue of color": it was the team colour mixed with
      // white under a bright sky's reflections and came out pale blue / cream. Now the pure colour, lit from inside,
      // with a halo and a trail of the same)
      const viv = team >= 0 ? BL.FX.vivid(BL.TEAM_MAIN[team]) : null, pulse = 0.5 + 0.5 * Math.sin(this._heatT), hdr = BL.Post && BL.Post.wanted();
      if (!viv) { glow.set(0x1c2026); tint.set('#f4f6f9'); } else {
        glow.copy(viv).multiplyScalar(hdr ? 0.5 + 0.35 * pulse : 0.4 + 0.2 * pulse);
        tint.copy(viv).multiplyScalar(0.6);
      }
      this.ballMesh.traverse((o) => {
        const m = o.material;
        if (!m || !m.emissive) return;
        m.emissive.copy(glow); if (m.color) m.color.copy(tint);
        if (m.envMapIntensity != null) m.envMapIntensity = viv ? 0.25 : 0.8;
      });
      let halo = this._heatHalo;
      if (!halo) {
        const { c, g } = U.canvas(128, 128), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.36, 'rgba(255,255,255,0.6)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        halo = this._heatHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
        halo.renderOrder = 4; this.ballMesh.add(halo);
      }
      halo.visible = !!viv;
      if (viv) { halo.material.color.copy(viv); halo.material.opacity = 0.55 + 0.25 * pulse; halo.scale.setScalar(b.r * (4.4 + 0.5 * pulse)); }
      if (viv && dt > 0 && b.vel.lengthSq() > 25) {
        // (by time, not per frame: 60 a second, 18 on Low)
        this._heatTr = (this._heatTr || 0) + Math.min(dt, 0.1) * (BL.FX.density > 0.5 ? 60 : 18);
        const p0 = this._heatP || (this._heatP = b.pos.clone()), n = Math.floor(this._heatTr);
        if (p0.distanceToSquared(b.pos) > 64) p0.copy(b.pos);
        for (let i = 0; i < n; i++) {
          const k = (i + 1) / n, x = U.lerp(p0.x, b.pos.x, k), y = U.lerp(p0.y, b.pos.y, k), z = U.lerp(p0.z, b.pos.z, k);
          BL.FX.add.spawn(x, y, z, 0, 0, 0, viv, viv, b.r * 2.5, b.r * 0.5, 0.5, 0, 0, 0, 0.4);
          if (BL.FX.density > 0.5 && i % 2 === 0) BL.FX.add.spawn(x + U.rand(-0.6, 0.6), y + U.rand(-0.6, 0.6), z + U.rand(-0.6, 0.6), b.vel.x * 0.25, b.vel.y * 0.25, b.vel.z * 0.25, viv, viv, 1.1, 0.5, 0.35, 0, 0, BL.FX.S.zip, 0.8);
        }
        this._heatTr -= n; if (n) p0.copy(b.pos);
      }
    }

    // Rumble power-up visuals: an ice shell on a frozen ball, grappling/plunger ropes, a magnet field in front of the car,
    // glowing auras for Power Hitter and Disruptor, and a swirling funnel for the Tornado. A handful of meshes, no textures.
    updateRumbleFX(dt) {
      BL.Rumble.reticle(this);
      const R = this._rfx || (this._rfx = { list: [] }), b = this.ball, sc = this.scene;
      const keep = (o) => { sc.add(o); R.list.push(o); return o; };
      const rim = (col, pow) => new THREE.ShaderMaterial({
        uniforms: { c: { value: new THREE.Color(col) }, t: { value: 0 }, a: { value: 1 } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform vec3 c; uniform float t; uniform float a; varying vec3 vN; varying vec3 vV; void main(){ float r = pow(1.0 - abs(dot(normalize(vN), vV)), ' + pow.toFixed(1) + '); gl_FragColor = vec4(c * r * a * (0.75 + 0.25 * sin(t * 10.0)), 1.0); }',
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const T = this.time;
      // ice shell: faceted, glassy, grows in fast and shatters when it thaws
      const frozen = b.frozen > 0 && !b.hidden;
      if (frozen) {
        if (!R.ice) R.ice = keep(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xc8f3ff, emissive: 0x1f6f99, emissiveIntensity: 0.6, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.6, flatShading: true, depthWrite: false })));
        R.ice.visible = true; R.ice.position.copy(this.ballVis);
        R.ice.scale.setScalar(b.r * 1.2 * Math.min(1, 0.35 + (RUMBLE_FREEZE - b.frozen) * 6));
      } else if (R.ice) R.ice.visible = false;
      if (R.wasFrozen && !frozen && !b.hidden && dt > 0) BL.FX.burst(b.pos, 40, { colors: ['#e0f7fa', '#b3e5fc', '#ffffff'], speed: [4, 12], size: [0.5, 0.05], life: [0.3, 0.8], shape: 1, grav: -12 });
      R.wasFrozen = frozen;
      // tornado funnel
      const tor = this.tornado;
      if (tor) {
        if (!R.tor) {
          const g = new THREE.CylinderGeometry(4.2, 0.7, 11, 28, 8, true); g.translate(0, 5.5, 0);
          R.tor = keep(new THREE.Mesh(g, new THREE.ShaderMaterial({
            uniforms: { t: { value: 0 } },
            vertexShader: 'varying vec2 vU; uniform float t; void main(){ vU = uv; vec3 p = position; float w = sin(p.y * 0.45 + t * 3.0) * 0.6; p.x += w; p.z += cos(p.y * 0.4 + t * 2.4) * 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
            fragmentShader: 'varying vec2 vU; uniform float t; void main(){ float s = 0.5 + 0.5 * sin((vU.x * 6.2832 * 3.0) + vU.y * 9.0 - t * 9.0); float band = smoothstep(0.35, 1.0, s); float fade = smoothstep(0.0, 0.15, vU.y) * smoothstep(1.0, 0.75, vU.y); gl_FragColor = vec4(vec3(0.82, 0.86, 0.92) * band * fade * 0.55, 1.0); }',
            transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
          })));
        }
        { const m = tor.owner && tor.owner.model && tor.owner.model.group.position; if (m) { tor.x = m.x; tor.y = m.y; tor.z = m.z; } }
        if (dt > 0 && Math.random() < 0.8) BL.FX.alpha.spawn(tor.x + (Math.random() - 0.5) * 3, tor.y + Math.random() * 8, tor.z + (Math.random() - 0.5) * 3, 0, 4, 0, COL('#d7dde8'), COL('#8a94a6'), 1.4, 2.6, 0.8, 0, 0.5, BL.FX.S.smoke, 0.35);
        R.tor.visible = true; R.tor.position.set(tor.x, tor.y - 0.3, tor.z); R.tor.rotation.y -= dt * 6; R.tor.material.uniforms.t.value = T;
        R.tor.scale.setScalar(Math.min(1, (5 - tor.t) * 3, tor.t * 2 + 0.1));
      } else if (R.tor) R.tor.visible = false;
      for (const c of this.cars) {
        const live = !c.demolished && c.model, at = live ? c.model.group.position : c.pos;
        // grappling hook (green) / plunger (pink) rope from the car to the ball
        const rope = live && !b.hidden && (c.grappleT > 0 || c.plungeT > 0);
        if (rope) {
          if (!c._rope) {
            const g = new THREE.CylinderGeometry(0.07, 0.07, 1, 6, 1, true); g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2);
            c._rope = keep(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff })));
          }
          c._rope.material.color.set(c.grappleT > 0 ? 0x9be15d : 0xf48fb1);
          c._rope.visible = true; c._rope.position.copy(at); c._rope.lookAt(this.ballVis);
          c._rope.scale.set(1, 1, Math.max(0.1, at.distanceTo(this.ballVis) - b.r * 0.8));
        } else if (c._rope) c._rope.visible = false;
        // magnet: a translucent blue cone reaching out from the nose
        if (live && c.magnetT > 0) {
          if (!c._mag) {
            const g = new THREE.ConeGeometry(3.2, 9, 24, 1, true); g.translate(0, -4.5, 0); g.rotateX(-Math.PI / 2);
            c._mag = keep(new THREE.Mesh(g, rim('#4fc3f7', 1.2)));
          }
          c._mag.visible = true; c._mag.position.copy(at).addScaledVector(c.fwd, 1.2); c._mag.quaternion.copy(c.model.group.quaternion);
          c._mag.material.uniforms.t.value = T; c._mag.material.uniforms.a.value = Math.min(1, c.magnetT * 2) * 0.9;
        } else if (c._mag) c._mag.visible = false;
        // Power Hitter (red) / Disruptor (green) aura shell around the car
        const aura = live && (c.powerHit ? '#ff3d3d' : c.disruptT > 0 ? '#76ff03' : null);
        if (aura) {
          if (!c._aura) c._aura = keep(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), rim('#ffffff', 2.2)));
          c._aura.visible = true; c._aura.position.copy(at); c._aura.quaternion.copy(c.model.group.quaternion);
          c._aura.scale.set(c.hx * 1.5, c.hy * 2.2, c.hz * 1.35);
          c._aura.material.uniforms.c.value.set(aura); c._aura.material.uniforms.t.value = T + c.id;
          if (c.disruptT > 0 && dt > 0 && Math.random() < 0.3) BL.FX.add.spawn(at.x + U.rand(-1, 1), at.y + 0.6, at.z + U.rand(-1, 1), U.rand(-2, 2), 2, U.rand(-2, 2), COL('#ccff90'), COL('#76ff03'), 0.3, 0.05, 0.4, 0, 0, 7, 1);
        } else if (c._aura) c._aura.visible = false;
      }
    }

    // the headlight pool lies on the ground ahead of the car, its bright end at the car, fading as the car leaves the ground
    placeLamp(c, m) {
      const lamp = c.lamp, n = c.onGround && c.groundN ? c.groundN : WORLD_UP;
      lamp.visible = !c.demolished && !c.offPodium && c.pos.y < 2.6;
      if (!lamp.visible) return;
      _v.copy(c.fwd).addScaledVector(n, -c.fwd.dot(n));
      if (_v.lengthSq() < 1e-4) { lamp.visible = false; return; }
      _v.normalize();
      _v2.crossVectors(_v, n).normalize(); // right
      _m4.makeBasis(_v2, _v, n);
      lamp.quaternion.setFromRotationMatrix(_m4);
      lamp.position.copy(m.group.position).addScaledVector(_v, c.hz + 3.6).addScaledVector(n, -0.33 + 0.02);
      lamp.material.opacity = 0.26 * U.clamp(1.3 - c.pos.y / 2.6, 0, 1);
    }
    placeShadow(mesh, pos, size, groundN, isBall) {
      // (High keeps a lighter contact shadow under each car too: its real shadow is soft and the fill light washes
      // it out, while the real game's cars sit on a dark patch)
      const hq = BL.App.quality === 'high', car = mesh.userData.car;
      // (a car's footprint shadow turns with the car: plane +y along its nose, lying on the ground)
      const orient = (n) => {
        if (!car) { _v.copy(mesh.position).add(n); mesh.lookAt(_v); return; }
        _v.copy(car.fwd).addScaledVector(n, -car.fwd.dot(n));
        if (_v.lengthSq() < 1e-4) _v.set(0, 0, 1).addScaledVector(n, -n.z);
        _v.normalize(); _v3.crossVectors(_v, n).normalize();
        _m4.makeBasis(_v3, _v, n); mesh.quaternion.setFromRotationMatrix(_m4);
      };
      if (groundN) {
        mesh.position.copy(pos).addScaledVector(groundN, car ? -(car.restH - 0.05) : -0.36);
        // (on the floor it never sinks under the grass when the suspension squashes down)
        if (groundN.y > 0.98 && pos.y < 1.5 && mesh.position.y < 0.025) mesh.position.y = 0.025;
        orient(groundN);
        mesh.material.opacity = hq && !isBall ? 0.86 : 1;
        mesh.scale.setScalar(1);
        return;
      }
      if (Phys.raycast(pos.x, pos.y, pos.z, 0, -1, 0, 30, _hit)) {
        Phys.normal(_hit.x, _hit.y, _hit.z, _v2);
        if (_v2.y < 0.5) { mesh.visible = false; return; }
        mesh.position.set(_hit.x, _hit.y + 0.03, _hit.z);
        orient(_v2);
        const h = _hit.t;
        if (isBall) {
          // the disc shrinks to a dot as the ball climbs; the ring (its child) keeps the ball's size
          const sc = 1 - 0.82 * U.clamp((h - (this.ball.puck ? this.ball.hh : this.ball.r)) / 14, 0, 1);
          mesh.scale.setScalar(sc);
          mesh.userData.ring.scale.setScalar(1 / sc);
          return;
        }
        mesh.material.opacity = U.clamp(1.1 - h / 22, 0.2, 1) * (hq ? 0.86 : 1);
        if (car) mesh.scale.setScalar(1 + U.clamp(h / 10, 0, 0.6));
        else mesh.scale.setScalar(1 + h * 0.015);
      } else mesh.visible = false;
    }

    renderReplay(dt) {
      const r = this.replay;
      const s = r.sample(dt);
      const f0 = s.f0, f1 = s.f1, a = s.a;
      const S = BL.Replay.STRIDE;
      for (let i = 0; i < this.cars.length; i++) {
        const c = this.cars[i], m = c.model, k = i * S;
        const flags = f0.c[k + 7];
        const demo = flags & 1;
        m.group.visible = !demo;
        c.shadow.visible = !demo;
        if (demo) continue;
        m.group.position.set(U.lerp(f0.c[k], f1.c[k], a), U.lerp(f0.c[k + 1], f1.c[k + 1], a), U.lerp(f0.c[k + 2], f1.c[k + 2], a));
        _q.set(f0.c[k + 3], f0.c[k + 4], f0.c[k + 5], f0.c[k + 6]);
        _q2.set(f1.c[k + 3], f1.c[k + 4], f1.c[k + 5], f1.c[k + 6]);
        m.group.quaternion.copy(_q).slerp(_q2, a);
        m.group.updateMatrixWorld();
        const fake = this._fake || (this._fake = { wheelSpin: 0, steerVis: 0, onGround: true, restH: 0.38, groundDist: 0.38, pos: null, vel: new V3(), fwd: new V3(), left: new V3(), up: new V3(), boosting: false, supersonic: false });
        fake.wheelSpin = U.lerp(f0.c[k + 8], f1.c[k + 8], a); fake.steerVis = f0.c[k + 9];
        fake.boosting = !!(flags & 2); fake.supersonic = !!(flags & 4); fake.onGround = !!(flags & 8);
        fake.restH = c.restH; fake.groundDist = c.restH; fake.pos = m.group.position;
        fake.fwd.set(0, 0, 1).applyQuaternion(m.group.quaternion); fake.left.set(1, 0, 0).applyQuaternion(m.group.quaternion); fake.up.set(0, 1, 0).applyQuaternion(m.group.quaternion);
        fake.vel.set((f1.c[k] - f0.c[k]) * r.hz, (f1.c[k + 1] - f0.c[k + 1]) * r.hz, (f1.c[k + 2] - f0.c[k + 2]) * r.hz);
        m.update(dt, fake);
        if (fake.boosting && dt > 0) BL.FX.boost(m, fake, dt);
        if (fake.supersonic && dt > 0) BL.FX.supersonicTrail(fake, m);
        this.placeShadow(c.shadow, m.group.position, 1.7, null);
      }
      // what happened on the frames just passed, again: touches, demos, bumps, bounces
      for (let j = r.fired + 1; j <= s.idx; j++) {
        const ev = r.frames[j] && r.frames[j].e;
        if (ev && dt > 0) for (const e of ev) {
          if (e.k === 'hit') { BL.FX.hit(_v.set(e.x, e.y, e.z), e.s); BL.Audio.play('hit', Math.min(1, e.s / 30) * 0.8); }
          else if (e.k === 'demo') { BL.FX.demo(new V3(e.x, e.y, e.z), BL.TEAM_MAIN[e.team]); BL.Audio.play('demo', 0.8); }
          else if (e.k === 'bump') BL.Audio.play('bump', Math.min(1, e.s / 20) * 0.7);
          else if (e.k === 'bounce') BL.Audio.play('hit', Math.min(0.5, e.s / 40) * 0.8);
        }
      }
      r.fired = Math.max(r.fired, s.idx);
      // the boost pads and the ad screens the way they were
      if (f0.p) for (let i = 0; i < f0.p.length; i++) this.arena.setPad(i, !!f0.p[i]);
      if (f0.a && this.arena.wallAds) this.arena.wallAds.show(f1.a && f1.a[0] >= f0.a[0] ? U.lerp(f0.a[0], f1.a[0], a) : f0.a[0], f1.a ? U.lerp(f0.a[1], f1.a[1], a) : f0.a[1]);
      const hidden = f0.b[7] > 0.5;
      this.ballMesh.visible = !hidden;
      this.ballShadow.visible = !hidden;
      if (!hidden) {
        this.ballMesh.position.set(U.lerp(f0.b[0], f1.b[0], a), U.lerp(f0.b[1], f1.b[1], a), U.lerp(f0.b[2], f1.b[2], a));
        _q.set(f0.b[3], f0.b[4], f0.b[5], f0.b[6]); _q2.set(f1.b[3], f1.b[4], f1.b[5], f1.b[6]);
        this.ballMesh.quaternion.copy(_q).slerp(_q2, a);
        this.ballVis.copy(this.ballMesh.position);
        this.placeShadow(this.ballShadow, this.ballVis, this.ball.r * 2.6, null, true);
        if (dt > 0) { const rb = this._rpBall || (this._rpBall = { pos: null, vel: new V3(), r: 1 }); rb.pos = this.ballMesh.position; rb.r = this.ball.r; rb.vel.set((f1.b[0] - f0.b[0]) * r.hz, (f1.b[1] - f0.b[1]) * r.hz, (f1.b[2] - f0.b[2]) * r.hz); BL.FX.ballTrail(rb); }
      } else if (!r.exploded && this.lastGoal) {
        r.exploded = true;
        _v.set(this.lastGoal.x, this.lastGoal.y, this.lastGoal.z);
        BL.FX.goalExplosion(this.lastGoal.fx, _v, BL.TEAM_MAIN[this.lastGoal.team], this.lastGoal.paint ? BL.PAINT_BY_ID[this.lastGoal.paint].color : null);
        this.arena.flashGoal(1 - this.lastGoal.team);
      }
      if (r.done() && this.isClient) { /* wait for host */ }
    }

    // ---------- camera ----------
    snapCamera() {
      const c = this.local;
      if (c) {
        _v.set(c.fwd.x, 0, c.fwd.z).normalize();
        this.camFwd.copy(_v);
        this.camPos.copy(c.pos).addScaledVector(_v, -BL.Save.p.settings.camDist).add(_v2.set(0, BL.Save.p.settings.camHeight, 0));
      } else { this.camPos.set(0, 12, -45); this.camFwd.set(0, 0, 1); }
      this.camUp.set(0, 1, 0);
      this.camAnchorCar = null; // the trailing point starts on the car again
      this.lookYaw = 0;
    }

    updateCamera(dt) {
      const cam = this.camera;
      const st = BL.Save.p.settings;
      const k = 1 - Math.exp(-dt * 60);
      let lookAt = this.camLook;
      if (this.phase === 'replay' && this.replay.playing) {
        const bp = (this._rpB || (this._rpB = new V3())).copy(this.ballMesh.visible ? this.ballMesh.position : (this.lastGoal ? _v3.set(this.lastGoal.x, this.lastGoal.y, this.lastGoal.z) : this.ballMesh.position));
        const vel = this.replayVel || (this.replayVel = new V3(0, 0, 1));
        if (this.ballMesh.visible && this.prevReplayBall) vel.lerp(_v.copy(bp).sub(this.prevReplayBall).setY(0), 0.05);
        this.prevReplayBall = (this.prevReplayBall || new V3()).copy(bp);
        _v.copy(vel); if (_v.lengthSq() < 1e-6) _v.set(0, 0, 1);
        _v.normalize();
        _v2.copy(bp).addScaledVector(_v, -10).add(_v3.set(0, 4.5, 0));
        this.keepInside(_v2);
        const snap = this.replaySnap;
        this.replaySnap = false;
        // after the ball goes in: swing round to the scorer's car for the celebration
        const scorer = this.lastGoal && this.carById[this.lastGoal.scorer];
        if (this.replayView !== 'ball' && scorer && scorer.model.group.visible) {
          // like the real replay: the scorer's own ball cam, behind their car looking at the ball (once it's gone in,
          // at the goal where it blew up)
          const cp = scorer.model.group.position, f = (this._rpF || (this._rpF = new V3())).copy(bp).sub(cp).setY(0);
          if (f.lengthSq() < 0.25) f.set(0, 0, 1).applyQuaternion(scorer.model.group.quaternion).setY(0);
          if (f.lengthSq() < 1e-4) f.set(0, 0, 1);
          f.normalize();
          const dist = (st.camDist || 4.5) + 0.8, hgt = (st.camHeight || 1.2) + 0.5;
          _v2.copy(cp).addScaledVector(f, -dist).add(_v3.set(0, hgt, 0));
          this.keepInside(_v2);
          this.camPos.lerp(_v2, snap ? 1 : 1 - Math.exp(-dt * 7));
          lookAt.lerp(_v3.copy(cp).add(WORLD_UP).lerp(bp, 0.55), snap ? 1 : 1 - Math.exp(-dt * 8));
        } else if (!this.ballMesh.visible && scorer && scorer.model.group.visible) {
          const cp = scorer.model.group.position;
          const f = (this._celF || (this._celF = new V3())).set(0, 0, 1).applyQuaternion(scorer.model.group.quaternion).setY(0);
          if (f.lengthSq() < 1e-4) f.set(0, 0, 1);
          f.normalize();
          _v2.copy(cp).addScaledVector(f, 6.5).add(_v3.set(f.z * 2.5, 2.4, -f.x * 2.5));
          this.keepInside(_v2);
          this.camPos.lerp(_v2, 1 - Math.exp(-dt * 2.2));
          lookAt.lerp(_v3.copy(cp).add(WORLD_UP), 1 - Math.exp(-dt * 5));
        } else {
          this.camPos.lerp(_v2, snap ? 1 : 1 - Math.exp(-dt * 3));
          lookAt.lerp(bp, snap ? 1 : 1 - Math.exp(-dt * 8));
        }
        cam.up.set(0, 1, 0);
      } else if (this.phase === 'countdown' && this.introLen && this.phaseT > 3.02 && this.local) {
        // intro flyover: a wide sweep high over the pitch that swings round and drops in behind your car
        const u = U.clamp(1 - (this.phaseT - 3) / this.introLen, 0, 1), e = u * u * (3 - 2 * u);
        const car = this.local, cp = car.model.group.position;
        const back = Math.atan2(-car.fwd.x, -car.fwd.z);
        const a = back + (1 - e) * 2.4;
        // (it lands exactly where the car cam takes over: Distance behind, Height up, tipped down by Angle)
        const st0 = BL.Save.p.settings, ang0 = ((st0.camAngle == null ? 4 : st0.camAngle) * Math.PI) / 180;
        const rad = U.lerp(62, st0.camDist, e), hgt = U.lerp(30, cp.y + st0.camHeight, e);
        _v2.set(cp.x * e + Math.sin(a) * rad, hgt, cp.z * e + Math.cos(a) * rad);
        this.camPos.copy(_v2);
        _v3.set(-Math.sin(a), 0, -Math.cos(a));
        lookAt.set(0, 2, 0).lerp(_v.copy(_v2).addScaledVector(_v3, 10 * Math.cos(ang0)).add(_v3.set(0, -10 * Math.sin(ang0), 0)), e);
        this.camFwd.set(car.fwd.x, 0, car.fwd.z).normalize();
        this.camUp.set(0, 1, 0);
        cam.up.set(0, 1, 0);
      } else if (this.phase === 'ended' && this.podium && !this.podium.done) {
        // podium: in front of the line-up, a gentle sway
        // (close enough that the cars fill the picture, level with them, low enough that the explosions behind tower
        // over them; narrower screens stand further back so nobody's cut off)
        const t = this.podium.t, half = (this.podium.cars.length - 1) * PODIUM_GAP * 0.5 + 1.15;
        const asp = BL.App.width / Math.max(1, BL.App.height), z = half / (Math.tan((70 * Math.PI) / 360) * Math.min(1, asp / 1.6)) + 0.35;
        _v2.set(Math.sin(t * 0.35) * 0.45, 1.25, Math.max(3.4, z));
        this.camPos.lerp(_v2, t < 0.05 ? 1 : 1 - Math.exp(-dt * 4));
        lookAt.lerp(_v3.set(0, 0.95, 0), t < 0.05 ? 1 : 1 - Math.exp(-dt * 6));
        cam.up.set(0, 1, 0);
        this.podiumLabels();
      } else if (this.phase === 'ended') {
        const t = performance.now() / 4000;
        _v2.set(Math.sin(t) * 30, 14, Math.cos(t) * 30);
        this.camPos.lerp(_v2, 1 - Math.exp(-dt * 1.5));
        lookAt.lerp(_v3.set(0, 2, 0), 1 - Math.exp(-dt * 2));
        cam.up.set(0, 1, 0);
      } else {
        const car = this.local;
        if (!car || car.demolished) {
          // (knocked out of Survival: watch a car that's still in)
          const bp = this.mode === 'survival' && BL.Survival ? BL.Survival.watch(this) : this.ballMesh.position;
          const dir = car ? (car.team === 0 ? 1 : -1) : 1;
          _v2.set(bp.x * 0.7, Math.max(6, bp.y + 5), bp.z - dir * 16);
          this.keepInside(_v2);
          this.camPos.lerp(_v2, 1 - Math.exp(-dt * 3));
          lookAt.lerp(bp, 1 - Math.exp(-dt * 6));
          cam.up.set(0, 1, 0);
        } else {
          const cp = car.model.group.position;
          const bp = this.ballMesh.position;
          // right stick: look round the car, the way you push it (pull it back for the rear view); while it's pushed
          // the ball cam lets go, like the real game
          const lk = (this.view2 && car === this.local2 ? BL.Input.look2 : BL.Input.look) || { x: 0, y: 0 };
          const lookOn = Math.hypot(lk.x, lk.y) > 0.3 && this.phase !== 'countdown';
          let lyD = (lookOn ? Math.atan2(lk.x, -lk.y) : 0) - (this.lookYaw || 0);
          lyD = Math.atan2(Math.sin(lyD), Math.cos(lyD));
          this.lookYaw = (this.lookYaw || 0) + lyD * (1 - Math.exp(-dt * 14));
          const useBall = this.ballCam && !this.ball.hidden && this.phase !== 'countdown' && !lookOn;
          // How the real camera works: a boom behind the car (Distance back, Height up) that turns to face where it
          // should look. Car cam faces the car's heading; ball cam swings the boom round AND up/down onto the car->ball
          // line, so the ball sits near the middle of the screen and the car low in the frame, and flips round when
          // the ball goes behind you. On walls and the ceiling the boom stands on the surface you're driving on (the
          // view turns with it), in the air it rights itself. Switching cams eases across (Transition Speed).
          // Car cam stands on the surface you're driving on (the view turns with the wall); ball cam stays nearly level,
          // like the real one (it only leans a little toward the wall, it never turns the picture on its side)
          const upT = !car.onGround ? WORLD_UP : useBall ? (this._upBall || (this._upBall = new V3())).copy(WORLD_UP).lerp(car.groundN, 0.15).normalize() : car.groundN;
          // roll round to the new up (dropping off the ceiling the old and new ups are opposite: lerping them would
          // pass through nothing and flip the view in one frame)
          const ua = Math.acos(U.clamp(this.camUp.dot(upT), -1, 1));
          if (ua > 1e-4) {
            const ax = (this._upAx || (this._upAx = new V3())).crossVectors(this.camUp, upT);
            if (ax.lengthSq() < 1e-6) ax.copy(this.camFwd);
            this.camUp.applyAxisAngle(ax.normalize(), ua * (1 - Math.exp(-dt * 6))).normalize();
          }
          let pT = 0;
          if (useBall) {
            _v.copy(bp).sub(cp);
            const vert = _v.dot(this.camUp);
            _v.addScaledVector(this.camUp, -vert);
            const hz = _v.length();
            // ball almost straight above: hold the current heading instead of spinning
            if (hz < 0.8) _v.copy(this.camFwd);
            // the real ball cam only follows part of the ball's height: about half of it on the ground (topping out
            // near 30 deg), so a high ball rides up the screen while your car keeps its spot; in the air it follows more
            const elev = Math.atan2(vert, Math.max(hz, 0.8));
            pT = car.onGround ? U.clamp(elev * 0.5, -0.3, 0.52) : U.clamp(elev * 0.8, -0.5, 1.0);
          } else if (car.onGround) _v.copy(car.fwd);
          else {
            _v.copy(car.vel);
            if (_v.lengthSq() < 9) _v.copy(car.fwd);
          }
          _v.addScaledVector(this.camUp, -_v.dot(this.camUp));
          if (_v.lengthSq() < 1e-4) _v.copy(this.camFwd);
          _v.normalize();
          const cine = st.camPreset === 'cinematic';
          // 0 = car cam, 1 = ball cam, sliding across when you switch
          const tr = (st.camTrans == null ? 1.2 : st.camTrans) * 3.2;
          this.camB = U.clamp((this.camB == null ? (useBall ? 1 : 0) : this.camB) + U.clamp((useBall ? 1 : 0) - (this.camB == null ? 0 : this.camB), -tr * dt, tr * dt), 0, 1);
          const moving = this.camB > 0.001 && this.camB < 0.999, B = this.camB * this.camB * (3 - 2 * this.camB);
          // the ball cam boom is practically locked onto the ball; car cam swivels fast on the ground, slower in the air
          const swivel = (moving ? 9 : useBall ? 40 : car.onGround ? 8 : 5) * (cine ? 0.45 : 1);
          // ...but never whips round faster than about 720 deg/s (the ball passing right under you flips it quickly, not in one frame)
          const fa = this.camFwd.angleTo(_v);
          this.camFwd.lerp(_v, fa > 1e-4 ? Math.min(1 - Math.exp(-dt * swivel), (12.5 * dt) / fa) : 1).normalize();
          this.ballEl = this.ballEl == null ? pT : U.damp(this.ballEl, pT, (moving ? 8 : useBall ? 24 : 8) * (cine ? 0.5 : 1), dt);
          const el = this.ballEl;
          // The boom hangs off a point that trails the car a little and catches up (the real camera, measured from
          // clips): boosting away the car pulls ahead and shrinks up the screen (to ~2/3 size at supersonic), bumped
          // back it flies at you, a jump lifts it on the screen. Stiffness sets how tightly (1 = welded on). Only
          // that point lags, the boom keeps its angle, so the view never swings through the car.
          const anc = this.camAnchor || (this.camAnchor = new V3().copy(cp));
          if (this.camAnchorCar !== car || anc.distanceToSquared(cp) > 64) { anc.copy(cp); this.camAnchorCar = car; }
          const stiff = st.camStiff == null ? 0.45 : st.camStiff;
          anc.lerp(cp, 1 - Math.exp(-dt * (cine ? 5.5 : 9) / Math.max(0.02, 1 - stiff)));
          const lag = _v3.copy(anc).sub(cp);
          if (lag.lengthSq() > 6.25) anc.copy(cp).add(lag.setLength(2.5));
          const dist = st.camDist * (cine ? 1.4 : 1), height = st.camHeight * (cine ? 1.45 : 1);
          // (its own vector: keepInside below uses the shared temporaries)
          const fwdL = (this._fwdL || (this._fwdL = new V3())).copy(this.camFwd);
          if (Math.abs(this.lookYaw) > 1e-4) fwdL.applyAxisAngle(this.camUp, -this.lookYaw);
          const arm = (this._arm || (this._arm = new V3())).copy(fwdL).multiplyScalar(Math.cos(el)).addScaledVector(this.camUp, Math.sin(el));
          const armUp = (this._armUp || (this._armUp = new V3())).copy(this.camUp).multiplyScalar(Math.cos(el)).addScaledVector(fwdL, -Math.sin(el));
          _v2.copy(anc).addScaledVector(arm, -dist).addScaledVector(armUp, height);
          this.keepInside(_v2, useBall);
          this.camPos.copy(_v2);
          // both cams look along the boom, tipped down by the Angle setting (car cam: level with the car's heading)
          const ang = ((st.camAngle == null ? 4 : st.camAngle) * Math.PI) / 180;
          const carLook = (this._carLook || (this._carLook = new V3())).copy(this.camPos).addScaledVector(fwdL, 10 * Math.cos(ang)).addScaledVector(this.camUp, -10 * Math.sin(ang));
          const ballLook = (this._ballLook || (this._ballLook = new V3())).copy(this.camPos).addScaledVector(arm, 10 * Math.cos(ang)).addScaledVector(armUp, -10 * Math.sin(ang));
          if (useBall) {
            // the view also tips up about halfway toward the ball (the real ball cam: a ball above you moves your car
            // lower on the screen, measured from real clips), at least as far as keeps a high ball in the picture,
            // never so far that your car drops off the bottom (then the ball may leave the top, like the real game)
            const vhalf = (this.viewVFov() * Math.PI) / 360, up = this.camUp;
            const elevOf = (v) => Math.atan2(v.dot(up), Math.max(0.01, Math.sqrt(Math.max(0, v.lengthSq() - v.dot(up) ** 2))));
            const lookD = (this._lookD || (this._lookD = new V3())).copy(ballLook).sub(this.camPos);
            const eBase = elevOf(lookD), eCar = elevOf(_v.copy(cp).sub(this.camPos)), eBall = elevOf(_v.copy(bp).sub(this.camPos));
            let want = Math.max(0, (eBall - eBase) * 0.45, eBall - (eBase + vhalf - 0.12));
            want = Math.min(want, Math.max(0, eCar + vhalf - 0.07 - eBase));
            this.ballTip = U.damp(this.ballTip || 0, want, 10, dt);
            const e = Math.min(eBase + this.ballTip, eCar + vhalf - 0.07);
            if (Math.abs(e - eBase) > 1e-4) {
              const flat = lookD.addScaledVector(up, -lookD.dot(up)).normalize();
              ballLook.copy(this.camPos).addScaledVector(flat, 10 * Math.cos(e)).addScaledVector(up, 10 * Math.sin(e));
            }
          }
          lookAt.copy(carLook).lerp(ballLook, B);
          cam.up.copy(this.camUp).lerp(armUp, B).normalize();
        }
      }
      cam.position.copy(this.camPos);
      if (this.shake > 0) {
        const s = this.shake * 0.35;
        cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; cam.position.z += (Math.random() - 0.5) * s;
        this.shake = Math.max(0, this.shake - dt * 1.6);
      }
      let jolt = 0;
      if (this.thump) {
        const th = this.thump; th.t += dt;
        jolt = th.k * Math.exp(-th.t * 7);
        if (jolt < 0.02) this.thump = null;
        else { cam.position.y += Math.sin(th.t * 46) * 0.24 * jolt; lookAt.y += Math.sin(th.t * 46 + 0.9) * 0.3 * jolt; }
      }
      cam.lookAt(lookAt);
      if (jolt) cam.rotateZ(Math.sin(this.thump ? this.thump.t * 33 : 0) * 0.035 * jolt);
      const sup = this.local && this.local.supersonic && this.phase === 'play' ? 4 : 0;
      this.fovExtra = U.damp(this.fovExtra || 0, sup, 3, dt);
      // the podium is framed with a narrower lens so the cars fill the screen
      if (this.phase === 'ended' && this.podium && !this.podium.done) BL.App.setFov(70);
      else BL.App.setFov(st.fov + this.fovExtra - 5 * jolt, false, true);
      void k;
    }

    podiumLabels() {
      const el = this.podium && this.podium.labels;
      if (!el) return;
      const cam = this.camera, w = BL.App.width, h = BL.App.height;
      cam.updateMatrixWorld();
      for (const tag of el.querySelectorAll('.pd-tag')) {
        const c = this.carById[+tag.dataset.car];
        if (!c) continue;
        // (the tag stays over the car's spot: it doesn't ride up with a jump and over the next one's)
        _v.copy(c.model.group.position); _v.y = Math.min(_v.y, 1.2) + 0.75;
        _v.project(cam);
        tag.style.transform = 'translate(' + Math.round((_v.x * 0.5 + 0.5) * w) + 'px,' + Math.round((-_v.y * 0.5 + 0.5) * h) + 'px) translate(-50%, -100%)';
      }
    }

    // the vertical field of view this view is drawn with (splitscreen halves are narrower, so it's taller)
    viewVFov() {
      if (!this.view2) return BL.App.camera.fov;
      return BL.App.vfovFor(BL.Save.p.settings.fov, Math.max(0.3, (BL.App.width / 2) / BL.App.height), true);
    }

    // keep the camera in the arena; ball cam may sit a few metres behind the see-through walls like the
    // real game (instead of being squashed into the car when you drive on a wall), as long as it stays
    // above the stands and inside the ceiling
    keepInside(p, throughWalls) {
      // (a goal box isn't a wall: the outline the ball cam slides behind runs straight across the goal mouth, so deep
      // in a goal it used to pull the camera back to the goal line, in front of your car, and let it through the net.
      // In and around a goal the camera stays inside the goal like any other open space: 2026-12-05, user: "ball cam
      // in goal is glitched")
      const A = this.A, inGoal = !A.noGoals && Math.abs(p.z) > A.hl - 1 && Math.abs(p.x) < A.goalHW + 1.5 && p.y < A.goalH + 0.8;
      if (throughWalls && !inGoal) {
        const w = Phys.wall2d(p.x, p.z);
        if (w > -0.4 && p.y > 0.3) {
          // behind the wall there's open space back to the LED boards (1.5 m) at any height, and further back
          // above the seating: slide the camera in only that far, so it never gets squashed into the car while
          // you're low on a wall (it used to be pushed onto the wall and jump back out once you climbed)
          const y = p.y;
          const wMax = y < 2.6 ? 1.3 : y < 3.4 ? U.lerp(1.3, 3, (y - 2.6) / 0.8) : Math.min(4, 3 + (y - 3.4) / 0.74);
          if (w > wMax) {
            const e = 0.05, gx = Phys.wall2d(p.x + e, p.z) - Phys.wall2d(p.x - e, p.z), gz = Phys.wall2d(p.x, p.z + e) - Phys.wall2d(p.x, p.z - e);
            const gl = Math.hypot(gx, gz) || 1;
            p.x -= (gx / gl) * (w - wMax); p.z -= (gz / gl) * (w - wMax);
          }
          p.y = Math.min(p.y, this.A.h - 0.6);
          return;
        }
      }
      const d = Phys.sdf(p.x, p.y, p.z);
      if (d > -0.4) {
        Phys.normal(p.x, p.y, p.z, _v3);
        p.addScaledVector(_v3, d + 0.4);
      }
    }

    // ---------- networking (host -> clients) ----------
    makeSnapshot() {
      const b = this.ball;
      const R = (x) => Math.round(x * 100);
      const RQ = (x) => Math.round(x * 1000);
      return {
        t: 's', k: this.tickN, ph: this.phase, pt: Math.round(this.phaseT * 100), cl: Math.round(this.clock * 10), ot: this.overtime ? 1 : 0,
        sc: this.score, cr: this.clockRunning ? 1 : 0,
        b: [R(b.pos.x), R(b.pos.y), R(b.pos.z), R(b.vel.x), R(b.vel.y), R(b.vel.z), RQ(b.quat.x), RQ(b.quat.y), RQ(b.quat.z), RQ(b.quat.w), b.hidden ? 1 : 0, Math.round(b.frozen * 10), b.stuckTo ? b.stuckTo.id : -1, b.heat ? b.heat.team : -1, b.heat ? Math.round(b.heat.speed) * (b.heat.wait ? -1 : 1) : 0, R(b.angVel.x), R(b.angVel.y), R(b.angVel.z)],
        c: this.cars.map((c) => {
          const ct = c.controls;
          const fl = (c.demolished ? 1 : 0) | (c.onGround ? 2 : 0) | (c.boosting ? 4 : 0) | (c.supersonic ? 8 : 0) | (c.jumped ? 16 : 0) | (c.hasFlip ? 32 : 0) | (c.dodging ? 64 : 0) | (c.jumpHolding ? 128 : 0) | (c.onRoof ? 256 : 0) | (c.powerHit ? 512 : 0);
          const cb = (ct.jump ? 1 : 0) | (ct.boost ? 2 : 0) | (ct.handbrake ? 4 : 0) | (ct.airRollFree ? 8 : 0);
          return [c.id, R(c.pos.x), R(c.pos.y), R(c.pos.z), RQ(c.quat.x), RQ(c.quat.y), RQ(c.quat.z), RQ(c.quat.w), R(c.vel.x), R(c.vel.y), R(c.vel.z), R(c.angVel.x), R(c.angVel.y), R(c.angVel.z),
            Math.round(c.boost), fl, R(ct.throttle), R(ct.steer), R(ct.pitch), R(ct.roll), cb, ct.jumpSeq, c.ackSeq, R(c.jumpTime), R(c.dodgeTime), R(c.dodgeW.x), R(c.dodgeW.z),
            c.item ? BL.RUMBLE_ITEMS.findIndex((i) => i.id === c.item) : -1, Math.round(c.itemTimer), c.ping || 0, c.stats.score, c.stats.goals, c.stats.assists, c.stats.saves, c.stats.shots, c.stats.demos].concat(this.mode === 'rumble' ? BL.Rumble.pack(this, c) : []);
        }),
        tn: this.tornado ? [this.tornado.owner.id, Math.round(this.tornado.t * 10)] : undefined,
        p: this.padState.map((p) => (p.active ? 1 : 0)).join(''),
        ds: this.dsTiles && BL.ModeMaps ? BL.ModeMaps.dsPack(this) : undefined,
      };
    }

    applySnapshot(s) {
      if (!this.isClient) return;
      if (s.ds && BL.ModeMaps) BL.ModeMaps.dsUnpack(this, s.ds);
      const prevPhase = this.phase;
      this.phase = s.ph; this.phaseT = s.pt / 100; this.clock = s.cl / 10; this.overtime = !!s.ot; this.score = s.sc; this.clockRunning = !!s.cr;
      if (prevPhase === 'replay' && this.phase !== 'replay') { BL.HUD.replay(false); this.replay.stop(); this.endReplayLook(); }
      if (this.phase === 'replay' && prevPhase !== 'replay') { if (this.replay.canPlay()) { this.replay.start(); this.replaySnap = true; this.beginReplayHud(); } }
      if (this.phase === 'replay' || this.phase === 'ended') return;
      // predict ahead by half the round trip plus a little for jitter (so other cars aren't drawn in the past)
      // (delay mode: no guessing ahead at all; the whole match is shown as the host ran it, a moment later)
      const lead = this.netDelay ? 0 : U.clamp(Math.round(((this.netApi.rtt || 0.1) / 2 + Math.min(0.04, this.netApi.jit || 0)) / P.dt), 0, 30);
      const D = (x) => x / 100, DQ = (x) => x / 1000;
      // ball
      const b = this.ball, bs = s.b;
      const wasHidden = b.hidden;
      b.hidden = !!bs[10];
      b.frozen = bs[11] / 10;
      b.stuckTo = bs[12] >= 0 ? this.carById[bs[12]] || null : null;
      if (!b.stuckTo) b.stickOff = null;
      if (this.mode === 'rumble') { const o = s.tn && this.carById[s.tn[0]]; this.tornado = o ? { owner: o, x: o.pos.x, y: o.pos.y, z: o.pos.z, t: s.tn[1] / 10 } : null; }
      b.heat = bs[13] >= 0 ? { team: bs[13], speed: Math.abs(bs[14]), wait: bs[14] < 0 } : null;
      _v.set(D(bs[0]), D(bs[1]), D(bs[2]));
      const err = _v.distanceTo(b.pos);
      if (!(this.time < this.trustBallUntil && err < 5) || wasHidden !== b.hidden) {
        const old = _v2.copy(b.pos).add(this.ballOff);
        b.pos.copy(_v); b.vel.set(D(bs[3]), D(bs[4]), D(bs[5]));
        b.quat.set(DQ(bs[6]), DQ(bs[7]), DQ(bs[8]), DQ(bs[9])).normalize();
        // spin changes how the ball bounces, so clients predict with the host's spin too
        if (bs.length > 17) b.angVel.set(D(bs[15]), D(bs[16]), D(bs[17]));
        if (!b.stuckTo) for (let i = 0; i < lead; i++) Phys.stepBall(b, P.dt, this.env);
        this.ballOff.copy(old).sub(b.pos);
        if (this.ballOff.length() > 4 || wasHidden) this.ballOff.set(0, 0, 0);
        b.prevPos.copy(b.pos);
      }
      // cars
      for (const e of s.c) {
        const c = this.carById[e[0]];
        if (!c) continue;
        const fl = e[15];
        const oldVis = _v2.copy(c.pos).add(c.visOff);
        const wasDemo = c.demolished;
        c.pos.set(D(e[1]), D(e[2]), D(e[3]));
        c.quat.set(DQ(e[4]), DQ(e[5]), DQ(e[6]), DQ(e[7])).normalize();
        c.vel.set(D(e[8]), D(e[9]), D(e[10]));
        c.angVel.set(D(e[11]), D(e[12]), D(e[13]));
        c.boost = e[14];
        c.demolished = !!(fl & 1); c.onGround = !!(fl & 2); c.boosting = !!(fl & 4); c.supersonic = !!(fl & 8);
        c.jumped = !!(fl & 16); c.hasFlip = !!(fl & 32); c.dodging = !!(fl & 64); c.jumpHolding = !!(fl & 128); c.onRoof = !!(fl & 256); c.powerHit = !!(fl & 512);
        c.jumpTime = D(e[23]); c.dodgeTime = D(e[24]); c.dodgeW.set(D(e[25]), 0, D(e[26]));
        c.item = e[27] >= 0 ? BL.RUMBLE_ITEMS[e[27]].id : null; c.itemTimer = e[28]; c.ping = e[29];
        if (e.length > 37) BL.Rumble.unpack(c, [e[36], e[37]]);
        // (the ball on its spikes: where the host has it on the car, before either is moved on ahead)
        if (b.stuckTo === c) { _v.copy(b.pos); b.pos.set(D(bs[0]), D(bs[1]), D(bs[2])); BL.Rumble.offsetFrom(b, c.pos, c.quat); b.pos.copy(_v); }
        c.stats.score = e[30]; c.stats.goals = e[31]; c.stats.assists = e[32]; c.stats.saves = e[33]; c.stats.shots = e[34]; c.stats.demos = e[35];
        c.lastJumpSeq = e[21];
        c.jumpLock = 0;
        c.updateAxes();
        if (c.onGround) { c.groundN.set(0, 1, 0); }
        if (c === this.local && !this.netDelay) {
          // reconcile: replay unacknowledged inputs
          const ack = e[22];
          const saved = Object.assign({}, c.controls);
          let replayed = 0;
          for (const h of this.inputHist) {
            if (h.seq <= ack) continue;
            Object.assign(c.controls, h);
            Phys.stepCar(c, P.dt, this.env);
            c.events.length = 0;
            if (++replayed > 40) break;
          }
          Object.assign(c.controls, saved);
          while (this.inputHist.length && this.inputHist[0].seq <= ack) this.inputHist.shift();
        } else {
          const ct = c.controls;
          ct.throttle = D(e[16]); ct.steer = D(e[17]); ct.pitch = D(e[18]); ct.roll = D(e[19]);
          const cb = e[20];
          ct.jump = !!(cb & 1); ct.boost = !!(cb & 2); ct.handbrake = !!(cb & 4); ct.airRollFree = !!(cb & 8);
          ct.jumpSeq = e[21];
          if (!c.demolished) for (let i = 0; i < lead; i++) { Phys.stepCar(c, P.dt, this.env); c.events.length = 0; }
        }
        c.visOff.copy(oldVis).sub(c.pos);
        if (c.visOff.length() > 3 || wasDemo !== c.demolished) { c.visOff.set(0, 0, 0); c.rq.copy(c.quat); }
        c.prevPos.copy(c.pos); c.prevQuat.copy(c.quat);
        if (c === this.local && c.demolished !== wasDemo && !c.demolished) BL.HUD.spectate(null);
      }
      // pads
      for (let i = 0; i < this.padState.length && i < s.p.length; i++) {
        const on = s.p[i] === '1';
        if (this.padState[i].active !== on) {
          if (!on && this.local && Math.hypot(this.local.pos.x - this.padState[i].x, this.local.pos.z - this.padState[i].z) < 2.5) BL.Audio.play(this.padState[i].big ? 'padBig' : 'padSmall');
          this.padState[i].active = on; this.arena.setPad(i, on);
        }
      }
    }

    onNetEvent(m) {
      if (m.t === 'chat') { this.showChat(m.id, m.m); return; }
      if (m.t !== 'ev') return;
      switch (m.e) {
        case 'goal': if (this.isClient) this.goalVisual(m.d); break;
        case 'demo': this.demoVisual(m.a, m.v); break;
        case 'rm': if (this.isClient) { BL.Rumble.show(this, m.m); if (m.m.it === 'swapped' && this.local && (m.m.c === this.local.id || m.m.v === this.local.id)) this.snapCamera(); } break;
        case 'tdemo': this.demoVisual(m.v, m.v); break; // (a host on a copy from before 2026-12-15, playing Turkey Trot)
        case 'svout': if (BL.Survival) BL.Survival.outVisual(this, m.v, m.p, m.how); break;
        case 'svlife': if (BL.Survival) BL.Survival.lifeVisual(this, m.v, m.n, m.how); break;
        case 'pop': BL.HUD.popup(m.text, m.pts, this.local ? BL.TEAM_MAIN[this.local.team] : null); break;
        case 'anth': if (BL.Anthems && this.carById[m.c]) BL.Anthems.playNear(this.carById[m.c], 'save'); break;
        case 'big': BL.HUD.big(m.text, m.sub, m.color, m.dur); break;
        case 'link': { const c = this.carById[m.c]; if (c && this.isClient && c !== this.local) BL.HUD.feed(U.tagHtml(c) + U.esc(c.name) + (m.on ? ' reconnected' : ' lost connection')); break; }
        case 'count': this.countVisual(m.n); break;
        case 'wait': BL.HUD.big('WAITING FOR PLAYERS', m.n + ' / ' + m.total + ' loaded', '#ffffff', 1.3); break;
        case 'kick': this.placeForKickoff(m.o); this.ball.reset(0, null, 0); this.ballOff.set(0, 0, 0); this.replay.stop(); BL.HUD.replay(false); BL.HUD.fade(0, 0.45); BL.FX.clear(); this.inputHist = []; break;
        case 'replay': if (this.phase !== 'replay' && this.replay.canPlay()) { this.phase = 'replay'; this.replay.start(); this.replaySnap = true; this.beginReplayHud(); } break;
        case 'skipv': BL.HUD.replaySkip(m.n, m.of, this.skipNamesFor(m.names)); break;
        case 'rfade': BL.HUD.fade(1, 0.38); break;
        case 'swap': { const c = this.carById[m.c]; if (c && this.isClient) { this.swapIn(c, String(m.o || ''), m.n, m.g, m.gc); if (m.b != null) c.isBot = !!m.b; if (m.lo) this.setCarLoadout(c, m.lo); } break; }
        case 'end': this.endVisual(m.r); break;
        default: break;
      }
    }

    // host: input from a client
    onRemoteInput(pid, m) {
      const c = this.cars.find((x) => x.pid === pid);
      // (the fast lane doesn't keep them in order: an older input than the last one is out of date)
      if (!c || c.held || m.s <= c.ackSeq) return;
      const ct = c.controls, a = m.c;
      // (back after a dropped link: their buttons count from where they are now, so nothing they held fires again)
      if (c.relink) { c.relink = false; c.lastJumpSeq = a[5]; c.lastItemSeq = a[6]; }
      ct.throttle = U.clamp(a[0] / 100, -1, 1); ct.steer = U.clamp(a[1] / 100, -1, 1); ct.pitch = U.clamp(a[2] / 100, -1, 1); ct.roll = U.clamp(a[3] / 100, -1, 1);
      ct.jump = !!(a[4] & 1); ct.boost = !!(a[4] & 2); ct.handbrake = !!(a[4] & 4); ct.airRollFree = !!(a[4] & 8);
      ct.jumpSeq = a[5]; ct.itemSeq = a[6];
      c.ackSeq = m.s;
      if (m.p != null) c.ping = m.p;
    }

    // ---------- a player whose link drops mid-match (2026-12-11, user: "fix all the server errors with like connection
    // disconnected") ----------
    // Their car isn't given away straight off: a bot drives it, under their name, while they reconnect (js/net.js keeps
    // the seat about 25 s). Back in time, it's theirs again; otherwise playerLeft fills the seat as usual.
    holdSeat(pid) {
      const c = this.cars.find((x) => x.pid === pid);
      if (!c || c.isBot || this.phase === 'ended') return false;
      if (this.waiting) this.waiting.delete(pid);
      c.isBot = true; c.held = true; c.skill = U.clamp(this.cfg.botSkill || 0.5, 0.05, 1);
      this.linkNote(c, false);
      return true;
    }
    unholdSeat(pid) {
      const c = this.cars.find((x) => x.pid === pid && x.held);
      if (!c) return null;
      c.isBot = false; c.held = false; c.skill = 0; c.ackSeq = -1; c.relink = true;
      this.linkNote(c, true);
      return c;
    }
    // (out of time: the seat is free for playerLeft)
    releaseSeat(pid) { const c = this.cars.find((x) => x.pid === pid && x.held); if (c) c.held = false; }
    linkNote(c, on) {
      BL.HUD.feed(U.tagHtml(c) + U.esc(c.name) + (on ? ' reconnected' : ' lost connection'));
      if (this.isHost && this.netApi) this.netApi.broadcast({ t: 'ev', e: 'link', c: c.id, on: on ? 1 : 0 });
    }
    playerLeft(pid) {
      if (this.waiting) this.waiting.delete(pid);
      const c = this.cars.find((x) => x.pid === pid);
      if (!c) return;
      // (the seat is backfilled straight away, like the real game: a new player-style name, a club tag now and then,
      // a ping of its own; the feed says who left and who joined, never that the car is computer-driven)
      const old = c.name, used = new Set(this.cars.map((x) => String(x.name).toLowerCase()));
      let name = U.choice(BL.ONLINE_BOT_NAMES), k = 0;
      while (used.has(name.toLowerCase()) && k++ < 60) name = U.choice(BL.ONLINE_BOT_NAMES);
      const tg = BL.botClub ? BL.botClub(name) : null;
      c.isBot = true; c.pid = null; c.skill = U.clamp(this.cfg.botSkill || 0.5, 0.05, 1); c.ping = U.randInt(22, 80);
      this.swapIn(c, old, name, tg ? tg.tag : '', tg ? tg.tagc : 0);
      if (this.isHost) this.netApi.broadcast({ t: 'ev', e: 'swap', c: c.id, o: old, n: c.name, g: c.tag, gc: c.tagc });
    }
    // ---------- someone who never shows up, or rage-quits (2026-12-06, the user: "rarely a player that is on the
    // incoming player screen will not join and fail ... or if your losing really badly then a bot from your team could
    // abandon match", then: "the players should not know it was bots unless a real player leaves or a real player
    // queues") ----------
    // Casual matches against bots only (not online, Competitive, tournaments, Survival or Free Play: Competitive
    // doesn't backfill). The seat is filled straight away by someone from the queue: a new player-style name, a club
    // tag now and then, a ping of its own, a different car, fresh stats. Nothing ever says it's computer-driven.
    seatsOK() {
      return !this.online && !this.isClient && !!this.cfg.disguised && !this.cfg.ranked && !this.cfg.ctx && !this.cfg.late && this.mode !== 'survival' && this.mode !== 'freeplay' && !!this.local;
    }
    seatCands(team) {
      const duel = BL.Menu && BL.Menu.duelCarId ? BL.Menu.duelCarId(this) : -1;
      return this.cars.filter((c) => c.isBot && !c.isLocal && !c.isLocal2 && c.id !== duel && (team == null || c.team === team));
    }
    // (the joining list asks once, as the match loads: about one match in 15 has someone who never shows up)
    pickFailJoin() {
      if (!this.seatsOK() || this.failAsked) return null;
      this.failAsked = true;
      if (Math.random() > 1 / 15) return null;
      const c = this.seatCands();
      return c.length ? U.choice(c) : null;
    }
    // losing by 3 or more after a minute: after each goal against, a 30% chance one teammate rage-quits (once a match);
    // they go a few seconds later, when the play goes on
    maybeAbandon() {
      if (!this.seatsOK() || this.abandonDone || this.phase === 'ended') return;
      const me = this.local.team, gap = this.score[1 - me] - this.score[me];
      if (gap < 3 || (this.playTime || 0) < 60 || Math.random() > 0.3) return;
      const mates = this.seatCands(me);
      if (!mates.length) return;
      this.abandonDone = true;
      this.pendingAbandon = { c: U.choice(mates), t: this.time + U.rand(1.5, 5) };
    }
    seatSwap(c, why) {
      if (!c || !c.isBot) return;
      const old = c.name, used = new Set(this.cars.map((x) => String(x.name).toLowerCase()));
      let name = U.choice(BL.ONLINE_BOT_NAMES), k = 0;
      while (used.has(name.toLowerCase()) && k++ < 60) name = U.choice(BL.ONLINE_BOT_NAMES);
      const tg = BL.botClub ? BL.botClub(name) : null;
      c.name = name; c.tag = tg ? tg.tag : ''; c.tagc = tg ? tg.tagc : 0;
      c.toxic = (U.hash('toxic:' + c.name) >>> 0) % 100 < 14;
      c.ping = U.randInt(22, 80);
      for (const key in c.stats) c.stats[key] = 0;
      if (BL.Save && BL.Save.randomLoadout) this.setCarLoadout(c, BL.Save.randomLoadout());
      BL.HUD.feed(U.esc(old) + (why === 'abandon' ? ' abandoned the match' : ' failed to join'));
      BL.HUD.feed(U.tagHtml(c) + U.esc(c.name) + ' joined the match');
      BL.HUD.names();
    }
    seatLogic() {
      const pa = this.pendingAbandon;
      if (pa && this.time >= pa.t && this.phase !== 'replay') { this.pendingAbandon = null; if (this.phase !== 'ended' && !this.matchOver) this.seatSwap(pa.c, 'abandon'); }
    }
    // ---------- joining a match in progress (2026-12-04, user: "if it detects two ppl queuing for the same thing it
    // matches them with or against each other") ----------
    // Like the real game's casual backfill: someone searching this playlist while the match is on takes a bot's seat
    // (any bot's, so they're as likely on your team as against you) and drives on from where it was. Casual only, not
    // Survival (lives), not in the last 40 s or overtime, never the bot you've challenged to an Honor Duel.
    canJoinLate() {
      if (!this.isHost || this.cfg.ranked || this.cfg.ctx || this.mode === 'freeplay' || this.mode === 'survival') return false;
      if (this.phase === 'ended' || this.matchOver || this.overtime || this.clock < 40 || (this.paused && !this.online)) return false;
      return this.lateSeats().length > 0;
    }
    lateSeats() {
      const duel = BL.Menu && BL.Menu.duelCarId ? BL.Menu.duelCarId(this) : -1;
      return this.cars.filter((c) => c.isBot && c.id !== duel && !c.demolished);
    }
    lateJoin(pid, p) {
      if (!this.canJoinLate()) return null;
      let seats = this.lateSeats();
      // (a team with two fewer real players than the other gets them first)
      const humans = (t) => this.cars.filter((c) => c.team === t && !c.isBot).length;
      const short = humans(0) - humans(1) >= 2 ? 1 : humans(1) - humans(0) >= 2 ? 0 : -1;
      if (short >= 0 && seats.some((c) => c.team === short)) seats = seats.filter((c) => c.team === short);
      const c = U.choice(seats), old = c.name;
      const used = new Set(this.cars.filter((x) => x !== c).map((x) => String(x.name).toLowerCase()));
      let name = String(p.name || 'Player').slice(0, 16), k = 2;
      while (used.has(name.toLowerCase())) name = String(p.name || 'Player').slice(0, 13) + k++;
      c.isBot = false; c.pid = pid; c.skill = 0; c.mmr = null; c.toxic = false; c.ping = 60;
      for (const key in c.stats) c.stats[key] = 0;
      this.setCarLoadout(c, p.loadout);
      this.online = true;
      this.swapIn(c, old, name, p.tag, p.tagc);
      c.toxic = false;
      this.netApi.broadcast({ t: 'ev', e: 'swap', c: c.id, o: old, n: c.name, g: c.tag, gc: c.tagc, b: 0, lo: p.loadout });
      return c;
    }
    // the match as it is now, for the player joining it (the next snapshot brings the clock, score and positions)
    lateCfg() {
      const g = this.cfg;
      return { mode: this.mode, mapId: this.map.id, mutators: this.mut, botSkill: g.botSkill, ranked: null, casual: g.casual ? { playlist: g.casual.playlist } : null,
        itemPool: g.itemPool || null, playlist: g.playlist || null, disguised: true, late: 1,
        players: this.cars.map((c) => ({ id: c.id, name: c.name, tag: c.tag || '', tagc: c.tagc | 0, team: c.team, isBot: !!c.isBot, pid: c.pid || null, loadout: c.loadout, skill: c.skill, mmr: c.mmr })) };
    }
    // a car changing hands takes the new driver's car: body (and its hitbox), paint, wheels, everything
    setCarLoadout(c, lo) {
      if (!lo) return;
      c.loadout = lo;
      const bd = lo.body ? BL.ITEM_BY_ID[lo.body.id] : null, hb = BL.HITBOXES[(bd && bd.hitbox) || 'octane'];
      const was = c.restH;
      c.hx = hb.W / 2; c.hy = hb.H / 2; c.hz = hb.L / 2; c.restH = c.hy + 0.2;
      if (c.onGround) { c.pos.y += c.restH - was; c.prevPos.y = c.pos.y; }
      if (this.headless) return;
      if (c.model) c.model.dispose();
      c.spikeMesh = null;
      c.model = new BL.Models.CarModel(lo, c.team);
      this.scene.add(c.model.group);
      if (c.shadow) { this.scene.remove(c.shadow); c.shadow.geometry.dispose(); c.shadow.material.dispose(); }
      c.shadow = makeCarShadow(c);
      this.scene.add(c.shadow);
      const ex = lo.explosion && BL.ITEM_BY_ID[lo.explosion.id];
      if (ex) BL.FX.needModel(ex.fx);
    }
    swapIn(c, old, name, tag, tagc) {
      c.name = String(name || 'Player').slice(0, 16); c.tag = String(tag || '').slice(0, 5); c.tagc = tagc | 0;
      c.toxic = (U.hash('toxic:' + c.name) >>> 0) % 100 < 14;
      BL.HUD.feed(U.esc(old) + ' left the match');
      BL.HUD.feed(U.tagHtml(c) + U.esc(c.name) + ' joined the match');
      BL.HUD.names();
    }

    // BLUE / ORANGE, or the clubs' names in a club scrimmage
    teamName(t) {
      const n = this.cfg.teamNames && this.cfg.teamNames[t];
      return n ? String(n).toUpperCase().slice(0, 24) : BL.TEAM_NAMES[t];
    }

    // a club team plays in its club's colours (2026-12-02, user: "for clubs the side it's on should change to the club's
    // signature colour"; the real game does it for a team that's all one club): its side of the arena, its goal, the
    // HUD, and its cars (club primary, club accent). Too alike: the second team keeps its usual colour. (cfg.clubs:
    // [{ c1, c2 } | null, same] by team; put back when the match ends)
    applyClubColors(cfg) {
      const cl = cfg.clubs;
      if (this.headless || !cl || !(cl[0] || cl[1])) return;
      const def = BL.TEAM_MAIN.slice(), main = def.slice();
      const dist = (a, b) => { const A = new THREE.Color(a), B = new THREE.Color(b); return Math.hypot(A.r - B.r, A.g - B.g, A.b - B.b); };
      for (const t of [0, 1]) if (cl[t]) main[t] = BL.CLUB_COLORS[cl[t].c1 & 7] || def[t];
      if (dist(main[0], main[1]) < 0.35) { if (cl[1] && main[1] !== def[1]) main[1] = def[1]; else main[0] = def[0]; }
      if (dist(main[0], main[1]) < 0.35) { main[0] = def[0]; main[1] = def[1]; }
      if (main[0] === def[0] && main[1] === def[1]) return;
      this.clubColBack = { main: def, shades: BL.TEAM_COLORS.map((a) => a.slice()) };
      const root = document.documentElement.style;
      for (const t of [0, 1]) {
        if (main[t] === def[t]) continue;
        BL.TEAM_MAIN[t] = main[t];
        const c = new THREE.Color(main[t]);
        BL.TEAM_COLORS[t] = [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45, 0.6].map((k) => '#' + c.clone().offsetHSL(0, 0, k * 0.25).getHexString());
        root.setProperty(t ? '--orange' : '--blue', main[t]);
        const accent = BL.CLUB_COLORS[cl[t].c2 & 7] || '#f5f5f5';
        for (const p of cfg.players) if (p.team === t) p.loadout = Object.assign({}, p.loadout, t ? { orange: main[t] } : { blue: main[t] }, { accent });
      }
    }
    restoreClubColors() {
      const b = this.clubColBack;
      if (!b) return;
      this.clubColBack = null;
      for (const t of [0, 1]) { BL.TEAM_MAIN[t] = b.main[t]; BL.TEAM_COLORS[t] = b.shades[t]; }
      document.documentElement.style.removeProperty('--blue'); document.documentElement.style.removeProperty('--orange');
    }

    dispose() {
      BL.bus.off('shake', this._onShake);
      BL.bus.off('thump', this._onThump);
      this.restoreClubColors();
      if (BL.Vis) BL.Vis.detach(this);
      clearTimeout(this.podiumTimer);
      if (this.podium && this.podium.labels) this.podium.labels.remove();
      if (this.podium) document.body.classList.remove('on-podium');
      if (this.headless) return;
      if (this.view2) { BL.Input.split = false; BL.HUD.split(null); }
      for (const c of this.cars) { c.model.dispose(); c.shadow.geometry.dispose(); c.shadow.material.dispose(); if (c.lamp) { c.lamp.geometry.dispose(); c.lamp.material.dispose(); } }
      this.ballMesh.geometry.dispose();
      if (this.ballMesh.material.map) this.ballMesh.material.map.dispose();
      this.ballMesh.material.dispose();
      this.ballShadow.geometry.dispose(); this.ballShadow.material.dispose(); this.ballShadow.userData.ring.material.dispose();
      if (this._rmRet) { this._rmRet.material.map.dispose(); this._rmRet.material.dispose(); this._rmRet = null; }
      if (this._rfx) for (const o of this._rfx.list) { o.geometry.dispose(); o.material.dispose(); }
      this.arena.dispose();
      if (this.svVis) BL.Survival.dispose(this);
      if (BL.TrainPacks && (this.packEdit || (this.drill && this.drill.kind === 'custom'))) BL.TrainPacks.cleanup(this);
      if (this.mapEdit && BL.MapMaker) BL.MapMaker.cleanup(this);
      if (BL.MapTheme) BL.MapTheme.stop(true);
      BL.FX.clear();
      if (this.envRTs) for (const rt of this.envRTs) rt.dispose();
      const soft = this.envSoft || (this.envRTs ? null : this.envTex);
      if (soft && soft.dispose) soft.dispose();
      BL.HUD.hide();
      BL.Audio.stopEngine(); BL.Audio.stopCrowd();
      BL.Input.gameActive = false;
      BL.Input.showTouch(false);
    }
  }
  // (the moments a computer player may say something in its own words: the rest stay quick chats)
  Game.AI_EVENTS = new Set(['goalFor', 'goalAgainst', 'save', 'demo', 'win', 'lose']);
  BL.Game = Game;
})(window.BL);
