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
    async requestCircle(o) { const me = await meId(); const cs = load('circles', []); if (cs.filter(c => c.owner === me && c.status === 'pending').length >= 3) fail('You already have 3 requests waiting.'); cs.unshift({ id: 'c-' + IC.uid(), name: o.name, about: o.about || '', intro: o.intro || {}, type: o.type || 'Friends', owner: me, status: 'pending', note: '', at: Date.now() }); save('circles', cs); },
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
  const C = r => ({ id: r.id, name: r.name, about: r.about, intro: r.intro || {}, type: r.ctype || (r.intro && r.intro.type) || 'Friends', owner: r.owner, status: r.status, note: r.note, at: Date.parse(r.created_at) });
  const S = {
    // A feature is "ready" once its tables exist (the 0.3.0 migration ran). Until then the UI shows "coming soon".
    async ready(f) {
      const t = { circles: 'circles', games: 'games', dex: 'critter_dex', luna: 'luna_sessions' }[f];
      if (okMap[f] !== undefined) return okMap[f];
      const r = await sb().from(t).select('*').limit(1);
      if (r.error && (r.status === 404 || /PGRST205|42P01|schema cache|does not exist/i.test((r.error.code || '') + ' ' + r.error.message))) return (okMap[f] = false);
      return (okMap[f] = true);
    },
    async circles() { return chk(await sb().from('circles').select('*').order('created_at', { ascending: false })).map(C); },
    async requestCircle(o) { const a = { p_id: 'c-' + IC.uid(), p_name: o.name, p_about: o.about || '', p_intro: Object.assign({}, o.intro || {}, { type: o.type }) }; if (await S.ready('social')) a.p_type = o.type || 'Friends'; await rpc('circle_request', a); },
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

  // ---------- friends of friends, intros, direct messages ----------
  const pair = (x, y) => x < y ? x + '|' + y : y + '|' + x;
  const linked = (ls, x, y) => ls.some(l => (l[0] === x && l[1] === y) || (l[0] === y && l[1] === x));
  Object.assign(L, {
    // Luna GameNight lobby board (local demo): same visibility rule as the server (host, or connected members; circle-limited sessions only for circle members).
    async lunaList() { const me = await meId(), cm = load('cm', []), out = []; for (const s of load('luna', [])) { if (s.status !== 'open' || s.exp < Date.now()) continue; if (s.host === me || ((await L.canReach(s.host)) && (!s.circle || cm.some(x => x.circle === s.circle && x.member === me)))) out.push(s); } return out.sort((a, b) => b.at - a.at); },
    async lunaPost(o) { const me = await meId(), a = load('luna', []); if (!/^[0-9]{6}$/.test(o.code || '')) fail('The lobby code is 6 digits.'); if (o.circle && !load('cm', []).some(x => x.circle === o.circle && x.member === me)) fail('You are not in that circle.'); if (a.filter(s => s.host === me && s.status === 'open' && s.exp > Date.now()).length >= 3) fail('You already have 3 open sessions. Close one first.'); a.unshift({ id: 'ln-' + IC.uid(), host: me, game: String(o.game || '').trim().slice(0, 40), code: o.code, circle: o.circle || null, status: 'open', at: Date.now(), exp: Date.now() + 6 * 3600e3 }); save('luna', a); },
    async lunaClose(id) { const me = await meId(), a = load('luna', []); a.forEach(s => { if (s.id === id && s.host === me) s.status = 'closed'; }); save('luna', a); },
    async keepCover(on) { const me = await meId(); const k = load('keepc', {}); if (on !== undefined) { k[me] = !!on; save('keepc', k); } return !!k[me]; },
    async mask(ms) { const me = await meId(), k = load('keepc', {}), my = ms.find(m => m.id === me); if (!my) return ms; const out = []; for (const m of ms) { const real = m.id === me || my.role === 'admin' || (!k[m.id] && await L.canReach(m.id)); out.push(real ? Object.assign({}, m, { cover: false, keepCover: !!k[m.id] }) : Object.assign({}, m, { name: m.handle, bio: '', mood: '', avatar: undefined, socials: {}, cover: true })); } return out; },
    async share(on) { const me = await meId(); const sh = load('share', {}); if (on !== undefined) { sh[me] = !!on; save('share', sh); } return !!sh[me]; },
    async friendLinks() { const me = await meId(), ls = await D.links(), sh = load('share', {}); if (isAdmin(me)) return ls; const see = x => x === me || (sh[x] && linked(ls, me, x)); return ls.filter(l => l.includes(me) || see(l[0]) || see(l[1])); },
    async canReach(id) { const me = await meId(); if (id === me) return true; const ls = await D.links(); return linked(ls, me, id) || load('intros', []).some(i => i.status === 'approved' && ((i.requester === me && i.target === id) || (i.requester === id && i.target === me))); },
    async intros() { const me = await meId(); return load('intros', []).filter(i => [i.requester, i.target, i.via].includes(me)); },
    async introRequest(target, via, note) { const me = await meId(); if (await L.canReach(target)) fail('You can already reach them.'); const ls = await D.links(); if (!(linked(ls, me, via) && linked(ls, via, target) && load('share', {})[via])) fail('not allowed'); const a = load('intros', []); if (a.some(i => i.requester === me && i.target === target && i.status === 'pending')) fail('Already asked.'); a.unshift({ id: 'intro-' + IC.uid(), requester: me, target, via, status: 'pending', note: note || '', at: Date.now() }); save('intros', a); },
    async introReview(id, ok) { const me = await meId(); const a = load('intros', []); const i = a.find(x => x.id === id && x.via === me && x.status === 'pending'); if (!i) fail('not found'); i.status = ok ? 'approved' : 'declined'; save('intros', a); },
    async friendReqs() { const me = await meId(); return load('freq', []).filter(r => r.from === me || r.to === me); },
    async friendAdd(to) { const me = await meId(); const ls = await D.links(); if (linked(ls, me, to)) return 'friends'; if (!(await L.canMessage(to))) fail('Ask a mutual friend for an introduction first.'); let fr = load('freq', []); if (fr.some(r => r.from === to && r.to === me)) { save('freq', fr.filter(r => !(pair(r.from, r.to) === pair(me, to)))); const raw = JSON.parse(localStorage.getItem('ic.v1.links') || '[]'); raw.push([me, to]); localStorage.setItem('ic.v1.links', JSON.stringify(raw)); return 'friends'; } if (!fr.some(r => r.from === me && r.to === to)) fr.push({ from: me, to, at: Date.now() }); save('freq', fr); return 'requested'; },
    async friendCancel(o) { const me = await meId(); save('freq', load('freq', []).filter(r => pair(r.from, r.to) !== pair(me, o))); },
    async dms(peer) { const me = await meId(); return load('dms', []).filter(m => m.k === pair(me, peer)).sort((a, b) => a.at - b.at); },
    async dmThreads() { const me = await meId(); const t = {}; load('dms', []).filter(m => m.k.split('|').includes(me)).forEach(m => { const peer = m.k.split('|').find(x => x !== me) || me; if (!t[peer] || t[peer].at < m.at) t[peer] = m; }); return Object.entries(t).map(([peer, last]) => ({ peer, last })).sort((a, b) => b.last.at - a.last.at); },
    async dmSend(peer, text) { const me = await meId(); if (!(await L.canMessage(peer))) fail('Ask a mutual friend for an introduction first.'); const a = load('dms', []); a.push({ id: IC.uid(), k: pair(me, peer), by: me, text, at: Date.now() }); save('dms', a); }
  });
  // parity with the server: games only with people you can reach
  const lc = L.createGame, lj = L.join;
  L.createGame = async o => { for (const x of o.invited || []) if (!(await L.canMessage(x))) fail('Ask a mutual friend for an introduction first.'); return lc(o); };
  const ljc = L.joinCircle, lps = L.posts;
  L.joinCircle = async code => { const i = load('ci', []).find(x => x.code === String(code || '').trim().toUpperCase() && x.state === 'active'); const c = i && load('circles', []).find(x => x.id === i.circle); if (c && !(await L.canReach(c.owner))) fail('Ask a mutual friend for an introduction first.'); return ljc(code); };
  L.posts = async cid => { const me = await meId(), out = []; for (const p of await lps(cid)) if (p.by === me || await L.canReach(p.by)) out.push(p); return out; };
  L.join = async (id, seat) => { const g = await L.game(id); if (g && (await Promise.all(g.players.map(p => L.canMessage(p)))).some(x => !x)) fail('Ask a mutual friend for an introduction first.'); return lj(id, seat); };
  const DM = r => ({ id: r.id, by: r.author, text: r.text, at: Date.parse(r.created_at), a: r.a, b: r.b });
  Object.assign(S, {
    async share(on) { const me = D.uid(); if (on !== undefined) chk(await sb().from('members').update({ share_friends: !!on }).eq('id', me)); const r = await sb().from('members').select('share_friends').eq('id', me).maybeSingle(); return !!(r.data && r.data.share_friends); },
    async friendLinks() { return D.links(); },
    async canReach(id) { return !!(await rpc('can_reach', { p_other: id })); },
    // Luna GameNight lobby board: RLS returns only my sessions and those of members I am connected to (friends or an approved introduction).
    async lunaList() { return chk(await sb().from('luna_sessions').select('*').order('created_at', { ascending: false }).limit(50)).filter(r => r.status === 'open' && Date.parse(r.expires_at) > Date.now() || r.host === D.uid() && r.status === 'open').map(r => ({ id: r.id, host: r.host, game: r.game, code: r.code, circle: r.circle, status: r.status, at: Date.parse(r.created_at), exp: Date.parse(r.expires_at) })); },
    async lunaPost(o) { await rpc('luna_post', { p_id: 'ln-' + IC.uid(), p_game: o.game || '', p_code: o.code, p_circle: o.circle || null }); },
    async lunaClose(id) { await rpc('luna_close', { p_id: id }); },
    async keepCover(on) { const me = D.uid(); if (on !== undefined) chk(await sb().from('members').update({ keep_cover: !!on }).eq('id', me)); const r = await sb().from('members').select('keep_cover').eq('id', me).maybeSingle(); if (r.error) throw new Error(r.error.message); return !!(r.data && r.data.keep_cover); },
    async mask(ms) { return ms; },
    async intros() { return chk(await sb().from('intros').select('*').order('created_at', { ascending: false })).map(i => ({ id: i.id, requester: i.requester, target: i.target, via: i.via, status: i.status, note: i.note, at: Date.parse(i.created_at) })); },
    async introRequest(target, via, note) { await rpc('intro_request', { p_id: 'intro-' + IC.uid(), p_target: target, p_via: via, p_note: note || '' }); D.nudge && D.nudge('note'); },
    async introReview(id, ok) { await rpc('intro_review', { p_id: id, p_ok: !!ok }); D.nudge && D.nudge('note'); },
    async friendReqs() { return chk(await sb().from('friend_requests').select('*')).map(r => ({ from: r.from_id, to: r.to_id, at: Date.parse(r.created_at) })); },
    async friendAdd(to) { const r = await rpc('friend_add', { p_to: to }); D.nudge && D.nudge('note'); return r; },
    async friendCancel(o) { await rpc('friend_cancel', { p_other: o }); },
    async dms(peer) { const me = D.uid(), a = me < peer ? me : peer, b = me < peer ? peer : me; return chk(await sb().from('dms').select('*').eq('a', a).eq('b', b).order('created_at').limit(500)).map(DM); },
    async dmThreads() { const me = D.uid(); const rows = chk(await sb().from('dms').select('*').order('created_at', { ascending: false }).limit(500)).map(DM); const t = {}; rows.forEach(m => { const peer = m.a === me ? m.b : m.a; if (!t[peer]) t[peer] = m; }); return Object.entries(t).map(([peer, last]) => ({ peer, last })); },
    async dmSend(peer, text) { await rpc('dm_send', { p_to: peer, p_id: IC.uid(), p_text: text }); D.nudge && D.nudge('dm'); }
  });
  // Until the 0.3.1 migration runs, everyone can reach everyone (old behaviour) and the new parts say "coming soon".
  const sReady = S.ready;
  S.ready = async f => f === 'social' ? (okMap.social !== undefined ? okMap.social : (okMap.social = !((await sb().from('intros').select('id').limit(1)).error))) : sReady(f);
  for (const k of ['canReach']) { const o = S[k]; S[k] = async (...a) => (await S.ready('social')) ? o(...a) : true; }
  // 0.5.2: anyone may message, befriend or play with any approved member; met() keeps the old connection test for the first-meeting card.
  L.met = L.canReach; S.met = (...a) => S.canReach(...a);
  L.canMessage = S.canMessage = async id => { const me = IC.ui && IC.ui.me && IC.ui.me.id; if (!id) return false; if (id === me) return true; const ms = (IC.ui && IC.ui.members) || []; return !ms.length || ms.some(m => m.id === id && m.status === 'approved'); };
  IC.ext = D.mode === 'supabase' ? S : L;
  // Demo helper used by headless tests: act as another seeded member in this browser.
  if (D.mode === 'demo') IC.ext._as = id => localStorage.setItem('ic.v1.session', JSON.stringify({ id }));
})();
