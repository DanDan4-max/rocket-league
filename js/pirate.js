'use strict';
// The Pocket Token (first called the Pirate Token; 2026-12-04, user: "make an announcement that says there is a pirate token and make a 0.0001
// percent chance that if someone scores they get it and i send them a real fn gift if they input their user").
// One token is hidden at a time. Every goal you score in a playlist or tournament match is a 1 in 1,000,000 chance
// (0.0001%) of finding it. The roll is made by the cloud (cloud/public/_worker.js /api/pirate), not by the game, at
// most 4 goals a match and a few hundred rolls a day per address. Whoever finds it gets the Pocket Token topper and
// sends their Epic (Fortnite) name; the owner sends them a real Fortnite gift and marks it sent (the name is wiped
// then), and the next token is hidden. While one is found and not yet sent, nobody else can find one.
// Also here: linking your Epic name (optional, Profile > LINK EPIC ACCOUNT): the name is kept in your profile and
// filled in for you if you find the token. It isn't a sign-in with Epic: nothing is checked with Epic.
(function (BL) {
  const P = BL.Pirate = {};
  const S = () => BL.Save, M = () => BL.Menu, U = BL.util, esc = (s) => U.esc(String(s == null ? '' : s));
  const ovOpen = () => !!document.querySelector('.overlay:not(.hidden)');
  const btn = (label, act, arg, cls) => `<button class="rl-btn ${cls || ''}" data-act="${act}" data-arg="${esc(arg || '')}">${label}</button>`;
  P.ODDS = 1e-6;
  const ITEM = { id: 'topper_piratetoken', cat: 'topper', name: 'Pocket Token', rarity: 'blackmarket', shape: 'pirate', color: '#e8b83a', event: 'pirate', pirate: true };
  if (!BL.ITEM_BY_ID[ITEM.id]) { BL.ITEMS.push(ITEM); BL.ITEM_BY_ID[ITEM.id] = ITEM; }
  const st = () => { const p = S().p; p.pirate = p.pirate || {}; return p.pirate; };

  // ---------- the coin: gold, a milled rim, a skull and crossbones (the topper's faces and the menu card's picture)
  P.coinCanvas = function (n) {
    const { c, g } = U.canvas(n, n), r = n / 2, k = n / 128;
    const gr = g.createRadialGradient(r * 0.7, r * 0.6, r * 0.1, r, r, r);
    gr.addColorStop(0, '#fff1a8'); gr.addColorStop(0.55, '#f2bd3a'); gr.addColorStop(1, '#9a6a12');
    g.fillStyle = gr; g.beginPath(); g.arc(r, r, r - 1, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#7a5208'; g.lineWidth = 3 * k;
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; g.beginPath(); g.moveTo(r + Math.cos(a) * (r - 7 * k), r + Math.sin(a) * (r - 7 * k)); g.lineTo(r + Math.cos(a) * (r - 1), r + Math.sin(a) * (r - 1)); g.stroke(); }
    g.lineWidth = 2.5 * k; g.beginPath(); g.arc(r, r, r - 11 * k, 0, Math.PI * 2); g.stroke();
    const ink = '#2a1a06';
    // crossed bones behind the skull
    g.strokeStyle = ink; g.lineCap = 'round'; g.lineWidth = 9 * k;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(r - 34 * k * s, r + 30 * k); g.lineTo(r + 34 * k * s, r - 6 * k + 36 * k); g.stroke();
      for (const e of [[r - 34 * k * s, r + 30 * k], [r + 34 * k * s, r + 30 * k]]) { g.fillStyle = ink; g.beginPath(); g.arc(e[0] - 3 * k, e[1] - 3 * k, 6 * k, 0, Math.PI * 2); g.arc(e[0] + 3 * k, e[1] + 4 * k, 6 * k, 0, Math.PI * 2); g.fill(); }
    }
    // the skull: a round top, a jaw, two eye holes and a nose
    g.fillStyle = ink;
    g.beginPath(); g.arc(r, r - 8 * k, 27 * k, Math.PI * 0.95, Math.PI * 0.05); g.lineTo(r + 18 * k, r + 22 * k); g.lineTo(r - 18 * k, r + 22 * k); g.closePath(); g.fill();
    g.fillStyle = '#f2bd3a';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(r + 11 * k * s, r - 6 * k, 7.5 * k, 8.5 * k, 0, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.moveTo(r, r + 4 * k); g.lineTo(r - 4 * k, r + 11 * k); g.lineTo(r + 4 * k, r + 11 * k); g.closePath(); g.fill();
    for (let i = -1; i <= 1; i++) g.fillRect(r + i * 7 * k - 1.5 * k, r + 15 * k, 3 * k, 7 * k);
    return c;
  };
  let img = null;
  P.coinImg = () => img || (img = P.coinCanvas(96).toDataURL('image/png'));

  // ---------- the hunt, as the cloud has it (looked up when the main menu shows, at most every 5 minutes)
  let hunt = null, huntAt = 0;
  P.refresh = function (force) {
    if (!BL.Cloud || (!force && Date.now() - huntAt < 300000)) return;
    huntAt = Date.now();
    BL.Cloud.get('/api/pirate').then((j) => { hunt = j; if (M().screen === 'main' && !BL.game && !ovOpen()) M().render(); }).catch(() => { huntAt = Date.now() - 240000; });
  };

  // ---------- after a match: each goal you scored is a roll (playlists and tournaments; not Free Play, training,
  // exhibitions or private matches)
  P.counts = (game) => !!(game && game.mode !== 'freeplay' && !game.drill && (game.cfg.playlist || (game.cfg.ctx && game.cfg.ctx.kind === 'tour')));
  P.onMatch = function (game, local) {
    const goals = local && local.stats ? local.stats.goals | 0 : 0;
    if (!goals || !P.counts(game) || !BL.Cloud) return;
    BL.Cloud.post('/api/pirate/roll', { key: BL.Cloud.key('pirateKey'), name: S().p.name, goals: Math.min(goals, 4) })
      .then((j) => { if (j && j.win && j.id) P.found(j.id); else if (j && j.gone) huntAt = 0; })
      .catch(() => {});
  };
  P.found = function (id, test) {
    const s = st();
    s.ticket = id; s.at = Date.now(); s.claimed = false; s.shown = false; s.test = !!test;
    if (!S().p.inventory.some((e) => e.id === ITEM.id)) { const e = S().addItem(ITEM.id, null, null, true); e.isNew = true; }
    S().save();
    huntAt = 0;
    if (BL.Audio) BL.Audio.play('matchfound', 1);
    M().toast('YOU FOUND THE POCKET TOKEN!');
  };
  // the claim form comes up by itself the next time you're in the menus (not over the results)
  setInterval(() => {
    const s = S() && S().p && S().p.pirate;
    if (!s || !s.ticket || s.claimed || s.shown || BL.game || !M() || M().screen !== 'main' || ovOpen()) return;
    s.shown = true; S().save(); P.claimDlg();
  }, 1000);

  // Anyone can find it; claiming the gift needs a linked Epic account (2026-12-04, user: "non epic accounts can get it
  // but to claim u need one"): the gift goes to the linked name
  P.claimDlg = function (err) {
    const s = st(), epic = S().p.epicName || '';
    const how = `<p class="pt-small">How it works: the creator sends a friend request to your Epic account. Accept it. Epic only lets friends of at least 2 days send each other gifts, so the gift comes after that. Only the creator sees your Epic name, and it's deleted once the gift is sent. Gifts come from the creator of this fan game, not from Epic Games.</p>`;
    M().openOverlay(`<div class="dlg rl-dlg pt-dlg"><img class="pt-coin" src="${P.coinImg()}" alt="">
      <h2>YOU FOUND THE POCKET TOKEN!</h2><p class="pt-odds">A 1 in 1,000,000 find${s.test ? ' (a test find: only the owner can make these)' : ''}. It's in your Garage as a topper.</p>
      ${epic ? `<p>The creator of this game will send a <b>real Fortnite gift</b> to your Epic account:</p><div class="pt-epic"><b>${esc(epic)}</b>${btn('CHANGE', 'epicLink', 'claim')}</div>`
        : `<p>To claim your <b>real Fortnite gift</b>, link your Epic account first (Profile &gt; LINK EPIC ACCOUNT). You keep the token either way, and you can claim the gift any time from the news card on the main menu.</p>`}
      ${err ? `<p class="pt-err">${esc(err)}</p>` : ''}
      ${how}
      <div class="row end">${btn('LATER', 'closeOv')}${epic ? btn('CLAIM GIFT', 'pirateSend', '', 'hot') : btn('LINK EPIC ACCOUNT', 'epicLink', 'claim', 'hot')}</div></div>`);
  };
  P.send = function () {
    const s = st(), epic = S().p.epicName || '';
    if (!epic) { P.epicDlg(null, true); return; }
    BL.Cloud.post('/api/pirate/claim', { id: s.ticket, key: BL.Cloud.key('pirateKey'), epic })
      .then(() => {
        s.claimed = true; S().save();
        M().closeOverlay(); M().toast('Claimed! Watch for a friend request on Epic from the creator.'); M().render();
      })
      .catch((e) => P.claimDlg(e.message || 'Could not send it: try again in a moment.'));
  };

  // ---------- the announcement (top of the main menu's news column)
  P.card = function () {
    P.refresh();
    const s = st(), mine = s.ticket && !s.claimed, found = hunt && hunt.found;
    const claimed = s.ticket && s.claimed && !s.test;
    const head = mine ? 'YOU FOUND IT!' : claimed ? 'YOUR GIFT IS ON ITS WAY' : found ? 'FOUND BY ' + String(found.name || '').toUpperCase() : 'ONE IS HIDDEN';
    const sub = mine ? 'Claim your real Fortnite gift' : claimed ? "Accept the creator's friend request on Epic"
      : found ? 'A new one is hidden once their gift is sent' : 'Every goal you score online is a 1 in 1,000,000 chance to find it and win a real Fortnite gift';
    const owner = BL.Owner && BL.Owner.is();
    return `<div class="nw-card nw-pt ${mine ? 'hot' : ''}" data-act="${mine ? 'pirateClaim' : 'pirateInfo'}"><div class="nw-art"><img class="pt-ncoin" src="${P.coinImg()}" alt="" draggable="false"><b>POCKET TOKEN</b><span>${esc(head)}</span></div><div class="nw-sub"><small>${esc(sub)}</small></div>${owner ? `<button class="pt-own" data-act="pirateOwner" title="Pocket Token finds (owner)">FINDS</button>` : ''}</div>`;
  };
  P.infoDlg = function () {
    const found = hunt && hunt.found;
    M().openOverlay(`<div class="dlg rl-dlg pt-dlg"><img class="pt-coin" src="${P.coinImg()}" alt=""><h2>THE POCKET TOKEN</h2>
      <p>${found ? `It was found by <b>${esc(found.name)}</b>! Once the creator has sent their gift, a new one is hidden.` : 'One Pocket Token is hidden in the game right now.'}</p>
      <ul class="pt-rules"><li>Every goal you score in an online playlist or tournament match is a <b>1 in 1,000,000 chance (0.0001%)</b> of finding it, up to 4 goals a match.</li>
      <li>Not Free Play, training, exhibition or private matches.</li>
      <li>Anyone can find it. Whoever does gets the <b>Pocket Token</b> topper, the only one in the game, and a <b>real Fortnite gift</b> from the creator of this game.</li>
      <li>To claim the gift you need an Epic account linked (Profile &gt; LINK EPIC ACCOUNT). The creator adds you on Epic and sends it 2 days later (Epic's rule for gifts).</li>
      <li>There's only one at a time: nobody else can find one until the last finder's gift is sent.</li></ul>
      <p class="pt-small">No purchase needed. Gifts come from the creator of this fan game, not from Epic Games.</p>
      <div class="row end">${btn('CLOSE', 'closeOv', '', 'hot')}</div></div>`);
  };

  // ---------- the owner's list of finds (needs the owner code, entered in the owner's profile)
  P.ownerDlg = function (msg) {
    const owner = S().p.ownerCode;
    M().openOverlay(`<div class="dlg rl-dlg wide pt-dlg"><h2>POCKET TOKEN FINDS</h2><div id="ptRows" class="pt-rows"><div class="muted">Loading...</div></div>${msg ? `<p class="pt-small">${esc(msg)}</p>` : ''}
      <p class="pt-small">When you've sent someone's gift, press SENT: their Epic name is deleted and a new token is hidden. TEST FIND gives you a pretend find to try the claim screen (it hides nothing).</p>
      <div class="row end">${btn('TEST FIND', 'pirateTest')}${btn('CLOSE', 'closeOv', '', 'hot')}</div></div>`);
    if (!BL.Cloud) return;
    BL.Cloud.post('/api/pirate/list', { owner }).then((j) => {
      const el = document.getElementById('ptRows'); if (!el) return;
      const rows = j.rows || [];
      el.innerHTML = rows.length ? `<table class="rl-table"><tr><th>FOUND</th><th>PLAYER</th><th>EPIC NAME</th><th>STATUS</th><th></th></tr>${rows.map((r) => `<tr><td>${new Date(r.won).toLocaleString()}</td><td>${esc(r.name)}</td><td><b>${esc(r.epic || '-')}</b></td><td>${esc(r.status === 'won' ? 'waiting for their name' : r.status === 'claimed' ? 'send the gift' : r.status === 'test' ? 'test' : 'sent')}</td><td>${r.status !== 'sent' ? btn('SENT', 'pirateSent', r.id) : ''}</td></tr>`).join('')}</table>` : '<div class="muted">Nobody has found it yet.</div>';
    }).catch((e) => { const el = document.getElementById('ptRows'); if (el) el.innerHTML = `<div class="muted">${esc(e.message)}</div>`; });
  };
  P.sent = (id) => BL.Cloud.post('/api/pirate/sent', { owner: S().p.ownerCode, id }).then(() => { huntAt = 0; P.ownerDlg('Marked as sent.'); }).catch((e) => P.ownerDlg(e.message));
  P.test = () => BL.Cloud.post('/api/pirate/testwin', { owner: S().p.ownerCode, key: BL.Cloud.key('pirateKey'), name: S().p.name })
    .then((j) => { P.found(j.id, true); M().closeOverlay(); st().shown = true; P.claimDlg(); }).catch((e) => P.ownerDlg(e.message));

  // ---------- linking your Epic name (optional)
  let backToClaim = false;
  P.epicDlg = function (err, fromClaim) {
    if (fromClaim != null) backToClaim = !!fromClaim;
    const cur = S().p.epicName || '';
    M().openOverlay(`<div class="dlg rl-dlg pt-dlg"><h2>LINK EPIC ACCOUNT</h2>
      <p>Optional. Type your Epic Games name (the one you have in Fortnite). It's kept in your profile, and it's where the Fortnite gift goes if you find the Pocket Token (you need one linked to claim it).</p>
      <input id="epicIn" class="pt-in" maxlength="32" value="${esc(cur)}" placeholder="Your Epic name" autocomplete="off">
      ${err ? `<p class="pt-err">${esc(err)}</p>` : ''}
      <p class="pt-small">This doesn't sign you in to Epic and nothing is checked with Epic: it's just the name you type.</p>
      <div class="row end">${cur ? btn('UNLINK', 'epicUnlink') : ''}${btn('CANCEL', 'closeOv')}${btn('SAVE', 'epicSave', '', 'hot')}</div></div>`);
    setTimeout(() => { const el = document.getElementById('epicIn'); if (el) el.focus(); }, 50);
  };
  P.epicSave = function () {
    const el = document.getElementById('epicIn'), v = (el ? el.value : '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 32);
    if (v.length < 2) { P.epicDlg('That name is too short.'); return; }
    S().p.epicName = v; S().save(); M().closeOverlay(); M().toast('Epic account linked: ' + v);
    if (backToClaim && st().ticket && !st().claimed) { backToClaim = false; P.claimDlg(); } else M().render();
  };
  P.epicUnlink = () => { S().p.epicName = null; S().save(); M().closeOverlay(); M().toast('Epic account unlinked'); M().render(); };

  // the menu's buttons
  const hook = () => {
    const X = M() && M()._x;
    if (!X) { setTimeout(hook, 50); return; }
    Object.assign(X.ACT, {
      pirateInfo: () => P.infoDlg(), pirateClaim: () => P.claimDlg(), pirateSend: () => P.send(),
      pirateOwner: () => P.ownerDlg(), pirateSent: (id) => P.sent(id), pirateTest: () => P.test(),
      epicLink: (a) => P.epicDlg(null, a === 'claim'), epicSave: () => P.epicSave(), epicUnlink: () => P.epicUnlink(),
    });
  };
  hook();
})(window.BL);
