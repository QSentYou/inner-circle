// 0.5.1 E: Card Table rules (pure, no DOM). Play chips only. Also loads in node for the rules tests.
(function (root) {
  'use strict';
  var SU = ['s', 'h', 'd', 'c'];
  function rng(seed) { var a = seed >>> 0 || 1; return function () { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; }
  function deck(n) { var d = []; for (var k = 0; k < (n || 1); k++) for (var s = 0; s < 4; s++) for (var r = 2; r <= 14; r++) d.push({ r: r, s: SU[s] }); return d; }
  function shuffle(a, R) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // draw pile that reshuffles the discard pile (keeping its top card) when it runs out
  function draw(st, R) { if (!st.pile.length) { var keep = st.disc.length ? st.disc.pop() : null; st.pile = shuffle(st.disc, R); st.disc = keep ? [keep] : []; } return st.pile.pop() || null; }
  var nm = function (c) { return ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A', 10: '10' }[c.r] || String(c.r)) + c.s; };

  // ---------- Texas Hold'em (no limit, side pots) ----------
  function rank5(cs) { var rs = cs.map(function (c) { return c.r; }).sort(function (a, b) { return b - a; }), fl = cs.every(function (c) { return c.s === cs[0].s; }), u = rs.filter(function (v, i) { return rs.indexOf(v) === i; }), st = u.length === 5 && (u[0] - u[4] === 4), hi = u[0];
    if (u.length === 5 && u[0] === 14 && u[1] === 5) { st = true; hi = 5; }
    var cnt = {}; rs.forEach(function (r) { cnt[r] = (cnt[r] || 0) + 1; }); var g = Object.keys(cnt).map(Number).sort(function (a, b) { return cnt[b] - cnt[a] || b - a; }), sh = g.map(function (r) { return cnt[r]; }).join('');
    var cat = st && fl ? 8 : sh === '41' ? 7 : sh === '32' ? 6 : fl ? 5 : st ? 4 : sh === '311' ? 3 : sh === '221' ? 2 : sh === '2111' ? 1 : 0;
    var kick = st ? [hi] : (cat === 5 || cat === 0) ? rs : g; return [cat].concat(kick); }
  function cmp(a, b) { for (var i = 0; i < Math.max(a.length, b.length); i++) { var d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; }
  function best7(cs) { var b = null; for (var i = 0; i < cs.length; i++) for (var j = i + 1; j < cs.length; j++) { var h = cs.filter(function (_, k) { return k !== i && k !== j; }); if (h.length !== 5) continue; var r = rank5(h); if (!b || cmp(r, b) > 0) b = r; } return b || rank5(cs); }
  var CAT = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
  function hNew(n, seed, stacks) { var R = rng(seed); return { g: 'holdem', seed: seed, n: n, st: (stacks || []).slice(0, n).concat(Array(n).fill(1000)).slice(0, n), btn: 0, sb: 10, bb: 20, hand: 0, R: null, _r: R() * 1e9 | 0 }; }
  function hDeal(T) { var R = rng(T._r + T.hand * 7919); T.deck = shuffle(deck(), R); T.board = []; T.hole = []; T.in = []; T.bet = []; T.put = []; T.acted = []; T.over = null; T.street = 0;
    for (var i = 0; i < T.n; i++) { T.in[i] = T.st[i] > 0; T.bet[i] = 0; T.put[i] = 0; T.acted[i] = false; T.hole[i] = []; }
    var live = T.in.filter(Boolean).length; if (live < 2) { T.over = { done: true }; return T; }
    var nx = function (i) { do { i = (i + 1) % T.n; } while (!T.in[i]); return i; };
    while (!T.in[T.btn]) T.btn = (T.btn + 1) % T.n;
    var sb = live === 2 ? T.btn : nx(T.btn), bb = nx(sb); for (var k = 0; k < 2; k++) for (var p = nx(T.btn), c = 0; c < live; c++, p = nx(p)) T.hole[p].push(T.deck.pop());
    hPost(T, sb, T.sb); hPost(T, bb, T.bb); T.cur = nx(bb); T.minr = T.bb; T.top = T.bb; T.sbI = sb; T.bbI = bb; return T; }
  function hPost(T, i, a) { a = Math.min(a, T.st[i]); T.st[i] -= a; T.bet[i] += a; T.put[i] += a; }
  function hLegal(T, i) { if (T.over || T.cur !== i) return []; var owe = T.top - T.bet[i], L = ['fold']; if (owe <= 0) L.push('check'); else L.push('call'); if (T.st[i] > owe) L.push('raise'); return L; }
  function canAct(T, i) { return T.in[i] && T.st[i] > 0; }
  function hAct(T, i, a, amt) { var L = hLegal(T, i); if (L.indexOf(a) < 0) throw new Error('illegal ' + a);
    var owe = T.top - T.bet[i];
    if (a === 'fold') T.in[i] = false; else if (a === 'call') hPost(T, i, owe); else if (a === 'raise') { var to = Math.max(amt || 0, T.top + T.minr); var need = Math.min(to - T.bet[i], T.st[i]); hPost(T, i, need); if (T.bet[i] - T.top >= T.minr) { T.minr = T.bet[i] - T.top; } if (T.bet[i] > T.top) { T.top = T.bet[i]; for (var k = 0; k < T.n; k++) if (k !== i) T.acted[k] = false; } }
    T.acted[i] = true; hAdvance(T); return T; }
  function hAdvance(T) { var alive = []; for (var i = 0; i < T.n; i++) if (T.in[i]) alive.push(i);
    if (alive.length === 1) return hShow(T, alive);
    var pending = alive.filter(function (i) { return canAct(T, i) && (!T.acted[i] || T.bet[i] < T.top); });
    if (pending.length && !(alive.filter(function (i) { return canAct(T, i); }).length === 1 && T.bet[pending[0]] >= T.top)) { var c = T.cur; do { c = (c + 1) % T.n; } while (pending.indexOf(c) < 0); T.cur = c; return; }
    // street over
    for (var k = 0; k < T.n; k++) { T.bet[k] = 0; T.acted[k] = false; } T.top = 0; T.minr = T.bb;
    if (T.street === 3) return hShow(T, alive);
    T.street++; T.deck.pop(); if (T.street === 1) T.board.push(T.deck.pop(), T.deck.pop(), T.deck.pop()); else T.board.push(T.deck.pop());
    if (alive.filter(function (i) { return canAct(T, i); }).length < 2) return hAdvance(T);
    var c2 = T.btn; do { c2 = (c2 + 1) % T.n; } while (!canAct(T, c2)); T.cur = c2; }
  function hShow(T, alive) { while (alive.length > 1 && T.board.length < 5) { T.deck.pop(); T.board.push(T.deck.pop()); if (T.board.length === 3) continue; }
    var res = {}; alive.forEach(function (i) { res[i] = alive.length > 1 ? best7(T.hole[i].concat(T.board)) : null; });
    var lv = T.put.map(function (v, i) { return v; }).filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; }).filter(function (v, i, a) { return a.indexOf(v) === i; }), prev = 0, won = Array(T.n).fill(0);
    lv.forEach(function (L) { var pot = 0, el = []; for (var i = 0; i < T.n; i++) { pot += Math.max(0, Math.min(T.put[i], L) - prev); if (T.in[i] && T.put[i] >= L) el.push(i); } prev = L; if (!el.length) { el = alive.slice(); }
      var bestR = null, ws = []; el.forEach(function (i) { var r = res[i]; if (!r) { ws = [i]; bestR = []; return; } var c = bestR && bestR.length ? cmp(r, bestR) : 1; if (c > 0) { bestR = r; ws = [i]; } else if (c === 0) ws.push(i); });
      var share = Math.floor(pot / ws.length), rem = pot - share * ws.length; ws.forEach(function (w, k) { won[w] += share + (k < rem ? 1 : 0); }); });
    for (var i = 0; i < T.n; i++) T.st[i] += won[i];
    T.over = { won: won, res: res, names: Object.keys(res).reduce(function (o, k) { o[k] = res[k] ? CAT[res[k][0]] : 'Last one in'; return o; }, {}) }; T.cur = -1; T.hand++; T.btn = (T.btn + 1) % T.n; }
  function hAI(T, i, R) { var L = hLegal(T, i), h = T.hole[i], s = best7(h.concat(T.board)), str = T.board.length ? s[0] : (h[0].r === h[1].r ? 2 : (h[0].r + h[1].r > 22 ? 1 : 0)), owe = T.top - T.bet[i], x = (R || Math.random)();
    if (str >= 2 && L.indexOf('raise') >= 0 && x < .5) return ['raise', T.top + T.minr * (1 + (x * 3 | 0))]; if (owe <= 0) return ['check']; if (str >= 1 || owe <= T.bb * 2 || x < .25) return ['call']; return ['fold']; }

  // ---------- Blackjack (6-deck shoe, dealer stands on all 17, blackjack pays 3:2) ----------
  function bjVal(h) { var v = 0, a = 0; h.forEach(function (c) { v += c.r === 14 ? 11 : Math.min(10, c.r); if (c.r === 14) a++; }); while (v > 21 && a) { v -= 10; a--; } return v; }
  function bjNew(seed, chips) { var R = rng(seed); return { g: 'bj', _r: R() * 1e9 | 0, round: 0, chips: chips == null ? 1000 : chips, pile: [], disc: [] }; }
  function bjDeal(T, bet) { if (bet < 10 || bet > T.chips) throw new Error('bad bet'); var R = rng(T._r + T.round * 31); if (T.pile.length < 60) { T.pile = shuffle(deck(6), R); T.disc = []; } T.bet = bet; T.chips -= bet; T.ph = [T.pile.pop(), T.pile.pop()]; T.dh = [T.pile.pop(), T.pile.pop()]; T.over = null; T.round++;
    if (bjVal(T.ph) === 21 || bjVal(T.dh) === 21) bjEnd(T); return T; }
  function bjLegal(T) { if (T.over) return []; var L = ['hit', 'stand']; if (T.ph.length === 2 && T.chips >= T.bet) L.push('double'); return L; }
  function bjAct(T, a) { if (bjLegal(T).indexOf(a) < 0) throw new Error('illegal'); if (a === 'hit') { T.ph.push(T.pile.pop()); if (bjVal(T.ph) >= 21) bjEnd(T); } else if (a === 'double') { T.chips -= T.bet; T.bet *= 2; T.ph.push(T.pile.pop()); bjEnd(T); } else bjEnd(T); return T; }
  function bjEnd(T) { var p = bjVal(T.ph), nat = p === 21 && T.ph.length === 2, dn = bjVal(T.dh) === 21 && T.dh.length === 2;
    if (p <= 21 && !nat && !dn) while (bjVal(T.dh) < 17) T.dh.push(T.pile.pop());
    var d = bjVal(T.dh), pay = 0, r; if (p > 21) r = 'bust'; else if (nat && !dn) { r = 'blackjack'; pay = T.bet + Math.floor(T.bet * 1.5); } else if (dn && !nat) r = 'dealer blackjack'; else if (d > 21 || p > d) { r = 'win'; pay = T.bet * 2; } else if (p === d) { r = 'push'; pay = T.bet; } else r = 'lose';
    T.chips += pay; T.over = { r: r, pay: pay, p: p, d: d }; T.disc = T.disc.concat(T.ph, T.dh); }

  // ---------- Crazy Eights ----------
  // The stock reshuffles from the discard pile up to 3 times; after that, a player who can't play passes, and if everyone passes the fewest cards wins.
  function c8New(n, seed) { var R = rng(seed), T = { g: 'c8', n: n, _r: seed, pile: shuffle(deck(), R), disc: [], hands: [], cur: 0, suit: null, win: -1, passes: 0 };
    for (var i = 0; i < n; i++) T.hands.push([]); for (var k = 0; k < (n === 2 ? 7 : 5); k++) for (var j = 0; j < n; j++) T.hands[j].push(T.pile.pop());
    var top; do { top = T.pile.pop(); if (top.r === 8) T.pile.unshift(top); } while (top.r === 8); T.disc.push(top); T.suit = top.s; return T; }
  function c8Top(T) { return T.disc[T.disc.length - 1]; }
  function c8Ok(T, c) { var t = c8Top(T); return c.r === 8 || c.s === T.suit || c.r === t.r; }
  function c8Play(T, i, idx, suit) { if (T.win >= 0 || T.cur !== i) throw new Error('turn'); var c = T.hands[i][idx]; if (!c || !c8Ok(T, c)) throw new Error('illegal'); T.hands[i].splice(idx, 1); T.disc.push(c); T.suit = c.r === 8 ? (suit || c.s) : c.s; T.passes = 0; if (!T.hands[i].length) T.win = i; else T.cur = (i + 1) % T.n; return T; }
  function c8Draw(T, i, R) { if (T.win >= 0 || T.cur !== i) throw new Error('turn'); if (T.hands[i].some(function (c) { return c8Ok(T, c); })) throw new Error('must play'); var c = null; if (T.pile.length || (T.resh || 0) < 3) { if (!T.pile.length) T.resh = (T.resh || 0) + 1; c = draw(T, R || Math.random); } if (!c) { T.passes++; T.cur = (i + 1) % T.n; if (T.passes >= T.n) { var m = 0; T.hands.forEach(function (h, k) { if (h.length < T.hands[m].length) m = k; }); T.win = m; } return null; } T.hands[i].push(c); return c; }
  function c8AI(T, i, R) { var h = T.hands[i], ok = h.map(function (c, k) { return k; }).filter(function (k) { return c8Ok(T, h[k]); }); if (!ok.length) return ['draw']; ok.sort(function (a, b) { return (h[a].r === 8) - (h[b].r === 8); }); var k = ok[0], cnt = {}; h.forEach(function (c) { cnt[c.s] = (cnt[c.s] || 0) + 1; }); var s = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0] || 's'; return ['play', k, s]; }

  // ---------- Go Fish ----------
  function gfNew(n, seed) { var R = rng(seed), T = { g: 'gf', n: n, pile: shuffle(deck(), R), disc: [], hands: [], books: [], cur: 0, done: false };
    for (var i = 0; i < n; i++) { T.hands.push([]); T.books.push([]); } for (var k = 0; k < (n <= 3 ? 7 : 5); k++) for (var j = 0; j < n; j++) T.hands[j].push(T.pile.pop()); for (var q = 0; q < n; q++) gfBooks(T, q); return T; }
  function gfBooks(T, i) { var cnt = {}; T.hands[i].forEach(function (c) { cnt[c.r] = (cnt[c.r] || 0) + 1; }); Object.keys(cnt).forEach(function (r) { if (cnt[r] === 4) { T.books[i].push(+r); T.hands[i] = T.hands[i].filter(function (c) { return c.r !== +r; }); } }); }
  function gfRefill(T, i) { if (!T.hands[i].length && T.pile.length) T.hands[i].push(T.pile.pop()); }
  function gfAsk(T, i, tgt, r) { if (T.done || T.cur !== i || tgt === i) throw new Error('turn'); if (!T.hands[i].some(function (c) { return c.r === r; })) throw new Error('must hold rank'); var got = T.hands[tgt].filter(function (c) { return c.r === r; }), again = false, fished = null;
    if (got.length) { T.hands[tgt] = T.hands[tgt].filter(function (c) { return c.r !== r; }); T.hands[i] = T.hands[i].concat(got); again = true; } else if (T.pile.length) { fished = T.pile.pop(); T.hands[i].push(fished); again = fished.r === r; }
    gfBooks(T, i); gfRefill(T, i); gfRefill(T, tgt); var total = T.books.reduce(function (a, b) { return a + b.length; }, 0); if (total === 13) { T.done = true; return { got: got.length, fished: fished }; }
    if (!again || !T.hands[i].length) gfNext(T); return { got: got.length, fished: fished, again: again }; }
  function gfNext(T) { for (var k = 1; k <= T.n; k++) { var c = (T.cur + k) % T.n; gfRefill(T, c); if (T.hands[c].length) { T.cur = c; return; } } T.done = true; }
  function gfWin(T) { var m = Math.max.apply(null, T.books.map(function (b) { return b.length; })); return T.books.map(function (b, i) { return b.length === m ? i : -1; }).filter(function (i) { return i >= 0; }); }
  function gfAI(T, i, R) { var h = T.hands[i], cnt = {}; h.forEach(function (c) { cnt[c.r] = (cnt[c.r] || 0) + 1; }); var r = +Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0], opp = []; for (var k = 0; k < T.n; k++) if (k !== i && T.hands[k].length) opp.push(k); return [opp[Math.floor((R || Math.random)() * opp.length)], r]; }

  // ---------- Fiveline (original line-of-five board game) ----------
  // Board: 10 x 10, four free corners, every non-jack card face (48) appears exactly twice in our own arrangement.
  // Jacks are replaced by our own cards: "Wildfire" (J of diamonds/clubs) claims any open space; "Snuff" (J of hearts/spades) removes an opponent chip not in a finished line.
  function flBoard() { var faces = []; for (var s = 0; s < 4; s++) for (var r = 2; r <= 14; r++) if (r !== 11) faces.push(SU[s] + r); var a = shuffle(faces.slice(), rng(0x5f1e)), b = shuffle(faces.slice(), rng(0xa11e)), cells = a.concat(b), B = [], k = 0;
    for (var y = 0; y < 10; y++) for (var x = 0; x < 10; x++) B.push((x === 0 || x === 9) && (y === 0 || y === 9) ? 'free' : cells[k++]); return B; }
  var FLB = flBoard();
  var flKind = function (c) { return c.r === 11 ? (c.s === 'd' || c.s === 'c' ? 'wild' : 'snuff') : 'card'; };
  function flNew(n, teams, seed) { var R = rng(seed), T = { g: 'fl', n: n, teams: teams, team: [], pile: shuffle(deck(2), R), disc: [], hands: [], chips: Array(100).fill(-1), locked: Array(100).fill(false), lines: Array(teams).fill(0), cur: 0, win: -1, swapped: false, glow: [] };
    var hs = n <= 2 ? 7 : n <= 4 ? 6 : 5; for (var i = 0; i < n; i++) { T.team.push(i % teams); T.hands.push([]); } for (var k = 0; k < hs; k++) for (var j = 0; j < n; j++) T.hands[j].push(T.pile.pop()); return T; }
  var face = function (c) { return c.s + c.r; };
  function flSpots(T, c) { var k = flKind(c), out = []; for (var p = 0; p < 100; p++) { if (FLB[p] === 'free') continue; if (k === 'card' && FLB[p] === face(c) && T.chips[p] < 0) out.push(p); else if (k === 'wild' && T.chips[p] < 0) out.push(p); } return out; }
  function flSnuffable(T, i) { var me = T.team[i], out = []; for (var p = 0; p < 100; p++) if (T.chips[p] >= 0 && T.chips[p] !== me && !T.locked[p]) out.push(p); return out; }
  function flDead(T, c) { return flKind(c) === 'card' && !flSpots(T, c).length; }
  function flSwap(T, i, idx, R) { if (T.cur !== i || T.win >= 0) throw new Error('turn'); if (T.swapped) throw new Error('one swap per turn'); var c = T.hands[i][idx]; if (!c || !flDead(T, c)) throw new Error('not dead'); T.hands[i].splice(idx, 1); T.disc.push(c); var n = draw(T, R || Math.random); if (n) T.hands[i].push(n); T.swapped = true; return n; }
  var own = function (T, p, tm) { return p >= 0 && p < 100 && (FLB[p] === 'free' || T.chips[p] === tm); };
  function flLines(T, tm, at) { var x0 = at % 10, y0 = (at / 10) | 0, found = []; [[1, 0], [0, 1], [1, 1], [1, -1]].forEach(function (d) { var run = [at]; for (var s = 1; s < 10; s++) { var x = x0 + d[0] * s, y = y0 + d[1] * s; if (x < 0 || x > 9 || y < 0 || y > 9 || !own(T, y * 10 + x, tm)) break; run.push(y * 10 + x); } for (var s2 = 1; s2 < 10; s2++) { var x2 = x0 - d[0] * s2, y2 = y0 - d[1] * s2; if (x2 < 0 || x2 > 9 || y2 < 0 || y2 > 9 || !own(T, y2 * 10 + x2, tm)) break; run.unshift(y2 * 10 + x2); }
      if (run.length >= 5) { // count a new line if the run holds at most one already-locked chip (a line may share one chip with an earlier line)
        var lockedN = run.filter(function (p) { return T.locked[p] && FLB[p] !== 'free'; }).length, need = lockedN >= 5 ? 0 : 1; if (lockedN <= 1 || (run.length >= 9 && lockedN <= 5)) { var seg = run.slice(0, 5); if (run.length >= 9 && lockedN > 1) seg = run.slice(run.length - 5); if (seg.indexOf(at) < 0) seg = run.slice(Math.max(0, run.indexOf(at) - 4), Math.max(0, run.indexOf(at) - 4) + 5); found.push(seg); } } }); return found; }
  function flPlay(T, i, idx, pos) { if (T.cur !== i || T.win >= 0) throw new Error('turn'); var c = T.hands[i][idx]; if (!c) throw new Error('card'); var k = flKind(c), tm = T.team[i];
    if (k === 'snuff') { if (flSnuffable(T, i).indexOf(pos) < 0) throw new Error('illegal'); T.chips[pos] = -1; }
    else { if (flSpots(T, c).indexOf(pos) < 0) throw new Error('illegal'); T.chips[pos] = tm; var ls = flLines(T, tm, pos); ls.forEach(function (seg) { seg.forEach(function (p) { T.locked[p] = true; }); T.lines[tm]++; T.glow.push(seg); }); if (T.lines[tm] >= (T.teams === 3 ? 1 : 2)) T.win = tm; }
    T.hands[i].splice(idx, 1); T.disc.push(c); var n = draw(T, Math.random); if (n) T.hands[i].push(n); T.swapped = false; if (T.win < 0) T.cur = (i + 1) % T.n; return T; }
  function flAI(T, i, R) { var h = T.hands[i], tm = T.team[i], best = null;
    var score = function (p) { var s = 0, x0 = p % 10, y0 = (p / 10) | 0; [[1, 0], [0, 1], [1, 1], [1, -1]].forEach(function (d) { for (var s1 = -4; s1 <= 4; s1++) { if (!s1) continue; var x = x0 + d[0] * s1, y = y0 + d[1] * s1; if (x >= 0 && x < 10 && y >= 0 && y < 10 && own(T, y * 10 + x, tm)) s += 5 - Math.abs(s1); } }); return s + (R || Math.random)(); };
    h.forEach(function (c, k) { if (flKind(c) === 'snuff') { flSnuffable(T, i).forEach(function (p) { var v = score(p) * .6; if (!best || v > best[0]) best = [v, 'play', k, p]; }); return; } flSpots(T, c).forEach(function (p) { var v = score(p) - (flKind(c) === 'wild' ? 3 : 0); if (!best || v > best[0]) best = [v, 'play', k, p]; }); });
    if (!T.swapped) { var d = h.findIndex(function (c) { return flDead(T, c); }); if (d >= 0) return ['swap', d]; } return best ? best.slice(1) : ['pass']; }
  function flPass(T, i) { if (T.cur !== i) throw new Error('turn'); T.swapped = false; T.cur = (i + 1) % T.n; }

  // ---------- Trick-taking core (Hearts, Spades): 4 seats, 13 cards each ----------
  function tkDeal(T) { var R = rng(T._r + T.hand * 104729), d = shuffle(deck(), R); T.hands = [[], [], [], []]; for (var k = 0; k < 52; k++) T.hands[k % 4].push(d[k]); T.hands.forEach(function (h) { h.sort(function (a, b) { return SU.indexOf(a.s) - SU.indexOf(b.s) || a.r - b.r; }); }); T.trick = []; T.won = [[], [], [], []]; T.tricks = [0, 0, 0, 0]; T.broken = false; T.nTrick = 0; T.lead = -1; }
  function tkLegal(T, i) { var h = T.hands[i]; if (T.cur !== i || T.phase !== 'play') return []; var idx = h.map(function (_, k) { return k; });
    if (T.trick.length) { var ls = T.trick[0].c.s, f = idx.filter(function (k) { return h[k].s === ls; }); if (f.length) return f; if (T.g === 'hearts' && T.nTrick === 0) { var safe = idx.filter(function (k) { return !(h[k].s === 'h' || (h[k].s === 's' && h[k].r === 12)); }); if (safe.length) return safe; } return idx; }
    if (T.g === 'hearts' && T.nTrick === 0) return idx.filter(function (k) { return h[k].s === 'c' && h[k].r === 2; });
    var brk = T.g === 'hearts' ? 'h' : 's'; if (!T.broken) { var nb = idx.filter(function (k) { return h[k].s !== brk; }); if (nb.length) return nb; } return idx; }
  function tkPlay(T, i, k) { if (tkLegal(T, i).indexOf(k) < 0) throw new Error('illegal'); var c = T.hands[i].splice(k, 1)[0]; T.trick.push({ p: i, c: c }); if (c.s === (T.g === 'hearts' ? 'h' : 's')) T.broken = true; if (T.g === 'hearts' && c.s === 's' && c.r === 12) T.broken = T.broken;
    if (T.trick.length < 4) { T.cur = (i + 1) % 4; return null; }
    var ls = T.trick[0].c.s, w = T.trick[0]; T.trick.forEach(function (t) { var trump = T.g === 'spades' && t.c.s === 's'; var wt = T.g === 'spades' && w.c.s === 's'; if ((trump && !wt) || (t.c.s === w.c.s && t.c.r > w.c.r && (t.c.s === ls || trump))) w = t; });
    T.won[w.p] = T.won[w.p].concat(T.trick.map(function (t) { return t.c; })); T.tricks[w.p]++; T.lastTrick = T.trick; T.trick = []; T.nTrick++; T.cur = w.p; if (T.nTrick === 13) tkScore(T); return w.p; }
  function tkAI(T, i) { var L = tkLegal(T, i), h = T.hands[i]; if (!L.length) return -1; var by = function (f) { return L.slice().sort(f)[0]; };
    if (T.trick.length) { var ls = T.trick[0].c.s, hi = Math.max.apply(null, T.trick.filter(function (t) { return t.c.s === ls; }).map(function (t) { return t.c.r; })), fol = L.filter(function (k) { return h[k].s === ls; });
      if (T.g === 'hearts') { if (fol.length) { var under = fol.filter(function (k) { return h[k].r < hi; }); return under.length ? under.sort(function (a, b) { return h[b].r - h[a].r; })[0] : fol.sort(function (a, b) { return h[b].r - h[a].r; })[0]; } var q = L.filter(function (k) { return h[k].s === 's' && h[k].r === 12; }); if (q.length) return q[0]; return by(function (a, b) { return (h[b].s === 'h') - (h[a].s === 'h') || h[b].r - h[a].r; }); }
      if (fol.length) { var over = fol.filter(function (k) { return h[k].r > hi; }); return over.length && T.trick.length === 3 ? over.sort(function (a, b) { return h[a].r - h[b].r; })[0] : over.length && Math.random() < .6 ? over.sort(function (a, b) { return h[b].r - h[a].r; })[0] : fol.sort(function (a, b) { return h[a].r - h[b].r; })[0]; } return by(function (a, b) { return (h[b].s === 's') - (h[a].s === 's') ? ((T.tricks[i] < (T.bids ? T.bids[i] : 0)) ? (h[b].s === 's') - (h[a].s === 's') : (h[a].s === 's') - (h[b].s === 's')) : h[a].r - h[b].r; }); }
    return by(function (a, b) { return h[a].r - h[b].r; }); }
  function tkScore(T) { T.phase = 'scored'; var add = [0, 0, 0, 0];
    if (T.g === 'hearts') { var pts = T.won.map(function (w) { return w.reduce(function (a, c) { return a + (c.s === 'h' ? 1 : c.s === 's' && c.r === 12 ? 13 : 0); }, 0); }), moon = pts.indexOf(26); add = moon >= 0 ? pts.map(function (_, i) { return i === moon ? 0 : 26; }) : pts; T.last = { pts: pts, moon: moon }; for (var i = 0; i < 4; i++) T.score[i] += add[i]; if (Math.max.apply(null, T.score) >= 100) { var m = Math.min.apply(null, T.score); T.win = T.score.map(function (s, k) { return s === m ? k : -1; }).filter(function (k) { return k >= 0; }); } }
    else { for (var tm = 0; tm < 2; tm++) { var a = tm, b = tm + 2, s = 0, bid = 0, tk = 0; [a, b].forEach(function (p) { if (T.bids[p] === 0) s += T.tricks[p] === 0 ? 100 : -100; else { bid += T.bids[p]; tk += T.tricks[p]; } }); if (bid) { if (tk >= bid) { s += bid * 10 + (tk - bid); T.bags[tm] += tk - bid; if (T.bags[tm] >= 10) { T.bags[tm] -= 10; s -= 100; } } else s -= bid * 10; } T.score[tm] += s; add[tm] = s; }
      T.last = { add: add.slice(0, 2) }; if (T.score[0] >= 500 || T.score[1] >= 500) { if (T.score[0] !== T.score[1]) T.win = [T.score[0] > T.score[1] ? 0 : 1]; } else if (T.score[0] <= -200 || T.score[1] <= -200) T.win = [T.score[0] > T.score[1] ? 0 : 1]; }
    T.hand++; }
  function heNew(seed) { var T = { g: 'hearts', _r: seed, hand: 0, score: [0, 0, 0, 0], win: null }; heStart(T); return T; }
  function heStart(T) { tkDeal(T); T.passDir = [1, 3, 2, 0][T.hand % 4]; T.passSel = [null, null, null, null]; T.phase = T.passDir ? 'pass' : 'play'; if (!T.passDir) heLead(T); }
  function heLead(T) { T.phase = 'play'; for (var i = 0; i < 4; i++) if (T.hands[i].some(function (c) { return c.s === 'c' && c.r === 2; })) T.cur = i; }
  function hePass(T, i, ks) { if (T.phase !== 'pass' || ks.length !== 3 || new Set(ks).size !== 3 || ks.some(function (k) { return !T.hands[i][k]; })) throw new Error('pick 3'); T.passSel[i] = ks.slice();
    if (T.passSel.every(Boolean)) { var out = T.passSel.map(function (ks2, p) { return ks2.slice().sort(function (a, b) { return b - a; }).map(function (k) { return T.hands[p].splice(k, 1)[0]; }); }); out.forEach(function (cs, p) { var to = (p + T.passDir) % 4; T.hands[to] = T.hands[to].concat(cs); }); T.hands.forEach(function (h) { h.sort(function (a, b) { return SU.indexOf(a.s) - SU.indexOf(b.s) || a.r - b.r; }); }); heLead(T); } }
  function hePassAI(T, i) { var h = T.hands[i]; return h.map(function (_, k) { return k; }).sort(function (a, b) { var v = function (c) { return (c.s === 's' && c.r >= 12 ? 30 : 0) + (c.s === 'h' ? 10 : 0) + c.r; }; return v(h[b]) - v(h[a]); }).slice(0, 3); }
  function spNew(seed) { var T = { g: 'spades', _r: seed, hand: 0, score: [0, 0], bags: [0, 0], win: null }; spStart(T); return T; }
  function spStart(T) { tkDeal(T); T.phase = 'bid'; T.bids = [null, null, null, null]; T.dealer = T.hand % 4; T.cur = (T.dealer + 1) % 4; }
  function spBid(T, i, b) { if (T.phase !== 'bid' || T.cur !== i || !(b >= 0 && b <= 13)) throw new Error('bid'); T.bids[i] = b | 0; T.cur = (i + 1) % 4; if (T.bids.every(function (x) { return x != null; })) { T.phase = 'play'; T.cur = (T.dealer + 1) % 4; } }
  function spBidAI(T, i) { var h = T.hands[i], v = 0; h.forEach(function (c) { if (c.r === 14) v += 1; else if (c.r === 13 && h.filter(function (x) { return x.s === c.s; }).length > 1) v += .8; if (c.s === 's' && c.r >= 10 && c.r < 13) v += .5; }); v += Math.max(0, h.filter(function (c) { return c.s === 's'; }).length - 3) * .7; return Math.max(1, Math.round(v)); }
  // ---------- Rummy (basic): sets and runs of 3+, lay off, go out by emptying your hand ----------
  // The stock is rebuilt from the discard pile up to 3 times; if it runs out a 4th time the hand ends and the lowest deadwood wins the difference.
  var rmVal = function (c) { return c.r === 14 ? 1 : Math.min(10, c.r); };
  var low = function (c) { return c.r === 14 ? 1 : c.r; };
  function rmValid(cs) { if (cs.length < 3) return false; if (cs.every(function (c) { return c.r === cs[0].r; })) return cs.length <= 4; if (!cs.every(function (c) { return c.s === cs[0].s; })) return false; var tryRun = function (f) { var v = cs.map(f).sort(function (a, b) { return a - b; }); for (var i = 1; i < v.length; i++) if (v[i] !== v[i - 1] + 1) return false; return true; }; return tryRun(low) || tryRun(function (c) { return c.r; }); }
  function rmNew(n, seed) { var R = rng(seed), T = { g: 'rummy', n: n, pile: shuffle(deck(), R), disc: [], hands: [], melds: [], cur: 0, step: 'draw', win: -1, score: Array(n).fill(0) }; for (var i = 0; i < n; i++) T.hands.push([]); for (var k = 0; k < (n === 2 ? 10 : 7); k++) for (var j = 0; j < n; j++) T.hands[j].push(T.pile.pop()); T.disc.push(T.pile.pop()); return T; }
  function rmDraw(T, i, fromDisc, R) { if (T.cur !== i || T.step !== 'draw' || T.win >= 0) throw new Error('turn'); var c; if (fromDisc) { if (!T.disc.length) throw new Error('empty'); c = T.disc.pop(); T.taken = c; } else { if (!T.pile.length) { T.resh = (T.resh || 0) + 1; if (T.resh > 3) { var dw = T.hands.map(function (h) { return h.reduce(function (a, c2) { return a + rmVal(c2); }, 0); }), lo = dw.indexOf(Math.min.apply(null, dw)); T.win = lo; T.stall = true; T.pts = dw.reduce(function (a, v, p) { return a + (p === lo ? 0 : v); }, 0) - dw[lo] * (T.n - 1); T.pts = Math.max(0, T.pts); T.score[lo] += T.pts; return null; } var top = T.disc.pop(); T.pile = shuffle(T.disc, R || Math.random); T.disc = top ? [top] : []; } c = T.pile.pop(); T.taken = null; if (!c) throw new Error('no cards'); } T.hands[i].push(c); T.step = 'play'; return c; }
  function rmMeld(T, i, ks) { if (T.cur !== i || T.step !== 'play') throw new Error('turn'); var cs = ks.map(function (k) { return T.hands[i][k]; }); if (cs.some(function (c) { return !c; }) || !rmValid(cs)) throw new Error('not a meld'); ks.slice().sort(function (a, b) { return b - a; }).forEach(function (k) { T.hands[i].splice(k, 1); }); T.melds.push({ by: i, cs: cs }); if (T.taken && cs.indexOf(T.taken) >= 0) T.taken = null; rmOut(T, i); }
  function rmLay(T, i, k, m) { if (T.cur !== i || T.step !== 'play') throw new Error('turn'); var c = T.hands[i][k], M = T.melds[m]; if (!c || !M || !rmValid(M.cs.concat([c]))) throw new Error('does not fit'); T.hands[i].splice(k, 1); M.cs.push(c); if (T.taken === c) T.taken = null; rmOut(T, i); }
  function rmDiscard(T, i, k) { if (T.cur !== i || T.step !== 'play') throw new Error('turn'); var c = T.hands[i][k]; if (!c) throw new Error('card'); if (T.taken === c && T.hands[i].length > 1) throw new Error('cannot discard the card you just took'); T.hands[i].splice(k, 1); T.disc.push(c); T.taken = null; if (!rmOut(T, i)) { T.cur = (i + 1) % T.n; T.step = 'draw'; } }
  function rmOut(T, i) { if (T.hands[i].length) return false; T.win = i; var pts = 0; T.hands.forEach(function (h, p) { if (p !== i) pts += h.reduce(function (a, c) { return a + rmVal(c); }, 0); }); T.score[i] += pts; T.pts = pts; return true; }
  function rmFind(h) { var best = null, n = h.length; for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) for (var c = b + 1; c < n; c++) { var ks = [a, b, c]; if (rmValid(ks.map(function (k) { return h[k]; }))) { for (var d = 0; d < n; d++) if (ks.indexOf(d) < 0 && rmValid(ks.concat([d]).map(function (k) { return h[k]; }))) { ks = ks.concat([d]); break; } if (!best || ks.length > best.length) best = ks; } } return best; }
  function rmAI(T, i) { var h = T.hands[i]; if (T.step === 'draw') { var top = T.disc[T.disc.length - 1]; return ['draw', !!(top && rmFind(h.concat([top])) && rmFind(h.concat([top])).indexOf(h.length) >= 0)]; }
    var m = rmFind(h); if (m) return ['meld', m]; for (var k = 0; k < h.length; k++) for (var j = 0; j < T.melds.length; j++) if (h[k] !== T.taken || h.length === 1) { if (rmValid(T.melds[j].cs.concat([h[k]]))) return ['lay', k, j]; }
    var ord = h.map(function (_, k) { return k; }).filter(function (k) { return h[k] !== T.taken || h.length === 1; }).sort(function (a, b) { return rmVal(h[b]) - rmVal(h[a]); }); return ['discard', ord[0]]; }

  var api = { rng: rng, deck: deck, shuffle: shuffle, draw: draw, nm: nm, rank5: rank5, best7: best7, cmp: cmp, CAT: CAT, hNew: hNew, hDeal: hDeal, hLegal: hLegal, hAct: hAct, hAI: hAI, bjVal: bjVal, bjNew: bjNew, bjDeal: bjDeal, bjLegal: bjLegal, bjAct: bjAct, c8New: c8New, c8Top: c8Top, c8Ok: c8Ok, c8Play: c8Play, c8Draw: c8Draw, c8AI: c8AI, gfNew: gfNew, gfAsk: gfAsk, gfWin: gfWin, gfAI: gfAI, FLB: FLB, flKind: flKind, flNew: flNew, flSpots: flSpots, flSnuffable: flSnuffable, flDead: flDead, flSwap: flSwap, flPlay: flPlay, flAI: flAI, flPass: flPass, tkLegal: tkLegal, tkPlay: tkPlay, tkAI: tkAI, heNew: heNew, heStart: heStart, hePass: hePass, hePassAI: hePassAI, spNew: spNew, spStart: spStart, spBid: spBid, spBidAI: spBidAI, rmValid: rmValid, rmNew: rmNew, rmDraw: rmDraw, rmMeld: rmMeld, rmLay: rmLay, rmDiscard: rmDiscard, rmAI: rmAI, rmFind: rmFind, rmVal: rmVal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else { root.IC = root.IC || {}; root.IC.cardsR = api; }
})(this);
