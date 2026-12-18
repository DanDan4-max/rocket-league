'use strict';
// Rocket League (fan remake) - events that take turns (2026-12-02, user: "THE EVENTS SHOULD CYCLE"; 2026-12-03: "make it
// so that events shift instead of coming out slowly", "add Winterfest").
// One event at a time, a new one every day (local midnight), going round the list for ever: each puts a mode in the
// spotlight with challenges of its own (Pass XP each) and a title for finishing them all. Dated fests take over the
// slot while they're on: Winterfest (14 December to 4 January) with its own challenges, each giving a winter item, and
// snow falling on the menus.
// Progress counts playlist / online matches (like the weekly challenges); a challenge with a mode counts only that
// mode's matches.
(function (BL) {
  const U = BL.util;
  const EV = BL.Events = { offset: 0 };
  const DAY = 86400000;
  EV.now = () => Date.now() + EV.offset;
  // (tests: EV.fake('2026-12-20') pretends it's that day)
  EV.fake = (d) => { EV.offset = d ? new Date(d + 'T12:00:00').getTime() - Date.now() : 0; };

  EV.LIST = [
    { id: 'kickoff', name: 'Season Kickoff', mode: null, tile: 'competitive', col: '#2f7bff', title: 'KICKOFF CREW', desc: 'The season has started. Play any playlist and score, save and win to earn Pass XP.' },
    { id: 'hoopfest', name: 'Hoop Fest', mode: 'hoops', tile: 'hoops', col: '#ff8a3d', title: 'HOOP FEST MVP', desc: 'Skyline Court is open. Drop the ball through the other team\'s hoop in Hoops.' },
    { id: 'floorbreak', name: 'Floor Breakers', mode: 'dropshot', tile: 'dropshot', col: '#59c9ff', title: 'FLOOR BREAKER', desc: 'Charge the ball, crack the other side\'s panels and put it through a hole in Dropshot.' },
    { id: 'heatwave', name: 'Heat Wave', mode: 'heatseeker', tile: 'heatseeker', col: '#ff5a3d', title: 'HEAT WAVE', desc: 'The ball flies at a goal after every touch. First to seven wins in Heatseeker.' },
    { id: 'funfair', name: 'Funfair Frenzy', mode: 'rumble', tile: 'rumble', col: '#ffd23f', title: 'RING MASTER', desc: 'Rumble at the Funfair, with spikes, grapples, boots and more.' },
    { id: 'whiteout', name: 'Whiteout', mode: 'snowday', tile: 'snowday', col: '#bfe3ff', title: 'WHITEOUT', desc: 'Play hockey in the snow globe in Snow Day.' },
    { id: 'lastcar', name: 'Last Car Standing', mode: 'survival', tile: 'survival', col: '#e5484d', title: 'LAST ONE STANDING', desc: 'Eight cars, three lives and a ring that keeps shrinking. Be the last car left in Survival.' },
  ];
  const push = (it) => { if (!BL.ITEM_BY_ID[it.id]) { BL.ITEMS.push(it); BL.ITEM_BY_ID[it.id] = it; } };
  // the daily events' titles (event items: not in drops, trade-ins or gifts)
  for (const e of EV.LIST) push({ id: 'title_ev_' + e.id, cat: 'title', name: e.name, rarity: 'limited', text: e.title, color: e.col, event: e.id });
  const modeName = (m) => (m && BL.MODES[m] ? BL.MODES[m].name : 'any mode');

  // ---------------------------------------------------------------------------- Winterfest
  // our own winter items (the shapes are the game's own toppers / antennas; Frostbite is the decal that was waiting
  // for it), and a title for each year's
  const W = { fest: 'winter', pass: 'fest', event: 'winterfest' };
  push(Object.assign({ id: 'topper_wfantlers', cat: 'topper', name: 'Frosted Antlers', rarity: 'veryrare', shape: 'antlers', color: '#bfe9ff', glow: true }, W));
  push(Object.assign({ id: 'topper_snowbeanie', cat: 'topper', name: 'Snow Beanie', rarity: 'rare', shape: 'beanie', color: '#2f6fd6' }, W));
  push(Object.assign({ id: 'antenna_icestar', cat: 'antenna', name: 'Ice Star', rarity: 'rare', shape: 'star', color: '#cdefff', glow: true }, W));
  push(Object.assign({ id: 'boost_snowstorm', cat: 'boost', name: 'Snowstorm', rarity: 'veryrare', fx: { colors: ['#ffffff', '#e3f5ff', '#9fd6ff'], shape: 1, size: [0.42, 0.12], life: 0.95, speed: 5, spread: 0.4, rate: 55, grav: 2.2, flame: '#bfe9ff' } }, W));
  const lastYear = Math.max(2026, new Date().getFullYear());
  for (let y = 2026; y <= lastYear; y++) push(Object.assign({ id: 'title_winterfest' + y, cat: 'title', name: 'Winterfest ' + y, rarity: 'limited', text: 'WINTERFEST ' + y, color: '#bfe9ff', glow: true }, W));

  // dated fests: { start(year), end(year) } in local time; they take the event slot while they're on
  EV.FESTS = [
    { id: 'winterfest', name: 'Winterfest', fest: true, tile: 'snowday', col: '#9fd6ff', snow: true,
      start: (y) => new Date(y, 11, 14).getTime(), end: (y) => new Date(y + 1, 0, 4).getTime(),
      desc: 'Snow on the menus and lots of Snow Day. Finish the Winterfest challenges for winter items, then the Winterfest title.',
      challenges: (y) => [
        { stat: 'matches', goal: 3, xp: 1500, name: 'First Snow', desc: 'Play 3 matches in any mode', item: 'antenna_icestar' },
        { stat: 'matches', mode: 'snowday', goal: 2, xp: 1500, name: 'Rink Rat', desc: 'Play 2 Snow Day matches', item: 'decal_frost' },
        { stat: 'wins', goal: 3, xp: 2000, name: 'Warm Hands', desc: 'Win 3 matches in any mode', item: 'topper_snowbeanie' },
        { stat: 'goals', goal: 5, xp: 2000, name: 'Snowballing', desc: 'Score 5 goals in any mode', item: 'boost_snowstorm' },
        { stat: 'saves', goal: 4, xp: 1500, name: 'Ice Wall', desc: 'Make 4 saves in any mode' },
        { stat: 'score', goal: 3000, xp: 2000, name: 'Crowd Warmer', desc: 'Earn 3,000 points in any mode', item: 'topper_wfantlers' },
        { stat: 'wins', mode: 'snowday', goal: 2, xp: 2500, name: 'Puck Master', desc: 'Win 2 Snow Day matches' },
        { stat: 'all', goal: 7, xp: 4000, name: 'Winterfest Champion', desc: 'Finish the other seven Winterfest challenges', item: 'title_winterfest' + y },
      ] },
  ];
  // a fest on at time t: { e, no: year, start, end } or null
  function festAt(t) {
    const y = new Date(t).getFullYear();
    for (const f of EV.FESTS) for (const yy of [y - 1, y]) { const s = f.start(yy), e = f.end(yy); if (t >= s && t < e) return { e: f, no: yy, start: s, end: e }; }
    return null;
  }
  const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  // the event on at time t (a fest, else the day's): { e, no, start, end, key, next, nextStart }
  function at(t) {
    const f = festAt(t);
    if (f) return Object.assign(f, { key: f.e.id + ':' + f.no });
    const s = dayStart(t), k = Math.round((s - new Date(s).getTimezoneOffset() * 60000) / DAY), n = EV.LIST.length;
    return { e: EV.LIST[((k % n) + n) % n], no: k, start: s, end: dayStart(s + DAY * 1.5), key: EV.LIST[((k % n) + n) % n].id + ':' + k };
  }
  EV.current = function (t) {
    const cur = at(t || EV.now()), nx = at(cur.end + 1000);
    return Object.assign(cur, { next: nx.e, nextStart: nx.start });
  };
  // each event's challenges: play, win, score (Survival: knock-outs), a points total, then the lot for its title
  EV.challengesFor = function (e, no) {
    if (e.fest) return e.challenges(no);
    const where = e.mode ? ' in ' + modeName(e.mode) : '';
    const sv = e.mode === 'survival', few = e.mode === 'dropshot' || e.mode === 'hoops';
    return [
      { stat: 'matches', mode: e.mode, goal: 3, xp: 1500, name: 'Warm Up', desc: 'Play 3 matches' + where },
      { stat: 'wins', mode: e.mode, goal: 2, xp: 2000, name: 'Winning Streak', desc: 'Win 2 matches' + where },
      sv ? { stat: 'demos', mode: e.mode, goal: 6, xp: 1500, name: 'Wrecking Crew', desc: 'Knock out 6 cars' + where }
        : { stat: 'goals', mode: e.mode, goal: few ? 3 : 4, xp: 1500, name: 'On Target', desc: 'Score ' + (few ? 3 : 4) + ' goals' + where },
      { stat: 'score', mode: e.mode, goal: 1500, xp: 1500, name: 'Crowd Pleaser', desc: 'Earn 1,500 points' + where },
      { stat: 'all', goal: 4, xp: 3000, name: e.name + ' Champion', desc: 'Finish the other four ' + e.name + ' challenges', item: 'title_ev_' + e.id },
    ];
  };
  // this event's progress in the save (a new event starts at nothing; a fest keeps its own for its whole run)
  EV.state = function () {
    const S = BL.Save, p = S && S.p, cur = EV.current(), n = EV.challengesFor(cur.e, cur.no).length;
    const fresh = () => ({ key: cur.key, prog: new Array(n).fill(0), done: new Array(n).fill(false) });
    if (!p) return fresh();
    p.evs = p.evs || {};
    if (!p.evs[cur.key]) {
      // (keep only the fests' progress and today's: old days go)
      for (const k of Object.keys(p.evs)) if (!EV.FESTS.some((f) => k.startsWith(f.id + ':'))) delete p.evs[k];
      p.evs[cur.key] = fresh();
    }
    return p.evs[cur.key];
  };
  EV.challenges = function () {
    const cur = EV.current(), st = EV.state();
    return EV.challengesFor(cur.e, cur.no).map((c, i) => Object.assign({}, c, { progress: Math.min(c.goal, st.prog[i] || 0), done: !!st.done[i] }));
  };
  // after a playlist / online match: returns the challenges just finished (the caller pays their XP; items are handed
  // out here)
  EV.onMatch = function (game, won, local) {
    const cur = EV.current(), st = EV.state(), S = BL.Save;
    const s = local.stats || {};
    const add = { matches: 1, wins: won ? 1 : 0, goals: s.goals || 0, demos: s.demos || 0, saves: s.saves || 0, score: s.score || 0 };
    const list = EV.challengesFor(cur.e, cur.no), got = [], items = [];
    const give = (id) => { if (id && BL.ITEM_BY_ID[id] && !S.owns(id)) { S.addItem(id); items.push(BL.ITEM_BY_ID[id].name); } };
    list.forEach((c, i) => {
      if (c.stat === 'all' || st.done[i] || (c.mode && game.mode !== c.mode)) return;
      st.prog[i] = Math.min(c.goal, (st.prog[i] || 0) + (add[c.stat] || 0));
      if (st.prog[i] >= c.goal) { st.done[i] = true; got.push(c); give(c.item); }
    });
    const last = list.length - 1, n = list.slice(0, last).filter((c, i) => st.done[i]).length;
    st.prog[last] = n;
    if (n >= last && !st.done[last]) { st.done[last] = true; got.push(list[last]); give(list[last].item); }
    if (items.length) setTimeout(() => BL.Menu && BL.Menu.toast && BL.Menu.toast(cur.e.name + ' reward: ' + items.join(', ')), 1400);
    return got;
  };
  // "3 Days 4 Hours", "5 Hours 20 Minutes"
  EV.left = (ms) => {
    const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / 3600000), m = Math.floor((ms % 3600000) / 60000);
    return d ? d + (d > 1 ? ' Days ' : ' Day ') + h + ' Hours' : h ? h + (h > 1 ? ' Hours ' : ' Hour ') + m + ' Minutes' : m + ' Minutes';
  };

  // ---------------------------------------------------------------------------- snow on the menus (Winterfest)
  // one small canvas behind the menu (no pointer events), only while a menu's showing; Very Low: fewer flakes at 30 fps
  let snowCv = null, snowRaf = 0, flakes = null, lastT = 0, skip = false;
  function snowFrame(t) {
    snowRaf = requestAnimationFrame(snowFrame);
    const cur = EV.current(), on = (!!cur.e.snow || !!(BL.Xmas && BL.Xmas.on())) && !BL.game && !(BL.Save && BL.Save.p && BL.Save.p.settings && BL.Save.p.settings.menuSnow === false);
    if (!on) { if (snowCv) snowCv.style.display = 'none'; return; }
    const potato = !!(BL.App && BL.App.potato);
    if (potato && (skip = !skip)) return;
    if (!snowCv) {
      snowCv = document.createElement('canvas'); snowCv.className = 'menu-snow';
      snowCv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3';
      document.body.appendChild(snowCv);
    }
    snowCv.style.display = '';
    const w = innerWidth, h = innerHeight;
    if (snowCv.width !== w || snowCv.height !== h) { snowCv.width = w; snowCv.height = h; flakes = null; }
    const N = potato ? 40 : 110;
    if (!flakes) { const rnd = U.rng(7); flakes = Array.from({ length: N }, () => ({ x: rnd() * w, y: rnd() * h, r: 0.8 + rnd() * 2.6, v: 18 + rnd() * 40, ph: rnd() * 6.3 })); }
    const dt = Math.min(0.1, (t - (lastT || t)) / 1000); lastT = t;
    const g = snowCv.getContext('2d');
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (const f of flakes) {
      f.y += f.v * dt * (potato ? 2 : 1); f.ph += dt; f.x += Math.sin(f.ph) * 12 * dt;
      if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
      g.globalAlpha = 0.35 + f.r / 5;
      g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
  }
  if (typeof document !== 'undefined' && typeof requestAnimationFrame !== 'undefined' && document.body !== undefined) {
    const start = () => { if (!snowRaf) snowRaf = requestAnimationFrame(snowFrame); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
})(window.BL);
