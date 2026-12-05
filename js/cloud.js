'use strict';
// Rocket League (fan remake) - the game's side of the cloud database (cloud/: a Cloudflare Pages server in front of a
// D1 database). One place for its address and its requests:
//   accounts and cloud saves   js/account.js
//   leaderboards               js/rlmenu.js (Profile > Career > Leaderboards > COMMUNITY, and the WORLD list)
//   the friends' mailbox       js/friends.js (gifts, friend requests, packs and club invites wait for offline friends)
//   published training packs  js/trainpacks.js (Custom Training > BROWSE, PUBLISH)
// Requests go as plain text, so pages on file:// and other sites need no extra CORS round trip. Only data comes back:
// nothing from the cloud is ever run.
(function (BL) {
  const C = BL.Cloud = { URL: 'https://rl-fan-db.pages.dev' };
  async function ask(method, path, body) {
    let r;
    try {
      r = await fetch(C.URL + path, method === 'GET' ? { cache: 'no-store' } : { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body || {}) });
    } catch (e) { const er = new Error('Could not reach the cloud (are you online?).'); er.status = 0; throw er; }
    let j = {};
    try { j = await r.json(); } catch (e) { /* not json */ }
    if (!r.ok) { const er = new Error(j.error || 'Cloud error (' + r.status + ').'); er.status = r.status; throw er; }
    return j;
  }
  C.get = (path) => ask('GET', path);
  C.post = (path, body) => ask('POST', path, body);
  // a random device key kept in the profile (the mailbox's and the published packs'): it proves this player is the
  // one who claimed a mailbox or published a pack. It goes with account syncs and backups, so every copy of the
  // profile can use it.
  C.key = function (field) {
    const p = BL.Save.p;
    if (!/^[0-9a-f]{64}$/.test(p[field] || '')) {
      const u = new Uint8Array(32);
      crypto.getRandomValues(u);
      p[field] = Array.from(u, (b) => b.toString(16).padStart(2, '0')).join('');
      BL.Save.save();
    }
    return p[field];
  };
})(window.BL);
