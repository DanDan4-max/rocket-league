'use strict';
// Pocket League - Pro Tiers 301-500 of the Rocket Pass (2026-12-16, the owner: "make 200 more tiers in the pro pass with
// completely new stuff"). Two hundred tiers and two hundred new things: no repaints, no drops, nothing twice. They come
// in ten sets of twenty, each with a look of its own, and every set has the same mix: four decals, four wheels, two
// boosts, two toppers, two antennas, a trail, a wheel decal, a paint finish, a title, a player banner and, on its last
// tier, a goal explosion. This file is only the list (the dedicated server loads it too); the pictures and models are
// made in js/passart.js (decals, finishes, wheel decals, sprites, banners), js/passwheels.js (wheels, toppers, antennas)
// and js/passfx.js (boosts and explosions).
// Everything here is the pass's alone (pass: 1): never in drops, the shop or trade-ins.
(function (BL) {
  const SETS = BL.PASS_SETS = [];
  const push = (it) => { if (!BL.ITEM_BY_ID[it.id]) { BL.ITEMS.push(it); BL.ITEM_BY_ID[it.id] = it; } };
  const add = (cat, id, name, rarity, extra) => { push(Object.assign({ id: cat + '_' + id, cat, name, rarity, pass: 1 }, extra || {})); return { type: 'item', id: cat + '_' + id, paint: null }; };
  // short ways to write each kind
  const D = (id, name, r, x) => add('decal', id, name, r, Object.assign({ pattern: id }, x));
  const anim = (a, x) => Object.assign({ animated: true, anim: a }, x);
  const W = (id, name, r, rim) => add('wheels', id, name, r, { rim });
  // (a wheel whose look is a printed face; the shape behind it is a plain hub and lip)
  const F = (id, name, r, face, color, x) => add('wheels', id, name, r, { rim: Object.assign({ style: 'printed', face, spokes: 1, color, metalness: 0.4, roughness: 0.4 }, x) });
  const B = (id, name, r, cols) => add('boost', id, name, r, { fx: { colors: cols, flame: cols[1] } });
  const T = (id, name, r, color) => add('topper', id, name, r, { shape: id, color });
  const A = (id, name, r, color, x) => add('antenna', id, name, r, Object.assign({ shape: id, color }, x));
  const TR = (id, name, r, tr) => add('trail', id, name, r, { tr });
  const R = (id, name, r, color, x) => add('wheeldecal', id, name, r, Object.assign({ ring: id, color }, x));
  const FI = (id, name, r, f) => add('finish', id, name, r, f);
  const TI = (id, text, r, color, glow) => add('title', id, text.charAt(0) + text.slice(1).toLowerCase(), r, Object.assign({ text, color }, glow ? { glow: true } : {}));
  const EX = (id, name, r) => add('explosion', id, name, r, { fx: id });
  // (a player banner: you own it as 'banner:<id>', like the Song Pass's; its picture is in js/passart.js)
  const BN = (id, name) => ({ type: 'ident', kind: 'banner', id: 'rp_' + id, name });
  const set = (id, name, color, desc, list) => SETS.push({ id, name, color, desc, list, from: 301 + SETS.length * 20 });

  // ---------------------------------------------------------------- 301-320
  set('clockwork', 'Clockwork', '#e0a44a', 'Brass gears, steam and a very big clock.', [
    D('gearworks', 'Gearworks', 'veryrare'), A('cog', 'Brass Cog', 'uncommon', '#d9a441', { turns: true }), F('gauge', 'Pressure Gauge', 'rare', 'gauge', '#c9923e'), B('steamvent', 'Steam Vent', 'rare', ['#ffffff', '#e8eef2', '#9fb0ba']),
    T('windupkey', 'Wind-Up Key', 'rare', '#d9a441'), D('rivetplate', 'Riveted Plate', 'rare'), BN('clockwork', 'Clockwork'), W('bigcog', 'Big Cog', 'veryrare', { style: 'bigcog', spokes: 1, color: '#c9923e', metalness: 0.75, roughness: 0.34 }),
    TI('ontime', 'RIGHT ON TIME', 'rare', '#f0c070'), R('cogteeth', 'Cog Teeth', 'rare', '#d9a441'), D('dialface', 'Dial Face', 'import'), W('mainspring', 'Mainspring', 'import', { style: 'mainspring', spokes: 1, color: '#e2b04a', metalness: 0.8, roughness: 0.28 }),
    FI('hammered', 'Hammered Metal', 'rare', { metal: 0.85, rough: 0.34, clear: 0.2, shin: 80, bump: 'hammered', cav: 0.25 }), A('filament', 'Filament Bulb', 'rare', '#ffb84d'), B('loosecogs', 'Loose Cogs', 'import', ['#ffe2a0', '#e0a44a', '#7a4a16']),
    T('tinkerhat', "Tinker's Hat", 'veryrare', '#5a3a24'), TR('clockwork', 'Clockwork', 'veryrare', { col: '#f0b860', w: 0.18, life: 0.7, p: { s: 'gear', c: ['#ffe9b8', '#c9801e'], size: [0.24, 0.2], life: 0.75, n: 1, back: 0.15, grav: 2.5, spin: 6 } }),
    D('pipework', 'Pipework', 'exotic', anim('flow')), W('movement', 'Open Movement', 'exotic', { style: 'movement', spokes: 1, color: '#e2b04a', glow: '#39e6d0', metalness: 0.8, roughness: 0.28 }), EX('midnight', 'Stroke of Midnight', 'exotic'),
  ]);
  // ---------------------------------------------------------------- 321-340
  set('nightmarket', 'Night Market', '#ff5a4d', 'Paper lanterns, hot noodles and signs that never switch off.', [
    D('noodlebowl', 'Noodle Bowl', 'rare'), A('dumpling', 'Dumpling', 'uncommon', '#f6ead2'), W('chopsticks', 'Chopsticks', 'uncommon', { style: 'chopsticks', spokes: 1, color: '#b5382a', metalness: 0.15, roughness: 0.45 }), B('sizzle', 'Sizzle', 'rare', ['#fff2b8', '#ff9a2e', '#c4260a']),
    T('takeout', 'Takeout Box', 'uncommon', '#f6f6f2'), R('noodles', 'Noodle Ring', 'uncommon', '#ffd98a'), D('parasols', 'Paper Parasols', 'veryrare'), F('ramen', 'Ramen Bowl', 'rare', 'ramen', '#d8392b'),
    FI('lacquer', 'Lacquer', 'uncommon', { metal: 0.05, rough: 0.07, clear: 1, shin: 190 }), BN('nightmarket', 'Night Market'), TR('neonalley', 'Neon Alley', 'veryrare', { col: '#ff3f8e', w: 0.2, life: 0.75, p: { s: 'lantern', c: ['#ffe0b0', '#ff3f3f'], size: [0.2, 0.3], life: 0.9, n: 1, back: 0.12, up: 1.1, rot: 'up' } }),
    A('redlantern', 'Red Lantern', 'rare', '#ff3b2e'), TI('openlate', 'OPEN LATE', 'veryrare', '#ff7a9a', true), F('lanternwheel', 'Paper Lantern', 'veryrare', 'lantern', '#ff4a30', { faceGlow: true }), D('lanternrow', 'Lantern Row', 'import', anim('floatglow')),
    T('noodlehat', 'Noodle Bowl Hat', 'veryrare', '#d8392b'), B('lanternlight', 'Lantern Light', 'import', ['#fff0c4', '#ff8a3c', '#d42a1a']), F('opensign', 'Open Sign', 'import', 'opensign', '#101018', { glow: '#ff3f8e', faceGlow: true, anim: 'pulse' }),
    D('neonsigns', 'Neon Signs', 'exotic', anim('flicker')), EX('foodfight', 'Food Fight', 'exotic'),
  ]);
  // ---------------------------------------------------------------- 341-360
  set('temple', 'Lost Temple', '#3fbf7f', 'Old stone, jade and something waking up in the goal.', [
    D('carvedstone', 'Carved Stone', 'rare'), A('palmleaf', 'Palm Leaf', 'uncommon', '#3f9a3f'), W('boulder', 'Rolling Boulder', 'uncommon', { style: 'boulder', spokes: 1, color: '#8d8676', metalness: 0, roughness: 0.95 }), B('templetorch', 'Temple Torch', 'rare', ['#fff0b0', '#ffa02e', '#5a7a1e']),
    FI('sandstone', 'Sandstone', 'uncommon', { metal: 0, rough: 0.95, clear: 0, shin: 4, bump: 'sand', cav: 0.35 }), T('idolmask', 'Idol Mask', 'veryrare', '#d9a92e'), R('steppedfret', 'Stepped Fret', 'rare', '#d9a92e'), F('totem', 'Totem', 'rare', 'totem', '#8a5a34'),
    D('goldenidol', 'Golden Idol', 'veryrare'), BN('temple', 'Lost Temple'), A('littleidol', 'Little Idol', 'rare', '#d9a92e'), B('canopy', 'Canopy', 'veryrare', ['#eaffc0', '#5fd04a', '#14602a']),
    TI('tombrunner', 'TOMB RUNNER', 'veryrare', '#7fe0a0'), W('jadedisc', 'Jade Disc', 'veryrare', { style: 'jadedisc', spokes: 1, color: '#3fb57a', metalness: 0.1, roughness: 0.2 }), D('jadejaguar', 'Jade Jaguar', 'import'), TR('junglerun', 'Jungle Run', 'veryrare', { col: '#6fd24a', w: 0.18, life: 0.75, p: { s: 'monstera', c: ['#d8ffb0', '#2f8a2a'], size: [0.3, 0.2], life: 0.9, n: 1, back: 0.12, grav: 1, spin: 3 } }),
    T('toucan', 'Toucan', 'import', '#ff9a1f'), F('sunstone', 'Sun Stone', 'import', 'sunstone', '#d9a92e', { faceMetal: 0.7 }), D('serpent', 'Feathered Serpent', 'exotic', anim('flow')), EX('guardian', 'Stone Guardian', 'blackmarket'),
  ]);
  // ---------------------------------------------------------------- 361-380
  set('toybox', 'Toybox', '#ffcf3f', 'Everything from the bottom of the toy chest.', [
    D('crayonday', 'Crayon Day', 'uncommon'), A('pinwheel', 'Pinwheel', 'uncommon', '#ff5a5a', { turns: true }), F('bigbutton', 'Big Button', 'common', 'button', '#3f8fff'), T('paperhat', 'Paper Hat', 'common', '#f4f4ee'),
    B('brickburst', 'Brick Burst', 'rare', ['#ffffff', '#ffcf3f', '#e53935']), D('toybricks', 'Toy Bricks', 'rare'), R('dominoes', 'Dominoes', 'rare', '#f4f4f4'), F('yoyo', 'Yo-Yo', 'uncommon', 'yoyo', '#e53935'),
    FI('toyplastic', 'Toy Plastic', 'uncommon', { metal: 0, rough: 0.36, clear: 0.15, shin: 60, bump: 'orange' }), BN('toybox', 'Toybox'), A('rubberduck', 'Rubber Duck', 'rare', '#ffd21f'), TR('scribble', 'Crayon Scribble', 'rare', { col: '#ff8a3c', w: 0.2, life: 0.8, p: { s: 'pixel', c: ['#ffffff', '#ff5fa2'], size: [0.14, 0.12], life: 0.7, n: 2, back: 0.2, hue: true, spin: 5 } }),
    D('marbles', 'Bag of Marbles', 'veryrare'), TI('playtime', 'PLAYTIME', 'rare', '#ffcf3f'), F('swirlpop', 'Swirl Pop', 'rare', 'swirlpop', '#ff5fa2'), B('balloons', 'Balloon Race', 'veryrare', ['#ffffff', '#ff5a5a', '#3f8fff']),
    T('jackbox', 'Jack-in-the-Box', 'import', '#e53935'), F('spintop', 'Spinning Top', 'import', 'spintop', '#8a4bff', { glow: '#ffcf3f', glowRing: true, anim: 'hue' }), D('trainset', 'Train Set', 'import', anim('flow')), EX('jackpop', 'Pop Goes the Goal', 'exotic'),
  ]);
  // ---------------------------------------------------------------- 381-400
  set('skyborne', 'Skyborne', '#7fc4ff', 'Balloons, kites and a tailwind.', [
    D('cloudline', 'Cloud Line', 'uncommon', anim('drift')), A('paperplane', 'Paper Plane', 'common', '#f4f7ff'), W('propblades', 'Propeller', 'rare', { style: 'propblades', spokes: 1, color: '#c9a06a', metalness: 0.25, roughness: 0.4 }), B('contrail', 'Contrail', 'uncommon', ['#ffffff', '#d6ecff', '#8fb8dc']),
    T('aviator', 'Aviator Cap', 'rare', '#6b4226'), D('barnstormer', 'Barnstormer', 'rare'), R('cloudring', 'Cloud Ring', 'uncommon', '#f4f9ff'), F('cumulus', 'Cumulus', 'uncommon', 'cumulus', '#6fb8ff'),
    FI('silverlining', 'Silver Lining', 'rare', { metal: 0.55, rough: 0.22, clear: 1, irid: 0.3, shin: 130, bump: 'soft', hue: 0.16, spec: '#d8ecff' }), BN('skyborne', 'Skyborne'), A('windsock', 'Windsock', 'uncommon', '#ff6a2e'), D('kiteday', 'Kite Day', 'veryrare'),
    TI('headclouds', 'HEAD IN THE CLOUDS', 'veryrare', '#bfe4ff'), F('compassrose', 'Compass Rose', 'veryrare', 'compass', '#e8d6a0'), B('featherfall', 'Feather Fall', 'import', ['#ffffff', '#cfe6ff', '#7fa8d9']), TR('feathers', 'Feather Trail', 'veryrare', { col: '#d6ecff', w: 0.18, life: 0.8, p: { s: 'feather', c: ['#ffffff', '#9cc8ff'], size: [0.3, 0.24], life: 1, n: 1, back: 0.12, grav: 0.6, spin: 2 } }),
    D('jetstream', 'Jet Stream', 'import', anim('flow')), F('balloontop', 'Balloon Top', 'import', 'balloontop', '#ff5a4d'), T('hotairballoon', 'Hot Air Balloon', 'exotic', '#ff5a4d'), EX('balloonfest', 'Balloon Festival', 'exotic'),
  ]);
  // ---------------------------------------------------------------- 401-420
  set('fossil', 'Dig Site', '#d9b37a', 'Bones, amber and one very big skull.', [
    D('strata', 'Rock Strata', 'uncommon'), A('oldbone', 'Old Bone', 'common', '#f0e6d0'), F('dinoegg', 'Dino Egg', 'uncommon', 'dinoegg', '#a8c49a'), B('bonefire', 'Bonefire', 'rare', ['#fff0d0', '#ff8a3c', '#7a2a10']),
    T('threehorns', 'Three Horns', 'rare', '#7a8f5a'), D('ribcage', 'Rib Cage', 'rare'), R('backbone', 'Backbone', 'uncommon', '#f0e6d0'), W('bonespokes', 'Bone Spokes', 'rare', { style: 'bonespokes', spokes: 1, color: '#efe4cc', metalness: 0, roughness: 0.65 }),
    FI('crackedclay', 'Cracked Clay', 'rare', { metal: 0.05, rough: 0.8, clear: 0.1, shin: 12, bump: 'cracked', cav: 0.8 }), BN('fossil', 'Dig Site'), TR('stampede', 'Stampede', 'rare', { col: '#d9b37a', w: 0.22, life: 0.7, add: false, p: { s: 'puff', c: ['#e6cfa6', '#8a6a40'], size: [0.4, 1.0], life: 0.8, n: 1, back: 0.08, up: 0.6, blend: 'alpha', alpha: 0.5 } }),
    D('ammonites', 'Ammonites', 'veryrare'), A('amberdrop', 'Amber Drop', 'rare', '#ffab2e'), TI('prehistoric', 'PREHISTORIC', 'veryrare', '#f0cf94'), F('ammonite', 'Ammonite', 'veryrare', 'ammonite', '#c9a06a'), B('extinction', 'Extinction', 'import', ['#ffffff', '#ff7a1f', '#3a1a10']),
    T('hatchling', 'Hatchling', 'import', '#8fd06a'), W('ambercore', 'Amber Core', 'import', { style: 'ambercore', spokes: 1, color: '#4a2f16', glow: '#ffab2e' }), D('inamber', 'Caught in Amber', 'exotic', anim('floatglow')), EX('bigrex', 'Big Rex', 'blackmarket'),
  ]);
  // ---------------------------------------------------------------- 421-440
  set('garden', 'Firefly Garden', '#a8f05a', 'What the flower beds get up to after dark.', [
    D('toadstools', 'Toadstools', 'uncommon'), A('sunflower', 'Sunflower', 'common', '#ffc81f'), F('daisywheel', 'Daisy', 'common', 'daisy', '#ffffff'), T('beefeelers', 'Bee Feelers', 'uncommon', '#ffd21f'),
    B('butterflies', 'Butterfly Rush', 'exotic', ['#ffffff', '#ff9a3c', '#8a4bff']), D('beetleshell', 'Beetle Shell', 'veryrare'), R('ivyring', 'Ivy Ring', 'uncommon', '#5fbf4a'), F('ladybug', 'Ladybug', 'uncommon', 'ladybug', '#e5281f'),
    FI('beetleshine', 'Beetle Shine', 'exotic', { metal: 0.85, rough: 0.16, clear: 1, irid: 1, shin: 170, bump: 'beetle', cav: 0.45, hue: 0.55, spec: '#5cffb0' }), BN('garden', 'Firefly Garden'), A('bumblebee', 'Bumblebee', 'rare', '#ffcf1f'), TI('gardener', 'NIGHT GARDENER', 'veryrare', '#c4ff7a'),
    T('toadstoolhat', 'Toadstool Hat', 'rare', '#e5281f'), W('dewyweb', 'Dewy Web', 'rare', { style: 'dewyweb', spokes: 1, color: '#e6eef6', metalness: 0.6, roughness: 0.25 }), D('lunamoths', 'Luna Moths', 'import', anim('floatglow')), B('fireflies', 'Fireflies', 'import', ['#fbffc4', '#c4ff3a', '#3a7a1a']),
    TR('fireflypath', 'Firefly Path', 'import', { col: '#d6ff6a', w: 0.14, life: 0.9, p: { s: 'light', c: ['#fbffc4', '#a8f03a'], size: [0.22, 0.1], life: 1.2, n: 1, back: 0.06, up: 0.5, spread: 0.7 } }), F('glowcap', 'Glowcap', 'import', 'glowcap', '#39e6c0', { glow: '#39e6c0', faceGlow: true, anim: 'pulse' }),
    D('fireflyjar', 'Firefly Jar', 'exotic', anim('floatglow')), EX('bloomburst', 'Butterfly Bloom', 'exotic'),
  ]);
  // ---------------------------------------------------------------- 441-460
  set('roundtable', 'Round Table', '#c9a0ff', 'Knights, banners and a dragon with bad breath.', [
    D('chainmail', 'Chainmail', 'uncommon'), A('pennant', 'Pennant', 'common', '#8a2be2'), W('wagonwheel', 'Wagon Wheel', 'common', { style: 'wagonwheel', spokes: 1, color: '#8a5a30', metalness: 0, roughness: 0.75 }), B('forgesparks', 'Forge Sparks', 'rare', ['#ffffff', '#ffb03c', '#b03a0a']),
    T('jesterhat', 'Jester Hat', 'rare', '#8a2be2'), D('housecolors', 'House Colors', 'rare'), R('chainlinks', 'Chain Links', 'uncommon', '#c9d0d9'), F('roundshield', 'Round Shield', 'uncommon', 'shield', '#2f5fd0'),
    A('tinysword', 'Tiny Sword', 'uncommon', '#d7dee8'), BN('roundtable', 'Round Table'), FI('chainweave', 'Chain Weave', 'rare', { metal: 0.9, rough: 0.4, clear: 0, shin: 70, bump: 'weave', cav: 0.75 }), W('mace', 'Mace', 'rare', { style: 'mace', spokes: 1, color: '#9aa4b2', metalness: 0.8, roughness: 0.35 }),
    D('tapestry', 'Royal Tapestry', 'veryrare'), TR('forgetrail', 'Forge Trail', 'rare', { col: '#ff8a2e', w: 0.2, life: 0.65, p: { s: 'zip', c: ['#fff2c4', '#ff6a1f'], size: [0.4, 0.2], life: 0.5, n: 2, back: 0.3, grav: 5, spread: 0.5 } }), TI('knighted', 'KNIGHTED', 'import', '#d9c0ff'), T('knighthelm', "Knight's Helm", 'veryrare', '#b8c2d0'),
    B('dragonbreath', "Dragon's Breath", 'exotic', ['#fff6c0', '#ff4a1f', '#6a0f8a']), W('crownjewels', 'Crown Jewels', 'exotic', { style: 'crownjewels', spokes: 1, color: '#ffc83a', glow: '#ff2f5f', metalness: 0.85, roughness: 0.22 }), D('enchanted', 'Enchanted Blade', 'exotic', anim('pulse')), EX('castlerise', 'Castle Rise', 'exotic'),
  ]);
  // ---------------------------------------------------------------- 461-480
  set('crystal', 'Crystal Cave', '#7fe6ff', 'Gems, geodes and light from deep underground.', [
    D('crystalcluster', 'Crystal Cluster', 'rare'), A('pickaxe', 'Pickaxe', 'common', '#9aa4b2'), F('geodeslice', 'Geode Slice', 'rare', 'geode', '#8a4bd6'), T('minerhelmet', "Miner's Helmet", 'uncommon', '#ffc21f'),
    B('crystalvein', 'Crystal Vein', 'veryrare', ['#ffffff', '#6fe6ff', '#2a5fd0']), R('facetring', 'Facet Ring', 'rare', '#9fe8ff'), D('geodecut', 'Geode', 'veryrare'), A('rawgem', 'Raw Gem', 'uncommon', '#ff4f9a', { turns: true }),
    W('crystalspokes', 'Crystal Spokes', 'veryrare', { style: 'crystalspokes', spokes: 1, color: '#dff6ff', glow: '#6fe6ff', metalness: 0.3, roughness: 0.1 }), BN('crystal', 'Crystal Cave'), TI('deepdigger', 'DEEP DIGGER', 'veryrare', '#9ff0ff'), D('cutgem', 'Cut Gem', 'import'),
    T('crystalcrown', 'Crystal Crown', 'import', '#8fe8ff'), W('brilliantcut', 'Brilliant Cut', 'import', { style: 'brilliantcut', spokes: 1, color: '#f2fbff', metalness: 0.5, roughness: 0.06 }), TR('gemdust', 'Gem Dust', 'import', { col: '#9ff0ff', w: 0.2, life: 0.8, p: { s: 'gem', c: ['#ffffff', '#3fb8ff'], size: [0.22, 0.12], life: 0.8, n: 1, back: 0.15, grav: 2, spin: 5, hue: true } }),
    B('gemrush', 'Gem Rush', 'exotic', ['#ffffff', '#ff4f9a', '#3fd0ff']), FI('opal', 'Opal', 'exotic', { metal: 0.35, rough: 0.14, clear: 1, irid: 1, shin: 150, bump: 'soft', hue: 0.5, spec: '#ffc0f0' }), F('opalwheel', 'Opal', 'exotic', 'opal', '#e8f4ff', { glow: '#bfe8ff', faceGlow: true, anim: 'hue' }), D('glowveins', 'Glow Veins', 'exotic', anim('pulse')), EX('geodecrack', 'Geode Crack', 'exotic'),
  ]);
  // ---------------------------------------------------------------- 481-500
  set('zenith', 'Zenith', '#ffe08a', 'Sun, moon and stars. The top of the pass.', [
    D('sunandmoon', 'Sun and Moon', 'veryrare'), A('smilingsun', 'Smiling Sun', 'rare', '#ffc21f'), F('moonphases', 'Moon Phases', 'rare', 'moonphases', '#e8ecff'), B('shootingstars', 'Shooting Stars', 'exotic', ['#ffffff', '#ffe08a', '#6a8aff']),
    T('laurels', 'Golden Laurels', 'import', '#ffc83a'), R('phasering', 'Moon Phase Ring', 'veryrare', '#f0f3ff'), D('goldleaf', 'Gold Leaf', 'import', anim('floatglow')), W('sunrays', 'Sunrays', 'veryrare', { style: 'sunrays', spokes: 1, color: '#ffc83a', metalness: 0.85, roughness: 0.2 }),
    BN('zenith', 'Zenith'), A('caughtcomet', 'Caught Comet', 'import', '#8fd0ff'), D('starchart', 'Star Chart', 'exotic', anim('floatglow')), W('orrerywheel', 'Orrery', 'exotic', { style: 'orrerywheel', spokes: 1, color: '#e2b04a', glow: '#8fd0ff', metalness: 0.8, roughness: 0.25 }),
    FI('starlight', 'Starlight', 'blackmarket', { metal: 0.8, rough: 0.18, clear: 1, irid: 0.8, shin: 170, bump: 'stars', cav: 0.3, hue: 0.22, spark: 1.6, spec: '#fff0b8' }), TR('daybreak', 'Daybreak', 'blackmarket', { col: '#ffc870', w: 0.28, life: 1, p: { s: 'flare', c: ['#ffffff', '#ff8a5c'], size: [0.4, 0.06], life: 0.7, n: 2, back: 0.2, spread: 0.5 } }), T('littleorrery', 'Little Orrery', 'exotic', '#e2b04a'),
    W('zenithwheel', 'Zenith', 'blackmarket', { style: 'zenithwheel', spokes: 1, color: '#fff4d0', glow: '#ffb84d', metalness: 0.4, roughness: 0.25 }), B('firstlight', 'First Light', 'blackmarket', ['#ffffff', '#ffc870', '#ff5f7a']), D('daybreak', 'Daybreak', 'blackmarket', anim('flow')),
    EX('zenith', 'Zenith', 'blackmarket'), add('title', 'rp500', 'Pro Tier 500', 'blackmarket', { text: 'ZENITH', color: '#ffe08a', glow: true }),
  ]);

  // ---------- onto the pass ----------
  // the free track past 300 carries on as before: credits every 4 tiers, a drop every 20
  const P = BL.PASS, first = P.tiers + 1;
  for (const s of SETS) s.list.forEach((rw, i) => {
    const t = s.from + i;
    const free = t % 20 === 0 ? { type: 'drop', rarity: t % 100 === 0 ? 'exotic' : 'import' } : t % 4 === 0 ? { type: 'credits', n: t % 8 === 0 ? 40 : 25 } : null;
    BL.PASS_REWARDS.push({ tier: t, free, prem: rw, set: s.id });
  });
  P.tiers = BL.PASS_REWARDS.length;
  // which set a tier is in (null under 301)
  BL.passSet = (tier) => (tier < first ? null : SETS[Math.floor((tier - first) / 20)] || null);
  // the tier a banner comes from (key: 'banner:<id>', as it's owned)
  BL.passTierOfKey = (key) => { const r = BL.PASS_REWARDS.find((x) => x.prem && x.prem.type === 'ident' && x.prem.kind + ':' + x.prem.id === key); return r ? r.tier : 0; };
})(window.BL);
