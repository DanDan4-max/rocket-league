'use strict';
// The CrazyGames copy's own pictures (BL.CG, js/core.js), drawn here at start-up instead of the ones cut from Rocket
// League screenshots and Rumble's icon sheet: the playlist / menu tiles (TILE in js/rlmenu.js) and the Rumble item
// icons (BL.RUMBLE_ICON). Nothing happens in the GitHub / Chromebook version. Plain placeholders until the AI-drawn
// art replaces them (2026-12-05).
(function (BL) {
  if (!BL.CG) return;
  const A = BL.CgArt = {};
  const cache = {};
  // what each tile says (a team size over the playlist's name, or just a name) and its two colours
  const T = {
    duel: ['1v1', 'DUEL', '#ff8a3d', '#7a1f6a'], doubles: ['2v2', 'DOUBLES', '#3dc8ff', '#1d2f8a'], standard: ['3v3', 'STANDARD', '#5ef08a', '#1d5a8a'],
    quads: ['4v4', 'QUADS', '#ff5fd2', '#4a1d8a'], rumble: ['3v3', 'RUMBLE', '#ffb13d', '#8a1d1d'], heatseeker: ['2v2', 'HEATSEEKER', '#ff5f5f', '#5a1d8a'],
    heatseeker2: ['3v3', 'HEATSEEKER', '#ff5f5f', '#5a1d8a'], hoops: ['2v2', 'HOOPS', '#ff9a3d', '#6a1d7a'], dropshot: ['3v3', 'DROPSHOT', '#ff3d9a', '#2d1d8a'],
    snowday: ['3v3', 'SNOW DAY', '#9fe8ff', '#1d4a8a'], spikedrop: ['3v3', 'SPIKE DROP', '#c8ff3d', '#1d6a4a'], survival: ['8', 'SURVIVAL', '#ff4d4d', '#2a2a3a'],
    casual: ['', 'CASUAL', '#3dc8ff', '#1d2f8a'], competitive: ['', 'COMPETITIVE', '#ffd23d', '#6a3d1d'], tournaments: ['', 'TOURNAMENTS', '#ffd23d', '#1d2f6a'],
    season: ['', 'SEASON', '#5ef08a', '#1d3a5a'], offline: ['', 'PLAY OFFLINE', '#9aa8c8', '#1d2440'], exhibition: ['', 'EXHIBITION', '#3dc8ff', '#24305a'],
    freeplay: ['', 'FREE PLAY', '#5ef08a', '#1d4a3a'], training: ['', 'TRAINING', '#ffb13d', '#3a2a1d'], tutorial: ['', 'TUTORIAL', '#9fe8ff', '#1d3a5a'],
    aerial: ['', 'AERIAL', '#9fe8ff', '#1d2f6a'], goalie: ['', 'GOALIE', '#ff8a3d', '#3a1d1d'], striker: ['', 'STRIKER', '#ff5f5f', '#3a1d2a'],
    custom: ['', 'CUSTOM TRAINING', '#c88aff', '#2a1d4a'], private: ['', 'PRIVATE MATCH', '#9aa8c8', '#1d2440'], createprivate: ['', 'CREATE PRIVATE', '#5ef08a', '#1d2440'],
    joinprivate: ['', 'JOIN PRIVATE', '#3dc8ff', '#1d2440'], createlan: ['', 'CREATE LAN', '#5ef08a', '#1d2a3a'], joinlan: ['', 'JOIN LAN', '#3dc8ff', '#1d2a3a'],
    locallink: ['', 'LOCAL LINK', '#ffd23d', '#1d2a3a'], 'wait-freeplay': ['', 'FREE PLAY', '#5ef08a', '#1d4a3a'], 'wait-training': ['', 'TRAINING', '#ffb13d', '#3a2a1d'],
    'wait-challenges': ['', 'CHALLENGES', '#ffd23d', '#3a2a1d'],
  };
  // The pictures behind the tiles (assets/ui/cgtiles/<name>.jpg, drawn with FLUX.2 [klein] in the owner's image-to-3d
  // project, 2026-12-05, user: "draw them"): loaded at start-up; a tile drawn before its picture has arrived uses the
  // plain gradient, and the menu is drawn again once the pictures are in. Some tiles share a picture.
  const PIC = { heatseeker2: 'heatseeker', createprivate: 'private', joinprivate: 'private', createlan: 'lan', joinlan: 'lan', locallink: 'lan',
    'wait-freeplay': 'freeplay', 'wait-training': 'training', 'wait-challenges': 'challenges' };
  const pics = {};
  let redraw = 0;
  for (const name of Object.keys(T)) {
    const file = PIC[name] || name;
    if (pics[file]) continue;
    const im = new Image();
    pics[file] = { im, ok: false };
    im.onload = () => {
      pics[file].ok = true;
      for (const k in cache) if ((PIC[k] || k) === file) delete cache[k];
      clearTimeout(redraw);
      redraw = setTimeout(() => { const M = BL.Menu; if (M && !BL.game && M.render && BL.App && BL.App.started) M.render(); }, 150); // (not before the game has started: its profile may still be loading)
    };
    im.onerror = () => { pics[file].failed = true; };
    im.src = 'assets/ui/cgtiles/' + file + '.jpg';
  }
  A.tile = function (name) {
    if (cache[name]) return cache[name];
    const t0 = T[name] || ['', String(name).toUpperCase(), '#3dc8ff', '#1d2f6a'];
    // (the copy's own names: js/cgnames.js)
    const t = [t0[0], BL.cgName ? BL.cgName(t0[1]) : t0[1], t0[2], t0[3]];
    const W = 448, H = 275, { c, g } = BL.util.canvas(W, H);
    const pic = pics[PIC[name] || name];
    if (pic && pic.ok) {
      // the picture, filling the tile (cropped to fit), the name on a dark band at the bottom
      const im = pic.im, k = Math.max(W / im.width, H / im.height), dw = im.width * k, dh = im.height * k;
      g.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
      const shade2 = g.createLinearGradient(0, H * 0.4, 0, H); shade2.addColorStop(0, 'rgba(0,0,0,0)'); shade2.addColorStop(1, 'rgba(0,0,0,0.72)');
      g.fillStyle = shade2; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff'; g.textBaseline = 'alphabetic';
      g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 6;
      g.font = 'italic bold 72px "Russo One", Arial, sans-serif';
      if (t[0]) g.fillText(t[0], 18, H - 52);
      g.font = 'italic bold ' + (t[1].length > 12 ? 26 : 32) + 'px "Russo One", Arial, sans-serif';
      g.fillText(t[1], 20, H - 16);
      cache[name] = c.toDataURL('image/jpeg', 0.88);
      return cache[name];
    }
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, t[2]); gr.addColorStop(1, t[3]);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // a big ball rising out of the corner, speed lines across
    g.globalAlpha = 0.25; g.fillStyle = '#ffffff';
    for (let i = 0; i < 7; i++) g.fillRect(-40 + i * 70, 40 + i * 18, 260, 6);
    g.globalAlpha = 0.9;
    const bx = W * 0.74, by = H * 0.38, br = H * 0.3;
    const bg = g.createRadialGradient(bx - br * 0.3, by - br * 0.3, br * 0.1, bx, by, br); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#9aa4b8');
    g.fillStyle = bg; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 0.55; g.strokeStyle = '#3a4258'; g.lineWidth = 4;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.beginPath(); g.arc(bx + Math.cos(a) * br * 0.55, by + Math.sin(a) * br * 0.55, br * 0.28, 0, Math.PI * 2); g.stroke(); }
    g.globalAlpha = 1;
    const shade = g.createLinearGradient(0, H * 0.45, 0, H); shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = shade; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.textBaseline = 'alphabetic';
    g.font = 'italic bold 72px "Russo One", Arial, sans-serif';
    if (t[0]) g.fillText(t[0], 18, H - 52);
    g.font = 'italic bold ' + (t[1].length > 12 ? 26 : 32) + 'px "Russo One", Arial, sans-serif';
    g.fillText(t[1], 20, H - 16);
    const url = c.toDataURL('image/jpeg', 0.88);
    if (!pic || pic.failed) cache[name] = url;
    return url;
  };
  // Rumble item icons: a coloured disc with a picture (drawn with the system's own emoji font)
  const ICONS = { boot: ['#c8823d', '\u{1F462}'], disrupt: ['#5ec84a', '\u{1F4AB}'], freeze: ['#4ab4ff', '❄️'], grapple: ['#8a8a9a', '\u{1FA9D}'],
    magnet: ['#ff4a4a', '\u{1F9F2}'], plunger: ['#c84a8a', '\u{1FAA0}'], power: ['#ffc83d', '\u{1F4AA}'], punch: ['#ff5a3d', '\u{1F94A}'],
    spikes: ['#9aa4b8', '\u{1F994}'], swap: ['#8a5aff', '\u{1F504}'], tornado: ['#b8c8d8', '\u{1F32A}️'] };
  BL.RUMBLE_ICON = {};
  for (const id in ICONS) {
    const [col, emo] = ICONS[id], { c, g } = BL.util.canvas(128, 128);
    const gr = g.createRadialGradient(52, 44, 6, 64, 64, 62); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.15, col); gr.addColorStop(1, '#1a1f2e');
    g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
    g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.stroke();
    g.font = '64px "Segoe UI Emoji", "Noto Color Emoji", "Apple Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(emo, 64, 68);
    BL.RUMBLE_ICON[id] = c.toDataURL('image/png');
  }
})(window.BL);
