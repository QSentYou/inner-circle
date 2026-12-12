// Shardbound Saga 0.5.0: an original isometric tactics RPG on the shared engine (IC.engine).
// Height-level tile battlefields, painted chibi units (idle bob, hop to move, swing to attack), turn-order bar,
// rune-circle spells, crystal bursts, bouncing damage numbers, storybook world map, drop-in co-op for up to 6 (AI covers absent players).
(function () {
  'use strict';
  var IC = window.IC, E = IC.engine; if (!E) return;
  var esc = function (s) { return IC.ui.esc(s); }, meId = function () { return IC.ui.me && IC.ui.me.id; };
  var JOBS = {
    squire: { n: 'Squire', img: 'squire', hp: 62, atk: 14, def: 9, mag: 3, spd: 9, mv: 4, jmp: 2, rng: 1, sk: ['Rally Cry', 'buff', 0, 0, '#ffd84a'], ds: 'Sturdy front line. Rallies allies.' },
    archer: { n: 'Archer', img: 'archer', hp: 46, atk: 13, def: 5, mag: 3, spd: 11, mv: 4, jmp: 2, rng: 4, sk: ['Arrow Rain', 'dmg', 4, 1, '#9cff7a'], ds: 'Long range. Height adds reach.' },
    whitemage: { n: 'White Mage', img: 'whitemage', hp: 42, atk: 6, def: 5, mag: 13, spd: 9, mv: 3, jmp: 1, rng: 1, sk: ['Mending Light', 'heal', 4, 1, '#fff6a8'], ds: 'Heals the party in an area.' },
    blackmage: { n: 'Black Mage', img: 'blackmage', hp: 38, atk: 5, def: 4, mag: 16, spd: 8, mv: 3, jmp: 1, rng: 1, sk: ['Ember Rune', 'dmg', 4, 1, '#ff7a3a'], ds: 'Fire runes that hit an area.' },
    thief: { n: 'Thief', img: 'thief', hp: 44, atk: 12, def: 5, mag: 4, spd: 14, mv: 5, jmp: 3, rng: 1, sk: ['Shadow Pilfer', 'steal', 1, 0, '#c27bff'], ds: 'Fastest. Steals loot from foes.' },
    lancer: { n: 'Lancer', img: 'lancer', hp: 56, atk: 15, def: 8, mag: 3, spd: 10, mv: 4, jmp: 4, rng: 1, sk: ['Skyfall Strike', 'leap', 3, 0, '#7fd8ff'], ds: 'Leaps onto foes from above.' }
  };
  var FOES = { goblin: ['Bramble Goblin', 34, 11, 4, 2, 9, 4, 2, 1], slime: ['Moss Jelly', 30, 9, 3, 4, 7, 3, 1, 1], wolf: ['Dusk Wolf', 40, 13, 4, 2, 13, 5, 2, 1], skeleton: ['Rattle Knight', 48, 14, 8, 2, 8, 3, 2, 1], golem: ['Moss Colossus', 160, 20, 12, 6, 6, 3, 2, 1], dragon: ['Ember Wyrmling', 190, 22, 10, 18, 10, 4, 4, 2] };
  var REG = [
    { id: 'meadow', n: 'Windmill Meadow', x: 10, y: 37, top: ['#6fae4a', '#5b9a3c'], side: '#6b4a2e', foes: ['slime', 'slime', 'goblin'], h: 1 },
    { id: 'wood', n: 'Whispering Wood', x: 30, y: 32, top: ['#3f7d3a', '#346b30'], side: '#4a3422', foes: ['goblin', 'wolf', 'goblin', 'slime'], h: 2 },
    { id: 'cavern', n: 'Frostvein Cavern', x: 50, y: 22, top: ['#b9d8ea', '#9cc4dc'], side: '#51697d', foes: ['wolf', 'skeleton', 'wolf', 'skeleton'], h: 3 },
    { id: 'canyon', n: 'Sunscar Canyon', x: 63, y: 55, top: ['#d9a75a', '#c79248'], side: '#8a5a2e', foes: ['skeleton', 'goblin', 'skeleton', 'wolf'], h: 3 },
    { id: 'cinder', n: 'Cinderhold', x: 72, y: 28, top: ['#4a4040', '#3a3232'], side: '#2a1e1e', foes: ['skeleton', 'skeleton', 'golem'], h: 3, boss: 'golem', lava: 1 },
    { id: 'ruins', n: 'Starfall Ruins', x: 89, y: 40, top: ['#8a7ab8', '#77689f'], side: '#3e3460', foes: ['skeleton', 'wolf', 'skeleton', 'dragon'], h: 3, boss: 'dragon' }
  ];
  var N = 8, TW = 64, TH = 32, HS = 14;
  var st = null, main = null, raf = 0, coop = null;
  var prog = function () { return E.LS('tac', { won: [], party: ['squire', 'archer', 'whitemage', 'blackmage'] }); };
  var saveProg = function (p) { E.SV('tac', p); };
  // ---------------- world map ----------------
  function worldMap(m) {
    main = m || main; stop(); E.music.play('map'); var p = prog();
    main.innerHTML = '<div class="view tac">' + E.chrome('Shardbound Saga') + '<div class="tac-map"><img class="tac-mapimg" alt="Storybook map of the realm" src="img/tac/worldmap.webp">' +
      REG.map(function (r, i) { var open = i === 0 || p.won.indexOf(REG[i - 1].id) >= 0, won = p.won.indexOf(r.id) >= 0; return '<button class="tac-node' + (won ? ' won' : '') + (open ? '' : ' locked') + (r.boss ? ' boss' : '') + '" data-r="' + i + '" style="left:' + r.x + '%;top:' + r.y + '%" aria-label="' + esc(r.n) + (open ? '' : ' (locked)') + '"><i></i><span>' + esc(r.n) + '</span></button>'; }).join('') + '</div>' +
      '<div class="tac-bar"><div><b>Your party</b><div class="tac-party">' + p.party.map(function (j) { return '<img alt="' + JOBS[j].n + '" title="' + JOBS[j].n + '" src="img/tac/' + JOBS[j].img + '.webp">'; }).join('') + '</div></div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn g s" id="tparty">Change party</button><button class="btn s" id="tcoop">Party battle (up to 6)</button><button class="btn g s" id="traid">Drop-in raid</button></div></div>' +
      '<p class="xs mut">Tap a place on the map to battle there. Clear it to open the next. Party battles let up to 6 members drop in and out; the AI plays anyone who steps away, so nobody waits.</p></div>';
    E.wire(main); IC.ui.footer && main.querySelector('.view').insertAdjacentHTML('beforeend', IC.ui.footer());
    main.querySelectorAll('.tac-node').forEach(function (b) { b.onclick = function () { if (b.classList.contains('locked')) { E.sfx('select'); return IC.ui.toast('Clear the place before it first.'); } E.sfx('select'); battle(+b.dataset.r, null); }; });
    main.querySelector('#tparty').onclick = partyPick; main.querySelector('#traid').onclick = function () { IC.go('raid'); };
    main.querySelector('#tcoop').onclick = function () { var p2 = prog(), i = Math.max(0, Math.min(REG.length - 1, p2.won.length)); battle(i, { coop: true }); };
  }
  function partyPick() {
    var p = prog(), sel = p.party.slice();
    IC.ui.modal('<h2>Choose 4 jobs</h2><div class="tac-jobs">' + Object.keys(JOBS).map(function (k) { var j = JOBS[k]; return '<button class="tac-job' + (sel.indexOf(k) >= 0 ? ' on' : '') + '" data-j="' + k + '"><img alt="" src="img/tac/' + j.img + '.webp"><b>' + j.n + '</b><span class="xs mut">' + j.ds + '</span><span class="xs">Skill: ' + j.sk[0] + '</span></button>'; }).join('') + '</div><button class="btn" id="tok">Save party</button>', function (md, close) {
      md.querySelectorAll('.tac-job').forEach(function (b) { b.onclick = function () { var k = b.dataset.j, i = sel.indexOf(k); if (i >= 0) sel.splice(i, 1); else { if (sel.length >= 4) sel.shift(); sel.push(k); } md.querySelectorAll('.tac-job').forEach(function (o) { o.classList.toggle('on', sel.indexOf(o.dataset.j) >= 0); }); E.sfx('select'); }; });
      md.querySelector('#tok').onclick = function () { if (sel.length < 1) return; p.party = sel; saveProg(p); close(); worldMap(); };
    });
  }
  // ---------------- battlefield ----------------
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function genMap(r, seed) { var R = rnd(seed), g = []; for (var y = 0; y < N; y++) { g.push([]); for (var x = 0; x < N; x++) { var h = Math.round((Math.sin(x * .9 + seed) + Math.cos(y * .7 + seed * .3) + 2) / 4 * r.h + (R() < .15 ? 1 : 0)); g[y].push({ h: Math.max(0, Math.min(4, h)), w: (r.id === 'meadow' || r.id === 'canyon') && h === 0 && R() < .5, lava: r.lava && h === 0 && R() < .5, v: R() }); } } return g; }
  function mkUnit(id, job, team, x, y, lvl, owner) { var j = JOBS[job]; return { id: id, job: job, name: j.n, img: j.img, team: team, x: x, y: y, hp: j.hp + lvl * 6, mhp: j.hp + lvl * 6, atk: j.atk + lvl * 2, def: j.def + lvl, mag: j.mag + lvl * 2, spd: j.spd, mv: j.mv, jmp: j.jmp, rng: j.rng, ct: Math.random() * 40, owner: owner || null, ph: Math.random() * 6, ox: 0, oy: 0, oz: 0, rot: 0 }; }
  function mkFoe(id, k, x, y, lvl) { var f = FOES[k]; return { id: id, job: k, name: f[0], img: k, team: 'e', x: x, y: y, hp: f[1] + lvl * 8, mhp: f[1] + lvl * 8, atk: f[2] + lvl * 2, def: f[3] + lvl, mag: f[4] + lvl * 2, spd: f[5], mv: f[6], jmp: f[7], rng: f[8], ct: Math.random() * 40, boss: k === 'golem' || k === 'dragon', ph: Math.random() * 6, ox: 0, oy: 0, oz: 0, rot: 0 }; }
  function battle(ri, opt) {
    stop(); var r = REG[ri], p = prog(), lvl = ri, seed = 7 + ri * 31 + (opt && opt.coop ? 999 : 0);
    st = { r: r, ri: ri, g: genMap(r, seed), u: [], sel: null, mode: null, busy: false, log: [], coop: !!(opt && opt.coop), t0: performance.now(), decals: [] };
    var party = st.coop ? coopParty(p) : p.party.map(function (j) { return { job: j, owner: meId() }; });
    party.forEach(function (q, i) { st.u.push(mkUnit('p' + i, q.job, 'p', i % 2, 2 + i, lvl, q.owner)); });
    r.foes.forEach(function (k, i) { st.u.push(mkFoe('e' + i, k, N - 1 - (i % 2), 1 + i * 2 % N, lvl)); });
    st.u.forEach(function (u) { st.g[u.y][u.x].w = false; st.g[u.y][u.x].lava = false; });
    main.innerHTML = '<div class="view tac">' + E.chrome(r.n) + '<div class="tac-order" id="tord"></div><div class="tac-field" id="tfield"><canvas id="tcv"></canvas><div class="tac-fx" id="tfx"></div><div class="tac-cam" role="toolbar" aria-label="Camera"><button data-c="l" aria-label="Rotate board left" title="Rotate left (Q)">' + ICO.l + '</button><button data-c="r" aria-label="Rotate board right" title="Rotate right (E)">' + ICO.r + '</button><button data-c="t" aria-label="High or low camera" title="Tilt (T)">' + ICO.t + '</button><button data-c="z" aria-label="Reset camera" title="Reset (0)">' + ICO.z + '</button></div></div><div class="xs mut tac-camhint">Twist two fingers or swipe sideways to turn the board · pinch to zoom · desktop: Q / E turn, T tilt, wheel zoom</div><div class="tac-cmd" id="tcmd"></div><div class="row" style="gap:8px;margin-top:6px"><button class="btn g s" id="tback">World map</button><span class="sp"></span><span class="xs mut" id="tinfo"></span></div></div>';
    E.wire(main); main.querySelector('.view').insertAdjacentHTML('beforeend', IC.ui.footer());
    main.querySelector('#tback').onclick = function () { if (coop) coop.leave(); worldMap(); };
    var cv = main.querySelector('#tcv'); camGestures(cv); main.querySelectorAll('.tac-cam [data-c]').forEach(function (b) { b.onclick = function () { var c = b.dataset.c; if (c === 'l') rotate(-1); else if (c === 'r') rotate(1); else if (c === 't') tilt(); else camReset(); }; });
    cv.onclick = function (e) { if (performance.now() - (st.supp || 0) < 350) return; var b = cv.getBoundingClientRect(); tap((e.clientX - b.left) * (cv.width / b.width), (e.clientY - b.top) * (cv.height / b.height)); };
    layout(); addEventListener('resize', layout); E.music.play(r.boss ? 'boss' : 'battle'); E.fx.banner(main.querySelector('#tfx'), r.n, 'big');
    if (st.coop) coopJoin(); loop(); setTimeout(nextTurn, 900);
  }
  var ICO = { l: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 3v5h5"/></svg>', r: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3v5h-5"/></svg>', t: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M12 4 21 9l-9 5-9-5z"/><path d="M3 14l9 5 9-5"/></svg>', z: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>' };
  function camGestures(cv) { var pts = {}, g0 = null, sw = null; cv.style.touchAction = 'pan-y';
    cv.addEventListener('pointerdown', function (e) { pts[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(pts); if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]]; g0 = { ang: Math.atan2(b[1] - a[1], b[0] - a[0]), d: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, z: cam.tz, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, px: cam.px, py: cam.py, done: false }; sw = null; } else if (ids.length === 1) sw = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    cv.addEventListener('pointermove', function (e) { if (!pts[e.pointerId]) return; pts[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(pts); if (ids.length !== 2 || !g0) return; var a = pts[ids[0]], b = pts[ids[1]], an = Math.atan2(b[1] - a[1], b[0] - a[0]), d = Math.hypot(b[0] - a[0], b[1] - a[1]), da = an - g0.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      if (!g0.done && Math.abs(da) > .55) { rotate(da > 0 ? 1 : -1); g0.done = true; } cam.tz = Math.max(.8, Math.min(2.2, g0.z * d / g0.d)); var r = cv.getBoundingClientRect(), f = cv.width / r.width / SC; cam.px = g0.px + ((a[0] + b[0]) / 2 - g0.mx) * f; cam.py = g0.py + ((a[1] + b[1]) / 2 - g0.my) * f; clampPan(); st.panDirty = 1; st.supp = performance.now(); e.preventDefault(); });
    var up = function (e) { var s0 = sw; delete pts[e.pointerId]; if (Object.keys(pts).length < 2) g0 = null; if (s0 && e.type === 'pointerup') { var dx = e.clientX - s0.x, dy = e.clientY - s0.y; if (Math.abs(dx) > 60 && Math.abs(dy) < 45 && performance.now() - s0.t < 600) { rotate(dx > 0 ? 1 : -1); st.supp = performance.now(); } } sw = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) { e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false }); }
  document.addEventListener('keydown', function (e) { if (!st || !main || !main.querySelector('#tcv') || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return; var k = (e.key || '').toLowerCase(); if (k === 'q') rotate(-1); else if (k === 'e') rotate(1); else if (k === 't') tilt(); else if (k === '+' || k === '=') zoom(1.15); else if (k === '-') zoom(1 / 1.15); else if (k === '0') camReset(); else return; e.preventDefault(); });
  function coopParty(p) { var ps = (coop && coop.players) || [meId()]; var jobs = Object.keys(JOBS); var out = ps.slice(0, 6).map(function (id, i) { return { job: i === 0 ? p.party[0] : jobs[i % jobs.length], owner: id }; }); while (out.length < 4) out.push({ job: p.party[out.length] || jobs[out.length], owner: null }); return out; }
  var SC = 1, OX = 0, OY = 0;
  var cam = { a: 0, ta: 0, ti: 1, tti: 1, z: 1, tz: 1, px: 0, py: 0, last: 0 };
  function camMoving() { return Math.abs(cam.a - cam.ta) > .002 || Math.abs(cam.ti - cam.tti) > .003 || Math.abs(cam.z - cam.tz) > .003; }
  function rotate(d) { cam.ta += d * Math.PI / 2; E.sfx('select'); }
  function tilt() { cam.tti = cam.tti > .5 ? 0 : 1; E.sfx('select'); }
  function clampPan() { var m = 300 * (cam.tz - 1) + 10; cam.px = Math.max(-m, Math.min(m, cam.px)); cam.py = Math.max(-m * .7, Math.min(m * .7, cam.py)); }
  function zoom(f) { cam.tz = Math.max(.8, Math.min(2.2, cam.tz * f)); if (cam.tz <= 1.01) { cam.px = cam.py = 0; } clampPan(); }
  function camReset() { cam.ta = Math.round(cam.ta / (Math.PI / 2)) * (Math.PI / 2); cam.tz = 1; cam.px = cam.py = 0; }
  function rot(x, y) { var c = (N - 1) / 2, dx = x - c, dy = y - c, cs = Math.cos(cam.a), sn = Math.sin(cam.a); return [dx * cs - dy * sn, dx * sn + dy * cs]; }
  function depth(x, y) { var r = rot(x, y); return r[0] + r[1]; }
  function V_() { return .4 + .2 * cam.ti; }
  function layout() { if (!st) return; var cv = main.querySelector('#tcv'); if (!cv) return; var w = Math.min(main.querySelector('#tfield').clientWidth, 900), dpr = Math.min(2, devicePixelRatio || 1); var need = N * TW + 20; SC = w / need; var hh = Math.round(w * .7); cv.style.width = w + 'px'; cv.style.height = hh + 'px'; cv.width = w * dpr; cv.height = hh * dpr; SC = SC * dpr; OX = cv.width / 2; OY = cv.height * .5 + 22 * SC; st.terrain = null; }
  function iso(x, y, h) { var r = rot(x, y), S = SC * cam.z, HK = 1.15 - .35 * cam.ti; return [OX + cam.px * SC + (r[0] - r[1]) * TW / 2 * S, OY + cam.py * SC + (r[0] + r[1]) * TW / 2 * V_() * S - h * HS * HK * S]; }
  function quad(x, y, h) { return [iso(x - .5, y - .5, h), iso(x + .5, y - .5, h), iso(x + .5, y + .5, h), iso(x - .5, y + .5, h)]; }
  function inPoly(px, py, q) { var sg = 0; for (var i = 0; i < 4; i++) { var a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]); if (c !== 0) { if (sg && Math.sign(c) !== sg) return false; sg = Math.sign(c); } } return true; }
  function poly(x, q) { x.beginPath(); x.moveTo(q[0][0], q[0][1]); for (var i = 1; i < q.length; i++) x.lineTo(q[i][0], q[i][1]); x.closePath(); }
  function shade(c, k) { var n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return 'rgb(' + Math.min(255, r * k | 0) + ',' + Math.min(255, g * k | 0) + ',' + Math.min(255, b * k | 0) + ')'; }
  var NRM = [[0, -1], [1, 0], [0, 1], [-1, 0]], CC = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]];
  function drawTile(x, xx, yy) { var t = st.g[yy][xx], r = st.r, S = SC * cam.z, top = t.ice ? '#cfeeff' : t.w ? '#3a7fc0' : t.lava ? '#ff6a1a' : r.top[(xx + yy) % 2], q = quad(xx, yy, t.h), b = quad(xx, yy, -1), cs = Math.cos(cam.a), sn = Math.sin(cam.a);
    for (var e = 0; e < 4; e++) { var n = NRM[e], nr = n[0] * cs - n[1] * sn, nd = n[0] * sn + n[1] * cs; if (nr + nd <= .01) continue; var k = .69 - .11 * (nr - nd), e2 = (e + 1) % 4; poly(x, [q[e], q[e2], b[e2], b[e]]); x.fillStyle = shade(r.side, k); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; for (var lv = 1; lv <= t.h; lv++) { var A = iso(xx + CC[e][0], yy + CC[e][1], t.h - lv), B = iso(xx + CC[e2][0], yy + CC[e2][1], t.h - lv); x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.stroke(); } }
    poly(x, q); var gr = x.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]); gr.addColorStop(0, shade(top, 1.18)); gr.addColorStop(1, shade(top, .92)); x.fillStyle = gr; x.fill();
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 1; x.stroke();
    if (!t.w && !t.lava && !t.ice) { var R = rnd(1 + xx * 13 + yy * 7); for (var d = 0; d < 7; d++) { var P = iso(xx + R() - .5, yy + R() - .5, t.h); x.fillStyle = 'rgba(0,0,0,' + (.06 + R() * .08) + ')'; x.fillRect(P[0], P[1], 2 * S, 1.4 * S); } }
    var ds = st.dmap && st.dmap[xx + ',' + yy]; if (ds) { x.save(); poly(x, q); x.clip(); var V = V_(); ds.forEach(function (dc) { var P = iso(dc.x, dc.y, t.h); x.globalAlpha = dc.a; x.fillStyle = dc.c; x.beginPath(); x.ellipse(P[0], P[1], dc.r * S, dc.r * S * V * 1.6, 0, 0, 6.28); x.fill(); }); x.restore(); }
  }
  function tiles() { var L = []; for (var yy = 0; yy < N; yy++) for (var xx = 0; xx < N; xx++) L.push([xx, yy, depth(xx, yy)]); return L.sort(function (a, b) { return a[2] - b[2]; }); }
  function drawTerrain() {
    var cv = main.querySelector('#tcv'), c = st.tcv || document.createElement('canvas'); st.tcv = c; if (c.width !== cv.width || c.height !== cv.height) { c.width = cv.width; c.height = cv.height; } var x = c.getContext('2d');
    var bg = x.createLinearGradient(0, 0, 0, c.height); bg.addColorStop(0, '#141a2e'); bg.addColorStop(1, '#0a0d18'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
    st.dmap = {}; (st.decals || []).forEach(function (d) { var k = Math.round(d.x) + ',' + Math.round(d.y); (st.dmap[k] = st.dmap[k] || []).push(d); });
    tiles().forEach(function (T) { drawTile(x, T[0], T[1]); });
    st.terrain = c;
  }
  function decal(x, y, r, c, a) { st.decals = st.decals || []; st.decals.push({ x: x, y: y, r: r, c: c, a: a == null ? .8 : a }); if (st.decals.length > (E.tier && E.tier() === 'desktop' ? 260 : 140)) st.decals.shift(); st.terrain = null; }
  // ---------------- gore (shared toggle, on by default) ----------------
  function gore(t, big) { if (!E.gore || !E.gore()) return; for (var i = 0; i < (big ? 9 : 5); i++) { var a = Math.random() * 6.28, d = Math.random() * .38; decal(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, (2 + Math.random() * 5) / 30, 'rgb(' + (110 + Math.random() * 50 | 0) + ',8,12)', .5 + Math.random() * .4); } var P = scr(t); E.fx.gibs && E.fx.gibs(main.querySelector('#tfx'), P[0], P[1], big); }
  var imgs = {}; function img(k) { if (!imgs[k]) { imgs[k] = new Image(); imgs[k].src = 'img/tac/' + k + '.webp'; } return imgs[k]; }
  function drawUnit(x, u, now, ghost) { var t = st.g[u.y][u.x], P = iso(u.x + u.ox, u.y + u.oy, t.h + u.oz), im = img(u.img), S = SC * cam.z, sz = (u.boss ? 92 : 54) * S, bob = Math.sin(now / 260 + u.ph) * 1.6 * S;
    if (!ghost) { x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(P[0], P[1] + 2 * S, sz * .32, sz * .12, 0, 0, 6.28); x.fill();
      if (st.cur === u) { x.strokeStyle = '#ffd84a'; x.lineWidth = 2 * S; x.beginPath(); x.ellipse(P[0], P[1] + 2 * S, sz * .4, sz * .16, 0, 0, 6.28); x.stroke(); } }
    if (im.complete && im.naturalWidth) { var w = sz * im.naturalWidth / Math.max(im.naturalWidth, im.naturalHeight), h = sz * im.naturalHeight / Math.max(im.naturalWidth, im.naturalHeight); x.save(); x.translate(P[0] + (u.kx || 0) * S, P[1] + bob - (u.hop || 0) * S); x.rotate(u.rot || 0); var face = u.team === 'e' && !u.boss ? -1 : 1; if (Math.cos(cam.ta + Math.PI / 4) < -.1) face = -face; x.scale(face, 1);
      if (ghost) { x.globalAlpha = .42; x.filter = u.team === 'p' ? 'brightness(0) invert(1) sepia(1) saturate(4) hue-rotate(170deg)' : 'brightness(0) invert(1) sepia(1) saturate(6) hue-rotate(-40deg)'; }
      else if (u.hurt && now - u.hurt < 180) x.filter = 'brightness(2.4)'; else if (u.tint && now < u.tintT) x.filter = u.tint;
      x.drawImage(im, -w / 2, -h, w, h); x.restore(); }
    if (!ghost) { var bw = 30 * S; x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(P[0] - bw / 2, P[1] - sz - 8 * S, bw, 4 * S); x.fillStyle = u.team === 'p' ? '#5fe08a' : '#ff5a5a'; x.fillRect(P[0] - bw / 2, P[1] - sz - 8 * S, bw * Math.max(0, u.hp / u.mhp), 4 * S); }
  }
  function udepth(u) { return depth(u.x + u.ox, u.y + u.oy) + .05; }
  function loop() {
    cancelAnimationFrame(raf); raf = requestAnimationFrame(function fr(now) {
      var cv = main && main.querySelector('#tcv'); if (!cv || !st) return;
      var tp = now - (cam.last || now); cam.last = now; var k = Math.min(1, tp / 1000 * 8);
      if (camMoving()) { cam.a += (cam.ta - cam.a) * k; cam.ti += (cam.tti - cam.ti) * k; cam.z += (cam.tz - cam.z) * k; if (!camMoving()) { cam.a = cam.ta; cam.ti = cam.tti; cam.z = cam.tz; } st.terrain = null; }
      if (st.panDirty) { st.panDirty = 0; st.terrain = null; }
      if (!st.terrain) drawTerrain(); var x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#0a0d18'; x.fillRect(0, 0, cv.width, cv.height);
      var sh = st.shake || 0; if (sh > .3) { x.translate((Math.random() - .5) * sh * SC, (Math.random() - .5) * sh * SC); st.shake *= .88; } else st.shake = 0;
      x.drawImage(st.terrain, 0, 0);
      (st.hl || []).forEach(function (h) { var t = st.g[h[1]][h[0]], q = quad(h[0], h[1], t.h); poly(x, q); x.fillStyle = st.mode === 'move' ? 'rgba(90,190,255,' + (.28 + Math.sin(now / 200) * .08) + ')' : 'rgba(255,90,90,' + (.3 + Math.sin(now / 200) * .08) + ')'; x.fill(); x.strokeStyle = st.mode === 'move' ? '#9fe0ff' : '#ff9a9a'; x.lineWidth = 1.5 * SC; x.stroke(); });
      var live = st.u.filter(function (u) { return u.hp > 0; }).sort(function (a, b) { return udepth(a) - udepth(b); });
      live.forEach(function (u) { drawUnit(x, u, now); });
      // silhouettes: units hidden behind taller terrain in front of them
      var occ = {}, hid = [], hw = TW / 2 * SC * cam.z;
      live.forEach(function (u) { var ud = udepth(u), uh = st.g[u.y][u.x].h + u.oz, P = iso(u.x + u.ox, u.y + u.oy, uh), any = false; for (var yy = 0; yy < N; yy++) for (var xx = 0; xx < N; xx++) { var t = st.g[yy][xx]; if (t.h <= uh) continue; var td = depth(xx, yy); if (td <= ud + .2 || td > ud + 4) continue; var T = iso(xx, yy, t.h); if (Math.abs(T[0] - P[0]) < hw * 1.1 && T[1] - hw * V_() < P[1] - 4 * SC) { occ[xx + ',' + yy] = [xx, yy, td]; any = true; } } if (any) hid.push(u); });
      if (hid.length) { var O = Object.keys(occ).map(function (k2) { return occ[k2]; }), md = Math.min.apply(null, O.map(function (o) { return o[2]; })); var items = O.map(function (o) { return { d: o[2], t: o }; }).concat(live.filter(function (u) { return udepth(u) >= md; }).map(function (u) { return { d: udepth(u), u: u }; })).sort(function (a, b) { return a.d - b.d; }); items.forEach(function (it) { if (it.t) drawTile(x, it.t[0], it.t[1]); else drawUnit(x, it.u, now); }); hid.forEach(function (u) { drawUnit(x, u, now, true); }); }
      if (IC.tacfx) IC.tacfx.draw(x, now, SC);
      raf = requestAnimationFrame(fr);
    });
  }
  function stop() { cancelAnimationFrame(raf); removeEventListener('resize', layout); if (st && st.timer) clearTimeout(st.timer); }
  function scr(u) { var t = st.g[u.y][u.x], P = iso(u.x, u.y, t.h), d = Math.min(2, devicePixelRatio || 1); return [P[0] / d, P[1] / d]; }
  function at(x, y) { return st.u.find(function (u) { return u.hp > 0 && u.x === x && u.y === y; }); }
  function reach(u) { var seen = {}, q = [[u.x, u.y, 0]], out = []; seen[u.x + ',' + u.y] = 1; while (q.length) { var c = q.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nx = c[0] + d[0], ny = c[1] + d[1]; if (nx < 0 || ny < 0 || nx >= N || ny >= N || seen[nx + ',' + ny]) return; var t = st.g[ny][nx]; if (t.w || t.lava || Math.abs(t.h - st.g[c[1]][c[0]].h) > u.jmp || c[2] + 1 > u.mv) return; var o = at(nx, ny); if (o && o.team !== u.team) return; seen[nx + ',' + ny] = 1; q.push([nx, ny, c[2] + 1]); if (!o) out.push([nx, ny]); }); } return out; }
  function inRange(u, r) { var out = []; for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var d = Math.abs(x - u.x) + Math.abs(y - u.y), bonus = u.rng > 1 ? Math.max(0, st.g[u.y][u.x].h - st.g[y][x].h) >> 1 : 0; if (d > 0 && d <= r + bonus) out.push([x, y]); } return out; }
  function path(u, tx, ty) { var prev = {}, q = [[u.x, u.y]], k = function (a, b) { return a + ',' + b; }; prev[k(u.x, u.y)] = null; while (q.length) { var c = q.shift(); if (c[0] === tx && c[1] === ty) break; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nx = c[0] + d[0], ny = c[1] + d[1]; if (nx < 0 || ny < 0 || nx >= N || ny >= N || k(nx, ny) in prev) return; var t = st.g[ny][nx]; if (t.w || t.lava || Math.abs(t.h - st.g[c[1]][c[0]].h) > u.jmp) return; var o = at(nx, ny); if (o && o.team !== u.team) return; prev[k(nx, ny)] = c; q.push([nx, ny]); }); } var out = [], c2 = [tx, ty]; while (c2 && !(c2[0] === u.x && c2[1] === u.y)) { out.unshift(c2); c2 = prev[k(c2[0], c2[1])]; } return out; }
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  async function hopTo(u, steps) { for (var i = 0; i < steps.length; i++) { var s = steps[i], fx = u.x, fy = u.y, h0 = st.g[fy][fx].h, h1 = st.g[s[1]][s[0]].h; E.sfx('hop'); var t0 = performance.now(); await new Promise(function (res) { (function a() { var k = Math.min(1, (performance.now() - t0) / 170); u.ox = (s[0] - fx) * k; u.oy = (s[1] - fy) * k; u.oz = (h1 - h0) * k; u.hop = Math.sin(k * Math.PI) * (10 + Math.abs(h1 - h0) * 6); if (k < 1) requestAnimationFrame(a); else res(); })(); }); u.x = s[0]; u.y = s[1]; u.ox = u.oy = u.oz = 0; u.hop = 0; } }
  async function swing(u, t) { E.sfx('swing'); var dx = Math.sign(t.x - u.x) * .3, dy = Math.sign(t.y - u.y) * .3, t0 = performance.now(); await new Promise(function (res) { (function a() { var k = Math.min(1, (performance.now() - t0) / 260), s = Math.sin(k * Math.PI); u.ox = dx * s; u.oy = dy * s; u.rot = (u.team === 'e' ? -1 : 1) * s * .5; if (k < 1) requestAnimationFrame(a); else { u.ox = u.oy = 0; u.rot = 0; res(); } })(); }); }
  function hurt(t, n, kind) { var P = scr(t), fx = main.querySelector('#tfx'); if (kind === 'heal') { t.hp = Math.min(t.mhp, t.hp + n); E.fx.num(fx, P[0], P[1] - 40, '+' + n, 'heal'); return; } t.hp = Math.max(0, t.hp - n); t.hurt = performance.now(); E.fx.num(fx, P[0], P[1] - 40, n, n > 30 ? 'crit' : ''); E.sfx('hit'); gore(t, t.hp <= 0); if (t.hp <= 0) died(t); }
  function dmg(a, t, mul, magic) { var hb = 1 + Math.max(0, st.g[a.y][a.x].h - st.g[t.y][t.x].h) * .1, base = magic ? a.mag * 1.6 - t.def * .4 : a.atk * 1.3 - t.def * .7; return Math.max(1, Math.round(base * mul * hb * (.9 + Math.random() * .2))); }
  function died(t) { var P = scr(t), fx = main.querySelector('#tfx'); if (t.team === 'e') { var it = E.roll(t.boss ? 4 : .3); if (t.boss) it.rar = Math.random() < .5 ? 'legend' : 'epic'; if (t.boss || Math.random() < .55) E.drop(fx, P[0], P[1] - 20, it, st.r.n); if (t.boss) E.trophy.add({ kind: 'boss', name: t.name + ' defeated', base: 'gem', where: st.r.n }); } }
  async function cast(u, t, area) { var sk = JOBS[u.job] ? JOBS[u.job].sk : ['Dark Pulse', 'dmg', 3, 1, '#c27bff'], fx = main.querySelector('#tfx'), P = scr(u), T = scr(t);
    E.fx.banner(fx, sk[0]); E.fx.runes(fx, P[0], P[1], sk[4]); E.sfx('magic'); await wait(650);
    var hits = st.u.filter(function (o) { return o.hp > 0 && Math.abs(o.x - t.x) + Math.abs(o.y - t.y) <= (sk[3] || 0); });
    if (sk[1] === 'heal') { E.sfx('heal'); hits.filter(function (o) { return o.team === u.team; }).forEach(function (o) { var Q = scr(o); E.fx.crystals(fx, Q[0], Q[1] - 20, sk[4]); hurt(o, Math.round(u.mag * 1.8 + 10), 'heal'); }); }
    else if (sk[1] === 'buff') { st.u.filter(function (o) { return o.team === u.team && o.hp > 0; }).forEach(function (o) { o.atk += 3; var Q = scr(o); E.fx.crystals(fx, Q[0], Q[1] - 20, sk[4]); E.fx.num(fx, Q[0], Q[1] - 40, 'ATK+3', 'heal'); }); E.sfx('heal'); }
    else { E.fx.flash(fx, sk[4]); E.sfx('crystal'); E.fx.crystals(fx, T[0], T[1] - 20, sk[4]); hits.filter(function (o) { return o.team !== u.team; }).forEach(function (o) { var mag = sk[1] === 'dmg' && (u.job === 'blackmage' || u.team === 'e'); var n = dmg(u, o, sk[1] === 'leap' ? 1.8 : sk[1] === 'steal' ? .8 : 1.25, mag); hurt(o, n); if (sk[1] === 'steal' && o.hp > 0) { var Q = scr(o); E.drop(fx, Q[0], Q[1] - 20, E.roll(.5), st.r.n); } }); }
    await wait(500); }
  // ---------------- turn flow ----------------
  function order() { var sim = st.u.filter(function (u) { return u.hp > 0; }).map(function (u) { return { u: u, ct: u.ct }; }), out = []; for (var g = 0; g < 400 && out.length < 8; g++) { sim.forEach(function (s) { s.ct += s.u.spd; }); sim.filter(function (s) { return s.ct >= 100; }).sort(function (a, b) { return b.ct - a.ct; }).forEach(function (s) { if (out.length < 8) out.push(s.u); s.ct -= 100; }); } return out; }
  function drawOrder() { var o = order(), el = main.querySelector('#tord'); if (!el) return; el.innerHTML = o.map(function (u, i) { return '<span class="tac-oi ' + u.team + (i === 0 ? ' now' : '') + '" title="' + esc(u.name) + '"><img alt="" src="img/tac/' + u.img + '.webp"></span>'; }).join(''); }
  async function nextTurn() {
    if (!st || !main.querySelector('#tcv')) return; if (end()) return;
    var c = null; while (!c) { st.u.forEach(function (u) { if (u.hp > 0) u.ct += u.spd; }); var rd = st.u.filter(function (u) { return u.hp > 0 && u.ct >= 100; }).sort(function (a, b) { return b.ct - a.ct; }); c = rd[0]; }
    c.ct -= 100; st.cur = c; st.moved = false; st.acted = false; drawOrder();
    var human = c.team === 'p' && (!st.coop ? true : c.owner === meId());
    if (human) { cmd(); if (st.coop) { st.timer = setTimeout(function () { if (st.cur === c) { IC.ui.toast('Time! The AI finishes this turn.'); ai(c); } }, 20000); } }
    else if (c.team === 'p' && st.coop && c.owner && coop && coop.players.indexOf(c.owner) >= 0) { cmdInfo(c.name + ' (' + IC.ui.mem(c.owner).name + ') is choosing…'); st.timer = setTimeout(function () { if (st.cur === c) ai(c); }, 20000); }
    else ai(c);
  }
  function cmdInfo(t) { var el = main.querySelector('#tcmd'); if (el) el.innerHTML = '<div class="tac-who"><b>' + esc(t) + '</b></div>'; }
  function cmd() { var u = st.cur, el = main.querySelector('#tcmd'), sk = JOBS[u.job].sk; st.hl = []; st.mode = null;
    el.innerHTML = '<div class="tac-who"><img alt="" src="img/tac/' + u.img + '.webp"><div><b>' + esc(u.name) + '</b><div class="xs mut">HP ' + u.hp + '/' + u.mhp + ' · Move ' + u.mv + ' · Jump ' + u.jmp + '</div></div></div><div class="tac-acts"><button class="btn s" data-a="move"' + (st.moved ? ' disabled' : '') + '>Move</button><button class="btn s" data-a="atk"' + (st.acted ? ' disabled' : '') + '>Attack</button><button class="btn s" data-a="sk"' + (st.acted ? ' disabled' : '') + '>' + sk[0] + '</button><button class="btn g s" data-a="wait">Wait</button></div>';
    el.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { E.sfx('select'); var a = b.dataset.a; if (a === 'wait') return endTurn(); st.mode = a; st.hl = a === 'move' ? reach(u) : inRange(u, a === 'sk' ? (sk[2] || 1) : u.rng); if (a === 'sk' && sk[1] === 'buff') { st.hl = [[u.x, u.y]]; } }; }); }
  async function tap(px, py) { if (!st || st.busy || !st.mode) return; var best = null, bd = -1e9; for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var t = st.g[y][x], d = depth(x, y); if (d > bd && inPoly(px, py, quad(x, y, t.h))) { best = [x, y]; bd = d; } }
    if (!best || !st.hl.some(function (h) { return h[0] === best[0] && h[1] === best[1]; })) return; act(st.cur, st.mode, best[0], best[1], true); }
  async function act(u, mode, x, y, local) { if (st.coop && local && coop && !coop.host) { coop.send({ t: 'act', u: u.id, mode: mode, x: x, y: y }); st.hl = []; return; }
    st.busy = true; st.hl = [];
    if (mode === 'move') { await hopTo(u, path(u, x, y)); st.moved = true; }
    else if (mode === 'atk') { var t = at(x, y); if (t) { await swing(u, t); hurt(t, dmg(u, t, 1)); st.acted = true; } }
    else if (mode === 'sk') { await cast(u, at(x, y) || { x: x, y: y }); st.acted = true; }
    st.busy = false; if (coop && coop.host) coop.sync(); if (end()) return; if (st.moved && st.acted) endTurn(); else if (u.team === 'p' && (!st.coop || u.owner === meId())) cmd(); }
  function endTurn() { if (st.timer) clearTimeout(st.timer); st.hl = []; st.mode = null; cmdInfo('…'); setTimeout(nextTurn, 250); }
  async function ai(u) { st.busy = true; var foes = st.u.filter(function (o) { return o.hp > 0 && o.team !== u.team; }); if (!foes.length) return; var hurtAlly = u.job === 'whitemage' ? st.u.find(function (o) { return o.team === u.team && o.hp > 0 && o.hp < o.mhp * .55; }) : null;
    var tgt = foes.sort(function (a, b) { return (Math.abs(a.x - u.x) + Math.abs(a.y - u.y)) - (Math.abs(b.x - u.x) + Math.abs(b.y - u.y)); })[0], goal = hurtAlly || tgt, rng = hurtAlly ? 4 : u.rng;
    if (Math.abs(goal.x - u.x) + Math.abs(goal.y - u.y) > rng) { var opts = reach(u).sort(function (a, b) { return (Math.abs(a[0] - goal.x) + Math.abs(a[1] - goal.y)) - (Math.abs(b[0] - goal.x) + Math.abs(b[1] - goal.y)); }); if (opts[0]) await hopTo(u, path(u, opts[0][0], opts[0][1])); }
    await wait(150); var d = Math.abs(goal.x - u.x) + Math.abs(goal.y - u.y);
    if (hurtAlly && d <= 4) await cast(u, hurtAlly); else if (d <= u.rng) { if ((u.boss || u.job === 'blackmage') && Math.random() < .5) await cast(u, tgt); else { await swing(u, tgt); hurt(tgt, dmg(u, tgt, 1)); } }
    st.busy = false; if (coop && coop.host) coop.sync(); if (!end()) endTurn(); }
  function end() { if (!st || st.over) return true; var pl = st.u.some(function (u) { return u.team === 'p' && u.hp > 0; }), en = st.u.some(function (u) { return u.team === 'e' && u.hp > 0; }); if (pl && en) return false; st.over = true; var fx = main.querySelector('#tfx');
    if (!en) { E.music.play('victory'); E.fx.banner(fx, 'Victory', 'big win'); var p = prog(); if (p.won.indexOf(st.r.id) < 0) p.won.push(st.r.id); saveProg(p); E.reward && E.reward('saga', st.r.boss ? 60 : 25); }
    else { E.fx.banner(fx, 'Defeat', 'big'); }
    main.querySelector('#tcmd').innerHTML = '<div class="tac-acts"><button class="btn s" id="tagain">' + (en ? 'Try again' : 'Battle again') + '</button><button class="btn g s" id="tmap">World map</button></div><p class="xs mut">Tap the loot to pick it up.</p>';
    main.querySelector('#tagain').onclick = function () { battle(st.ri, { coop: st.coop }); }; main.querySelector('#tmap').onclick = function () { if (coop) coop.leave(); worldMap(); }; return true; }
  // ---------------- drop-in co-op (Supabase Realtime broadcast + presence; host runs the battle) ----------------
  function coopJoin() {
    if (!(IC.data && IC.data.mode === 'supabase')) { IC.ui.toast('Party battle: friends join from their own phones when connected. The AI plays the empty seats.'); return; }
    var ch = IC.data.client().channel('ic-tactics-' + st.r.id, { config: { presence: { key: meId() }, broadcast: { self: false } } });
    coop = { players: [meId()], host: true, send: function (m) { ch.send({ type: 'broadcast', event: 'm', payload: m }); }, sync: function () { coop.send({ t: 'state', u: st.u.map(function (u) { return { id: u.id, x: u.x, y: u.y, hp: u.hp, ct: u.ct, owner: u.owner }; }), cur: st.cur && st.cur.id }); }, leave: function () { try { ch.unsubscribe(); } catch (e) { } coop = null; } };
    ch.on('presence', { event: 'sync' }, function () { var ids = Object.keys(ch.presenceState()).sort(); coop.players = ids; coop.host = ids[0] === meId(); var free = st.u.filter(function (u) { return u.team === 'p' && (!u.owner || ids.indexOf(u.owner) < 0); }); ids.forEach(function (id) { if (!st.u.some(function (u) { return u.owner === id; }) && free.length) free.shift().owner = id; }); });
    ch.on('broadcast', { event: 'm' }, function (e) { var m = e.payload; if (m.t === 'act' && coop.host) { var u = st.u.find(function (x) { return x.id === m.u; }); if (u && st.cur === u) act(u, m.mode, m.x, m.y, false); } if (m.t === 'state' && !coop.host) { m.u.forEach(function (s) { var u = st.u.find(function (x) { return x.id === s.id; }); if (u) Object.assign(u, s); }); st.cur = st.u.find(function (x) { return x.id === m.cur; }); drawOrder(); if (st.cur && st.cur.owner === meId()) cmd(); else cmdInfo((st.cur ? st.cur.name : '') + ' is acting…'); } });
    ch.subscribe(function (s) { if (s === 'SUBSCRIBED') ch.track({ at: Date.now() }); });
  }
  IC.saga = IC.saga || {}; IC.saga.classic = IC.saga.view; IC.saga.view = function (m) { worldMap(m); }; IC.tactics = { cam: cam, rotate: rotate, tilt: tilt, zoom: zoom, iso: iso, scr: function (u) { return scr(u); }, decal: decal, worldMap: worldMap, battle: battle, JOBS: JOBS, REG: REG, state: function () { return st; }, act: act, reach: reach, inRange: inRange };
})();
