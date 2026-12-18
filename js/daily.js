'use strict';
// Pocket League - daily rewards (2026-12-12, user: "add a streak and a reward system for streak ... make the streak
// reward you for every day you hop on (permanent feature)" and "make a reward calendar that lasts 20 days and each day
// is a new reward").
//  DAILY STREAK (always on): the first time the game opens on a new day it counts a day in a row (miss a day and it
//    starts again from 1) and gives that day's reward. The rewards go round in weeks of seven, getting bigger each
//    week you keep it up (credits, XP, drops; day 7 is the big one), and long streaks earn titles of their own.
//  WINTER CALENDAR (12 - 31 December): twenty tiles, one for each day, each a different reward, most of them winter
//    items made for it. A tile opens on its day; one you missed can still be opened later while the calendar's on.
// Both live under REWARDS on the main menu, and pop up by themselves the first time the menu shows each day.
(function (BL) {
  const U = BL.util, S = BL.Save;
  const D = BL.Daily = { offset: 0 };
  const DAY = 86400000;
  D.now = () => Date.now() + D.offset;
  // a local date as 'YYYY-MM-DD' (days are the player's own, midnight to midnight)
  const key = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const dayNo = (k) => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
  D.today = () => key(D.now());
  const push = (it) => { if (!BL.ITEM_BY_ID[it.id]) { BL.ITEMS.push(it); BL.ITEM_BY_ID[it.id] = it; } };

  // ---------------------------------------------------------------------------- the streak
  // milestone titles (never in drops, the shop or trades)
  const MILESTONES = [[7, 'title_streak7', 'ON A ROLL', '#ffb347'], [30, 'title_streak30', 'DEDICATED', '#ff7a1f'], [100, 'title_streak100', 'UNSTOPPABLE', '#ff3d6e'], [365, 'title_streak365', 'EVERY SINGLE DAY', '#ffd23f']];
  for (const [n, id, text, color] of MILESTONES) push({ id, cat: 'title', name: text.charAt(0) + text.slice(1).toLowerCase() + ' (' + n + '-day streak)', rarity: 'limited', text, color, glow: n >= 30, event: 'streak', streak: n });
  D.MILESTONES = MILESTONES;
  // a week of rewards; each full week kept up makes the credits and XP a quarter bigger (up to double), and every
  // fourth week's day 7 is a Deluxe drop
  const WEEK = [{ type: 'credits', n: 100 }, { type: 'xp', n: 1000 }, { type: 'credits', n: 150 }, { type: 'drop', rarity: 'uncommon' }, { type: 'credits', n: 200 }, { type: 'xp', n: 2000 }, { type: 'drop', rarity: 'rare', plus: 250 }];
  D.rewardFor = function (streak) {
    const w = Math.floor((streak - 1) / 7), d = (streak - 1) % 7, k = 1 + 0.25 * Math.min(4, w), r = Object.assign({}, WEEK[d]);
    if (r.n) r.n = Math.round((r.n * k) / 10) * 10;
    if (r.plus) r.plus = Math.round((r.plus * k) / 10) * 10;
    if (d === 6 && w % 4 === 3) r.rarity = 'veryrare';
    const ms = MILESTONES.find((m) => m[0] === streak);
    if (ms) r.title = ms[1];
    return r;
  };
  const st = () => { const p = S.p; return p.daily || (p.daily = { last: '', streak: 0, best: 0, days: 0, claimed: '' }); };
  D.state = st;
  // the first look each day: count it. Returns what happened: { streak, was, lost }
  D.roll = function () {
    const s = st(), t = D.today();
    if (s.last === t) return null;
    const was = s.streak || 0, gap = s.last ? dayNo(t) - dayNo(s.last) : 0;
    s.streak = gap === 1 ? was + 1 : 1;
    s.best = Math.max(s.best || 0, s.streak);
    s.days = (s.days || 0) + 1;
    s.last = t;
    s.lost = gap > 1 && was > 1 ? was : 0;
    S.save();
    return { streak: s.streak, lost: s.lost };
  };
  D.canClaim = () => { const s = st(); return s.last === D.today() && s.claimed !== D.today(); };
  // hand out a reward: { type: credits | xp | drop | item, n, rarity, id, plus, title }
  function grant(r) {
    if (r.type === 'credits') S.p.credits += r.n;
    if (r.type === 'xp') S.addXP(r.n);
    if (r.type === 'drop') S.awardDrop(r.rarity);
    if (r.type === 'item' && !S.owns(r.id)) S.addItem(r.id, r.paint || null, null, true);
    if (r.plus) S.p.credits += r.plus;
    if (r.title && !S.owns(r.title)) S.addItem(r.title, null, null, true);
    if (r.items) for (const id of r.items) if (!S.owns(id)) S.addItem(id, null, null, true);
    S.save();
  }
  D.claim = function () {
    if (!D.canClaim()) return null;
    const s = st(), r = D.rewardFor(s.streak);
    s.claimed = D.today();
    grant(r);
    if (BL.Notify) BL.Notify.dailyDone();
    if (BL.bus) BL.bus.emit('daily');
    return r;
  };

  // ---------------------------------------------------------------------------- the calendar
  // Twenty days from 12 December (to New Year's Eve). The items are original winter ones built from the game's own
  // shapes; each year's calendar has its own set.
  const CAL_DAYS = 20;
  const calStart = (y) => new Date(y, 11, 12).getTime();
  D.calFor = (t) => { const y = new Date(t).getFullYear(); const s = calStart(y); return t >= s && t < s + CAL_DAYS * DAY + 3 * DAY ? { year: y, start: s } : null; };
  const lastYear = Math.max(2026, new Date().getFullYear());
  const CAL = {};
  for (let y = 2026; y <= lastYear; y++) {
    const C = { cal: y };
    const it = (id, o) => { push(Object.assign({ id: id + y, event: 'calendar' }, C, o)); return id + y; };
    const ids = {
      beanie: it('topper_cal_holly', { cat: 'topper', name: 'Holly Beanie', rarity: 'rare', shape: 'beanie', color: '#d42b2b' }),
      bauble: it('antenna_cal_bauble', { cat: 'antenna', name: 'Bauble', rarity: 'rare', shape: 'orb', color: '#e53935', glow: true }),
      mint: it('boost_cal_peppermint', { cat: 'boost', name: 'Peppermint', rarity: 'veryrare', fx: { colors: ['#ffffff', '#ff4d5e', '#ffffff', '#e8202f'], shape: 1, size: [0.4, 0.1], life: 0.7, speed: 6, spread: 0.32, rate: 60, grav: 0.6, flame: '#ff6b78' } }),
      tinsel: it('trail_cal_tinsel', { cat: 'trail', name: 'Tinsel', rarity: 'veryrare', tr: { col: '#ffd23f', w: 0.19, life: 0.75, p: { s: 'twinkle', c: ['#fff6cf', '#e8b400'], size: [0.34, 0.06], life: 0.55, n: 2, back: 0.25, grav: 0.4 } } }),
      antlers: it('topper_cal_reindeer', { cat: 'topper', name: 'Reindeer Antlers', rarity: 'veryrare', shape: 'antlers', color: '#8d5a2b' }),
      star: it('antenna_cal_treestar', { cat: 'antenna', name: 'Tree Star', rarity: 'veryrare', shape: 'star', color: '#ffd23f', glow: true }),
      snowed: it('title_cal_snowedin', { cat: 'title', name: 'Snowed In', rarity: 'limited', text: 'SNOWED IN', color: '#cfeeff' }),
      ginger: it('boost_cal_gingerbread', { cat: 'boost', name: 'Gingerbread', rarity: 'veryrare', fx: { colors: ['#c47a3a', '#8a4b1c', '#fff4e0'], shape: 1, size: [0.36, 0.1], life: 0.75, speed: 5, spread: 0.36, rate: 50, grav: 2, flame: '#e0a060' } }),
      aurora: it('trail_cal_aurora', { cat: 'trail', name: 'Northern Lights', rarity: 'import', tr: { col: '#5dffb0', w: 0.22, life: 0.9, p: { s: 'twinkle', c: ['#d6fff0', '#9a6bff'], size: [0.38, 0.06], life: 0.7, n: 2, back: 0.2, up: 0.5 } } }),
      crown: it('topper_cal_frostcrown', { cat: 'topper', name: 'Frost Crown', rarity: 'import', shape: 'crown', color: '#bfe9ff', glow: true }),
      title: it('title_cal', { cat: 'title', name: 'Winter Calendar ' + y, rarity: 'limited', text: 'WINTER CALENDAR ' + y, color: '#ffd23f', glow: true }),
    };
    CAL[y] = [
      { type: 'credits', n: 300 }, { type: 'item', id: ids.beanie }, { type: 'xp', n: 1500 }, { type: 'item', id: ids.bauble }, { type: 'drop', rarity: 'uncommon' },
      { type: 'item', id: ids.mint }, { type: 'credits', n: 400 }, { type: 'item', id: ids.tinsel }, { type: 'drop', rarity: 'rare' }, { type: 'item', id: ids.antlers },
      { type: 'xp', n: 2500 }, { type: 'item', id: ids.star }, { type: 'credits', n: 500 }, { type: 'item', id: ids.snowed }, { type: 'drop', rarity: 'veryrare' },
      { type: 'item', id: ids.ginger }, { type: 'credits', n: 600 }, { type: 'item', id: ids.aurora }, { type: 'item', id: ids.crown }, { type: 'item', id: ids.title, plus: 1000, drop: 'import' },
    ];
    CAL[y].forEach((r, i) => { if (r.type === 'item') BL.ITEM_BY_ID[r.id].calDay = i + 1; });
  }
  D.CAL = CAL;
  const cst = (y) => { const p = S.p; p.cal = p.cal || {}; return p.cal[y] || (p.cal[y] = { got: [] }); };
  // the calendar on now: { year, start, open (tiles open so far, 0-20), list, got, ended }
  D.cal = function () {
    const c = D.calFor(D.now());
    if (!c || !CAL[c.year]) return null;
    const open = Math.min(CAL_DAYS, dayNo(D.today()) - dayNo(key(c.start)) + 1);
    return { year: c.year, start: c.start, open, list: CAL[c.year], got: cst(c.year).got, ended: open >= CAL_DAYS && dayNo(D.today()) - dayNo(key(c.start)) >= CAL_DAYS, endsIn: c.start + CAL_DAYS * DAY - D.now() };
  };
  D.calClaimable = () => { const c = D.cal(); return c && !c.ended ? c.list.map((r, i) => i).filter((i) => i < c.open && c.got.indexOf(i) < 0) : []; };
  D.calClaim = function (i) {
    const c = D.cal();
    if (!c || c.ended || !(i >= 0 && i < c.open) || c.got.indexOf(i) >= 0) return null;
    const r = c.list[i];
    c.got.push(i);
    grant(r);
    if (r.drop) S.awardDrop(r.drop);
    if (BL.bus) BL.bus.emit('daily');
    return r;
  };
  D.pending = () => (D.canClaim() ? 1 : 0) + D.calClaimable().length;

  // ---------------------------------------------------------------------------- menus
  const M = BL.Menu, X = M._x, esc = X.esc, R = (r) => BL.RARITIES[r] || BL.RARITIES.common;
  const btn = (label, act, arg, cls) => `<button class="rl-btn ${cls || ''}" data-act="${act}" data-arg="${esc(arg || '')}">${label}</button>`;
  const FLAME = (s) => `<svg class="dy-flame" viewBox="0 0 24 24" width="${s}" height="${s}"><path d="M12 2c1 4-3 5.5-3 9.5a3 3 0 0 0 6 0c0-1.5-.6-2.4-1.2-3.4C16.6 9.5 19 12.2 19 15.5A7 7 0 0 1 5 15.5C5 9.8 10.4 7.2 12 2z" fill="currentColor"/></svg>`;
  const GIFT = `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 9h18v4H3zM4.5 13h15v8h-15z" fill="currentColor" opacity=".9"/><path d="M11 9h2v12h-2z" fill="#0b1630"/><path d="M12 9c-3-4-7-2-5 0zM12 9c3-4 7-2 5 0z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
  // a reward as a card
  function card(r, cls) {
    if (r.type === 'xp') return `<div class="pr ${cls || ''}"><div class="pr-ico dy-xp">XP</div><b>${r.n.toLocaleString()}</b><small>XP</small></div>`;
    if (r.type === 'item') return X.rewardCard({ type: 'item', id: r.id }, { cls: cls || '' });
    return X.rewardCard({ type: r.type, n: r.n, rarity: r.rarity }, { cls: cls || '' });
  }
  const what = (r) => r.type === 'credits' ? r.n + ' credits' : r.type === 'xp' ? r.n.toLocaleString() + ' XP' : r.type === 'drop' ? BL.Save.dropName(r.rarity) : (BL.ITEM_BY_ID[r.id] || {}).name;
  const plusText = (r) => [r.plus ? '+' + r.plus + ' credits' : '', r.title ? '+ the ' + BL.ITEM_BY_ID[r.title].text + ' title' : '', r.drop ? '+ ' + BL.Save.dropName(r.drop) : ''].filter(Boolean).join(' ');

  // the week strip: the seven days of the current week of the streak
  function weekStrip(s) {
    const w0 = Math.floor((Math.max(1, s.streak) - 1) / 7) * 7, today = s.streak, claimed = s.claimed === D.today();
    let h = '';
    for (let n = w0 + 1; n <= w0 + 7; n++) {
      const r = D.rewardFor(n), cls = n < today || (n === today && claimed) ? 'got' : n === today ? 'now' : 'soon';
      h += `<div class="dy-day ${cls}"><small>DAY ${n}</small>${card(r, 'sm')}${r.plus ? `<em>+${r.plus}</em>` : ''}${cls === 'got' ? '<i class="dy-tick">✓</i>' : ''}</div>`;
    }
    return h;
  }
  function streakTab() {
    const s = st(), next = MILESTONES.find((m) => m[0] > s.streak);
    return `<div class="dy-streak">
        <div class="dy-head"><div class="dy-big">${FLAME(54)}<b>${s.streak}</b></div><div><h2>${s.streak === 1 ? '1 DAY' : s.streak + ' DAYS'} IN A ROW</h2>
          <p class="muted">Open the game every day for a reward. The rewards grow each week you keep it going; miss a day and it starts again from day 1.</p>
          <p class="dy-stats">Best ${s.best || s.streak} days &bull; ${s.days || 0} days played${next ? ` &bull; ${next[0] - s.streak} more for the <b style="color:${next[3]}">${next[2]}</b> title` : ''}</p></div></div>
        <div class="dy-week">${weekStrip(s)}</div>
        <div class="row end">${D.canClaim() ? btn('CLAIM DAY ' + s.streak, 'dyClaim', '', 'hot') : `<span class="muted">Come back tomorrow for day ${s.streak + 1}</span>`}</div>
      </div>`;
  }
  function calTab() {
    const c = D.cal();
    if (!c) return '<p class="muted">The Winter Calendar opens on 12 December.</p>';
    const tiles = c.list.map((r, i) => {
      const got = c.got.indexOf(i) >= 0, open = i < c.open && !c.ended, today = i === c.open - 1;
      const cls = got ? 'got' : open ? (today ? 'now' : 'missed') : 'shut';
      const date = new Date(c.start + i * DAY).getDate();
      return `<button class="dc-tile ${cls}" ${open && !got ? `data-act="dcClaim" data-arg="${i}"` : 'disabled'}><span class="dc-n">${i + 1}</span><small>DEC ${date}</small>
        ${got || open ? card(r, 'sm') : `<div class="dc-shut">${GIFT}</div>`}${got ? '<i class="dy-tick">✓</i>' : open ? `<b class="dc-open">${today ? 'OPEN' : 'OPEN (MISSED)'}</b>` : ''}</button>`;
    }).join('');
    const left = c.ended ? 'ENDED' : Math.max(1, Math.ceil(c.endsIn / DAY)) + ' DAYS LEFT';
    return `<div class="dc-wrap"><div class="dc-top"><h2>WINTER CALENDAR ${c.year}</h2><span class="dc-left">${left} &bull; ${c.got.length} / ${c.list.length} OPENED</span></div>
        <p class="muted">A new tile opens every day from 12 to 31 December. Missed one? You can still open it while the calendar runs.</p>
        <div class="dc-grid">${tiles}</div></div>`;
  }
  X.SCREENS.rewards = () => {
    const c = D.cal(), tab = M.dyTab === 'cal' && c ? 'cal' : M.dyTab === 'streak' || !c ? 'streak' : (D.canClaim() || !D.calClaimable().length ? 'streak' : 'cal');
    const dot = (n) => (n ? `<em class="hot">${n}</em>` : '');
    return `<div class="dy-screen"><div class="c2-tabs tabs"><button class="c2-tab ${tab === 'streak' ? 'on' : ''}" data-act="dyTab" data-arg="streak">${FLAME(16)} DAILY STREAK ${dot(D.canClaim() ? 1 : 0)}</button>${c ? `<button class="c2-tab ${tab === 'cal' ? 'on' : ''}" data-act="dyTab" data-arg="cal">WINTER CALENDAR ${dot(D.calClaimable().length)}</button>` : ''}</div>
      <div class="dy-body">${tab === 'cal' ? calTab() : streakTab()}</div></div>`;
  };
  X.ACT.dyTab = (t) => { M.dyTab = t; M.render(); };
  X.ACT.dyClaim = () => {
    const r = D.claim();
    if (!r) return;
    BL.Audio.play('padBig', 0.6);
    M.toast('Day ' + st().streak + ': ' + what(r) + (plusText(r) ? ' ' + plusText(r) : ''));
    M.closeOverlay(); M.render(); after();
    if (BL.Notify) BL.Notify.offer();
  };
  X.ACT.dcClaim = (i) => {
    const r = D.calClaim(+i);
    if (!r) return;
    BL.Audio.play('padBig', 0.6);
    M.toast('Winter Calendar day ' + (+i + 1) + ': ' + what(r) + (plusText(r) ? ' ' + plusText(r) : ''));
    M.render();
  };
  // the main menu's REWARDS item and news card
  D.menuItem = (item) => item(FLAME(18) + ' REWARDS', 'go', 'rewards', D.pending() ? `<em class="hot">${D.pending()}</em>` : `<em class="dy-em">${st().streak || 0}</em>`);
  D.card = function () {
    const s = st(), c = D.cal(), n = D.calClaimable().length;
    return `<div class="nw-card nw-dy" data-act="go" data-arg="rewards"><div class="nw-art"><i>${FLAME(64)}</i><b>${s.streak || 0}-DAY STREAK</b><span>${D.canClaim() ? "TODAY'S REWARD IS READY" : c && n ? n + ' CALENDAR TILE' + (n > 1 ? 'S' : '') + ' TO OPEN' : 'BEST ' + (s.best || 0) + ' DAYS'}</span></div>
      <div class="nw-sub"><b>${c ? 'WINTER CALENDAR ' + c.got.length + ' / 20' : 'DAILY REWARDS'}</b><div class="nw-bar"><i style="width:${c ? Math.round((c.got.length / 20) * 100) : Math.round((((s.streak || 1) - 1) % 7 + 1) / 7 * 100)}%"></i></div></div></div>`;
  };

  // the pop-up, the first time the main menu shows each day (and again later if today's is still waiting)
  function popup() {
    const s = st(), r = D.rewardFor(s.streak);
    const lost = s.lost ? `<p class="dy-lost">Your ${s.lost}-day streak ended. A new one starts today!</p>` : '';
    M.openOverlay(`<div class="dlg rl-dlg dy-pop"><div class="dy-pophead">${FLAME(46)}<div><h2>DAY ${s.streak}</h2><small>${s.streak > 1 ? s.streak + ' DAYS IN A ROW' : 'DAILY STREAK'}</small></div></div>${lost}
      <div class="dy-week">${weekStrip(s)}</div>
      <p class="muted">Today: <b>${esc(what(r))}</b>${plusText(r) ? ' ' + esc(plusText(r)) : ''}. Come back tomorrow for day ${s.streak + 1}${D.rewardFor(s.streak + 1).type === 'drop' ? ' (a drop!)' : ''}.</p>
      <div class="row end">${btn('CLAIM', 'dyClaim', '', 'hot')}</div></div>`, 'dy-ov');
    s.popped = D.today(); S.save();
  }
  // after the streak: the calendar's tile for today, if it's waiting
  function after() {
    if (D.calClaimable().length && !BL.game && M.screen === 'main' && st().calPopped !== D.today()) {
      st().calPopped = D.today(); S.save();
      setTimeout(() => { M.dyTab = 'cal'; M.show('rewards'); }, 450);
    }
  }
  D.check = function () {
    if (!S.p || BL.game || M.screen !== 'main' || document.querySelector('.overlay:not(.hidden) .dlg')) return;
    D.roll();
    if (D.canClaim() && st().popped !== D.today()) {
      popup();
      // (the game left open in the background over midnight)
      if (BL.Notify && BL.Notify.away()) BL.Notify.show('ntDaily', 'Day ' + st().streak + ' reward is ready', 'Your daily streak reward is waiting in Pocket League.', { tag: 'pl-daily' });
    }
    else if (!D.canClaim()) after();
  };
  const after0 = X.AFTER.main;
  X.AFTER.main = function () { if (after0) after0.apply(this, arguments); setTimeout(() => D.check(), 900); };
  // a day that turns over with the game open
  setInterval(() => { if (S.p && st().last && st().last !== D.today() && M.screen === 'main' && !BL.game) D.check(); }, 60000);
})(window.BL);
