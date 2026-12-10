// Data layer. The UI only talks to IC.data. Swap LocalDemoBackend for a real backend later.
(function () {
  const C = window.IC_CONFIG;
  const LS = 'ic.v1.';
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const now = () => Date.now();
  const load = (k, d) => { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const save = (k, v) => localStorage.setItem(LS + k, JSON.stringify(v));

  let dbp;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      const r = indexedDB.open('ic-media', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('blobs');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction('blobs', mode); const s = t.objectStore('blobs');
      const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error);
    });
  }
  const putBlob = (id, b) => tx('readwrite', s => { s.put(b, id); return id; });
  const getBlob = (id) => tx('readonly', s => s.get(id));
  const delBlob = (id) => tx('readwrite', s => { s.delete(id); });

  function seed() {
    const H = 3600e3, t = now();
    const members = [
      { id: 'fred', name: 'FRED', handle: 'fred', role: 'admin', status: 'approved', bio: 'Founder of the Circle.', mood: 'On watch', accent: '#f2c14e', socials: {}, star: [0, 0] },
      { id: 'ghost', name: 'Ghost', handle: 'ghost', role: 'member', status: 'approved', bio: 'Night shift. Coffee black.', mood: 'Off grid', accent: '#9ad1ff', socials: { instagram: 'ghost.demo' }, star: [-220, -120] },
      { id: 'viper', name: 'Viper', handle: 'viper', role: 'member', status: 'approved', bio: 'Track days and tacos.', mood: 'Full throttle', accent: '#ff5f7e', socials: { tiktok: 'viper.demo', youtube: 'viperdemo' }, star: [190, -170] },
      { id: 'nova', name: 'Nova', handle: 'nova', role: 'member', status: 'approved', bio: 'Stargazer. Telescope nerd.', mood: 'Chasing comets', accent: '#c79bff', socials: { threads: 'nova.demo' }, star: [260, 90] },
      { id: 'atlas', name: 'Atlas', handle: 'atlas', role: 'member', status: 'approved', bio: 'Builds things. Fixes everything.', mood: 'In the garage', accent: '#7fe0a8', socials: { linkedin: 'atlas-demo' }, star: [-60, 220] },
      { id: 'echo', name: 'Echo', handle: 'echo', role: 'member', status: 'approved', bio: 'Music, maps, and road trips.', mood: 'On the road', accent: '#ffb347', socials: { snapchat: 'echo.demo', twitch: 'echodemo' }, star: [-280, 120] },
      { id: 'sparrow', name: 'Sparrow', handle: 'sparrow', role: 'member', status: 'approved', bio: 'Grandkids, gardens, and good books.', mood: 'Tending roses', accent: '#7fe7ff', socials: { facebook: 'sparrow.demo' }, star: [60, -300] }
    ];
    const links = [['fred','ghost'],['fred','viper'],['fred','nova'],['fred','atlas'],['fred','echo'],['fred','sparrow'],['ghost','echo'],['viper','nova'],['atlas','echo'],['nova','sparrow'],['ghost','sparrow']];
    const albums = [{ id: 'a-roll', name: 'Camera Roll' }, { id: 'a-skies', name: 'Night Skies' }, { id: 'a-feed', name: 'From the Feed' }];
    const photos = [
      { id: 'p1', album: 'a-skies', src: 'img/ph_galaxy.jpg', caption: 'Clear night out past the ridge with @nova', by: 'nova', at: t - 30 * H, tags: [{ m: 'nova', x: 0.5, y: 0.4 }], reactions: { '🔥': ['ghost', 'viper'] }, comments: [{ id: uid(), by: 'ghost', text: 'Unreal shot.', at: t - 29 * H }], fav: ['fred'] },
      { id: 'p2', album: 'a-roll', src: 'img/ph_sky.jpg', caption: 'Airship museum day. @echo drove.', by: 'echo', at: t - 52 * H, tags: [{ m: 'echo', x: 0.3, y: 0.62 }, { m: 'sparrow', x: 0.7, y: 0.5 }], reactions: { '❤️': ['sparrow'] }, comments: [], fav: [] },
      { id: 'p3', album: 'a-roll', src: 'img/ph_door.jpg', caption: 'Found the vault. Nobody tell @atlas.', by: 'fred', at: t - 80 * H, tags: [], reactions: { '😂': ['atlas', 'viper'] }, comments: [], fav: [] }
    ];
    const posts = [
      { id: uid(), by: 'fred', at: t - 2 * H, text: 'Welcome to The Inner Circle. Family and friends only. Post freely — @ghost @nova say hi.', link: '', photos: [], video: null, tags: ['ghost', 'nova'], reactions: { '🫡': ['ghost', 'atlas'] }, comments: [{ id: uid(), by: 'ghost', text: 'Reporting in.', at: t - H }] },
      { id: uid(), by: 'nova', at: t - 26 * H, text: 'Meteor shower peaks this weekend. Who is in?', link: '', photos: ['p1'], video: null, tags: [], reactions: { '🔥': ['viper'] }, comments: [] }
    ];
    const chat = [
      { id: uid(), by: 'ghost', text: 'Anyone up?', at: t - 3 * H },
      { id: uid(), by: 'viper', text: 'Always. @fred the new place looks sharp.', at: t - 2.9 * H },
      { id: uid(), by: 'fred', text: 'Thanks. Pick a theme in the top bar.', at: t - 2.8 * H }
    ];
    const asks = [
      { id: uid(), by: 'sparrow', at: t - 20 * H, q: 'Best way to back up phone photos without paying for cloud?', votes: ['fred', 'echo'], solved: false, answers: [{ id: uid(), by: 'atlas', text: 'External SSD plus a second copy at a family member\'s house.', at: t - 19 * H }] },
      { id: uid(), by: 'echo', at: t - 40 * H, q: 'Road trip snacks that do not melt?', votes: ['viper'], solved: true, answers: [] }
    ];
    save('members', members); save('links', links); save('albums', albums); save('photos', photos);
    save('posts', posts); save('chat', chat); save('asks', asks); save('invites', []); save('seeded', 1);
  }

  const LocalDemoBackend = {
    mode: 'demo',
    async init() { if (!load('seeded', 0)) seed(); },
    async session() { return load('session', null); },
    async enter(code) {
      code = String(code || '').trim().toUpperCase();
      if (!code) return { ok: false, msg: 'Enter an invite code.' };
      if (code === C.demoInviteCode.toUpperCase()) { save('session', { id: 'fred' }); return { ok: true, id: 'fred' }; }
      const inv = load('invites', []); const i = inv.find(x => x.code === code);
      if (!i || i.state !== 'active') return { ok: false, msg: 'Code not recognized, already used, or revoked.' };
      const id = 'm-' + uid();
      const ms = load('members', []);
      ms.push({ id, name: 'New Agent', handle: 'agent' + id.slice(-4), role: 'member', status: 'pending', bio: '', mood: '', accent: '#9ad1ff', socials: {}, star: [Math.round(Math.random() * 500 - 250), Math.round(Math.random() * 500 - 250)] });
      save('members', ms);
      const ls = load('links', []); ls.push(['fred', id]); save('links', ls);
      i.state = 'used'; i.usedBy = id; i.usedAt = now(); save('invites', inv);
      save('session', { id }); return { ok: true, id };
    },
    async logout() { localStorage.removeItem(LS + 'session'); },
    async members() { return load('members', []); },
    async links() { return load('links', []); },
    async saveMember(m) { const ms = load('members', []); const i = ms.findIndex(x => x.id === m.id); if (i >= 0) ms[i] = m; save('members', ms); return m; },
    async setStatus(id, status) { const ms = load('members', []); const m = ms.find(x => x.id === id); if (m) m.status = status; save('members', ms); },
    async removeMember(id) { save('members', load('members', []).filter(x => x.id !== id)); save('links', load('links', []).filter(l => !l.includes(id))); },
    async invites() { return load('invites', []); },
    async createInvite(note) {
      const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = '';
      const r = crypto.getRandomValues(new Uint8Array(8)); r.forEach((b, k) => { c += a[b % a.length]; if (k === 3) c += '-'; });
      const inv = load('invites', []); const i = { code: c, note: note || '', state: 'active', at: now() }; inv.unshift(i); save('invites', inv); return i;
    },
    async revokeInvite(code) { const inv = load('invites', []); const i = inv.find(x => x.code === code); if (i && i.state === 'active') i.state = 'revoked'; save('invites', inv); },
    async list(k) { return load(k, []); },
    async put(k, item) { const a = load(k, []); const i = a.findIndex(x => x.id === item.id); if (i >= 0) a[i] = item; else a.unshift(item); save(k, a); return item; },
    async remove(k, id) { save(k, load(k, []).filter(x => x.id !== id)); },
    async putBlob(b) { const id = 'b-' + uid(); await putBlob(id, b); return id; },
    getBlob, delBlob,
    async reset() { Object.keys(localStorage).filter(k => k.startsWith(LS)).forEach(k => localStorage.removeItem(k)); const d = await db(); d.close(); dbp = null; await new Promise(r => { const q = indexedDB.deleteDatabase('ic-media'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); }
  };

  // Placeholder for the real backend. Implement the same methods against Supabase (auth + Postgres + Storage + Realtime).
  const SupabaseBackend = { mode: 'supabase', async init() { throw new Error('Supabase backend not configured yet.'); } };

  window.IC = window.IC || {};
  IC.uid = uid;
  IC.data = C.backend === 'supabase' ? SupabaseBackend : LocalDemoBackend;
})();
