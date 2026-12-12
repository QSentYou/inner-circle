// Game Night: Kingsfall (chess rules), Depth Charge (hidden fleets), Lantern Crawl (co-op tabletop adventure).
// Multiplayer games live in Supabase (async: leave and come back). Bot games stay on this device.
(function () {
  const ui = new Proxy({}, { get: (_, k) => IC.ui[k] }), X = () => IC.ext, snd = e => IC.sound && IC.sound.play(e);
  const esc = s => ui.esc(s), $ = (el, s) => el.querySelector(s);
  const G = IC.games = { cur: null };
  const KINDS = {
    kingsfall: { name: 'Kingsfall', ds: 'Classic chess rules. Crowns, castles and checkmate.', img: 'px/f-golem', max: 2, bot: true },
    depth: { name: 'Depth Charge', ds: 'Hide your fleet, hunt theirs. 10×10 waters.', img: 'px/h-hunter', max: 2, bot: true },
    crawl: { name: 'Lantern Crawl', ds: 'Co-op tabletop crawl. 1–4 players, six floors down.', img: 'px/f-wraith', max: 4, bot: false },
    critter: { name: 'Kindred Clash', ds: 'Raise original pixel creatures. Train, learn moves, duel.', img: 'px/cr-voltmoth', max: 2, bot: false }
  };
  G.KINDS = KINDS;
  const nm = id => id === 'bot' ? 'Bot' : ((ui.mem(id) || {}).name || 'Former member');
  // ---------- local bot games ----------
  const BK = 'ic.v1.x.bot';
  const BOT = { all: () => { try { return JSON.parse(localStorage.getItem(BK) || '{}'); } catch (e) { return {}; } }, get: id => BOT.all()[id] || null, put: g => { const a = BOT.all(); a[g.id] = g; localStorage.setItem(BK, JSON.stringify(a)); }, del: id => { const a = BOT.all(); delete a[id]; localStorage.setItem(BK, JSON.stringify(a)); } };
  G.BOT = BOT;

  // ---------- pixel sprites (chess) ----------
  const PIX = {
    P: ['............', '.....##.....', '....####....', '....####....', '.....##.....', '....####....', '.....##.....', '.....##.....', '....####....', '...######...', '..########..', '............'],
    R: ['............', '..##.##.##..', '..########..', '...######...', '...######...', '...######...', '...######...', '...######...', '..########..', '.##########.', '.##########.', '............'],
    N: ['............', '....##......', '...####.....', '..######....', '.###.####...', '.##..####...', '.....####...', '....#####...', '...######...', '..########..', '.##########.', '............'],
    B: ['............', '.....##.....', '....####....', '...##.###...', '...#.####...', '...######...', '....####....', '.....##.....', '....####....', '..########..', '.##########.', '............'],
    Q: ['..#..##..#..', '..##.##.##..', '..########..', '...######...', '....####....', '....####....', '...######...', '....####....', '...######...', '..########..', '.##########.', '............'],
    K: ['.....##.....', '....####....', '.....##.....', '...######...', '..########..', '...######...', '....####....', '....####....', '...######...', '..########..', '.##########.', '............']
  };
  const spriteCache = {};
  function sprite(ch) {
    if (spriteCache[ch]) return spriteCache[ch];
    const w = ch === ch.toUpperCase(), map = PIX[ch.toUpperCase()], S = 12, Z = 4;
    const c = document.createElement('canvas'); c.width = c.height = S * Z; const g = c.getContext('2d');
    const fill = w ? ['#fff4dc', '#e8cf9c', '#b8935a'] : ['#5b4a7a', '#3b2d55', '#221838'], line = w ? '#3a2a14' : '#0b0712';
    const on = (x, y) => y >= 0 && y < S && x >= 0 && x < S && map[y][x] === '#';
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      if (on(x, y)) { g.fillStyle = !on(x - 1, y) || !on(x, y - 1) ? fill[0] : !on(x + 1, y) || !on(x, y + 1) ? fill[2] : fill[1]; g.fillRect(x * Z, y * Z, Z, Z); }
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) { g.fillStyle = line; g.fillRect(x * Z, y * Z, Z, Z); }
    }
    return (spriteCache[ch] = c.toDataURL());
  }

  // ---------- Kingsfall: chess rules engine ----------
  const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]], KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]], BD = [[-1, -1], [-1, 1], [1, -1], [1, 1]], RD = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const isW = p => p >= 'A' && p <= 'Z', inb = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8, sqn = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));
  function attacked(b, sq, byW) {
    const r = sq >> 3, c = sq & 7, own = p => p !== '.' && isW(p) === byW;
    const pr = byW ? r + 1 : r - 1; for (const dc of [-1, 1]) if (inb(pr, c + dc) && b[pr * 8 + c + dc] === (byW ? 'P' : 'p')) return true;
    for (const [dr, dc] of KN) if (inb(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === (byW ? 'N' : 'n')) return true;
    for (const [dr, dc] of KG) if (inb(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === (byW ? 'K' : 'k')) return true;
    for (const [D, set] of [[BD, 'BQ'], [RD, 'RQ']]) for (const [dr, dc] of D) { let rr = r + dr, cc = c + dc; while (inb(rr, cc)) { const p = b[rr * 8 + cc]; if (p !== '.') { if (own(p) && set.includes(p.toUpperCase())) return true; break; } rr += dr; cc += dc; } }
    return false;
  }
  const CH = {
    start: () => ({ b: 'rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR', t: 'w', c: 'KQkq', ep: -1, mv: [], last: null }),
    gen(s) {
      const b = s.b, w = s.t === 'w', out = [], en = p => p !== '.' && isW(p) !== w;
      for (let i = 0; i < 64; i++) {
        const p = b[i]; if (p === '.' || isW(p) !== w) continue; const u = p.toUpperCase(), r = i >> 3, c = i & 7;
        if (u === 'P') {
          const d = w ? -1 : 1, r1 = r + d;
          if (inb(r1, c) && b[r1 * 8 + c] === '.') { out.push({ f: i, t: r1 * 8 + c }); if ((w ? r === 6 : r === 1) && b[(r1 + d) * 8 + c] === '.') out.push({ f: i, t: (r1 + d) * 8 + c }); }
          for (const dc of [-1, 1]) if (inb(r1, c + dc)) { const t = r1 * 8 + c + dc; if (en(b[t]) || t === s.ep) out.push({ f: i, t }); }
        } else if (u === 'N' || u === 'K') {
          for (const [dr, dc] of u === 'N' ? KN : KG) if (inb(r + dr, c + dc)) { const t = (r + dr) * 8 + c + dc; if (b[t] === '.' || en(b[t])) out.push({ f: i, t }); }
          if (u === 'K' && i === (w ? 60 : 4) && !attacked(b, i, !w)) {
            if (s.c.includes(w ? 'K' : 'k') && b[i + 1] === '.' && b[i + 2] === '.' && b[i + 3] === (w ? 'R' : 'r') && !attacked(b, i + 1, !w) && !attacked(b, i + 2, !w)) out.push({ f: i, t: i + 2 });
            if (s.c.includes(w ? 'Q' : 'q') && b[i - 1] === '.' && b[i - 2] === '.' && b[i - 3] === '.' && b[i - 4] === (w ? 'R' : 'r') && !attacked(b, i - 1, !w) && !attacked(b, i - 2, !w)) out.push({ f: i, t: i - 2 });
          }
        } else {
          for (const [dr, dc] of u === 'B' ? BD : u === 'R' ? RD : BD.concat(RD)) { let rr = r + dr, cc = c + dc; while (inb(rr, cc)) { const t = rr * 8 + cc; if (b[t] === '.') out.push({ f: i, t }); else { if (en(b[t])) out.push({ f: i, t }); break; } rr += dr; cc += dc; } }
        }
      }
      return out;
    },
    apply(s, m) {
      const b = s.b.split(''), p = b[m.f], u = p.toUpperCase(), w = isW(p); let c = s.c, ep = -1; const cap = b[m.t] !== '.' || (u === 'P' && m.t === s.ep);
      b[m.t] = p; b[m.f] = '.';
      if (u === 'P' && m.t === s.ep) b[m.t + (w ? 8 : -8)] = '.';
      if (u === 'P' && (m.t >> 3 === 0 || m.t >> 3 === 7)) b[m.t] = w ? 'Q' : 'q';
      if (u === 'P' && Math.abs(m.t - m.f) === 16) ep = (m.f + m.t) / 2;
      if (u === 'K') { c = c.replace(w ? /[KQ]/g : /[kq]/g, ''); if (m.t - m.f === 2) { b[m.f + 1] = b[m.f + 3]; b[m.f + 3] = '.'; } if (m.f - m.t === 2) { b[m.f - 1] = b[m.f - 4]; b[m.f - 4] = '.'; } }
      for (const [sq, k] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (m.f === sq || m.t === sq) c = c.replace(k, '');
      const note = (u === 'K' && Math.abs(m.t - m.f) === 2) ? (m.t > m.f ? 'O-O' : 'O-O-O') : (u === 'P' ? '' : u) + sqn(m.f) + (cap ? '×' : '–') + sqn(m.t);
      return { b: b.join(''), t: w ? 'b' : 'w', c, ep, mv: s.mv.concat(note).slice(-300), last: [m.f, m.t] };
    },
    legal(s) { return CH.gen(s).filter(m => { const n = CH.apply(s, m); return !attacked(n.b, n.b.indexOf(s.t === 'w' ? 'K' : 'k'), s.t !== 'w'); }); },
    inCheck: s => attacked(s.b, s.b.indexOf(s.t === 'w' ? 'K' : 'k'), s.t !== 'w'),
    // eval from white's view
    ev(b) { const V = { P: 100, N: 300, B: 320, R: 500, Q: 900, K: 0 }; let v = 0; for (let i = 0; i < 64; i++) { const p = b[i]; if (p === '.') continue; const r = i >> 3, c = i & 7, cen = 3.5 - Math.max(Math.abs(3.5 - r), Math.abs(3.5 - c)); const x = V[p.toUpperCase()] + (p.toUpperCase() === 'K' ? 0 : cen * 6) + (p === 'P' ? (6 - r) * 4 : p === 'p' ? (r - 1) * 4 : 0); v += isW(p) ? x : -x; } return v; },
    best(s, depth) {
      const nega = (st, d, a, bb) => { const ms = CH.legal(st); if (!ms.length) return CH.inCheck(st) ? -99999 - d : 0; if (!d) return (st.t === 'w' ? 1 : -1) * CH.ev(st.b); ms.sort((x, y) => (st.b[y.t] !== '.') - (st.b[x.t] !== '.')); for (const m of ms) { const v = -nega(CH.apply(st, m), d - 1, -bb, -a); if (v > a) a = v; if (a >= bb) break; } return a; };
      let best = null, bv = -Infinity; const ms = CH.legal(s); ms.sort(() => Math.random() - .5);
      for (const m of ms) { const v = -nega(CH.apply(s, m), depth - 1, -Infinity, -bv); if (v > bv) { bv = v; best = m; } }
      return best;
    }
  };
  G.CH = CH;
  function kingsfall(el, g, cx) {
    const s = g.state.ch || CH.start(), myW = g.by === cx.me, mine = g.status === 'active' && g.turn === cx.me, flip = !myW && g.players.includes(cx.me);
    const ms = mine ? CH.legal(s) : [], chk = CH.inCheck(s); let sel = -1;
    el.innerHTML = '<div class="gstat">' + (g.status === 'done' ? '' : chk ? '<b class="warn">Check!</b> ' : '') + '<span class="xs mut">You play ' + (g.players.includes(cx.me) ? (myW ? 'Gold (moves first)' : 'Violet') : 'as spectator') + '</span></div><div class="cboard' + (flip ? ' flip' : '') + '" role="grid" aria-label="Kingsfall board"></div><div class="xs mut mvl">' + (s.mv.length ? s.mv.map((m, i) => (i % 2 ? '' : (i / 2 + 1) + '. ') + m).join('  ') : 'No moves yet.') + '</div>';
    const bd = $(el, '.cboard');
    const draw = () => {
      const tg = sel >= 0 ? ms.filter(m => m.f === sel).map(m => m.t) : [];
      bd.innerHTML = Array.from({ length: 64 }, (_, k) => { const i = flip ? 63 - k : k, p = s.b[i], dark = ((i >> 3) + (i & 7)) % 2; return '<button class="sq' + (dark ? ' d' : '') + (s.last && s.last.includes(i) ? ' lm' : '') + (i === sel ? ' sel' : '') + (tg.includes(i) ? ' tg' : '') + (chk && p === (s.t === 'w' ? 'K' : 'k') ? ' ck' : '') + '" data-i="' + i + '" aria-label="' + sqn(i) + (p !== '.' ? ' ' + (isW(p) ? 'gold ' : 'violet ') + ({ P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' })[p.toUpperCase()] : '') + '">' + (p !== '.' ? '<img alt="" src="' + sprite(p) + '">' : '') + '</button>'; }).join('');
      bd.querySelectorAll('.sq').forEach(b => b.onclick = () => {
        const i = +b.dataset.i; if (!mine) return;
        if (tg.includes(i)) { const m = ms.find(x => x.f === sel && x.t === i); const n = CH.apply(s, m); snd(s.b[i] !== '.' ? 'hit' : 'move'); finish(n); return; }
        sel = s.b[i] !== '.' && isW(s.b[i]) === (s.t === 'w') ? i : -1; snd('tap'); draw();
      });
    };
    const finish = n => { const nm2 = CH.legal(n), other = g.players.find(p => p !== cx.me) || 'bot'; if (!nm2.length) { const mate = CH.inCheck(n); cx.act({ ch: n, end: mate ? 'mate' : 'stalemate' }, null, 'done', mate ? cx.me : null); } else cx.act({ ch: n }, other, 'active', null); };
    draw();
    G._botKings = st => { const m = CH.best(st, 2); return m; };
  }
  function kingsfallBot(g) { // bot plays violet
    const s = g.state.ch, m = CH.best(s, 2); if (!m) return; const n = CH.apply(s, m); const r = CH.legal(n);
    if (!r.length) { const mate = CH.inCheck(n); return [{ ch: n, end: mate ? 'mate' : 'stalemate' }, null, 'done', mate ? 'bot' : null]; }
    return [{ ch: n }, g.players[0], 'active', null];
  }

  // ---------- Depth Charge ----------
  const FLEET = [5, 4, 3, 3, 2], FN = { 5: 'Carrier', 4: 'Cruiser', 3: 'Sub', 2: 'Scout' };
  function randFleet() {
    for (;;) { const used = new Set(), ships = []; let ok = true;
      for (const n of FLEET) { let placed = false; for (let t = 0; t < 200 && !placed; t++) { const h = Math.random() < .5, r = Math.floor(Math.random() * (h ? 10 : 11 - n)), c = Math.floor(Math.random() * (h ? 11 - n : 10)); const cells = Array.from({ length: n }, (_, k) => h ? r * 10 + c + k : (r + k) * 10 + c); if (cells.every(x => !used.has(x))) { cells.forEach(x => used.add(x)); ships.push(cells); placed = true; } } if (!placed) { ok = false; break; } }
      if (ok) return ships; }
  }
  function grid(cls, cells, label) { return '<div class="dsea ' + cls + '" role="grid" aria-label="' + label + '">' + cells.map((c, i) => '<button class="dc ' + c + '" data-i="' + i + '" aria-label="' + 'ABCDEFGHIJ'[Math.floor(i / 10)] + (i % 10 + 1) + ' ' + (c || 'water') + '"></button>').join('') + '</div>'; }
  async function depth(el, g, cx) {
    const me = cx.me, foe = g.players.find(p => p !== me), st = g.state, ready = st.ready || [];
    const myShips = cx.bot ? st.myShips : await X().mySecret(g.id);
    if (!myShips && g.players.includes(me)) {
      let ships = randFleet();
      const draw = () => { const cells = Array(100).fill(''); ships.forEach(s => s.forEach(c => cells[c] = 'ship')); el.innerHTML = '<div class="gstat">Place your fleet: Carrier 5, Cruiser 4, two Subs 3, Scout 2. Tap a ship to turn it.</div>' + grid('mine', cells, 'Your waters') + '<div class="row" style="margin-top:10px"><button class="btn g s" id="sh">Shuffle</button><span class="sp"></span><button class="btn s" id="rd">Ready</button></div>';
        el.querySelectorAll('.dc').forEach(b => b.onclick = () => { const i = +b.dataset.i, k = ships.findIndex(s => s.includes(i)); if (k < 0) return; const s = ships[k], h = s[1] - s[0] === 1, n = s.length, o = s[0]; const nc = Array.from({ length: n }, (_, j) => h ? o + j * 10 : o + j); const others = new Set(ships.filter((_, j) => j !== k).flat()); if ((h ? Math.floor(o / 10) + n - 1 <= 9 : (o % 10) + n - 1 <= 9) && nc.every(c => !others.has(c))) { ships[k] = nc; snd('move'); draw(); } else { snd('err'); ui.toast('No room to turn that ship there.'); } });
        $(el, '#sh').onclick = () => { ships = randFleet(); snd('tap'); draw(); };
        $(el, '#rd').onclick = async () => { const sorted = ships.map(s => s.slice().sort((a, b) => a - b)); if (cx.bot) { st.myShips = sorted; st.ready = [me, 'bot']; cx.act(st, me, 'active', null, true); } else { await X().depthSetup(g.id, sorted); snd('ok'); cx.reload(); } }; };
      draw(); return;
    }
    const myShots = (st.shots || {})[me] || [], foeShots = (st.shots || {})[foe] || [];
    const enemy = Array(100).fill(''); myShots.forEach(([c, h]) => enemy[c] = h ? 'hit' : 'miss'); ((st.sunk || {})[me] || []).forEach(s => s.forEach(c => enemy[c] = 'sunk'));
    const mine = Array(100).fill(''); (myShips || []).forEach(s => s.forEach(c => mine[c] = 'ship')); foeShots.forEach(([c, h]) => mine[c] = h ? 'hit' : 'miss');
    const myTurn = g.status === 'active' && g.turn === me, waitFoe = g.status !== 'done' && ready.length < 2;
    const sunkN = ((st.sunk || {})[me] || []).length, lost = ((st.sunk || {})[foe] || []).length;
    el.innerHTML = '<div class="gstat">' + (waitFoe ? 'Waiting for ' + (foe ? esc(nm(foe)) : 'an opponent') + ' to place their fleet.' : myTurn ? '<b>Your shot.</b> Tap enemy waters.' : g.status === 'done' ? '' : 'Waiting for ' + esc(nm(foe)) + '’s shot.') + (st.last ? ' <span class="xs mut">Last: ' + esc(nm(st.last.by)) + ' → ' + 'ABCDEFGHIJ'[Math.floor(st.last.cell / 10)] + (st.last.cell % 10 + 1) + ' ' + st.last.res + '</span>' : '') + '</div>' +
      '<div class="sec">Enemy waters · sunk ' + sunkN + '/5</div>' + grid('enemy' + (myTurn ? ' live' : ''), enemy, 'Enemy waters') + '<div class="sec" style="margin-top:12px">Your waters · lost ' + lost + '/5</div>' + grid('mine small', mine, 'Your waters');
    if (myTurn) el.querySelectorAll('.enemy .dc').forEach(b => b.onclick = async () => {
      const i = +b.dataset.i; if (enemy[i]) return; b.disabled = true;
      let res; if (cx.bot) { res = fireLocal(st, me, 'bot', i); } else res = await X().depthFire(g.id, i);
      snd(res === 'miss' ? 'miss' : res === 'win' ? 'win' : 'hit'); if (res === 'sunk') ui.toast('Sunk one!');
      if (cx.bot) cx.act(st, res === 'win' ? null : 'bot', res === 'win' ? 'done' : 'active', res === 'win' ? me : null, true); else cx.reload();
    });
  }
  function fireLocal(st, by, foe, cell) {
    const b = by === 'bot' ? st.myShips : st.botShips; st.shots = st.shots || {}; const mine = st.shots[by] = st.shots[by] || []; const hit = b.some(s => s.includes(cell)); mine.push([cell, hit ? 1 : 0]);
    const shot = new Set(mine.map(s => s[0])); st.sunk = st.sunk || {}; st.sunk[by] = st.sunk[by] || []; let res = hit ? 'hit' : 'miss';
    if (hit) { const s = b.find(s => s.includes(cell)); if (s.every(c => shot.has(c))) { st.sunk[by].push(s); res = 'sunk'; } }
    if (b.every(s => s.every(c => shot.has(c)))) res = 'win'; st.last = { by, cell, res }; return res;
  }
  function depthBot(g) {
    const st = g.state, mine = (st.shots || {}).bot || [], done = new Set(mine.map(s => s[0])), sunkCells = new Set(((st.sunk || {}).bot || []).flat());
    const hits = mine.filter(s => s[1] && !sunkCells.has(s[0])).map(s => s[0]); let cand = [];
    for (const h of hits) for (const d of [-10, 10, -1, 1]) { const t = h + d; if (t < 0 || t > 99 || done.has(t) || (Math.abs(d) === 1 && Math.floor(t / 10) !== Math.floor(h / 10))) continue; cand.push(t); }
    if (!cand.length) for (let i = 0; i < 100; i++) if (!done.has(i) && (Math.floor(i / 10) + i) % 2 === 0) cand.push(i);
    if (!cand.length) for (let i = 0; i < 100; i++) if (!done.has(i)) cand.push(i);
    const c = cand[Math.floor(Math.random() * cand.length)]; const res = fireLocal(st, 'bot', g.players[0], c);
    return [st, res === 'win' ? null : g.players[0], res === 'win' ? 'done' : 'active', res === 'win' ? 'bot' : null];
  }

  // ---------- Lantern Crawl ----------
  const CLS = { scav: { n: 'Scavenger', img: 'h-scav', hp: 30, sp: 'Crowbar Smash', ds: 'Big hit (2d6+2)' }, medic: { n: 'Medic', img: 'h-medic', hp: 26, sp: 'Patch Up', ds: 'Heal the most hurt ally 6–9' }, hunter: { n: 'Hunter', img: 'h-hunter', hp: 26, sp: 'Aimed Bolt', ds: 'Roll d12+1, 6+ crits for double' }, mech: { n: 'Mechanic', img: 'h-mech', hp: 28, sp: 'Rig Barricade', ds: 'Whole party guards 3' } };
  const FOES = [{ k: 'f-rat', n: 'Sewer Rat', hp: 12, atk: 1 }, { k: 'f-ghoul', n: 'Office Ghoul', hp: 18, atk: 2 }, { k: 'f-golem', n: 'Scrap Golem', hp: 24, atk: 2 }, { k: 'f-ghoul', n: 'Ghoul Foreman', hp: 28, atk: 3 }, { k: 'f-golem', n: 'Junkyard Colossus', hp: 32, atk: 3 }, { k: 'f-wraith', n: 'The Lantern Wraith', hp: 40, atk: 4 }];
  const d = n => 1 + Math.floor(Math.random() * n);
  const mkFoe = (fl, n) => { const f = FOES[fl - 1]; const hp = Math.round(f.hp * (0.7 + 0.3 * n)); return { k: f.k, n: f.n, hp, max: hp, atk: f.atk }; };
  function crawlInit(g) { const ids = g.players; const party = {}; ids.forEach(id => { const c = CLS[(g.state.seats[id] || {}).cls] || CLS.scav; party[id] = { cls: (g.state.seats[id] || {}).cls || 'scav', hp: c.hp, max: c.hp, guard: 0 }; }); return Object.assign({}, g.state, { floor: 1, best: 0, party, foe: mkFoe(1, ids.length), log: ['The lantern flickers. Floor 1: something scratches in the dark.'] }); }
  function crawl(el, g, cx) {
    const st = g.state, me = cx.me;
    if (!st.party) {
      const seats = Object.keys(st.seats || {});
      el.innerHTML = '<div class="gstat">Party forming · ' + seats.length + '/' + g.max + '</div><div class="party">' + seats.map(id => { const c = CLS[(st.seats[id] || {}).cls] || CLS.scav; return '<div class="hero"><img alt="" src="img/px/' + c.img + '.webp"><b>' + esc(nm(id)) + '</b><span class="xs mut">' + c.n + '</span></div>'; }).join('') + '</div>' +
        (me === g.by ? '<div class="row" style="margin-top:10px"><span class="xs mut" style="flex:1">Start when your party is ready. Others can still join until you start.</span><button class="btn s" id="go">Descend</button></div>' : '<div class="xs mut">Waiting for ' + esc(nm(g.by)) + ' to start.</div>');
      const go = $(el, '#go'); if (go) go.onclick = () => { const n = crawlInit(g); snd('theme'); cx.act(n, g.players[0], 'active', null); };
      return;
    }
    const f = st.foe, myTurn = g.status === 'active' && g.turn === me, p = st.party[me];
    try { IC.lcTitle && IC.lcTitle(g, st); } catch (e) { }
    const sprOf = id => { try { return IC.pix2.render(IC.pix.spec(id), 2, 3); } catch (e) { return 'img/px/' + CLS[st.party[id].cls].img + '.webp'; } };
    const pct = (a, b) => Math.max(0, Math.min(100, 100 * a / b));
    const lcls = l => /falls|Victory/.test(l) ? 'win' : /hits \{@/.test(l) ? 'foe' : /patches/.test(l) ? 'heal' : /braces|barricade/.test(l) ? 'grd' : /for \d+/.test(l) ? 'atk' : 'info';
    el.innerHTML = '<div class="lc"><div class="lc-stage"><canvas class="lc-floor" aria-hidden="true"></canvas><div class="lc-top"><b>Floor ' + st.floor + ' / 6 · ' + esc(f.n) + '</b><div class="lc-hp"><i style="width:' + pct(f.hp, f.max) + '%"></i></div><small>' + Math.max(0, f.hp) + ' / ' + f.max + ' HP · hits for d4+' + f.atk + '</small></div>' +
      '<img class="lc-foe' + (f.hp <= 0 ? ' dead' : '') + '" alt="' + esc(f.n) + '" src="img/px/' + f.k + '.webp"><div class="lc-fx"></div>' +
      '<div class="lc-party">' + Object.entries(st.party).map(([id, h]) => '<div class="lc-h' + (g.turn === id ? ' on' : '') + (h.hp <= 0 ? ' down' : '') + '" data-h="' + esc(id) + '"><img alt="" src="' + sprOf(id) + '"><b class="ell">' + esc(nm(id)) + '</b><span>' + CLS[h.cls].n + '</span><div class="lc-hb"><i style="width:' + pct(h.hp, h.max) + '%"></i></div><small>' + Math.max(0, h.hp) + '/' + h.max + (h.guard ? ' · guard ' + h.guard : '') + '</small></div>').join('') + '</div></div>' +
      (g.status === 'active' ? '<div class="lc-timer" aria-hidden="true"><i></i></div><div class="lc-tt xs mut"></div>' : '') +
      (myTurn && p && p.hp > 0 ? '<div class="lc-acts"><button class="btn s" data-a="atk">Strike<small>d6+1</small></button><button class="btn g s" data-a="grd">Guard<small>+3 block</small></button><button class="btn g s" data-a="sp">' + CLS[p.cls].sp + '<small>' + CLS[p.cls].ds + '</small></button></div>' : g.status === 'done' ? '<div class="lc-end">' + (f.hp <= 0 ? 'Victory! The crew climbs out into the dawn.' : 'The lantern goes out on floor ' + st.floor + '.') + '</div>' : '<div class="gstat">' + (g.turn ? 'Waiting for ' + esc(nm(g.turn)) + '…' : '') + '</div>') +
      '<div class="lc-feed" aria-live="polite">' + st.log.slice(-8).reverse().map(l => '<div class="lc-l ' + lcls(l) + '">' + esc(l).replace(/\{@([0-9a-zA-Z_-]+)\}/g, (_, id) => '<b>' + esc(nm(id)) + '</b>') + '</div>').join('') + '</div></div>';
    const doAct = (a) => { if (doAct.done) return; doAct.done = 1; clearInterval(LC.tm);
      const n = JSON.parse(JSON.stringify(st)), P = n.party, F = n.foe, h = P[me], who = '{@' + me + '}', L = [];
      if (a === 'atk') { const v = d(6) + 1; F.hp -= v; L.push(who + ' strikes for ' + v + '.'); snd('hit'); }
      else if (a === 'grd') { h.guard += 3; L.push(who + ' braces (guard ' + h.guard + ').'); snd('move'); }
      else if (h.cls === 'scav') { const v = d(6) + d(6) + 2; F.hp -= v; L.push(who + ' smashes for ' + v + '!'); snd('hit'); }
      else if (h.cls === 'medic') { const t = Object.values(P).filter(x => x.hp > 0).sort((x, y) => x.hp / x.max - y.hp / y.max)[0]; const v = 5 + d(4); t.hp = Math.min(t.max, t.hp + v); L.push(who + ' patches up an ally (+' + v + ').'); snd('ok'); }
      else if (h.cls === 'hunter') { let v = d(12) + 1; if (v >= 7) v *= 2; F.hp -= v; L.push(who + ' looses a bolt for ' + v + (v >= 14 ? ' (crit!)' : '') + '.'); snd('hit'); }
      else { Object.values(P).forEach(x => x.guard += 3); L.push(who + ' rigs a barricade. Party guard +3.'); snd('move'); }
      let status = 'active', next = null;
      if (F.hp <= 0) {
        n.best = Math.max(n.best || 0, n.floor); L.push(F.n + ' falls!');
        if (n.floor >= 6) { status = 'done'; L.push('The Lantern Wraith is gone. The crew climbs out into the dawn. Victory!'); snd('win'); }
        else { n.floor++; n.foe = mkFoe(n.floor, Object.keys(P).length); Object.values(P).forEach(x => { if (x.hp > 0) x.hp = Math.min(x.max, x.hp + 6); }); L.push('Floor ' + n.floor + ': ' + n.foe.n + ' blocks the stairs. (+6 HP to the living)'); snd('level'); }
      } else {
        const alive = Object.entries(P).filter(([, x]) => x.hp > 0); const [tid, t] = alive[Math.floor(Math.random() * alive.length)];
        let dmg = d(4) + F.atk; const bl = Math.min(t.guard, dmg); t.guard -= bl; dmg -= bl; t.hp -= dmg; L.push(F.n + ' hits {@' + tid + '} for ' + dmg + (bl ? ' (' + bl + ' blocked)' : '') + (t.hp <= 0 ? ' — down!' : '.'));
        if (!Object.values(P).some(x => x.hp > 0)) { status = 'done'; L.push('The lantern goes out. The party falls on floor ' + n.floor + '.'); snd('lose'); }
      }
      if (status === 'active') { const order = g.players.filter(id => P[id] && P[id].hp > 0); const i = order.indexOf(me); next = order[(i + 1) % order.length] || order[0]; }
      n.log = n.log.concat(L).slice(-40);
      cx.act(n, next, status, status === 'done' && F.hp <= 0 ? me : null);
    };
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => doAct(b.dataset.a));
    lcAnim(el, g, st, myTurn, p, doAct);
  }

  // 0.5.1 D: Lantern Crawl dungeon view, animated hits, damage numbers, shake, loot wobble, 20 s turn timer with AI
  const LC = { seen: {}, tm: 0, raf: 0 };
  function lcAnim(el, g, st, myTurn, p, doAct) {
    const E = IC.engine, stage = el.querySelector('.lc-stage'), cv = el.querySelector('.lc-floor'), fx = el.querySelector('.lc-fx'), foe = el.querySelector('.lc-foe'); if (!stage || !cv) return;
    cancelAnimationFrame(LC.raf); const x = cv.getContext('2d'); let last = 0;
    const floor = t => { if (!cv.isConnected) return; LC.raf = requestAnimationFrame(floor); if (t - last < 50) return; last = t; const W = stage.clientWidth, H = stage.clientHeight; if (cv.width !== W) { cv.width = W; cv.height = H; }
      x.fillStyle = '#0b0a10'; x.fillRect(0, 0, W, H); const hz = H * .3, rows = 9;
      for (let r = 0; r < rows; r++) { const y0 = hz + (H - hz) * Math.pow(r / rows, 1.6), y1 = hz + (H - hz) * Math.pow((r + 1) / rows, 1.6), k0 = .25 + .75 * r / rows, k1 = .25 + .75 * (r + 1) / rows; for (let c = -6; c < 6; c++) { const xa = W / 2 + c * W * .16 * k0, xb = W / 2 + (c + 1) * W * .16 * k0, xc = W / 2 + (c + 1) * W * .16 * k1, xd = W / 2 + c * W * .16 * k1; x.beginPath(); x.moveTo(xa, y0); x.lineTo(xb, y0); x.lineTo(xc, y1); x.lineTo(xd, y1); x.closePath(); const v = 34 + ((r * 7 + c * 13) & 7) * 3; x.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v + 6) + ')'; x.fill(); x.strokeStyle = 'rgba(0,0,0,.55)'; x.stroke(); } }
      x.fillStyle = '#16131c'; x.fillRect(0, 0, W, hz);
      for (let q = 0; q < 5; q++) { const px = ((q * .26 + .04) * W + Math.sin(t / 2600 + q) * 10) , ph = hz - 6; x.fillStyle = '#0f0c15'; x.fillRect(px, 6, 22, ph); x.fillStyle = '#1e1928'; x.fillRect(px - 4, 6, 30, 8); x.fillRect(px - 4, ph - 6, 30, 10); x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(px + 3, 14, 4, ph - 20); }
      x.fillStyle = 'rgba(190,170,220,.05)'; for (let q = 0; q < 3; q++) x.fillRect(0, hz - 30 + q * 10 + Math.sin(t / 1800 + q) * 4, W, 14); for (let i = 0; i < 14; i++) { x.fillStyle = i & 1 ? '#221d29' : '#1c1823'; x.fillRect(i * W / 14, hz - 26 - (i % 3) * 8, W / 14 - 2, 22); }
      for (let q = 0; q < 26; q++) { const mx = (q * 97.3 + t * .01 * (1 + q % 3)) % W, my = (q * 53.7 - t * .008 * (1 + q % 2) + H * 4) % H; x.fillStyle = 'rgba(255,220,160,' + (.12 + .1 * Math.sin(t / 400 + q)) + ')'; x.fillRect(mx, my, 2, 2); }
      [[.3, .46], [.7, .5]].forEach(([bx, by]) => { const X = bx * W, Y = by * H + (hz > 0 ? 0 : 0); x.fillStyle = '#d9d2c0'; x.fillRect(X, Y, 14, 4); x.fillRect(X + 4, Y - 3, 5, 3); x.fillRect(X + 11, Y + 2, 7, 2); });
      const fl = .85 + .15 * Math.sin(t / 130) * Math.sin(t / 47), gr = x.createRadialGradient(W / 2, H * .62, 10, W / 2, H * .62, W * .7 * fl); gr.addColorStop(0, 'rgba(255,190,90,.30)'); gr.addColorStop(.5, 'rgba(255,140,50,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      [[.08, hz - 40], [.92, hz - 40]].forEach(([tx, ty]) => { const fx2 = tx * W, f2 = 6 + 2 * Math.sin(t / 60 + tx * 9); const g2 = x.createRadialGradient(fx2, ty, 1, fx2, ty, 40); g2.addColorStop(0, 'rgba(255,200,110,.9)'); g2.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g2; x.beginPath(); x.arc(fx2, ty, 40, 0, 7); x.fill(); x.fillStyle = '#ffd27a'; x.fillRect(fx2 - 2, ty - f2, 4, f2); });
    };
    LC.raf = requestAnimationFrame(floor);
    const num = (tgt, txt, c) => { if (!tgt) return; const r = stage.getBoundingClientRect(), b = tgt.getBoundingClientRect(), d = document.createElement('span'); d.className = 'lc-num'; d.style.color = c; d.textContent = txt; d.style.left = (b.left - r.left + b.width / 2) + 'px'; d.style.top = (b.top - r.top + b.height * .2) + 'px'; fx.appendChild(d); setTimeout(() => d.remove(), 1100); };
    const hit = (tgt, cl) => { if (!tgt) return; tgt.classList.remove(cl); void tgt.offsetWidth; tgt.classList.add(cl); };
    const shake = () => hit(stage, 'lc-shake');
    const lines = st.log || [], seen = LC.seen[g.id], fresh = seen == null ? [] : lines.slice(Math.max(0, seen - (lines.length >= 40 ? 0 : 0)));
    LC.seen[g.id] = lines.length;
    fresh.slice(-4).forEach((l, i) => setTimeout(() => {
      let m;
      if ((m = /^\{@([\w-]+)\} .* for (\d+)/.exec(l)) && !/patches/.test(l)) { const h = el.querySelector('.lc-h[data-h="' + m[1] + '"]'); hit(h, 'lunge'); setTimeout(() => { hit(foe, 'hurt'); num(foe, '-' + m[2], /crit/.test(l) ? '#ffd24a' : '#fff'); shake(); try { E.sfx('hit'); } catch (e) { } }, 220); }
      else if ((m = /hits \{@([\w-]+)\} for (\d+)/.exec(l))) { hit(foe, 'lunge2'); const h = el.querySelector('.lc-h[data-h="' + m[1] + '"]'); setTimeout(() => { hit(h, 'hurt'); num(h, '-' + m[2], '#ff6a5a'); shake(); }, 240); }
      else if ((m = /patches up an ally \(\+(\d+)\)/.exec(l))) { el.querySelectorAll('.lc-h:not(.down)').forEach(h => hit(h, 'heal')); num(el.querySelector('.lc-party'), '+' + m[1], '#7dffa0'); }
      else if (/ falls!/.test(l)) { hit(foe, 'dead'); try { const it = E.roll(st.floor >= 6 ? 4 : .4 + st.floor * .1); const r = stage.getBoundingClientRect(), b = foe.getBoundingClientRect(); E.drop(stage, b.left - r.left + b.width / 2, b.top - r.top + b.height * .6, it, 'Lantern Crawl'); } catch (e) { } }
    }, i * 650));
    // turn timer: 20 s, then the AI plays your turn
    clearInterval(LC.tm); const bar = el.querySelector('.lc-timer i'), tt = el.querySelector('.lc-tt'); if (!bar || g.status !== 'active') return;
    const t0 = Date.now(), T = 20000;
    LC.tm = setInterval(() => { if (!el.isConnected) return clearInterval(LC.tm); const left = Math.max(0, T - (Date.now() - t0)); bar.style.width = (100 * left / T) + '%'; if (tt) tt.textContent = myTurn ? 'Your turn · the lantern AI plays for you in ' + Math.ceil(left / 1000) + ' s' : ''; if (left <= 0) { clearInterval(LC.tm); if (myTurn && p && p.hp > 0) { const low = Object.values(st.party).some(h => h.hp > 0 && h.hp / h.max < .4); doAct(p.cls === 'medic' && low ? 'sp' : (p.cls === 'scav' || p.cls === 'hunter') ? 'sp' : p.hp / p.max < .35 ? 'grd' : 'atk'); } } }, 250);
  }

  IC._crawl = crawl; IC._crawlInit = crawlInit; // test hooks
  // ---------- hub ----------
  async function hub(main) {
    const ready = await X().ready('games').catch(() => false);
    const all = ready ? await X().games().catch(() => []) : [];
    const me = ui.me.id, bots = Object.values(BOT.all()).filter(b => b.players[0] === me).sort((a, b) => b.upd - a.upd);
    const mineG = all.filter(g => g.players.includes(me) && g.status !== 'done'), inv = all.filter(g => g.status === 'open' && !g.players.includes(me) && (g.invited.includes(me) || !g.invited.length));
    const done = all.filter(g => g.status === 'done');
    const row = g => { const k = KINDS[g.kind], yours = g.status === 'active' && g.turn === me; return '<div class="it gitem' + (yours ? ' yours' : '') + '" data-g="' + g.id + '"><img class="gi" alt="" src="' + (g.kind === 'kingsfall' ? sprite('K') : 'img/' + k.img + '.webp') + '"><div style="flex:1;min-width:0"><b>' + esc(g.title || k.name) + '</b><div class="xs mut">' + k.name + ' · ' + g.players.map(nm).map(esc).join(' vs ') + ' · ' + (g.status === 'open' ? 'waiting for players' : yours ? 'your move' : g.status === 'done' ? (g.winner ? esc(nm(g.winner)) + ' won' : 'ended') : 'their move') + ' · ' + ui.ago(g.upd) + '</div></div>' + (yours ? '<span class="pill">YOUR MOVE</span>' : '') + '</div>'; };
    const lr = await X().ready('luna').catch(() => false), ls = lr ? await X().lunaList().catch(() => []) : [];
    const stats = await IC.pix.stats().catch(() => null);
    const boards = Object.keys(KINDS).map(k => { const sc = {}; if (stats) stats.filter(r => r.game === k).forEach(r => sc[r.member] = k === 'crawl' ? r.best : r.wins); else if (k === 'crawl') all.filter(g => g.kind === 'crawl').forEach(g => g.players.forEach(p => sc[p] = Math.max(sc[p] || 0, (g.state.best || 0)))); else done.filter(g => g.kind === k && g.winner).forEach(g => sc[g.winner] = (sc[g.winner] || 0) + 1); const top = Object.entries(sc).filter(e => e[1] > 0 && ui.mem(e[0])).sort((a, b) => b[1] - a[1]).slice(0, 5); return '<div class="lb"><b>' + KINDS[k].name + '</b><span class="xs mut"> · ' + (k === 'crawl' ? 'deepest floor' : 'wins') + '</span>' + (top.map((e, i) => '<div class="row sm"><span class="rk">' + (i + 1) + '</span>' + ui.av(ui.mem(e[0])) + '<span style="flex:1">' + esc(nm(e[0])) + '</span><b>' + e[1] + '</b></div>').join('') || '<div class="xs mut">No results yet.</div>') + '</div>'; }).join('');
    main.innerHTML = '<div class="view"><div class="gban" style="background-image:url(img/games.webp)"><div><h1>Game Night</h1><div class="sm">Start a game, invite the crew, and come back any time. Every move is saved.</div></div></div>' +
      (ready ? '' : '<div class="card soon"><b>Multiplayer is coming soon.</b><div class="sm mut">It switches on after a database update. Until then you can play Kingsfall and Depth Charge against the bot on this device.</div></div>') +
      lunaCard(lr, ls, me) +
      '<div class="gtiles">' + Object.entries(KINDS).map(([k, v]) => '<div class="gtile"><img alt="" src="' + (k === 'kingsfall' ? sprite('K') : 'img/' + v.img + '.webp') + '"><div style="flex:1;min-width:0"><b>' + v.name + '</b><div class="xs mut">' + v.ds + '</div><div class="row wrap" style="margin-top:8px">' + (k === 'critter' ? '<button class="btn s" data-cr>Open</button>' : '<button class="btn s" data-new="' + k + '"' + (ready ? '' : ' disabled') + '>' + (k === 'crawl' ? 'Start a party' : 'Challenge') + '</button>' + (v.bot ? '<button class="btn g s" data-bot="' + k + '">vs. Bot</button>' : '')) + '</div></div></div>').join('') + '</div>' +
      (inv.length ? '<div class="card"><div class="sec">Invites & open tables</div><div class="list">' + inv.map(row).join('') + '</div></div>' : '') +
      '<div class="card"><div class="sec">Your games</div><div class="list">' + (mineG.map(row).join('') + bots.map(row).join('') || '<div class="mut sm">No games yet. Challenge someone!</div>') + '</div></div>' +
      (ready ? '<div class="card"><div class="sec">Leaderboards</div><div class="lbs">' + boards + '</div></div>' : '') +
      (done.length ? '<div class="card"><div class="sec">Recent results</div><div class="list">' + done.slice(0, 8).map(row).join('') + '</div></div>' : '') + ui.footer() + '</div>';
    main.querySelectorAll('[data-g]').forEach(r => r.onclick = () => { snd('tap'); G.cur = r.dataset.g; IC.go('game'); });
    main.querySelectorAll('[data-bot]').forEach(b => b.onclick = () => { const k = b.dataset.bot, id = 'bot-' + IC.uid(); const st = k === 'kingsfall' ? { ch: CH.start(), seats: {} } : { seats: {}, botShips: randFleet().map(s => s.sort((a, b) => a - b)) }; BOT.put({ id, kind: k, title: KINDS[k].name + ' vs. Bot', by: me, players: [me, 'bot'], invited: [], max: 2, state: st, turn: me, status: 'active', winner: null, ver: 0, at: Date.now(), upd: Date.now(), bot: true }); G.cur = id; snd('ok'); IC.go('game'); });
    main.querySelectorAll('[data-new]').forEach(b => b.onclick = () => newGame(b.dataset.new));
    const cr = $(main, '[data-cr]'); if (cr) cr.onclick = () => IC.go('critters');
    lunaWire(main);
  }
  // ---- Luna GameNight: Luna can't be embedded, so Game Night links out and shares the 6-digit lobby code between connected members. ----
  const LUNA = 'https://luna.amazon.com/gamenight';
  function lunaCard(ready, list, me) {
    const row = s => { const mine = s.host === me; return '<div class="it lrow"><span class="lav">' + ui.av(ui.mem(s.host)) + '</span><div style="flex:1;min-width:0"><b>' + esc(s.game || 'Game Night') + '</b><div class="xs mut">Host ' + esc(mine ? 'you' : nm(s.host)) + ' · ' + ui.ago(s.at) + (s.circle ? ' · circle only' : '') + '</div></div>' +
      '<span class="lcode mono" aria-label="Lobby code ' + s.code.split('').join(' ') + '">' + s.code + '</span>' +
      '<div class="row wrap lbtns"><button class="btn g s" data-lcopy="' + s.code + '" aria-label="Copy lobby code">Copy</button><a class="btn s" href="' + LUNA + '" target="_blank" rel="noopener noreferrer">Join on Luna</a>' + (mine ? '<button class="btn g s" data-lclose="' + s.id + '">Close</button>' : '') + '</div></div>'; };
    return '<div class="card luna"><div class="sec">Luna GameNight</div><div class="sm">Party games on Luna, with your own people. Luna opens in its own tab, so Game Night just shares the lobby code. Host: start a lobby on Luna, then post its 6-digit Remote Play code here. Friends: tap Join on Luna and enter the code.</div>' +
      '<div class="row wrap" style="margin-top:10px"><a class="btn s" href="' + LUNA + '" target="_blank" rel="noopener noreferrer">Open Luna GameNight</a><button class="btn g s" data-lpost' + (ready ? '' : ' disabled') + '>Post a session</button></div>' +
      (ready ? '<div class="list" style="margin-top:10px">' + (list.map(row).join('') || '<div class="mut sm">No open sessions right now. Post one and your friends will see it here.</div>') + '</div><div class="xs mut" style="margin-top:6px">Only you and your connected friends see these. Sessions close by themselves after 6 hours.</div>' : '<div class="xs mut" style="margin-top:8px">Shared lobby codes switch on after a database update.</div>') + '</div>';
  }
  function lunaWire(main) {
    main.querySelectorAll('[data-lcopy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.lcopy); ui.toast('Lobby code copied.'); } catch (e) { ui.toast('Code: ' + b.dataset.lcopy); } });
    main.querySelectorAll('[data-lclose]').forEach(b => b.onclick = async () => { try { await X().lunaClose(b.dataset.lclose); snd('close'); hub(main); } catch (e) { ui.toast(e.message); } });
    const lp = $(main, '[data-lpost]'); if (!lp) return;
    lp.onclick = async () => {
      const cs = (await X().circles().catch(() => [])).filter(c => c.status === 'approved');
      ui.modal('<h2>Post a Luna session</h2><p class="sm mut">Start your lobby on Luna first, then share its 6-digit code. Only you and your connected friends can see it.</p><div class="col">' +
        '<label for="lg">Game name (optional)</label><input type="text" id="lg" maxlength="40" placeholder="e.g. Jackbox night">' +
        '<label for="lc">Lobby code (6 digits)</label><input type="text" id="lc" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" placeholder="6 digits">' +
        (cs.length ? '<label for="lw">Who can see it</label><select id="lw"><option value="">All my connected friends</option>' + cs.map(c => '<option value="' + esc(c.id) + '">Only ' + esc(c.name) + '</option>').join('') + '</select>' : '') +
        '<div class="err" id="le" role="alert" style="min-height:18px"></div><button class="btn" id="lgo">Post session</button></div>', (md, close) => {
        const er = md.querySelector('#le');
        md.querySelector('#lgo').onclick = async () => {
          const code = md.querySelector('#lc').value.trim();
          if (!/^[0-9]{6}$/.test(code)) { er.textContent = 'The lobby code is 6 digits.'; return; }
          try { await X().lunaPost({ game: md.querySelector('#lg').value, code, circle: (md.querySelector('#lw') || {}).value || null }); close(); snd('ok'); ui.toast('Session posted.'); hub(main); } catch (e) { er.textContent = e.message; }
        };
      });
    };
  }
  G.view = hub;
  function newGame(k, opts) {
    opts = opts || {};
    const others = ui.members.filter(m => m.status === 'approved' && m.id !== ui.me.id), K = KINDS[k];
    ui.modal('<h2>' + K.name + '</h2><div class="col"><label for="gt">Table name (optional)</label><input type="text" id="gt" maxlength="60" placeholder="' + esc(K.name + ' night') + '">' +
      (k === 'crawl' ? '<label>Your role</label><div class="row wrap" id="cl">' + Object.entries(CLS).map(([c, v], i) => '<button class="chip' + (i ? '' : ' on') + '" data-c="' + c + '">' + v.n + '</button>').join('') + '</div><label for="gm">Party size</label><select id="gm"><option value="1">Solo</option><option value="2">2 players</option><option value="3">3 players</option><option value="4" selected>4 players</option></select>' : '') +
      '<label>Invite</label><div class="row wrap" id="gi"><button class="chip on" data-m="">Anyone in the circle</button>' + others.map(m => '<button class="chip" data-m="' + m.id + '">@' + esc(m.handle) + '</button>').join('') + '</div><div class="xs mut">Invited members see it under “Invites” in Game Night.</div><button class="btn" id="gc">Create game</button></div>', (md, close) => {
      let inv = opts.with ? [opts.with] : []; let cls = 'scav';
      const sync = () => md.querySelectorAll('#gi .chip').forEach(c => c.classList.toggle('on', c.dataset.m ? inv.includes(c.dataset.m) : !inv.length)); sync();
      md.querySelectorAll('#gi .chip').forEach(c => c.onclick = () => { const m = c.dataset.m; if (!m) inv = []; else { const i = inv.indexOf(m); i >= 0 ? inv.splice(i, 1) : (k === 'crawl' ? inv.push(m) : (inv = [m])); } sync(); });
      md.querySelectorAll('#cl .chip').forEach(c => c.onclick = () => { cls = c.dataset.c; md.querySelectorAll('#cl .chip').forEach(x => x.classList.toggle('on', x === c)); });
      $(md, '#gc').onclick = async () => {
        $(md, '#gc').disabled = true;
        const max = k === 'crawl' ? +$(md, '#gm').value : 2;
        const state = k === 'kingsfall' ? { ch: CH.start() } : {}, seat = k === 'crawl' ? { cls } : (opts.seat || {});
        try { const g = await X().createGame({ kind: k, title: $(md, '#gt').value.trim(), invited: inv, max, state, seat }); close(); snd('ok'); ui.toast('Game created. ' + (inv.length ? 'Invite sent in Game Night.' : 'Open to the circle.')); G.cur = g.id; IC.go('game'); }
        catch (e) { $(md, '#gc').disabled = false; ui.toast(e.message); }
      };
    });
  }
  G.newGame = newGame;

  // ---------- game page ----------
  async function page(main) {
    const id = G.cur; if (!id) return IC.go('play');
    const bot = id.startsWith('bot-'); let g = bot ? BOT.get(id) : await X().game(id).catch(() => null);
    const me = ui.me.id;
    if (!g) { main.innerHTML = '<div class="view"><h1>Game</h1><div class="card">This game is gone.</div><button class="btn g" id="bk">Back to Game Night</button>' + ui.footer() + '</div>'; $(main, '#bk').onclick = () => IC.go('play'); return; }
    if (g.kind === 'critter') return IC.critters.duel(main, g);
    let busy = false;
    const cx = { me, bot,
      reload: async () => { g = bot ? BOT.get(id) : await X().game(id); draw(); },
      act: async (state, turn, status, winner) => {
        if (busy) return; busy = true;
        try {
          if (bot) { Object.assign(g, { state, turn, status, winner: winner || null, ver: g.ver + 1, upd: Date.now() }); BOT.put(g); draw();
            if (turn === 'bot' && status === 'active') setTimeout(() => { const r = g.kind === 'kingsfall' ? kingsfallBot(g) : depthBot(g); if (r) { Object.assign(g, { state: r[0], turn: r[1], status: r[2], winner: r[3] || null, ver: g.ver + 1, upd: Date.now() }); BOT.put(g); snd(g.kind === 'depth' ? (g.state.last.res === 'miss' ? 'miss' : 'hit') : 'move'); draw(); } }, 650); }
          else { g = await X().update(g, state, turn, status, winner); draw(); }
          if (status === 'done') snd(winner === me ? 'win' : 'lose');
        } catch (e) { ui.toast(e.message); g = bot ? BOT.get(id) : await X().game(id); draw(); }
        busy = false;
      } };
    function draw() {
      if (G.cur !== id || !document.body.contains(main)) return;
      const K = KINDS[g.kind], seated = g.players.includes(me), canJoin = !bot && g.status === 'open' && !seated && (!g.invited.length || g.invited.includes(me));
      main.innerHTML = '<div class="view"><div class="row"><button class="btn g s" id="bk">Game Night</button><span class="sp"></span>' + (seated && g.status !== 'done' ? '<button class="btn g s" id="lv">' + (g.status === 'open' && g.by === me ? 'Cancel' : g.kind === 'crawl' ? 'Leave party' : 'Resign') + '</button>' : '') + '</div>' +
        '<h1 style="margin-top:10px">' + esc(g.title || K.name) + '</h1><div class="xs mut">' + K.name + ' · ' + g.players.map(nm).map(esc).join(' vs ') + (g.status === 'open' ? ' · waiting for ' + (g.max - g.players.length) + ' more' : '') + '</div>' +
        (g.status === 'done' ? '<div class="card res">' + (g.winner ? (g.winner === me ? '🏆 You won!' : esc(nm(g.winner)) + ' won.') : g.state.end === 'stalemate' ? 'Stalemate — a draw.' : g.kind === 'crawl' ? 'The party fell. Try again!' : 'Game over.') + (g.state.end === 'mate' ? ' Checkmate.' : '') + '</div>' : '') +
        (canJoin ? '<div class="card row"><div style="flex:1">' + esc(nm(g.by)) + ' is looking for players.</div>' + (g.kind === 'crawl' ? '<select id="jc" aria-label="Your role">' + Object.entries(CLS).map(([c, v]) => '<option value="' + c + '">' + v.n + '</option>').join('') + '</select>' : '') + '<button class="btn s" id="jn">Join</button></div>' : '') +
        '<div class="card" id="gb"></div>' + ui.footer() + '</div>';
      $(main, '#bk').onclick = () => IC.go('play');
      const lv = $(main, '#lv'); if (lv) lv.onclick = async () => { if (!confirm(lv.textContent + '?')) return; if (bot) { BOT.del(id); IC.go('play'); return; } await X().leave(id); IC.go('play'); };
      const jn = $(main, '#jn'); if (jn) jn.onclick = async () => { try { await X().join(id, g.kind === 'crawl' ? { cls: $(main, '#jc').value } : {}); snd('ok'); cx.reload(); } catch (e) { ui.toast(e.message); } };
      const gb = $(main, '#gb');
      if (g.status === 'open' && g.kind !== 'crawl' && g.kind !== 'depth') { gb.innerHTML = '<div class="gstat">Waiting for an opponent to join.</div>'; return; }
      ({ kingsfall, depth, crawl })[g.kind](gb, g, cx);
    }
    draw();
    clearInterval(G._poll);
    if (!bot) G._poll = setInterval(async () => { if (G.cur !== id || !document.body.contains(main) || busy) return clearInterval(G._poll); const n = await X().game(id).catch(() => null); if (n && n.ver !== g.ver) { const was = g.turn; g = n; draw(); if (n.turn === me && was !== me) { snd('ok'); ui.toast('Your move!'); } } }, 6000);
  }
  G.page = page;
  addEventListener('ic:nudge', async () => { if (G.cur && !G.cur.startsWith('bot-') && window.__icCur === 'game') { /* the poll picks it up quickly */ } });
})();
