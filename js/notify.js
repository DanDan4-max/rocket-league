'use strict';
// Pocket League - notifications and background updates (2026-12-12, user: "make a thing that downloads the update even
// when you dont have the page open also add notifications with like hooks ... notifications which when clicked on a
// button that says yes download now will download the new update right away by opening a small page").
//  - Settings > NOTIFICATIONS turns them on (the browser asks once) and picks which: new updates, daily reward
//    reminders, friends and party invites. After your first daily reward the game offers to remind you.
//  - The GitHub version also gets the background helper (sw.js) and push messages from the cloud (rl-fan-db): with the
//    game closed, a new version's code downloads by itself and a notification offers YES, DOWNLOAD NOW / LATER, and a
//    daily reward still waiting at 6 pm gets a reminder. It can be installed as an app (Settings > NOTIFICATIONS).
//  - A copy opened from a file can't have a background helper (browsers don't allow it), so it checks when it opens:
//    a new version downloads as a zip straight away with a download notification in the corner, and system
//    notifications say it's downloading and when it's saved (see "updates" below). For news with the game closed,
//    TURN ON sends this tab to notify.html on the cloud's address (never GitHub) and back, which sets a helper up for
//    this copy: then a new version gets a notification with Download even with the game closed, and Download gets it
//    in the background without opening anything; the next time the game opens it goes into Downloads (2026-12-12,
//    user: "if the game hasnt been opened it can tell you and if you click download it will download... like a real
//    notification"; 2026-12-13: "the notification thing cannot open a single new window"). See "with the game
//    closed" below.
// Never in the CrazyGames or itch.io copies.
(function (BL) {
  const NT = BL.Notify = {};
  const S = BL.Save, M = BL.Menu;
  const VAPID = 'BNAqqRG1CyXZTIZfSFfNo36JcPJsuvx37GgthiuSZa7fu-PgLfcGLRjeUecmNgXoUXyfxlIvyXm3F2QWld-W5-0';
  const SITE = 'https://dandan4-max.github.io/rocket-league/';
  const ICON = 'assets/ui/app/icon-192.png';
  NT.off = !!(BL.CG || BL.ITCH);
  // the GitHub version (or a local test server): a website, so it can have the background helper
  NT.hosted = !NT.off && location.protocol !== 'file:' && ('serviceWorker' in navigator) && (/github\.io$/.test(location.hostname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));
  NT.supported = () => !NT.off && 'Notification' in window;
  NT.perm = () => (NT.supported() ? Notification.permission : 'unsupported');
  const set = () => S.p.settings;
  const want = (k) => set().notify === true && set()[k] !== false;
  NT.reg = null; NT.install = null;

  // ---------- the background helper (GitHub version) ----------
  if (NT.hosted) {
    const link = document.createElement('link'); link.rel = 'manifest'; link.href = 'manifest.webmanifest'; document.head.appendChild(link);
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); NT.install = e; if (M && M.screen === 'settings') M.render(); });
    addEventListener('appinstalled', () => { NT.install = null; NT.installed = true; NT.syncAll(); });
    addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js', { scope: './' }).then((reg) => { NT.reg = reg; setTimeout(() => NT.syncAll(), 4000); }).catch((e) => console.warn('[notify] no background helper', e));
    });
  }
  const myBuild = () => (window.BL_BOOT && window.BL_BOOT.build) || 0;
  const swPost = (m) => { const sw = navigator.serviceWorker && navigator.serviceWorker.controller; if (sw) sw.postMessage(m); else if (NT.reg && NT.reg.active) NT.reg.active.postMessage(m); };
  // what the helper needs to know when the game's closed: today's reward, the streak, this version, what you want
  NT.syncState = function () {
    if (!NT.hosted || !S.p) return;
    const d = BL.Daily ? BL.Daily.state() : {};
    swPost({ t: 'state', s: { build: (window.BL_BOOT && window.BL_BOOT.build) || 0, claimed: d.claimed || '', streak: d.streak || 0, upd: want('ntUpd'), daily: want('ntDaily') } });
  };
  const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4), raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };
  // push: the cloud keeps this browser's push address, the local day of the last claim and its time zone
  async function pushSub() {
    if (!NT.reg || !NT.reg.pushManager || NT.perm() !== 'granted' || !set().notify) return null;
    let sub = await NT.reg.pushManager.getSubscription();
    if (!sub) sub = await NT.reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) });
    return sub;
  }
  NT.syncAll = async function () {
    NT.syncState();
    if (!NT.hosted || !NT.reg || !BL.Cloud) return;
    try {
      if (!set().notify || NT.perm() !== 'granted') {
        const old = NT.reg.pushManager && await NT.reg.pushManager.getSubscription();
        if (old) { BL.Cloud.post('/api/push/unsub', { ep: old.endpoint, dev: BL.Cloud.key('pushKey') }).catch(() => {}); await old.unsubscribe(); }
        return;
      }
      const sub = await pushSub(), d = BL.Daily ? BL.Daily.state() : {};
      if (sub) await BL.Cloud.post('/api/push/sub', { ep: sub.endpoint, dev: BL.Cloud.key('pushKey'), tz: new Date().getTimezoneOffset(), last: d.claimed || '', streak: d.streak || 0, upd: want('ntUpd'), daily: want('ntDaily'), have: myBuild(), sw: 2 });
      // an installed app may also check in now and then without any push (Chrome, about twice a day)
      if (NT.reg.periodicSync) {
        const st = await navigator.permissions.query({ name: 'periodic-background-sync' }).catch(() => null);
        if (st && st.state === 'granted') await NT.reg.periodicSync.register('pl-check', { minInterval: 6 * 3600e3 }).catch(() => {});
      }
    } catch (e) { console.warn('[notify] push', e); }
  };
  // a daily reward was claimed: no reminder today
  NT.dailyDone = function () {
    NT.syncState(); NT.pushState();
    if (!NT.hosted || !NT.reg || !set().notify) return;
    NT.reg.pushManager.getSubscription().then((sub) => { if (sub) { const d = BL.Daily.state(); BL.Cloud.post('/api/push/state', { ep: sub.endpoint, dev: BL.Cloud.key('pushKey'), tz: new Date().getTimezoneOffset(), last: d.claimed, streak: d.streak, upd: want('ntUpd'), daily: want('ntDaily'), have: myBuild() }).catch(() => {}); } }).catch(() => {});
  };

  // ---------- with the game closed (a copy) ----------
  // notify.html on the cloud's own address (not GitHub: 2026-12-12, user: "github just crashes my computer") sets up a
  // background helper there. This tab goes there and comes back: no new window, ever (2026-12-13, user: "the
  // notification thing cannot open a single new window"). The cloud knows this copy by its device key, so each time
  // the game opens it says which version it's on (so the helper never announces one it already has) and asks
  // whether the helper's on and whether an update it downloaded in the background is waiting.
  NT.copy = !NT.off && !NT.hosted && !!window.BL_BOOT;
  const pushBase = () => ((BL.Cloud && BL.Cloud.URL) || 'https://rl-fan-db.pages.dev') + '/';
  NT.pushOn = () => !!(NT.copy && set().pushOn);
  // (not in a match or an online lobby: sending the tab anywhere would leave the lobby)
  const calm = () => !BL.game && !(BL.Net && (BL.Net.role || BL.Net.peer));
  NT.pushSetup = function () {
    if (!calm()) { M.toast('Finish the match or leave the lobby first'); return false; }
    const d = BL.Daily ? BL.Daily.state() : {}, k = BL.Cloud ? BL.Cloud.key('pushKey') : '';
    const h = ['r=1', 'b=' + myBuild(), 'k=' + k, 'tz=' + new Date().getTimezoneOffset(), 'l=' + (d.claimed || ''), 's=' + (d.streak || 0), 'u=' + (want('ntUpd') || !set().notify ? 1 : 0), 'd=' + (set().notify && want('ntDaily') ? 1 : 0)].join('&');
    S.save();
    location.href = pushBase() + 'notify#' + h;
    return true;
  };
  // the cloud's copy of what the reminders need (by this copy's device key)
  NT.pushState = function () {
    if (!NT.pushOn() || !BL.Cloud) return;
    const d = BL.Daily ? BL.Daily.state() : {};
    BL.Cloud.post('/api/push/state', { dev: BL.Cloud.key('pushKey'), tz: new Date().getTimezoneOffset(), last: d.claimed || '', streak: d.streak || 0, upd: want('ntUpd'), daily: want('ntDaily'), have: myBuild() }).catch(() => {});
  };
  NT.pushOff = function () {
    if (!NT.pushOn()) return;
    if (BL.Cloud) BL.Cloud.post('/api/push/unsub', { dev: BL.Cloud.key('pushKey') }).catch(() => {});
    set().pushOn = false; S.save();
  };
  // opening: this version, and what the cloud knows. ready = an update the helper downloaded in the background
  NT.minePromise = null;
  NT.mine = function () {
    if (!NT.copy || !BL.Cloud || !S.p) return Promise.resolve(null);
    if (set().pushEp) { delete set().pushEp; set().pushOn = true; } // (from before 2026-12-13)
    NT.minePromise = BL.Cloud.post('/api/push/mine', { dev: BL.Cloud.key('pushKey'), build: myBuild() }).then((r) => {
      const was = !!set().pushOn;
      set().pushOn = !!r.on;
      if (was !== !!r.on) S.save();
      if (r.ready > myBuild() && !(BL.Update && BL.Update.stored && BL.Update.stored.build >= r.ready)) NT.saveReady(r.ready);
      // a helper from before 2026-12-13 (it could announce a version you already had): once, offer to redo it
      else if (!r.on && r.old > 0 && !set().pushRedo && !card.state) {
        set().pushRedo = Date.now(); S.save();
        card.paint('push', top('UPDATE NOTIFICATIONS', '') + '<p>Update notifications got fixed (they sometimes said there was an update when there wasn\u2019t). Turn them back on to get the fixed version.</p><div class="nt-dl-btns"><button class="rl-btn hot" data-act="ntPush">TURN ON</button><button class="rl-btn" data-act="ntPushNo">NO THANKS</button></div>');
      }
      if (M.screen === 'settings') M.render();
      return r;
    }).catch(() => null);
    return NT.minePromise;
  };
  // the helper has the update: this tab asks it for the zip, which the browser saves to Downloads (a download
  // doesn't leave the page, and without the helper the cloud answers with nothing, so the page stays either way)
  NT.readyBuild = 0;
  NT.saveReady = function (build) {
    if (NT.readyBuild >= build) return;
    if (!calm()) { setTimeout(() => NT.saveReady(build), 5000); return; }
    NT.readyBuild = build;
    if (BL.Update) BL.Update.handled = true;
    location.href = pushBase() + 'get-update.zip?b=' + build;
    const d = new Date(build * 1000), name = 'RocketLeague-Play-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.zip';
    setTimeout(() => { card.saved(name, build); M.toast('The update you downloaded is going into your Downloads'); }, 800);
  };
  M._x.ACT.ntPush = () => NT.pushSetup();
  M._x.ACT.ntPushOff = () => { NT.pushOff(); M.toast('Update notifications with the game closed are off'); M.render(); };
  M._x.ACT.ntPushNo = () => { set().pushAsked = Date.now(); S.save(); card.hidden = true; if (card.el) card.el.classList.add('nt-off'); };
  // once: offer them in the corner (not while anything else is showing there)
  NT.pushOffer = function () {
    if (!NT.copy || NT.pushOn() || set().pushAsked || !('Notification' in window) || card.state) return;
    set().pushAsked = Date.now(); S.save();
    card.paint('push', top('UPDATE NOTIFICATIONS', '') + '<p>Want a notification when an update comes out, even with the game closed? Click Download on it and it downloads in the background.</p><div class="nt-dl-btns"><button class="rl-btn hot" data-act="ntPush">TURN ON</button><button class="rl-btn" data-act="ntPushNo">NO THANKS</button></div>');
  };
  if (NT.copy) {
    setTimeout(() => NT.mine(), 1500);
    // (and every few minutes while it's open: Download clicked on a notification while you're playing)
    setInterval(() => { if (NT.pushOn() && !BL.game) NT.mine(); }, 5 * 60000);
    // (back from the setup page: the tab may come back as it was, without loading again)
    addEventListener('pageshow', (e) => { if (e.persisted) NT.mine(); });
    setTimeout(() => { if (!BL.game) NT.pushOffer(); }, 25000);
  }

  // ---------- showing one ----------
  // kind: 'ntUpd' | 'ntDaily' | 'ntFriends'. With the background helper it can have buttons; otherwise a click on it is
  // the same as the first one
  NT.show = function (kind, title, body, opt) {
    opt = opt || {};
    if (!want(kind) || NT.perm() !== 'granted') return false;
    const o = { body, tag: opt.tag || kind, icon: ICON, data: opt.data || {}, requireInteraction: !!opt.sticky };
    if (NT.reg && NT.reg.showNotification) { if (opt.actions) o.actions = opt.actions; NT.reg.showNotification(title, o).catch(() => {}); return true; }
    try {
      const n = new Notification(title, o);
      n.onclick = () => { try { window.focus(); } catch (e) { /* fine */ } n.close(); if (opt.onclick) opt.onclick(); };
      return true;
    } catch (e) { return false; }
  };
  // the game's in the background (another tab or window): worth a notification
  NT.away = () => document.hidden || !document.hasFocus();

  // ---------- updates ----------
  // 2026-12-12, last version (user: "updating is completly broken just go back to the old one and add notifications"):
  // back to the way copies updated before (js/updater.js UP.auto, 2026-11-18): when a copy opens and a newer version is
  // out, the zip downloads straight away in the background (pausing during matches) and saves itself to Downloads.
  // No question first, no window on the GitHub site, no saving into the game folder. What's new is the notifications:
  // a download notification in the corner shows how far it's got and then what to do with the zip, and with
  // notifications on (Settings > NOTIFICATIONS) the system ones say an update is downloading and when it's saved.
  // (update.html stays on GitHub for copies from earlier today, whose YES button opens it.)
  const esc = (t) => M._x.esc(String(t == null ? '' : t));
  const card = NT.card = { el: null, state: '', hidden: false };
  const inMatch = () => !!(BL.game && !BL.game.headless && BL.game.phase !== 'ended');
  card.paint = function (state, html) {
    if (!card.el) {
      card.el = document.createElement('div'); card.el.className = 'nt-dl'; card.el.id = 'ntDl';
      document.body.appendChild(card.el);
      // out of the way during a match (the download waits for it to end anyway)
      setInterval(() => { if (card.el) card.el.classList.toggle('nt-off', card.hidden || !card.state || inMatch()); }, 700);
    }
    card.state = state; card.hidden = false;
    card.el.innerHTML = M.cgText ? M.cgText(html) : html;
    card.el.classList.toggle('nt-off', inMatch());
  };
  const top = (title, sub) => `<div class="nt-dl-top"><img src="${ICON}" alt=""><div class="nt-dl-t"><b>${title}</b><small>${sub || ''}</small></div><button class="nt-dl-x" data-act="ntDlHide" title="Hide">&times;</button></div>`;
  const ver = (b) => (b && BL.Update ? 'Version of ' + esc(BL.Update.when(b)) : '');
  card.run = function (build) {
    card.paint('run', top('DOWNLOADING UPDATE', ver(build)) + `<div class="nt-bar"><i></i></div><div class="nt-dl-row"><span class="nt-pct">0%</span><span class="nt-mb"></span></div><small class="nt-dl-msg">Starting...</small>`);
    card._t = 0;
  };
  card.progress = function (msg, z) {
    if (card.state !== 'run' || !card.el) return;
    const now = performance.now(), last = z && z.total && z.done >= z.total;
    if (now - card._t < 200 && !last && !(z && z.paused)) return;
    card._t = now;
    const pct = z && z.totalBytes ? Math.min(100, Math.floor((z.bytes / z.totalBytes) * 100)) : z && z.total ? Math.floor((z.done / z.total) * 100) : 0;
    const q = (c) => card.el.querySelector(c);
    q('.nt-bar i').style.width = pct + '%';
    q('.nt-pct').textContent = pct + '%';
    q('.nt-mb').textContent = z && z.totalBytes ? Math.round(z.bytes / 1e6) + ' / ' + Math.max(1, Math.round(z.totalBytes / 1e6)) + ' MB' : '';
    q('.nt-dl-msg').textContent = msg;
    if (z && z.build) q('.nt-dl-t small').textContent = 'Version of ' + BL.Update.when(z.build);
  };
  card.fail = function (msg) {
    card.paint('fail', top('UPDATE DOWNLOAD STOPPED', '') + `<p>${esc(msg)}</p><div class="nt-dl-btns"><button class="rl-btn hot" data-act="ntZip">TRY AGAIN</button><button class="rl-btn" data-act="ntDlHide">CLOSE</button></div>`);
  };
  // the zip is in Downloads: what to do with it
  card.saved = function (name, build) {
    card.paint('zip', top('UPDATE DOWNLOADED', ver(build)) + `<p><b>${esc(name || 'The zip')}</b> is in your Downloads.</p><ol><li>Unzip it (if it asks, replace the old files).</li><li>Open <b>index.html</b> in the new RocketLeague-Play folder.</li></ol><small>Your progress stays.</small><div class="nt-dl-btns"><button class="rl-btn hot" data-act="ntDlHide">OK</button><button class="rl-btn" data-act="updSave">SAVE AGAIN</button></div>${NT.copy && !NT.pushOn() ? '<div class="nt-dl-btns"><button class="rl-btn" data-act="ntPush">NOTIFY ME ABOUT UPDATES</button></div>' : ''}`);
  };
  NT.cardOn = () => !!(card.el && card.state && !card.hidden);
  // bring the corner notification back (a click on a system notification about the update)
  card.show = function () { card.hidden = false; if (card.el) card.el.classList.toggle('nt-off', !card.state || inMatch()); };

  // download the newest version as a zip right here (js/updater.js) and save it to Downloads
  NT.downloadNow = function () { NT.downloadHere(); };
  NT.downloadHere = function (auto) {
    const UP = BL.Update;
    if (!UP || !UP.downloadZip) return;
    if (UP.zipping) { card.show(); return; }
    if (NT.readyBuild && NT.readyBuild >= (UP.latest || 0)) { card.show(); return; } // (the helper already had it)
    UP.handled = true;
    const emit = () => { if (BL.bus && BL.bus.emit) BL.bus.emit('update', UP.state); };
    card.run(UP.latest);
    M.toast(auto ? 'New update found, downloading it in the background' : 'Downloading the update. You can keep playing');
    if (NT.away()) NT.show('ntUpd', 'New Pocket League update', 'It\u2019s downloading now. You\u2019ll get another notification when it\u2019s in your Downloads.', { tag: 'pl-update', onclick: card.show });
    let last = '';
    UP.downloadZip((msg, z) => { last = msg; UP.autoMsg = msg; card.progress(msg, z); emit(); }, true).then((name) => {
      if (!name) { UP.autoMsg = 'The update download stopped. Try again from Settings > Updates'; emit(); card.fail(last || UP.autoMsg); NT.show('ntUpd', 'The update download stopped', (last || 'Something went wrong.') + ' Click to try again.', { tag: 'pl-update', onclick: () => NT.downloadHere() }); return; }
      UP.saveStored().then((saved) => {
        UP.autoMsg = saved ? 'Update downloaded. ' + saved + ' is in your Downloads. Unzip it and open index.html in the new folder (your progress stays).' : 'Update stored. Settings > Updates > DOWNLOAD TO THIS COMPUTER saves it';
        emit(); M.toast(UP.autoMsg);
        card.saved(saved, UP.stored && UP.stored.build);
        NT.show('ntUpd', 'Pocket League update downloaded', (saved || 'The zip') + ' is in your Downloads. Unzip it and open index.html in the new RocketLeague-Play folder.', { tag: 'pl-update', onclick: card.show });
      });
    });
  };
  M._x.ACT.ntZip = () => NT.downloadHere();
  M._x.ACT.ntDlHide = () => {
    card.hidden = true; if (card.el) card.el.classList.add('nt-off');
    if (card.state === 'run') M.toast('Still downloading. Settings > Updates shows how far it is');
  };
  // a newer version. A copy: Auto-Update downloads it straight away (js/updater.js UP.auto calls downloadHere); with
  // Auto-Update off (or found by CHECK FOR UPDATES) the corner notification offers DOWNLOAD. The GitHub version asks
  // to reload. In the background, a system notification too: on a copy, clicking it starts the download (the
  // 'downloading'/'downloaded' ones bring the corner notification back, 'stopped' tries again).
  NT.updateFound = function (build) {
    if (NT.off || !build || NT._asked === build) return;
    NT._asked = build;
    const when = BL.Update ? BL.Update.when(build) : '';
    if (!NT.hosted) {
      setTimeout(() => {
        const UP = BL.Update;
        if (!UP || UP.zipping || card.state === 'run') return; // (already downloading)
        if (UP.stored && UP.stored.build >= build) { card.saved(UP.stored.name, UP.stored.build); return; }
        card.paint('ask', top('NEW UPDATE', ver(build)) + '<p>Download it now? You can keep playing while it downloads, then a zip goes into your Downloads. Your progress stays.</p><div class="nt-dl-btns"><button class="rl-btn hot" data-act="ntZip">DOWNLOAD</button><button class="rl-btn" data-act="ntDlHide">LATER</button></div>');
        if (NT.away()) NT.show('ntUpd', 'New Pocket League update', 'The ' + when + ' version is out. Click here to download it.', { tag: 'pl-update', onclick: () => NT.downloadHere() });
      }, 600);
      return;
    }
    if (NT.away()) NT.show('ntUpd', 'New Pocket League update', 'The ' + when + ' version is out. Reload the game to play it.', { tag: 'pl-update', data: { kind: 'update', build } });
    const ask = () => {
      if (BL.game) { setTimeout(ask, 5000); return; }
      M.openOverlay(`<div class="dlg rl-dlg nt-pop"><h2>NEW UPDATE</h2><p>The ${M._x.esc(when)} version is out. Reload to play it. Your progress stays.</p>
        <div class="row end"><button class="rl-btn" data-act="ntLater">LATER</button><button class="rl-btn" data-act="ntDownload">GET THE ZIP</button><button class="rl-btn hot" data-act="ntReload">RELOAD TO PLAY IT</button></div></div>`);
    };
    ask();
  };
  M._x.ACT.ntDownload = () => { M.closeOverlay(); NT.downloadNow(); };
  M._x.ACT.ntLater = () => { M.closeOverlay(); if (BL.Update) BL.Update.handled = true; };
  M._x.ACT.ntReload = () => location.reload();
  // the background helper's YES, DOWNLOAD NOW with the game open (sw.js), or a window it opened for that (?dl=1)
  if (NT.hosted) {
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.t === 'download') NT.downloadNow(); });
    if (/[?&]dl=1/.test(location.search)) {
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* fine */ }
      setTimeout(() => NT.downloadNow(), 5000);
    }
  }
  // the GitHub version: a new version published while the game's open (every 15 minutes)
  if (NT.hosted) setInterval(() => {
    const b = (window.BL_BOOT && window.BL_BOOT.build) || 0;
    if (!b || BL.game) return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json()).then((m) => { if (m.build > b) NT.updateFound(m.build); }).catch(() => {});
  }, 15 * 60000);

  // ---------- asking ----------
  NT.enable = async function () {
    if (!NT.supported()) { M.toast("This browser can't show notifications"); return false; }
    let p = NT.perm();
    if (p === 'default') p = await Notification.requestPermission();
    if (p !== 'granted') { set().notify = false; S.save(); M.toast('Notifications are blocked. Allow them with the icon left of the address bar'); M.render(); return false; }
    set().notify = true; S.save();
    await NT.syncAll();
    NT.show('ntDaily', 'Notifications are on', "You'll get one for new updates, your daily reward and invites from friends.", { tag: 'pl-hello' });
    M.render();
    return true;
  };
  // the hook: once, after the first daily reward, an offer to be reminded
  NT.offer = function () {
    if (!NT.supported() || set().notify || set().ntAsked || NT.perm() === 'denied' || BL.game) return;
    set().ntAsked = Date.now(); S.save();
    setTimeout(() => M.openOverlay(`<div class="dlg rl-dlg nt-pop"><h2>KEEP YOUR STREAK</h2><p>Want a reminder when tomorrow's reward is ready? You'd also get one when there's an update or a friend invites you.</p>
      <div class="row end"><button class="rl-btn" data-act="closeOv">NO THANKS</button><button class="rl-btn hot" data-act="ntEnable">YES, REMIND ME</button></div></div>`), 700);
  };
  M._x.ACT.ntEnable = () => { M.closeOverlay(); NT.enable(); };
  M._x.ACT.ntOff = () => { set().notify = false; S.save(); NT.syncAll(); NT.pushOff(); M.render(); };
  M._x.ACT.ntTog = (arg) => { const [k, v] = arg.split(':'); set()[k] = v === '1'; S.save(); NT.syncAll(); NT.pushState(); M.render(); };
  M._x.ACT.ntInstall = () => { if (!NT.install) return; NT.install.prompt(); NT.install.userChoice.then(() => { NT.install = null; M.render(); }); };
  M._x.ACT.ntTest = () => { if (!NT.show('ntDaily', 'Pocket League', 'This is what a notification looks like.', { tag: 'pl-test' })) M.toast('Turn notifications on first'); };

  // ---------- Settings > NOTIFICATIONS ----------
  NT.settingsTab = function (row, btn, seg) {
    const s = set(), p = NT.perm(), on = s.notify === true && p === 'granted';
    const tog = (k, label) => row(label, seg('ntTog', [[k + ':1', 'On'], [k + ':0', 'Off']], k + ':' + (s[k] === false ? 0 : 1)));
    let h = row('Notifications', p === 'unsupported' ? '<span class="muted">This browser can\'t show them.</span>' : on ? `<span class="vc-on">ON</span> ${btn('TURN OFF', 'ntOff')} ${btn('TEST', 'ntTest')}` : p === 'denied' ? '<span class="muted">Blocked in this browser. Allow them with the icon left of the address bar, then come back.</span>' : btn('TURN ON NOTIFICATIONS', 'ntEnable', '', 'hot'));
    if (on) h += tog('ntUpd', 'New Updates') + tog('ntDaily', 'Daily Reward Reminders <small>(6 pm, only if you haven\'t claimed it)</small>') + tog('ntFriends', 'Friends &amp; Party Invites <small>(while the game is open in the background)</small>');
    if (NT.hosted) {
      h += row('Background Updates', `<span class="muted">${NT.reg ? 'On: with the game closed, new versions download by themselves and notifications still arrive (while your browser is running).' : 'Starting...'}</span>`);
      h += row('Install as an App <small>(it gets its own window and icon, and can check for news by itself about twice a day)</small>', NT.install ? btn('INSTALL POCKET LEAGUE', 'ntInstall', '', 'hot') : `<span class="muted">${NT.installed || matchMedia('(display-mode: standalone)').matches ? 'Installed' : 'Use the browser menu: Install Pocket League (or Add to Home Screen)'}</span>`);
    } else if (NT.copy) {
      h += row('With the Game Closed <small>(a notification when an update comes out. Download on it gets the update in the background, and it goes into your Downloads next time you open the game)</small>', NT.pushOn() ? `<span class="vc-on">ON</span> ${btn('TURN OFF', 'ntPushOff')}` : btn('TURN ON', 'ntPush', '', 'hot') + ' <small class="muted">(this tab goes to a quick setup page and comes back)</small>');
    }
    return h;
  };

  // updates found by js/updater.js (a copy, when it opens)
  if (BL.bus && BL.bus.on) BL.bus.on('update', (st) => { if (st === 'newer' && BL.Update && BL.Update.latest) NT.updateFound(BL.Update.latest); });
})(window.BL);
