// Bramble League: an original pixel-creature collector. Raise a team, train, learn moves, duel other members.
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
    if (mv.k === 'heal') { const v = Math.round(A.hp * 0.3); a.hp = Math.min(A.hp, a.hp + v); log.push(a.nick + ' used ' + mv.n + ' and healed ' + v + '.'); return; }
    if (mv.k === 'def') { ab.d = Math.min(3, ab.d + 1); st.buf[a._k] = ab; log.push(a.nick + ' used ' + mv.n + '. Defense up!'); return; }
    if (mv.k === 'weak') { bb.a = Math.max(-3, bb.a - 1); st.buf[b._k] = bb; log.push(a.nick + ' used ' + mv.n + '. ' + b.nick + '’s attack fell!'); return; }
    const e = eff(mv.t, SP[b.sp].t), atk = A.atk * (1 + 0.25 * ab.a), def = B.def * (1 + 0.25 * bb.d);
    const dmg = Math.max(1, Math.round((mv.p * (atk / def) * 1.1 + 2) * e * (0.85 + Math.random() * 0.15) * (1 + a.lv / 25)));
    b.hp -= dmg; log.push(a.nick + ' used ' + mv.n + ' for ' + dmg + (e > 1 ? '. It’s super effective!' : e < 1 ? '. Not very effective.' : '.'));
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
    main.innerHTML = '<div class="view"><div class="row"><button class="btn g s" id="bk">← Game Night</button></div><div class="crban"><img alt="" src="' + IMG('voltmoth') + '"><div><h1>Bramble League</h1><div class="sm">Raise original pixel creatures, learn moves and duel the crew.</div></div></div>' +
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
      try { const g = await X().createGame({ kind: 'critter', title: 'Bramble duel', invited: b.dataset.duel ? [b.dataset.duel] : [], max: 2, state: {}, seat: { team: team.map(snap) } }); snd('ok'); ui.toast('Challenge sent.'); IC.games.cur = g.id; IC.go('game'); } catch (e) { ui.toast(e.message); }
    });
  }
  function starter(main, online) {
    main.innerHTML = '<div class="view"><div class="row"><button class="btn g s" id="bk">← Game Night</button></div><h1>Choose your first partner</h1><div class="sm mut">You can befriend the others in the wild later.</div>' + (online ? '' : '<div class="card soon sm" style="margin-top:10px"><b>Saved on this device for now.</b> Online duels and cloud saves are coming soon, after a database update.</div>') + '<div class="dexg big">' + ['cindercrab', 'driftbell', 'thornhog'].map(k => '<button class="dx" data-s="' + k + '"><img alt="" src="' + IMG(k) + '"><b>' + SP[k].n + '</b><span class="ty" style="background:' + TY[SP[k].t] + '">' + SP[k].t + '</span><span class="xs mut">' + SP[k].ds + '</span></button>').join('') + '</div>' + ui.footer() + '</div>';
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
  // ---- battle screen (wild = local, duel = stored game) ----
  function arena(el, side, foe, st, myTurn, onMove, title) {
    const a = side.list[side.i], b = foe.list[foe.i];
    el.innerHTML = '<div class="arena"><div class="fz foe"><div class="hpw"><b>' + esc(b.nick) + '</b> <span class="xs">Lv ' + b.lv + '</span><div class="bar"><i style="width:' + Math.max(0, 100 * b.hp / b.s.hp) + '%"></i></div><span class="xs">' + Math.max(0, b.hp) + '/' + b.s.hp + '</span></div><img alt="' + esc(b.nick) + '" src="' + IMG(b.sp) + '" class="mon f"></div>' +
      '<div class="fz me"><img alt="' + esc(a.nick) + '" src="' + IMG(a.sp) + '" class="mon m"><div class="hpw"><b>' + esc(a.nick) + '</b> <span class="xs">Lv ' + a.lv + '</span><div class="bar g"><i style="width:' + Math.max(0, 100 * a.hp / a.s.hp) + '%"></i></div><span class="xs">' + Math.max(0, a.hp) + '/' + a.s.hp + '</span></div></div></div>' +
      '<div class="xs mut" style="margin:6px 0">' + esc(title || '') + ' · team ' + side.list.filter(x => x.hp > 0).length + ' vs ' + foe.list.filter(x => x.hp > 0).length + '</div>' +
      (myTurn ? '<div class="mgrid">' + a.moves.map(n => { const m = MV(a, n); return '<button class="btn g s mvb" data-m="' + esc(n) + '"><span class="ty" style="background:' + TY[m.t] + '">' + m.t + '</span> ' + esc(n) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="log">' + (st.log || []).slice(-6).reverse().map(l => '<div>' + esc(l) + '</div>').join('') + '</div>';
    el.querySelectorAll('[data-m]').forEach(bt => bt.onclick = () => { el.querySelectorAll('[data-m]').forEach(x => x.disabled = true); onMove(bt.dataset.m); });
  }
  const prep = (list, k) => list.map((c, i) => Object.assign({}, c, { hp: c.hp == null ? c.s.hp : c.hp, _k: k + i }));
  function step(st, me, them, mv, log) { const a = me.list[me.i], b = them.list[them.i]; hit(a, b, MV(a, mv), st, log); if (b.hp <= 0) { log.push(b.nick + ' fainted!'); const n = them.list.findIndex(x => x.hp > 0); if (n >= 0) { them.i = n; log.push(them.list[n].nick + ' steps up.'); } else return true; } return false; }
  function wild(main) {
    const team = dex.team.map(id => dex.roster.find(c => c.id === id)).filter(Boolean), avg = Math.round(team.reduce((s, c) => s + c.lv, 0) / team.length);
    const ks = Object.keys(SP), sp = ks[Math.floor(Math.random() * ks.length)], foeC = mkC(sp, Math.max(1, avg + Math.floor(Math.random() * 3) - 1));
    const me = { list: prep(team.map(snap), 'm'), i: 0 }, them = { list: prep([snap(foeC)], 'w'), i: 0 }, st = { buf: {}, log: ['A wild ' + SP[sp].n + ' (Lv ' + foeC.lv + ') rustles out of the brambles!'] };
    main.innerHTML = '<div class="view"><div class="row"><button class="btn g s" id="bk">Run away</button></div><div class="card" id="ar"></div>' + ui.footer() + '</div>';
    $(main, '#bk').onclick = () => view(main);
    const el = $(main, '#ar');
    const draw = (turn) => arena(el, me, them, st, turn, async mv => {
      const L = st.log; if (step(st, me, them, mv, L)) return end(true); snd('hit'); draw(false);
      setTimeout(() => { const b = them.list[them.i]; const pick = b.moves[Math.floor(Math.random() * b.moves.length)]; if (step(st, them, me, pick, L)) return end(false); snd('move'); draw(true); }, 700);
    }, 'Wild encounter');
    const end = async won => {
      const L = st.log;
      if (won) { const xp = 8 + foeC.lv * 3; team.forEach(c => gainXp(c, xp, L)); dex.coins += 10; L.push('Victory! +' + xp + ' XP each, +10 coins.'); snd('win');
        if (dex.roster.length < 12 && Math.random() < 0.45) { const nc = mkC(sp, foeC.lv); dex.roster.push(nc); L.push(SP[sp].n + ' wants to join you! Added to your collection.'); } }
      else { L.push('Your team needs rest. +3 XP each for the effort.'); team.forEach(c => gainXp(c, 3, L)); snd('lose'); }
      await saveDex(); el.innerHTML = '<div class="log big">' + L.slice(-8).map(l => '<div>' + esc(l) + '</div>').join('') + '</div><button class="btn" id="ok" style="margin-top:10px">Back to the league</button>'; $(el, '#ok').onclick = () => view(main);
    };
    draw(true);
  }
  async function duel(main, g) {
    if (!dex) await loadDex();
    const meId = ui.me.id, seats = g.state.seats || {}, foeId = g.players.find(p => p !== meId);
    main.innerHTML = '<div class="view"><div class="row"><button class="btn g s" id="bk">← Game Night</button><span class="sp"></span>' + (g.players.includes(meId) && g.status !== 'done' ? '<button class="btn g s" id="lv">' + (g.status === 'open' && g.by === meId ? 'Cancel' : 'Forfeit') + '</button>' : '') + '</div><h1>Bramble duel</h1><div class="xs mut">' + g.players.map(p => esc((ui.mem(p) || {}).name || '?')).join(' vs ') + '</div><div class="card" id="ar"></div>' + ui.footer() + '</div>';
    $(main, '#bk').onclick = () => IC.go('play');
    const lv = $(main, '#lv'); if (lv) lv.onclick = async () => { if (!confirm(lv.textContent + '?')) return; await X().leave(g.id); IC.go('play'); };
    const el = $(main, '#ar');
    if (g.status === 'open') {
      if (g.players.includes(meId)) { el.innerHTML = '<div class="gstat">Waiting for ' + (g.invited.length ? esc((ui.mem(g.invited[0]) || {}).name || 'them') : 'someone') + ' to answer your challenge.</div>'; return poll(); }
      const team = dex ? dex.team.map(id => dex.roster.find(c => c.id === id)).filter(Boolean) : [];
      el.innerHTML = '<div class="gstat">' + esc((ui.mem(g.by) || {}).name || '?') + ' challenges you with: ' + (seats[g.by].team || []).map(c => esc(c.nick) + ' Lv ' + c.lv).join(', ') + '</div>' + (team.length ? '<div>' + team.map(c => card(c, 1)).join('') + '</div><button class="btn" id="acc">Accept with my team</button>' : '<div class="sm">Pick your first creature in Bramble League first.</div><button class="btn" id="gl">Open Bramble League</button>');
      const acc = $(el, '#acc'); if (acc) acc.onclick = async () => { try { await X().join(g.id, { team: team.map(snap) }); snd('ok'); duel(main, await X().game(g.id)); } catch (e) { ui.toast(e.message); } };
      const gl = $(el, '#gl'); if (gl) gl.onclick = () => IC.go('critters');
      return;
    }
    const st = g.state.bt ? JSON.parse(JSON.stringify(g.state.bt)) : { buf: {}, log: ['The duel begins!'], side: {} };
    g.players.forEach((p, k) => { if (!st.side[p]) st.side[p] = { list: prep(seats[p].team || [], 'p' + k), i: 0 }; });
    if (g.status === 'done') { el.innerHTML = '<div class="card res">' + (g.winner === meId ? '🏆 You won the duel! (+30 coins and XP for your team)' : g.winner ? esc((ui.mem(g.winner) || {}).name || '?') + ' won the duel.' : 'Duel over.') + '</div><div class="log big">' + (st.log || []).slice(-8).reverse().map(l => '<div>' + esc(l) + '</div>').join('') + '</div>'; if (dex) settle().catch(() => {}); return; }
    const mine = g.players.includes(meId) ? meId : g.players[0], other = g.players.find(p => p !== mine);
    arena(el, st.side[mine], st.side[other], st, g.turn === meId, async mv => {
      const L = st.log; const won = step(st, st.side[meId], st.side[foeId], mv, L); snd('hit'); st.log = L.slice(-30);
      try { await X().update(g, Object.assign({}, g.state, { bt: st }), won ? null : foeId, won ? 'done' : 'active', won ? meId : null); if (won) snd('win'); } catch (e) { ui.toast(e.message); }
      duel(main, await X().game(g.id));
    }, g.turn === meId ? 'Your move' : 'Waiting for ' + ((ui.mem(g.turn) || {}).name || '…'));
    poll();
    function poll() { clearInterval(IC.games._poll); IC.games._poll = setInterval(async () => { if (IC.games.cur !== g.id || !document.body.contains(el)) return clearInterval(IC.games._poll); const n = await X().game(g.id).catch(() => null); if (n && n.ver !== g.ver) { clearInterval(IC.games._poll); if (n.turn === meId) { snd('ok'); ui.toast('Your move!'); } duel(main, n); } }, 6000); }
  }
  IC.critters = { view, duel, SP };
})();
