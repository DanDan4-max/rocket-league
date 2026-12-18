'use strict';
// Pocket League - voice chat with friends (2026-12-12, user: "when your playing with friends make it so that you can
// voice chat but only with friends").
// Settings > AUDIO > Voice Chat (off until you turn it on; the browser asks for the microphone once). In a party, a
// private match or an online match, you talk to the players in it who are on your friends list and have voice chat on
// too: a direct call between the two of you (PeerJS, the same links online play uses), never through a server.
// Anyone who isn't your friend is never called and never answered, bots included. Open mic or push to talk (hold V);
// voice volume; a friend's name lights up while they talk (the HUD in a match, the friends panel in the menus).
(function (BL) {
  const S = BL.Save, M = BL.Menu;
  const V = BL.Voice = { on: false, stream: null, calls: {}, audio: {}, talking: {}, ptt: false, err: '' };
  V.off = !!BL.CG;
  const set = () => S.p.settings;
  const N = () => BL.Net;
  const friends = () => new Set((S.p.friends || []).map((f) => f.code));
  V.isFriend = (pl) => !!(pl && pl.fc && friends().has(pl.fc));
  // the players in this lobby / match you could talk to: friends with voice on (not you)
  V.mates = function () {
    const n = N(), L = n && n.lobby;
    if (!L || !L.players || !n.peer || n.local || n.transport === 'ws') return [];
    return L.players.filter((pl) => pl.pid !== n.myPid && pl.vc && V.isFriend(pl));
  };
  const nameOf = (pid) => { const L = N().lobby, pl = L && L.players.find((x) => x.pid === pid); return pl ? pl.name : 'Friend'; };

  // ---------- your microphone ----------
  // Voice Chat on (the setting) tells the lobby you'll talk; the microphone itself only opens while there's a friend in
  // voice to talk to, and closes again 10 s after the last one leaves.
  V.wants = () => !V.off && !!(S.p && set().voice);
  async function micOn() {
    if (V.stream || V._opening) return !!V.stream;
    V._opening = true;
    try {
      V.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
      V.err = ''; micGate();
      M.toast('Voice chat: talking to ' + V.mates().map((m) => m.name).join(', ') + (set().vcPtt ? ' (hold V to talk)' : ''));
    } catch (e) {
      V.err = /denied|NotAllowed/i.test(String(e && (e.name || e.message))) ? 'The microphone is blocked. Allow it with the icon left of the address bar.' : 'No microphone found.';
      set().voice = false; S.save(); M.toast(V.err); if (M.screen === 'settings') M.render();
    }
    V._opening = false;
    return !!V.stream;
  }
  function micOff() {
    for (const pid in V.calls) hang(pid);
    if (V.stream) { V.stream.getTracks().forEach((t) => t.stop()); V.stream = null; }
  }
  Object.defineProperty(V, 'on', { get: () => !!V.stream });
  // open mic, or only while V is held (or the mic's muted)
  function micGate() {
    if (!V.stream) return;
    const live = set().vcPtt ? V.ptt : !V.muted;
    V.stream.getAudioTracks().forEach((t) => { t.enabled = live; });
  }
  addEventListener('keydown', (e) => { if (e.code === 'KeyV' && !e.repeat && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) { V.ptt = true; micGate(); } });
  addEventListener('keyup', (e) => { if (e.code === 'KeyV') { V.ptt = false; micGate(); } });
  addEventListener('blur', () => { V.ptt = false; micGate(); });
  // the lobby says who has voice on, so friends know to call
  function tellHost(on) {
    const n = N();
    if (!n || !n.lobby) return;
    if (n.role === 'host') { const me = n.lobby.players.find((x) => x.pid === n.myPid); if (me && !!me.vc !== on) { me.vc = on ? 1 : 0; n.pushLobby(); } }
    else if (n.sendToHost) n.sendToHost({ t: 'vc', on: on ? 1 : 0 });
  }

  // ---------- calls ----------
  function hang(pid) {
    const c = V.calls[pid];
    delete V.calls[pid]; delete V.talking[pid];
    try { if (c) c.close(); } catch (e) { /* gone */ }
    const a = V.audio[pid];
    if (a) { try { a.el.srcObject = null; a.el.remove(); if (a.src) a.src.disconnect(); } catch (e) { /* gone */ } delete V.audio[pid]; }
  }
  function wire(call) {
    const pid = call.peer;
    V.calls[pid] = call;
    call.on('stream', (rs) => {
      if (V.calls[pid] !== call) return;
      let a = V.audio[pid];
      if (!a) {
        const el = document.createElement('audio'); el.autoplay = true; el.style.display = 'none'; document.body.appendChild(el);
        a = V.audio[pid] = { el };
      }
      a.el.srcObject = rs; a.el.volume = set().vcVol == null ? 0.9 : set().vcVol;
      a.el.play().catch(() => { /* waits for a click */ });
      // who's talking: the level of their voice
      try {
        const ctx = BL.Audio && BL.Audio.ctx;
        if (ctx) { a.src = ctx.createMediaStreamSource(rs); a.an = ctx.createAnalyser(); a.an.fftSize = 256; a.src.connect(a.an); a.buf = new Uint8Array(a.an.fftSize); }
      } catch (e) { /* no meter */ }
    });
    call.on('close', () => { if (V.calls[pid] === call) hang(pid); });
    call.on('error', () => { if (V.calls[pid] === call) hang(pid); });
  }
  // a call coming in: only from a friend in this lobby, and only with voice on
  async function incoming(call) {
    const L = N().lobby, pl = L && L.players.find((x) => x.pid === call.peer);
    if (!V.wants() || !pl || !V.isFriend(pl) || !(await micOn())) { try { call.close(); } catch (e) { /* gone */ } return; }
    if (V.calls[call.peer]) hang(call.peer);
    call.answer(V.stream);
    wire(call);
  }
  // once a second: call the friends who should be on (the one with the lower id rings), hang up on anyone who
  // shouldn't be (left, not a friend any more, turned voice off)
  let seenPeer = null;
  function sync() {
    const n = N();
    if (!n) return;
    if (n.peer && n.peer !== seenPeer) { seenPeer = n.peer; n.peer.on('call', incoming); }
    const want = V.wants();
    // the lobby knows whether you're in voice
    if (n.lobby) {
      const me = n.lobby.players.find((x) => x.pid === n.myPid);
      if (me && !!me.vc !== want && Date.now() - (V._told || 0) > 2500) { V._told = Date.now(); tellHost(want); }
    }
    const mates = want ? V.mates() : [], ok = new Set(mates.map((m) => m.pid));
    for (const pid in V.calls) if (!ok.has(pid)) hang(pid);
    if (mates.length) { V._lonely = 0; if (!V.stream) { micOn(); return; } }
    else if (V.stream) { V._lonely = V._lonely || Date.now(); if (!want || Date.now() - V._lonely > 10000) { micOff(); V._lonely = 0; } }
    if (V.stream && n.peer && !n.peer.disconnected) for (const m of mates) if (!V.calls[m.pid] && n.myPid < m.pid) { try { wire(n.peer.call(m.pid, V.stream)); } catch (e) { /* next second */ } }
    for (const pid in V.audio) { const a = V.audio[pid]; if (a.el) a.el.volume = set().vcVol == null ? 0.9 : set().vcVol; }
    micGate();
  }
  // who's talking (ten times a second)
  function meter() {
    for (const pid in V.audio) {
      const a = V.audio[pid];
      if (!a.an) continue;
      a.an.getByteTimeDomainData(a.buf);
      let pk = 0;
      for (let i = 0; i < a.buf.length; i++) pk = Math.max(pk, Math.abs(a.buf[i] - 128));
      if (pk > 10) V.talking[pid] = Date.now();
    }
    hud();
  }
  // in a match: the friends you're in voice with, lit while they talk
  const MIC = '<svg viewBox="0 0 24 24"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V22h2v-3.1A7 7 0 0 0 19 12z" fill="currentColor"/></svg>';
  let hudEl = null, hudKey = '';
  function hud() {
    const root = document.getElementById('hud');
    if (!root) return;
    if (!hudEl || !hudEl.isConnected) { hudEl = document.createElement('div'); hudEl.className = 'vc-hud'; root.appendChild(hudEl); hudKey = ''; }
    const live = V.on && BL.game ? Object.keys(V.calls) : [];
    const now = Date.now(), me = set().vcPtt ? V.ptt : !V.muted;
    const rows = live.filter((pid) => now - (V.talking[pid] || 0) < 400).map((pid) => `<div>${MIC}${M._x.esc(nameOf(pid))}</div>`);
    if (live.length && set().vcPtt && V.ptt) rows.unshift(`<div class="me">${MIC}You</div>`);
    const k = rows.join('');
    if (k !== hudKey) { hudKey = k; hudEl.innerHTML = k; }
    void me;
  }
  if (!V.off && typeof document !== 'undefined') { setInterval(() => { try { sync(); } catch (e) { console.warn('[voice]', e); } }, 1000); setInterval(meter, 100); }

  // ---------- settings (Settings > AUDIO) and the friends panel ----------
  V.settingsRows = function (row, btn, seg) {
    if (V.off) return '';
    const s = set();
    return row('Voice Chat <small>(friends only: in a party or match, you hear the friends in it who have it on too)</small>', seg('setTog', [['voice:1', 'On'], ['voice:0', 'Off']], 'voice:' + (s.voice ? 1 : 0)) + (V.err ? `<small class="muted"> ${M._x.esc(V.err)}</small>` : ''))
      + row('Talk', seg('setTog', [['vcPtt:0', 'Open Mic'], ['vcPtt:1', 'Push to Talk (hold V)']], 'vcPtt:' + (s.vcPtt ? 1 : 0)))
      + row(`Voice Volume <span class="val" id="v_vcVol">${Math.round((s.vcVol == null ? 0.9 : s.vcVol) * 100)}%</span>`, `<input type="range" min="0" max="1" step="0.05" value="${s.vcVol == null ? 0.9 : s.vcVol}" data-range="vcVol">`);
  };
  V.panelRow = function () {
    if (V.off) return '';
    const n = N();
    if (!n || !n.lobby || n.local) return '';
    const on = Object.keys(V.calls), talk = (pid) => Date.now() - (V.talking[pid] || 0) < 400;
    return `<div class="vc-row"><b>VOICE</b>${V.wants() ? `<span class="vc-on">ON</span><span class="muted">${on.length ? on.map((pid) => `<span class="${talk(pid) ? 'vc-spk' : ''}">${M._x.esc(nameOf(pid))}</span>`).join(', ') : 'no friends in voice yet'}</span><button class="rl-btn" data-act="vcMute">${V.muted ? 'UNMUTE MIC' : 'MUTE MIC'}</button>` : '<span class="muted">off (friends only)</span><button class="rl-btn" data-act="setTog" data-arg="voice:1">TURN ON</button>'}</div>`;
  };
  M._x.ACT.vcMute = () => { V.muted = !V.muted; micGate(); M.render(); };
})(window.BL);
