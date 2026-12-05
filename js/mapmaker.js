'use strict';
// Rocket League (fan remake) - the MAP CREATOR (Training > MAP CREATOR), 2026-11-28: "make a map creator where people
// can import 3D objects and use objects that we have to make their own maps and publish them to the owner; if he
// approves the map it goes into the real game, saves in the database, updates on GitHub and everybody's game".
//   editing      a Free Play match on the map being made (cfg.mapEdit): a free camera over the stadium, a panel of
//                props (our own Kenney kits: nature, city, racing, holiday, space, cars) and your imported .glb models,
//                click the ground to place, click to select, drag to move, keys / sliders to turn, raise and size.
//                The MAP tab sets the rest: the base arena, time of day, sky, floor, the ground outside, weather and
//                the distant scenery round the stadium (js/backdrops.js).
//   your maps    drafts are kept in your profile (S.p.mapmaker); imported models in this browser (IndexedDB) by their
//                SHA-256, and uploaded to the cloud (js/cloud.js, MODELS store) when the map is sent in.
//   review       SUBMIT FOR REVIEW sends the map to the owner (pending). The owner's REVIEW QUEUE previews it in Free
//                Play and approves or rejects it (the owner code proves it's the owner).
//   in the game  approved maps come from the cloud when the game opens (and every ten minutes in the menus), are
//                kept for offline, and join BL.MAPS as community maps: every map list and the playlists' pool.
//                tools/publish.py also bakes them into the package (js/community-maps.js + js/embedded-community.js),
//                so copies updated from GitHub have them even offline.
// A community map's objects are scenery only (no collisions), never on the pitch. Very Low draws fewer, and an
// imported model too heavy for an old Chromebook as a plain box.
(function (BL) {
  const MM = BL.MapMaker = {};
  const U = BL.util, V3 = THREE.Vector3;
  const S = () => BL.Save;

  // ---------- the props we have ----------
  const KIT = [
    ['nature', 'NATURE', 'assets/kenney-nature/', 'tree_default tree_oak tree_oak_fall tree_default_fall tree_detailed tree_detailed_dark tree_fat tree_cone tree_pineDefaultA tree_pineDefaultB tree_pineRoundA tree_pineRoundC tree_pineTallA plant_bushLarge plant_bushDetailed rock_largeA rock_largeB rock_largeC rock_largeD rock_tallA rock_tallB rock_tallC stone_largeA stone_tallA stump_roundDetailed campfire_stones tent_detailedOpen'],
    ['city', 'CITY', 'assets/kenney-city/commercial/', 'building-skyscraper-a building-skyscraper-b building-skyscraper-c building-skyscraper-d building-skyscraper-e low-detail-building-a low-detail-building-b low-detail-building-c low-detail-building-d low-detail-building-e low-detail-building-f low-detail-building-g low-detail-building-h low-detail-building-i low-detail-building-j low-detail-building-k low-detail-building-l low-detail-building-m low-detail-building-n low-detail-building-wide-a low-detail-building-wide-b'],
    ['city', 'CITY', 'assets/kenney-city/suburban/', 'building-type-a building-type-b building-type-c building-type-d building-type-e building-type-f building-type-g building-type-h building-type-i building-type-j building-type-k fence tree-large tree-small'],
    ['racing', 'RACING', 'assets/kits/racing/', 'grandStand grandStandAwning grandStandCovered grandStandCoveredRound grandStandRound pitsGarage pitsGarageClosed pitsOffice bannerTowerGreen bannerTowerRed billboard billboardDouble_exclusive flagCheckers flagGreen flagRed lightPostLarge lightPostModern overheadLights radarEquipment camera_exclusive tent tentLong roadStraightLong raceCarGreen raceCarOrange raceCarRed raceCarWhite treeLarge treeSmall'],
    ['holiday', 'HOLIDAY', 'assets/kits/holiday/', 'tree-decorated tree-decorated-snow tree-snow-a tree-snow-b tree-snow-c snowman snowman-hat reindeer nutcracker gingerbread-man candy-cane-red candy-cane-green lantern present-a-cube present-a-rectangle present-a-round present-b-cube present-b-rectangle present-b-round sled sled-long snow-pile rocks-large'],
    ['space', 'SPACE', 'assets/kits/space/', 'hangar_largeA hangar_largeB hangar_roundA hangar_roundB hangar_roundGlass hangar_smallA structure structure_detailed satelliteDish satelliteDish_detailed satelliteDish_large machine_generatorLarge machine_wireless craft_cargoA craft_cargoB craft_miner craft_racer craft_speederA craft_speederB rover meteor meteor_detailed crater craterLarge rock_crystalsLargeA rock_crystalsLargeB rock_largeA rock_largeB rocks_smallA'],
    ['cars', 'CARS', 'assets/kenney-cars/', 'sedan sedan-sports hatchback-sports suv suv-luxury police taxi truck van race race-future kart-oodi'],
  ];
  const defH = (n, cat) => (/skyscraper/.test(n) ? 70 : /building|pitsGarage|hangar_large|hangar_round/.test(n) ? 26 : /grandStand/.test(n) ? 12 : /pits|hangar|structure/.test(n) ? 14
    : /tree|pine/.test(n) ? 10 : /rock_tall|stone_tall|crystal/.test(n) ? 9 : /rock|stone|meteor|crater/.test(n) ? 5 : /lightPost|overhead|bannerTower|dish|radar|lantern|candy|flag/.test(n) ? 9
    : /bush|plant|stump|fence|campfire|present|snow-pile/.test(n) ? 2 : cat === 'cars' || /raceCar|craft|rover|sled/.test(n) ? 2.2 : /billboard|tent|camera|generator|machine|road/.test(n) ? 6 : /snowman|reindeer|nutcracker|gingerbread/.test(n) ? 4 : 6);
  const pretty = (n) => n.replace(/_exclusive$/, '').replace(/[-_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\b\w/g, (c) => c.toUpperCase());
  MM.CATALOG = [];
  for (const [cat, , dir, names] of KIT) for (const n of names.split(' ')) MM.CATALOG.push({ ref: 'k:' + dir + n + '.glb', name: pretty(n), cat, h: defH(n, cat) });
  MM.CATS = [['nature', 'NATURE'], ['city', 'CITY'], ['racing', 'RACING'], ['holiday', 'HOLIDAY'], ['space', 'SPACE'], ['cars', 'CARS'], ['mine', 'MY MODELS']];

  // ---------- a map, cleaned (the cloud's cleanMap is the same: cloud/public/_worker.js) ----------
  const HEX = /^#[0-9a-f]{6}$/i;
  const col = (v, d) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : d);
  const fnum = (v, lo, hi, d) => { v = Number(v); return isFinite(v) ? Math.round(Math.max(lo, Math.min(hi, v)) * 100) / 100 : d; };
  const text = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
  MM.FLOORS = ['grass', 'snow', 'sand', 'metal', 'neon', 'rock', 'ice']; MM.TIMES = ['day', 'dusk', 'night'];
  MM.WEATHER = ['none', 'snow', 'rain', 'leaves', 'petals', 'embers', 'bubbles']; MM.GROUNDS = ['', 'grass', 'rocks', 'brick', 'sandgravel', 'snow', 'mud'];
  MM.LAYERS = ['hills', 'mountains', 'city', 'woods', 'pines', 'dunes', 'mesas', 'volcano', 'peak', 'farm', 'cranes'];
  const modelRef = (v) => (typeof v === 'string' && (/^k:assets\/[a-z0-9_\-\/]+\.glb$/i.test(v) || /^u:[0-9a-f]{64}$/.test(v)) ? v : null);
  function cleanMap(m) {
    m = m && typeof m === 'object' ? m : {};
    const f = m.floor || {}, k = m.look || {}, sk = Array.isArray(m.sky) ? m.sky : [];
    return {
      v: 1, name: text(m.name, 32) || 'My Map', desc: text(m.desc, 120), base: /^[a-z0-9_]{2,24}$/.test(m.base || '') ? m.base : 'champions',
      time: MM.TIMES.indexOf(m.time) >= 0 ? m.time : 'day', sky: [col(sk[0], '#2f80e6'), col(sk[1], '#cfe8ff')], fog: col(m.fog, '#b8d8f8'),
      floor: { type: MM.FLOORS.indexOf(f.type) >= 0 ? f.type : 'grass', a: col(f.a, '#3e9b36'), b: col(f.b, '#378b2f'), line: col(f.line, '#ffffff') },
      weather: MM.WEATHER.indexOf(m.weather) >= 0 ? m.weather : 'none', ground: MM.GROUNDS.indexOf(m.ground) >= 0 ? m.ground : '', keepDecor: !!m.keepDecor,
      look: { clouds: fnum(k.clouds, 0, 1, 0.35), stars: fnum(k.stars, 0, 1, 0), moon: !!k.moon, aurora: fnum(k.aurora, 0, 1, 0), glow: col(k.glow, '#000000'), glowAmt: fnum(k.glowAmt, 0, 1, 0) },
      layers: (Array.isArray(m.layers) ? m.layers : []).slice(0, 3).map((L) => ({ k: MM.LAYERS.indexOf(L && L.k) >= 0 ? L.k : 'hills', col: col(L && L.col, '#8090a0'), H: fnum(L && L.H, 40, 600, 150), seed: Math.round(fnum(L && L.seed, 0, 9999, 1)), snow: !!(L && L.snow), lights: !!(L && L.lights) })),
      objects: (Array.isArray(m.objects) ? m.objects : []).slice(0, 400).map((o) => (o && modelRef(o.m) ? { m: o.m, x: fnum(o.x, -900, 900, 0), z: fnum(o.z, -900, 900, 0), y: fnum(o.y, -30, 300, 0), r: fnum(o.r, -7, 7, 0), h: fnum(o.h, 0.2, 400, 5) } : null)).filter(Boolean),
    };
  }
  MM.clean = cleanMap;
  MM.blank = () => cleanMap({ name: 'My Map', base: 'champions', time: 'day', layers: [{ k: 'hills', col: '#93ae9e', H: 160, seed: 3 }], look: { clouds: 0.4 } });
  // a base arena to start from: the real stadiums (not Labs, themed or own-scenery ones)
  MM.bases = () => BL.MAPS.filter((m) => !m.labs && !m.community && !m.variantOf && !m.themed && !m.ownScenery && !m.globeR);

  const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  const rgba = (h, a) => { const c = new THREE.Color(h); return 'rgba(' + Math.round(c.r * 255) + ',' + Math.round(c.g * 255) + ',' + Math.round(c.b * 255) + ',' + a + ')'; };
  const GROUND_TINT = { grass: [0.8, 1.25, 0.58], rocks: [0.8, 0.8, 0.82], brick: [0.8, 0.78, 0.78], sandgravel: [1, 1, 1], snow: [1, 1, 1.03], mud: [1.05, 0.96, 0.85] };
  // the arena map the game builds from a community map (a copy of its base arena with the map's own settings)
  MM.toMap = function (json, id, author) {
    const c = cleanMap(json);
    let base = BL.MAP_BY_ID[c.base];
    if (!base || base.community || base.labs || base.globeR) base = BL.MAP_BY_ID.champions;
    const m = JSON.parse(JSON.stringify(base));
    for (const k of ['variantOf', 'snow', 'rain', 'leaves', 'petals', 'embers', 'bubbles', 'caustics', 'turkeys', 'lights', 'themed', 'ownScenery', 'labs', 'arena']) delete m[k];
    Object.assign(m, { id, name: c.name, desc: c.desc || ('A community map' + (author ? ' by ' + author : '')), time: c.time, sky: c.sky.slice(), fog: c.fog, community: true, noVariant: true, author: author || '' });
    m.floor = Object.assign({}, base.floor, { type: c.floor.type, a: c.floor.a, b: c.floor.b, line: rgba(c.floor.line, 0.9) });
    if (!m.floor.glow && /neon|metal|rock/.test(c.floor.type)) m.floor.glow = c.floor.line;
    if (c.time !== base.time) {
      const L0 = base.light;
      m.light = c.time === 'night' ? { sun: '#a8bfff', sunI: 0.4, sunDir: L0.sunDir, hemiSky: mix(L0.hemiSky, '#1c2a52', 0.75), hemiGround: mix(L0.hemiGround, '#05070d', 0.7), hemiI: 0.55 }
        : c.time === 'dusk' ? { sun: '#ffb27a', sunI: 1.05, sunDir: [-0.8, 0.35, 0.4], hemiSky: '#ffc3cf', hemiGround: mix(c.floor.a, '#000000', 0.45), hemiI: 0.7 }
          : { sun: '#fff1d6', sunI: 1.15, sunDir: [0.35, 1, 0.3], hemiSky: mix('#d3e8ff', c.sky[1], 0.25), hemiGround: mix(c.floor.a, '#000000', 0.4), hemiI: 0.72 };
    }
    if (c.weather !== 'none') m[c.weather] = true;
    m.decor = c.keepDecor ? base.decor : 'none';
    m.objects = c.objects;
    m.groundKey = c.ground || null; m.groundTint = GROUND_TINT[c.ground] || [1, 1, 1];
    m.pitchKey = c.floor.type === 'snow' ? 'snow' : c.floor.type === 'rock' ? 'rocks' : null;
    const lk = c.look;
    m.backdrop = {
      top: c.sky[0], bottom: c.sky[1], clouds: lk.clouds, stars: lk.stars, aurora: lk.aurora, moon: lk.moon ? [-0.45, 0.42, 0.62] : null, glow: lk.glowAmt > 0 ? [lk.glow, lk.glowAmt] : null,
      layers: c.layers.map((L, i) => Object.assign({ k: L.k, col: L.col, H: L.H, R: 880 - i * 35, seed: L.seed || 17 * (i + 1), haze: 0.5 - i * 0.12 }, L.snow ? { snow: 0.5 } : {}, L.lights ? { lights: 1, warm: true } : {}, L.k === 'city' ? { dense: 0.55 } : {}, L.k === 'woods' ? { round: true } : {})),
    };
    return m;
  };

  // ---------- models: our kits, and imported ones (this browser, the cloud, or packed into the game) ----------
  const mem = MM.mem = {}; // id -> ArrayBuffer
  const parsed = {}; // id -> { gltf, cbs, failed }
  let idb = null;
  const db = () => idb || (idb = new Promise((ok) => {
    try { const r = indexedDB.open('rl-mapmaker', 1); r.onupgradeneeded = () => r.result.createObjectStore('models'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); }
  }));
  const idbGet = (id) => db().then((d) => (d ? new Promise((ok) => { try { const q = d.transaction('models').objectStore('models').get(id); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch (e) { ok(null); } }) : null));
  const idbPut = (id, buf) => db().then((d) => d && new Promise((ok) => { try { const t = d.transaction('models', 'readwrite'); t.objectStore('models').put(buf, id); t.oncomplete = () => ok(true); t.onerror = () => ok(false); } catch (e) { ok(false); } }));
  // (from disk, the approved maps' models packed into the game: js/embedded-community.js, loaded the first time)
  let embedP = null;
  const embed = () => embedP || (embedP = new Promise((ok) => {
    if (BL.EMBED_COMMUNITY || location.protocol !== 'file:' || !(BL.COMMUNITY_MAPS || []).length) { ok(); return; }
    if (window.BL_BOOT && window.BL_BOOT.loadScript) { window.BL_BOOT.loadScript('js/embedded-community.js', ok, ok); return; }
    const s = document.createElement('script'); s.src = 'js/embedded-community.js'; s.onload = ok; s.onerror = ok; document.head.appendChild(s);
  }));
  async function bytesOf(id) {
    if (mem[id]) return mem[id];
    await embed();
    let b = await idbGet(id);
    if (!b && BL.EMBED_COMMUNITY && BL.EMBED_COMMUNITY[id]) { try { b = await (await fetch(BL.EMBED_COMMUNITY[id])).arrayBuffer(); } catch (e) { b = null; } }
    if (!b && BL.Cloud) { try { const r = await fetch(BL.Cloud.URL + '/api/maps/model/' + id); if (r.ok) b = await r.arrayBuffer(); } catch (e) { b = null; } }
    if (b) mem[id] = b;
    return b;
  }
  const tris = (scene) => { let n = 0; scene.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return Math.round(n); };
  function parseGlb(buf) {
    return new Promise((ok, bad) => {
      try {
        new THREE.GLTFLoader().parse(buf.slice(0), '', (gltf) => {
          gltf.scene.traverse((o) => {
            if (o.geometry) o.geometry.userData.shared = true;
            const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
            for (const m of ms) { m.userData.shared = true; if (m.map) m.map.userData.shared = true; }
          });
          gltf.userData = gltf.userData || {}; gltf.userData.tris = tris(gltf.scene);
          ok(gltf);
        }, (e) => bad(e));
      } catch (e) { bad(e); }
    });
  }
  // a model by its reference: 'k:<path>' (one of ours) or 'u:<sha256>' (imported); cb(gltf or null)
  MM.load = function (ref, cb) {
    if (/^k:/.test(ref)) {
      const url = ref.slice(2), kit = /^assets\/kits\/([^/]+)\//.exec(url);
      const go = () => BL.Models.loadGLTF(url, (g) => cb(g), () => cb(null));
      if (kit && BL.HQ && BL.HQ.kit) BL.HQ.kit(kit[1], go); else go();
      return;
    }
    const id = ref.slice(2), c = parsed[id];
    if (c) { if (c.gltf) cb(c.gltf); else if (c.failed) cb(null); else c.cbs.push(cb); return; }
    const e = parsed[id] = { gltf: null, cbs: [cb], failed: false };
    const M = BL.Models;
    M.loading = (M.loading || 0) + 1;
    bytesOf(id).then((b) => (b ? parseGlb(b) : Promise.reject(new Error('missing')))).then((g) => { e.gltf = g; }, () => { e.failed = true; })
      .then(() => { M.loading = Math.max(0, M.loading - 1); const cbs = e.cbs; e.cbs = []; cbs.forEach((f) => f(e.gltf)); });
  };
  // the height a model is drawn at (h) over its own height
  const boxOf = (gltf) => { if (!gltf.userData) gltf.userData = {}; if (!gltf.userData.box) { gltf.scene.updateMatrixWorld(true); gltf.userData.box = new THREE.Box3().setFromObject(gltf.scene); } return gltf.userData.box; };

  // ---------- a community map's objects in the stadium (js/arena.js) ----------
  const _m = new THREE.Matrix4(), _p = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3(), _v = new V3(), _Y = new V3(0, 1, 0);
  MM.place = function (root, map, H, low) {
    if (!map.objects || !map.objects.length || map.editing) return;
    const potato = BL.App && BL.App.potato;
    const list = map.objects.slice(0, potato ? 120 : low ? 250 : 400), by = {};
    for (const o of list) (by[o.m] = by[o.m] || []).push(o);
    for (const ref in by) {
      MM.load(ref, (gltf) => {
        if (!gltf || H.disposed) return;
        // (Very Low: an imported model heavier than an old Chromebook wants is drawn as a box of its size and colour)
        if (potato && /^u:/.test(ref) && gltf.userData.tris > 6000) { boxes(root, gltf, by[ref]); return; }
        instance(root, gltf, by[ref], low);
      });
    }
  };
  function instance(root, gltf, list, low) {
    const box = boxOf(gltf), hgt = Math.max(0.01, box.max.y - box.min.y), meshes = [];
    gltf.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
    for (const mesh of meshes) {
      const src = mesh.material;
      if (!src || Array.isArray(src)) continue;
      const mat = low ? new THREE.MeshLambertMaterial({ color: src.color ? src.color.clone() : 0xffffff, map: src.map || null, transparent: !!src.transparent, opacity: src.opacity }) : src;
      const im = new THREE.InstancedMesh(mesh.geometry, mat, list.length);
      list.forEach((o, i) => {
        const k = o.h / hgt;
        _q.setFromAxisAngle(_Y, o.r);
        _p.compose(_v.set(o.x, -0.56 - box.min.y * k + o.y, o.z), _q, _s.set(k, k, k));
        _m.multiplyMatrices(_p, mesh.matrixWorld);
        im.setMatrixAt(i, _m);
      });
      im.frustumCulled = false;
      root.add(im);
    }
  }
  function boxes(root, gltf, list) {
    const box = boxOf(gltf), sz = box.getSize(new V3()), hgt = Math.max(0.01, sz.y);
    let c = new THREE.Color(0.6, 0.6, 0.6);
    gltf.scene.traverse((o) => { if (o.isMesh && o.material && o.material.color) c = o.material.color.clone(); });
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: c }), list.length);
    list.forEach((o, i) => { const k = o.h / hgt; _q.setFromAxisAngle(_Y, o.r); _m.compose(_v.set(o.x, -0.56 + o.y, o.z), _q, _s.set(sz.x * k, o.h, sz.z * k)); im.setMatrixAt(i, _m); });
    root.add(im);
  }

  // ---------- community maps in the game ----------
  const CACHE = 'rl_cmaps';
  function register(list, fromServer) {
    const ids = new Set();
    for (const e of list || []) {
      if (!e || !e.id || !e.map) continue;
      const id = 'cm_' + String(e.id).replace(/[^a-z0-9]/gi, '').slice(0, 12);
      ids.add(id);
      const old = BL.MAP_BY_ID[id];
      if (old && old.cmVersion === e.version) continue;
      const m = MM.toMap(e.map, id, text(e.author, 16));
      m.cmVersion = e.version || 1;
      const i = BL.MAPS.findIndex((x) => x.id === id);
      if (i >= 0) BL.MAPS[i] = m; else BL.MAPS.push(m);
      BL.MAP_BY_ID[id] = m;
    }
    // (a map the owner took out again leaves too, once the cloud has said so)
    if (fromServer) for (let i = BL.MAPS.length - 1; i >= 0; i--) { const m = BL.MAPS[i]; if (m.community && !ids.has(m.id) && !(BL.COMMUNITY_MAPS || []).some((e) => 'cm_' + e.id === m.id)) { BL.MAPS.splice(i, 1); delete BL.MAP_BY_ID[m.id]; } }
  }
  MM.community = () => BL.MAPS.filter((m) => m.community);
  register(BL.COMMUNITY_MAPS || [], false);
  try { register(JSON.parse(localStorage.getItem(CACHE) || '[]'), false); } catch (e) { /* none yet */ }
  MM.sync = async function () {
    if (!BL.Cloud) return;
    try {
      const j = await BL.Cloud.get('/api/maps');
      register(j.maps || [], true);
      try { localStorage.setItem(CACHE, JSON.stringify(j.maps || [])); } catch (e) { /* storage full */ }
    } catch (e) { /* offline */ }
    await MM.checkMine();
    if (BL.Menu && BL.Menu.screen === 'mapmaker') BL.Menu.render();
  };
  setTimeout(() => MM.sync(), 4000);
  setInterval(() => { if (!BL.game) MM.sync(); }, 600000);

  // ---------- your drafts ----------
  const store = () => { const p = S().p; p.mapmaker = p.mapmaker || {}; const k = p.mapmaker; k.drafts = k.drafts || []; k.models = k.models || []; return k; };
  MM.drafts = () => store().drafts;
  MM.models = () => store().models;
  MM.draft = (uid) => store().drafts.find((d) => d.uid === uid) || null;
  MM.saveDraft = function (uid, json) {
    const L = store().drafts;
    let d = L.find((x) => x.uid === uid);
    if (!d) { d = { uid: uid || U.uid(), json: null, updated: 0, sub: null }; L.unshift(d); }
    d.json = cleanMap(json); d.updated = Date.now();
    if (d.sub && d.sub.status === 'approved') d.changed = true;
    S().save();
    return d;
  };
  MM.removeDraft = (uid) => { const L = store().drafts, i = L.findIndex((x) => x.uid === uid); if (i >= 0) { L.splice(i, 1); S().save(); } };
  const who = () => ({ code: BL.Friends.code(), key: BL.Cloud.key('mailKey') });
  // import a .glb: checked (size, kind, triangles), kept in this browser, added to MY MODELS
  MM.importFile = async function (file) {
    if (!file) throw new Error('No file.');
    if (!/\.glb$/i.test(file.name)) throw new Error('Pick a .glb model (binary glTF). A .gltf with separate files won\'t do: export it as .glb.');
    if (file.size > 3 * 1024 * 1024) throw new Error('That model is over 3 MB: make it smaller (fewer triangles, smaller textures) first.');
    const buf = await file.arrayBuffer(), dv = new DataView(buf);
    if (buf.byteLength < 20 || dv.getUint32(0, true) !== 0x46546c67 || dv.getUint32(4, true) !== 2) throw new Error('That isn\'t a glTF 2.0 .glb file.');
    const gltf = await parseGlb(buf).catch(() => { throw new Error('That model wouldn\'t load.'); });
    if (gltf.userData.tris > 60000) throw new Error('That model has ' + gltf.userData.tris + ' triangles: 60,000 at most (old Chromebooks have to draw it).');
    const id = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf)), (b) => b.toString(16).padStart(2, '0')).join('');
    mem[id] = buf; parsed[id] = { gltf, cbs: [], failed: false };
    await idbPut(id, buf);
    const L = store().models;
    if (!L.some((x) => x.id === id)) L.unshift({ id, name: text(file.name.replace(/\.glb$/i, ''), 24) || 'Model', tris: gltf.userData.tris, size: buf.byteLength });
    S().save();
    return id;
  };
  // send a draft in: its imported models first, then the map; pending until the owner looks
  MM.submit = async function (uid) {
    const d = MM.draft(uid);
    if (!d) throw new Error('No such map.');
    if (!BL.Friends || !BL.Cloud) throw new Error('Not online.');
    const w = who();
    await BL.Cloud.post('/api/mail/claim', w).catch((e) => { throw new Error(e.message); });
    const ids = [...new Set(d.json.objects.map((o) => o.m).filter((m) => /^u:/.test(m)).map((m) => m.slice(2)))];
    for (const id of ids) {
      const b = await bytesOf(id);
      if (!b) throw new Error('An imported model is missing from this browser: import it again.');
      let r;
      try { r = await fetch(BL.Cloud.URL + '/api/maps/model', { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'x-rl-code': w.code, 'x-rl-key': w.key }, body: b }); } catch (e) { throw new Error('Could not reach the cloud (are you online?).'); }
      if (!r.ok) { let j = {}; try { j = await r.json(); } catch (e) { /* */ } throw new Error(j.error || 'Upload failed (' + r.status + ').'); }
    }
    const keep = d.sub && d.sub.status !== 'approved' ? d.sub.id : undefined;
    const j = await BL.Cloud.post('/api/maps/submit', Object.assign({ map: d.json, id: keep, authorName: S().p.name }, w));
    d.sub = { id: j.id, status: 'pending', note: '' }; d.changed = false;
    S().save();
    return j.id;
  };
  // how your sent-in maps stand (a toast when one's been looked at)
  MM.checkMine = async function () {
    const L = store().drafts.filter((d) => d.sub);
    if (!L.length || !BL.Cloud || !BL.Friends) return;
    try {
      const j = await BL.Cloud.post('/api/maps/mine', who());
      for (const r of j.maps || []) {
        const d = L.find((x) => x.sub.id === r.id);
        if (!d || d.sub.status === r.status) continue;
        d.sub.status = r.status; d.sub.note = r.note || '';
        if (BL.Menu && BL.Menu.toast) BL.Menu.toast(r.status === 'approved' ? 'Your map ' + r.name + ' was approved: it\'s in the game now!' : 'Your map ' + r.name + ' wasn\'t approved' + (r.note ? ': ' + r.note : ''));
      }
      S().save();
    } catch (e) { /* offline */ }
  };
  MM.withdraw = async function (uid) { const d = MM.draft(uid); if (d && d.sub) { await BL.Cloud.post('/api/maps/withdraw', Object.assign({ id: d.sub.id }, who())); d.sub = null; S().save(); } };
  // the owner's side
  MM.queue = () => BL.Cloud.post('/api/maps/queue', { owner: S().p.ownerCode });
  MM.decide = (id, ok, note) => BL.Cloud.post('/api/maps/decide', { owner: S().p.ownerCode, id, ok: !!ok, note: note || '' }).then(() => MM.sync());
  MM.unlist = (id, note) => BL.Cloud.post('/api/maps/unlist', { owner: S().p.ownerCode, id, note: note || '' }).then(() => MM.sync());

  // ---------- playing a map ----------
  const me = () => [{ id: 0, name: S().p.name, team: 0, isLocal: true, loadout: S().resolveLoadout() }];
  MM.play = function (mapId) { if (BL.Menu) BL.Menu.closeOverlay(); BL.App.startMatch({ mode: 'freeplay', mapId, mutators: BL.defaultMutators(), players: me(), ranked: null, botSkill: 0.5 }); };
  MM.test = function (json) { BL.MAP_BY_ID.mm_test = MM.toMap(json, 'mm_test', S().p.name); MM.play('mm_test'); };
  MM.edit = function (uid, cam, tab) {
    const d = uid ? MM.draft(uid) : null, json = d ? d.json : MM.blank();
    const m = MM.toMap(json, 'mm_edit', S().p.name); m.editing = true;
    BL.MAP_BY_ID.mm_edit = m;
    if (BL.Menu) BL.Menu.closeOverlay();
    BL.App.startMatch({ mode: 'freeplay', mapId: 'mm_edit', mutators: BL.defaultMutators(), players: me(), ranked: null, botSkill: 0.5, mapEdit: { uid: d ? d.uid : null, json: JSON.parse(JSON.stringify(json)), cam: cam || null, tab: tab || 'objects' } });
  };

  // ---------- the editor ----------
  MM.editStart = function (g, cfg) {
    const E = g.mapEdit = { uid: cfg.uid, json: cfg.json, sel: -1, tool: null, cat: 'nature', tab: cfg.tab || 'objects', cam: cfg.cam || { x: 0, z: 0, yaw: 0.7, pitch: 0.95, dist: 230 }, objs: [], keys: {}, dirty: false };
    if (g.headless) return E;
    E.group = new THREE.Group(); E.group.name = 'mapedit';
    g.scene.add(E.group);
    E.json.objects.forEach((o, i) => addObj(E, i));
    const cam = BL.App.camera;
    g.updateCamera = () => camApply(E, cam);
    g.applyLocalInput = () => {}; // (the car doesn't drive while you edit)
    if (g.local && g.local.model) g.local.model.group.visible = false;
    panel(g, E); bind(g, E);
    return E;
  };
  MM.editTick = function (g, dt) {
    const E = g.mapEdit; if (!E || g.headless) return;
    const c = g.local; if (c) { c.vel.set(0, 0, 0); if (c.angVel) c.angVel.set(0, 0, 0); if (c.model) c.model.group.visible = false; }
    if (g.ball) { g.ball.frozen = 1e9; g.ball.vel.set(0, 0, 0); }
    // WASD / arrows pan the camera along the ground, faster when it's further out
    const k = E.keys, sp = E.cam.dist * 0.9 * dt, fx = Math.sin(E.cam.yaw), fz = Math.cos(E.cam.yaw);
    const f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0), r = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0);
    if (f || r) { E.cam.x = U.clamp(E.cam.x - (fx * f - fz * r) * sp, -800, 800); E.cam.z = U.clamp(E.cam.z - (fz * f + fx * r) * sp, -800, 800); }
    if (E.helper) E.helper.update();
  };
  MM.cleanup = function (g) {
    const E = g.mapEdit; if (!E) return;
    if (E.unbind) E.unbind();
    if (E.panel && E.panel.parentNode) E.panel.parentNode.removeChild(E.panel);
    if (E.group && E.group.parent) E.group.parent.remove(E.group);
    if (E.helper && E.helper.parent) E.helper.parent.remove(E.helper);
    g.mapEdit = null;
  };
  function camApply(E, cam) {
    const C = E.cam, cp = Math.cos(C.pitch), sp = Math.sin(C.pitch);
    cam.up.set(0, 1, 0);
    cam.position.set(C.x + Math.sin(C.yaw) * cp * C.dist, Math.max(4, sp * C.dist), C.z + Math.cos(C.yaw) * cp * C.dist);
    cam.lookAt(C.x, 0, C.z);
  }
  // one object in the editor: its own group (a box until the model has loaded)
  function addObj(E, i) {
    const o = E.json.objects[i], grp = new THREE.Group();
    grp.userData.i = i;
    const ph = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffd23f, wireframe: true }));
    ph.scale.set(o.h * 0.5, o.h, o.h * 0.5); ph.position.y = o.h / 2; grp.add(ph);
    E.group.add(grp); E.objs[i] = grp;
    posObj(E, i);
    MM.load(o.m, (gltf) => {
      if (!gltf || E.objs[i] !== grp) return;
      const box = boxOf(gltf), hgt = Math.max(0.01, box.max.y - box.min.y), inst = gltf.scene.clone(true);
      inst.userData.k = 1 / hgt; inst.userData.minY = box.min.y;
      grp.remove(ph); ph.geometry.dispose(); ph.material.dispose();
      grp.add(inst); grp.userData.model = inst;
      posObj(E, i);
    });
  }
  function posObj(E, i) {
    const o = E.json.objects[i], grp = E.objs[i];
    if (!grp) return;
    const inst = grp.userData.model;
    if (inst) { const k = o.h * inst.userData.k; inst.scale.setScalar(k); inst.position.y = -inst.userData.minY * k; }
    else if (grp.children[0]) { grp.children[0].scale.set(o.h * 0.5, o.h, o.h * 0.5); grp.children[0].position.y = o.h / 2; }
    grp.position.set(o.x, -0.56 + o.y, o.z); grp.rotation.set(0, o.r, 0);
    grp.updateMatrixWorld(true);
  }
  function rebuildObjs(E) {
    for (const g of E.objs) if (g) E.group.remove(g);
    E.objs = [];
    E.json.objects.forEach((o, i) => addObj(E, i));
  }
  function select(g, E, i) {
    E.sel = i;
    if (E.helper && E.helper.parent) E.helper.parent.remove(E.helper);
    E.helper = null;
    if (i >= 0 && E.objs[i]) { E.helper = new THREE.BoxHelper(E.objs[i], 0xffd23f); g.scene.add(E.helper); }
    selPanel(E);
  }
  // (scenery only: never on the pitch, the goals or the walls)
  function keepOff(x, z) {
    const A = BL.Physics.arena || { hw: 41, hl: 51 }, mx = A.hw + 6, mz = A.hl + 16;
    if (Math.abs(x) < mx && Math.abs(z) < mz) { const dx = mx - Math.abs(x), dz = mz - Math.abs(z); if (dx < dz) x = Math.sign(x || 1) * mx; else z = Math.sign(z || 1) * mz; }
    const r = Math.hypot(x, z); if (r > 860) { x *= 860 / r; z *= 860 / r; }
    return [Math.round(x * 10) / 10, Math.round(z * 10) / 10];
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new V3(0, 1, 0), 0.56);
  function aim(ev) { const el = BL.App.renderer.domElement, rc = el.getBoundingClientRect(); ndc.set(((ev.clientX - rc.left) / rc.width) * 2 - 1, -((ev.clientY - rc.top) / rc.height) * 2 + 1); ray.setFromCamera(ndc, BL.App.camera); }
  function groundHit() { const p = new V3(); return ray.ray.intersectPlane(ground, p) ? p : null; }
  function bind(g, E) {
    const el = BL.App.renderer.domElement;
    let orbit = null, drag = null;
    const down = (ev) => {
      if (ev.target !== el) return;
      aim(ev);
      if (ev.button === 2 || ev.button === 1) { orbit = { x: ev.clientX, y: ev.clientY, yaw: E.cam.yaw, pitch: E.cam.pitch }; ev.preventDefault(); return; }
      if (ev.button !== 0) return;
      const hits = ray.intersectObjects(E.objs.filter(Boolean), true);
      if (hits.length) {
        let o = hits[0].object; while (o && o.userData.i === undefined) o = o.parent;
        if (o) { select(g, E, o.userData.i); const p = groundHit(), ob = E.json.objects[o.userData.i]; if (p) drag = { i: o.userData.i, dx: ob.x - p.x, dz: ob.z - p.z }; return; }
      }
      const p = groundHit();
      if (E.tool && p) {
        const it = MM.CATALOG.find((x) => x.ref === E.tool), mine = !it && MM.models().find((x) => 'u:' + x.id === E.tool);
        if (E.json.objects.length >= 400) { BL.Menu.toast('400 objects is the most a map can have'); return; }
        const [x, z] = keepOff(p.x, p.z);
        E.json.objects.push({ m: E.tool, x, z, y: 0, r: Math.round((Math.random() - 0.5) * 6.28 * 100) / 100, h: it ? it.h : mine ? 10 : 6 });
        const i = E.json.objects.length - 1;
        addObj(E, i); select(g, E, i); E.dirty = true; counts(E);
        drag = { i, dx: 0, dz: 0 };
        return;
      }
      select(g, E, -1);
    };
    const move = (ev) => {
      if (orbit) { E.cam.yaw = orbit.yaw - (ev.clientX - orbit.x) * 0.006; E.cam.pitch = U.clamp(orbit.pitch + (ev.clientY - orbit.y) * 0.005, 0.15, 1.5); return; }
      if (drag) { aim(ev); const p = groundHit(); if (!p) return; const o = E.json.objects[drag.i]; [o.x, o.z] = keepOff(p.x + drag.dx, p.z + drag.dz); posObj(E, drag.i); E.dirty = true; }
    };
    const up = () => { orbit = null; if (drag) selPanel(E); drag = null; };
    const wheel = (ev) => { if (ev.target !== el) return; ev.preventDefault(); E.cam.dist = U.clamp(E.cam.dist * (ev.deltaY > 0 ? 1.12 : 1 / 1.12), 25, 750); };
    const ctx = (ev) => { if (ev.target === el) ev.preventDefault(); };
    const typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT'); };
    const kd = (ev) => {
      if (typing()) return;
      const k = ev.key.toLowerCase(); E.keys[k] = true;
      const o = E.sel >= 0 ? E.json.objects[E.sel] : null;
      if (!o) return;
      if (k === 'delete' || k === 'backspace') { delSel(g, E); ev.preventDefault(); }
      else if (k === 'q' || k === 'e') { o.r = Math.round(((o.r + (k === 'q' ? 0.2618 : -0.2618) + 9.42478) % 6.28319 - 3.14159) * 100) / 100; posObj(E, E.sel); selPanel(E); }
      else if (k === 'r' || k === 'f') { o.y = U.clamp(o.y + (k === 'r' ? 1 : -1), -30, 300); posObj(E, E.sel); selPanel(E); }
      else if (k === 'z' || k === 'x') { o.h = U.clamp(Math.round(o.h * (k === 'x' ? 1.1 : 1 / 1.1) * 10) / 10, 0.2, 400); posObj(E, E.sel); selPanel(E); }
      else if (k === 'c') dupSel(g, E);
      E.dirty = true;
    };
    const ku = (ev) => { E.keys[ev.key.toLowerCase()] = false; };
    window.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    el.addEventListener('wheel', wheel, { passive: false }); window.addEventListener('contextmenu', ctx);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    E.unbind = () => {
      window.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      el.removeEventListener('wheel', wheel); window.removeEventListener('contextmenu', ctx);
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
    };
  }
  function delSel(g, E) { if (E.sel < 0) return; E.json.objects.splice(E.sel, 1); rebuildObjs(E); select(g, E, -1); E.dirty = true; counts(E); }
  function dupSel(g, E) {
    if (E.sel < 0 || E.json.objects.length >= 400) return;
    const o = Object.assign({}, E.json.objects[E.sel]); [o.x, o.z] = keepOff(o.x + o.h * 0.6 + 3, o.z + 3);
    E.json.objects.push(o); addObj(E, E.json.objects.length - 1); select(g, E, E.json.objects.length - 1); counts(E);
  }

  // ---------- the editor's panel ----------
  const esc = (s) => U.esc ? U.esc(String(s)) : String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
  const LAYER_NAMES = { hills: 'Hills', mountains: 'Mountains', city: 'City skyline', woods: 'Woods', pines: 'Pine forest', dunes: 'Dunes', mesas: 'Mesas', volcano: 'Volcanoes', peak: 'Big peak', farm: 'Farms', cranes: 'Harbour cranes' };
  const GROUND_NAMES = { '': 'The base arena\'s', grass: 'Grass', rocks: 'Rocks', brick: 'Brick gravel', sandgravel: 'Sandy gravel', snow: 'Snow', mud: 'Cracked mud' };
  function panel(g, E) {
    const p = document.createElement('div');
    p.className = 'mm-panel rl';
    document.body.appendChild(p);
    E.panel = p;
    p.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    p.addEventListener('click', (ev) => { const b = ev.target.closest('[data-mm]'); if (b) act(g, E, b.dataset.mm, b.dataset.arg); });
    p.addEventListener('input', (ev) => field(g, E, ev.target));
    p.addEventListener('change', (ev) => { if (ev.target.type === 'file') importNow(g, E, ev.target); else field(g, E, ev.target); });
    draw(g, E);
  }
  function draw(g, E) {
    const j = E.json, T = E.tab;
    const tabs = [['objects', 'OBJECTS'], ['map', 'MAP']].map(([k, l]) => `<button class="mm-tab ${T === k ? 'on' : ''}" data-mm="tab" data-arg="${k}">${l}</button>`).join('');
    let body = '';
    if (T === 'objects') {
      const cats = MM.CATS.map(([k, l]) => `<button class="mm-chip ${E.cat === k ? 'on' : ''}" data-mm="cat" data-arg="${k}">${l}</button>`).join('');
      const items = E.cat === 'mine' ? MM.models().map((m) => ({ ref: 'u:' + m.id, name: m.name, sub: Math.round(m.size / 1024) + ' KB' })) : MM.CATALOG.filter((x) => x.cat === E.cat);
      body = `<div class="mm-chips">${cats}</div>
        ${E.cat === 'mine' ? `<label class="mm-imp rl-btn hot">IMPORT .GLB<input type="file" accept=".glb" hidden></label><small class="muted">Your own 3D models (.glb, up to 3 MB and 60,000 triangles). They go up with the map when you send it in.</small>` : ''}
        <div class="mm-grid">${items.map((it) => `<button class="mm-item ${E.tool === it.ref ? 'on' : ''}" data-mm="tool" data-arg="${esc(it.ref)}">${esc(it.name)}${it.sub ? '<small>' + it.sub + '</small>' : ''}</button>`).join('') || '<p class="muted small">Nothing here yet.</p>'}</div>
        <div class="mm-sel" id="mmSel"></div>`;
    } else {
      const b = (BL.MAP_BY_ID[j.base] || {});
      body = `<div class="mm-form">
        <label>Name</label><input data-f="name" maxlength="32" value="${esc(j.name)}">
        <label>Description</label><input data-f="desc" maxlength="120" value="${esc(j.desc)}">
        <label>Base arena</label><select data-f="base">${MM.bases().map((m) => opt(m.id, m.name, j.base)).join('')}</select>
        <label>Keep its scenery</label><input type="checkbox" data-f="keepDecor" ${j.keepDecor ? 'checked' : ''}>
        <label>Time of day</label><select data-f="time">${MM.TIMES.map((t) => opt(t, t[0].toUpperCase() + t.slice(1), j.time)).join('')}</select>
        <label>Sky (top / horizon)</label><span><input type="color" data-f="sky0" value="${j.sky[0]}"><input type="color" data-f="sky1" value="${j.sky[1]}"></span>
        <label>Haze</label><input type="color" data-f="fog" value="${j.fog}">
        <label>Clouds</label><input type="range" min="0" max="1" step="0.05" data-f="look.clouds" value="${j.look.clouds}">
        <label>Stars</label><input type="range" min="0" max="1" step="0.05" data-f="look.stars" value="${j.look.stars}">
        <label>Aurora</label><input type="range" min="0" max="1" step="0.05" data-f="look.aurora" value="${j.look.aurora}">
        <label>Moon</label><input type="checkbox" data-f="look.moon" ${j.look.moon ? 'checked' : ''}>
        <label>Horizon glow</label><span><input type="color" data-f="look.glow" value="${j.look.glow}"><input type="range" min="0" max="0.6" step="0.02" data-f="look.glowAmt" value="${j.look.glowAmt}"></span>
        <label>Pitch</label><select data-f="floor.type">${MM.FLOORS.map((t) => opt(t, t[0].toUpperCase() + t.slice(1), j.floor.type)).join('')}</select>
        <label>Pitch colours</label><span><input type="color" data-f="floor.a" value="${j.floor.a}"><input type="color" data-f="floor.b" value="${j.floor.b}"><input type="color" data-f="floor.line" value="${j.floor.line}"></span>
        <label>Ground outside</label><select data-f="ground">${MM.GROUNDS.map((t) => opt(t, GROUND_NAMES[t], j.ground)).join('')}</select>
        <label>Weather</label><select data-f="weather">${MM.WEATHER.map((t) => opt(t, t[0].toUpperCase() + t.slice(1), j.weather)).join('')}</select>
        </div>
        <div class="mm-sec">DISTANT SCENERY <small>up to 3 rings round the stadium</small></div>
        ${j.layers.map((L, i) => `<div class="mm-layer"><select data-f="layer.${i}.k">${MM.LAYERS.map((k) => opt(k, LAYER_NAMES[k], L.k)).join('')}</select><input type="color" data-f="layer.${i}.col" value="${L.col}"><input type="range" min="40" max="600" step="10" data-f="layer.${i}.H" value="${L.H}" title="Height"><label><input type="checkbox" data-f="layer.${i}.snow" ${L.snow ? 'checked' : ''}>snow</label><label><input type="checkbox" data-f="layer.${i}.lights" ${L.lights ? 'checked' : ''}>lights</label><button class="mm-x" data-mm="dropLayer" data-arg="${i}">✕</button></div>`).join('')}
        ${j.layers.length < 3 ? '<button class="rl-btn" data-mm="addLayer">ADD A RING</button>' : ''}
        <p class="muted small">${esc(b.name || '')} is the stadium it's built on. Changes to the map show when you press APPLY.</p>
        <button class="rl-btn hot" data-mm="apply">APPLY</button>`;
    }
    E.panel.innerHTML = `<div class="mm-head"><b>MAP CREATOR</b><small id="mmCount"></small></div><div class="mm-tabs">${tabs}</div><div class="mm-body">${body}</div>
      <div class="mm-foot"><button class="rl-btn" data-mm="save">SAVE</button><button class="rl-btn" data-mm="test">TEST DRIVE</button><button class="rl-btn" data-mm="exit">EXIT</button></div>
      <p class="mm-help muted small">Click the ground to place the picked object. Click an object to pick it, drag to move it. Right-drag turns the view, the wheel zooms, WASD moves. Picked object: Q / E turn, R / F up and down, Z / X size, C copy, Delete removes.</p>`;
    counts(E); selPanel(E);
  }
  function counts(E) { const el = document.getElementById('mmCount'); if (el) el.textContent = E.json.objects.length + ' / 400 objects'; }
  function selPanel(E) {
    const el = document.getElementById('mmSel'); if (!el) return;
    const o = E.sel >= 0 ? E.json.objects[E.sel] : null;
    if (!o) { el.innerHTML = '<p class="muted small">No object picked.</p>'; return; }
    const it = MM.CATALOG.find((x) => x.ref === o.m), mine = MM.models().find((x) => 'u:' + x.id === o.m);
    el.innerHTML = `<b>${esc(it ? it.name : mine ? mine.name : 'Model')}</b>
      <label>Size <small>${o.h} m</small></label><input type="range" min="0.5" max="${it && /skyscraper/.test(it.ref) ? 200 : 120}" step="0.5" data-f="sel.h" value="${o.h}">
      <label>Turn</label><input type="range" min="-3.14" max="3.14" step="0.01" data-f="sel.r" value="${o.r}">
      <label>Height off the ground <small>${o.y} m</small></label><input type="range" min="-10" max="120" step="0.5" data-f="sel.y" value="${o.y}">
      <div class="row"><button class="rl-btn" data-mm="dup">COPY</button><button class="rl-btn warn" data-mm="del">DELETE</button></div>`;
  }
  function field(g, E, t) {
    const f = t.dataset.f; if (!f) return;
    const j = E.json, v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;
    if (f.startsWith('sel.')) { const o = E.json.objects[E.sel]; if (!o) return; o[f.slice(4)] = v; posObj(E, E.sel); if (E.helper) E.helper.update(); const lab = t.previousElementSibling && t.previousElementSibling.querySelector('small'); if (lab) lab.textContent = v + ' m'; E.dirty = true; return; }
    // (a new time of day brings its own sky, haze, stars and moon; a new base arena its colours: both can be changed after)
    if (f === 'time') {
      const P = { day: [['#2f80e6', '#cfe8ff'], '#b8d8f8', 0, false], dusk: [['#4b2f86', '#ff9a5a'], '#e8a07a', 0.1, false], night: [['#030714', '#1a2648'], '#0a1020', 0.8, true] }[v];
      j.time = v; if (P) { j.sky = P[0].slice(); j.fog = P[1]; j.look.stars = P[2]; j.look.moon = P[3]; }
      E.dirty = true; draw(g, E); return;
    }
    if (f === 'base') {
      const b = BL.MAP_BY_ID[v];
      j.base = v;
      if (b) { j.sky = b.sky.slice(); j.fog = b.fog; j.time = b.time || 'day'; j.floor.type = MM.FLOORS.indexOf(b.floor.type) >= 0 ? b.floor.type : 'grass'; j.floor.a = col(b.floor.a, j.floor.a); j.floor.b = col(b.floor.b, j.floor.b); }
      E.dirty = true; draw(g, E); return;
    }
    if (f === 'sky0') j.sky[0] = v; else if (f === 'sky1') j.sky[1] = v;
    else if (f.startsWith('layer.')) { const [, i, k] = f.split('.'); if (j.layers[+i]) j.layers[+i][k] = v; }
    else if (f.indexOf('.') > 0) { const [a, k] = f.split('.'); j[a][k] = v; }
    else j[f] = v;
    E.dirty = true;
  }
  async function importNow(g, E, input) {
    const file = input.files && input.files[0]; input.value = '';
    try { const id = await MM.importFile(file); E.tool = 'u:' + id; draw(g, E); BL.Menu.toast('Imported: click the ground to place it'); } catch (e) { BL.Menu.toast(e.message || String(e)); }
  }
  function saveNow(E) { const d = MM.saveDraft(E.uid, E.json); E.uid = d.uid; E.dirty = false; return d; }
  function act(g, E, a, arg) {
    if (a === 'tab') { E.tab = arg; draw(g, E); }
    else if (a === 'cat') { E.cat = arg; draw(g, E); }
    else if (a === 'tool') { E.tool = E.tool === arg ? null : arg; draw(g, E); }
    else if (a === 'del') delSel(g, E);
    else if (a === 'dup') dupSel(g, E);
    else if (a === 'addLayer') { if (E.json.layers.length < 3) E.json.layers.push({ k: 'hills', col: '#8a9aa8', H: 150, seed: 1 + Math.floor(Math.random() * 999), snow: false, lights: false }); draw(g, E); }
    else if (a === 'dropLayer') { E.json.layers.splice(+arg, 1); draw(g, E); }
    else if (a === 'save') { saveNow(E); BL.Menu.toast('Saved: ' + E.json.name); }
    else if (a === 'apply') { E.json = cleanMap(E.json); saveNow(E); const cam = Object.assign({}, E.cam), uid = E.uid; BL.App.endGame(); setTimeout(() => MM.edit(uid, cam, 'map'), 60); }
    else if (a === 'test') { E.json = cleanMap(E.json); saveNow(E); const json = E.json; BL.App.endGame(); setTimeout(() => MM.test(json), 60); }
    else if (a === 'exit') { saveNow(E); BL.App.endGame(); setTimeout(() => { if (BL.Menu) BL.Menu.show('mapmaker'); }, 60); }
  }

  // ---------- the MAP CREATOR screen ----------
  const hook = () => {
    const M = BL.Menu, X = M && M._x;
    if (!X || !X.SCREENS || !X.ACT) return false;
    const A = X.ACT, re = () => M.render();
    const btn = (l, act, arg, cls) => `<button class="rl-btn ${cls || ''}" data-act="${act}" data-arg="${esc(arg || '')}">${l}</button>`;
    const ST = { pending: ['WITH THE OWNER', '#ffd23f'], approved: ['IN THE GAME', '#7dff9a'], rejected: ['NOT APPROVED', '#ff8a8a'] };
    X.SCREENS.mapmaker = () => {
      const owner = !!(BL.Owner && BL.Owner.is()), L = MM.drafts(), cm = MM.community();
      const rows = L.map((d) => {
        const st = d.sub ? ST[d.sub.status] || ['SENT', '#cfe0ff'] : null;
        return `<div class="mm-row"><div class="mm-rn"><b>${esc(d.json.name)}</b><small>${d.json.objects.length} objects • ${esc(d.json.time)} • ${new Date(d.updated).toLocaleDateString()}</small>
          ${st ? `<em style="color:${st[1]}">${st[0]}${d.sub.note ? ' • ' + esc(d.sub.note) : ''}</em>` : ''}</div>
          <div class="mm-ra">${btn('EDIT', 'mmEdit', d.uid, 'hot')}${btn('TEST DRIVE', 'mmTest', d.uid)}${d.sub && d.sub.status === 'approved' && !d.changed ? '' : btn(d.sub && d.sub.status === 'pending' ? 'SEND AGAIN' : 'SUBMIT FOR REVIEW', 'mmSubmit', d.uid)}${btn('DELETE', 'mmDel', d.uid, 'warn')}</div></div>`;
      }).join('');
      return `<div class="rl-panel mm-screen"><h2>MAP CREATOR <small>build an arena, send it to the owner, play it once it's approved</small></h2>
        <div class="row">${btn('NEW MAP', 'mmNew', '', 'hot')}${owner ? btn('REVIEW QUEUE', 'mmQueue') : ''}</div>
        <div class="mm-sec">YOUR MAPS</div>${rows || '<p class="muted">No maps yet: NEW MAP starts one.</p>'}
        <div class="mm-sec">COMMUNITY MAPS <small>approved, in everyone's game</small></div>
        ${cm.length ? cm.map((m) => `<div class="mm-row"><div class="mm-rn"><b>${esc(m.name)}</b><small>by ${esc(m.author || '?')} • ${(m.objects || []).length} objects</small></div><div class="mm-ra">${btn('PLAY', 'mmPlay', m.id, 'hot')}${owner ? btn('TAKE OUT', 'mmUnlist', m.id.replace(/^cm_/, ''), 'warn') : ''}</div></div>`).join('') : '<p class="muted">None yet.</p>'}
        <p class="muted small">Your maps are saved on this device (and in your account if you have one). Imported models stay in this browser until the map is sent in.</p></div>`;
    };
    A.mmNew = () => MM.edit(null);
    A.mmEdit = (uid) => MM.edit(uid);
    A.mmTest = (uid) => { const d = MM.draft(uid); if (d) MM.test(d.json); };
    A.mmPlay = (id) => MM.play(id);
    A.mmDel = (uid) => M.confirm('Delete this map? It can\'t be brought back.', () => { MM.removeDraft(uid); re(); }, 'DELETE');
    A.mmSubmit = (uid) => {
      M.toast('Sending your map to the owner...');
      MM.submit(uid).then(() => { M.toast('Sent! The owner will look at it: you\'ll see here when it\'s approved'); re(); }, (e) => M.toast(e.message || String(e)));
    };
    A.mmUnlist = (id) => M.confirm('Take this map out of the game?', () => { MM.unlist(id).then(() => { M.toast('Taken out'); re(); }, (e) => M.toast(e.message)); }, 'TAKE OUT');
    A.mmQueue = () => {
      M.openOverlay('<div class="dlg search"><div class="spinner"></div><h3>LOADING THE QUEUE</h3></div>');
      MM.queue().then((j) => {
        MM._q = j.maps || [];
        M.openOverlay(`<div class="dlg rl-dlg wide"><h2>REVIEW QUEUE <small>${MM._q.length} waiting</small></h2>
          ${MM._q.map((m, i) => `<div class="mm-row"><div class="mm-rn"><b>${esc(m.name)}</b><small>by ${esc(m.author || '?')} (${esc(m.code)}) • ${(m.map.objects || []).length} objects • ${new Date(m.updated).toLocaleString()}</small></div>
            <div class="mm-ra">${btn('PREVIEW', 'mmPrev', i, 'hot')}${btn('APPROVE', 'mmOk', i)}${btn('REJECT', 'mmNo', i, 'warn')}</div></div>`).join('') || '<p class="muted">Nothing waiting.</p>'}
          <div class="row end">${btn('CLOSE', 'closeOv')}</div></div>`);
      }, (e) => { M.closeOverlay(); M.toast(e.message); });
    };
    A.mmPrev = (i) => { const m = MM._q && MM._q[+i]; if (!m) return; BL.MAP_BY_ID.mm_review = MM.toMap(m.map, 'mm_review', m.author); MM.play('mm_review'); };
    A.mmOk = (i) => { const m = MM._q && MM._q[+i]; if (!m) return; MM.decide(m.id, true, '').then(() => { M.toast('Approved: ' + m.name + ' is in everyone\'s game'); A.mmQueue(); }, (e) => M.toast(e.message)); };
    A.mmNo = (i) => {
      const m = MM._q && MM._q[+i]; if (!m) return;
      M.openOverlay(`<div class="dlg rl-dlg"><h2>REJECT ${esc(m.name.toUpperCase())}</h2><p class="muted small">Say why (the maker sees it):</p><input id="mmNote" maxlength="200" style="width:100%" placeholder="e.g. too many objects in one place">
        <div class="row end">${btn('CANCEL', 'mmQueue')}${btn('REJECT', 'mmNoGo', i, 'warn')}</div></div>`);
    };
    A.mmNoGo = (i) => { const m = MM._q && MM._q[+i]; if (!m) return; const note = (document.getElementById('mmNote') || {}).value || ''; MM.decide(m.id, false, note).then(() => { M.toast('Rejected'); A.mmQueue(); }, (e) => M.toast(e.message)); };
    A.mapmaker = () => { M.closeOverlay(); A.go('mapmaker'); MM.sync(); };
    return true;
  };
  if (!hook()) window.addEventListener('load', hook);
})(window.BL);
