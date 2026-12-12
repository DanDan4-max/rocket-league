'use strict';
// The CrazyGames copy only (tools/make-crazygames.py puts CrazyGames' SDK script and this file in its page; the GitHub
// version never loads either). 2026-12-06, user: "figure out how to integrate their saving":
//  - progress is kept by the SDK's Data module, so it follows a player's CrazyGames account from device to device
//    (guests keep it in the browser, and it moves to their account when they sign up). Nothing else holds it then:
//    CrazyGames ask games not to keep their own copy in localStorage beside it
//  - "gameplay start" / "gameplay stop" go out whenever play starts and stops (the menus, the pause menu and the
//    results screen are breaks), and "loading start" / "loading stop" around the boot screen
//  - the site's settings are obeyed: Mute Audio silences everything, Disable Chat leaves quick chat only
// Where the SDK can't work (another website, file://, no internet, a blocked script) the game carries on as before,
// with localStorage. The game waits for this at most 8 s before it starts (js/main.js).
(function (BL) {
  const C = BL.CGSDK = { on: false, env: 'none', store: null, device: '' };
  const sdk = () => window.CrazyGames && window.CrazyGames.SDK;
  // what counts as progress: the profile and the New Driver record (js/save.js, js/newdriver.js); caches and the
  // daily local backup copy stay in localStorage
  const KEYS = ['boostleague_profile_v1', 'rl_newdriver_done'];
  // (the Data module holds 1 MB in all: a save bigger than this is refused here, so js/save.js trims the old match
  // history and tries again)
  const MAX = 900 * 1024;

  function useData(d) {
    // a save from before the SDK (only ever the same browser, e.g. testing the copy) moves in once, if the account
    // has none of its own
    for (const k of KEYS) {
      try {
        const old = localStorage.getItem(k);
        if (old != null && d.getItem(k) == null) d.setItem(k, old);
        if (old != null) localStorage.removeItem(k);
      } catch (e) { /* storage off */ }
    }
    C.store = {
      getItem: (k) => d.getItem(k),
      setItem: (k, v) => { if (String(v).length > MAX) throw new Error('save too big'); d.setItem(k, String(v)); },
      removeItem: (k) => d.removeItem(k),
    };
  }

  function settings(s) {
    const st = (s && s.game && s.game.settings) || {};
    BL.cgMute = !!st.muteAudio;
    BL.cgNoChat = !!st.disableChat;
    if (BL.Audio && BL.Audio.applyVolumes) BL.Audio.applyVolumes();
  }

  C.ready = new Promise((res) => {
    const s = sdk();
    if (!s || !s.init) { res(); return; }
    let done = false;
    const fin = () => { if (!done) { done = true; res(); } };
    setTimeout(fin, 8000);
    let p;
    try { p = s.init(); } catch (e) { fin(); return; }
    Promise.resolve(p).then(() => {
      C.env = s.environment;
      if (C.env !== 'crazygames' && C.env !== 'local') { fin(); return; }
      C.on = true;
      try { s.game.loadingStart(); } catch (e) { /* ignore */ }
      try { C.device = (s.user && s.user.systemInfo && s.user.systemInfo.device && s.user.systemInfo.device.type) || ''; } catch (e) { /* ignore */ }
      try { if (s.data) { s.data.getItem(KEYS[0]); useData(s.data); } } catch (e) { C.store = null; }
      try { settings(s); s.game.addSettingsChangeListener(() => settings(s)); } catch (e) { /* ignore */ }
      fin();
    }, fin);
  });

  // a phone or tablet (CrazyGames' own answer when there is one, as their docs ask, else the browser's)
  C.mobile = () => (C.device ? C.device !== 'desktop' : /Android|iPhone|iPad|Mobile/.test(navigator.userAgent || '') || (navigator.maxTouchPoints > 1 && !matchMedia('(pointer: fine)').matches));

  // ---------- play with friends (2026-12-07, CrazyGames' multiplayer rules; user: "add them first") ----------
  //  - the room: whenever you're in a party or a match lobby, CrazyGames is told its code and whether it has a free
  //    seat, so friends can join you from the CrazyGames page (their Join / Invite buttons) or an invite link. A party
  //    stays one room from match to match (js/net.js matchEnded puts its lobby back to 'lobby')
  //  - joining: a player who arrives from an invite goes straight into that party, past the title screen and the
  //    tutorial; one who's already playing gets there through CrazyGames' join listener (asked first mid-match)
  //  - Instant Multiplayer: when CrazyGames starts the game for a group of friends, the first one is put straight
  //    into a new party of their own (the friends panel opens on it)
  //  - names: a player signed in to CrazyGames plays under their CrazyGames username, so friends know each other
  //  - the party code in the friends panel copies a CrazyGames invite link instead of the bare code
  // (testing on localhost: CrazyGames' local SDK reads ?instantJoin=true and ?czy_invite_params=code%3DABCDE, and
  // its getUser answers "User1")
  const ROOM = { key: '', in: false };
  function roomTick(s) {
    const N = BL.Net, L = N && N.lobby;
    let info = null, key = '';
    if (L && L.code && !N.local && N.transport !== 'ws') {
      const max = (L.teamSize || 1) * 2, seats = N.role === 'host' && N.seatsTaken ? N.seatsTaken() : (L.players || []).length;
      // (a ranked match takes nobody; a match in progress only when the host has a bot's seat to give: net.js lateOpen)
      const open = !L.ranked && (L.state === 'lobby' ? seats < max : !!(N.role === 'host' && N.lateOpen && N.lateOpen()));
      info = { roomId: String(L.code), isJoinable: open, inviteParams: { code: String(L.code) } };
      key = info.roomId + (open ? '+' : '-');
    }
    if (key === ROOM.key) return;
    ROOM.key = key;
    try {
      if (info) { s.game.updateRoom(info); ROOM.in = true; } else if (ROOM.in) { s.game.leftRoom(); ROOM.in = false; }
    } catch (e) { /* ignore */ }
  }
  // the party code CrazyGames hands us (it's kept in the invite's own parameters; getInviteParam only reads the
  // page address)
  const inviteCode = (p) => { const c = p && p.code; return c && /^[A-Za-z0-9]{3,12}$/.test(String(c)) ? String(c).toUpperCase() : null; };
  // past the title screen without the tutorial (a friend is waiting); the sound starts with the first click as usual
  function pastTitle() {
    const M = BL.Menu, X = M && M._x;
    if (!X || M.screen !== 'title') return;
    X.HISTORY.length = 0;
    try { BL.Audio.unlock(); if (!BL.Audio.musicOn) { BL.Audio.musicOn = true; BL.Audio.startMusic(); } } catch (e) { /* ignore */ }
    M.show('main');
  }
  C.join = function (code) {
    const M = BL.Menu, X = M && M._x, N = BL.Net, g = BL.game && !BL.game.headless ? BL.game : null;
    if (!code || !X || !BL.App || !BL.App.started || !BL.Save.p) return false;
    if (N.lobby && String(N.lobby.code).toUpperCase() === code) return true;
    const go = () => { pastTitle(); X.ACT.joinParty(code); };
    if (g && g.phase !== 'ended') {
      M.confirm('A friend invited you. Leave this match to join their party?' + (g.cfg && g.cfg.ranked ? ' It counts as a loss.' : ''), () => { X.ACT.leaveMatch(); go(); }, 'JOIN');
      return true;
    }
    if (g) X.ACT.leaveMatch();
    go();
    return true;
  };
  function useName(user) {
    const S = BL.Save;
    if (!user || !user.username || !S.p) return;
    const n = String(user.username).trim().slice(0, 16);
    if (n.length < 3 || (BL.Owner && BL.Owner.reserved && BL.Owner.reserved(n) && !(BL.Owner.is && BL.Owner.is()))) return;
    C.username = n;
    if (S.p.name === n) return;
    S.p.name = n; S.save();
    if (BL.Net && BL.Net.sendProfile) BL.Net.sendProfile();
    if (BL.Menu && !BL.game && BL.Menu.screen && BL.Menu.screen !== 'title') BL.Menu.render();
  }
  // once the menus are up: names, the invite or Instant Multiplayer, and the two menu actions that change here
  function friendsStart(s) {
    const M = BL.Menu, X = M && M._x;
    if (!X) return;
    const A = X.ACT;
    const save0 = A.saveName;
    A.saveName = function () { if (C.username) { M.toast('Your name is your CrazyGames username: ' + C.username); return; } return save0.apply(this, arguments); };
    const copy0 = A.copyCode;
    A.copyCode = function () {
      const L = BL.Net.lobby;
      let link = null;
      try { if (L && L.code && !BL.Net.local) link = s.game.inviteLink({ code: String(L.code) }); } catch (e) { link = null; }
      if (typeof link !== 'string' || !navigator.clipboard) return copy0.apply(this, arguments);
      navigator.clipboard.writeText(link).then(() => M.toast('Invite link copied: send it to a friend'), () => M.toast('Party code: ' + L.code));
    };
    try {
      if (s.user && s.user.isUserAccountAvailable) {
        Promise.resolve(s.user.getUser()).then(useName, () => {});
        s.user.addAuthListener(useName);
      }
    } catch (e) { /* ignore */ }
    try { s.game.addJoinRoomListener((p) => C.join(inviteCode(p))); } catch (e) { /* ignore */ }
    let code = null, instant = false;
    try { code = inviteCode(s.game.inviteParams) || inviteCode({ code: s.game.getInviteParam('code') }); instant = !!s.game.isInstantMultiplayer; } catch (e) { /* ignore */ }
    if (code) C.join(code);
    else if (instant) { pastTitle(); A.createParty(); }
  }

  // gameplay start / stop: checked four times a second, sent only when it changes
  let playing = false, loaded = false, started = false;
  const menuUp = () => { const m = document.getElementById('menu'); return !!(m && !m.classList.contains('hidden')); };
  setInterval(() => {
    const s = sdk();
    if (!C.on || !s) return;
    if (!started && BL.App && BL.App.started && BL.Save.p && BL.Menu && BL.Menu.screen) { started = true; try { friendsStart(s); } catch (e) { console.warn('[cg] friends', e); } }
    if (started) roomTick(s);
    if (!loaded) {
      const b = document.getElementById('boot');
      if (!b || b.classList.contains('gone')) { loaded = true; try { s.game.loadingStop(); } catch (e) { /* ignore */ } }
    }
    const g = BL.game, M = BL.Menu;
    const now = !!(g && !g.headless && BL.App && BL.App.started && g.phase !== 'ended' && !(M && (M.pauseOpen || M.postShown)) && !menuUp());
    if (now === playing) return;
    playing = now;
    try { if (now) s.game.gameplayStart(); else s.game.gameplayStop(); } catch (e) { /* ignore */ }
  }, 250);
})(window.BL);
