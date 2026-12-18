'use strict';
// Rocket League (fan remake) - friends: friend codes, friend requests, who's online, party and club invites
// (clubs themselves: js/club.js).
// Through PeerJS (the same free service online play uses): each player listens on "rlfr-<friend code>". A request or
// invite reaches the other player whenever both games are open; nothing is stored online.
// Small messages (requests, invites, "are you online?" pings, club and trade notes) ride on the PeerJS server's own
// connection (its signalling socket, which works wherever the website loads), so they arrive in a moment and need no
// peer-to-peer link at all; the other player's game answers each one. Only when that gets no answer (a copy from
// before this) does it fall back to the old way: a short peer-to-peer link per message, which many networks block.
// A friend who's offline: gifts and their answers, friend requests, training packs and club invites wait for them in
// the cloud mailbox (js/cloud.js) and arrive the next time their game opens. Each friend code's mailbox belongs to the
// device key that claimed it first (S.p.mailKey), so nobody else can read it or send as you.
(function (BL) {
  const S = BL.Save, U = BL.util;
  const F = BL.Friends = { online: {}, ready: false, status: 'off' };
  const PREFIX = 'rlfr-';
  let peer = null;

  function prof() {
    const p = S.p;
    if (!p.friendCode) { p.friendCode = U.code(6).toUpperCase(); S.save(); }
    p.friends = p.friends || [];
    p.friendReqs = p.friendReqs || [];
    p.invites = p.invites || [];
    return p;
  }
  F.code = () => prof().friendCode;
  const me = () => { const p = prof(); return { code: p.friendCode, name: p.name, level: p.level }; };
  const changed = () => { S.save(); if (BL.bus) BL.bus.emit('friends'); };

  // ---- the fast path: through the PeerJS server's socket ----
  const waiting = {};
  let relayN = 0;
  const relayUp = () => !!(peer && !peer.disconnected && !peer.destroyed && peer.open && peer.socket && peer.socket.send);
  function relaySend(code, msg, cb) {
    if (!relayUp()) { cb(false); return; }
    const id = (++relayN) + ':' + Date.now().toString(36);
    const t = setTimeout(() => { if (waiting[id]) { delete waiting[id]; cb(false, 'noanswer'); } }, 3500);
    waiting[id] = { to: PREFIX + code, done: (ok) => { clearTimeout(t); delete waiting[id]; cb(ok, ok ? '' : 'offline'); } };
    try { peer.socket.send({ type: 'CANDIDATE', dst: PREFIX + code, payload: wrap({ rlrelay: 1, id, msg: Object.assign({ from: me() }, msg) }) }); } catch (e) { waiting[id].done(false); }
  }
  // (the server only passes on, and only keeps us connected for, messages shaped like a connection's ICE candidate:
  // ours carries the note in `rl`; the other game's PeerJS files it under a connection it doesn't have, and we tidy
  // that away)
  const wrap = (rl) => ({ type: 'data', connectionId: 'dc_rl' + (++relayN), candidate: { candidate: '', sdpMid: '0', sdpMLineIndex: 0 }, rl });
  function relayIn(m) {
    if (!m || !m.payload || !m.payload.rl) return;
    try { if (peer._lostMessages && m.payload.connectionId) peer._lostMessages.delete(m.payload.connectionId); } catch (e) { /* fine */ }
    m = { type: m.type, src: m.src, payload: m.payload.rl };
    // a message for us: handled like one through a link, then answered
    if (m.type === 'CANDIDATE' && m.payload.rlrelay && m.payload.msg) {
      onMessage(m.payload.msg, m.src);
      try { peer.socket.send({ type: 'CANDIDATE', dst: m.src, payload: wrap({ rlack: m.payload.id }) }); } catch (e) { /* gone */ }
      return;
    }
    if (m.type === 'CANDIDATE' && m.payload.rlack && waiting[m.payload.rlack]) waiting[m.payload.rlack].done(true);
  }
  // the server gives up on a message for someone who isn't connected: they're offline
  function relayExpire(m) { if (m && m.type === 'EXPIRE') for (const id in waiting) if (waiting[id].to === m.src) waiting[id].done(false); }
  // one message: the fast path first, a short peer-to-peer link if that went unanswered, and the cloud mailbox if the
  // friend isn't there at all (for the notes that can wait)
  function send(code, msg, cb) {
    const viaMail = () => mailSend(code, msg, (ok, why) => { if (cb) cb(ok, why); });
    relaySend(code, msg, (ok, why) => {
      if (ok) { if (cb) cb(true); return; }
      if (why === 'offline') { viaMail(); return; }
      sendLink(code, msg, (ok2) => { if (ok2) { if (cb) cb(true); } else viaMail(); });
    });
  }

  // ---- the cloud mailbox ----
  const MAILABLE = new Set(['freq', 'facc', 'gift', 'gack', 'gno', 'gq', 'gcan', 'tpack', 'cinv']);
  const box = { claimed: false, busy: null, last: 0 };
  const boxId = () => ({ code: prof().friendCode, key: BL.Cloud.key('mailKey') });
  async function claim() {
    if (box.claimed) return true;
    try { await BL.Cloud.post('/api/mail/claim', boxId()); box.claimed = true; box.err = ''; } catch (e) { box.err = e.message; }
    return box.claimed;
  }
  function mailSend(code, msg, cb) {
    if (!BL.Cloud || !MAILABLE.has(msg.t)) { cb(false); return; }
    claim().then((ok) => {
      if (!ok) { cb(false); return; }
      const p = prof();
      BL.Cloud.post('/api/mail/send', Object.assign(boxId(), { name: p.name, level: p.level, to: code, msg }))
        .then(() => cb(true, 'mail'), (e) => cb(false, e.status === 404 ? 'nobody' : 'offline'));
    });
  }
  // what's waiting for us: handled like a note from the friend (the cloud vouches for who sent it), then cleared
  F.checkMail = function (force) {
    if (!BL.Cloud) return Promise.resolve();
    if (box.busy) return box.busy; // (one at a time: a second ask waits for the one going)
    if (!force && Date.now() - box.last < 30000) return Promise.resolve();
    box.last = Date.now();
    return (box.busy = readMail().then(() => { box.busy = null; }, () => { box.busy = null; }));
  };
  async function readMail() {
    try {
      if (await claim()) {
        const j = await BL.Cloud.post('/api/mail/fetch', boxId()), ids = [];
        for (const m of j.mail || []) {
          ids.push(m.id);
          try { if (m.msg && m.from && m.from.code) onMessage(Object.assign({}, m.msg, { from: { code: String(m.from.code), name: m.from.name, level: m.from.level } }), null); } catch (e) { /* a bad note */ }
        }
        if (ids.length) await BL.Cloud.post('/api/mail/ack', Object.assign(boxId(), { ids }));
      }
    } catch (e) { /* offline: next time */ }
  }
  F.mailState = () => ({ claimed: box.claimed, err: box.err || '' });
  // one short-lived connection per message
  function sendLink(code, msg, cb) {
    if (!peer || peer.disconnected || peer.destroyed) { if (cb) cb(false); return; }
    let done = false;
    const c = peer.connect(PREFIX + code, { reliable: true });
    const finish = (ok) => { if (done) return; done = true; if (cb) cb(ok); setTimeout(() => { try { c.close(); } catch (e) { /* closed */ } }, 1500); };
    c.on('open', () => { c.send(Object.assign({ from: me() }, msg)); finish(true); });
    c.on('error', () => finish(false));
    setTimeout(() => finish(false), 6000);
  }
  function upsertFriend(f) {
    const p = prof(), i = p.friends.findIndex((x) => x.code === f.code);
    const v = { code: f.code, name: BL.NameFilter.clean(f.name || 'Player'), level: f.level || 1 };
    if (i >= 0) p.friends[i] = Object.assign(p.friends[i], v); else p.friends.push(Object.assign({ since: Date.now() }, v));
  }
  // the game's in the background: a notification too (Settings > NOTIFICATIONS > Friends & Party Invites)
  const ping = (title, body) => { if (BL.Notify && BL.Notify.away()) BL.Notify.show('ntFriends', title, body, { tag: 'pl-friends' }); };
  function onMessage(m, peerId) {
    const p = prof(), from = m && m.from;
    if (!from || !from.code || from.code === p.friendCode) return;
    // (who sent it is whoever is on the other end of the connection, not what the message says)
    if (peerId && String(peerId) !== PREFIX + from.code) return;
    from.name = BL.NameFilter.clean(from.name);
    if (BL.Mod && BL.Mod.blocked(from.code)) return;
    const isFriend = p.friends.some((f) => f.code === from.code);
    switch (m.t) {
      case 'freq':
        if (isFriend) { send(from.code, { t: 'facc' }); break; }
        if (!p.friendReqs.some((r) => r.code === from.code)) { p.friendReqs.push({ code: from.code, name: BL.NameFilter.clean(from.name), level: from.level }); BL.Menu.toast(from.name + ' sent you a friend request'); ping(from.name + ' sent you a friend request', 'Open Pocket League to answer.'); }
        break;
      case 'facc':
        upsertFriend(from); p.friendReqs = p.friendReqs.filter((r) => r.code !== from.code);
        BL.Menu.toast(from.name + ' is now your friend'); F.online[from.code] = Date.now();
        break;
      case 'ping':
        if (isFriend) { F.online[from.code] = Date.now(); upsertFriend(from); send(from.code, { t: 'pong' }); if (BL.Trade && BL.Trade.online) BL.Trade.online(from.code); }
        break;
      case 'pong':
        if (isFriend) { F.online[from.code] = Date.now(); upsertFriend(from); if (BL.Trade && BL.Trade.online) BL.Trade.online(from.code); }
        break;
      case 'pinv': case 'cinv':
        if (!isFriend) break;
        p.invites = p.invites.filter((x) => !(x.t === m.t && x.code === from.code)).concat([{ t: m.t, code: from.code, name: BL.NameFilter.clean(from.name), room: m.room || null, club: m.club || null, at: Date.now() }]);
        BL.Menu.toast(from.name + (m.t === 'pinv' ? ' invited you to their party' : ' invited you to the club ' + (m.club ? '[' + m.club.tag + '] ' + m.club.name : '')));
        ping(from.name + (m.t === 'pinv' ? ' invited you to their party' : ' invited you to their club'), 'Open Pocket League to join them.');
        break;
      default:
        // a training pack from a friend (js/trainpacks.js)
        if (m.t === 'tpack' && BL.TrainPacks) { BL.TrainPacks.onFriend(m, isFriend); return; }
        // clubs (js/club.js) keep in step on their own
        if (BL.Club && BL.Club.handles(m.t)) { BL.Club.onMessage(m, isFriend); return; }
        // trades and gifts (js/trade.js)
        if (BL.Trade) BL.Trade.onMessage(m, isFriend);
        return;
    }
    changed();
  }
  F.send = (code, msg, cb) => send(code, msg, cb);
  F.relayState = () => ({ up: relayUp(), waiting: Object.keys(waiting).length });

  F.start = function () {
    // (the mailbox doesn't need PeerJS: it's looked at soon after the game opens and every few minutes in the menus)
    if (!F._mail) { F._mail = true; setTimeout(() => F.checkMail(true), 2500); setInterval(() => { if (!BL.game) F.checkMail(); }, 240000); }
    if (peer || typeof window.Peer === 'undefined') { F.status = typeof window.Peer === 'undefined' ? 'unavailable' : F.status; return; }
    prof();
    F.status = 'connecting';
    try { peer = new window.Peer(PREFIX + prof().friendCode, { debug: 0 }); } catch (e) { F.status = 'unavailable'; return; }
    peer.on('open', () => {
      F.status = 'on'; F.ready = true;
      if (peer.socket && peer.socket.on && !peer._rlRelay) { peer._rlRelay = true; peer.socket.on('message', (m) => { try { relayIn(m); relayExpire(m); } catch (e) { /* not ours */ } }); }
      changed(); F.pingAll(); if (BL.Club) setTimeout(BL.Club.tick, 1500);
    });
    peer.on('connection', (c) => c.on('data', (d) => onMessage(d, c.peer)));
    peer.on('disconnected', () => {
      F.status = 'off';
      let tries = 0;
      const again = () => { if (!peer || peer.destroyed || !peer.disconnected) return; try { peer.reconnect(); } catch (e) { /* gone */ } if (++tries < 30) setTimeout(again, Math.min(20000, 1500 * tries)); };
      setTimeout(again, 1500);
    });
    peer.on('error', (e) => {
      // someone else (another tab) already listens on this code: stay quiet; the rest are network trouble
      if (e && e.type === 'unavailable-id') { F.status = 'in use'; return; }
      if (e && e.type === 'peer-unavailable') return;
      F.status = 'off';
    });
    setInterval(F.pingAll, 30000);
  };
  F.pingAll = function () { for (const f of prof().friends) send(f.code, { t: 'ping' }); if (BL.Club && F.ready) BL.Club.tick(); };
  F.isOnline = (code) => Date.now() - (F.online[code] || 0) < 75000;

  F.request = function (code, cb) {
    code = String(code || '').trim().toUpperCase();
    if (!code || code === prof().friendCode) { if (cb) cb('That is your own code.'); return; }
    send(code, { t: 'freq' }, (ok, why) => { if (cb) cb(ok ? null : why === 'nobody' ? 'No player has that friend code.' : 'Couldn\u2019t reach that player right now. Try again in a bit.'); });
  };
  F.accept = function (code) {
    const p = prof(), r = p.friendReqs.find((x) => x.code === code);
    if (!r) return;
    upsertFriend(r); p.friendReqs = p.friendReqs.filter((x) => x.code !== code);
    send(code, { t: 'facc' }); changed();
  };
  F.decline = (code) => { const p = prof(); p.friendReqs = p.friendReqs.filter((x) => x.code !== code); changed(); };
  F.remove = (code) => { const p = prof(); p.friends = p.friends.filter((x) => x.code !== code); changed(); };
  // party invite: your P2P party (lobby) code goes along; the friend joins it from their notifications
  F.invite = function (code, cb) {
    const L = BL.Net && BL.Net.lobby;
    if (!L) { if (cb) cb('Create a party first.'); return; }
    send(code, { t: 'pinv', room: L.code }, (ok) => { if (cb) cb(ok ? null : 'They are offline.'); });
  };
  // any member can invite a friend; joining goes through the club's owner (js/club.js)
  F.clubInvite = function (code, cb) {
    const k = BL.Club && BL.Club.invitePayload();
    if (!k) { if (cb) cb('Make or join a club first.'); return; }
    send(code, { t: 'cinv', club: k }, (ok) => { if (cb) cb(ok ? null : 'They are offline.'); });
  };
  F.acceptInvite = function (i) {
    const p = prof(), inv = p.invites[i];
    if (!inv) return;
    p.invites.splice(i, 1);
    if (inv.t === 'pinv' && inv.room) (BL.Menu._x.ACT.joinParty || BL.Menu._x.ACT.joinCode)(inv.room);
    if (inv.t === 'cinv' && inv.club && BL.Club) BL.Club.join(inv.club);
    changed();
  };
  F.dropInvite = (i) => { const p = prof(); p.invites.splice(i, 1); changed(); };
})(window.BL);
