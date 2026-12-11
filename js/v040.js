// The Inner Circle 0.4.0: detailed pixel people, walkable theme spaces, rich DMs, profile music + boombox,
// picture-or-avatar choice, avatars in every game, iPhone install guide. All art, names and music are original.
(function () {
  const ui = new Proxy({}, { get: (_, k) => IC.ui[k] }), D = IC.data, V = IC.V, esc = s => IC.ui.esc(s), snd = e => IC.sound && IC.sound.play(e);
  const LS = 'ic.v1.x40.', load = (k, d) => { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, save = (k, v) => localStorage.setItem(LS + k, JSON.stringify(v));
  const SB = D.mode === 'supabase', sb = () => D.client(), chk = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  const meId = () => IC.ui.me && IC.ui.me.id, hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const TRACKS = { 'starlit-plaza': 'Starlit Plaza', 'neon-drift': 'Neon Drift', 'campfire-waltz': 'Campfire Waltz', 'boss-rush': 'Boss Rush' };
  // ---------------- data (server when the 0.4.0 migration ran, otherwise this browser) ----------------
  let ready = null;
  const X = IC.x40 = {
    extras: {},
    async ready() { if (!SB) return true; if (ready !== null) return ready; const r = await sb().from('dm_state').select('owner').limit(1); return (ready = !r.error); },
    async loadExtras() {
      if (SB) { if (!(await X.ready())) return (X.extras = {}); const r = await sb().from('profile_extras').select('*'); X.extras = {}; (r.data || []).forEach(e => X.extras[e.member] = e); }
      else { const all = load('extras', {}), out = {}; for (const id of Object.keys(all)) if (id === meId() || await IC.ext.canReach(id).catch(() => false)) out[id] = all[id]; X.extras = out; }
      return X.extras;
    },
    mine() { return X.extras[meId()] || { face: 'pixel', music_kind: 'none', music_ref: '', music_title: '' }; },
    async saveExtras(o) {
      const e = Object.assign({}, X.mine(), o);
      if (SB) { if (!(await X.ready())) throw new Error('This switches on after the 0.4.0 database update.'); chk(await sb().rpc('profile_extras_save', { p_face: e.face, p_kind: e.music_kind, p_ref: e.music_ref || '', p_title: e.music_title || '' })); }
      else { const all = load('extras', {}); all[meId()] = e; save('extras', all); }
      X.extras[meId()] = e;
    },
    async mediaUrl(p) { if (!p) return ''; if (D.blobUrl) return D.blobUrl(p); const b = await D.getBlob(p); return b ? URL.createObjectURL(b) : ''; },
    pairKey(peer) { const me = meId(); return me < peer ? me + '_' + peer : peer + '_' + me; },
    // DMs
    async dms(peer) {
      const me = meId();
      if (SB && await X.ready()) {
        const [a, b] = me < peer ? [me, peer] : [peer, me];
        const rows = chk(await sb().from('dms').select('*').eq('a', a).eq('b', b).order('created_at').limit(500));
        const ids = rows.map(r => r.id), re = ids.length ? chk(await sb().from('dm_reactions').select('msg,member,emoji').in('msg', ids.slice(-200))) : [];
        const st = chk(await sb().from('dm_state').select('*').eq('owner', peer).eq('peer', me).maybeSingle());
        return { msgs: rows.map(r => ({ id: r.id, by: r.author, text: r.text, kind: r.kind || 'text', media: r.media, reply: r.reply_to, meta: r.meta || {}, edited: !!r.edited_at, deleted: !!r.deleted, at: Date.parse(r.created_at), re: re.filter(x => x.msg === r.id) })), seen: st && st.last_read ? Date.parse(st.last_read) : 0, typing: st && st.typing_at ? Date.parse(st.typing_at) : 0, rich: true };
      }
      if (SB) return { msgs: (await IC.ext.dms(peer)).map(m => Object.assign({ kind: 'text', re: [] }, m)), seen: 0, typing: 0, rich: false };
      const k = X.pairKey(peer), all = load('dm', []).filter(m => m.k === k), rs = load('dmre', []), st = load('dmst', {})[peer + '>' + me] || {};
      const old = (await IC.ext.dms(peer)).map(m => Object.assign({ kind: 'text', meta: {} }, m));
      return { msgs: old.concat(all).sort((a, b) => a.at - b.at).map(m => Object.assign({}, m, { re: rs.filter(r => r.msg === m.id) })), seen: st.read || 0, typing: st.typing || 0, rich: true };
    },
    async send(peer, o) {
      const me = meId();
      if (SB && await X.ready()) { chk(await sb().rpc('dm_send2', { p_to: peer, p_id: IC.uid(), p_text: o.text || '', p_kind: o.kind || 'text', p_media: o.media || null, p_reply: o.reply || null, p_meta: o.meta || {} })); D.nudge && D.nudge('dm'); return; }
      if (SB) { if ((o.kind || 'text') !== 'text') throw new Error('Photos, voice and stickers switch on after the 0.4.0 database update.'); return IC.ext.dmSend(peer, o.text); }
      if (!(await IC.ext.canReach(peer))) throw new Error('Ask a mutual friend for an introduction first.');
      const a = load('dm', []); a.push({ id: IC.uid(), k: X.pairKey(peer), by: me, text: o.text || '', kind: o.kind || 'text', media: o.media || null, reply: o.reply || null, meta: o.meta || {}, at: Date.now() }); save('dm', a); X.mark(peer, false);
    },
    async upload(peer, blob) {
      if (SB) { const ext = (blob.type.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 5), path = 'dmx/' + meId() + '/' + X.pairKey(peer) + '/' + crypto.randomUUID() + '.' + ext; chk(await sb().storage.from('media').upload(path, blob, { contentType: blob.type })); return path; }
      return D.putBlob(blob);
    },
    async edit(id, text) { if (SB) return chk(await sb().rpc('dm_edit', { p_id: id, p_text: text })); const a = load('dm', []), m = a.find(x => x.id === id && x.by === meId()); if (!m) throw new Error('You can only edit your own new messages.'); m.text = text; m.edited = true; save('dm', a); },
    async unsend(id) { if (SB) { const p = chk(await sb().rpc('dm_unsend', { p_id: id })); if (p) await sb().storage.from('media').remove([p]); return; } const a = load('dm', []), m = a.find(x => x.id === id && x.by === meId()); if (!m) throw new Error('Only your own messages.'); m.deleted = true; m.text = ''; m.media = null; save('dm', a); },
    async react(id, emoji) { if (SB) return chk(await sb().rpc('dm_react', { p_id: id, p_emoji: emoji || '' })); let r = load('dmre', []).filter(x => !(x.msg === id && x.member === meId())); if (emoji) r.push({ msg: id, member: meId(), emoji }); save('dmre', r); },
    async mark(peer, typing) { if (SB) { if (await X.ready()) await sb().rpc('dm_mark', { p_peer: peer, p_typing: !!typing }); return; } const s = load('dmst', {}), k = meId() + '>' + peer; s[k] = Object.assign(s[k] || {}, typing ? { typing: Date.now() } : { read: Date.now(), typing: 0 }); save('dmst', s); },
    async threads() {
      const base = await IC.ext.dmThreads().catch(() => []), me = meId(), t = {};
      base.forEach(x => t[x.peer] = x.last);
      if (!SB) load('dm', []).filter(m => m.k.split('_').includes(me)).forEach(m => { const p = m.k.split('_').find(x => x !== me) || me; if (!t[p] || t[p].at < m.at) t[p] = m; });
      return Object.entries(t).map(([peer, last]) => ({ peer, last })).sort((a, b) => b.last.at - a.last.at);
    },
    // Shardbound Saga
    async rpgLoad() { if (SB && await X.ready()) { const r = await sb().from('rpg_saves').select('data').eq('owner', meId()).maybeSingle(); if (r.data) return r.data.data; } return load('rpg.' + meId(), null); },
    async rpgSave(d) { save('rpg.' + meId(), d); if (SB && await X.ready()) await sb().rpc('rpg_save', { p_data: d }); },
    async rpgAll() { if (SB) { if (!(await X.ready())) return []; return chk(await sb().from('rpg_saves').select('owner,level,bosses')); } const out = []; for (const k of Object.keys(localStorage)) if (k.startsWith(LS + 'rpg.')) { const id = k.slice((LS + 'rpg.').length); if (id === meId() || await IC.ext.canReach(id).catch(() => false)) { const d = load('rpg.' + id, {}); out.push({ owner: id, level: d.lv || 1, bosses: (d.beat || []).length }); } } return out; }
  };

  // ---------------- picture-or-avatar badge everywhere ui.av is used ----------------
  const av0 = IC.ui.av;
  IC.ui.av = function (m, cls) {
    if (m && m.id && m.avatar && (X.extras[m.id] || {}).face === 'photo') return '<span class="av badge ' + (cls || '') + '" style="background:' + esc(m.accent) + '"><img alt="" src="' + esc(m.avatar) + '"></span>';
    return av0.call(IC.ui, m, cls);
  };

  // ---------------- detailed pixel people (16x28, 3 directions, 3 walk frames) ----------------
  const PX = () => IC.pix, sCache = {};
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
  const PANTS = ['#3a3f58', '#4a3b2a', '#2b2b2b', '#2f5a8a', '#5a5a5a', '#6b2f3a'];
  function person(sp, dir, fr) {
    const W = 16, H = 28, g = Array.from({ length: H }, () => Array(W).fill(null)), R = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < W && j < H) g[j][i] = c; }, P = (x, y, c) => R(x, y, 1, 1, c);
    const P0 = PX(), sk = P0.SKIN[sp.skin] || P0.SKIN[1], sk2 = shade(sk, .82), hc = P0.HAIRC[sp.hc] || P0.HAIRC[0], hl = shade(hc, 1.35), sh = P0.SHIRT[sp.shirt] || P0.SHIRT[0], sh2 = shade(sh, .72), pc = PANTS[(sp.shirt + sp.skin) % PANTS.length], pc2 = shade(pc, .75), shoe = '#2a2230', eye = '#1b1420', gold = '#f2c84b';
    const up = fr === 1 ? 1 : 0, up2 = fr === 2 ? 1 : 0, hr = sp.hair;
    if (sp.extra === 'wings' && dir !== 'S') { R(0, 10, 2, 7, '#bff0d4'); R(14, 10, 2, 7, '#bff0d4'); }
    if (dir === 'S') {
      if (hr === 'long') R(4, 3, 3, 9, hc);
      R(5, 2, 7, 8, sk); R(5, 3, 2, 6, sk2); P(10, 6, eye); P(12, 7, sk); P(10, 8, '#a0524a'); R(7, 10, 3, 1, sk2);
      R(5, 11, 6, 7, sh); R(5, 11, 2, 7, sh2); R(5, 17, 6, 1, shoe);
      R(5, 18 - up, 3, 7, pc2); R(8, 18 - up2, 3, 7, pc); R(5, 25 - up, 4, 2, shoe); R(8, 25 - up2, 5, 2, shoe);
      const ax = fr === 1 ? 8 : fr === 2 ? 6 : 7; R(ax, 11, 3, 6, sh2); R(ax, 17, 3, 2, sk);
      if (sp.extra === 'goldchain') R(9, 12, 2, 1, gold);
      if (hr !== 'bald') { if (hr === 'mohawk') R(7, 0, 3, 3, hc); else { R(5, 1, 7, 3, hc); R(5, 4, 3, 4, hc); R(7, 1, 3, 1, hl); } if (hr === 'spiky') { P(6, 0, hc); P(8, 0, hc); P(10, 0, hc); } if (hr === 'bun') R(3, 1, 2, 3, hc); }
      if (sp.hat === 'cap') { R(5, 1, 7, 3, '#d94848'); R(11, 4, 3, 1, '#a33030'); } if (sp.hat === 'beanie') R(5, 0, 7, 4, '#3a8f7a'); if (sp.hat === 'band') R(5, 4, 7, 1, '#e8433a'); if (sp.hat === 'crown') { R(5, 0, 7, 2, gold); P(7, 0, '#d63a6a'); }
      if (sp.item && sp.item !== 'none') R(ax + 3, 10, 1, 9, itemCol(sp.item));
    } else {
      const back = dir === 'B';
      if (hr === 'long') R(3, 3, 10, 9, hc);
      R(4, 2, 8, 8, sk); R(10, 3, 2, 6, sk2); R(7, 10, 2, 1, sk2);
      if (!back) { P(6, 6, eye); P(9, 6, eye); P(5, 5, shade(hc, .9)); P(6, 5, shade(hc, .9)); P(9, 5, shade(hc, .9)); P(10, 5, shade(hc, .9)); P(7, 8, '#a0524a'); P(8, 8, '#a0524a'); }
      R(3, 11, 10, 7, sh); R(10, 11, 3, 7, sh2); if (!back) R(6, 11, 4, 1, sh2); R(3, 17, 10, 1, shoe);
      R(1, 11 + up2, 2, 6, sh); R(13, 11 + up, 2, 6, sh2); R(1, 17 + up2, 2, 2, sk); R(13, 17 + up, 2, 2, sk2);
      R(4, 18, 3, 7 - up, pc); R(9, 18, 3, 7 - up2, pc2); R(3, 25 - up, 4, 2, shoe); R(9, 25 - up2, 4, 2, shoe);
      if (sp.extra === 'goldchain' && !back) { R(6, 12, 4, 1, gold); P(8, 13, gold); }
      if (hr !== 'bald') {
        if (back) { if (hr === 'mohawk') R(7, 0, 2, 9, hc); else R(4, 1, 8, 7, hc); if (hr === 'bun') R(6, 0, 4, 2, hc); }
        else { if (hr === 'mohawk') R(7, 0, 2, 4, hc); else { R(4, 1, 8, 3, hc); P(4, 4, hc); P(4, 5, hc); P(11, 4, hc); P(11, 5, hc); R(6, 1, 3, 1, hl); } if (hr === 'spiky') { P(4, 0, hc); P(6, 0, hc); P(9, 0, hc); P(11, 0, hc); } if (hr === 'bun') R(6, 0, 4, 1, hc); }
      }
      if (sp.hat === 'cap') { R(4, 1, 8, 3, '#d94848'); if (!back) R(4, 4, 8, 1, '#a33030'); } if (sp.hat === 'beanie') { R(4, 0, 8, 4, '#3a8f7a'); R(4, 3, 8, 1, '#2d6e5e'); } if (sp.hat === 'band') R(4, 4, 8, 1, '#e8433a'); if (sp.hat === 'crown') { R(4, 0, 8, 2, gold); P(5, 0, '#d63a6a'); P(10, 0, '#3aa0d6'); }
      if (sp.item && sp.item !== 'none' && !back) { const c = itemCol(sp.item); if (sp.item === 'rookshield') { R(0, 12, 3, 5, c); } else if (sp.item === 'lantern') { R(13, 19 + up, 3, 3, c); } else R(15, 9 + up, 1, 10, c); }
    }
    const o = g.map(r => r.slice());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!g[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (g[y + b] || [])[x + a])) o[y][x] = '#120e16';
    return o;
  }
  function itemCol(it) { return { wrench: '#9aa3ad', crowbar: '#b33a3a', lantern: '#ffd460', emberblade: '#ff8a3d', thornsword: '#4fbf6a', harpoon: '#8a6a42', voltblaster: '#5ad1ff', rookshield: '#9aa3ad' }[it] || '#ccc'; }
  function spriteUrl(sp, dir, fr) {
    const k = JSON.stringify(sp) + dir + fr; if (sCache[k]) return sCache[k];
    const c = document.createElement('canvas'); c.width = 48; c.height = 84; const x = c.getContext('2d');
    person(sp, dir, fr).forEach((r, j) => r.forEach((v, i) => { if (v) { x.fillStyle = v; x.fillRect(i * 3, j * 3, 3, 3); } }));
    return sCache[k] = c.toDataURL('image/png');
  }
  IC.sprite = { url: spriteUrl, img: (id, cls) => '<img class="pxp ' + (cls || '') + '" alt="" src="' + spriteUrl(PX().spec(id), 'F', 0) + '">' };

  // ---------------- music + boombox ----------------
  const audio = new Audio(); audio.loop = true; audio.preload = 'none'; let playing = null;
  const M = IC.music = {
    async src(e) { if (!e || e.music_kind === 'none') return ''; if (e.music_kind === 'track') return TRACKS[e.music_ref] ? 'audio/' + e.music_ref + (audio.canPlayType('audio/ogg') ? '.ogg' : '.mp3') : ''; return X.mediaUrl(e.music_ref); },
    async toggle(owner) {
      if (playing === owner && !audio.paused) { audio.pause(); playing = null; document.querySelectorAll('.boom').forEach(b => b.classList.remove('on')); return false; }
      const s = await M.src(X.extras[owner]); if (!s) { ui.toast('No profile music yet.'); return false; }
      audio.src = s; audio.volume = .7; try { await audio.play(); } catch (e) { ui.toast('Tap again to play.'); return false; }
      playing = owner; document.querySelectorAll('.boom').forEach(b => b.classList.toggle('on', b.dataset.owner === owner)); return true;
    },
    stop() { audio.pause(); playing = null; },
    boom: (owner, label) => '<button class="boom' + (playing === owner && !audio.paused ? ' on' : '') + '" data-owner="' + esc(owner) + '" aria-label="' + esc(label || 'Play or stop profile music') + '"><img alt="" src="img/px/boombox.webp"><span class="notes" aria-hidden="true">♪ ♫</span></button>',
    wire(el) { el.querySelectorAll('.boom').forEach(b => b.onclick = e => { e.stopPropagation(); M.toggle(b.dataset.owner); }); }
  };
  async function musicPicker() {
    const e = X.mine(), cur = e.music_kind === 'track' ? e.music_ref : e.music_kind;
    ui.modal('<h2>Profile music</h2><p class="sm mut">Plays when someone taps your boombox. Original tracks made for The Inner Circle, or upload your own audio file (MP3, OGG or M4A, up to 8 MB; only upload music you have the rights to). Nothing is embedded from YouTube or other sites, so it never gets blocked.</p><div class="list">' +
      '<label class="it"><input type="radio" name="mu" value="none"' + (cur === 'none' ? ' checked' : '') + '> <span style="flex:1">No music</span></label>' +
      Object.entries(TRACKS).map(([k, v]) => '<label class="it"><input type="radio" name="mu" value="' + k + '"' + (cur === k ? ' checked' : '') + '> <span style="flex:1">' + v + ' <span class="xs mut">original chiptune</span></span><button class="btn g s" data-pv="' + k + '">Preview</button></label>').join('') +
      '<label class="it"><input type="radio" name="mu" value="upload"' + (cur === 'upload' ? ' checked' : '') + '> <span style="flex:1">My upload' + (e.music_kind === 'upload' ? ': ' + esc(e.music_title) : '') + '</span><input type="file" id="muf" accept="audio/mpeg,audio/ogg,audio/mp4,audio/x-m4a,audio/aac,audio/wav" aria-label="Upload audio"></label></div><div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn s" id="mus">Save</button></div>', (md, close) => {
      const pv = new Audio(); md.querySelectorAll('[data-pv]').forEach(b => b.onclick = ev => { ev.preventDefault(); pv.src = 'audio/' + b.dataset.pv + '.mp3'; pv.play(); setTimeout(() => pv.pause(), 8000); });
      md.querySelector('#mus').onclick = async () => {
        const v = (md.querySelector('input[name=mu]:checked') || {}).value || 'none', fl = md.querySelector('#muf').files[0];
        try {
          if (v === 'upload') { if (fl) { if (fl.size > 8e6) throw new Error('That file is over 8 MB.'); const p = await D.putBlob(fl); await X.saveExtras({ music_kind: 'upload', music_ref: p, music_title: fl.name.replace(/\.[^.]+$/, '').slice(0, 60) }); } else if (e.music_kind !== 'upload') throw new Error('Choose a file first.'); }
          else await X.saveExtras(v === 'none' ? { music_kind: 'none', music_ref: '', music_title: '' } : { music_kind: 'track', music_ref: v, music_title: TRACKS[v] });
          pv.pause(); close(); ui.toast('Profile music saved.'); snd('ok');
        } catch (er) { ui.toast(er.message); }
      };
    });
  }
  async function facePicker() {
    const me = IC.ui.me, e = X.mine();
    ui.modal('<h2>How you appear</h2><p class="sm mut">Choose what shows next to your name everywhere: your pixel avatar, or a badge with your profile picture. Only people who can already see your real profile see the picture.</p><div class="row wrap" style="gap:12px">' +
      '<button class="btn g fpick' + (e.face !== 'photo' ? ' on' : '') + '" data-f="pixel">' + PX().img(me.id, 'lg') + '<span>Pixel avatar</span></button>' +
      '<button class="btn g fpick' + (e.face === 'photo' ? ' on' : '') + '" data-f="photo"' + (me.avatar ? '' : ' disabled') + '>' + (me.avatar ? '<span class="av badge l"><img alt="" src="' + esc(me.avatar) + '"></span>' : '') + '<span>' + (me.avatar ? 'Picture badge' : 'Picture badge (add a profile picture first)') + '</span></button></div>', (md, close) => {
      md.querySelectorAll('[data-f]').forEach(b => b.onclick = async () => { try { await X.saveExtras({ face: b.dataset.f }); close(); ui.toast('Saved.'); IC.go(window.__icCur || 'me'); } catch (er) { ui.toast(er.message); } });
    });
  }
  X.facePicker = facePicker; X.musicPicker = musicPicker;

  // ---------------- walkable spaces ----------------
  const HUBS = { galaxy: 1, cyberpunk: 1, conspiracy: 1, vr: 1, arcade: 1, wildroutes: 1, sky: 1, dropzone: 1, y2k: 1, drivein: 1 };
  const DOORS = [['dm', 'Messages', 20, 30], ['mail', 'Mailbox', 80, 30], ['gallery', 'Gallery', 14, 60], ['museum', 'Museum', 86, 60], ['room', 'My Room', 50, 88]];
  const ROOMS = { dm: 'room-mail', mail: 'room-mail', gallery: 'room-gallery', museum: 'room-gallery', room: 'room-room' };
  const theme = () => document.body.dataset.theme || 'galaxy';
  const doorsFor = () => DOORS.map(d => { const p = IC.ents && IC.ents.pos(theme(), d[0]); return p ? [d[0], d[1], p[0], p[1]] : d; });
  function world(el, members) {
    const DR = doorsFor(), T = (IC.town.TOWNS[theme()] || IC.town.TOWNS.galaxy), me = meId(), bg = HUBS[theme()] ? 'img/w/hub-' + theme() + '.webp' : 'img/' + theme() + '.webp';
    const folk = members.slice(0, 40), slots = [];
    for (let y = 44; y <= 80; y += 9) for (let x = 12; x <= 88; x += 9) if (!DR.some(d => Math.abs(d[2] - x) < 13 && y > d[3] - 24 && y < d[3] + 10)) slots.push([x, y]);
    el.innerHTML = '<div class="wbar"><b>' + esc(T.name) + '</b><span class="xs mut">Tap the ground to walk. Tap a glowing door to go inside. Tap a person for their card.</span></div><div class="world" style="background-image:url(' + bg + ')">' +
      DR.map(d => '<button class="wdoor ent ent-' + d[0] + '" data-door="' + d[0] + '" aria-label="' + esc(d[1]) + ': go inside" style="left:' + d[2] + '%;top:' + d[3] + '%;z-index:' + Math.round(d[3]) + '">' + (IC.ents ? IC.ents.html(d[0], d[1], theme()) : esc(d[1])) + '</button>').join('') +
      folk.map(m => '<button class="wf' + (m.id === me ? ' me' : '') + '" data-pc="' + esc(m.id) + '" aria-label="' + esc(m.id === me ? 'You' : m.name) + '"><img alt="" src="' + spriteUrl(PX().spec(m.id), 'F', 0) + '">' + (m.id === me ? '<span class="wn">You</span>' : '') + '</button>').join('') + '</div>';
    const W = el.querySelector('.world'), pos = {}, used = new Set();
    const place = (b, x, y, dir) => { const id = b.dataset.pc, p = pos[id] || {}; const dx = x - (p.x == null ? x : p.x), dy = y - (p.y == null ? y : p.y); p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : (dy < 0 ? 'B' : 'F'); if (dir) p.dir = dir; p.x = x; p.y = y; p.walk = Date.now() + 1500; pos[id] = p; b.style.left = x + '%'; b.style.top = y + '%'; b.style.zIndex = String(Math.round(y)); };
    W.querySelectorAll('.wf').forEach((b, i) => { const id = b.dataset.pc; let k = hash(id) % slots.length; while (used.has(k) && used.size < slots.length) k = (k + 1) % slots.length; used.add(k); b._slot = k; const s = slots[k]; place(b, s[0], s[1], 'F'); b.onclick = e => { e.stopPropagation(); IC.town.card(id); }; });
    const myB = W.querySelector('.wf.me');
    W.onclick = e => { if (e.target.closest('.wdoor,.wf')) return; const r = W.getBoundingClientRect(), x = Math.max(5, Math.min(95, (e.clientX - r.left) / r.width * 100)), y = Math.max(20, Math.min(94, (e.clientY - r.top) / r.height * 100)); if (myB) { place(myB, x, y); snd('tap'); } };
    W.querySelectorAll('.wdoor').forEach(b => b.onclick = e => { e.stopPropagation(); const d = DR.find(x => x[0] === b.dataset.door); if (IC.ents) IC.ents.flash(b); if (myB) place(myB, d[2], Math.min(94, d[3] + 3), 'B'); snd('open'); setTimeout(() => room(el, d[0], members), myB ? 750 : 450); });
    clearInterval(el._t); let tick = 0;
    el._t = setInterval(() => {
      if (!el.isConnected || !W.isConnected) return clearInterval(el._t); tick++;
      W.querySelectorAll('.wf').forEach(b => { const id = b.dataset.pc, p = pos[id]; if (!p) return; const walking = p.walk > Date.now(), d = p.dir === 'L' || p.dir === 'R' ? 'S' : p.dir, fr = walking ? 1 + (tick % 2) : 0; const img = b.firstChild, u = spriteUrl(PX().spec(id), d, fr); if (img.getAttribute('src') !== u) img.src = u; img.style.transform = p.dir === 'L' ? 'scaleX(-1)' : ''; });
      if (tick % 12 === 0) W.querySelectorAll('.wf:not(.me)').forEach(b => { if (Math.random() < .5) return; used.delete(b._slot); let k = Math.floor(Math.random() * slots.length), n = 0; while (used.has(k) && n++ < slots.length) k = (k + 1) % slots.length; used.add(k); b._slot = k; place(b, slots[k][0], slots[k][1]); });
    }, 220);
  }
  async function room(el, kind, members) {
    clearInterval(el._t); const me = IC.ui.me, T = IC.town.TOWNS[theme()] || IC.town.TOWNS.galaxy, name = (DOORS.find(d => d[0] === kind) || [])[1];
    if (kind === 'dm') { IC.dmPeer = null; return IC.go('dm'); }
    let inner = '';
    if (kind === 'room') { await X.loadExtras(); const e = X.mine(); inner = '<div class="rmme"><img class="pxp xl" alt="You" src="' + spriteUrl(PX().spec(me.id), 'F', 0) + '"><div class="rmboom">' + M.boom(me.id, 'Play or stop my music') + '<div class="xs">' + (e.music_kind === 'none' ? 'No music yet' : esc(e.music_title || TRACKS[e.music_ref] || 'My music')) + '</div></div></div><div class="row wrap rmbtns"><button class="btn s" id="rmav">Edit my avatar</button><button class="btn g s" id="rmmu">Profile music</button><button class="btn g s" id="rmfc">Picture or avatar</button></div>'; }
    else if (kind === 'mail') { const th = await X.threads().catch(() => []), rd = JSON.parse(localStorage.getItem('ic.dmread.' + me.id) || '{}'); const un = th.filter(t => t.last.by !== me.id && t.last.at > (rd[t.peer] || 0)); inner = '<div class="rmpanel"><b>' + (un.length ? un.length + ' new letter' + (un.length > 1 ? 's' : '') : 'No new mail') + '</b><div class="list">' + th.slice(0, 8).map(t => { const u = IC.ui.mem(t.peer) || { name: '?' }; return '<div class="it tap" data-peer="' + esc(t.peer) + '">' + IC.ui.av(u) + '<div style="flex:1;min-width:0"><b>' + esc(u.name) + '</b><div class="xs mut ell">' + esc(t.last.deleted ? 'Message unsent' : t.last.text || '[' + (t.last.kind || 'attachment') + ']') + '</div></div>' + (un.includes(t) ? '<span class="pill">NEW</span>' : '') + '</div>'; }).join('') + '</div></div>'; }
    else { const ps = (await D.list('photos').catch(() => [])).slice(0, kind === 'museum' ? 6 : 12); inner = '<div class="' + (kind === 'museum' ? 'museum' : 'gal') + '">' + (ps.map(p => '<button class="frame" data-ph="' + esc(p.id) + '"><img alt="' + esc(p.caption || 'Photo') + '" data-src="' + esc(p.id) + '"></button>').join('') || '<div class="rmpanel sm">No photos yet. Add some in Photos and they hang here.</div>') + '</div>'; setTimeout(async () => { for (const p of ps) { const i = el.querySelector('img[data-src="' + p.id + '"]'); if (i) i.src = await IC.photos.photoUrl(p, 'thumb'); } }, 0); }
    el.innerHTML = '<div class="wbar"><button class="btn g s" id="rmbk">← ' + esc(T.name) + '</button><b>' + esc(name) + '</b></div><div class="world room" style="background-image:url(img/w/' + ROOMS[kind] + '.webp)"><div class="tint"></div>' + inner + '</div>';
    el.querySelector('#rmbk').onclick = () => world(el, members);
    M.wire(el);
    el.querySelectorAll('[data-peer]').forEach(b => b.onclick = () => { IC.dmPeer = b.dataset.peer; IC.go('dm'); });
    el.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => IC.go('photos'));
    const q = s => el.querySelector(s);
    if (q('#rmav')) q('#rmav').onclick = () => PX().ok ? PX().editor() : ui.toast('Pixel avatars switch on after a database update.');
    if (q('#rmmu')) q('#rmmu').onclick = musicPicker; if (q('#rmfc')) q('#rmfc').onclick = facePicker;
  }
  IC.town.scene = (el, members) => world(el, members);
  IC.world = { world, room };

  // ---------------- player card + profile: boombox, RPG level ----------------
  const card0 = IC.town.card;
  IC.town.card = async id => {
    await card0(id); const md = document.querySelector('.ov .md'); if (!md) return;
    const e = X.extras[id], rp = (await X.rpgAll().catch(() => [])).find(r => r.owner === id);
    const extra = (rp ? '<div class="xs" style="margin-top:6px">Shardbound Saga: level ' + rp.level + ' · ' + rp.bosses + ' bosses beaten</div>' : '') + (e && e.music_kind !== 'none' ? '<div class="row" style="margin-top:8px;gap:8px;align-items:center">' + M.boom(id) + '<span class="xs">' + esc(e.music_title || 'Profile music') + '</span></div>' : '');
    if (extra) { const c = md.querySelector('.card'); if (c) c.insertAdjacentHTML('beforebegin', '<div>' + extra + '</div>'); M.wire(md); }
  };
  const prof0 = IC.ui.profile;
  IC.ui.profile = async function (id) { const r = await prof0.call(IC.ui, id); const md = document.querySelector('.ov .md'), e = X.extras[id]; if (md && e && e.music_kind !== 'none' && !md.querySelector('.boom')) { md.insertAdjacentHTML('beforeend', '<div class="row" style="margin-top:10px;gap:8px;align-items:center">' + M.boom(id) + '<span class="xs">' + esc(e.music_title || 'Profile music') + '</span></div>'); M.wire(md); } return r; };

  // ---------------- views: wrap Me (look + music), More (iPhone guide), Game Night (Saga tile + avatars) ----------------
  const me0 = V.me;
  V.me = async main => { await me0(main); const v = main.querySelector('.view h1'); if (!v) return; await X.loadExtras(); const e = X.mine(); v.insertAdjacentHTML('afterend', '<div class="card row wrap" style="gap:10px;align-items:center"><div style="flex:1;min-width:180px"><b>Look &amp; music</b><div class="xs mut">Showing: ' + (e.face === 'photo' && IC.ui.me.avatar ? 'picture badge' : 'pixel avatar') + ' · Music: ' + esc(e.music_kind === 'none' ? 'none' : e.music_title || 'on') + '</div></div><button class="btn g s" id="x4f">Picture or avatar</button><button class="btn g s" id="x4m">Profile music</button></div>'); main.querySelector('#x4f').onclick = facePicker; main.querySelector('#x4m').onclick = musicPicker; };
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ICO = { share: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="9" width="14" height="12" rx="2"/><path d="M12 3v11M8 7l4-4 4 4"/></svg>', add: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>', ok: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>' };
  function iosGuide() {
    const step = (n, ic, t, s) => '<div class="istep"><div class="inum">' + n + '</div><div class="iic">' + ic + '</div><div style="flex:1;min-width:0"><b>' + t + '</b><div class="xs mut">' + s + '</div></div></div>';
    ui.modal('<h2>Install on iPhone or iPad</h2><p class="sm">iPhone does not show an install button from websites, but it takes three taps in <b>Safari</b>:</p>' +
      step(1, ICO.share, 'Tap the Share button', 'The square with an arrow, at the bottom of Safari (top right on iPad).') +
      step(2, ICO.add, 'Choose "Add to Home Screen"', 'Scroll down the share list if you do not see it. If it is missing, tap "Edit Actions" and add it.') +
      step(3, ICO.ok, 'Tap "Add"', 'The Inner Circle icon appears on your home screen and opens full screen, like an app.') +
      '<p class="xs mut">Using Chrome or another browser on iPhone? Open this page in Safari first. On Android, use the browser menu and choose "Install app" or "Add to Home screen".</p>');
  }
  IC.iosGuide = iosGuide;
  const more0 = V.more;
  V.more = async main => { await more0(main); const b = main.querySelector('#ih'); if (b) b.onclick = iosGuide; };
  setTimeout(() => { if (isIOS() && !standalone() && !localStorage.getItem('ic.iosTip')) { const m = document.getElementById('main'); if (!m) return; const d = document.createElement('div'); d.className = 'card iostip row'; d.innerHTML = '<span style="flex:1" class="sm">Install The Inner Circle on your home screen.</span><button class="btn s" id="itg">Show me</button><button class="x sx" aria-label="Dismiss">✕</button>'; m.prepend(d); d.querySelector('#itg').onclick = () => { localStorage.setItem('ic.iosTip', '1'); d.remove(); iosGuide(); }; d.querySelector('.x').onclick = () => { localStorage.setItem('ic.iosTip', '1'); d.remove(); }; } }, 2500);

  // Avatars in every game: a player strip on every game screen, plus the Saga hero is your avatar.
  const strip = ids => '<div class="pstrip">' + ids.map(id => { const m = IC.ui.mem(id); return '<span class="pst">' + (id === 'bot' ? '<span class="av">🤖</span>' : '<img class="pxp sm" alt="" src="' + spriteUrl(PX().spec(id), 'F', 0) + '">') + '<span class="xs">' + esc(id === 'bot' ? 'Bot' : id === meId() ? 'You' : (m || {}).name || '?') + '</span></span>'; }).join('<span class="vs">VS</span>') + '</div>';
  const game0 = V.game;
  V.game = async main => { await game0(main); try { const id = IC.games.cur; let g = id && !String(id).startsWith('bot-') ? await IC.ext.game(id) : null; const ids = g ? g.players : [meId(), 'bot']; const h = main.querySelector('.view h1, .view h2'); if (h && !main.querySelector('.pstrip')) h.insertAdjacentHTML('afterend', strip(ids)); } catch (e) { } };
  const crit0 = V.critters;
  if (crit0) V.critters = async main => { await crit0(main); const h = main.querySelector('.view h1'); if (h && !main.querySelector('.pstrip')) h.insertAdjacentHTML('afterend', '<div class="pstrip">' + '<span class="pst"><img class="pxp sm" alt="" src="' + spriteUrl(PX().spec(meId()), 'F', 0) + '"><span class="xs">Trainer: you</span></span></div>'); };
  const play0 = V.play;
  V.play = async main => { await play0(main); const t = main.querySelector('.gtiles'); if (t) { t.insertAdjacentHTML('afterbegin', '<div class="gtile saga"><img alt="" src="img/px/rb-flameking.webp"><div style="flex:1;min-width:0"><b>Shardbound Saga</b> <span class="pill">NEW</span><div class="xs mut">A full pixel RPG: create your hero, recruit a party, timed battles, XP and levels, four regions and four bosses. Your avatar is the hero.</div><div class="row wrap" style="margin-top:8px"><button class="btn s" data-saga>Play</button></div></div></div>'); t.querySelector('[data-saga]').onclick = () => IC.go('saga'); } };
  V.saga = main => IC.saga.view(main);

  // ---------------- rich DMs ----------------
  const EMO = ['❤️', '😂', '👍', '🔥', '😮', '🙏'], STK = ['cindercrab', 'driftbell', 'thornhog', 'voltmoth', 'cragdillo', 'duskowl', 'frostail', 'mosshell', 'zaphog', 'magmander', 'lilypad', 'moonpaw', 'pebblepup', 'breezling', 'shroombun', 'coralfin', 'sparkbug', 'nimbaa'];
  const day = t => { const d = new Date(t), n = new Date(); if (d.toDateString() === n.toDateString()) return 'Today'; const y = new Date(n - 864e5); if (d.toDateString() === y.toDateString()) return 'Yesterday'; return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }); };
  const hm = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  let st = { peer: null, reply: null, q: '', sub: null };
  V.dm = async main => {
    const me = meId(), peer = IC.dmPeer; clearInterval(V._dmPoll); if (st.sub) { try { sb().removeChannel(st.sub); } catch (e) { } st.sub = null; }
    await X.loadExtras().catch(() => { });
    if (!peer || !IC.ui.mem(peer)) return dmList(main);
    if (st.peer !== peer) st = { peer, reply: null, q: '', sub: null };
    const u = IC.ui.mem(peer), reach = await IC.ext.canReach(peer).catch(() => false);
    main.innerHTML = '<div class="view dmv"><div class="dmh"><button class="btn g s" id="bk" aria-label="Back to messages">←</button>' + IC.ui.av(u) + '<div style="flex:1;min-width:0"><b class="ell">' + esc(u.name) + '</b><div class="xs mut" id="dms">@' + esc(u.handle) + '</div></div><button class="btn g s" id="dmq" aria-label="Search this chat">🔍</button><button class="btn g s" id="dmp">Profile</button></div><div class="dmsearch" id="dmsb" hidden><input type="search" id="dmqi" placeholder="Search this chat" aria-label="Search this chat"></div><div class="msgs dmm" id="ms" aria-live="polite"></div>' +
      (reach ? '<div class="dmreply" id="rp" hidden></div><div class="dmtray" id="tray" hidden></div><div class="send dmsend"><button class="btn g s" id="dmst" aria-label="Stickers and emoji">😊</button><label class="btn g s" aria-label="Send a photo">📷<input type="file" id="dmimg" accept="image/*" hidden></label><button class="btn g s" id="dmv" aria-label="Record a voice note">🎤</button><input type="text" id="ci" placeholder="Message ' + esc(u.name) + '" aria-label="Message" maxlength="2000" autocomplete="off"><button class="btn" id="cs">Send</button></div>' : '<div class="card intro sm">You are not connected with ' + esc(u.name) + ' yet. Ask a mutual ' + IC.fw().s + ' to introduce you from their profile.</div>') + '</div>';
    const $ = s => main.querySelector(s), ms = $('#ms');
    $('#bk').onclick = () => { IC.dmPeer = null; V.dm(main); }; $('#dmp').onclick = () => IC.ui.profile(peer);
    $('#dmq').onclick = () => { const b = $('#dmsb'); b.hidden = !b.hidden; if (!b.hidden) $('#dmqi').focus(); else { st.q = ''; draw(); } };
    $('#dmqi').oninput = e => { st.q = e.target.value.trim().toLowerCase(); draw(); };
    let data = { msgs: [] }, sig = '';
    async function draw(force) {
      data = await X.dms(peer).catch(e => (ui.toast(e.message), data)); const ns = JSON.stringify([data.msgs.map(m => [m.id, m.text, m.deleted, m.re.length, (m.re || []).map(r => r.emoji).join('')]), data.seen, data.typing > Date.now() - 6000, st.q]);
      const ti = $('#dms'); if (ti) ti.textContent = data.typing > Date.now() - 6000 ? 'typing…' : '@' + u.handle;
      if (ns === sig && !force) return; sig = ns;
      const atBottom = ms.scrollHeight - ms.scrollTop - ms.clientHeight < 80; let last = '', h = '';
      const list = data.msgs.filter(m => !st.q || (m.text || '').toLowerCase().includes(st.q));
      const lastMine = [...data.msgs].reverse().find(m => m.by === me);
      for (const m of list) {
        const d = day(m.at); if (d !== last) { h += '<div class="dday"><span>' + d + '</span></div>'; last = d; }
        const mine = m.by === me, rp = m.reply && data.msgs.find(x => x.id === m.reply);
        let body = m.deleted ? '<i class="mut">Message unsent</i>' : m.kind === 'image' ? '<img class="dmimg" alt="Photo" data-media="' + esc(m.media) + '">' + (m.text ? '<div>' + IC.ui.fmt(m.text) + '</div>' : '') : m.kind === 'voice' ? '<audio controls preload="none" data-media="' + esc(m.media) + '"></audio>' : m.kind === 'sticker' ? '<img class="dmstk" alt="Sticker" src="img/px/cr-' + esc((m.meta || {}).sticker) + '.webp">' : IC.ui.fmt(m.text);
        const reacts = {}; (m.re || []).forEach(r => reacts[r.emoji] = (reacts[r.emoji] || 0) + 1);
        h += '<div class="msg dmsg' + (mine ? ' me' : '') + '" data-id="' + esc(m.id) + '">' + (mine ? '' : IC.ui.av(u)) + '<div class="bub' + (m.kind === 'sticker' ? ' stk' : '') + '">' + (rp ? '<div class="rq">' + esc((rp.by === me ? 'You' : u.name) + ': ' + (rp.deleted ? 'unsent' : rp.text || '[' + rp.kind + ']').slice(0, 80)) + '</div>' : '') + body + '<div class="who">' + hm(m.at) + (m.edited ? ' · edited' : '') + '</div></div>' + (Object.keys(reacts).length ? '<div class="rx">' + Object.entries(reacts).map(([e, n]) => e + (n > 1 ? n : '')).join(' ') + '</div>' : '') + '</div>';
        if (lastMine && m.id === lastMine.id && data.seen >= m.at) h += '<div class="seen xs mut">Seen ' + hm(data.seen) + '</div>';
      }
      ms.innerHTML = h || '<div class="mut sm" style="text-align:center;margin-top:20px">' + (st.q ? 'No matches.' : 'Say hi 👋') + '</div>';
      ms.querySelectorAll('[data-media]').forEach(async el => el.src = await X.mediaUrl(el.dataset.media));
      ms.querySelectorAll('.dmimg').forEach(i => i.onclick = e => { e.stopPropagation(); ui.modal('<img alt="Photo" src="' + i.src + '" style="max-width:100%;border-radius:10px;margin-top:30px">'); });
      ms.querySelectorAll('.dmsg').forEach(b => b.onclick = () => actions(b.dataset.id));
      if (atBottom || force) ms.scrollTop = ms.scrollHeight;
      if (data.msgs.length) { const rd = JSON.parse(localStorage.getItem('ic.dmread.' + me) || '{}'); rd[peer] = Date.now(); localStorage.setItem('ic.dmread.' + me, JSON.stringify(rd)); }
    }
    function actions(id) {
      const m = data.msgs.find(x => x.id === id); if (!m || m.deleted) return; const mine = m.by === me;
      ui.modal('<h2>Message</h2><div class="row wrap rxpick">' + EMO.map(e => '<button class="btn g" data-e="' + e + '" aria-label="React ' + e + '">' + e + '</button>').join('') + '<button class="btn g s" data-e="" aria-label="Remove reaction">Clear</button></div><div class="list" style="margin-top:10px"><button class="it tap" data-a="reply">↩ Reply</button>' + (m.text ? '<button class="it tap" data-a="copy">⧉ Copy text</button>' : '') + (mine && m.kind === 'text' && Date.now() - m.at < 9e5 ? '<button class="it tap" data-a="edit">✎ Edit</button>' : '') + (mine ? '<button class="it tap" data-a="unsend">⌫ Unsend</button>' : '') + '</div>', (md, close) => {
        md.querySelectorAll('[data-e]').forEach(b => b.onclick = async () => { try { await X.react(id, b.dataset.e); snd('ok'); } catch (e) { ui.toast(e.message); } close(); draw(true); });
        md.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => { const a = b.dataset.a; close(); try {
          if (a === 'reply') { st.reply = id; showReply(); $('#ci') && $('#ci').focus(); }
          if (a === 'copy') { await navigator.clipboard.writeText(m.text).catch(() => { }); ui.toast('Copied.'); }
          if (a === 'edit') { const t = await IC.ui.prompt('Edit message', 'Message', m.text); if (t) { await X.edit(id, t); draw(true); } }
          if (a === 'unsend') { if (confirm('Unsend this message for everyone?')) { await X.unsend(id); draw(true); } }
        } catch (e) { ui.toast(e.message); } });
      });
    }
    function showReply() { const r = $('#rp'); if (!r) return; const m = st.reply && data.msgs.find(x => x.id === st.reply); r.hidden = !m; if (m) { r.innerHTML = '<span class="xs" style="flex:1;min-width:0" class="ell">Replying to ' + esc(m.by === me ? 'yourself' : u.name) + ': ' + esc((m.text || '[' + m.kind + ']').slice(0, 60)) + '</span><button class="x sx" aria-label="Cancel reply">✕</button>'; r.querySelector('.x').onclick = () => { st.reply = null; showReply(); }; } }
    async function send(o) { try { await X.send(peer, Object.assign({ reply: st.reply }, o)); st.reply = null; showReply(); snd('ok'); await draw(true); } catch (e) { const c0 = $('#ci'); if (o && o.text && c0 && !c0.value) c0.value = o.text; ui.toast(e.message); } }
    const ci = $('#ci');
    if (ci) {
      let lastT = 0; ci.oninput = () => { if (Date.now() - lastT > 3000) { lastT = Date.now(); X.mark(peer, true).catch(() => { }); } };
      const go = () => { const v = ci.value.trim(); if (!v) return; ci.value = ''; send({ text: v }); }; $('#cs').onclick = go; ci.onkeydown = e => { if (e.key === 'Enter') go(); };
      $('#dmst').onclick = () => { const t = $('#tray'); t.hidden = !t.hidden; if (!t.hidden) { t.innerHTML = '<div class="row wrap">' + ['😀', '😂', '😍', '😎', '🥳', '😢', '😡', '👍', '🙏', '🔥', '💯', '🎮', '✝️', '🇺🇸', '❤️', '🎉'].map(e => '<button class="btn g s" data-em="' + e + '">' + e + '</button>').join('') + '</div><div class="row wrap">' + STK.map(s => '<button class="stkb" data-stk="' + s + '" aria-label="Sticker ' + s + '"><img alt="" src="img/px/cr-' + s + '.webp"></button>').join('') + '</div>'; t.querySelectorAll('[data-em]').forEach(b => b.onclick = () => { ci.value += b.dataset.em; ci.focus(); }); t.querySelectorAll('[data-stk]').forEach(b => b.onclick = () => { t.hidden = true; send({ kind: 'sticker', meta: { sticker: b.dataset.stk } }); }); } };
      $('#dmimg').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const r = await IC.photos.compress(f, 1600, .85); const p = await X.upload(peer, r.blob); await send({ kind: 'image', media: p, text: ci.value.trim() }); ci.value = ''; } catch (er) { ui.toast(er.message); } e.target.value = ''; };
      let rec = null; $('#dmv').onclick = async () => {
        if (rec) { rec.stop(); return; }
        if (!navigator.mediaDevices || !window.MediaRecorder) return ui.toast('Voice notes are not supported in this browser.');
        try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }), ch = []; rec = new MediaRecorder(s); rec.ondataavailable = e => ch.push(e.data); rec.onstop = async () => { s.getTracks().forEach(t => t.stop()); $('#dmv').textContent = '🎤'; const b = new Blob(ch, { type: rec.mimeType || 'audio/webm' }); rec = null; if (b.size < 800) return; try { await send({ kind: 'voice', media: await X.upload(peer, b) }); } catch (er) { ui.toast(er.message); } }; rec.start(); $('#dmv').textContent = '⏹'; ui.toast('Recording… tap ⏹ to send (max 60 s).'); setTimeout(() => rec && rec.stop(), 60000); } catch (er) { ui.toast('Microphone permission is needed.'); }
      };
    }
    await draw(true); X.mark(peer, false).catch(() => { });
    if (SB && await X.ready()) { try { st.sub = sb().channel('dm-' + X.pairKey(peer)).on('postgres_changes', { event: '*', schema: 'public', table: 'dms' }, () => draw()).on('postgres_changes', { event: '*', schema: 'public', table: 'dm_state' }, () => draw()).subscribe(); } catch (e) { } }
    V._dmPoll = setInterval(async () => { if (window.__icCur !== 'dm' || IC.dmPeer !== peer || !document.body.contains(ms)) { clearInterval(V._dmPoll); if (st.sub) { try { sb().removeChannel(st.sub); } catch (e) { } st.sub = null; } return; } await draw(); if (data.msgs.length && document.visibilityState === 'visible') X.mark(peer, false).catch(() => { }); }, D.mode === 'demo' ? 2500 : 4000);
  };
  async function dmList(main) {
    const me = meId(), th = await X.threads().catch(() => []), rd = JSON.parse(localStorage.getItem('ic.dmread.' + me) || '{}'), pins = load('pins', []);
    const arr = th.slice().sort((a, b) => (pins.includes(b.peer) - pins.includes(a.peer)) || b.last.at - a.last.at);
    const reach = []; for (const m of IC.ui.members.filter(m => m.status === 'approved' && m.id !== me)) if (await IC.ext.canReach(m.id).catch(() => false)) reach.push(m);
    main.innerHTML = '<div class="view"><div class="row"><button class="btn g s" id="bk">← Chat Room</button><span class="sp"></span></div><h1 style="margin-top:10px">Messages</h1><div class="sm mut">All connected. Private one-to-one chats with photos, voice notes, stickers, replies and reactions.</div>' +
      '<input type="search" id="dmf" placeholder="Search people and messages" aria-label="Search messages" style="margin:10px 0">' +
      (reach.length ? '<div class="dmquick">' + reach.map(m => '<button class="dmq" data-p="' + esc(m.id) + '">' + IC.ui.av(m) + '<span class="xs ell">' + esc(m.name) + '</span></button>').join('') + '</div>' : '') +
      '<div class="card"><div class="list" id="dml">' + (arr.map(t => { const u = IC.ui.mem(t.peer) || { name: '?' }, un = t.last.by !== me && t.last.at > (rd[t.peer] || 0), pin = pins.includes(t.peer); return '<div class="it tap dmrow" data-p="' + esc(t.peer) + '" data-s="' + esc((u.name + ' ' + (t.last.text || '')).toLowerCase()) + '">' + IC.ui.av(u) + '<div style="flex:1;min-width:0"><b>' + (pin ? '📌 ' : '') + esc(u.name) + '</b><div class="xs mut ell' + (un ? ' unr' : '') + '">' + (t.last.by === me ? 'You: ' : '') + esc(t.last.deleted ? 'Message unsent' : t.last.text || '[' + (t.last.kind || 'attachment') + ']') + '</div></div>' + (un ? '<span class="pill">NEW</span>' : '') + '<span class="xs mut">' + IC.ui.ago(t.last.at) + '</span><button class="btn g s" data-pin="' + esc(t.peer) + '" aria-label="' + (pin ? 'Unpin' : 'Pin') + ' chat">' + (pin ? 'Unpin' : 'Pin') + '</button></div>'; }).join('') || '<div class="mut sm">No messages yet. Tap someone above to start.</div>') + '</div></div>' + IC.ui.footer() + '</div>';
    main.querySelector('#bk').onclick = () => IC.go('chat');
    main.querySelectorAll('[data-p]').forEach(r => r.onclick = e => { if (e.target.closest('[data-pin]')) return; IC.dmPeer = r.dataset.p; V.dm(main); });
    main.querySelectorAll('[data-pin]').forEach(b => b.onclick = e => { e.stopPropagation(); let p = load('pins', []); p = p.includes(b.dataset.pin) ? p.filter(x => x !== b.dataset.pin) : [b.dataset.pin].concat(p); save('pins', p); dmList(main); });
    main.querySelector('#dmf').oninput = e => { const q = e.target.value.trim().toLowerCase(); main.querySelectorAll('.dmrow').forEach(r => r.hidden = q && !r.dataset.s.includes(q)); main.querySelectorAll('.dmq').forEach(r => r.hidden = q && !r.textContent.toLowerCase().includes(q)); };
  }
  // load extras once members are known
  const r0 = setInterval(() => { if (IC.ui.me) { clearInterval(r0); X.loadExtras().then(() => { const pb = document.querySelector('#pb'); if (pb) pb.innerHTML = IC.ui.av(IC.ui.me); }).catch(() => { }); } }, 500);
})();
