// Town hub + player cards. Members appear as their pixel avatars inside a pixel-art town set in the active theme's scene.
// Names come from the member list the server already masks (cover names). Avatars and records of people you are not connected to
// are never fetched (row-level security); the town shows a generic cover look for them instead.
(function () {
  const IC = window.IC = window.IC || {}, ui = new Proxy({}, { get: (_, k) => IC.ui[k] });
  const esc = s => ui.esc(s);
  const hash = s => { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return h; };
  // ---------- pixel props (not characters): small scenery sprites painted on a 24x24 grid ----------
  const COL = { wood: '#8a5a2b', wood2: '#5e3b1b', metal: '#8d97a3', metal2: '#566070', dark: '#241d2e', leaf: '#3f9a4d', leaf2: '#2b6b36', fire: '#ff8a2b', fire2: '#ffd23a', white: '#ececf2', red: '#d9473f', blue: '#3b78d8', stone: '#a9a39a', stone2: '#7b756d', water: '#58b7e8' };
  const PROPS = {
    bench: (R, a) => { R(3, 12, 18, 3, COL.wood); R(3, 8, 18, 3, COL.wood2); R(4, 15, 2, 5, COL.dark); R(18, 15, 2, 5, COL.dark); },
    lamp: (R, a) => { R(11, 8, 2, 13, COL.metal2); R(8, 3, 8, 5, a); R(9, 4, 6, 3, '#fff7c8'); R(8, 21, 8, 2, COL.dark); },
    tree: (R, a) => { R(11, 13, 3, 9, COL.wood2); R(5, 4, 14, 6, COL.leaf); R(3, 8, 18, 6, COL.leaf); R(7, 2, 10, 4, COL.leaf2); R(6, 10, 4, 3, COL.leaf2); },
    tent: (R, a) => { for (let i = 0; i < 10; i++) R(12 - i - 1, 5 + i, (i + 1) * 2, 1, i % 3 ? a : COL.red); R(10, 15, 4, 6, COL.dark); },
    campfire: (R, a) => { R(5, 19, 14, 3, COL.wood2); R(8, 17, 8, 3, COL.wood); R(9, 11, 6, 7, COL.fire); R(10, 8, 4, 6, COL.fire2); R(11, 5, 2, 5, COL.fire2); },
    table: (R, a) => { R(3, 11, 18, 3, COL.wood); R(5, 14, 2, 7, COL.wood2); R(17, 14, 2, 7, COL.wood2); R(8, 8, 3, 3, COL.white); R(9, 7, 1, 1, a); R(14, 8, 3, 3, a); },
    cabinet: (R, a) => { R(6, 2, 12, 20, COL.dark); R(7, 3, 10, 8, a); R(8, 4, 8, 6, '#0b2a3a'); R(9, 5, 2, 2, COL.fire2); R(7, 13, 10, 3, COL.metal2); R(9, 14, 2, 1, COL.red); R(13, 14, 2, 1, COL.blue); R(6, 22, 12, 1, COL.metal); },
    scope: (R, a) => { R(11, 12, 2, 9, COL.metal2); R(7, 20, 10, 2, COL.dark); for (let i = 0; i < 8; i++) R(6 + i, 11 - i, 4, 3, i % 2 ? COL.metal : COL.metal2); R(14, 3, 3, 3, a); },
    terminal: (R, a) => { R(4, 3, 16, 12, COL.dark); R(5, 4, 14, 10, '#06140e'); R(6, 6, 7, 1, a); R(6, 8, 10, 1, a); R(6, 10, 5, 1, a); R(9, 15, 6, 3, COL.metal2); R(5, 18, 14, 3, COL.metal); },
    stall: (R, a) => { for (let i = 0; i < 6; i++) R(3 + i * 3, 3, 3, 4, i % 2 ? COL.white : a); R(4, 7, 2, 14, COL.wood2); R(18, 7, 2, 14, COL.wood2); R(3, 13, 18, 3, COL.wood); R(6, 10, 3, 3, COL.fire2); R(11, 10, 3, 3, COL.red); },
    crate: (R, a) => { R(3, 11, 11, 10, COL.wood); R(4, 12, 9, 8, COL.wood2); R(4, 15, 9, 1, COL.wood); R(12, 5, 9, 9, COL.wood); R(13, 6, 7, 7, COL.wood2); R(15, 9, 3, 1, a); },
    sign: (R, a) => { R(11, 10, 2, 12, COL.wood2); R(3, 3, 18, 7, COL.wood); R(4, 4, 16, 5, a); R(6, 6, 12, 1, COL.dark); },
    pad: (R, a) => { R(2, 17, 20, 4, COL.metal2); R(3, 16, 18, 2, COL.metal); R(8, 12, 8, 5, a); R(10, 8, 4, 5, COL.white); R(11, 5, 2, 4, COL.red); },
    fountain: (R, a) => { R(3, 17, 18, 4, COL.stone); R(5, 15, 14, 3, COL.stone2); R(6, 16, 12, 2, COL.water); R(11, 7, 2, 9, COL.stone); R(9, 5, 6, 2, COL.water); R(7, 8, 2, 4, COL.water); R(15, 8, 2, 4, COL.water); },
    car: (R, a) => { R(2, 12, 20, 6, a); R(6, 7, 12, 6, a); R(8, 8, 3, 4, '#bfe8ff'); R(13, 8, 3, 4, '#bfe8ff'); R(5, 17, 4, 4, COL.dark); R(15, 17, 4, 4, COL.dark); R(2, 13, 2, 2, COL.fire2); }
  };
  const propCache = {};
  function propUrl(kind, acc) {
    const k = kind + acc; if (propCache[k]) return propCache[k];
    const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d');
    const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    (PROPS[kind] || PROPS.bench)(R, acc);
    return propCache[k] = c.toDataURL('image/png');
  }
  // ---------- one town per theme: districts, props and what people are doing there ----------
  const TOWNS = {
    galaxy: { name: 'Starport', d: [['Landing pad', 'pad', ['waiting for a shuttle', 'checking the fuel gauge', 'waving off a ship']], ['Observatory', 'scope', ['mapping constellations', 'polishing the lens', 'stargazing']], ['Zero-G café', 'table', ['sipping stardust coffee', 'trading space stories', 'sketching nebulae']], ['Dome garden', 'tree', ['watering moss', 'napping under glass', 'picking glow-berries']]] },
    cyberpunk: { name: 'Neon Alley', d: [['Noodle stall', 'stall', ['slurping noodles', 'haggling over broth', 'waiting out the rain']], ['Data kiosk', 'terminal', ['jacking into the grid', 'cracking a lock', 'scrolling the feed']], ['Parts market', 'crate', ['bartering chips', 'soldering a deck', 'counting credits']], ['Back lane', 'lamp', ['dodging drones', 'watching the rain', 'meeting a contact']]] },
    sky: { name: 'Sky Harbor', d: [['Kite hill', 'tree', ['flying a kite', 'cloud-watching', 'napping in the grass']], ['Bakery', 'stall', ['baking bread', 'sampling pastries', 'chatting over tea']], ['Lookout', 'scope', ['spotting airships', 'sketching the skyline', 'counting birds']], ['Dock bench', 'bench', ['reading a book', 'feeding the gulls', 'waiting for a flight']]] },
    conspiracy: { name: 'Dead Drop Plaza', d: [['Diner', 'table', ['comparing notes', 'stirring cold coffee', 'whispering']], ['Phone booth', 'sign', ['checking the dial', 'taking a call', 'looking over a shoulder']], ['Archive', 'crate', ['filing clippings', 'pinning red string', 'shredding a memo']], ['Park bench', 'bench', ['reading a newspaper', 'watching the street', 'feeding pigeons']]] },
    vr: { name: 'Grid Lobby', d: [['Portal pad', 'pad', ['queueing for a world', 'calibrating', 'loading in']], ['Skin shop', 'stall', ['trying on skins', 'trading cosmetics', 'window shopping']], ['Terminal', 'terminal', ['tweaking settings', 'checking the leaderboard', 'patching a bug']], ['Lounge', 'bench', ['chilling between runs', 'swapping tips', 'resting']]] },
    dropzone: { name: 'Forward Base', d: [['Supply crates', 'crate', ['counting rations', 'packing a rucksack', 'checking ammo tins']], ['Radio tent', 'tent', ['tuning the radio', 'writing a report', 'brewing coffee']], ['Fire pit', 'campfire', ['warming hands', 'sharpening gear', 'sharing stories']], ['Lookout post', 'scope', ['scanning the ridge', 'standing watch', 'logging the weather']]] },
    arcade: { name: 'Arcade Strip', d: [['Cabinets', 'cabinet', ['chasing a high score', 'button mashing', 'feeding in quarters']], ['Prize counter', 'stall', ['trading tickets', 'eyeing the big prize', 'counting tokens']], ['Snack bar', 'table', ['sharing nachos', 'sipping a slushie', 'planning a rematch']], ['Waiting bench', 'bench', ['waiting for a cabinet', 'cheering a friend', 'resting thumbs']]] },
    y2k: { name: 'Mall Plaza', d: [['Fountain', 'fountain', ['tossing coins', 'people-watching', 'chatting']], ['Music store', 'stall', ['burning a mix CD', 'browsing posters', 'trying headphones']], ['Food court', 'table', ['splitting fries', 'slurping a smoothie', 'trading gossip']], ['Net café', 'terminal', ['chatting on messenger', 'updating a profile', 'waiting for dial-up']]] },
    wildroutes: { name: 'Trailhead', d: [['Campfire', 'campfire', ['roasting marshmallows', 'swapping trail stories', 'warming up']], ['Tents', 'tent', ['packing up camp', 'mending a boot', 'napping']], ['Trail sign', 'sign', ['reading the trail map', 'planning a route', 'filling a canteen']], ['Creek tree', 'tree', ['skipping stones', 'fishing', 'bird-watching']]] },
    drivein: { name: 'Drive-In Lot', d: [['Screen', 'sign', ['catching the picture', 'sharing a blanket', 'quoting the movie']], ['Snack shack', 'stall', ['ordering popcorn', 'refilling soda', 'queueing for candy']], ['Car row', 'car', ['tinkering under the hood', 'tuning the radio', 'polishing chrome']], ['Picnic spot', 'table', ['sharing a thermos', 'watching fireflies', 'playing cards']]] }
  };
  const theme = () => document.body.dataset.theme || 'galaxy';
  const accent = () => { const t = (IC.scene.THEMES || []).find(x => x.id === theme()); return t ? t.acc : '#f2c14e'; };
  const slotOf = () => Math.floor(Date.now() / (15 * 60 * 1000)); // people move on every 15 minutes
  const spotFor = (id, n, slot) => hash(id + ':' + slot) % n;
  // ---------- the town scene ----------
  function scene(el, members) {
    const T = TOWNS[theme()] || TOWNS.galaxy, acc = accent(), slot = slotOf(), me = ui.me && ui.me.id;
    const by = T.d.map(() => []);
    members.forEach(m => by[spotFor(m.id, T.d.length, slot)].push(m));
    const folk = (m, i, d) => { const acts = d[2], act = acts[hash(m.id + ':a:' + slot) % acts.length], spec = IC.pix.spec(m.id), nm = m.id === me ? 'You' : m.name;
      return '<button class="tp" data-pc="' + esc(m.id) + '" style="--d:' + (hash(m.id) % 7) * 0.23 + 's" aria-label="Open player card: ' + esc(nm) + ', ' + esc(act) + '"><img class="pxav tpa' + (m.cover && m.id !== me ? ' cov' : '') + '" alt="" src="' + IC.pix.url(spec) + '"><span class="tpn">' + esc(nm) + '</span><span class="tpt">' + esc(act) + '</span></button>'; };
    el.innerHTML = '<div class="town" data-theme-town="' + theme() + '" style="background-image:linear-gradient(rgba(6,5,12,.35),rgba(6,5,12,.72)),url(img/' + theme() + '.webp)">' +
      '<div class="tname">' + esc(T.name) + '</div><div class="dists">' + T.d.map((d, k) => '<section class="dist" aria-label="' + esc(d[0]) + '"><div class="dhead"><img class="pxav prop" alt="" src="' + propUrl(d[1], acc) + '"><span class="dt">' + esc(d[0]) + '</span></div><div class="folk">' + (by[k].map(m => folk(m, 0, d)).join('') || '<span class="quiet">Quiet right now</span>') + '</div></section>').join('') + '</div><div class="tground" aria-hidden="true"></div></div>';
    el.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => card(b.dataset.pc));
    clearInterval(el._t); el._slot = slot;
    el._t = setInterval(() => { if (!el.isConnected) return clearInterval(el._t); if (slotOf() !== el._slot || theme() !== el.firstChild.dataset.themeTown) scene(el, (ui.members || []).filter(m => m.status === 'approved')); }, 20000);
  }
  // ---------- player card ----------
  const GK = { kingsfall: 'Kingsfall', depth: 'Depth Charge', crawl: 'Lantern Crawl', critter: 'Kindred Clash' };
  async function card(id) {
    const m = ui.mem(id); if (!m) return; const me = ui.me.id, self = id === me;
    const [rows, reach] = await Promise.all([IC.pix.stats().catch(() => []), self ? true : IC.ext.canMessage(id).catch(() => false)]);
    const st = rows.filter(r => r.member === id), tot = st.reduce((a, r) => a + r.played, 0), w = st.reduce((a, r) => a + r.wins, 0);
    const sp = IC.pix.spec(id), cover = m.cover && !self;
    ui.modal('<div class="row" style="padding-right:40px;gap:14px;align-items:flex-start"><img class="pxav xl" alt="' + (reach ? 'Pixel avatar of ' + esc(m.name) : 'Cover look') + '" src="' + IC.pix.url(sp) + '"><div style="min-width:0"><h2 style="margin:0">' + esc(self ? m.name + ' (you)' : m.name) + '</h2><div class="mut sm">@' + esc(m.handle) + (m.role === 'admin' ? ' · <span style="color:var(--acc)">Admin</span>' : '') + '</div>' +
      (cover ? '<div class="xs mut" style="margin-top:6px">🕶 Cover name and cover look. Real details show once you are ' + esc(IC.fw().p) + '.</div>' : '') + '</div></div>' +
      '<div class="card" style="margin-top:12px"><b>Game record</b> <span class="xs mut">' + (st.length ? tot + ' played · ' + w + ' wins' : '') + '</span>' +
      (st.length ? st.map(r => '<div class="row xs"><span style="flex:1">' + GK[r.game] + '</span><span>' + (r.game === 'crawl' ? 'floor ' + r.best : r.wins + 'W ' + r.losses + 'L' + (r.draws ? ' ' + r.draws + 'D' : '')) + '</span></div>').join('') : '<div class="xs mut">' + (reach ? 'No finished games yet.' : 'Records are shared once you are connected.') + '</div>') + '</div>' +
      '<div class="row wrap" style="margin-top:12px"><button class="btn" id="pcv">View profile</button>' + (!self ? '<button class="btn g" id="pcm">Message</button>' : '') + (self ? '<button class="btn g" id="pce">Edit my avatar</button>' : '') + '</div>', (md, close) => {
      md.querySelector('#pcv').onclick = () => { close(); ui.profile(id); };
      const pm = md.querySelector('#pcm'); if (pm) pm.onclick = () => { close(); IC.dmPeer = id; IC.go('dm'); };
      const e = md.querySelector('#pce'); if (e) e.onclick = () => { close(); IC.pix.ok ? IC.pix.editor() : ui.toast('Pixel avatars switch on after a database update.'); };
    });
  }
  IC.town = { scene, card, TOWNS, propUrl };
})();
