'use strict';
// Rocket League (fan remake) - profile, inventory, progression (localStorage)
(function (BL) {
  const U = BL.util;
  const KEY = 'boostleague_profile_v1';
  const S = BL.Save = { p: null };
  // where progress is kept: localStorage, or in the CrazyGames copy the SDK's Data module when it's there (js/cgsdk.js)
  const store = S.store = () => (BL.CGSDK && BL.CGSDK.store) || localStorage;

  const SLOTS = ['body', 'decal', 'finish', 'wheels', 'wheeldecal', 'boost', 'trail', 'topper', 'antenna', 'explosion', 'anthem', 'title'];
  S.SLOTS = SLOTS;

  function defaultSettings() {
    return {
      // (Medium to start, the owner's call 2026-11-29; Auto and Very Low are still in Settings > Video)
      quality: 'medium', vsync: true, resScale: 1, showFps: false,
      fov: 110, camDist: 2.7, camHeight: 1.05, camStiff: 0.45, camAngle: 4, camTrans: 1.2, shake: true, ballCam: true,
      master: 0.8, sfx: 0.9, music: 0.45, engine: 0.55, touch: 'auto', invertPitch: false,
      deadzone: 0.15, steerSens: 1, vibration: true,
    };
  }

  function defaultProfile() {
    const p = {
      v: 1, name: 'Player' + U.randInt(100, 999), level: 1, xp: 0, credits: 500, created: Date.now(),
      mmr: { duel: 400, doubles: 400, standard: 400, heatseeker: 400, rumble: 400, snowday: 400, hoops: 400, dropshot: 400 },
      stats: { matches: 0, wins: 0, goals: 0, assists: 0, saves: 0, shots: 0, mvps: 0, demos: 0, aerialGoals: 0, score: 0, epicSaves: 0 },
      inventory: [], drops: [], loadout: {}, colors: { blue: 0, orange: 0, accent: '#f5f5f5' },
      settings: defaultSettings(), shopBought: {}, seen: {},
      pass: defaultPass(), challenges: { day: '', list: [] },
    };
    for (const it of BL.ITEMS) {
      if (it.def) {
        const e = makeEntry(it.id, null, null);
        e.isNew = false;
        p.inventory.push(e);
        if (!p.loadout[it.cat] || it.start) p.loadout[it.cat] = e.uid;
      }
    }
    // one welcome drop; everything else has to be earned
    p.drops.push({ uid: U.uid(), rarity: 'rare', t: Date.now() });
    return p;
  }

  function defaultPass() { return { season: BL.PASS.season, xp: 0, tier: 0, premium: false, claimedFree: {}, claimedPrem: {} }; }

  function makeEntry(itemId, paint, cert) {
    return { uid: U.uid(), id: itemId, paint: paint || null, cert: cert || null, certN: 0, isNew: true, t: Date.now() };
  }

  S.load = function () {
    let p = null;
    try {
      const raw = store().getItem(KEY);
      if (raw) p = JSON.parse(raw);
    } catch (e) { p = null; }
    if (!p || !p.inventory) { p = defaultProfile(); p.release = BL.RELEASE && BL.RELEASE.id; }
    // The official release: a profile from before it starts over, once. Kept: the name, settings, friends, blocks,
    // club, friend code and owner code. Everything earned (level, items, credits, passes, ranks, stats) goes; anyone
    // who had played gets the Beta Tester title.
    if (BL.RELEASE && p.release !== BL.RELEASE.id) {
      const played = (p.stats && p.stats.matches > 0) || (p.level || 1) > 1, fresh = defaultProfile();
      for (const k of ['name', 'settings', 'friendCode', 'friends', 'friendReqs', 'blocked', 'club', 'ownerCode', 'nameChangedAt']) if (p[k] !== undefined) fresh[k] = p[k];
      fresh.release = BL.RELEASE.id; fresh.wiped = { at: Date.now(), was: { level: p.level || 1, matches: (p.stats && p.stats.matches) || 0 } };
      p = fresh;
      if (played && BL.ITEM_BY_ID.title_beta) { const e = makeEntry('title_beta'); p.inventory.push(e); p.loadout.title = e.uid; }
      try { store().setItem(KEY, JSON.stringify(p)); } catch (e) { /* storage off */ }
    }
    // migrate / repair
    if (BL.NameFilter && BL.NameFilter.bad(p.name)) p.name = 'Player' + U.randInt(100, 999);
    // the owner's name is theirs alone (js/owner.js)
    if (BL.Owner && BL.Owner.reserved(p.name) && !BL.Owner.codeOk(p.ownerCode)) p.name = 'Player' + U.randInt(100, 999);
    p.settings = Object.assign(defaultSettings(), p.settings || {});
    // (once: a profile still on the old default, Auto, moves to the new one, Medium; picking Auto again sticks)
    if ((p.migQuality || 0) < 1) { if (p.settings.quality === 'auto') { p.settings.quality = 'medium'; delete p.settings.autoTier; } p.migQuality = 1; }
    // (the CrazyGames copy on a phone or tablet: a new player starts on Auto, which picks Low or Very Low there and
    // lowers the resolution if it lags; Medium is too much for most phones)
    // (the itch.io copy has no SDK to ask: the browser's own answer)
    if (BL.CG && !p.migMobile) {
      p.migMobile = 1;
      const mob = BL.CGSDK ? BL.CGSDK.mobile() : /Android|iPhone|iPad|Mobile/.test(navigator.userAgent || '') || (navigator.maxTouchPoints > 1 && !(window.matchMedia && matchMedia('(pointer: fine)').matches));
      if (mob && !(p.stats && p.stats.matches > 0)) p.settings.quality = 'auto';
    }
    p.mmr = Object.assign({ duel: 400, doubles: 400, standard: 400, heatseeker: 400, rumble: 400, snowday: 400, hoops: 400, dropshot: 400 }, p.mmr || {});
    p.stats = Object.assign(defaultProfile().stats, p.stats || {});
    p.colors = Object.assign({ blue: 0, orange: 0, accent: '#f5f5f5' }, p.colors || {});
    if (!p.pass || p.pass.season !== BL.PASS.season) p.pass = defaultPass();
    p.challenges = p.challenges || { day: '', list: [] };
    p.inventory = p.inventory.filter((e) => BL.ITEM_BY_ID[e.id]);
    // every song used to be handed to everyone: now only the three starting ones are, the rest are earned in music
    // events. Taken back once; a song you already earned after this stays
    let songGone = false;
    if ((p.migSongs || 0) < 1) {
      p.migSongs = 1;
      p.inventory = p.inventory.filter((e) => { const d = BL.ITEM_BY_ID[e.id]; if (!(d.cat === 'anthem' && d.event)) return true; if (p.loadout.anthem === e.uid) songGone = true; return false; });
    }
    for (const it of BL.ITEMS) {
      if (it.def && !p.inventory.some((e) => e.id === it.id)) { const e = makeEntry(it.id); e.isNew = false; p.inventory.push(e); }
    }
    for (const slot of SLOTS) {
      if (!p.loadout[slot] || !p.inventory.some((e) => e.uid === p.loadout[slot])) {
        const def = p.inventory.find((e) => BL.ITEM_BY_ID[e.id].cat === slot && BL.ITEM_BY_ID[e.id].def);
        if (def) p.loadout[slot] = def.uid;
      }
    }
    if (songGone && BL.Anthems) { const e = p.inventory.find((x) => x.id === 'anthem_' + BL.Anthems.DEFAULT); if (e) p.loadout.anthem = e.uid; }
    // rank titles you'd already earned before they were rank rewards
    setTimeout(() => { if (S.p === p) S.rankRewards(); }, 0);
    if ((p.mig3d || 0) < 2) {
      p.mig3d = 2;
      const cur = p.inventory.find((e) => e.uid === p.loadout.body);
      const hatch = p.inventory.find((e) => e.id === 'body_hatch');
      if (hatch && (!cur || BL.ITEM_BY_ID[cur.id].def)) p.loadout.body = hatch.uid;
    }
    // everyone gets the basic player anthem once (they can pick another or None in the garage)
    if ((p.migAnthem || 0) < 1) {
      p.migAnthem = 1;
      const want = BL.Anthems ? 'anthem_' + BL.Anthems.DEFAULT : null;
      const e = p.inventory.find((x) => x.id === want) || p.inventory.find((x) => BL.ITEM_BY_ID[x.id] && BL.ITEM_BY_ID[x.id].cat === 'anthem' && x.id !== 'anthem_none');
      if (e) p.loadout.anthem = e.uid;
    }
    // build 1793670482 handed the new 3D goal explosions (and Dueling Dragons) to everyone; they're earned like any
    // other item, so that batch is taken back (all added in the same moment, so an earned copy stays). If one was
    // equipped, the default goes back on.
    if (p.migBoom === 1) {
      const ids = ['explosion_dragons', 'explosion_kraken', 'explosion_ufo', 'explosion_volcano', 'explosion_goldrush', 'explosion_crystal', 'explosion_disco'];
      // (the gift's moment: when the six brand-new ones arrived)
      const fresh = p.inventory.filter((e) => ids.indexOf(e.id) > 0), T = fresh.length ? Math.min(...fresh.map((e) => e.t || 0)) : 0;
      if (T) p.inventory = p.inventory.filter((e) => ids.indexOf(e.id) < 0 || Math.abs((e.t || 0) - T) > 3000);
      if (!p.inventory.some((e) => e.uid === p.loadout.explosion)) {
        const def = p.inventory.find((e) => BL.ITEM_BY_ID[e.id].cat === 'explosion' && BL.ITEM_BY_ID[e.id].def);
        if (def) p.loadout.explosion = def.uid;
      }
    }
    p.migBoom = 2;
    // the original lofted Striker is the starter again; only swaps out free default bodies
    if ((p.mig3d || 0) < 3) {
      p.mig3d = 3;
      const cur = p.inventory.find((e) => e.uid === p.loadout.body);
      const striker = p.inventory.find((e) => e.id === 'body_striker');
      if (striker && (!cur || BL.ITEM_BY_ID[cur.id].def)) p.loadout.body = striker.uid;
    }
    // the CrazyGames copy: Bolt (an AI-made car, js/assets.js) is the free starter; anyone still on a free default car
    // moves to it once; a car you earned or bought stays on
    if (BL.CG && (p.migBolt || 0) < 1) {
      p.migBolt = 1;
      const cur = p.inventory.find((e) => e.uid === p.loadout.body), bolt = p.inventory.find((e) => e.id === 'body_custom_bolt');
      if (bolt && (!cur || BL.ITEM_BY_ID[cur.id].def)) p.loadout.body = bolt.uid;
    }
    // this season's cars only (BL.SEASON_BODIES): an off-season body stays in the inventory, hidden,
    // and the first in-season one (the Octane) is equipped instead
    const body = p.inventory.find((e) => e.uid === p.loadout.body);
    if (!body || !BL.inSeason(BL.ITEM_BY_ID[body.id])) {
      const e = p.inventory.find((x) => BL.ITEM_BY_ID[x.id].cat === 'body' && BL.inSeason(BL.ITEM_BY_ID[x.id]));
      if (e) p.loadout.body = e.uid;
    }
    S.p = p;
    S.save();
    return p;
  };

  // (a save that doesn't fit used to be dropped without a word, so the next time the game opened it went back to an
  // older save. Now a full storage makes room, the daily backup copy first and then the oldest match history, and
  // tries again; if it still can't, it says so once)
  let saveWarned = false;
  S.save = function () {
    let json;
    try { json = JSON.stringify(S.p); } catch (e) { return false; }
    try { store().setItem(KEY, json); return true; } catch (e) { /* storage full or blocked */ }
    try { localStorage.removeItem('boostleague_snapshot_v1'); localStorage.removeItem('rl_cmaps'); store().setItem(KEY, json); return true; } catch (e) { /* still full */ }
    try { if (S.p.history && S.p.history.length > 10) S.p.history.length = 10; store().setItem(KEY, JSON.stringify(S.p)); return true; } catch (e) { /* still full */ }
    if (!saveWarned && BL.Menu && BL.Menu.toast) { saveWarned = true; setTimeout(() => BL.Menu.toast("Your browser's storage is full, so progress can't be saved. Make an account (Settings > Account) or save a backup file"), 500); }
    return false;
  };

  S.reset = function () { S.p = defaultProfile(); S.save(); };

  S.itemDef = (id) => BL.ITEM_BY_ID[id];
  S.entry = (uid) => S.p.inventory.find((e) => e.uid === uid);
  S.isEquipped = (uid) => SLOTS.some((s) => S.p.loadout[s] === uid);

  // Identical items (same item, paint and certification) stack: the inventory still holds every copy, the menus show
  // one card with a count. The copy on show is the equipped one, if any.
  const sameKey = (e) => e.id + '|' + (e.paint || '') + '|' + (e.cert || '');
  S.stacks = function (list) {
    const by = new Map();
    for (const e of list) {
      const k = sameKey(e);
      let st = by.get(k);
      if (!st) by.set(k, st = { top: e, entries: [], isNew: false });
      st.entries.push(e);
      if (e.isNew) st.isNew = true;
      if (S.isEquipped(e.uid)) st.top = e;
    }
    return Array.from(by.values());
  };
  S.copies = (e) => { const k = sameKey(e); return S.p.inventory.filter((x) => sameKey(x) === k); };
  // what can go into a trade-in: not defaults, event songs or rank rewards, and not what you're wearing
  S.TRADE_TIERS = ['common', 'uncommon', 'rare', 'veryrare', 'import', 'exotic', 'blackmarket'];
  S.canTrade = (e) => { const d = BL.ITEM_BY_ID[e.id]; return !!d && !d.def && !d.event && d.rank == null && BL.inSeason(d) && S.TRADE_TIERS.indexOf(d.rarity) >= 0 && !S.isEquipped(e.uid); };
  // what can go to a friend (a gift or a trade, js/trade.js): the same, and Limited items too
  S.canGift = (e) => { const d = BL.ITEM_BY_ID[e.id]; return !!d && !d.def && !d.event && d.rank == null && BL.inSeason(d) && (S.TRADE_TIERS.indexOf(d.rarity) >= 0 || d.rarity === 'limited') && !S.isEquipped(e.uid); };
  // Black Market is the top: five of those trade for another one
  S.tradeTo = (rar) => S.TRADE_TIERS[Math.min(S.TRADE_TIERS.length - 1, S.TRADE_TIERS.indexOf(rar) + 1)];
  // the duplicates of a quality: every tradeable copy past the first (the one you're wearing counts as the first)
  S.spares = function (rar) {
    const out = [];
    for (const st of S.stacks(S.p.inventory.filter((e) => BL.ITEM_BY_ID[e.id].rarity === rar))) {
      const free = st.entries.filter(S.canTrade);
      out.push(...(st.entries.length > free.length ? free : free.slice(1)));
    }
    return out;
  };

  S.addItem = function (itemId, paint, cert, noSave) {
    const e = makeEntry(itemId, paint, cert);
    S.p.inventory.push(e);
    if (!noSave) S.save();
    return e;
  };

  S.removeItems = function (uids) {
    S.p.inventory = S.p.inventory.filter((e) => uids.indexOf(e.uid) < 0 || S.isEquipped(e.uid) || BL.ITEM_BY_ID[e.id].def);
    S.save();
  };

  // a car's own decal (decal.body) only goes on that car
  S.decalFits = (decalId, bodyId) => { const d = BL.ITEM_BY_ID[decalId]; return !!d && (!d.body || d.body === bodyId); };
  S.equip = function (uid) {
    const e = S.entry(uid);
    if (!e) return;
    const def = BL.ITEM_BY_ID[e.id];
    // switching cars: each car remembers the decal it had, and a car decal comes off a car it isn't made for
    if (def.cat === 'body') {
      const p = S.p, cur = S.entry(p.loadout.body), dec = S.entry(p.loadout.decal), mem = p.carDecal || (p.carDecal = {});
      if (cur) mem[cur.id] = p.loadout.decal || null;
      const want = S.entry(mem[e.id]);
      if (want && S.decalFits(want.id, e.id)) p.loadout.decal = want.uid;
      else if (dec && !S.decalFits(dec.id, e.id)) { const none = p.inventory.find((x) => x.id === 'decal_none'); if (none) p.loadout.decal = none.uid; }
    }
    S.p.loadout[def.cat] = uid;
    e.isNew = false;
    S.save();
  };

  // Loadout -> plain data used to build models (also sent over network)
  S.resolveLoadout = function (p) {
    p = p || S.p;
    const out = {};
    for (const slot of SLOTS) {
      const e = p.inventory.find((x) => x.uid === p.loadout[slot]);
      out[slot] = e ? { id: e.id, paint: e.paint, cert: e.cert } : null;
    }
    out.blue = BL.TEAM_COLORS[0][p.colors.blue] || BL.TEAM_COLORS[0][0];
    out.orange = BL.TEAM_COLORS[1][p.colors.orange] || BL.TEAM_COLORS[1][0];
    out.accent = p.colors.accent;
    return out;
  };

  // ---------- the computer players' cars ----------
  // (2026-12-16, the owner: "make cars styled based on like 10000 random presets that the bot can use") Ten thousand
  // presets, each a car somebody could have put together: a theme (fire, ocean, steampunk, racing...) with two colours
  // picked for it, and parts that fit the theme or at least match the colours. Preset n is always the same car, worked
  // out from its number when it's needed, so nothing is stored. Before this every slot was picked on its own and most
  // cars looked like a jumble.
  S.PRESETS = 10000;
  // [paints the theme uses, accent colours, words in the names of things that suit it, paint finishes]
  const LOOKS = [
    [['black', 'twhite', 'grey'], ['#f5f5f5', '#151515', '#616161'], /stripe|carbon|mesh|spoke|standard|classic|pure|halo|shadow|silver|smoke/, ['gloss', 'matte', 'satin', 'metallic', 'brushed']],
    [['crimson', 'orange', 'saffron'], ['#ff6d00', '#ffd600', '#151515'], /fire|flame|inferno|ember|magma|molten|ignit|hell|lava|sizzl|forge|dragon|torch|solar|burn|brimstone|erupt|volcan/, ['gloss', 'metallic', 'candy', 'hammered']],
    [['skyblue', 'twhite', 'cobalt'], ['#f5f5f5', '#00b8d4', '#2962ff'], /ice|frost|cryo|snow|blizzard|crystal|freeze|gem|facet/, ['frosted', 'pearl', 'gloss', 'opal']],
    [['purple', 'pink', 'skyblue'], ['#00e5ff', '#ff4081', '#aa00ff'], /neon|cyber|synth|grid|holo|glitch|plasma|hyper|circuit|radar|scanner|prism/, ['gloss', 'holo', 'oilslick', 'metallic']],
    [['gold', 'black'], ['#ffd23f', '#151515'], /gold|crown|royal|laurel|jewel|chrome|gilded|high roller|sunray/, ['chrome', 'metallic', 'gloss', 'brushed']],
    [['forest', 'lime', 'sienna'], ['#00c853', '#8d6e63', '#64dd17'], /leaf|leaves|vine|jungle|ivy|canopy|toad|timber|camo|paw|palm|overgrow|monstera|daisy|sunflower|garden|autumn/, ['matte', 'satin', 'gloss']],
    [['cobalt', 'skyblue'], ['#00b8d4', '#2962ff', '#f5f5f5'], /wave|tidal|koi|bubble|aqua|ocean|shark|shock|contour|topo|cobalt/, ['gloss', 'pearl', 'satin', 'lacquer']],
    [['pink', 'twhite', 'crimson'], ['#ff4081', '#f5f5f5', '#ff1744'], /sakura|petal|blossom|heart|love|bubblegum|moth|butterfl|cherry/, ['pearl', 'gloss', 'candy', 'satin']],
    [['purple', 'cobalt', 'black'], ['#651fff', '#aa00ff', '#f5f5f5'], /galax|star|nebula|comet|orbit|warp|moon|pulsar|planet|astro|space|saturn|rocket|supernova/, ['metallic', 'glitter', 'gloss', 'starlight']],
    [['lime', 'black', 'forest'], ['#76ff03', '#151515', '#aeea00'], /toxic|venom|hazard|ooze|drip|splat|acid|bubble/, ['matte', 'gloss', 'satin']],
    [['black', 'purple', 'orange'], ['#151515', '#ff6d00', '#aa00ff'], /ghost|skull|reaper|haunt|bone|rib|fang|shadow|jolly|horn|web|eerie/, ['matte', 'satin', 'gloss']],
    [['crimson', 'twhite', 'cobalt'], ['#f5f5f5', '#d50000', '#2962ff'], /rac|stripe|check|number|turbo|speed|chevron|barn|flag|five|apex|blockade|diag|hazard line/, ['gloss', 'lacquer', 'metallic']],
    [['pink', 'skyblue', 'lime'], ['#00e5ff', '#ff4081', '#76ff03'], /pixel|8-bit|bit |code|glyph|digital|retro|arcade|barcode|equal|bass|synth/, ['matte', 'gloss', 'toyplastic']],
    [['sienna', 'gold', 'grey'], ['#8d6e63', '#ffd23f', '#616161'], /cog|gear|clock|rivet|steam|pipe|spring|movement|gauge|filament|tinker|dial|brass|cog/, ['brushed', 'hammered', 'metallic']],
    [['saffron', 'crimson', 'cobalt'], ['#ffd600', '#d50000', '#2962ff'], /toy|brick|marble|crayon|button|yo-yo|party|confetti|balloon|pinwheel|duck|domino|train|jack|paper hat|propeller cap/, ['toyplastic', 'gloss', 'matte']],
    [['sienna', 'saffron', 'orange'], ['#8d6e63', '#ff6d00', '#f5f5f5'], /sand|dune|amber|fossil|strata|ammon|autumn|sunset|stampede|dino|harvest|prehist|clay/, ['sandstone', 'matte', 'crackedclay', 'satin']],
    [['grey', 'purple', 'crimson'], ['#bdbdbd', '#aa00ff', '#ffd23f'], /chain|shield|knight|sword|tapestry|mace|pennant|viking|castle|house color|wagon|jester/, ['brushed', 'chainweave', 'hammered', 'metallic']],
    [['orange', 'crimson', 'saffron'], ['#ff6d00', '#f5f5f5', '#d50000'], /noodle|ramen|pizza|donut|chili|dumpling|takeout|chopstick|chef|sizzl|swirl pop/, ['gloss', 'lacquer', 'satin']],
    [['skyblue', 'twhite', 'saffron'], ['#00b8d4', '#f5f5f5', '#ffd600'], /cloud|feather|kite|balloon|jet|propel|contrail|plane|cumulus|compass|windsock|aviator/, ['gloss', 'silverlining', 'pearl', 'matte']],
    [['cobalt', 'grey', 'saffron'], ['#2962ff', '#ffd600', '#bdbdbd'], /storm|lightning|thunder|tesla|bolt|volt|overload|ion/, ['metallic', 'gloss', 'satin']],
    [['black', 'crimson'], ['#d50000', '#151515'], /carbon|mesh|hex|blade|slicer|fang|shard|crimson|venom|saw/, ['matte', 'gloss', 'satin', 'lacquer']],
    [['forest', 'gold', 'sienna'], ['#00c853', '#ffd23f', '#8d6e63'], /temple|idol|jade|totem|stone|serpent|fret|boulder|toucan|jaguar/, ['sandstone', 'satin', 'matte']],
    [['pink', 'saffron', 'skyblue'], ['#ff4081', '#ffd600', '#00b8d4'], /candy|swirl|sugar|pop|rainbow|prism|confetti|fizz|spinning top/, ['candy', 'gloss', 'pearl', 'glitter']],
    [['saffron', 'orange', 'purple'], ['#ffd600', '#ff6d00', '#651fff'], /sun|dawn|zenith|orrery|daybreak|first light|star chart|constell|meteor/, ['metallic', 'gloss', 'pearl']],
    [['lime', 'saffron', 'black'], ['#aeea00', '#ffd600', '#151515'], /firefl|bee|ladybug|beetle|glowcap|toadstool|mushroom|luna/, ['beetleshine', 'gloss', 'satin']],
  ];
  // what a bot may wear: nothing that's earned (ranks, seasons, events, songs), but the Pro Tier sets are fine
  const setIds = () => S._setIds || (S._setIds = new Set([].concat(...(BL.PASS_SETS || []).map((x) => x.list.map((r) => r.id)))));
  const poolFor = (slot) => {
    S._pools = S._pools || {};
    const c = S._pools[slot];
    if (c && c.n === BL.ITEMS.length) return c.list;
    const list = BL.ITEMS.filter((i) => i.cat === slot && i.rarity !== 'limited' && (!i.pass || setIds().has(i.id)) && i.rank == null && !i.sr);
    S._pools[slot] = { n: BL.ITEMS.length, list };
    return list;
  };
  const rgbOf = (h) => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  // the colour you'd say a thing is (null: it has none of its own)
  const colourOf = (i) => { const c = i.rim ? i.rim.glow || i.rim.color : i.fx && i.fx.colors ? i.fx.colors[Math.min(1, i.fx.colors.length - 1)] : i.tr ? i.tr.col : i.color; return typeof c === 'string' && c[0] === '#' && c.length === 7 ? c : null; };
  const apart = (a, b) => { const x = rgbOf(a), y = rgbOf(b); return Math.abs(x[0] - y[0]) * 0.8 + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]) * 0.7; };
  S.botPreset = function (n) {
    const rnd = U.rng(U.hash('preset' + n)), pick = (a) => a[Math.floor(rnd() * a.length)], out = {}, look = LOOKS[n % LOOKS.length], p1 = pick(look[0]), p2 = pick(look[0]), col = BL.PAINT_BY_ID[p1].color;
    // how much they care: some people wear two things, some fill every slot
    const full = 0.35 + rnd() * 0.65, body = pick(poolFor('body').filter((i) => BL.inSeason(i)));
    out.body = { id: body.id, paint: null, cert: null };
    for (const slot of SLOTS) {
      if (slot === 'body') continue;
      let pool = poolFor(slot); if (!pool.length) continue; // (the dedicated server has no anthems: js/anthems.js only loads in the browser)
      const def = pool.find((i) => i.def) || pool[0];
      if (slot === 'decal') pool = pool.filter((i) => i.id !== 'decal_none' && S.decalFits(i.id, body.id));
      const skip = slot === 'topper' || slot === 'antenna' ? 0.45 : slot === 'wheeldecal' ? 0.6 : slot === 'title' || slot === 'anthem' ? 0 : 0.12;
      if (rnd() < skip || rnd() > full + 0.25) { if (def.def) out[slot] = { id: def.id, paint: null, cert: null }; continue; }
      let it = null, paint = null;
      if (slot === 'finish') { const f = look[3].map((id) => BL.ITEM_BY_ID['finish_' + id]).filter(Boolean); it = f.length ? pick(f) : def; }
      else {
        const fits = pool.filter((i) => look[2].test((i.name + ' ' + i.id).toLowerCase()));
        if (fits.length && rnd() < 0.72) it = pick(fits);
        else {
          // something in the theme's colour, or anything at all painted to match
          const near = pool.filter((i) => colourOf(i)).map((i) => [apart(colourOf(i), col), i]).sort((a, b) => a[0] - b[0]).slice(0, 9).map((x) => x[1]);
          if (near.length > 3 && slot !== 'title' && rnd() < 0.6) it = pick(near); else { it = pick(pool); if (['decal', 'wheels', 'boost', 'topper', 'antenna', 'trail', 'wheeldecal', 'explosion'].indexOf(slot) >= 0) paint = rnd() < 0.6 ? p1 : p2; }
        }
        if (!paint && slot !== 'title' && slot !== 'anthem' && rnd() < 0.12) paint = p2;
      }
      out[slot] = { id: it.id, paint, cert: null };
    }
    const near = (list) => list.map((c) => [apart(c, col) + rnd() * 160, c]).sort((a, b) => a[0] - b[0])[0][1];
    out.blue = near(BL.TEAM_COLORS[0]); out.orange = near(BL.TEAM_COLORS[1]); out.accent = rnd() < 0.75 ? pick(look[1]) : pick(BL.ACCENT_COLORS);
    return out;
  };
  // a bot's car: one of the presets
  S.randomLoadout = function (rnd) { return S.botPreset(Math.floor((rnd || Math.random)() * S.PRESETS)); };

  // ---------- Progression ----------
  // like the real game: levels get longer up to level 20, then every level takes the same XP
  S.xpForLevel = (lvl) => 900 + Math.min(lvl, 20) * 150;

  S.addXP = function (amount) {
    const p = S.p;
    const gained = [];
    p.xp += Math.round(amount);
    while (p.xp >= S.xpForLevel(p.level)) {
      p.xp -= S.xpForLevel(p.level);
      p.level++;
      // each level up earns a drop (the only way drops come from playing; credits come from the Rocket Pass). Like the
      // real game it waits to be claimed: S.claimLevelReward
      const reward = { id: U.uid(), kind: 'level', level: p.level, rarity: U.weightedPick(BL.DROP_ODDS), item: BL.LEVEL_REWARDS[p.level] || null };
      (p.unclaimed = p.unclaimed || []).push(reward);
      gained.push(reward);
    }
    S.save();
    return gained;
  };

  S.claimLevelReward = function (id) {
    const list = S.p.unclaimed || [], i = list.findIndex((r) => r.id === id);
    if (i < 0) return null;
    const r = list.splice(i, 1)[0], out = { kind: 'level', level: r.level, drop: S.awardDrop(r.rarity) };
    if (r.item && BL.ITEM_BY_ID[r.item]) out.item = S.addItem(r.item);
    S.save();
    return out;
  };
  // everything waiting to be claimed: level-up drops plus Rocket Pass tiers reached
  S.pendingRewards = () => (S.p.unclaimed || []).length + S.passClaimable().length;

  S.addCredits = function (n) { S.p.credits = Math.max(0, S.p.credits + Math.round(n)); S.save(); };

  S.awardDrop = function (rarity) {
    const d = { uid: U.uid(), rarity: rarity || U.weightedPick(BL.DROP_ODDS), t: Date.now() };
    S.p.drops.push(d);
    S.save();
    return d;
  };

  // pick a random item of a rarity, then roll painted/certified
  // (drop-only items, like the downloaded cars and wheels, only come out of drops: opts.drop)
  S.rollItem = function (rarity, rnd, opts) {
    rnd = rnd || Math.random;
    // (and never a shadowed duplicate: two explosions share an id with another rarity, so ITEM_BY_ID decides)
    const ok = (i) => !i.pass && !i.event && i.rank == null && !i.sr && BL.ITEM_BY_ID[i.id] === i && (!i.dropOnly || (opts && opts.drop));
    let pool = BL.ITEMS.filter((i) => i.rarity === rarity && !i.def && ok(i));
    if (!pool.length) pool = BL.ITEMS.filter((i) => i.rarity === 'rare' && ok(i));
    const it = U.choice(pool, rnd);
    const paintable = it.cat !== 'title';
    const paint = paintable && rnd() < 0.28 ? U.choice(BL.PAINTS, rnd).id : null;
    const cert = rnd() < 0.3 ? U.choice(BL.CERTS, rnd).id : null;
    return { id: it.id, paint, cert };
  };

  // what a drop can become, and how likely each is (its own tier and up; the top of the ladder keeps the rest)
  S.dropOutcomes = function (rarity) {
    const order = BL.RARITY_ORDER, i0 = Math.max(0, order.indexOf(rarity)), top = order.indexOf('blackmarket'), out = [];
    BL.DROP_UP.forEach((w, k) => { const ri = Math.min(top, i0 + k), r = order[ri], o = out.find((x) => x.rarity === r); if (o) o.chance += w; else out.push({ rarity: r, chance: w }); });
    return out;
  };
  S.dropName = (rarity) => (BL.DROP_NAMES && BL.DROP_NAMES[rarity]) || ((BL.RARITIES[rarity] || {}).name || rarity) + ' Drop';
  S.openDrop = function (dropUid) {
    const i = S.p.drops.findIndex((d) => d.uid === dropUid);
    if (i < 0) return null;
    const d = S.p.drops[i];
    S.p.drops.splice(i, 1);
    // the rarity is rolled first (the drop's own or better), then an item of it, drop-only ones included
    const outs = S.dropOutcomes(d.rarity), tot = outs.reduce((a, o) => a + o.chance, 0);
    let x = Math.random() * tot, rar = outs[0].rarity;
    for (const o of outs) { if ((x -= o.chance) <= 0) { rar = o.rarity; break; } }
    const r = S.rollItem(rar, null, { drop: true });
    // (a Chromatic tournament cup always comes painted)
    if (d.painted && !r.paint) { const def = BL.ITEM_BY_ID[r.id]; if (def && def.cat !== 'title') r.paint = U.choice(BL.PAINTS).id; }
    return S.addItem(r.id, r.paint, r.cert);
  };

  S.tradeIn = function (uids) {
    if (uids.length !== 5) return null;
    const entries = uids.map(S.entry);
    if (entries.some((e) => !e || !S.canTrade(e))) return null;
    const rar = BL.ITEM_BY_ID[entries[0].id].rarity;
    if (entries.some((e) => BL.ITEM_BY_ID[e.id].rarity !== rar)) return null;
    S.p.inventory = S.p.inventory.filter((e) => uids.indexOf(e.uid) < 0);
    const r = S.rollItem(S.tradeTo(rar));
    return S.addItem(r.id, r.paint, r.cert);
  };

  S.salvageValue = (e) => {
    const r = BL.ITEM_BY_ID[e.id].rarity;
    return Math.round(BL.SHOP_PRICES[r] * 0.12) + (e.paint ? 10 : 0);
  };

  // Daily shop: deterministic by date
  S.shopItems = function () {
    const rnd = U.rng(U.hash('shop' + U.dayKey()));
    const out = [];
    const used = {};
    const wanted = ['rare', 'veryrare', 'veryrare', 'import', 'exotic', 'blackmarket'];
    for (const rar of wanted) {
      let tries = 0, r;
      do { r = S.rollItem(rar, rnd); tries++; } while (used[r.id] && tries < 20);
      used[r.id] = 1;
      const price = BL.SHOP_PRICES[rar] + (r.paint ? 100 : 0);
      out.push({ key: U.dayKey() + ':' + r.id, id: r.id, paint: r.paint, cert: null, price });
    }
    return out;
  };

  // ---------- Item Shop pages (like the real shop's tabs) ----------
  // FEATURED SHOP is today's six (above, new at midnight). The rest are new every Monday: a bundle for each of
  // three of this season's cars (the car, free if you have it already: four come from the New Driver Challenges, plus a themed set to wear on it), a goal explosion
  // collection, and BUNDLES, all of them on one page. A bundle's price only counts what you don't own yet.
  const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
  S.shopEnds = (week) => { const d = week ? weekStart() : new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + (week ? 7 : 1)); return d.getTime(); };
  // owns(id): any copy; owns(id, paint): that exact paint (null = unpainted). (There used to be a second, paint-blind
  // owns further down that replaced this one, so the shop counted a plain copy as every painted offer.)
  S.owns = (id, paint) => { const d = BL.ITEM_BY_ID[id]; return !!(d && d.def) || S.p.inventory.some((e) => e.id === id && (paint === undefined || (e.paint || null) === (paint || null))); };
  S.offerOwned = (o) => !!S.p.shopBought[o.key] || S.owns(o.id, o.paint);
  const THEMES = [['Neon Nights', 'pink'], ['Inferno', 'crimson'], ['Arctic', 'twhite'], ['Midnight', 'black'], ['Venom', 'lime'], ['Solar Flare', 'orange'],
    ['Deep Sea', 'cobalt'], ['Gilded', 'gold'], ['Storm Chaser', 'skyblue'], ['Royal', 'purple'], ['Wildwood', 'forest'], ['Desert Run', 'saffron']];
  const RANK = (r) => BL.RARITY_ORDER.indexOf(r);
  let pagesFor = '', pagesCache = null;
  S.shopPages = function () {
    const day = U.dayKey(), wk = weekStart().getTime();
    if (pagesFor === day && pagesCache) return pagesCache;
    const rnd = U.rng(U.hash('bundles' + wk)), ends = S.shopEnds(true);
    // (never drop-only items or season rewards)
    const pool = (cat, min, max, test) => BL.ITEMS.filter((i) => i.cat === cat && !i.def && !i.pass && !i.event && i.rank == null && !i.dropOnly && !i.sr && RANK(i.rarity) >= RANK(min) && RANK(i.rarity) <= RANK(max || 'limited') && (!test || test(i)));
    const take = (list, used) => { const left = list.filter((i) => !used[i.id]); const it = left.length ? U.choice(left, rnd) : null; if (it) used[it.id] = 1; return it; };
    const offer = (pg, it, paint) => ({ key: 'B' + wk + ':' + pg + ':' + it.id + ':' + (paint || ''), id: it.id, paint: paint || null, cert: null, price: BL.SHOP_PRICES[it.rarity] + (paint ? 100 : 0) });
    const pages = [{ id: 'featured', name: 'FEATURED SHOP', kind: 'featured', offers: S.shopItems(), ends: S.shopEnds(false) }];
    // DAILY DEALS: eight items a day at 20-40% off; SUPERSONIC TRAILS: six trails a week
    {
      const rd = U.rng(U.hash('deals' + day)), usedD = {}, deals = [];
      for (const rar of ['uncommon', 'rare', 'rare', 'veryrare', 'veryrare', 'import', 'exotic', 'blackmarket']) {
        let r, tries = 0;
        do { r = S.rollItem(rar, rd); tries++; } while (usedD[r.id] && tries < 20);
        usedD[r.id] = 1;
        const full = BL.SHOP_PRICES[rar] + (r.paint ? 100 : 0), off = [0.2, 0.25, 0.3, 0.4][Math.floor(rd() * 4)];
        deals.push({ key: 'D' + day + ':' + r.id + ':' + (r.paint || ''), id: r.id, paint: r.paint, cert: null, price: Math.round((full * (1 - off)) / 10) * 10, was: full });
      }
      pages.push({ id: 'daily', name: 'DAILY DEALS', kind: 'featured', offers: deals, ends: S.shopEnds(false) });
      const rt = U.rng(U.hash('trails' + wk)), trails = BL.ITEMS.filter((i) => i.cat === 'trail' && !i.def && !i.pass);
      const tl = [];
      for (let k = 0; k < 6 && trails.length; k++) { const it = trails.splice(Math.floor(rt() * trails.length), 1)[0]; tl.push({ key: 'T' + wk + ':' + it.id, id: it.id, paint: null, cert: null, price: BL.SHOP_PRICES[it.rarity] }); }
      if (tl.length) pages.push({ id: 'trails', name: 'SUPERSONIC TRAILS', kind: 'featured', offers: tl, ends: S.shopEnds(true) });
    }
    // three of the season's cars, each with its own look
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const cars = shuffle(BL.SEASON_BODIES.filter((id) => BL.ITEM_BY_ID[id] && !BL.ITEM_BY_ID[id].dropOnly)), themes = shuffle(THEMES.slice());
    cars.slice(0, 3).forEach((carId, n) => {
      const car = BL.ITEM_BY_ID[carId], [theme, paint] = themes[n], used = {}, id = 'car' + n, list = [];
      const add = (it, painted) => { if (it) list.push(offer(id, it, painted && rnd() < 0.6 ? paint : null)); };
      list.push({ key: 'B' + wk + ':' + id + ':' + carId, id: carId, paint: null, cert: null, price: BL.SHOP_PRICES[car.rarity] });
      add(take(pool('decal', 'rare', 'blackmarket', (i) => i.animated), used));
      add(take(pool('decal', 'uncommon', 'exotic', (i) => !i.animated), used));
      add(take(pool('decal', 'rare', 'blackmarket'), used));
      add(take(pool('wheels', 'uncommon'), used), true);
      add(take(pool('wheeldecal', 'uncommon'), used), true);
      add(take(pool('boost', 'uncommon'), used), true);
      add(take(pool('topper', 'uncommon'), used), true);
      add(take(pool('antenna', 'uncommon'), used), true);
      add(take(pool('explosion', 'rare'), used));
      pages.push({ id, name: car.name.toUpperCase(), kind: 'bundle', title: car.name.toUpperCase() + ': ' + theme.toUpperCase(), car: carId, offers: list, ends });
    });
    // a goal explosion collection, with a boost and a topper to match
    const used = {}, boom = [];
    for (let k = 0; k < 4; k++) { const it = take(pool('explosion', 'import'), used); if (it) boom.push(offer('boom', it)); }
    for (const c of ['boost', 'topper']) { const it = take(pool(c, 'veryrare'), used); if (it) boom.push(offer('boom', it)); }
    pages.push({ id: 'boom', name: 'SHOWSTOPPERS', kind: 'bundle', title: 'SHOWSTOPPERS', car: null, offers: boom, ends });
    pages.push({ id: 'bundles', name: 'BUNDLES', kind: 'bundles', ends });
    pagesFor = day; pagesCache = pages;
    return pages;
  };
  // what a bundle still costs: 55 % off everything in it you don't own yet
  S.bundleDeal = (pg) => { const left = pg.offers.filter((o) => !S.offerOwned(o)); return { left, price: Math.round((left.reduce((a, o) => a + o.price, 0) * 0.45) / 10) * 10 }; };
  S.buyBundle = function (pg) {
    const b = S.bundleDeal(pg);
    if (!b.left.length || S.p.credits < b.price) return null;
    S.p.credits -= b.price;
    const got = b.left.map((o) => { S.p.shopBought[o.key] = 1; return S.addItem(o.id, o.paint, o.cert); });
    S.save();
    return got;
  };

  S.buy = function (offer) {
    if (S.p.credits < offer.price) return null;
    S.p.credits -= offer.price;
    S.p.shopBought[offer.key] = 1;
    return S.addItem(offer.id, offer.paint, offer.cert);
  };

  S.buyDrop = function (rarity, price) {
    if (S.p.credits < price) return null;
    S.p.credits -= price;
    return S.awardDrop(rarity);
  };

  // ---------- Ranks ----------
  S.rankInfo = function (mmr) {
    let tier = 0;
    for (let i = 0; i < BL.RANKS.length; i++) if (mmr >= BL.RANKS[i].min) tier = i;
    const r = BL.RANKS[tier];
    if (tier === BL.RANKS.length - 1) return { name: r.name, full: r.name, color: r.color, tier, div: 0, sub: 0 };
    const next = BL.RANKS[tier + 1].min;
    const span = (next - r.min) / 3;
    const div = Math.min(2, Math.floor((mmr - r.min) / span));
    const roman = ['I', 'II', 'III'][div];
    // and like the real game, four divisions inside each rank (Gold II Division III ...)
    const sub = Math.max(0, Math.min(3, Math.floor((mmr - r.min - div * span) / (span / 4))));
    return { name: r.name, full: r.name + ' ' + roman, color: r.color, tier, div, sub };
  };
  // Competitive rank rewards: the highest rank reached in any Competitive playlist (once its 10 placement matches
  // are done; -1 = unranked) unlocks the avatar borders and season titles up to it. It's kept for the season, so
  // dropping a rank later doesn't take them away.
  S.bestTier = function () {
    const p = S.p;
    let best = p.bestTier == null ? -1 : p.bestTier;
    for (const pl of BL.PLAYLISTS) if (((p.rankedGames || {})[pl.id] || 0) >= 10) best = Math.max(best, S.rankInfo(p.mmr[pl.id] || 0).tier);
    return best;
  };
  // gives you the rank titles you've earned; returns the new ones
  S.rankRewards = function () {
    const p = S.p, best = S.bestTier(), got = [];
    p.bestTier = best;
    for (const it of BL.ITEMS) if (it.cat === 'title' && it.rank != null && it.rank <= best && !S.owns(it.id)) { S.addItem(it.id); got.push(it); }
    return got;
  };
  // bots play like people of your rank: a Gold lobby's bots aerial, boost and flip like Gold players do (js/ai.js turns
  // these on from about 0.55), up to Grand Champion and Supersonic Legend
  const SKILL_AT = [[0, 0.3], [300, 0.45], [500, 0.6], [700, 0.7], [900, 0.8], [1100, 0.88], [1350, 0.95], [1600, 1]];
  S.botSkillForMMR = function (mmr) {
    if (mmr <= SKILL_AT[0][0]) return SKILL_AT[0][1];
    for (let i = 1; i < SKILL_AT.length; i++) if (mmr < SKILL_AT[i][0]) { const a = SKILL_AT[i - 1], b = SKILL_AT[i]; return a[1] + (b[1] - a[1]) * (mmr - a[0]) / (b[0] - a[0]); }
    return 1;
  };

  // Casual's hidden rating (2026-12-03, "make smart casual matchmaking and make bots scale based on rank"), like the
  // real game's: one per casual playlist, never shown; it starts at your ranked rating for that kind of match (the
  // better of Doubles / Standard when it has none) and moves with every casual win or loss. Casual lobbies are built
  // round it (js/rlmenu.js launch): each bot near it plays at its own rating's skill, teams balanced on average.
  const CASUAL_FROM = { chaos: 'standard', heatseeker3: 'heatseeker', spikedrop: 'rumble', survival: 'standard' };
  S.casualMMR = function (pl) {
    const p = S.p; p.cmmr = p.cmmr || {};
    if (p.cmmr[pl] == null) {
      const from = CASUAL_FROM[pl] || pl, rg = (p.rankedGames || {})[from] || 0;
      p.cmmr[pl] = rg >= 10 && p.mmr[from] != null ? p.mmr[from] : Math.max(p.mmr.doubles || 0, p.mmr.standard || 0, 400);
    }
    return p.cmmr[pl];
  };
  // after a casual match: Elo between the two teams' averages (every bot has a rating), a smaller step than ranked
  S.casualResult = function (r, won) {
    const c = r.casual; if (!c || r.winner < 0) return 0;
    const before = S.casualMMR(c.playlist), meP = r.players.find((x) => x.id === r.localId), myTeam = meP ? meP.team : 0;
    const avgOf = (t) => { const v = r.players.filter((x) => x.team === t).map((x) => (x.id === r.localId || x.mmr == null ? before : x.mmr)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : before; };
    const expected = 1 / (1 + Math.pow(10, (avgOf(1 - myTeam) - avgOf(myTeam)) / 400));
    const delta = Math.round(16 * ((won ? 1 : 0) - expected)) || (won ? 1 : -1);
    S.p.cmmr[c.playlist] = Math.max(0, before + delta);
    return delta;
  };

  S.unseenCount = () => S.p.inventory.filter((e) => e.isNew).length;

  // ---------- Unlocks ----------
  S.mapUnlockLevel = (id) => BL.MAP_UNLOCKS[id] || 1;
  S.modeUnlockLevel = (id) => BL.MODE_UNLOCKS[id] || 1;
  S.isMapUnlocked = () => true;
  S.isModeUnlocked = () => true;

  // ---------- Season Pass ----------
  S.grantReward = function (r) {
    if (!r) return null;
    if (r.type === 'credits') { S.p.credits += r.n; return { kind: 'credits', n: r.n }; }
    if (r.type === 'drop') return { kind: 'drop', drop: S.awardDrop(r.rarity) };
    if (r.type === 'item') return { kind: 'item', entry: S.addItem(r.id, r.paint, null) };
    // (a player banner: kept with the ones from the Song Pass, 'banner:<id>')
    if (r.type === 'ident') { S.p.idOwned = S.p.idOwned || {}; S.p.idOwned[r.kind + ':' + r.id] = 1; return { kind: 'ident', name: r.name + ' banner' }; }
    return null;
  };

  // Rocket Pass tiers reached but not claimed yet
  S.passClaimable = function () {
    const ps = S.p.pass, out = [];
    for (const row of BL.PASS_REWARDS) {
      if (row.tier > ps.tier) break;
      if (row.free && !ps.claimedFree[row.tier]) out.push({ tier: row.tier, track: 'free', reward: row.free });
      if (ps.premium && row.prem && !ps.claimedPrem[row.tier]) out.push({ tier: row.tier, track: 'premium', reward: row.prem });
    }
    return out;
  };
  S.claimPassTier = function (tier, track) {
    const ps = S.p.pass, row = BL.PASS_REWARDS[tier - 1];
    if (!row || tier > ps.tier || (track === 'premium' && !ps.premium)) return null;
    const flags = track === 'premium' ? ps.claimedPrem : ps.claimedFree, rw = track === 'premium' ? row.prem : row.free;
    if (!rw || flags[tier]) return null;
    flags[tier] = 1;
    const g = S.grantReward(rw);
    if (g) { g.tier = tier; g.track = track; }
    S.save();
    return g;
  };
  // claim everything reached but not yet claimed
  S.claimPass = function () {
    const ps = S.p.pass, out = [];
    for (const row of BL.PASS_REWARDS) {
      if (row.tier > ps.tier) break;
      if (row.free && !ps.claimedFree[row.tier]) { ps.claimedFree[row.tier] = 1; const g = S.grantReward(row.free); if (g) { g.tier = row.tier; g.track = 'free'; out.push(g); } }
      if (ps.premium && !ps.claimedPrem[row.tier]) { ps.claimedPrem[row.tier] = 1; const g = S.grantReward(row.prem); if (g) { g.tier = row.tier; g.track = 'premium'; out.push(g); } }
    }
    S.save();
    return out;
  };

  S.addPassXP = function (n) {
    const ps = S.p.pass;
    const before = ps.tier;
    ps.xp += Math.round(n);
    while (ps.tier < BL.PASS.tiers && ps.xp >= BL.PASS.xpPerTier) { ps.xp -= BL.PASS.xpPerTier; ps.tier++; }
    if (ps.tier >= BL.PASS.tiers) ps.xp = Math.min(ps.xp, BL.PASS.xpPerTier);
    S.save();
    // tier rewards wait in the Rocket Pass to be claimed
    return { tiers: ps.tier - before, rewards: [] };
  };

  S.buyPremium = function () {
    const ps = S.p.pass;
    if (ps.premium || S.p.credits < BL.PASS.premiumPrice) return null;
    S.p.credits -= BL.PASS.premiumPrice;
    ps.premium = true;
    S.save();
    return [];
  };

  S.skipTier = function () {
    const ps = S.p.pass;
    if (ps.tier >= BL.PASS.tiers || S.p.credits < BL.PASS.skipPrice) return null;
    S.p.credits -= BL.PASS.skipPrice;
    ps.tier++;
    S.save();
    return [];
  };

  // ---------- Daily challenges ----------
  S.challenges = function () {
    const ch = S.p.challenges;
    const day = U.dayKey();
    if (ch.day !== day) {
      const rnd = U.rng(U.hash('ch' + day));
      const pool = BL.CHALLENGES.slice();
      const list = [];
      for (let i = 0; i < 3 && pool.length; i++) {
        const c = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
        list.push({ id: c.id, progress: 0, done: false });
      }
      S.p.challenges = { day, list };
      S.save();
    }
    return S.p.challenges.list.map((x) => Object.assign({}, BL.CHALLENGES.find((c) => c.id === x.id), x));
  };

  // stats: match stats + {wins, matches}; returns completed challenges
  S.progressChallenges = function (stats) {
    S.challenges();
    const done = [];
    for (const x of S.p.challenges.list) {
      if (x.done) continue;
      const def = BL.CHALLENGES.find((c) => c.id === x.id);
      if (!def) continue;
      x.progress = Math.min(def.goal, x.progress + (stats[def.stat] || 0));
      if (x.progress >= def.goal) { x.done = true; done.push(def); }
    }
    S.save();
    return done;
  };
})(window.BL);
