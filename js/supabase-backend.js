// Supabase backend for The Inner Circle. Same interface as the demo backend in data.js.
// Only the public anon key is used here; access is enforced by row-level security in the database.
(function () {
  const C = window.IC_CONFIG;
  let sb = null, me = null;
  const cache = {};
  const ms = t => t ? Date.parse(t) : Date.now();
  const clone = o => JSON.parse(JSON.stringify(o, (k, v) => k === '_file' ? undefined : v));
  const T = {
    members: { table: 'members', from: r => ({ id: r.id, name: r.name, handle: r.handle, role: r.role, status: r.status, bio: r.bio, mood: r.mood, accent: r.accent, avatar: r.avatar || undefined, socials: r.socials || {}, star: [r.star_x, r.star_y], cover: !!r.cover, keepCover: !!r.keep_cover }) },
    albums: { table: 'albums', order: 'created_at', asc: true, from: r => ({ id: r.id, name: r.name }), ins: i => ({ id: i.id, name: i.name }) },
    photos: { table: 'photos', from: r => ({ id: r.id, album: r.album, by: r.author, blob: r.blob, thumb: r.thumb, w: r.w, h: r.h, caption: r.caption, tags: r.tags || [], reactions: r.reactions || {}, comments: r.comments || [], fav: r.fav || [], at: ms(r.created_at), main: r.on_main_wall !== false, kind: r.kind === 'video' ? 'video' : 'image', dur: r.dur || 0 }),
      ins: i => (Object.assign({ id: i.id, album: i.album, blob: i.blob, thumb: i.thumb, w: i.w, h: i.h, caption: i.caption || '', tags: i.tags || [], on_main_wall: !!i.main }, i.kind === 'video' ? { kind: 'video', dur: Math.max(0, Math.min(3600, i.dur | 0)) } : {})), own: ['caption', 'album', 'main'], col: { main: 'on_main_wall' }, ownerKey: 'by' },
    posts: { table: 'posts', from: r => ({ id: r.id, by: r.author, at: ms(r.created_at), text: r.text, link: r.link, photos: r.photos || [], video: r.video, tags: r.tags || [], reactions: r.reactions || {}, comments: r.comments || [] }),
      ins: i => ({ id: i.id, text: i.text || '', link: i.link || '', photos: i.photos || [], video: i.video || null, tags: i.tags || [] }), own: [], ownerKey: 'by' },
    chat: { table: 'chat', from: r => ({ id: r.id, by: r.author, text: r.text, at: ms(r.created_at) }), ins: i => ({ id: i.id, text: i.text }), own: [], ownerKey: 'by' },
    asks: { table: 'asks', from: r => ({ id: r.id, by: r.author, at: ms(r.created_at), q: r.q, votes: r.votes || [], solved: r.solved, answers: r.answers || [] }), ins: i => ({ id: i.id, q: i.q }), own: ['solved'], ownerKey: 'by' },
    diary: { table: 'diary', from: r => ({ id: r.id, owner: r.owner, title: r.title, html: r.html, mood: r.mood, tags: r.tags || [], date: r.date, visibility: r.visibility, sharedWith: r.shared_with || [], status: r.status, pinned: r.pinned, media: r.media || [], reactions: r.reactions || {}, comments: r.comments || [], createdAt: ms(r.created_at), updatedAt: ms(r.updated_at) }),
      ins: i => ({ id: i.id, title: i.title || '', html: i.html || '', mood: i.mood || '', tags: i.tags || [], date: i.date, visibility: i.visibility, shared_with: i.sharedWith || [], status: i.status, pinned: !!i.pinned, media: i.media || [] }),
      own: ['title', 'html', 'mood', 'tags', 'date', 'visibility', 'sharedWith', 'status', 'pinned', 'media'], col: { sharedWith: 'shared_with' }, ownerKey: 'owner' }
  };
  const chk = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  const rpc = (fn, args) => sb.rpc(fn, args).then(chk);
  const social = (table, id, op, arg) => rpc('social', { p_table: table, p_id: id, p_op: op, p_arg: arg == null ? null : String(arg) });
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); }); }

  const B = {
    mode: 'supabase',
    async init() {
      if (!window.supabase) await loadScript('js/vendor/supabase.js');
      sb = window.supabase.createClient(C.supabase.url, C.supabase.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'ic-auth' } });
    },
    async session() {
      const { data } = await sb.auth.getSession(); const s = data && data.session;
      me = s ? s.user.id : null; return me ? { id: me } : null;
    },
    async hasSession() { return !!(await B.session()); },
    async checkInvite(code) { return !!(await rpc('check_invite', { p_code: String(code || '').trim().toUpperCase() })); },
    async signUp(o) {
      const r = await sb.auth.signUp({ email: o.email.trim(), password: o.password });
      if (r.error) return { ok: false, msg: r.error.message };
      if (!r.data.session) return { ok: false, msg: 'Account created. Confirm your email, then sign in and enter your code again.' };
      me = r.data.user.id;
      return B.redeem(o.code, o.name, o.handle);
    },
    async redeem(code, name, handle) {
      try { await rpc('redeem_invite', { p_code: String(code).trim().toUpperCase(), p_name: name || '', p_handle: (handle || '').replace(/^@/, '') }); return { ok: true }; }
      catch (e) { return { ok: false, msg: /not valid/.test(e.message) ? 'Code not recognized, already used, or revoked.' : e.message }; }
    },
    async signIn(email, password) { const r = await sb.auth.signInWithPassword({ email: email.trim(), password }); if (r.error) return { ok: false, msg: r.error.message }; me = r.data.user.id; return { ok: true }; },
    async enter() { return { ok: false, msg: 'Use the sign-in form.' }; },
    async logout() { await sb.auth.signOut(); me = null; Object.keys(cache).forEach(k => delete cache[k]); },
    // The member list comes from the server function member_directory(), which hides real names, bios and photos from people who are not connected.
    // If that call fails we keep the list working from the public columns only (handle, colour, star position). We never ask for name, bio, mood, avatar or socials directly.
    async members() {
      const d = await sb.rpc('member_directory');
      if (!d.error && Array.isArray(d.data)) { B.directoryError = null; return d.data.map(T.members.from); }
      B.directoryError = d.error ? d.error.message : 'unexpected reply';
      try { console.warn('member_directory failed: ' + B.directoryError); } catch (e) { }
      const f = await sb.from('members').select('id,handle,role,status,accent,star_x,star_y,created_at,share_friends,keep_cover').order('created_at');
      if (f.error) throw new Error('Member list unavailable: ' + B.directoryError + ' / ' + f.error.message);
      return f.data.map(r => T.members.from({ id: r.id, name: r.handle, handle: r.handle, role: r.role, status: r.status, bio: '', mood: '', accent: r.accent, avatar: null, socials: {}, star_x: r.star_x, star_y: r.star_y, cover: true, keep_cover: r.keep_cover }));
    },
    async links() { return chk(await sb.from('links').select('a,b')).map(r => [r.a, r.b]); },
    async saveMember(m) {
      chk(await sb.from('members').update({ name: m.name, handle: m.handle, bio: m.bio || '', mood: m.mood || '', accent: m.accent, avatar: m.avatar || null, socials: m.socials || {} }).eq('id', m.id));
      return m;
    },
    async setStatus(id, status) { await rpc('admin_set_status', { p_member: id, p_status: status }); },
    async removeMember(id) { await rpc('admin_set_status', { p_member: id, p_status: 'removed' }); },
    async invites() { return chk(await sb.from('invites').select('*').order('created_at', { ascending: false })).map(r => ({ code: r.code, note: r.note, state: r.state, at: ms(r.created_at), usedBy: r.used_by, usedAt: r.used_at && ms(r.used_at) })); },
    async createInvite(note) {
      const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = '';
      crypto.getRandomValues(new Uint8Array(8)).forEach((b, k) => { c += a[b % a.length]; if (k === 3) c += '-'; });
      chk(await sb.from('invites').insert({ code: c, note: (note || '').slice(0, 40) }));
      return { code: c, note: note || '', state: 'active', at: Date.now() };
    },
    async revokeInvite(code) { chk(await sb.from('invites').update({ state: 'revoked' }).eq('code', code)); },
    async list(k) {
      const t = T[k]; if (!t) return [];
      const rows = chk(await sb.from(t.table).select('*').order(t.order || 'created_at', { ascending: !!t.asc }).limit(1000)).map(t.from);
      cache[k] = {}; rows.forEach(r => cache[k][r.id] = clone(r)); return rows;
    },
    async put(k, item) {
      const t = T[k]; if (!t) return item;
      cache[k] = cache[k] || {};
      const old = cache[k][item.id];
      if (!old) { chk(await sb.from(t.table).insert(t.ins(item))); cache[k][item.id] = clone(item); return item; }
      const jobs = [];
      if (item.reactions && 'reactions' in old) for (const e of new Set([...Object.keys(item.reactions), ...Object.keys(old.reactions || {})])) {
        const was = ((old.reactions || {})[e] || []).includes(me), now = (item.reactions[e] || []).includes(me); if (was !== now) jobs.push(() => social(k, item.id, 'react', e));
      }
      const oldIds = new Set((old.comments || []).map(c => c.id));
      for (const c of item.comments || []) if (!oldIds.has(c.id) && c.by === me) jobs.push(() => social(k, item.id, 'comment', c.text));
      if (k === 'photos') {
        if ((old.fav || []).includes(me) !== (item.fav || []).includes(me)) jobs.push(() => social(k, item.id, 'fav'));
        if (JSON.stringify(old.tags || []) !== JSON.stringify(item.tags || [])) jobs.push(() => social(k, item.id, 'tags', JSON.stringify((item.tags || []).map(x => ({ m: x.m, x: +x.x, y: +x.y })))));
      }
      if (k === 'asks') {
        if ((old.votes || []).includes(me) !== (item.votes || []).includes(me)) jobs.push(() => social(k, item.id, 'vote'));
        const oa = new Set((old.answers || []).map(a => a.id)); for (const a of item.answers || []) if (!oa.has(a.id) && a.by === me) jobs.push(() => social(k, item.id, 'answer', a.text));
      }
      const upd = {};
      for (const f of t.own || []) if (JSON.stringify(old[f]) !== JSON.stringify(item[f])) upd[(t.col && t.col[f]) || f] = item[f];
      if (k === 'diary' && Object.keys(upd).length) upd.updated_at = new Date().toISOString();
      if (Object.keys(upd).length) jobs.push(async () => chk(await sb.from(t.table).update(upd).eq('id', item.id)));
      for (const j of jobs) await j();
      cache[k][item.id] = clone(item); return item;
    },
    async remove(k, id) { const t = T[k]; chk(await sb.from(t.table).delete().eq('id', id)); if (cache[k]) delete cache[k][id]; },
    async putBlob(b, opts) {
      const ext = (b.type && b.type.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 5);
      const name = crypto.randomUUID() + '.' + ext;
      const path = opts && opts.diary ? 'diary/' + me + '/' + opts.diary + '/' + name : 'm/' + me + '/' + name;
      chk(await sb.storage.from('media').upload(path, b, { contentType: b.type || 'application/octet-stream', upsert: false }));
      return path;
    },
    async getBlob(path) { const r = await sb.storage.from('media').download(path); return r.error ? null : r.data; },
    async blobUrl(path) { const r = await sb.storage.from('media').createSignedUrl(path, 3600); return r.error ? '' : r.data.signedUrl; },
    async delBlob(path) { if (path) await sb.storage.from('media').remove([path]); },
    async reset() { },
    client: () => sb, uid: () => me,
    // Realtime broadcast (free plan): a content-free nudge so other members refresh right away. Falls back to polling.
    lobby(cb) {
      try {
        if (B._ch) return; B._ch = sb.channel('ic-lobby', { config: { broadcast: { self: false } } });
        B._ch.on('broadcast', { event: 'nudge' }, m => cb && cb((m && m.payload && m.payload.k) || '')).subscribe();
      } catch (e) { }
    },
    nudge(k) { try { B._ch && B._ch.send({ type: 'broadcast', event: 'nudge', payload: { k: String(k || '').slice(0, 12) } }); } catch (e) { } }
  };
  window.IC = window.IC || {};
  IC.SupabaseBackend = B;
})();
