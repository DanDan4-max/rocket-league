'use strict';
// Pocket League - the background helper (a service worker), 2026-12-12 (user: "make a thing that downloads the update
// even when you dont have the page open also add notifications ... a button that says yes download now"). Only the
// GitHub version has one: a copy opened from a file can't (browsers only allow them for websites).
//  - It wakes when the cloud sends a push (a new version was published, or today's reward is still waiting at 6 pm),
//    or when the browser lets an installed app check in (about twice a day), even with the game closed.
//  - A new version: its code (about 4 MB) downloads straight away, so the next start is instant and works even with
//    no internet, then a notification says so, with YES, DOWNLOAD NOW (the full zip for a copy on your computer: the
//    game downloads it with a download notification in its corner) and LATER.
//  - Today's reward not claimed yet: a reminder that names your streak (and the Winter Calendar's tile).
//  - A copy on your computer (opened from a file) can't have a helper of its own, so its Settings > NOTIFICATIONS
//    opens notify.html once, which sets this one up for it (state.copy). Then, with the game closed, a new version
//    shows "A new Pocket League update is out!" with DOWNLOAD / LATER, and DOWNLOAD saves the zip straight into
//    Downloads: get-update.zip below builds it file by file from this site while the browser downloads it (no page
//    opens), and a notification says when it's there (2026-12-12, user: "if there is one and the game hasnt been
//    opened it can tell you and if you click download it will download... like a real notification").
//  - The game's own scripts and stylesheets (the ones with a version in their address) come from that download;
//    everything else is fetched as normal, and the page itself always from the internet first.
const CLOUD = 'https://rl-fan-db.pages.dev', CODE = 'pl-code', STATE = 'pl-state';
const ICON = 'assets/ui/app/icon-192.png', BADGE = 'assets/ui/app/badge-96.png';
self.addEventListener('install', () => self.skipWaiting());
// (a new helper tells the cloud it's the kind that asks before showing anything; older ones get no pushes)
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim().then(() => why()).catch(() => {})));

const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
async function getState() { try { const r = await (await caches.open(STATE)).match('state'); return r ? await r.json() : {}; } catch (e) { return {}; } }
async function putState(s) { await (await caches.open(STATE)).put('state', new Response(JSON.stringify(s), { headers: { 'Content-Type': 'application/json' } })); }
const abs = (u) => new URL(u, self.registration.scope).href;

// a version's code, as its page asks for it, into the code cache (anything older goes)
async function fetchCode(m) {
  const c = await caches.open(CODE);
  const urls = m.items.filter((i) => i.js && !i.file && /[?&]v=/.test(i.js)).map((i) => i.js).concat(m.css.filter((u) => /[?&]v=/.test(u)));
  for (const u of urls) {
    if (await c.match(abs(u))) continue;
    try { const r = await fetch(abs(u), { cache: 'no-cache' }); if (r.ok) await c.put(abs(u), r); } catch (e) { /* next time */ }
  }
  try { const r = await fetch(self.registration.scope, { cache: 'no-cache' }); if (r.ok) await c.put(self.registration.scope, r); } catch (e) { /* next time */ }
  const keep = new Set(urls.map(abs).concat([self.registration.scope]));
  for (const k of await c.keys()) if (!keep.has(k.url)) await c.delete(k);
}

// what's new: a version, or a reward waiting. Shows at most one notification; true when it did. The cloud says what
// the push was for and the newest version this browser has opened (/api/push/why), so it never announces a version
// you already have (2026-12-13, user: "it says there is a new update even when there is not")
async function myEp() { try { const s = await self.registration.pushManager.getSubscription(); return s ? s.endpoint : ''; } catch (e) { return ''; } }
async function why() {
  const ep = await myEp();
  if (!ep) return null;
  const r = await fetch(CLOUD + '/api/push/why', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ep, sw: 2 }), cache: 'no-store' });
  return r.ok ? r.json() : null;
}
async function check(reason) {
  const s = await getState(), now = Date.now(), today = dayKey(now);
  let w = null, m = null;
  try { w = await why(); } catch (e) { w = null; }
  if (!w || w.gone) return false;
  const nb = Math.max(w.build || 0, w.news || 0), have = Math.max(w.have || 0, s.build || 0);
  // (the GitHub version's code, ready for next time)
  if (nb > have && nb > (s.fetched || 0)) {
    try { const r = await fetch(abs('version.json') + '?t=' + now, { cache: 'no-store' }); if (r.ok) m = await r.json(); } catch (e) { /* offline */ }
    if (m && m.build === nb) { try { await fetchCode(m); s.fetched = m.build; await putState(s); } catch (e) { /* next time */ } }
  }
  if (w.upd && nb > have && nb > (s.told || 0)) {
    s.told = nb; await putState(s);
    await self.registration.showNotification('New Pocket League update', {
      body: 'The ' + when(nb) + ' version is out' + (s.fetched >= nb ? ' and already downloaded. Just open the game.' : '. Open the game to play it.'),
      tag: 'pl-update', icon: ICON, badge: BADGE, data: { kind: 'update', build: nb } });
    return true;
  }
  // today's reward, once a day, when the cloud says it's time
  if (w.kind === 'daily' && w.daily && w.last !== today && s.claimed !== today && s.nagged !== today && reason === 'push') {
    s.nagged = today; await putState(s);
    const kept = w.last === dayKey(now - 864e5) && w.streak > 0;
    await self.registration.showNotification(kept ? 'Your ' + w.streak + '-day streak' : 'Your daily reward is ready', {
      body: kept ? 'Day ' + (w.streak + 1) + ' is ready to claim. Play before midnight to keep the streak.' : 'Open the game to claim it.',
      tag: 'pl-daily', icon: ICON, badge: BADGE, actions: [{ action: 'play', title: 'Play now' }], data: { kind: 'daily' } });
    return true;
  }
  return false;
}

self.addEventListener('push', (e) => e.waitUntil(check('push').catch(() => false)));
self.addEventListener('periodicsync', (e) => { if (e.tag === 'pl-check') e.waitUntil(check('periodic')); });
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.t === 'state') e.waitUntil(getState().then(async (s) => {
    const was = s.build;
    await putState(Object.assign(s, d.s));
    // (the game opened on a new version: keep only its code)
    if (d.s.build && d.s.build !== was) try { const r = await fetch(abs('version.json') + '?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) { const m = await r.json(); if (m.build === d.s.build) await fetchCode(m); } } catch (x) { /* later */ }
  }));
  if (d.t === 'check') e.waitUntil(check('page'));
});
self.addEventListener('notificationclick', (e) => {
  const d = e.notification.data || {};
  e.notification.close();
  e.waitUntil(noteClick(d, e.action));
});
function noteClick(d, action) {
  if (action === 'later' || d.kind === 'done') return Promise.resolve();
  // DOWNLOAD (or, for a copy, a click anywhere on it; TRY AGAIN after a stopped one): the GitHub version open in a
  // tab downloads it there, with its download notification in the corner. Otherwise the zip goes straight into
  // Downloads (get-update.zip: the browser downloads it and the tab it opens for that closes by itself)
  const dl = (d.kind === 'update' && action === 'download' && d.copy) || d.kind === 'failed';
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const g = list.find((c) => !/(update|notify)\.html/.test(c.url));
    if (dl) { if (g && !d.copy) { g.postMessage({ t: 'download' }); return g.focus(); } return self.clients.openWindow('get-update.zip'); }
    if (d.copy) return null; // (a copy's daily reminder: there's no page of it to open)
    return g ? g.focus() : self.clients.openWindow('./');
  });
}

// ---------- the zip, straight into Downloads ----------
// The same RocketLeague-Play-<date>.zip the game makes (js/updater.js): every file in version.json, stored (no
// compression), under RocketLeague-Play/. It's sent while it's built: each file goes out as it arrives, behind a header
// that needs its size and CRC-32 first, which version.json has (tools/make-play.py) for all but index.html and
// version.json, fetched before anything goes out. A file that doesn't match (a newer version went up mid-download)
// stops it, and a notification offers TRY AGAIN.
const when = (b) => new Date(b * 1000).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crcAdd = (c, u8) => { for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return c; };
const fileUrl = (p) => abs(p.split('/').map(encodeURIComponent).join('/'));
async function get(p, tries) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(fileUrl(p) + (p === 'version.json' ? '?t=' + Date.now() : ''), { cache: p === 'version.json' ? 'no-store' : 'no-cache' }); if (r.ok) return r; throw new Error('HTTP ' + r.status); } catch (e) { if (i >= (tries || 2)) throw e; await new Promise((ok) => setTimeout(ok, 1500)); }
  }
}
async function zipResponse() {
  const enc = new TextEncoder();
  const vb = new Uint8Array(await (await get('version.json', 3)).arrayBuffer()), m = JSON.parse(new TextDecoder().decode(vb));
  if (!m || !Array.isArray(m.files) || !m.files.length) throw new Error('no file list');
  // (a version from before the CRCs: the small page that builds the zip itself)
  if (m.files.filter((f) => f.length < 3).length > 2) return Response.redirect(abs('update.html?go=1'), 302);
  const pre = { 'version.json': vb };
  for (const f of m.files) if (f.length < 3 && !pre[f[0]]) pre[f[0]] = new Uint8Array(await (await get(f[0])).arrayBuffer());
  const list = m.files.map((f) => { const data = pre[f[0]]; return { path: f[0], name: enc.encode('RocketLeague-Play/' + f[0]), size: data ? data.length : f[1], crc: data ? (crcAdd(0xffffffff, data) ^ 0xffffffff) >>> 0 : f[2] >>> 0, data }; });
  const total = list.reduce((n, f) => n + 76 + 2 * f.name.length + f.size, 22);
  const d = new Date(m.build * 1000), zipName = 'RocketLeague-Play-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.zip';
  const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const head = (f, sig, len) => { const h = new DataView(new ArrayBuffer(len)); h.setUint32(0, sig, true); return h; };
  let i = 0, offset = 0, ended = false;
  const central = [];
  const fail = (why) => self.registration.showNotification('The update download stopped', { body: why + ' Click to try again.', tag: 'pl-update', icon: ICON, badge: BADGE, data: { kind: 'failed' } }).catch(() => {});
  self.registration.showNotification('Downloading the Pocket League update', { body: 'Version of ' + when(m.build) + ' (' + Math.round(total / 1e6) + ' MB). It goes into your Downloads, you\u2019ll get a notification when it\u2019s there.', tag: 'pl-update', icon: ICON, badge: BADGE, silent: true, data: { kind: 'done' } }).catch(() => {});
  const body = new ReadableStream({
    async pull(c) {
      try {
        if (i < list.length) {
          const f = list[i++];
          const h = head(f, 0x04034b50, 30);
          h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, dosTime, true); h.setUint16(12, dosDate, true);
          h.setUint32(14, f.crc, true); h.setUint32(18, f.size, true); h.setUint32(22, f.size, true); h.setUint16(26, f.name.length, true);
          c.enqueue(new Uint8Array(h.buffer)); c.enqueue(f.name);
          if (f.data) c.enqueue(f.data);
          else {
            const rd = (await get(f.path)).body.getReader();
            let n = 0, crc = 0xffffffff;
            for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; crc = crcAdd(crc, value); c.enqueue(value); }
            if (n !== f.size || ((crc ^ 0xffffffff) >>> 0) !== f.crc) throw new Error('changed');
          }
          const e = head(f, 0x02014b50, 46);
          e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x0800, true); e.setUint16(12, dosTime, true); e.setUint16(14, dosDate, true);
          e.setUint32(16, f.crc, true); e.setUint32(20, f.size, true); e.setUint32(24, f.size, true); e.setUint16(28, f.name.length, true); e.setUint32(42, offset, true);
          central.push(new Uint8Array(e.buffer), f.name);
          offset += 30 + f.name.length + f.size;
          return;
        }
        if (ended) return;
        ended = true;
        let cd = 0;
        for (const b of central) { c.enqueue(b); cd += b.length; }
        const z = new DataView(new ArrayBuffer(22));
        z.setUint32(0, 0x06054b50, true); z.setUint16(8, list.length, true); z.setUint16(10, list.length, true); z.setUint32(12, cd, true); z.setUint32(16, offset, true);
        c.enqueue(new Uint8Array(z.buffer)); c.close();
        await self.registration.showNotification('Pocket League update downloaded', { body: zipName + ' is in your Downloads. Unzip it and open index.html in the new RocketLeague-Play folder (your progress stays).', tag: 'pl-update', icon: ICON, badge: BADGE, requireInteraction: true, data: { kind: 'done' } });
      } catch (err) {
        ended = true;
        c.error(err);
        fail(err && err.message === 'changed' ? 'A newer version went up while it downloaded.' : 'The internet dropped out.');
      }
    },
    cancel() { ended = true; },
  }, { highWaterMark: 0 });
  return new Response(body, { headers: { 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="' + zipName + '"', 'Content-Length': String(total), 'Cache-Control': 'no-store' } });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (url.pathname.endsWith('/get-update.zip')) {
    e.respondWith(zipResponse().catch(() => new Response('<!doctype html><meta charset="utf-8"><title>Pocket League update</title><body style="font:16px system-ui;background:#0b1020;color:#e8eeff;padding:30px">Couldn\u2019t reach the update. Check the internet, then <a style="color:#7df9ff" href="get-update.zip">try again</a>.', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
    return;
  }
  // the page: the newest from the internet; the downloaded copy when the internet's out
  if (req.mode === 'navigate' && (url.href === self.registration.scope || url.pathname.endsWith('/index.html'))) {
    e.respondWith(fetch(req).catch(() => caches.open(CODE).then((c) => c.match(self.registration.scope)).then((r) => r || Response.error())));
    return;
  }
  // the game's versioned code: the downloaded copy first
  if (/\/(js|css)\/.+\.(js|css)$/.test(url.pathname) && /[?&]v=/.test(url.search)) {
    e.respondWith(caches.open(CODE).then((c) => c.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }))));
  }
});
