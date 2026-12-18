'use strict';
// The CrazyGames copy's own names (BL.CG, js/core.js; 2026-12-05, user: "rename them"): Rocket League's own terms (the
// Rocket Pass, the top two ranks, Import / Black Market, the Rumble power-ups, Soccar / Heatseeker / Snow Day /
// Dropshot, Champions Field, the Octane-type hitboxes and a few item names) become the game's own, in the data and in
// every menu, dialog and message (M.cgText, js/menu.js). Plain words (Rumble, Hoops, Bronze..Champion, Common..Exotic,
// Spikes, Plunger, Tornado) stay. Nothing changes in the GitHub / Chromebook version.
(function (BL) {
  if (!BL.CG) return;
  // whole phrases, longest first, so "Grand Champion" goes before "Champion" would ever be looked at
  const PHRASES = [
    ['Supersonic Legend', 'Pocket Legend'], ['SUPERSONIC LEGEND', 'POCKET LEGEND'], ['Supersonic legend', 'Pocket legend'],
    ['Grand Champion', 'Grandmaster'], ['GRAND CHAMPION', 'GRANDMASTER'], ['Grand Champ', 'Grandmaster'], ['GRAND CHAMP', 'GRANDMASTER'],
    ['Rocket Pass', 'Pocket Pass'], ['ROCKET PASS', 'POCKET PASS'], ['ROCKET<br>PASS', 'POCKET<br>PASS'],
    ['Black Market', 'Mythic'], ['BLACK MARKET', 'MYTHIC'],
    ['Grappling Hook', 'Grapple'], ['GRAPPLING HOOK', 'GRAPPLE'], ['Power Hitter', 'Smasher'], ['POWER HITTER', 'SMASHER'],
    ['Haymaker', 'Big Punch'], ['HAYMAKER', 'BIG PUNCH'], ['Magnetizer', 'Magnet'], ['MAGNETIZER', 'MAGNET'],
    ['Disruptor', 'Scrambler'], ['DISRUPTOR', 'SCRAMBLER'], ['Swapper', 'Switcheroo'], ['SWAPPER', 'SWITCHEROO'], ['Freezer', 'Ice Blast'], ['FREEZER', 'ICE BLAST'],
    ['Heatseeker', 'Homing Ball'], ['HEATSEEKER', 'HOMING BALL'], ['Snow Day', 'Puck Rush'], ['SNOW DAY', 'PUCK RUSH'],
    ['Dropshot', 'Tile Smash'], ['DROPSHOT', 'TILE SMASH'], ['Soccar', 'Car Soccer'], ['SOCCAR', 'CAR SOCCER'],
    ['Champions Field', 'Classic Stadium'], ['CHAMPIONS FIELD', 'CLASSIC STADIUM'],
    ['Dueling Dragons', 'Twin Dragons'], ['DUELING DRAGONS', 'TWIN DRAGONS'], ['Calculated.', 'Big Brain.'], ['CALCULATED.', 'BIG BRAIN.'],
    ['Octane enjoyer', 'Bolt enjoyer'], ['OCTANE ENJOYER', 'BOLT ENJOYER'], ['Octane-type', 'Classic-type'], ['Dominus-type', 'Low-type'],
    ['Plank-type', 'Flat-type'], ['Breakout-type', 'Long-type'], ['Hybrid-type', 'Mixed-type'], ['Merc-type', 'Tall-type'],
  ];
  const swap = (s) => {
    if (typeof s !== 'string' || !s) return s;
    for (const [a, b] of PHRASES) if (s.indexOf(a) >= 0) s = s.split(a).join(b);
    return s;
  };
  BL.cgName = swap;
  // the data every screen, card, HUD and loading screen reads its names from
  const fix = (o, keys) => { if (o) for (const k of keys) if (typeof o[k] === 'string') o[k] = swap(o[k]); };
  for (const r of BL.RANKS || []) fix(r, ['name']);
  if (BL.TOUR_RANKS) BL.TOUR_RANKS = BL.TOUR_RANKS.map(swap);
  if (BL.RARITIES) { BL.RARITIES.import.name = 'Elite'; BL.RARITIES.blackmarket.name = 'Mythic'; }
  const RUMBLE = { boot: 'Kick' };
  for (const it of BL.RUMBLE_ITEMS || []) { fix(it, ['name', 'desc']); if (RUMBLE[it.id]) it.name = RUMBLE[it.id]; }
  for (const k in BL.MODES || {}) fix(BL.MODES[k], ['name', 'desc']);
  for (const p of BL.PLAYLISTS || []) fix(p, ['name', 'desc']);
  for (const k in BL.HITBOXES || {}) fix(BL.HITBOXES[k], ['name']);
  for (const m of (BL.MAPS || []).concat(Object.values(BL.MAP_BY_ID || {}))) fix(m, ['name', 'desc']);
  for (const it of BL.ITEMS || []) { fix(it, ['name', 'text', 'desc']); if (it.id === 'wheels_sc20' || it.name === 'SC20') it.name = 'Sixty'; }
  for (const it of BL.OFF_SEASON || []) fix(it, ['name', 'text', 'desc']);
  if (BL.PASS) fix(BL.PASS, ['name']);
  // and everything the menus write themselves
  if (BL.Menu) BL.Menu.cgText = swap;
})(window.BL);
