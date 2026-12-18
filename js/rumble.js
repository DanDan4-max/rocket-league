'use strict';
// Pocket League - Rumble's power-ups and Spike Drop (2026-12-10, rewritten: user: "look up how rumble and spike drop
// work and fix"). The rules come from the wiki's Rumble and Spike Rush pages and the Dignitas and Steam guides:
//   every item   one at a time, 10 s after the last one's effect has run out; an item that needs a target (the ball or
//                an opponent in reach) does nothing without one, and you keep it
//   Boot         kicks an opponent away from you, on top of the speed they had; best in the air
//   Disruptor    an opponent is stuck boosting flat out with poor steering for 4 s (they can still slide), then has a
//                full tank
//   Freezer      the ball slows to a stop over a moment and hangs there 10 s, or until someone touches it; ends spikes
//   Grapple      reels you in to the ball, through the air too; the hit when you get there is a hard one
//   Haymaker     punches the ball straight away from you, on top of its speed: harder the faster you're closing on it
//   Magnetizer   pulls the ball to your car for 6 s, stronger the closer it is, nothing past its reach
//   Plunger      a cord that keeps pulling the ball to you (a ball going sideways curves round) until it reaches you
//   Power Hitter 10 s: every touch is far harder, and any contact at all demolishes an opponent (you can still be
//                demolished)
//   Spikes       10 s: the ball sticks to the spot it touches. Nothing shakes it off in the first second; after that a
//                hard enough hit, another car's spikes, the Freezer or the Swapper does. The item button lets go
//   Swapper      half a second later you and an opponent trade places, speeds and facings
//   Tornado      5 s: a funnel on your car sweeps up the ball and opponents level with or above you and whirls them round
// Spike Drop (Rumble with nothing but Spikes) plays by the Spike Rush rules: everyone's spikes come out by themselves a
// few seconds after kickoff; whoever touches the ball carries it; the carrier has no boost and can't pick any up, and
// any touch from an opponent's car demolishes them; the item button drops the ball (your spikes stay in a moment after).
// Runs on the host (and the server): no THREE at load except V3. The pictures are at the bottom (client only).
(function (BL) {
  const U = BL.util, V3 = THREE.Vector3;
  const R = BL.Rumble = {};
  const WAIT = 10;
  const DUR = R.DUR = { spikes: 10, magnet: 6, power: 10, grapple: 3, plunger: 2.6, disrupt: 4, tornado: 5, freeze: 10 };
  // how far the ones that need a target reach (m)
  const REACH = R.REACH = { boot: 34, disrupt: 60, swap: 999, punch: 26, plunger: 46, grapple: 50 };
  const MAG = 24, TOR_R = 9, TOR_H = 13, SWAP_T = 0.5, HOLD_SAFE = 1;
  // Spike Drop: spikes stay in this long after kickoff / a respawn / letting go; a carrier can't be rammed in the first moment
  const SD = R.SD = { kick: 3, respawn: 1, drop: 1.6, grace: 0.35 };
  const ON_BALL = { punch: 1, plunger: 1, grapple: 1 }, ON_CAR = { boot: 1, disrupt: 1, swap: 1 };
  const _a = new V3(), _b = new V3(), _c = new V3(), _q = new THREE.Quaternion();

  R.isSpikeDrop = (cfg) => !!(cfg && cfg.mode === 'rumble' && cfg.itemPool && cfg.itemPool.length === 1 && cfg.itemPool[0] === 'spikes');

  // ---------- setting up ----------
  // called once per match: what the physics has to ask about (both on the host and on players' own machines)
  R.attach = function (g) {
    g.env.spikeDrop = R.isSpikeDrop(g.cfg);
    const ctl = { throttle: 0, steer: 0, pitch: 0, roll: 0, airRollFree: false, jump: false, jumpSeq: 0, boost: false, handbrake: false, itemSeq: 0 };
    // the Disruptor's victim and a Spike Drop carrier don't get the controls they ask for. (The steering used to be cut
    // in the car's own controls, again every tick until the next frame's input: the more ticks, the less it turned.)
    g.env.ctlFx = (car, ct) => {
      const carry = g.env.spikeDrop && g.ball.stuckTo === car;
      if (!(car.disruptT > 0) && !carry) return ct;
      for (const k in ctl) ctl[k] = ct[k];
      if (carry) ctl.boost = false;
      if (car.disruptT > 0) { ctl.throttle = 1; ctl.boost = true; ctl.steer = ct.steer * 0.5; }
      return ctl;
    };
    // two cars touching: does that demolish one of them outright? { att, vic } or null
    const ram = { att: null, vic: null };
    g.env.ramFx = (a, b) => {
      if (a.team === b.team || g.env.demolish === 'off' || g.isClient) return null;
      const held = g.env.spikeDrop && g.ball.stuckTo && g.ball.stuckTo.holdT > SD.grace ? g.ball.stuckTo : null;
      const A = a.powerHit || held === b, B = b.powerHit || held === a;
      if (!A && !B) return null;
      const aWins = A && B ? a.vel.lengthSq() >= b.vel.lengthSq() : A;
      ram.att = aWins ? a : b; ram.vic = aWins ? b : a;
      return ram;
    };
  };
  // a kickoff: everything put away, everyone starts waiting again
  R.reset = function (g) {
    for (const c of g.cars) { R.clearFx(c); c.item = null; c.itemTimer = WAIT; c.itemHeld = 0; c.spikeOff = g.env.spikeDrop ? SD.kick : 0; }
    // (how it works, once a match)
    if (g.env.spikeDrop && !g.headless && !g._sdTip) {
      g._sdTip = true;
      const key = BL.Input.label ? BL.Input.label('item') : 'R';
      setTimeout(() => { if (BL.game === g) BL.HUD.feed('<b>SPIKE DROP</b> Touch the ball to carry it &bull; <b>' + key + '</b> drops it &bull; ram whoever has it'); }, 2500);
    }
    g.tornado = null; g.swaps = []; g.freezeT = 0; g.rmQueue = null; g.ball.stuckTo = null; g.ball.stickOff = null;
  };
  // the effects a car has running (a demolished car loses them, not the item it was holding)
  R.clearFx = function (c) { c.spikesT = 0; c.magnetT = 0; c.grappleT = 0; c.plungeT = 0; c.powerT = 0; c.powerHit = false; c.disruptT = 0; c.holdT = 0; c.hitK = 1; };
  R.active = (g, c) => c.spikesT > 0 || c.magnetT > 0 || c.powerT > 0 || c.grappleT > 0 || c.plungeT > 0 || !!(g.tornado && g.tornado.owner === c) || !!(g.swaps && g.swaps.some((s) => s.a === c));

  // ---------- targets ----------
  // what the item a car holds would hit right now: { ball } or { car }, null when nothing's in reach. Items with no
  // target of their own (spikes, magnet, power, tornado) always go off.
  const _t = { ball: null, car: null };
  R.needsTarget = (it) => !!(ON_BALL[it] || ON_CAR[it] || it === 'freeze');
  R.target = function (g, c, it) {
    it = it || c.item; _t.ball = null; _t.car = null;
    if (!it) return null;
    const b = g.ball;
    if (it === 'freeze') { if (b.hidden || b.frozen > 0 || g.freezeT > 0) return null; _t.ball = b; return _t; }
    if (ON_BALL[it]) {
      if (b.hidden || b.stuckTo === c || b.pos.distanceTo(c.pos) > REACH[it]) return null;
      // (a cord or a hook won't take a ball that's on somebody's spikes away; the fist will)
      if (it === 'plunger' && b.stuckTo) return null;
      _t.ball = b; return _t;
    }
    if (ON_CAR[it]) {
      // the opponent you're facing counts as nearer, and whoever has the ball nearer still
      let best = 1e9;
      for (const o of g.cars) {
        if (o.team === c.team || o.demolished) continue;
        const d = o.pos.distanceTo(c.pos);
        if (d > REACH[it]) continue;
        const face = (c.fwd.x * (o.pos.x - c.pos.x) + c.fwd.z * (o.pos.z - c.pos.z)) / (d || 1);
        const s = d * (1.5 - 0.5 * face) * (b.stuckTo === o ? 0.45 : 1);
        if (s < best) { best = s; _t.car = o; }
      }
      return _t.car ? _t : null;
    }
    return _t;
  };

  // ---------- using one ----------
  // false when there was nothing to use it on: the item stays
  R.use = function (g, c, want) {
    const it = c.item, b = g.ball;
    if (!it) return false;
    const tg = R.target(g, c, it);
    if (!tg) { if (c.isLocal && !g.headless) { BL.Audio.play('deny', 0.5); c.denyT = 0.9; } return false; }
    const o = want && ON_CAR[it] && want.team !== c.team && !want.demolished && want.pos.distanceTo(c.pos) <= REACH[it] ? want : tg.car;
    c.item = null; c.itemTimer = WAIT; c.itemHeld = 0;
    BL.Audio.play('item', g.volFor(c));
    const ev = { it, c: c.id, v: o ? o.id : -1 };
    switch (it) {
      case 'spikes': c.spikesT = DUR.spikes; break;
      case 'magnet': c.magnetT = DUR.magnet; break;
      case 'power': c.powerHit = true; c.powerT = DUR.power; break;
      case 'grapple': c.grappleT = DUR.grapple; b.frozen = Math.min(b.frozen, 0); break;
      case 'plunger': c.plungeT = DUR.plunger; b.frozen = 0; break;
      case 'freeze': if (b.stuckTo) R.drop(g, 'freeze'); g.freezeT = 0.22; break;
      case 'punch': {
        // straight along the line from the car to the ball, harder the faster the car's closing on it
        _a.copy(b.pos).sub(c.pos).normalize();
        const dv = U.clamp(27 + c.vel.dot(_a) * 0.9, 9, 48), h = b.stuckTo;
        b.frozen = 0; g.freezeT = 0;
        if (h && h.holdT < HOLD_SAFE) { h.vel.addScaledVector(_a, dv * 0.6); h.onGround = false; h.jumpLock = 0.2; } // (dug in: it takes the car with it)
        else { if (h) { R.drop(g, 'hit'); h.vel.addScaledVector(_a, dv * 0.25); } b.vel.addScaledVector(_a, dv); b.vel.y += 1.5; }
        R.credit(g, c);
        break;
      }
      case 'boot': {
        _a.copy(o.pos).sub(c.pos).normalize();
        const dv = U.clamp(23 + c.vel.dot(_a) * 0.5, 14, 36);
        o.vel.addScaledVector(_a, dv); o.vel.y += 6; o.jumpLock = 0.3; o.onGround = false;
        o.angVel.x += U.rand(-3, 3); o.angVel.z += U.rand(-3, 3);
        break;
      }
      case 'disrupt': o.disruptT = DUR.disrupt; break;
      case 'swap': (g.swaps || (g.swaps = [])).push({ a: c, b: o, t: SWAP_T }); break;
      case 'tornado': g.tornado = { owner: c, x: c.pos.x, y: c.pos.y, z: c.pos.z, t: DUR.tornado }; break;
      default: break;
    }
    R.show(g, ev);
    if (g.isHost && g.netApi) g.netApi.broadcast({ t: 'ev', e: 'rm', m: ev });
    if (c.isLocal) BL.HUD.popup((BL.RUMBLE_ITEMS.find((i) => i.id === it) || {}).name || it, 0);
    return true;
  };
  // a power-up that moved the ball counts as that car's touch (goals scored with it used to go to whoever hit it before)
  R.credit = function (g, c) {
    const last = g.touches[g.touches.length - 1];
    if (last && last.car === c && g.time - last.t < 0.5) { last.t = g.time; return; }
    g.touches.push({ car: c, t: g.time, aerial: false, x: c.pos.x, z: c.pos.z });
    if (g.touches.length > 30) g.touches.shift();
  };

  // ---------- the ball on somebody's spikes ----------
  // it stays where it touched. Under the car or low in front it's lifted just clear of the floor, so you can still drive
  R.stick = function (g, c) {
    const b = g.ball;
    b.stuckTo = c; c.holdT = 0; b.frozen = 0; g.freezeT = 0;
    R.offsetFrom(b, c.pos, c.quat);
    const o = b.stickOff, low = b.r - c.restH + 0.07, t = b.stickTo || (b.stickTo = new V3());
    t.copy(o);
    if (t.y < low) t.y = low;
    // out from the middle until it only just touches the body
    let hx = t.x, hz = t.z; const l = Math.hypot(hx, hz);
    if (l < 0.05) { hx = 0; hz = 0.05; }
    for (let i = 0; i < 40; i++) {
      const ex = hx - U.clamp(hx, -c.hx, c.hx), ey = t.y - U.clamp(t.y, -c.hy, c.hy), ez = hz - U.clamp(hz, -c.hz, c.hz);
      if (ex * ex + ey * ey + ez * ez >= b.r * b.r * 0.92 || t.y > c.hy + b.r * 0.94) break;
      hx *= 1.06; hz *= 1.06;
    }
    t.x = hx; t.z = hz;
    if (g.env.spikeDrop) c.boost = 0;
    BL.Audio.play('punch', 0.4 * g.volFor(c));
  };
  // where the ball is in a car's own space, and how it's turned
  R.offsetFrom = function (b, pos, quat) {
    const o = b.stickOff || (b.stickOff = new V3()), q = b.stickQ || (b.stickQ = new THREE.Quaternion());
    _q.copy(quat).invert();
    o.copy(b.pos).sub(pos).applyQuaternion(_q);
    q.copy(_q).multiply(b.quat);
    if (b.stickTo) b.stickTo.copy(o);
  };
  // every tick while it's held (game.js): put it in its place on the car
  R.hold = function (g, b, c, dt) {
    if (!b.stickOff) R.offsetFrom(b, c.pos, c.quat);
    c.holdT = (c.holdT || 0) + dt;
    if (b.stickTo) b.stickOff.lerp(b.stickTo, 1 - Math.exp(-16 * dt));
    _a.copy(b.stickOff).applyQuaternion(c.quat);
    b.pos.copy(c.pos).add(_a);
    b.quat.copy(c.quat).multiply(b.stickQ);
    // it moves with that spot of the car, so a spin or a flip swings it
    b.vel.copy(_b.crossVectors(c.angVel, _a)).add(c.vel);
    b.angVel.copy(c.angVel);
  };
  // it comes off. why: 'time' / 'let go' (a little push outwards), 'hit' / 'steal' / 'demo' / 'freeze' / 'swap' (as it is)
  R.drop = function (g, why) {
    const b = g.ball, c = b.stuckTo;
    if (!c) return;
    if (b.stickOff && (why === 'let go' || why === 'time')) {
      _a.copy(b.stickOff).applyQuaternion(c.quat).normalize();
      b.vel.addScaledVector(_a, 3.2); b.vel.y += 1;
      R.credit(g, c);
    }
    b.stuckTo = null; b.stickOff = null; c.holdT = 0;
    c.spikesT = 0;
    if (g.env.spikeDrop) c.spikeOff = SD.drop;
  };
  // a car touched the ball (game.js onTouch, host only). True when the rest of the touch still counts
  R.touch = function (g, car, t) {
    const b = g.ball, h = b.stuckTo;
    car.plungeT = 0;
    if (car.grappleT > 0) car.grappleT = 0;
    if (h) {
      if (h === car) return;
      // it's on someone's spikes: theirs for the first second, then spikes take it off them and a hard hit knocks it loose
      if ((h.holdT || 0) < (g.env.spikeDrop ? 0.5 : HOLD_SAFE)) return;
      if (car.spikesT > 0 && car.team !== h.team) { R.drop(g, 'steal'); R.stick(g, car); return; }
      if (t.strength > (car.powerHit ? 4 : 13)) R.drop(g, 'hit');
      return;
    }
    if (car.spikesT > 0) R.stick(g, car);
  };

  // ---------- every tick, per car ----------
  R.tick = function (g, c, dt) {
    if (g.phase !== 'play') return;
    const b = g.ball, sd = g.env.spikeDrop;
    const press = c.controls.itemSeq !== c.lastItemSeq;
    if (press) c.lastItemSeq = c.controls.itemSeq;
    if (c.denyT > 0) c.denyT -= dt;
    if (sd) {
      // spikes are always out, except for a moment after kickoff, a respawn or letting go
      if (c.spikeOff > 0) { c.spikeOff -= dt; c.spikesT = 0; if (c.spikeOff <= 0 && c.isLocal) BL.Audio.play('item', 0.6); } else c.spikesT = 9;
      if (press && b.stuckTo === c) R.drop(g, 'let go');
      if (b.stuckTo === c) c.boost = 0;
    } else {
      // the next power-up's 10 s only start once the last one's effect has run out; in the last 10 s of the match the
      // timer jumps so everyone gets one at about 1 s left
      if (!c.item && !R.active(g, c)) {
        c.itemTimer -= dt;
        if (!g.overtime && g.clockRunning && g.clock <= WAIT && c.itemTimer > g.clock - 1) c.itemTimer = Math.max(0, g.clock - 1);
        if (c.itemTimer <= 0) { c.item = R.deal(g, c); c.itemTimer = WAIT; c.itemHeld = 0; if (c.isLocal) BL.Audio.play('item'); }
      }
      if (press) { if (b.stuckTo === c) R.drop(g, 'let go'); else if (c.item) R.use(g, c); }
      if (c.isBot && c.item) { const w = R.botWants(g, c, dt); if (w) R.use(g, c, w === true ? null : w); }
      if (c.spikesT > 0) { c.spikesT -= dt; if (c.spikesT <= 0 && b.stuckTo === c) R.drop(g, 'time'); }
    }
    if (c.powerT > 0) { c.powerT -= dt; if (c.powerT <= 0) { c.powerT = 0; c.powerHit = false; } }
    if (c.magnetT > 0) {
      // to a spot just over the bonnet: hard up close (and then it keeps pace with you), faint at the edge of its reach
      c.magnetT -= dt;
      if (!b.hidden && !(b.frozen > 0) && !b.stuckTo) {
        _a.copy(c.pos).addScaledVector(c.fwd, 1.1).addScaledVector(c.up, 0.9).sub(b.pos);
        const d = _a.length(), k = 1 - d / MAG;
        if (k > 0) {
          const near = k * k;
          b.vel.addScaledVector(_a.normalize(), (6 + 46 * near) * dt);
          b.vel.lerp(_b.copy(c.vel).addScaledVector(_a, Math.min(9, d * 2.2)), 1 - Math.exp(-3.4 * near * near * dt));
          b.vel.y += g.env.gravity * 0.75 * near * dt;
          if (d < 6) R.credit(g, c);
        }
      }
    }
    if (c.disruptT > 0) {
      c.disruptT -= dt; c.boost = Math.max(c.boost, 34);
      if (c.disruptT <= 0) { c.disruptT = 0; c.boost = 100; }
    }
    if (c.plungeT > 0) {
      // a steady pull along the cord: a ball crossing in front swings round you instead of turning on the spot
      c.plungeT -= dt;
      _a.copy(c.pos).sub(b.pos);
      const d = _a.length();
      if (b.hidden || b.stuckTo || d < b.r + 0.9) c.plungeT = 0;
      else if (!(b.frozen > 0)) {
        _a.divideScalar(d);
        if (b.vel.dot(_a) - c.vel.dot(_a) < 34) b.vel.addScaledVector(_a, 66 * dt);
        // (the cord shortens, so the swing dies down instead of circling you for ever)
        _b.copy(b.vel).sub(c.vel); _b.addScaledVector(_a, -_b.dot(_a)); b.vel.addScaledVector(_b, -(1 - Math.exp(-2.4 * dt)));
        b.vel.y += g.env.gravity * 0.6 * dt;
        R.credit(g, c);
      }
    }
    if (c.grappleT > 0) {
      c.grappleT -= dt;
      _a.copy(b.pos).sub(c.pos);
      const d = _a.length();
      if (b.hidden || b.stuckTo === c) c.grappleT = 0;
      else {
        _a.divideScalar(d || 1);
        // reeled in: off the ground when the ball's up, and the sideways drift is taken out so it doesn't swing past
        c.vel.addScaledVector(_a, 62 * dt); c.vel.y += g.env.gravity * dt;
        _b.copy(c.vel).sub(b.vel); _b.addScaledVector(_a, -_b.dot(_a));
        c.vel.addScaledVector(_b, -(1 - Math.exp(-5 * dt)));
        if (_a.y > 0.22 && c.onGround) { c.onGround = false; c.jumpLock = 0.12; c.vel.y += 2.4; }
        if (c.jumpLock < 0.05 && _a.y > 0.22) c.jumpLock = 0.06;
      }
    }
    c.hitK = c.powerHit ? 1.7 : c.grappleT > 0 ? 1.6 : 1;
  };
  // once a tick: the tornado, the swaps on their way, the ball freezing over
  R.world = function (g, dt) {
    const b = g.ball;
    if (g.freezeT > 0) {
      g.freezeT -= dt; b.vel.multiplyScalar(Math.exp(-17 * dt));
      if (b.hidden) g.freezeT = 0;
      else if (g.freezeT <= 0) { b.vel.set(0, 0, 0); b.angVel.set(0, 0, 0); b.frozen = DUR.freeze; }
    }
    if (g.swaps && g.swaps.length) for (let i = g.swaps.length - 1; i >= 0; i--) {
      const s = g.swaps[i]; s.t -= dt;
      if (s.a.demolished || s.b.demolished) { g.swaps.splice(i, 1); continue; }
      if (s.t > 0) continue;
      g.swaps.splice(i, 1);
      const p = s.a, o = s.b;
      if (b.stuckTo === p || b.stuckTo === o) R.drop(g, 'swap');
      for (const k of ['pos', 'vel', 'angVel']) { _a.copy(p[k]); p[k].copy(o[k]); o[k].copy(_a); }
      _q.copy(p.quat); p.quat.copy(o.quat); o.quat.copy(_q);
      const og = p.onGround; p.onGround = o.onGround; o.onGround = og;
      // (nobody's drawn sliding across the pitch, and your camera goes with you)
      for (const c of [p, o]) { c.prevPos.copy(c.pos); c.prevQuat.copy(c.quat); c.visOff.set(0, 0, 0); c.rq.copy(c.quat); c.updateAxes(); if (c.isLocal && !g.headless && g.snapCamera) g.snapCamera(); }
      R.show(g, { it: 'swapped', c: p.id, v: o.id });
      if (g.isHost && g.netApi) g.netApi.broadcast({ t: 'ev', e: 'rm', m: { it: 'swapped', c: p.id, v: o.id } });
    }
    const T = g.tornado;
    if (T) {
      T.t -= dt;
      const own = T.owner;
      if (T.t <= 0 || !own || own.demolished) { g.tornado = null; return; }
      T.x = own.pos.x; T.y = own.pos.y; T.z = own.pos.z;
      const spin = (body, maxA) => {
        const dx = body.pos.x - T.x, dz = body.pos.z - T.z, h = body.pos.y - T.y, d = Math.hypot(dx, dz) || 0.01;
        if (h < -0.6 || h > TOR_H || d > TOR_R) return false;
        const ux = dx / d, uz = dz / d;
        // where it should be going: round the funnel, in (or out) to its wall, up to about head height of the funnel, and
        // along with the car carrying it
        const ring = 2.6 + Math.max(0, h) * 0.22, vr = U.clamp((ring - d) * 3.2, -13, 9), vt = 13, vy = U.clamp((5.2 - h) * 2.2, -7, 9);
        _a.set(own.vel.x + ux * vr - uz * vt, vy, own.vel.z + uz * vr + ux * vt).sub(body.vel);
        const l = _a.length(), m = maxA * dt;
        if (l > m) _a.multiplyScalar(m / l);
        body.vel.add(_a); body.vel.y += g.env.gravity * dt;
        return true;
      };
      if (!b.hidden && !(b.frozen > 0) && !b.stuckTo && spin(b, 95)) R.credit(g, own);
      for (const o of g.cars) if (!o.demolished && o.team !== own.team && spin(o, 78)) { o.onGround = false; o.jumpLock = 0.1; o.angVel.y += 5 * dt; }
    }
  };
  // the next power-up: online playlists deal both teams the same random line, handed out to each team's players in the
  // order they come due; elsewhere it's random for each player
  R.deal = function (g, c) {
    const pool = g.cfg.itemPool || BL.RUMBLE_ITEMS.map((i) => i.id);
    if (!g.cfg.playlist) return U.choice(pool);
    const q = g.rmQueue || (g.rmQueue = { list: [], at: [0, 0] });
    while (q.list.length <= q.at[c.team]) q.list.push(U.choice(pool));
    return q.list[q.at[c.team]++];
  };

  // ---------- network ----------
  // per car: which effects it has, and the one time its HUD shows; the tornado on its own
  R.pack = (g, c) => [(c.spikesT > 0 ? 1 : 0) | (c.magnetT > 0 ? 2 : 0) | (c.grappleT > 0 ? 4 : 0) | (c.plungeT > 0 ? 8 : 0) | (c.disruptT > 0 ? 16 : 0), Math.round(10 * R.left(g, c))];
  R.unpack = function (c, e) {
    const f = e[0], t = Math.max(0.15, e[1] / 10);
    c.spikesT = f & 1 ? t : 0; c.magnetT = f & 2 ? t : 0; c.grappleT = f & 4 ? t : 0; c.plungeT = f & 8 ? t : 0; c.disruptT = f & 16 ? Math.max(0.2, c.disruptT || 0.2) : 0;
    c.powerT = c.powerHit ? t : 0; c.spikeOff = f & 1 ? 0 : e[1] / 10; c.hitK = c.powerHit ? 1.7 : c.grappleT > 0 ? 1.6 : 1;
  };
  // seconds left of what the car's using (or until its spikes come out in Spike Drop)
  R.left = (g, c) => g.env.spikeDrop ? (c.spikeOff > 0 ? c.spikeOff : 0) : Math.max(c.spikesT || 0, c.magnetT || 0, c.powerT || 0, c.grappleT || 0, c.plungeT || 0, g.tornado && g.tornado.owner === c ? g.tornado.t : 0);

  // ---------- what the HUD says ----------
  R.hud = function (g, c) {
    const key = BL.Input && BL.Input.label ? BL.Input.label('item') : 'R', t = Math.ceil(R.left(g, c));
    if (g.env.spikeDrop) {
      if (g.ball.stuckTo === c) return { icon: 'spikes', text: 'Drop it: ' + key, ready: true };
      return c.spikeOff > 0 ? { icon: 'spikes', text: 'Spikes in ' + Math.max(1, Math.ceil(c.spikeOff)) + 's', dim: true } : { icon: 'spikes', text: 'Spikes out', ready: true };
    }
    if (c.item) {
      const it = BL.RUMBLE_ITEMS.find((i) => i.id === c.item), ok = !R.needsTarget(c.item) || !!R.target(g, c);
      return { icon: c.item, text: ok ? it.name : c.denyT > 0 ? 'Out of range' : it.name, ready: ok, dim: !ok };
    }
    const on = c.spikesT > 0 ? 'spikes' : c.magnetT > 0 ? 'magnet' : c.powerHit ? 'power' : c.grappleT > 0 ? 'grapple' : c.plungeT > 0 ? 'plunger' : g.tornado && g.tornado.owner === c ? 'tornado' : null;
    if (on) return { icon: on, text: on === 'spikes' && g.ball.stuckTo === c ? 'Drop it: ' + key + ' • ' + t + 's' : t + 's', ready: true };
    return { icon: null, text: 'Next item ' + Math.ceil(Math.max(0, c.itemTimer)) + 's' };
  };

  // ================================================================== bots
  // whether a bot uses its item now: false, true, or the opponent it's for. Each item when it does some good; held at
  // most about 14 s, then on the first thing in reach.
  R.botWants = function (g, c, dt) {
    const b = g.ball, it = c.item, A = BL.Physics.arena, dir = c.team === 0 ? 1 : -1, sk = c.skill == null ? 0.5 : c.skill;
    c.itemHeld = (c.itemHeld || 0) + dt;
    // (a beginner takes a moment to notice its chance)
    if (c.itemHeld < 0.6 || Math.random() > dt * U.lerp(2.5, 9, sk) || b.hidden || g.kickoffPending) return false;
    if (!R.target(g, c, it)) return false;
    const stale = c.itemHeld > 14, dB = c.pos.distanceTo(b.pos), h = b.stuckTo, foe = h && h.team !== c.team ? h : null;
    if (h === c) return false;
    const danger = BL.Physics.predictedGoal(g.prediction, 1.8) === (c.team === 0 ? 1 : 0) || (foe && Math.abs(-dir * A.hl - foe.pos.z) < 28);
    const opps = g.cars.filter((o) => o.team !== c.team && !o.demolished), near = (p, r, l) => { let m = null, d0 = r; for (const o of l || opps) { const d = o.pos.distanceTo(p); if (d < d0) { d0 = d; m = o; } } return m; };
    const nearest = near(b.pos, 999), mates = g.cars.filter((o) => o.team === c.team && !o.demolished);
    // the line from this car through the ball: does it lead into their net, or at least away from ours?
    const nx = (b.pos.x - c.pos.x) / (dB || 1), nz = (b.pos.z - c.pos.z) / (dB || 1), toNet = nz * dir > 0.25 && Math.abs(b.pos.x + nx * ((dir * A.hl - b.pos.z) / (nz || 1e-3))) < A.goalHW - 0.6, clears = nz * dir > 0.35;
    switch (it) {
      case 'spikes': return !h && dB < 7 && b.pos.y < 2.6 && c.onGround ? true : stale;
      case 'magnet': return !h && dB < 11 && (b.pos.z - c.pos.z) * dir > -3 ? true : stale && dB < 20;
      case 'power': return dB < 11 || !!near(c.pos, 7) ? true : stale;
      case 'tornado': return dB < 7.5 || (near(c.pos, 7) && danger) ? true : stale && !!near(c.pos, 10);
      case 'freeze': return danger ? true : stale && !!nearest && nearest.pos.distanceTo(b.pos) < 4;
      case 'punch': return toNet && Math.abs(b.pos.z - dir * A.hl) < 62 ? true : danger && clears ? true : stale && clears;
      case 'grapple': return dB > 5 && (toNet || (danger && clears)) ? true : stale && clears;
      case 'plunger': {
        // pulls the ball at this car: good when that's toward their net (it's standing in the way of it) or away from ours
        const inNet = Math.abs(c.pos.x) < A.goalHW + 2 && (dir * A.hl - c.pos.z) * dir < 14;
        return inNet && dB < 40 ? true : danger && nz * dir < -0.3 ? true : stale && nz * dir < 0;
      }
      case 'boot': { const o = foe || near(b.pos, 5); return o && o.pos.distanceTo(c.pos) < REACH.boot ? o : stale ? near(c.pos, 18) || false : false; }
      case 'disrupt': { const o = foe || near(b.pos, 8); return o && o.pos.distanceTo(c.pos) < REACH.disrupt ? o : stale ? nearest || false : false; }
      case 'swap': {
        // takes the place of someone with the ball at their feet going for our net, or gets a beaten bot back into play
        const o = foe || near(b.pos, 6), mine = near(b.pos, 999, mates);
        return o && mine && (danger || mine.pos.distanceTo(b.pos) > 22) ? o : stale && dB > 35 ? nearest || false : false;
      }
      default: return stale;
    }
  };
  // Spike Drop: what a bot does while somebody has the ball. True when it decided (a loose ball is played as usual)
  R.botPlay = function (car, c, ai, g, dt, dir, k, drive) {
    const b = g.ball, h = b.stuckTo, A = BL.Physics.arena;
    if (!h) return false;
    const opps = g.cars.filter((o) => o.team !== car.team && !o.demolished);
    if (h === car) {
      // run it in, swerving round whoever's in the way; let it go when someone's about to hit and it's lined up, or a
      // team-mate's better placed
      const gz = dir * A.hl, dz = (gz - car.pos.z) * dir;
      let tx = U.clamp(car.pos.x * 0.35, -A.goalHW + 2, A.goalHW - 2), hunter = null, hd = 99;
      for (const o of opps) {
        _a.copy(o.pos).sub(car.pos);
        const d = _a.length(), close = -(_b.copy(o.vel).sub(car.vel)).dot(_a) / (d || 1);
        if (d < hd && close > 3) { hd = d; hunter = o; }
        if (_a.z * dir > 0 && _a.z * dir < 18 && Math.abs(_a.x) < 5 && dz > 14) tx = car.pos.x + (_a.x > 0 ? -9 : 9);
      }
      drive(car, c, U.clamp(tx, -A.hw + 6, A.hw - 6), dz > 14 ? car.pos.z + dir * 16 : gz + dir * 3, 23, false);
      const lined = Math.abs(car.vel.x * (dz / Math.max(1, car.vel.z * dir)) + car.pos.x) < A.goalHW - 0.5 && car.vel.z * dir > 6;
      ai.sdT = (ai.sdT || 0) + dt;
      if (hunter && hd < U.lerp(3.2, 6.5, k.sk) && car.holdT > 0.3 && Math.random() < dt * U.lerp(2, 14, k.sk) && (lined || dz < 60)) c.itemSeq++;
      return true;
    }
    if (h.team !== car.team) {
      // hunt the carrier: the nearest goes straight at where it'll be, the next covers the goal
      const rank = g.cars.filter((o) => o !== car && o.team === car.team && !o.demolished && o.pos.distanceTo(h.pos) < car.pos.distanceTo(h.pos)).length;
      const d = car.pos.distanceTo(h.pos), own = -dir * A.hl;
      if (rank === 0 || d < 16) {
        const t = U.clamp(d / 26, 0, 1.6) * U.lerp(0.4, 1, k.sk);
        drive(car, c, h.pos.x + h.vel.x * t + ai.noise.x * (1 - k.sk) * 2, h.pos.z + h.vel.z * t, k.maxSp, true);
      } else drive(car, c, h.pos.x * 0.4, U.lerp(own, h.pos.z, 0.35), k.maxSp, d > 25);
      return true;
    }
    // our carrier: clear the nearest hunter out of its way, or get up ahead for the drop
    let o = null, od = 22;
    for (const q of opps) { const d = q.pos.distanceTo(h.pos); if (d < od) { od = d; o = q; } }
    if (o) drive(car, c, o.pos.x + o.vel.x * 0.4, o.pos.z + o.vel.z * 0.4, k.maxSp, true);
    else drive(car, c, h.pos.x > 0 ? -10 : 10, U.clamp(h.pos.z + dir * 18, -A.hl + 8, A.hl - 8), 20, false);
    return true;
  };

  // ================================================================== pictures (client only)
  // the moment an item goes off: an arm that shoots out of the car to what it hits and back, with a head for each kind
  const HEAD = {
    punch: { col: '#e53935', make: (T3) => { const g = new T3.SphereGeometry(0.62, 12, 9); g.scale(1, 0.85, 1.15); return g; } },
    boot: { col: '#7a4b2a', make: (T3) => { const a = new T3.BoxGeometry(0.5, 1.0, 0.45), b = new T3.BoxGeometry(0.5, 0.4, 1.1); a.translate(0, 0.45, -0.2); b.translate(0, -0.2, 0.15); return T3.BufferGeometryUtils.mergeBufferGeometries([a, b]); } },
    plunger: { col: '#ff6f9f', make: (T3) => { const g = new T3.CylinderGeometry(0.25, 0.75, 0.55, 14, 1, true); g.rotateX(-Math.PI / 2); return g; } },
    grapple: { col: '#9be15d', make: (T3) => { const g = new T3.ConeGeometry(0.4, 0.9, 6); g.rotateX(Math.PI / 2); return g; } },
    disrupt: { col: '#76ff03', make: (T3) => new T3.OctahedronGeometry(0.5) },
  };
  const heads = {};
  R.show = function (g, m) {
    if (g.headless || typeof document === 'undefined' || !BL.FX.scene) return;
    const FX = BL.FX, c = g.carById[m.c], o = m.v >= 0 ? g.carById[m.v] : null;
    if (!c) return;
    const at = c.model ? c.model.group.position : c.pos, ballAt = g.ballVis || g.ball.pos, to = () => (o ? (o.model ? o.model.group.position : o.pos) : ballAt);
    const p = to().clone(), vol = g.volFor(c);
    if (m.it === 'swap' || m.it === 'swapped') {
      for (const q of [c, o]) { if (!q) continue; const qp = (q.model ? q.model.group.position : q.pos).clone(); FX.flash(qp, '#b388ff', m.it === 'swap' ? 2 : 3.4, 0.35); FX.ring(qp, '#b388ff', m.it === 'swap' ? 4 : 7, 0.45, 'y'); }
      BL.Audio.play('whoosh', 0.7 * vol); return;
    }
    if (m.it === 'freeze') { FX.burst(p, 50, { colors: ['#e0f7fa', '#80deea'], speed: [2, 8], size: [0.5, 0.1], life: [0.4, 1], shape: 1 }); BL.Audio.play('freeze'); return; }
    if (m.it === 'tornado') { BL.Audio.play('whoosh', vol); return; }
    const H = HEAD[m.it];
    if (!H) return;
    const T3 = THREE, hd = heads[m.it] || (heads[m.it] = { geo: H.make(T3), mat: new T3.MeshLambertMaterial({ color: H.col, emissive: new T3.Color(H.col).multiplyScalar(0.35), side: T3.DoubleSide }), arm: new T3.CylinderGeometry(0.09, 0.09, 1, 6, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), armMat: new T3.MeshBasicMaterial({ color: 0xc9d2de }) });
    const grp = new T3.Group(), head = new T3.Mesh(hd.geo, hd.mat), arm = new T3.Mesh(hd.arm, hd.armMat);
    grp.add(head, arm); arm.frustumCulled = head.frustumCulled = false;
    const dur = m.it === 'punch' || m.it === 'boot' ? 0.42 : 0.3, off = o ? 0.5 : g.ball.r * 0.7, hold = p.clone();
    const put = (k) => {
      // out in the first third, back in the rest (a cord or hook stays with its rope, drawn by game.js)
      if (k < 0.35) hold.copy(to());
      _c.copy(hold).sub(at); const L = Math.max(0.1, _c.length() - off), e = k < 0.3 ? Math.sin((k / 0.3) * Math.PI / 2) : 1 - (k - 0.3) / 0.7;
      grp.position.copy(at); grp.lookAt(hold); head.position.set(0, 0, L * e); head.scale.setScalar(k < 0.3 ? 1 : 0.25 + 0.75 * e); arm.scale.set(1, 1, Math.max(0.05, L * e));
    };
    put(0); FX.mesh(grp, dur, put, () => {});
    FX.ring(p, H.col, m.it === 'punch' ? 8 : 6, 0.35, 'y');
    FX.burst(p, 26, { colors: [H.col, '#ffffff'], speed: [4, 11], size: [0.55, 0.08], life: [0.3, 0.6], shape: 1 });
    BL.Audio.play(m.it === 'disrupt' ? 'whoosh' : 'punch', vol);
  };
  // the ring round what your item would hit (none when nothing's in reach)
  R.reticle = function (g) {
    const c = g.local, b = g.ball;
    const tg = c && !c.demolished && c.item && R.needsTarget(c.item) && g.phase === 'play' ? R.target(g, c) : null;
    let s = g._rmRet;
    if (!tg) { if (s) s.visible = false; return; }
    if (!s) {
      const { c: cv, g: x } = U.canvas(128, 128);
      x.strokeStyle = '#ffffff'; x.lineWidth = 9;
      for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(64, 64, 52, i * Math.PI / 2 + 0.28, (i + 1) * Math.PI / 2 - 0.28); x.stroke(); }
      s = g._rmRet = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false, depthWrite: false, fog: false, color: 0xffd34d }));
      s.renderOrder = 20; g.scene.add(s);
    }
    s.visible = true;
    if (tg.car) s.position.copy(tg.car.model ? tg.car.model.group.position : tg.car.pos); else s.position.copy(g.ballVis || b.pos);
    s.material.rotation = g.time * 1.5; s.scale.setScalar((tg.car ? 2.3 : b.r * 3) * (1 + 0.06 * Math.sin(g.time * 8)));
  };
})(window.BL);
