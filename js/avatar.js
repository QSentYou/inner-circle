// Pixel mini avatars: an original 20x20 pixel character per member, the same on every theme.
// Items unlock from game stats (checked again on the server in avatar_save).
(function () {
  const IC = window.IC = window.IC || {}, D = () => IC.data, LS = 'ic.v1.';
  const SKIN = ['#f6d3b3', '#e8b48a', '#c98d5f', '#a26a42', '#7a4a2a', '#4f2f1b'];
  const HAIRC = ['#1d1a1a', '#5a3a22', '#a8642c', '#e3c16f', '#d9d9d9', '#c43b3b', '#3b7bd9', '#9b4fd1'];
  const SHIRT = ['#3b6fd9', '#d94848', '#3ba55d', '#e0a526', '#8a4fd1', '#2b2b2b', '#e8e8e8', '#e06aa6'];
  const HAIR = ['short', 'long', 'spiky', 'bun', 'mohawk', 'bald'];
  const ITEMS = { none: 'Nothing', wrench: 'Wrench', crowbar: 'Crowbar', lantern: 'Lantern', emberblade: 'Emberblade', rookshield: 'Rook Shield', harpoon: 'Harpoon', voltblaster: 'Volt Blaster', thornsword: 'Thorn Sword' };
  const HATS = { none: 'No hat', cap: 'Cap', beanie: 'Beanie', band: 'Headband', crown: 'Kingfall Crown' };
  const EXTRAS = { none: 'Nothing', goldchain: 'Gold Chain', wings: 'Bramble Wings' };
  const HOW = { crowbar: 'Reach floor 2 in Lantern Crawl', lantern: 'Reach floor 4 in Lantern Crawl', emberblade: 'Reach floor 6 in Lantern Crawl', rookshield: 'Win 1 game of Kingsfall', crown: 'Win 3 games of Kingsfall', harpoon: 'Win 1 game of Depth Charge', voltblaster: 'Win 3 games of Depth Charge', thornsword: 'Win 1 Bramble League duel', wings: 'Win 3 Bramble League duels', goldchain: 'Finish 10 games of anything' };
  const FREE = ['none', 'wrench', 'cap', 'beanie', 'band'];
  const DEF = { skin: 1, hair: 'short', hc: 1, shirt: 0, item: 'none', hat: 'none', extra: 'none' };
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const auto = id => { const h = hash(id); return Object.assign({}, DEF, { skin: h % 6, hair: HAIR[(h >> 3) % 5], hc: (h >> 6) % 8, shirt: (h >> 9) % 8 }); };
  function grid(sp) {
    const W = 20, g = Array.from({ length: W }, () => Array(W).fill(null)), R = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < W && j < W) g[j][i] = c; }, P = (x, y, c) => R(x, y, 1, 1, c);
    const sk = SKIN[sp.skin] || SKIN[1], hc = HAIRC[sp.hc] || HAIRC[0], sh = SHIRT[sp.shirt] || SHIRT[0], dk = '#2a2230';
    if (sp.extra === 'wings') { R(3, 8, 3, 4, '#bff0d4'); R(2, 9, 1, 3, '#8fd9b0'); R(14, 8, 3, 4, '#bff0d4'); R(17, 9, 1, 3, '#8fd9b0'); }
    if (sp.hair === 'long') R(6, 3, 8, 8, hc);
    R(7, 3, 6, 6, sk); P(8, 6, dk); P(11, 6, dk); P(9, 8, '#c0705a'); P(10, 8, '#c0705a');
    R(7, 9, 6, 5, sh); R(6, 9, 1, 3, sh); R(13, 9, 1, 3, sh); P(6, 12, sk); P(13, 12, sk);
    R(8, 14, 2, 3, '#3a3f58'); R(10, 14, 2, 3, '#3a3f58'); R(7, 17, 3, 1, dk); R(10, 17, 3, 1, dk);
    if (sp.extra === 'goldchain') { R(8, 9, 4, 1, '#f2c84b'); P(10, 10, '#f2c84b'); }
    const hr = sp.hair;
    if (hr === 'short' || hr === 'long' || hr === 'bun') { R(7, 2, 6, 2, hc); P(7, 4, hc); P(12, 4, hc); }
    if (hr === 'bun') R(9, 0, 2, 2, hc);
    if (hr === 'spiky') { R(7, 2, 6, 2, hc); P(7, 1, hc); P(9, 1, hc); P(11, 1, hc); P(8, 0, hc); P(12, 1, hc); P(7, 4, hc); }
    if (hr === 'mohawk') R(9, 0, 2, 4, hc);
    if (sp.hat === 'cap') { R(7, 1, 6, 3, '#d94848'); R(13, 3, 2, 1, '#a33030'); P(9, 1, '#ffffff'); }
    if (sp.hat === 'beanie') { R(7, 1, 6, 3, '#3a8f7a'); R(7, 3, 6, 1, '#2d6e5e'); P(9, 0, '#e8e8e8'); P(10, 0, '#e8e8e8'); }
    if (sp.hat === 'band') { R(7, 4, 6, 1, '#e8433a'); P(6, 5, '#e8433a'); }
    if (sp.hat === 'crown') { R(7, 1, 6, 2, '#f2c84b'); P(7, 0, '#f2c84b'); P(9, 0, '#f2c84b'); P(10, 0, '#f2c84b'); P(12, 0, '#f2c84b'); P(9, 1, '#d63a6a'); P(11, 1, '#3aa0d6'); }
    const it = sp.item;
    if (it === 'wrench') { R(14, 8, 1, 5, '#9aa3ad'); R(13, 7, 3, 1, '#9aa3ad'); P(14, 7, null); }
    if (it === 'crowbar') { R(14, 6, 1, 8, '#b33a3a'); P(15, 6, '#b33a3a'); P(15, 13, '#b33a3a'); }
    if (it === 'lantern') { R(14, 12, 3, 3, '#ffd460'); P(15, 13, '#fff6c4'); P(15, 11, '#555'); }
    if (it === 'emberblade') { R(14, 3, 1, 8, '#ff8a3d'); P(15, 4, '#ffd460'); P(15, 7, '#ffd460'); R(13, 11, 3, 1, '#6b4a2a'); P(14, 12, '#6b4a2a'); }
    if (it === 'thornsword') { R(14, 3, 1, 8, '#4fbf6a'); P(13, 5, '#2f8a45'); P(15, 7, '#2f8a45'); P(13, 9, '#2f8a45'); R(13, 11, 3, 1, '#6b4a2a'); P(14, 12, '#6b4a2a'); }
    if (it === 'harpoon') { R(15, 2, 1, 16, '#8a6a42'); P(14, 2, '#cfd6dc'); P(16, 2, '#cfd6dc'); P(15, 1, '#cfd6dc'); }
    if (it === 'voltblaster') { R(13, 11, 5, 2, '#5a6578'); P(18, 11, '#5ad1ff'); P(14, 13, '#5a6578'); P(16, 10, '#5ad1ff'); }
    if (it === 'rookshield') { R(2, 9, 4, 5, '#9aa3ad'); R(3, 10, 2, 2, '#4a6fb3'); R(2, 8, 1, 1, '#9aa3ad'); R(5, 8, 1, 1, '#9aa3ad'); }
    if (IC.pixx) IC.pixx.mini(g, R, P, sp, { sk, hc, sh, dk });
    const o = g.map(r => r.slice());
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (!g[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (g[y + b] || [])[x + a])) o[y][x] = '#120e16';
    return o;
  }
  const cache = {};
  function url(sp) { if (IC.avhd) return IC.avhd.mini(sp);
    const k = JSON.stringify(sp); if (cache[k]) return cache[k];
    const c = document.createElement('canvas'); c.width = c.height = 40; const x = c.getContext('2d'), g = grid(sp);
    g.forEach((r, j) => r.forEach((v, i) => { if (v) { x.fillStyle = v; x.fillRect(i * 2, j * 2, 2, 2); } }));
    return cache[k] = c.toDataURL('image/png');
  }
  const sb = () => D().client();
  const PX = IC.pix = {
    map: {}, ok: false, SKIN, HAIRC, SHIRT, HAIR, ITEMS, HATS, EXTRAS, HOW, url, auto,
    get(id) { return PX.map[id] || null; },
    spec(id) { return PX.map[id] || auto(id); },
    img(id, cls) { const s = PX.map[id]; return s ? '<img class="pxav ' + (cls || '') + '" alt="" src="' + url(s) + '">' : ''; },
    async load() {
      if (D().mode === 'supabase') { try { const r = await sb().from('pixel_avatars').select('member,spec'); if (r.error) throw r.error; PX.ok = true; PX.map = {}; (r.data || []).forEach(x => PX.map[x.member] = x.spec); } catch (e) { PX.ok = false; } }
      else { PX.ok = true; let all = {}; try { all = JSON.parse(localStorage.getItem(LS + 'pix') || '{}'); } catch (e) { } PX.map = {}; const me = IC.ui && IC.ui.me && IC.ui.me.id; for (const id of Object.keys(all)) { if (id === me || (IC.ext && await IC.ext.canReach(id).catch(() => false))) PX.map[id] = all[id]; } }
      return PX.map;
    },
    async save(spec) {
      const s = { skin: +spec.skin | 0, hair: String(spec.hair), hc: +spec.hc | 0, shirt: +spec.shirt | 0, item: spec.item || 'none', hat: spec.hat || 'none', extra: spec.extra || 'none' };
      const me = IC.ui.me.id, un = await PX.unlocks();
      if (![s.item, s.hat, s.extra].every(x => un.includes(x))) throw new Error('That item is not unlocked yet.');
      if (D().mode === 'supabase') { const r = await sb().rpc('avatar_save', { p_spec: s }); if (r.error) throw new Error(r.error.message); }
      else { const m = JSON.parse(localStorage.getItem(LS + 'pix') || '{}'); m[me] = s; localStorage.setItem(LS + 'pix', JSON.stringify(m)); }
      PX.map[me] = s;
    },
    // stats rows: { member, game, played, wins, losses, draws, best }. Server copy is limited by RLS to people you are connected to.
    async stats() {
      if (D().mode === 'supabase') { const r = await sb().from('player_stats').select('*'); if (r.error) throw new Error(r.error.message); return r.data || []; }
      const out = {}, row = (m, k) => out[m + k] = out[m + k] || { member: m, game: k, played: 0, wins: 0, losses: 0, draws: 0, best: 0 };
      for (const g of (await IC.ext.games().catch(() => [])).filter(g => g.status === 'done')) for (const p of g.players) { const r = row(p, g.kind); r.played++; if (g.winner === p) r.wins++; else if (g.winner) r.losses++; else if (g.kind !== 'crawl') r.draws++; r.best = Math.max(r.best, (g.state && g.state.best) || 0); }
      return Object.values(out);
    },
    async unlocks() {
      const me = IC.ui.me.id;
      if (D().mode === 'supabase') { const r = await sb().rpc('avatar_unlocks', { p_member: me }); if (!r.error && r.data) return r.data; }
      const st = (await PX.stats().catch(() => [])).filter(r => r.member === me), g = k => st.find(r => r.game === k) || { wins: 0, best: 0 }, tot = st.reduce((a, r) => a + r.played, 0), u = FREE.slice();
      const add = (c, k) => c && u.push(k);
      add(g('crawl').best >= 2, 'crowbar'); add(g('crawl').best >= 4, 'lantern'); add(g('crawl').best >= 6, 'emberblade'); add(g('kingsfall').wins >= 1, 'rookshield'); add(g('kingsfall').wins >= 3, 'crown');
      add(g('depth').wins >= 1, 'harpoon'); add(g('depth').wins >= 3, 'voltblaster'); add(g('critter').wins >= 1, 'thornsword'); add(g('critter').wins >= 3, 'wings'); add(tot >= 10, 'goldchain');
      return u;
    },
    async editor() {
      const ui = IC.ui, me = ui.me.id, sp = Object.assign({}, PX.spec(me)), un = await PX.unlocks(), esc = ui.esc;
      const opt = (o, cur) => Object.entries(o).map(([k, v]) => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + (un.includes(k) ? '' : ' disabled') + '>' + esc(v) + (un.includes(k) ? '' : ' 🔒') + '</option>').join('');
      const sw = (arr, f) => '<div class="row wrap sw" data-f="' + f + '">' + arr.map((c, i) => '<button class="swc' + (sp[f] === i ? ' on' : '') + '" data-i="' + i + '" style="background:' + c + '" aria-label="' + f + ' ' + (i + 1) + '"></button>').join('') + '</div>';
      const locked = Object.keys(HOW).filter(k => !un.includes(k));
      ui.modal('<h2>Pixel avatar</h2><div class="row" style="gap:14px;align-items:flex-start"><img id="pxp" class="pxav xl" alt="Your pixel avatar preview" src="' + url(sp) + '"><div class="col" style="flex:1;min-width:0">' +
        '<label>Skin</label>' + sw(SKIN, 'skin') + '<label>Hair</label><select id="pxh">' + HAIR.map(h => '<option' + (h === sp.hair ? ' selected' : '') + '>' + h + '</option>').join('') + '</select>' + sw(HAIRC, 'hc') + '<label>Shirt</label>' + sw(SHIRT, 'shirt') + '</div></div>' +
        '<div class="row wrap" style="gap:10px;margin-top:8px"><div class="col" style="flex:1;min-width:120px"><label for="pxi">In hand</label><select id="pxi">' + opt(ITEMS, sp.item) + '</select></div><div class="col" style="flex:1;min-width:120px"><label for="pxt">Hat</label><select id="pxt">' + opt(HATS, sp.hat) + '</select></div><div class="col" style="flex:1;min-width:120px"><label for="pxe">Extra</label><select id="pxe">' + opt(EXTRAS, sp.extra) + '</select></div></div>' +
        (locked.length ? '<div class="xs mut" style="margin-top:8px"><b>Earn more in Game Night:</b> ' + locked.map(k => esc((ITEMS[k] || HATS[k] || EXTRAS[k])) + ' (' + esc(HOW[k]) + ')').join(' · ') + '</div>' : '<div class="xs mut" style="margin-top:8px">Everything unlocked. Legend.</div>') +
        '<div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn s" id="pxs">Save avatar</button></div>', (m, close) => {
      const prev = () => { m.querySelector('#pxp').src = url(sp); };
      m.querySelectorAll('.sw').forEach(w => w.onclick = e => { const b = e.target.closest('.swc'); if (!b) return; sp[w.dataset.f] = +b.dataset.i; w.querySelectorAll('.swc').forEach(x => x.classList.toggle('on', x === b)); prev(); });
      [['#pxh', 'hair'], ['#pxi', 'item'], ['#pxt', 'hat'], ['#pxe', 'extra']].forEach(([s, f]) => m.querySelector(s).onchange = e => { sp[f] = e.target.value; prev(); });
      m.querySelector('#pxs').onclick = async () => { try { await PX.save(sp); ui.toast('Avatar saved.'); IC.sound && IC.sound.play('ok'); close(); IC.go('me'); } catch (e) { ui.toast(e.message); } };
      });
    }
  };
})();
