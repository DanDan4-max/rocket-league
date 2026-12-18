'use strict';
// Rocket League (fan remake) - in-match HUD (DOM overlay)
(function (BL) {
  const U = BL.util;
  const H = BL.HUD = {};
  // the boost gauge (2026-12-03, "make the boost icon in game look better"): a 270-degree dial of 24 segments shading
  // from deep orange to gold, a metal bezel, a dark inner disc, the boost icon in the gap at the bottom; it flares while
  // boosting, pulses gold when full, turns red and blinks when low (Very Low: no glow filters or animation, style.css)
  const SEGS = 24;
  let lastBoosting = null;
  function boostGauge() {
    const cx = 70, cy = 70, r0 = 49, r1 = 61, span = 270, a0 = 135, gap = 2.2, pt = (r, a) => (cx + r * Math.cos((a * Math.PI) / 180)).toFixed(2) + ' ' + (cy + r * Math.sin((a * Math.PI) / 180)).toFixed(2);
    const mix = (t) => { const c1 = [255, 92, 18], c2 = [255, 214, 70]; return 'rgb(' + c1.map((v, k) => Math.round(v + (c2[k] - v) * t)).join(',') + ')'; };
    let segs = '';
    for (let i = 0; i < SEGS; i++) {
      const s0 = a0 + (i * span) / SEGS + gap / 2, s1 = a0 + ((i + 1) * span) / SEGS - gap / 2;
      segs += `<path class="hb-seg" style="--c:${mix(i / (SEGS - 1))}" d="M${pt(r1, s0)}A${r1} ${r1} 0 0 1 ${pt(r1, s1)}L${pt(r0, s1)}A${r0} ${r0} 0 0 0 ${pt(r0, s0)}Z"/>`;
    }
    return `<svg viewBox="0 0 140 140" class="hb-svg"><defs>
        <radialGradient id="hbDisc" cx="50%" cy="38%" r="65%"><stop offset="0" stop-color="#263255"/><stop offset="0.7" stop-color="#0c1226"/><stop offset="1" stop-color="#05080f"/></radialGradient>
        <linearGradient id="hbBezel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8eefc"/><stop offset="0.45" stop-color="#6b7896"/><stop offset="0.55" stop-color="#3a4462"/><stop offset="1" stop-color="#a9b6d6"/></linearGradient></defs>
      <circle cx="70" cy="70" r="67" class="hb-back"/>
      <circle cx="70" cy="70" r="65.5" fill="none" stroke="url(#hbBezel)" stroke-width="2.4"/>
      <g class="hb-segs">${segs}</g>
      <circle cx="70" cy="70" r="46" fill="url(#hbDisc)" stroke="rgba(160,190,255,0.25)" stroke-width="1"/>
      <path class="hb-ic" transform="translate(59 103) scale(0.92)" fill-rule="evenodd" d="${(BL.ICON_PATHS && BL.ICON_PATHS.boost) || ''}"/>
    </svg>`;
  }
  let root = null, els = {}, game = null;
  let bigTimer = 0, qcGroup = -1, qcTimer = 0;

  H.init = function () {
    root = document.getElementById('hud');
    root.innerHTML = `
      <div class="sb">
        <div class="sb-team sb-blue"><div class="sb-names" id="hNamesB"></div><div class="sb-score" id="hScoreB">0</div></div>
        <div class="sb-mid"><div class="sb-clock" id="hClock">5:00</div><div class="sb-sub" id="hSub"></div></div>
        <div class="sb-team sb-orange"><div class="sb-score" id="hScoreO">0</div><div class="sb-names" id="hNamesO"></div></div>
      </div>
      <div class="h-feed" id="hFeed"></div>
      <div class="h-chat" id="hChat"></div>
      <div class="h-ping hidden" id="hPing"></div>
      <div class="h-qc hidden" id="hQC"></div>
      <div class="h-big hidden" id="hBig"><div class="h-big-t" id="hBigT"></div><div class="h-big-s" id="hBigS"></div></div>
      <div class="h-ten hidden" id="hTen"></div>
      <div class="h-net hidden" id="hNet"><i class="h-net-spin"></i><span id="hNetT"></span></div>
      <div class="h-pops" id="hPops"></div>
      <div class="h-boost" id="hBoost">${boostGauge()}<div class="hb-num" id="hBoostNum">33</div><div class="hb-lbl">BOOST</div></div>
      <div class="h-item hidden" id="hItem"><div class="hi-icon" id="hItemIcon"></div><div class="hi-name" id="hItemName"></div><div class="hi-key">R / F / RB</div></div>
      <div class="h-spec hidden" id="hSpec"></div>
      <div class="h-replay hidden" id="hReplay"><i class="rp-frame"></i><div class="rp-tag"><span class="rec"></span>REPLAY</div><div class="rp-by" id="hRpBy"></div><div class="rp-right"><div class="rp-song" id="hRpSong"></div><div class="rp-keys" id="hRpKeys"></div><div class="rp-votes" id="hRpVotes"></div></div></div>
      <div class="h-fade" id="hFade"></div>
      <div class="h-scoreboard hidden" id="hBoard"></div>
      <div class="h-hint" id="hHint"></div>
      <div class="h-fp hidden" id="hFp"></div>
      <div class="h-cam" id="hCam">BALL CAM</div>
      <div class="h-help hidden" id="hHelp"></div>`;
    for (const id of ['hNet', 'hNetT', 'hTen', 'hFp', 'hScoreB', 'hScoreO', 'hClock', 'hSub', 'hFeed', 'hChat', 'hQC', 'hBig', 'hBigT', 'hBigS', 'hPops', 'hBoost', 'hBoostNum', 'hItem', 'hItemIcon', 'hItemName', 'hPing', 'hSpec', 'hReplay', 'hBoard', 'hNamesB', 'hNamesO', 'hHint', 'hCam', 'hHelp']) els[id] = document.getElementById(id);
    els.hbSegs = [...els.hBoost.querySelectorAll('.hb-seg')];
  };

  H.show = function (g) {
    game = g;
    root.classList.remove('hidden');
    els.hFeed.innerHTML = ''; els.hChat.innerHTML = ''; els.hPops.innerHTML = '';
    H.big(null); H._ten = 0; H._tenAt = 0; els.hTen.classList.add('hidden'); H.netBanner(null);
    H.replay(false); H.fade(0);
    H.spectate(null);
    H.scoreboard(false);
    H.names();
    // Free Play looks like the real one: no scoreboard or clock, and the ball controls listed top right
    // (a custom training pack shows its own round readout instead of the scoreboard, js/trainpacks.js)
    const fp = g.mode === 'freeplay' && ((!g.drill && !(g.cfg && g.cfg.drill)) || (g.cfg && g.cfg.drill === 'custom'));
    root.classList.toggle('fp', fp);
    root.classList.toggle('sv', g.mode === 'survival');
    els.hHint.textContent = '';
    H._fpKey = null; H.fpList(g);
    if (!H.helpShown) {
      H.helpShown = true;
      const I = BL.Input;
      const pad = I.usingGamepad;
      const k = (a) => pad ? I.padName(I.PAD[a]) : kn(a);
      // (with touch controls: the buttons' names, not keys)
      if (!pad && I.touchWanted && I.touchWanted()) els.hHelp.innerHTML = '<b>CONTROLS</b><div>Drive and steer: the stick on the left</div><div>Jump: JUMP (tap it again while tilting the stick to flip)</div>' +
        '<div>Boost: BOOST • Powerslide / air roll: DRIFT</div><div>Ball cam: CAM • Menu: II (top right)</div>';
      else els.hHelp.innerHTML = '<b>CONTROLS</b>' +
        (pad ? '<div>Drive: RT / LT • Steer: left stick</div>' : '<div>Drive: ' + kn('forward') + '/' + kn('back') + ' • Steer: ' + kn('left') + '/' + kn('right') + '</div>') +
        '<div>Jump: ' + k('jump') + ' (press again + direction to flip)</div><div>Boost: ' + k('boost') + (pad ? '' : ' or left mouse') + '</div>' +
        '<div>Powerslide / free air roll: hold ' + k('slide') + '</div><div>Air roll (no powerslide): hold ' + k('airroll') + '</div><div>Air roll left / right: ' + k('rollLeft') + ' / ' + k('rollRight') + '</div>' +
        '<div>Ball cam: ' + k('ballcam') + ' • Scoreboard: ' + k('scoreboard') + '</div><div>Quick chat: ' + k('chat1') + '-' + k('chat4') + ' • Menu: ' + k('pause') + '</div>';
      els.hHelp.classList.remove('hidden', 'out');
      setTimeout(() => els.hHelp.classList.add('out'), 9000);
      setTimeout(() => els.hHelp.classList.add('hidden'), 9700);
    }
  };
  function kn(a) { const c = BL.Input.KEYS[a]; return c && c.length ? BL.Input.keyName(c[0]) : '—'; }
  H.hide = function () { if (root) root.classList.add('hidden'); game = null; };

  H.names = function () {
    if (!game) return;
    const list = (t) => game.cars.filter((c) => c.team === t).map((c) => `<span class="${c.isLocal ? 'me' : ''}">${U.tagHtml(c)}${U.esc(c.name)}</span>`).join('');
    els.hNamesB.innerHTML = list(0);
    els.hNamesO.innerHTML = list(1);
  };

  let lastBoost = -1, lastClock = '';
  // the Free Play ball controls, top right like the real game (Settings > Training > Controls Display hides it); keys
  // for the keyboard, buttons while you're on a controller
  const FP_ROWS = [['reset', 'Reset Ball'], ['fpPossess', 'Take Possession'], ['fpDribble', 'Start Dribble'], ['fpPass', 'Pass Ball'], ['fpLaunch', 'Launch Ball'], ['fpDefend', 'Defend Shot']];
  const PAD_GLYPH = { 8: 'BACK', 12: 'D-PAD ▲', 13: 'D-PAD ▼', 14: 'D-PAD ◀', 15: 'D-PAD ▶' };
  H.fpList = function (g) {
    const I = BL.Input, on = g && g.mode === 'freeplay' && !g.drill && !g.packEdit && !g.mapEdit && !(g.cfg && (g.cfg.packEdit || g.cfg.mapEdit)) && BL.Save.p.settings.fpControls !== false;
    const key = on ? (I.usingGamepad ? 'p' : 'k') + JSON.stringify(I.usingGamepad ? I.PAD : I.KEYS) : 'off';
    if (key === H._fpKey) return;
    H._fpKey = key;
    els.hFp.classList.toggle('hidden', !on);
    if (!on) return;
    const k = (a) => I.usingGamepad ? (PAD_GLYPH[I.PAD[a]] || I.padName(I.PAD[a])) : kn(a);
    els.hFp.innerHTML = FP_ROWS.map(([a, label]) => `<div><span>${label}</span><kbd>${U.esc(k(a))}</kbd></div>`).join('');
  };
  // the link to the host dropped and the game's getting it back (js/net.js): a banner under the scoreboard
  H.netBanner = function (text) {
    if (!els.hNet) return;
    els.hNet.classList.toggle('hidden', !text);
    if (text) els.hNetT.textContent = text;
  };
  H.update = function (g, dt) {
    if (g.mode === 'freeplay') H.fpList(g);
    els.hScoreB.textContent = g.score[0];
    els.hScoreO.textContent = g.score[1];
    const sv = g.mode === 'survival' && BL.Survival;
    const clock = sv ? BL.Survival.clockText(g) : g.matchLength <= 0 ? (g.goalsToWin ? 'FIRST TO ' + g.goalsToWin : '∞') : (g.overtime ? '+' : '') + U.fmtClock(g.clock, g.overtime);
    if (clock !== lastClock) { els.hClock.textContent = clock; lastClock = clock; }
    // the last ten seconds count down in big numbers, with a tick each (2026-12-10, user: "there should be a last 10 sec
    // countdown"). Read off the match clock, so everyone online sees the same; it waits whenever the clock does
    const ten = g.matchLength > 0 && !g.overtime && g.phase === 'play' && g.clock > 0 && g.clock <= 10 ? Math.ceil(g.clock) : 0;
    const low = g.matchLength > 0 && !g.overtime && g.clock <= 10;
    if (low !== H._low) { H._low = low; els.hClock.classList.toggle('low', low); }
    if (ten !== H._ten) {
      const from = H._ten; H._ten = ten;
      els.hTen.classList.toggle('hidden', !ten);
      if (ten) {
        els.hTen.textContent = ten; els.hTen.classList.toggle('last', ten <= 3);
        els.hTen.classList.remove('pop'); void els.hTen.offsetWidth; els.hTen.classList.add('pop');
        // (the same number again after a kickoff: shown, not ticked twice)
        if (ten !== H._tenAt || from > 0) BL.Audio.play(ten <= 3 ? 'tickLast' : 'tick', 0.9);
        H._tenAt = ten;
      }
    }
    const duel = g.cfg && g.cfg.ctx && g.cfg.ctx.kind === 'duel';
    els.hSub.textContent = sv ? BL.Survival.subText(g) : g.overtime ? 'OVERTIME' : (duel ? 'HONOR DUEL' + (g.mode !== 'soccar' ? ' • ' + BL.MODES[g.mode].name.toUpperCase() : '') : g.mode !== 'soccar' && g.mode !== 'freeplay' ? (BL.MODES[g.mode].name.toUpperCase() + (g.goalsToWin && g.matchLength > 0 ? ' • FIRST TO ' + g.goalsToWin : '')) : '');
    const car = g.local;
    const b = car ? Math.round(g.env.unlimitedBoost ? 100 : car.boost) : 0;
    if (b !== lastBoost) {
      lastBoost = b;
      els.hBoostNum.textContent = g.env.unlimitedBoost && g.mode !== 'freeplay' ? '∞' : b;
      // (each segment is 100/24 boost: the last one fills part-way)
      const n = (b / 100) * SEGS;
      for (let i = 0; i < SEGS; i++) { const f = U.clamp(n - i, 0, 1), sg = els.hbSegs[i]; sg.classList.toggle('on', f > 0); sg.style.opacity = f > 0 && f < 1 ? 0.35 + 0.65 * f : ''; }
      els.hBoost.classList.toggle('full', b >= 100);
      els.hBoost.classList.toggle('low', b > 0 && b < 25);
      els.hBoost.classList.toggle('empty', b <= 0);
    }
    const boosting = !!(car && car.boosting);
    if (boosting !== lastBoosting) { lastBoosting = boosting; els.hBoost.classList.toggle('firing', boosting); }
    if (bigTimer > 0) { bigTimer -= dt; if (bigTimer <= 0) H.big(null); }
    if (g.ballCam !== H._cam) { H._cam = g.ballCam; els.hCam.classList.toggle('on', !!g.ballCam); els.hCam.textContent = g.ballCam ? 'BALL CAM' : 'CAR CAM'; }
    if (qcTimer > 0) { qcTimer -= dt; if (qcTimer <= 0) H.quickChat(-1); }
    // online: your ping (green / yellow / red) and a warning when the host goes quiet
    if (g.online && els.hPing) {
      H._pingT = (H._pingT || 0) - dt;
      if (H._pingT <= 0) {
        H._pingT = 0.5;
        const N = BL.Net, ms = Math.round((N.rtt || 0) * 1000), stale = g.isClient && g.phase !== 'replay' && g.phase !== 'ended' && g.lastSnapAt && performance.now() - g.lastSnapAt > 1500; // (the host sends nothing during those two)
        els.hPing.classList.remove('hidden');
        els.hPing.className = 'h-ping ' + (stale ? 'bad' : g.isHost ? 'good' : ms < 70 ? 'good' : ms < 140 ? 'ok' : 'bad');
        els.hPing.textContent = stale ? 'CONNECTION LOST - RECONNECTING' : g.isHost ? 'HOST' : 'PING ' + ms + ' ms' + ((N.jit || 0) > 0.03 ? ' ~' : '') + (N.relay ? ' (RELAY)' : '');
      }
    } else if (els.hPing) els.hPing.classList.add('hidden');
    if (car && g.mode === 'rumble') {
      els.hItem.classList.remove('hidden');
      // (what you hold, what's running and for how long, or how long to the next: js/rumble.js)
      const ih = BL.Rumble.hud(g, car), ik = ih.icon || 'wait';
      if (H._itemKey !== ik) { H._itemKey = ik; els.hItemIcon.innerHTML = ih.icon && BL.RUMBLE_ICON[ih.icon] ? `<img src="${BL.RUMBLE_ICON[ih.icon]}" alt="">` : BL.ICON('timer', 30); }
      if (H._itemText !== ih.text) { H._itemText = ih.text; els.hItemName.textContent = ih.text; }
      els.hItem.classList.toggle('ready', !!ih.ready); els.hItem.classList.toggle('dim', !!ih.dim);
    } else els.hItem.classList.add('hidden');
  };

  H.big = function (text, sub, color, dur) {
    if (!text) { els.hBig.classList.add('hidden'); bigTimer = 0; return; }
    els.hBigT.textContent = text;
    els.hBigS.textContent = sub || '';
    els.hBigT.style.color = color || '#fff';
    els.hBig.classList.remove('hidden');
    els.hBig.classList.remove('pop'); void els.hBig.offsetWidth; els.hBig.classList.add('pop');
    bigTimer = dur || 2;
  };

  H.popup = function (text, pts, color) {
    const fade = (el) => {
      clearTimeout(el._t1); clearTimeout(el._t2);
      el._t1 = setTimeout(() => el.classList.add('out'), 2200);
      el._t2 = setTimeout(() => el.remove(), 2700);
    };
    // the same message again while it's still showing counts up instead of stacking copies
    const last = els.hPops.lastElementChild;
    if (last && last.dataset.text === text && !last.classList.contains('out')) {
      const n = (+last.dataset.n || 1) + 1, total = (+last.dataset.pts || 0) + (pts || 0);
      last.dataset.n = n; last.dataset.pts = total;
      last.querySelector('b').textContent = text + ' x' + n;
      const sp = last.querySelector('span');
      if (sp) sp.textContent = '+' + total;
      fade(last);
      return;
    }
    const ic = BL.ICON_FOR[text] || (BL.RUMBLE_ITEMS.some((i) => i.name === text) ? 'item' : 'touch');
    const el = U.h(`<div class="h-pop pop-${ic}"><i class="pop-ic">${BL.ICON(ic, 26)}</i><b>${U.esc(text)}</b>${pts ? `<span>+${pts}</span>` : ''}</div>`);
    el.dataset.text = text; el.dataset.pts = pts || 0;
    if (color) el.style.borderColor = color;
    els.hPops.appendChild(el);
    fade(el);
    while (els.hPops.children.length > 4) els.hPops.firstChild.remove();
  };

  H.feed = function (html) {
    const el = U.h(`<div class="h-feed-i">${html}</div>`);
    els.hFeed.appendChild(el);
    setTimeout(() => el.classList.add('out'), 5000);
    setTimeout(() => el.remove(), 5600);
    while (els.hFeed.children.length > 5) els.hFeed.firstChild.remove();
  };

  H.chat = function (name, team, msg) {
    const el = U.h(`<div class="h-chat-i"><b style="color:${BL.TEAM_MAIN[team]}">${U.esc(name)}:</b> ${U.esc(msg)}</div>`);
    els.hChat.appendChild(el);
    setTimeout(() => el.classList.add('out'), 6000);
    setTimeout(() => el.remove(), 6600);
    while (els.hChat.children.length > 6) els.hChat.firstChild.remove();
    BL.Audio.play('chat', 0.7);
  };

  // typed chat (T): a box over the chat feed; Enter sends, Esc closes
  H.openChat = function (send) {
    if (document.getElementById('hChatIn')) return;
    // (typed chat is off when the CrazyGames site says so: quick chat still works)
    if (BL.cgNoChat) { if (BL.Menu) BL.Menu.toast('Chat is turned off, but quick chat still works'); return; }
    const box = U.h('<div class="h-chatbox"><span>ALL</span><input id="hChatIn" maxlength="60" autocomplete="off" placeholder="Type a message (Enter to send, Esc to close)"></div>');
    els.hChat.parentNode.appendChild(box);
    const inp = box.querySelector('input');
    const close = () => { box.remove(); };
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { const v = inp.value.trim(); close(); if (v) send(v); }
      else if (e.key === 'Escape') close();
    });
    inp.addEventListener('blur', () => setTimeout(close, 50));
    setTimeout(() => inp.focus(), 0);
  };

  // set: { groups, lines } (the in-match set by default, BL.QUICKCHAT_POST after the match); the open menu is also
  // drawn on the results screen (#pvQC), which covers the HUD
  let qcSet = null;
  H.quickChat = function (group, set) {
    qcGroup = group;
    const pv = document.getElementById('pvQC');
    if (group < 0) { els.hQC.classList.add('hidden'); if (pv) pv.innerHTML = ''; return -1; }
    qcSet = set || { groups: BL.QUICKCHAT_GROUPS, lines: BL.quickChats() };
    qcTimer = 3;
    els.hQC.innerHTML = `<div class="qc-h">${qcSet.groups[group]}</div>` + qcSet.lines[group].map((m, i) => `<div><kbd>${i + 1}</kbd> ${U.esc(m)}</div>`).join('');
    els.hQC.classList.remove('hidden');
    if (pv) pv.innerHTML = els.hQC.innerHTML;
    return group;
  };
  H.quickChatGroup = () => qcGroup;
  H.quickChatLine = (g, i) => qcSet && qcSet.lines[g] && qcSet.lines[g][i];

  H.spectate = function (text) {
    if (!text) { els.hSpec.classList.add('hidden'); return; }
    els.hSpec.textContent = text;
    els.hSpec.classList.remove('hidden');
  };
  // The goal replay's screen, like the real game's (from the user's own clips): REPLAY with a red dot bottom left,
  // SCORED BY and the scorer's plate bottom middle with how long the play took since the kickoff and how fast the
  // ball went in, the scorer's anthem, the buttons and who's voted to skip bottom right. The boost meter goes.
  // info: { car, kt (seconds since the kickoff), sp (ball speed, m/s), song (anthem name) }
  const keyFor = (a) => {
    const I = BL.Input;
    return String(I.usingGamepad ? I.padName(I.PAD && I.PAD[a]) : I.keyName(I.KEYS && I.KEYS[a] && I.KEYS[a][0])).toUpperCase();
  };
  H.replay = function (on, info) {
    els.hReplay.classList.toggle('hidden', !on);
    root.classList.toggle('replaying', !!on);
    if (!on) return;
    const by = document.getElementById('hRpBy'), song = document.getElementById('hRpSong'), keys = document.getElementById('hRpKeys');
    const car = info && info.car;
    if (by) {
      const kt = info && info.kt != null ? Math.max(0, Math.round(info.kt)) : null, mph = info && info.sp ? Math.round(info.sp * 2.23694) : null;
      // (a plate that can't be drawn never stops the match)
      let plate = ''; try { plate = car && BL.Menu.playerPlate ? BL.Menu.playerPlate(car) : ''; } catch (e) { plate = ''; }
      by.innerHTML = plate ? `<small>SCORED BY</small>${plate}<p>${kt != null ? `<span>${BL.ICON('timer', 14)} ${Math.floor(kt / 60)}:${String(kt % 60).padStart(2, '0')}</span>` : ''}${mph ? `<span>${BL.ICON('boost', 14)} ${mph} <em>MPH</em></span>` : ''}</p>` : '';
    }
    if (song) song.innerHTML = info && info.song ? `<i>${BL.ICON('anthem', 18)}</i><div><b>${U.esc(info.song)}</b><small>${U.esc(car ? car.name : '')}'S ANTHEM</small></div>` : '';
    if (keys) keys.innerHTML = `<p>PRESS <b>${U.esc(keyFor('ballcam'))}</b> TO TOGGLE VIEW</p><p>PRESS <b>${U.esc(keyFor('boost'))}</b> TO SKIP</p>`;
    H.replaySkip(0, 1, []);
  };
  // the fade through black into and out of a replay (0 clear .. 1 black); no time = at once
  H.fade = function (to, secs) {
    const el = els.hFade || (els.hFade = document.getElementById('hFade'));
    if (!el) return;
    if (!secs) { el.style.transition = 'none'; el.style.opacity = String(to); void el.offsetWidth; return; }
    el.style.transition = 'opacity ' + secs + 's linear'; el.style.opacity = String(to);
  };
  // splitscreen: Player 1's HUD sits on the top half, Player 2 gets a boost readout on the bottom half
  H.split = function (g) {
    const hud = document.getElementById('hud');
    hud.classList.toggle('split', !!(g && g.local2));
    let el = document.getElementById('hBoost2');
    if (g && g.local2) {
      if (!el) { el = U.h('<div class="h-boost2" id="hBoost2"><b>P2</b><span>33</span><small>BOOST</small></div>'); hud.appendChild(el); }
      el.querySelector('span').textContent = g.env.unlimitedBoost ? '∞' : Math.round(g.local2.boost);
    } else if (el) el.remove();
  };
  // who's voted to skip, listed bottom right (you in white), like the real game. Everyone has to vote.
  // names: [{ name, tag, me }]
  H.replaySkip = function (n, of, names) {
    const el = document.getElementById('hRpVotes');
    if (!el) return;
    el.innerHTML = (names || []).map((v) => `<span class="${v.me ? 'me' : ''}">${v.tag ? '[' + U.esc(v.tag) + '] ' : ''}${U.esc(v.name)}</span>`).join(', ');
  };

  H.scoreboard = function (on) {
    if (!els.hBoard) return;
    if (!on || !game) { els.hBoard.classList.add('hidden'); return; }
    const rows = (t) => game.cars.filter((c) => c.team === t).sort((a, b) => b.stats.score - a.stats.score).map((c) => `
      <tr class="${c.isLocal ? 'me' : ''}"><td>${U.tagHtml(c)}${U.esc(c.name)}</td><td>${c.stats.score}</td><td>${c.stats.goals}</td><td>${c.stats.assists}</td><td>${c.stats.saves}</td><td>${c.stats.shots}</td><td>${c.stats.demos}</td><td>${c.ping != null ? c.ping : ''}</td></tr>`).join('');
    const I = BL.ICON;
    const head = `<tr><th>PLAYER</th><th>${I('score')} SCORE</th><th>${I('goal')} GOALS</th><th>${I('assist')} ASSISTS</th><th>${I('save')} SAVES</th><th>${I('shot')} SHOTS</th><th>${I('demo')} DEMOS</th><th>PING</th></tr>`;
    // real-game layout: each team's big score on the left, its players on a team-coloured band
    els.hBoard.innerHTML = `<div class="hb-team blue"><div class="hb-tt"><b>${game.score[0]}</b><span>${U.esc(game.teamName(0))}</span></div><table>${head}${rows(0)}</table></div>
      <div class="hb-team orange"><div class="hb-tt"><b>${game.score[1]}</b><span>${U.esc(game.teamName(1))}</span></div><table>${head}${rows(1)}</table></div>`;
    els.hBoard.classList.remove('hidden');
  };
})(window.BL);
