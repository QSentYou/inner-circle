// Kindred Clash: an original pixel-creature collector. Raise a team, train, learn moves, duel other members.
(function () {
  const ui = new Proxy({}, { get: (_, k) => IC.ui[k] }), X = () => IC.ext, snd = e => IC.sound && IC.sound.play(e), esc = s => ui.esc(s), $ = (el, s) => el.querySelector(s);
  const TY = { Ember: '#ff8a3d', Tide: '#3dc8ff', Bloom: '#6fdc6a', Volt: '#ffe14a', Stone: '#c2b8a3', Shade: '#a68cff', Plain: '#d8d8d8' };
  const STRONG = { Ember: ['Bloom'], Tide: ['Ember', 'Stone'], Bloom: ['Tide', 'Stone'], Volt: ['Tide', 'Shade'], Stone: ['Volt', 'Ember'], Shade: ['Bloom', 'Volt'] };
  const eff = (mt, dt) => mt === 'Plain' ? 1 : (STRONG[mt] || []).includes(dt) ? 1.5 : (STRONG[dt] || []).includes(mt) ? 0.67 : 1;
  const M = (n, t, p, k, lv) => ({ n, t, p, k: k || 'dmg', lv: lv || 1 });
  const SP = {
    cindercrab: { n: 'Cindercrab', t: 'Ember', b: [46, 12, 13, 8], ds: 'A hermit crab that carries a coal that never cools.', mv: [M('Pinch', 'Plain', 6), M('Coal Toss', 'Ember', 8), M('Shell Up', 'Plain', 0, 'def', 3), M('Magma Snap', 'Ember', 12, 'dmg', 5), M('Ash Cloud', 'Shade', 0, 'weak', 7), M('Eruption Shell', 'Ember', 16, 'dmg', 9)] },
    driftbell: { n: 'Driftbell', t: 'Tide', b: [42, 11, 10, 12], ds: 'A lantern jelly that rings softly when the tide turns.', mv: [M('Sting', 'Plain', 6), M('Bubble Pulse', 'Tide', 8), M('Glow Calm', 'Tide', 0, 'heal', 3), M('Riptide', 'Tide', 12, 'dmg', 5), M('Static Veil', 'Volt', 9, 'dmg', 7), M('Abyss Bell', 'Tide', 16, 'dmg', 9)] },
    thornhog: { n: 'Thornhog', t: 'Bloom', b: [48, 11, 12, 9], ds: 'Its spines bloom in spring and sting all year.', mv: [M('Roll', 'Plain', 6), M('Vine Lash', 'Bloom', 8), M('Spine Guard', 'Plain', 0, 'def', 3), M('Petal Burst', 'Bloom', 12, 'dmg', 5), M('Root Mend', 'Bloom', 0, 'heal', 7), M('Bramble Storm', 'Bloom', 16, 'dmg', 9)] },
    voltmoth: { n: 'Voltmoth', t: 'Volt', b: [38, 13, 9, 14], ds: 'Moth fuzz full of static. Loves porch lights.', mv: [M('Flutter', 'Plain', 6), M('Static Dust', 'Volt', 8), M('Dazzle', 'Volt', 0, 'weak', 3), M('Arc Dive', 'Volt', 12, 'dmg', 5), M('Gust', 'Plain', 10, 'dmg', 7), M('Storm Wings', 'Volt', 16, 'dmg', 9)] },
    cragdillo: { n: 'Cragdillo', t: 'Stone', b: [50, 12, 15, 6], ds: 'Rolls into a crystal ball when startled.', mv: [M('Tumble', 'Plain', 6), M('Pebble Shot', 'Stone', 8), M('Curl Up', 'Plain', 0, 'def', 3), M('Crystal Ram', 'Stone', 12, 'dmg', 5), M('Dust Kick', 'Plain', 0, 'weak', 7), M('Quake Roll', 'Stone', 16, 'dmg', 9)] },
    duskowl: { n: 'Duskowl', t: 'Shade', b: [42, 13, 10, 11], ds: 'Hoots in moon phases. Smoke trails its wings.', mv: [M('Peck', 'Plain', 6), M('Shade Dart', 'Shade', 8), M('Night Hoot', 'Shade', 0, 'weak', 3), M('Moon Veil', 'Shade', 0, 'heal', 5), M('Talon Dive', 'Plain', 12, 'dmg', 7), M('Eclipse Dive', 'Shade', 16, 'dmg', 9)] }
  };

  // 0.4.0: twelve more original creatures
  Object.assign(SP, {
    frostail: { n: 'Frostail', t: 'Tide', b: [40, 13, 9, 14], ds: 'A fox whose icicle tail chimes in the cold.', mv: [M('Nip', 'Plain', 6), M('Ice Flick', 'Tide', 8), M('Snow Veil', 'Tide', 0, 'def', 3), M('Hail Dash', 'Tide', 12, 'dmg', 5), M('Chill Howl', 'Shade', 0, 'weak', 7), M('Blizzard Tail', 'Tide', 16, 'dmg', 10)] },
    mosshell: { n: 'Mosshell', t: 'Bloom', b: [54, 10, 16, 5], ds: 'A slow turtle that grows a tiny tree on its back.', mv: [M('Bump', 'Plain', 6), M('Leaf Toss', 'Bloom', 8), M('Bark Up', 'Plain', 0, 'def', 3), M('Root Slam', 'Bloom', 12, 'dmg', 5), M('Sap Mend', 'Bloom', 0, 'heal', 7), M('Grove Quake', 'Stone', 16, 'dmg', 10)] },
    zaphog: { n: 'Zaphog', t: 'Volt', b: [44, 13, 11, 11], ds: 'Its quills spark when it is happy.', mv: [M('Roll', 'Plain', 6), M('Zap Quill', 'Volt', 8), M('Charge Up', 'Volt', 0, 'def', 3), M('Spark Spin', 'Volt', 12, 'dmg', 5), M('Static Glare', 'Volt', 0, 'weak', 7), M('Thunder Ball', 'Volt', 16, 'dmg', 10)] },
    magmander: { n: 'Magmander', t: 'Ember', b: [46, 14, 11, 10], ds: 'A salamander that naps in warm lava pools.', mv: [M('Tail Whip', 'Plain', 6), M('Cinder Spit', 'Ember', 8), M('Heat Haze', 'Ember', 0, 'weak', 3), M('Lava Lunge', 'Ember', 12, 'dmg', 5), M('Scale Harden', 'Stone', 0, 'def', 7), M('Eruption', 'Ember', 16, 'dmg', 10)] },
    lilypad: { n: 'Lilypip', t: 'Tide', b: [44, 11, 11, 12], ds: 'A puddle frog that wears a lily pad hat.', mv: [M('Hop', 'Plain', 6), M('Bubble Pop', 'Tide', 8), M('Lily Shade', 'Bloom', 0, 'heal', 3), M('Splash Kick', 'Tide', 12, 'dmg', 5), M('Croak', 'Plain', 0, 'weak', 7), M('Monsoon', 'Tide', 16, 'dmg', 10)] },
    moonpaw: { n: 'Moonpaw', t: 'Shade', b: [40, 14, 9, 14], ds: 'A shadow cat with eyes like two moons.', mv: [M('Scratch', 'Plain', 6), M('Night Swipe', 'Shade', 8), M('Vanish', 'Shade', 0, 'def', 3), M('Moon Pounce', 'Shade', 12, 'dmg', 5), M('Stare Down', 'Shade', 0, 'weak', 7), M('Eclipse Claw', 'Shade', 16, 'dmg', 10)] },
    pebblepup: { n: 'Pebblepup', t: 'Stone', b: [52, 12, 15, 7], ds: 'A pup made of river stones. Loves fetch.', mv: [M('Headbutt', 'Plain', 6), M('Gravel Bark', 'Stone', 8), M('Stone Skin', 'Stone', 0, 'def', 3), M('Boulder Bound', 'Stone', 12, 'dmg', 5), M('Growl', 'Plain', 0, 'weak', 7), M('Landslide', 'Stone', 16, 'dmg', 10)] },
    breezling: { n: 'Breezling', t: 'Plain', b: [38, 12, 9, 16], ds: 'A sparrow that rides every gust it can find.', mv: [M('Peck', 'Plain', 6), M('Gust', 'Plain', 8), M('Feather Fluff', 'Plain', 0, 'def', 3), M('Sky Dive', 'Plain', 12, 'dmg', 5), M('Tailwind', 'Plain', 0, 'heal', 7), M('Cyclone', 'Volt', 16, 'dmg', 10)] },
    shroombun: { n: 'Shroombun', t: 'Bloom', b: [46, 11, 12, 11], ds: 'A bunny with a mushroom cap. Spores make you sleepy.', mv: [M('Thump', 'Plain', 6), M('Spore Puff', 'Bloom', 8), M('Cap Guard', 'Bloom', 0, 'def', 3), M('Fungal Hop', 'Bloom', 12, 'dmg', 5), M('Drowsy Dust', 'Shade', 0, 'weak', 7), M('Mycelium Burst', 'Bloom', 16, 'dmg', 10)] },
    coralfin: { n: 'Coralfin', t: 'Tide', b: [42, 12, 12, 12], ds: 'A seahorse with a crown of living coral.', mv: [M('Snout Tap', 'Plain', 6), M('Reef Jet', 'Tide', 8), M('Coral Ward', 'Stone', 0, 'def', 3), M('Tidal Twirl', 'Tide', 12, 'dmg', 5), M('Soothing Current', 'Tide', 0, 'heal', 7), M('Abyss Wave', 'Tide', 16, 'dmg', 10)] },
    sparkbug: { n: 'Sparkbug', t: 'Volt', b: [36, 13, 8, 17], ds: 'A firefly beetle that lights up summer nights.', mv: [M('Buzz', 'Plain', 6), M('Glow Bolt', 'Volt', 8), M('Flash', 'Volt', 0, 'weak', 3), M('Arc Sting', 'Volt', 12, 'dmg', 5), M('Shell Close', 'Stone', 0, 'def', 7), M('Lightning Swarm', 'Volt', 16, 'dmg', 10)] },
    nimbaa: { n: 'Nimbaa', t: 'Plain', b: [50, 10, 13, 9], ds: 'A lamb made of cloud. Rains when it cries.', mv: [M('Fluff Ram', 'Plain', 6), M('Drizzle', 'Tide', 8), M('Cloud Cushion', 'Plain', 0, 'def', 3), M('Puff Charge', 'Plain', 12, 'dmg', 5), M('Rainbow Rest', 'Plain', 0, 'heal', 7), M('Storm Wool', 'Volt', 16, 'dmg', 10)] }
  });
  IC.critSP = SP;
  const IMG = k => 'img/px/cr-' + k + '.webp';
  const stats = c => { const b = SP[c.sp].b, L = c.lv; return { hp: Math.round(b[0] + L * 4), atk: Math.round(b[1] + L * 1.6), def: Math.round(b[2] + L * 1.3), spd: b[3] + L }; };
  const known = c => SP[c.sp].mv.filter(m => m.lv <= c.lv);
  const need = lv => 10 + lv * 8;
  const mkC = (sp, lv) => { const c = { id: IC.uid(), sp, nick: SP[sp].n, lv: lv || 1, xp: 0 }; c.moves = known(c).slice(-4).map(m => m.n); return c; };
  function gainXp(c, xp, log) { c.xp += xp; while (c.xp >= need(c.lv) && c.lv < 30) { c.xp -= need(c.lv); c.lv++; log && log.push(c.nick + ' grew to Lv ' + c.lv + '!'); const nm = SP[c.sp].mv.find(m => m.lv === c.lv); if (nm) { log && log.push(c.nick + ' learned ' + nm.n + '!'); if (c.moves.length < 4) c.moves.push(nm.n); else c.newMove = nm.n; } } }
  // battle engine (shared by wild battles and duels)
  const snap = c => ({ sp: c.sp, nick: c.nick, lv: c.lv, moves: c.moves.slice(0, 4), s: stats(c) });
  function hit(a, b, mv, st, log) {
    const A = a.s, B = b.s, ab = st.buf[a._k] || { a: 0, d: 0 }, bb = st.buf[b._k] || { a: 0, d: 0 };
    st.fx = { k: mv.k, t: mv.t, n: mv.n, by: a._k }; st.stat = st.stat || {};
    if (mv.k === 'heal') { const v = Math.round(A.hp * 0.3); a.hp = Math.min(A.hp, a.hp + v); log.push(a.nick + ' used ' + mv.n + ' and healed ' + v + '.'); return; }
    if (mv.k === 'def') { ab.d = Math.min(3, ab.d + 1); st.buf[a._k] = ab; log.push(a.nick + ' used ' + mv.n + '. Defense up!'); return; }
    if (mv.k === 'weak') { bb.a = Math.max(-3, bb.a - 1); st.buf[b._k] = bb; log.push(a.nick + ' used ' + mv.n + '. ' + b.nick + '’s attack fell!'); return; }
    const e = eff(mv.t, SP[b.sp].t), atk = A.atk * (1 + 0.25 * ab.a), def = B.def * (1 + 0.25 * bb.d);
    const cr = Math.random() < 0.0833, dmg = Math.max(1, Math.round((mv.p * (atk / def) * 1.1 + 2) * e * (cr ? 1.5 : 1) * (0.85 + Math.random() * 0.15) * (1 + a.lv / 25)));
    b.hp -= dmg; Object.assign(st.fx, { dmg: dmg, e: e, crit: cr }); log.push(a.nick + ' used ' + mv.n + ' for ' + dmg + (cr ? '. A critical hit!' : '') + (e > 1 ? ' It’s super effective!' : e < 1 ? ' Not very effective.' : ''));
    const SS = { Ember: 'burn', Volt: 'zap', Bloom: 'seed', Tide: 'soak' }[mv.t]; if (SS && b.hp > 0 && !st.stat[b._k] && Math.random() < 0.15) { st.stat[b._k] = SS; st.fx.stat = SS; log.push(b.nick + ({ burn: ' was burned!', zap: ' is zapped and twitchy!', seed: ' was seeded with brambles!', soak: ' is soaked and slowed!' })[SS]); }
  }
  const MV = (c, n) => SP[c.sp].mv.find(m => m.n === n) || SP[c.sp].mv[0];
  function card(c, small) { const s = stats(c), sp = SP[c.sp]; return '<div class="crc' + (small ? ' sm' : '') + '"><img alt="" src="' + IMG(c.sp) + '"><div style="flex:1;min-width:0"><b>' + esc(c.nick) + '</b> <span class="ty" style="background:' + TY[sp.t] + '">' + sp.t + '</span><div class="xs mut">Lv ' + c.lv + ' · HP ' + s.hp + ' · ATK ' + s.atk + ' · DEF ' + s.def + '</div>' + (small ? '' : '<div class="xpb"><i style="width:' + Math.round(100 * c.xp / need(c.lv)) + '%"></i></div>') + '</div></div>'; }

  let dex = null;
  const blank = () => ({ v: 1, coins: 0, roster: [], team: [], wins: 0, losses: 0, drills: { d: '', n: 0 }, counted: [] });
  async function loadDex() { const ok = await X().ready('dex').catch(() => false); const local = () => { try { return JSON.parse(localStorage.getItem('ic.v1.x.mydex.' + ui.me.id) || 'null'); } catch (e) { return null; } }; dex = (ok ? await X().myDex().catch(() => null) : local()) || null; return ok; }
  async function saveDex() { const ok = await X().ready('dex').catch(() => false); if (ok) await X().saveDex(dex); else localStorage.setItem('ic.v1.x.mydex.' + ui.me.id, JSON.stringify(dex)); }
  async function settle() { // count finished duels once
    if (!(await X().ready('games').catch(() => false))) return;
    const gs = (await X().games()).filter(g => g.kind === 'critter' && g.status === 'done' && g.players.includes(ui.me.id) && !(dex.counted || []).includes(g.id));
    for (const g of gs) { dex.counted = (dex.counted || []).concat(g.id).slice(-200); if (g.winner === ui.me.id) { dex.wins++; dex.coins += 30; (dex.team || []).forEach(id => { const c = dex.roster.find(x => x.id === id); c && gainXp(c, 25, []); }); } else dex.losses++; }
    if (gs.length) await saveDex();
  }

  async function view(main) {
    const online = await loadDex();
    if (!dex) return starter(main, online);
    await settle().catch(() => {});
    const team = dex.team.map(id => dex.roster.find(c => c.id === id)).filter(Boolean);
    const today = new Date().toDateString(); if (dex.drills.d !== today) dex.drills = { d: today, n: 0 };
    main.innerHTML = '<div class="view"><div class="row"><button class="btn g s" id="bk">Game Night</button></div><div class="crban"><img alt="" src="' + IMG('voltmoth') + '"><div><h1>Kindred Clash</h1><div class="sm">Raise original pixel creatures, learn moves and duel the crew.</div></div></div>' +
      (online ? '' : '<div class="card soon sm"><b>Saved on this device for now.</b> Online duels and cloud saves switch on after a database update.</div>') +
      '<div class="card row wrap"><span class="pill">🪙 ' + dex.coins + '</span><span class="pill">W ' + dex.wins + ' · L ' + dex.losses + '</span><span class="sp"></span><button class="btn s" id="wild">Wild encounter</button><button class="btn g s" id="dr"' + (dex.drills.n >= 5 ? ' disabled' : '') + '>Drills (' + (5 - dex.drills.n) + ' left today)</button></div>' +
      '<div class="card"><div class="sec">Your team (up to 3) · tap to manage</div>' + team.map(c => '<div data-c="' + c.id + '" class="tap">' + card(c) + '</div>').join('') + '</div>' +
      '<div class="card"><div class="sec">Duel a member</div>' + (online ? '<div class="row wrap" id="duelers">' + ui.members.filter(m => m.status === 'approved' && m.id !== ui.me.id).map(m => '<button class="chip" data-duel="' + m.id + '">@' + esc(m.handle) + '</button>').join('') + '<button class="chip" data-duel="">Open challenge</button></div><div class="xs mut">They answer with their own team. Turn-based, so either of you can come back later.</div>' : '<div class="xs mut">Coming soon.</div>') + '</div>' +
      '<div class="card"><div class="sec">Collection (' + dex.roster.length + '/12)</div>' + dex.roster.filter(c => !dex.team.includes(c.id)).map(c => '<div data-c="' + c.id + '" class="tap">' + card(c, 1) + '</div>').join('') + (dex.roster.length <= team.length ? '<div class="xs mut">Win wild encounters for a chance to befriend new creatures.</div>' : '') + '</div>' +
      '<div class="card"><div class="sec">Field guide</div><div class="dexg">' + Object.entries(SP).map(([k, s]) => '<div class="dx' + (dex.roster.some(c => c.sp === k) ? '' : ' unk') + '"><img alt="" src="' + IMG(k) + '"><b>' + s.n + '</b><span class="ty" style="background:' + TY[s.t] + '">' + s.t + '</span></div>').join('') + '</div><div class="xs mut" style="margin-top:6px">Ember beats Bloom · Tide beats Ember and Stone · Bloom beats Tide and Stone · Volt beats Tide and Shade · Stone beats Volt and Ember · Shade beats Bloom and Volt</div></div>' + ui.footer() + '</div>';
    $(main, '#bk').onclick = () => IC.go('play');
    main.querySelectorAll('[data-c]').forEach(el => el.onclick = () => manage(dex.roster.find(c => c.id === el.dataset.c), () => view(main)));
    $(main, '#wild').onclick = () => wild(main);
    $(main, '#dr').onclick = async () => { const L = []; dex.drills.n++; team.forEach(c => gainXp(c, 6, L)); await saveDex(); snd(L.length ? 'level' : 'ok'); ui.toast(L.length ? L.join(' ') : 'Team trained: +6 XP each.', 3500); view(main); };
    main.querySelectorAll('[data-duel]').forEach(b => b.onclick = async () => {
      if (!team.length) return ui.toast('Pick a team first.');
      try { const g = await X().createGame({ kind: 'critter', title: 'Kindred Clash duel', invited: b.dataset.duel ? [b.dataset.duel] : [], max: 2, state: {}, seat: { team: team.map(snap) } }); snd('ok'); ui.toast('Challenge sent.'); IC.games.cur = g.id; IC.go('game'); } catch (e) { ui.toast(e.message); }
    });
  }
  function starter(main, online) {
    main.innerHTML = '<div class="view"><div class="row"><button class="btn g s" id="bk">Game Night</button></div><h1>Choose your first partner</h1><div class="sm mut">You can befriend the others in the wild later.</div>' + (online ? '' : '<div class="card soon sm" style="margin-top:10px"><b>Saved on this device for now.</b> Online duels and cloud saves are coming soon, after a database update.</div>') + '<div class="dexg big">' + ['cindercrab', 'driftbell', 'thornhog', 'lumifin', 'quartzling', 'galewisp', 'dewvine'].filter(k => SP[k]).map(k => '<button class="dx" data-s="' + k + '"><img alt="" src="' + IMG(k) + '"><b>' + SP[k].n + '</b><span class="ty" style="background:' + TY[SP[k].t] + '">' + SP[k].t + '</span><span class="xs mut">' + SP[k].ds + '</span></button>').join('') + '</div>' + ui.footer() + '</div>';
    $(main, '#bk').onclick = () => IC.go('play');
    main.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => { dex = blank(); const c = mkC(b.dataset.s, 3); dex.roster.push(c); dex.team = [c.id]; dex.coins = 20; await saveDex(); snd('win'); ui.toast(SP[c.sp].n + ' joined you!'); view(main); });
  }
  function manage(c, done) {
    const kn = known(c), inTeam = dex.team.includes(c.id);
    ui.modal('<div class="crbig"><img alt="" src="' + IMG(c.sp) + '"></div>' + card(c) + '<p class="sm">' + esc(SP[c.sp].ds) + '</p><label for="nk">Nickname</label><input type="text" id="nk" maxlength="16" value="' + esc(c.nick) + '"><div class="sec" style="margin-top:10px">Moves (choose up to 4)</div><div class="row wrap" id="mv">' + kn.map(m => '<button class="chip' + (c.moves.includes(m.n) ? ' on' : '') + '" data-m="' + esc(m.n) + '"><span class="ty" style="background:' + TY[m.t] + '">' + m.t + '</span> ' + esc(m.n) + (m.k === 'dmg' ? ' · ' + m.p : ' · ' + ({ heal: 'heal', def: 'guard', weak: 'weaken' })[m.k]) + '</button>').join('') + '</div>' +
      '<div class="xs mut">Next move at Lv ' + ((SP[c.sp].mv.find(m => m.lv > c.lv) || {}).lv || '—') + '</div><div class="row" style="margin-top:12px"><button class="btn g s" id="tm">' + (inTeam ? 'Bench' : 'Add to team') + '</button><span class="sp"></span><button class="btn s" id="sv">Save</button></div>', (md, close) => {
      let mv = c.moves.slice();
      md.querySelectorAll('#mv .chip').forEach(b => b.onclick = () => { const n = b.dataset.m, i = mv.indexOf(n); if (i >= 0) { if (mv.length > 1) mv.splice(i, 1); } else if (mv.length < 4) mv.push(n); else return ui.toast('Four moves max. Tap one to forget it first.'); md.querySelectorAll('#mv .chip').forEach(x => x.classList.toggle('on', mv.includes(x.dataset.m))); });
      $(md, '#tm').onclick = async () => { if (inTeam) { if (dex.team.length <= 1) return ui.toast('Keep at least one on the team.'); dex.team = dex.team.filter(x => x !== c.id); } else { if (dex.team.length >= 3) return ui.toast('Team is full (3).'); dex.team.push(c.id); } await saveDex(); close(); done(); };
      $(md, '#sv').onclick = async () => { c.nick = $(md, '#nk').value.trim() || SP[c.sp].n; c.moves = mv; delete c.newMove; await saveDex(); close(); snd('ok'); done(); };
    });
  }

  // ---- 0.5.1 Kindred Clash battle FX (per-type move effects, lunge/recoil, hit flash, super-effective burst, crits, faint, intro, victory XP) ----
  const E5 = () => IC.engine, sfx = k => { try { if (IC.kcSfx && IC.kcSfx(k)) return; k.indexOf('kc:') === 0 || (E5() && E5().sfx(k)); } catch (e) { } };
  function kfx(el) { const cv = el.querySelector('.kc-cv'), ar = el.querySelector('.arena'); if (!cv || !ar) return null; const r = ar.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; const x = cv.getContext('2d'); x.scale(d, d); const P = []; let run = true, last = performance.now(); const cap = (E5() && E5().tier && E5().tier() === 'desktop') ? 700 : 300;
    const loop = now => { if (!run) return; const dt = Math.min(.05, (now - last) / 1000); last = now; x.clearRect(0, 0, r.width, r.height); for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.l -= dt; if (p.l <= 0) { P.splice(i, 1); continue; } if (p.fn) { p.fn(x, 1 - p.l / p.ml); continue; } p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = p.l / p.ml; x.globalCompositeOperation = p.add ? 'lighter' : 'source-over'; x.globalAlpha = Math.min(1, k * 1.5); x.fillStyle = p.c; x.beginPath(); if (p.sq) { x.save(); x.translate(p.x, p.y); x.rotate(p.r = (p.r || 0) + dt * 6); x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); x.restore(); } else if (p.petal) { x.ellipse(p.x, p.y, p.s, p.s * .5, p.x * .05, 0, 6.28); x.fill(); } else { x.arc(p.x, p.y, p.s * (p.grow ? (1.6 - k) : 1), 0, 6.28); x.fill(); } } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; requestAnimationFrame(loop); };
    requestAnimationFrame(loop); const add = o => { if (P.length < cap) { o.ml = o.l; P.push(o); } }; return { add, W: r.width, H: r.height, ar, stop: () => { run = false; } }; }
  const rr = (a, b) => a + Math.random() * (b - a);
  function centerOf(F, img) { const a = F.ar.getBoundingClientRect(), b = img.getBoundingClientRect(); return [b.left - a.left + b.width / 2, b.top - a.top + b.height / 2]; }
  function boltPath(x, x0, y0, x1, y1, k) { x.globalAlpha = 1 - k; x.globalCompositeOperation = 'lighter'; [[8, 'rgba(255,240,120,.35)'], [2.5, '#fff']].forEach(([w, c]) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); for (let i = 1; i <= 7; i++) x.lineTo(x0 + (x1 - x0) * i / 7 + (i < 7 ? rr(-14, 14) : 0), y0 + (y1 - y0) * i / 7); x.stroke(); }); }
  function typeFx(F, t, A, T, big) { const n = big ? 1.8 : 1, add = F.add;
    if (t === 'Ember') { for (let i = 0; i < 40 * n; i++) add({ x: A[0] + (T[0] - A[0]) * Math.random(), y: A[1] + (T[1] - A[1]) * Math.random() + rr(-10, 10), vx: rr(-20, 20), vy: rr(-90, -20), l: rr(.3, .7), s: rr(4, 9), c: Math.random() < .5 ? '#ff7a2a' : '#ffd27a', add: 1, grow: 1 }); for (let i = 0; i < 30 * n; i++) add({ x: T[0] + rr(-20, 20), y: T[1] + rr(-10, 20), vx: rr(-60, 60), vy: rr(-160, -40), g: -30, l: rr(.4, .9), s: rr(5, 11), c: Math.random() < .5 ? '#ff6a1a' : '#ffb347', add: 1, grow: 1 }); for (let i = 0; i < 8; i++) add({ x: T[0], y: T[1] - 10, vx: rr(-30, 30), vy: rr(-40, -10), l: 1.2, s: rr(8, 14), c: 'rgba(50,40,40,.5)', grow: 1 }); }
    else if (t === 'Tide') { add({ l: .6, fn: (x, k) => { x.globalAlpha = 1 - k; x.strokeStyle = '#6fd8ff'; x.lineWidth = 10 * (1 - k) + 2; x.beginPath(); x.arc(T[0], T[1] + 30, 30 + k * 60, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); x.strokeStyle = '#e8fbff'; x.lineWidth = 3; x.beginPath(); x.arc(T[0], T[1] + 30, 26 + k * 60, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); } }); for (let i = 0; i < 26 * n; i++) add({ x: T[0] + rr(-36, 36), y: T[1] + rr(0, 30), vx: rr(-10, 10), vy: rr(-90, -30), l: rr(.5, 1), s: rr(2, 6), c: 'rgba(200,245,255,.85)' }); for (let i = 0; i < 16; i++) add({ x: A[0] + (T[0] - A[0]) * i / 16, y: A[1] + (T[1] - A[1]) * i / 16 - Math.sin(i / 16 * Math.PI) * 30, vx: 0, vy: 0, l: .2 + i * .02, s: 7, c: '#3dc8ff', add: 1 }); }
    else if (t === 'Bloom') { add({ l: .7, fn: (x, k) => { x.globalAlpha = 1 - k * .7; x.strokeStyle = '#3f9a3a'; x.lineWidth = 5; for (let v = 0; v < 3; v++) { x.beginPath(); x.moveTo(T[0] - 40 + v * 40, T[1] + 50); x.bezierCurveTo(T[0] - 60 + v * 50, T[1], T[0] + 40 - v * 30, T[1] - 10, T[0] + (v - 1) * 10, T[1] - 30 * Math.min(1, k * 2)); x.stroke(); } } }); for (let i = 0; i < 30 * n; i++) add({ x: T[0] + rr(-60, 60), y: T[1] - rr(40, 90), vx: rr(-30, 30), vy: rr(20, 70), l: rr(.7, 1.3), s: rr(3, 6), c: Math.random() < .5 ? '#ff9ac8' : '#c8ff9a', petal: 1 }); }
    else if (t === 'Volt') { for (let b = 0; b < 3; b++) add({ l: .25 + b * .08, fn: (x, k) => boltPath(x, T[0] + rr(-20, 20), 0, T[0], T[1], k) }); for (let i = 0; i < 30 * n; i++) add({ x: T[0], y: T[1], vx: rr(-220, 220), vy: rr(-220, 120), g: 300, l: rr(.2, .5), s: rr(1.5, 3), c: '#fff7a0', add: 1 }); F.ar.classList.add('kc-flash'); setTimeout(() => F.ar.classList.remove('kc-flash'), 160); }
    else if (t === 'Stone') { for (let i = 0; i < 12 * n; i++) add({ x: T[0] + rr(-40, 40), y: -10 - rr(0, 80), vx: rr(-10, 10), vy: rr(260, 380), l: .55, s: rr(8, 14), c: Math.random() < .5 ? '#9a8a70' : '#6d5f4b', sq: 1 }); setTimeout(() => { for (let i = 0; i < 16; i++) add({ x: T[0] + rr(-30, 30), y: T[1] + 30, vx: rr(-60, 60), vy: rr(-40, -5), l: 1, s: rr(8, 16), c: 'rgba(170,150,120,.45)', grow: 1 }); }, 380); }
    else if (t === 'Shade') { for (let i = 0; i < 28 * n; i++) { const a0 = rr(0, 6.28), r0 = rr(40, 80); add({ l: rr(.5, .8), fn: (x, k) => { const a = a0 + k * 5, rad = r0 * (1 - k); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - k * .6; x.fillStyle = i % 2 ? '#a68cff' : '#5a2a9a'; x.beginPath(); x.arc(T[0] + Math.cos(a) * rad, T[1] + Math.sin(a) * rad * .6, 5 * (1 - k) + 2, 0, 6.28); x.fill(); } }); } }
    else { add({ l: .35, fn: (x, k) => { x.globalAlpha = 1 - k; x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, R = i % 2 ? 14 + k * 20 : 34 + k * 40; x.lineTo(T[0] + Math.cos(a) * R, T[1] + Math.sin(a) * R); } x.closePath(); x.fill(); } }); }
  }
  function banner(F, txt, cls) { const b = document.createElement('div'); b.className = 'kc-ban ' + (cls || ''); b.textContent = txt; F.ar.appendChild(b); setTimeout(() => b.remove(), 1200); }
  async function play(el, side, st) { const f = st.fx; if (!f) return; const F = kfx(el); if (!F) return; const imgs = el.querySelectorAll('.mon'), foeImg = imgs[0], meImg = imgs[1], meSide = side === 'me', A = meSide ? meImg : foeImg, B = meSide ? foeImg : meImg, AC = centerOf(F, A), BC = centerOf(F, B); const wait = ms => new Promise(r => setTimeout(r, ms));
    if (f.k === 'skip') { A.classList.add('st-zapjolt'); await wait(500); F.stop(); return; }
    if (f.k === 'heal' || f.k === 'def') { for (let i = 0; i < 24; i++) F.add({ x: AC[0] + rr(-30, 30), y: AC[1] + rr(0, 30), vx: 0, vy: rr(-80, -30), l: rr(.6, 1), s: rr(2, 4), c: f.k === 'heal' ? '#9cffb0' : '#bfe0ff', add: 1 }); sfx('kc:heal'); A.classList.add('kc-glow'); await wait(700); F.stop(); return; }
    if (f.k === 'weak') { typeFx(F, 'Shade', AC, BC); sfx('kc:Shade'); await wait(650); F.stop(); return; }
    A.classList.add('kc-wind'); sfx('kc:wind'); await wait(240); A.classList.remove('kc-wind'); A.classList.add(meSide ? 'kc-lunge-me' : 'kc-lunge-foe'); sfx('swing'); await wait(180); typeFx(F, f.t, AC, BC, f.e > 1); sfx('kc:' + f.t); await wait(f.t === 'Stone' ? 380 : 220);
    B.classList.add('kc-hit', meSide ? 'kc-knock-foe' : 'kc-knock-me'); sfx(f.crit ? 'kc:crit' : 'kc:hit'); el.querySelector('.arena').classList.add('kc-shake');
    if (f.crit) { for (let i = 0; i < 26; i++) F.add({ x: BC[0], y: BC[1], vx: rr(-260, 260), vy: rr(-260, 200), g: 200, l: rr(.3, .6), s: rr(1.5, 3), c: '#ffe27a', add: 1 }); banner(F, 'Critical!', 'crit'); }
    if (f.e > 1) { F.add({ l: .6, fn: (x, k) => { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - k; x.strokeStyle = '#ffd84a'; x.lineWidth = 8 * (1 - k) + 1; x.beginPath(); x.arc(BC[0], BC[1], 20 + k * 110, 0, 6.28); x.stroke(); } }); setTimeout(() => banner(F, 'Super effective!', 'se'), f.crit ? 380 : 0); sfx('kc:se'); }
    const num = document.createElement('div'); num.className = 'kc-num' + (f.crit ? ' crit' : '') + (f.e > 1 ? ' se' : ''); num.textContent = f.dmg || ''; num.style.left = BC[0] + 'px'; num.style.top = (BC[1] - 30) + 'px'; F.ar.appendChild(num); setTimeout(() => num.remove(), 1000);
    await wait(520); if (f.faint) { B.classList.add('kc-faint'); sfx('kc:faint'); await wait(700); } F.stop(); }
  function intro(el, foeName) { return new Promise(res => { const o = document.createElement('div'); o.className = 'kc-intro'; o.innerHTML = '<i></i><i></i><i></i><b>' + esc(foeName) + '</b>'; el.appendChild(o); sfx('crystal'); setTimeout(() => { o.classList.add('out'); setTimeout(() => { o.remove(); res(); }, 350); }, 1100); }); }
  // ---- battle screen (wild = local, duel = stored game) ----
  function arena(el, side, foe, st, myTurn, onMove, title) {
    const a = side.list[side.i], b = foe.list[foe.i];
    const sc = c => { const z = (st.stat || {})[c._k], bb = (st.buf || {})[c._k] || {}; return (z ? '<span class="kc-chip ' + z + '">' + ({ burn: 'Burn', zap: 'Zap', seed: 'Seeded', soak: 'Soaked' })[z] + '</span>' : '') + (bb.d > 0 ? '<span class="kc-chip up">DEF up</span>' : '') + (bb.a < 0 ? '<span class="kc-chip dn">ATK down</span>' : ''); };
    el.innerHTML = '<div class="arena kc-arena"><canvas class="kc-cv"></canvas><div class="fz foe"><div class="hpw"><b>' + esc(b.nick) + '</b> <span class="xs">Lv ' + b.lv + '</span> <span class="ty" style="background:' + TY[SP[b.sp].t] + '">' + SP[b.sp].t + '</span><div class="bar"><i style="width:' + Math.max(0, 100 * b.hp / b.s.hp) + '%"></i></div><span class="xs">' + Math.max(0, b.hp) + '/' + b.s.hp + '</span><div class="kc-chips">' + sc(b) + '</div></div><img alt="' + esc(b.nick) + '" src="' + IMG(b.sp) + '" class="mon f' + ((st.stat || {})[b._k] ? ' st-' + st.stat[b._k] : '') + '"></div>' +
      '<div class="fz me"><img alt="' + esc(a.nick) + '" src="' + IMG(a.sp) + '" class="mon m' + ((st.stat || {})[a._k] ? ' st-' + st.stat[a._k] : '') + '"><div class="hpw"><b>' + esc(a.nick) + '</b> <span class="xs">Lv ' + a.lv + '</span><div class="bar g"><i style="width:' + Math.max(0, 100 * a.hp / a.s.hp) + '%"></i></div><span class="xs">' + Math.max(0, a.hp) + '/' + a.s.hp + '</span><div class="kc-chips">' + sc(a) + '</div></div></div></div>' +
      '<div class="xs mut" style="margin:6px 0">' + esc(title || '') + ' · team ' + side.list.filter(x => x.hp > 0).length + ' vs ' + foe.list.filter(x => x.hp > 0).length + '</div>' +
      (myTurn ? '<div class="mgrid">' + a.moves.map(n => { const m = MV(a, n); return '<button class="btn g s mvb" data-m="' + esc(n) + '"><span class="ty" style="background:' + TY[m.t] + '">' + m.t + '</span> ' + esc(n) + (m.p ? (eff(m.t, SP[b.sp].t) > 1 ? '<span class="kc-eff up">Strong</span>' : eff(m.t, SP[b.sp].t) < 1 ? '<span class="kc-eff dn">Weak</span>' : '') : '') + '</button>'; }).join('') + '</div>' : '') +
      '<div style="text-align:right"><button class="btn g s" data-tc>Type chart</button></div><div class="log">' + (st.log || []).slice(-6).reverse().map(l => '<div>' + esc(l) + '</div>').join('') + '</div>';
    el.querySelectorAll('[data-m]').forEach(bt => bt.onclick = () => { el.querySelectorAll('[data-m]').forEach(x => x.disabled = true); onMove(bt.dataset.m); });
  }
  const prep = (list, k) => list.map((c, i) => Object.assign({}, c, { hp: c.hp == null ? c.s.hp : c.hp, _k: k + i }));
  function step(st, me, them, mv, log) { const a = me.list[me.i], b = them.list[them.i]; st.stat = st.stat || {}; const sa = st.stat[a._k]; if (sa === 'zap' && Math.random() < 0.25) { st.fx = { k: 'skip', by: a._k }; log.push(a.nick + ' is zapped and can’t move!'); } else hit(a, b, MV(a, mv), st, log); if ((sa === 'burn' || sa === 'seed') && a.hp > 0) { const dd = Math.max(1, Math.round(a.s.hp / 16)); a.hp -= dd; log.push(a.nick + (sa === 'burn' ? ' is hurt by its burn.' : ' is drained by brambles.')); if (sa === 'seed') b.hp = Math.min(b.s.hp, b.hp + dd); if (a.hp <= 0) { a.hp = 1; } } if (b.hp <= 0) { st.fx && (st.fx.faint = 1); log.push(b.nick + ' fainted!'); const n = them.list.findIndex(x => x.hp > 0); if (n >= 0) { them.i = n; log.push(them.list[n].nick + ' steps up.'); } else return true; } return false; }
  function wild(main) {
    const team = dex.team.map(id => dex.roster.find(c => c.id === id)).filter(Boolean), avg = Math.round(team.reduce((s, c) => s + c.lv, 0) / team.length);
    const ks = Object.keys(SP).filter(k => !SP[k].from), sp = ks[Math.floor(Math.random() * ks.length)], foeC = mkC(sp, Math.max(1, avg + Math.floor(Math.random() * 3) - 1));
    const me = { list: prep(team.map(snap), 'm'), i: 0 }, them = { list: prep([snap(foeC)], 'w'), i: 0 }, st = { buf: {}, log: ['A wild ' + SP[sp].n + ' (Lv ' + foeC.lv + ') rustles out of the brambles!'] };
    main.innerHTML = '<div class="view"><div class="row"><button class="btn g s" id="bk">Run away</button></div><div class="card" id="ar"></div>' + ui.footer() + '</div>';
    $(main, '#bk').onclick = () => view(main);
    const el = $(main, '#ar');
    const draw = (turn) => arena(el, me, them, st, turn, async mv => {
      const L = st.log; const won = step(st, me, them, mv, L); await play(el, 'me', st); if (won) return end(true); draw(false);
      setTimeout(async () => { const b = them.list[them.i]; const pick = b.moves[Math.floor(Math.random() * b.moves.length)]; const lost = step(st, them, me, pick, L); await play(el, 'foe', st); if (lost) return end(false); draw(true); }, 450);
    }, 'Wild encounter');
    const end = async won => {
      const L = st.log;
      const before = team.map(c => ({ c, lv: c.lv, p: c.xp / need(c.lv) }));
      if (won) { const xp = 8 + foeC.lv * 3; team.forEach(c => gainXp(c, xp, L)); E5() && E5().reward && E5().reward('clash', 8); IC.pet && IC.pet.react && IC.pet.react('win'); dex.coins += 10; L.push('Victory! +' + xp + ' XP each, +10 coins.'); snd('win');
        if (dex.roster.length < 12 && Math.random() < 0.45) { const nc = mkC(sp, foeC.lv); dex.roster.push(nc); st.joined = nc; L.push(SP[sp].n + ' wants to join you! Added to your collection.'); } }
      else { L.push('Your team needs rest. +3 XP each for the effort.'); team.forEach(c => gainXp(c, 3, L)); snd('lose'); }
      await saveDex(); el.innerHTML = '<div class="kc-vic' + (won ? ' win' : '') + '"><h2>' + (won ? 'Victory!' : 'Your team needs rest') + '</h2>' + before.map(b0 => '<div class="kc-xprow"><img alt="" src="' + IMG(b0.c.sp) + '"><div style="flex:1;min-width:0"><b>' + esc(b0.c.nick) + '</b> <span class="xs">Lv ' + b0.c.lv + (b0.c.lv > b0.lv ? ' <span class="kc-up">LEVEL UP</span>' : '') + '</span><div class="xpb kc-xpb"><i style="width:' + Math.round((b0.c.lv > b0.lv ? 0 : b0.p) * 100) + '%" data-w="' + Math.round(100 * b0.c.xp / need(b0.c.lv)) + '"></i></div></div></div>').join('') + '</div><div class="log big">' + L.slice(-6).map(l => '<div>' + esc(l) + '</div>').join('') + '</div><button class="btn" id="ok" style="margin-top:10px">Back to the league</button>'; $(el, '#ok').onclick = () => view(main); if (won) { E5() && E5().music && E5().music.play('victory'); } setTimeout(() => el.querySelectorAll('.kc-xpb i').forEach(i => i.style.width = i.dataset.w + '%'), 120); try { IC.kcCine && IC.kcCine.after(el, before, won, st, foeC); } catch (e) { }
    };
    draw(true); intro(el.querySelector('.arena') || el, 'A wild ' + SP[sp].n + ' appears!');
  }
  async function duel(main, g) {
    if (!dex) await loadDex();
    const meId = ui.me.id, seats = g.state.seats || {}, foeId = g.players.find(p => p !== meId);
    main.innerHTML = '<div class="view"><div class="row"><button class="btn g s" id="bk">Game Night</button><span class="sp"></span>' + (g.players.includes(meId) && g.status !== 'done' ? '<button class="btn g s" id="lv">' + (g.status === 'open' && g.by === meId ? 'Cancel' : 'Forfeit') + '</button>' : '') + '</div><h1>Kindred Clash duel</h1><div class="xs mut">' + g.players.map(p => esc((ui.mem(p) || {}).name || '?')).join(' vs ') + '</div><div class="card" id="ar"></div>' + ui.footer() + '</div>';
    $(main, '#bk').onclick = () => IC.go('play');
    const lv = $(main, '#lv'); if (lv) lv.onclick = async () => { if (!confirm(lv.textContent + '?')) return; await X().leave(g.id); IC.go('play'); };
    const el = $(main, '#ar');
    if (g.status === 'open') {
      if (g.players.includes(meId)) { el.innerHTML = '<div class="gstat">Waiting for ' + (g.invited.length ? esc((ui.mem(g.invited[0]) || {}).name || 'them') : 'someone') + ' to answer your challenge.</div>'; return poll(); }
      const team = dex ? dex.team.map(id => dex.roster.find(c => c.id === id)).filter(Boolean) : [];
      el.innerHTML = '<div class="gstat">' + esc((ui.mem(g.by) || {}).name || '?') + ' challenges you with: ' + (seats[g.by].team || []).map(c => esc(c.nick) + ' Lv ' + c.lv).join(', ') + '</div>' + (team.length ? '<div>' + team.map(c => card(c, 1)).join('') + '</div><button class="btn" id="acc">Accept with my team</button>' : '<div class="sm">Pick your first creature in Kindred Clash first.</div><button class="btn" id="gl">Open Kindred Clash</button>');
      const acc = $(el, '#acc'); if (acc) acc.onclick = async () => { try { await X().join(g.id, { team: team.map(snap) }); snd('ok'); duel(main, await X().game(g.id)); } catch (e) { ui.toast(e.message); } };
      const gl = $(el, '#gl'); if (gl) gl.onclick = () => IC.go('critters');
      return;
    }
    const st = g.state.bt ? JSON.parse(JSON.stringify(g.state.bt)) : { buf: {}, log: ['The duel begins!'], side: {} };
    g.players.forEach((p, k) => { if (!st.side[p]) st.side[p] = { list: prep(seats[p].team || [], 'p' + k), i: 0 }; });
    if (g.status === 'done') { el.innerHTML = '<div class="card res">' + (g.winner === meId ? '🏆 You won the duel! (+30 coins and XP for your team)' : g.winner ? esc((ui.mem(g.winner) || {}).name || '?') + ' won the duel.' : 'Duel over.') + '</div><div class="log big">' + (st.log || []).slice(-8).reverse().map(l => '<div>' + esc(l) + '</div>').join('') + '</div>'; try { const mn = g.players.includes(meId) ? meId : g.players[0], ot = g.players.find(p => p !== mn); if (st.fx && st.side[mn] && st.side[ot]) { const d = document.createElement('div'); el.insertBefore(d, el.firstChild); arena(d, st.side[mn], st.side[ot], st, false, () => { }, 'Final blow'); const kk = g.id + ':' + g.ver; if (st.fxBy && st.fxBy !== meId && sessionStorage.getItem('kcseen') !== kk) { sessionStorage.setItem('kcseen', kk); play(d, 'foe', st); } } } catch (e) { }
      if (dex) settle().catch(() => {}); return; }
    const mine = g.players.includes(meId) ? meId : g.players[0], other = g.players.find(p => p !== mine);
    arena(el, st.side[mine], st.side[other], st, g.turn === meId, async mv => {
      const L = st.log; const won = step(st, st.side[meId], st.side[foeId], mv, L); st.fxBy = meId; await play(el, 'me', st); st.log = L.slice(-30);
      try { await X().update(g, Object.assign({}, g.state, { bt: st }), won ? null : foeId, won ? 'done' : 'active', won ? meId : null); if (won) snd('win'); } catch (e) { ui.toast(e.message); }
      duel(main, await X().game(g.id));
    }, g.turn === meId ? 'Your move' : 'Waiting for ' + ((ui.mem(g.turn) || {}).name || '…'));
    if (st.fx && st.fxBy && st.fxBy !== meId) { const kk = g.id + ':' + g.ver; try { if (sessionStorage.getItem('kcseen') !== kk) { sessionStorage.setItem('kcseen', kk); play(el, 'foe', st); } } catch (e) { } }
    poll();
    function poll() { clearInterval(IC.games._poll); IC.games._poll = setInterval(async () => { if (IC.games.cur !== g.id || !document.body.contains(el)) return clearInterval(IC.games._poll); const n = await X().game(g.id).catch(() => null); if (n && n.ver !== g.ver) { clearInterval(IC.games._poll); if (n.turn === meId) { snd('ok'); ui.toast('Your move!'); } duel(main, n); } }, 6000); }
  }
  IC.critters = { view, duel, SP, TY, stats, mkC, MV, prep, snap, step, play, arena, intro, IMG, gainXp, need, loadDex: async () => { await loadDex(); return dex; }, saveDex: async d => { if (d) dex = d; await saveDex(); } };
})();
