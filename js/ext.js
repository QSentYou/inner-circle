// Data for circles, games and creatures. Same calls in demo (this browser) and Supabase (server-checked RPCs + RLS).
(function () {
  const D = IC.data, LS = 'ic.v1.x.';
  const load = (k, d) => { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const save = (k, v) => localStorage.setItem(LS + k, JSON.stringify(v));
  const code8 = p => { const a = '0123456789ABCDEF'; let c = ''; crypto.getRandomValues(new Uint8Array(8)).forEach((b, k) => { c += a[b % 16]; if (k === 3) c += '-'; }); return (p || '') + c; };
  const meId = async () => ((await D.session()) || {}).id;
  const isAdmin = id => { const m = IC.ui.mem(id); return m && m.role === 'admin'; };
  const fail = m => { throw new Error(m); };

  // ---------- Demo (local) ----------
  const L = {
    async ready() { return true; },
    async circles() { const me = await meId(); const cm = load('cm', []); return load('circles', []).filter(c => isAdmin(me) || c.owner === me || cm.some(x => x.circle === c.id && x.member === me && c.status === 'approved')); },
    async requestCircle(o) { const me = await meId(); const cs = load('circles', []); if (cs.filter(c => c.owner === me && c.status === 'pending').length >= 3) fail('You already have 3 requests waiting.'); cs.unshift({ id: 'c-' + IC.uid(), name: o.name, about: o.about || '', intro: o.intro || {}, owner: me, status: 'pending', note: '', at: Date.now() }); save('circles', cs); },
    async reviewCircle(id, ok, note) { const me = await meId(); if (!isAdmin(me)) fail('admin only'); const cs = load('circles', []); const c = cs.find(x => x.id === id && x.status === 'pending'); if (!c) fail('not found'); c.status = ok ? 'approved' : 'declined'; c.note = note || ''; save('circles', cs); if (ok) { const cm = load('cm', []); cm.push({ circle: id, member: c.owner, role: 'owner', at: Date.now() }); save('cm', cm); } },
    async circleInvite(cid) { const me = await meId(); const c = load('circles', []).find(x => x.id === cid); if (!c || c.owner !== me || c.status !== 'approved') fail('circle owner only'); const k = code8('C-'); const ci = load('ci', []); ci.unshift({ code: k, circle: cid, state: 'active', at: Date.now() }); save('ci', ci); return k; },
    async circleCodes(cid) { return load('ci', []).filter(x => x.circle === cid); },
    async revokeCircleCode(code) { const ci = load('ci', []); const i = ci.find(x => x.code === code && x.state === 'active'); if (i) i.state = 'revoked'; save('ci', ci); },
    async joinCircle(code) { const me = await meId(); code = String(code || '').trim().toUpperCase(); const ci = load('ci', []); const i = ci.find(x => x.code === code && x.state === 'active'); if (!i) fail('Circle code not recognized, already used, or revoked.'); const cm = load('cm', []); if (!cm.some(x => x.circle === i.circle && x.member === me)) cm.push({ circle: i.circle, member: me, role: 'member', at: Date.now() }); save('cm', cm); i.state = 'used'; i.usedBy = me; save('ci', ci); return i.circle; },
    async roster(cid) { return load('cm', []).filter(x => x.circle === cid); },
    async posts(cid) { return load('cp', []).filter(x => x.circle === cid).sort((a, b) => a.at - b.at); },
    async post(cid, text) { const me = await meId(); const cp = load('cp', []); cp.push({ id: IC.uid(), circle: cid, by: me, text, at: Date.now() }); save('cp', cp); },
    async unpost(id) { save('cp', load('cp', []).filter(x => x.id !== id)); },
    async leaveCircle(cid) { const me = await meId(); const c = load('circles', []).find(x => x.id === cid); if (c && c.owner === me) { save('circles', load('circles', []).filter(x => x.id !== cid)); save('cp', load('cp', []).filter(x => x.circle !== cid)); save('cm', load('cm', []).filter(x => x.circle !== cid)); } else save('cm', load('cm', []).filter(x => !(x.circle === cid && x.member === me))); },
    // games
    async games() { return load('games', []); },
    async game(id) { return load('games', []).find(g => g.id === id) || null; },
    async createGame(o) { const me = await meId(); const gs = load('games', []); const st = Object.assign({}, o.state || {}); st.seats = { [me]: o.seat || {} }; const g = { id: 'g-' + IC.uid(), kind: o.kind, title: o.title || '', by: me, players: [me], invited: o.invited || [], max: o.max || 2, state: st, turn: me, status: (o.max || 2) <= 1 ? 'active' : 'open', winner: null, ver: 0, at: Date.now(), upd: Date.now() }; gs.unshift(g); save('games', gs); return g; },
    async join(id, seat) { const me = await meId(); const gs = load('games', []); const g = gs.find(x => x.id === id); if (!g || g.status !== 'open') fail('Game is not open.'); if (g.players.includes(me)) return; if (g.invited.length && !g.invited.includes(me)) fail('Invite only.'); g.players.push(me); g.state.seats[me] = seat || {}; if (g.players.length >= g.max && g.kind !== 'depth') g.status = 'active'; g.ver++; g.upd = Date.now(); save('games', gs); },
    async update(g0, state, turn, status, winner) { const me = await meId(); const gs = load('games', []); const g = gs.find(x => x.id === g0.id); if (!g || !g.players.includes(me)) fail('not a player'); if (g.status === 'done') fail('Game over.'); if (g.status === 'open' && !(g.kind === 'crawl' && me === g.by)) fail('Waiting for players.'); if (g.turn !== me) fail('Not your turn.'); if (g.ver !== g0.ver) fail('Game changed, reload.'); Object.assign(g, { state, turn, status, winner: winner || null }); g.ver++; g.upd = Date.now(); save('games', gs); return g; },
    async leave(id) { const me = await meId(); let gs = load('games', []); const g = gs.find(x => x.id === id); if (!g || !g.players.includes(me) || g.status === 'done') return; const rest = g.players.filter(p => p !== me); if (g.status === 'open' && me === g.by) gs = gs.filter(x => x !== g); else if (g.kind === 'crawl' && rest.length) { g.players = rest; if (g.turn === me) g.turn = rest[0]; } else if (g.status === 'open') g.players = rest; else { g.status = 'done'; g.winner = rest[0] || null; } if (gs.includes(g)) { g.ver++; g.upd = Date.now(); } save('games', gs); },
    async depthSetup(id, ships) { const me = await meId(); const gs = load('games', []); const g = gs.find(x => x.id === id); const sec = load('secrets', {}); sec[id + ':' + me] = ships; save('secrets', sec); g.state.ready = (g.state.ready || []).concat(me); if (g.state.ready.length >= 2 && g.players.length >= 2) g.status = 'active'; g.turn = g.by; g.ver++; g.upd = Date.now(); save('games', gs); },
    async mySecret(id) { const me = await meId(); return load('secrets', {})[id + ':' + me] || null; },
    async depthFire(id, cell) { const me = await meId(); const gs = load('games', []); const g = gs.find(x => x.id === id); if (!g || g.status !== 'active' || g.turn !== me) fail('Not your turn.'); const foe = g.players.find(p => p !== me); const b = load('secrets', {})[id + ':' + foe] || []; const st = g.state; st.shots = st.shots || {}; const mine = st.shots[me] = st.shots[me] || []; if (mine.some(s => s[0] === cell)) fail('Already fired there.'); const hit = b.some(s => s.includes(cell)); mine.push([cell, hit ? 1 : 0]); let res = hit ? 'hit' : 'miss'; st.sunk = st.sunk || {}; st.sunk[me] = st.sunk[me] || []; const shot = new Set(mine.map(s => s[0])); if (hit) { const s = b.find(s => s.includes(cell)); if (s.every(c => shot.has(c))) { st.sunk[me].push(s); res = 'sunk'; } } const all = b.every(s => s.every(c => shot.has(c))); st.last = { by: me, cell, res }; if (all) { g.status = 'done'; g.winner = me; g.turn = null; res = 'win'; } else g.turn = foe; g.ver++; g.upd = Date.now(); save('games', gs); return res; },
    // creatures
    async myDex() { const me = await meId(); return (load('dex', {})[me]) || null; },
    async saveDex(d) { const me = await meId(); const x = load('dex', {}); x[me] = d; save('dex', x); },
    async allDex() { const x = load('dex', {}); return Object.keys(x).map(k => ({ owner: k, data: x[k] })); }
  };

  // ---------- Supabase ----------
  const sb = () => D.client(), chk = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  const rpc = (f, a) => sb().rpc(f, a).then(chk);
  const okMap = {};
  const G = r => ({ id: r.id, kind: r.kind, title: r.title, by: r.created_by, players: r.players || [], invited: r.invited || [], max: r.max_players, state: r.state || {}, turn: r.turn, status: r.status, winner: r.winner, ver: r.ver, at: Date.parse(r.created_at), upd: Date.parse(r.updated_at) });
  const C = r => ({ id: r.id, name: r.name, about: r.about, intro: r.intro || {}, owner: r.owner, status: r.status, note: r.note, at: Date.parse(r.created_at) });
  const S = {
    // A feature is "ready" once its tables exist (the 0.3.0 migration ran). Until then the UI shows "coming soon".
    async ready(f) {
      const t = { circles: 'circles', games: 'games', dex: 'critter_dex' }[f];
      if (okMap[f] !== undefined) return okMap[f];
      const r = await sb().from(t).select('*').limit(1);
      if (r.error && (r.status === 404 || /PGRST205|42P01|schema cache|does not exist/i.test((r.error.code || '') + ' ' + r.error.message))) return (okMap[f] = false);
      return (okMap[f] = true);
    },
    async circles() { return chk(await sb().from('circles').select('*').order('created_at', { ascending: false })).map(C); },
    async requestCircle(o) { await rpc('circle_request', { p_id: 'c-' + IC.uid(), p_name: o.name, p_about: o.about || '', p_intro: o.intro || {} }); },
    async reviewCircle(id, ok, note) { await rpc('circle_review', { p_id: id, p_ok: !!ok, p_note: note || '' }); },
    async circleInvite(cid) { return rpc('circle_invite', { p_circle: cid }); },
    async circleCodes(cid) { return chk(await sb().from('circle_invites').select('*').eq('circle', cid).order('created_at', { ascending: false })).map(r => ({ code: r.code, circle: r.circle, state: r.state, usedBy: r.used_by, at: Date.parse(r.created_at) })); },
    async revokeCircleCode(code) { await rpc('circle_revoke', { p_code: code }); },
    async joinCircle(code) { try { return await rpc('circle_join', { p_code: String(code || '').trim().toUpperCase() }); } catch (e) { fail(/not valid/.test(e.message) ? 'Circle code not recognized, already used, or revoked.' : e.message); } },
    async roster(cid) { return chk(await sb().from('circle_members').select('*').eq('circle', cid)).map(r => ({ circle: r.circle, member: r.member, role: r.role, at: Date.parse(r.joined_at) })); },
    async posts(cid) { return chk(await sb().from('circle_posts').select('*').eq('circle', cid).order('created_at').limit(500)).map(r => ({ id: r.id, circle: r.circle, by: r.author, text: r.text, at: Date.parse(r.created_at) })); },
    async post(cid, text) { await rpc('circle_post', { p_circle: cid, p_id: IC.uid(), p_text: text }); },
    async unpost(id) { await rpc('circle_unpost', { p_id: id }); },
    async leaveCircle(cid) { await rpc('circle_leave', { p_circle: cid }); },
    async games() { return chk(await sb().from('games').select('*').order('updated_at', { ascending: false }).limit(300)).map(G); },
    async game(id) { const r = chk(await sb().from('games').select('*').eq('id', id).maybeSingle()); return r ? G(r) : null; },
    async createGame(o) { const id = 'g-' + IC.uid(); await rpc('game_create', { p_id: id, p_kind: o.kind, p_title: o.title || '', p_invited: o.invited || [], p_max: o.max || 2, p_state: o.state || {}, p_seat: o.seat || {} }); D.nudge && D.nudge('game'); return S.game(id); },
    async join(id, seat) { await rpc('game_join', { p_id: id, p_seat: seat || {} }); D.nudge && D.nudge('game'); },
    async update(g, state, turn, status, winner) { await rpc('game_update', { p_id: g.id, p_ver: g.ver, p_state: state, p_turn: turn || null, p_status: status, p_winner: winner || null }); D.nudge && D.nudge('game'); return S.game(g.id); },
    async leave(id) { await rpc('game_leave', { p_id: id }); D.nudge && D.nudge('game'); },
    async depthSetup(id, ships) { await rpc('depth_setup', { p_id: id, p_ships: ships }); D.nudge && D.nudge('game'); },
    async mySecret(id) { const r = chk(await sb().from('game_secrets').select('board').eq('game', id).eq('member', D.uid()).maybeSingle()); return r ? r.board : null; },
    async depthFire(id, cell) { const r = await rpc('depth_fire', { p_id: id, p_cell: cell }); D.nudge && D.nudge('game'); return r; },
    async myDex() { const r = chk(await sb().from('critter_dex').select('data').eq('owner', D.uid()).maybeSingle()); return r ? r.data : null; },
    async saveDex(d) { await rpc('dex_save', { p_data: d }); },
    async allDex() { return chk(await sb().from('critter_dex').select('owner,data')).map(r => ({ owner: r.owner, data: r.data })); }
  };
  IC.ext = D.mode === 'supabase' ? S : L;
  // Demo helper used by headless tests: act as another seeded member in this browser.
  if (D.mode === 'demo') IC.ext._as = id => localStorage.setItem('ic.v1.session', JSON.stringify({ id }));
})();
