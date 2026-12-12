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
    main.innerHTML = '<div class="view tac">' + E.chrome(r.n) + '<div class="tac-order" id="tord"></div><div class="tac-field" id="tfield"><canvas id="tcv"></canvas><div class="tac-fx" id="tfx"></div></div><div class="tac-cmd" id="tcmd"></div><div class="row" style="gap:8px;margin-top:6px"><button class="btn g s" id="tback">World map</button><span class="sp"></span><span class="xs mut" id="tinfo"></span></div></div>';
    E.wire(main); main.querySelector('.view').insertAdjacentHTML('beforeend', IC.ui.footer());
    main.querySelector('#tback').onclick = function () { if (coop) coop.leave(); worldMap(); };
    var cv = main.querySelector('#tcv'); cv.onclick = function (e) { var b = cv.getBoundingClientRect(); tap((e.clientX - b.left) * (cv.width / b.width), (e.clientY - b.top) * (cv.height / b.height)); };
    layout(); addEventListener('resize', layout); E.music.play(r.boss ? 'boss' : 'battle'); E.fx.banner(main.querySelector('#tfx'), r.n, 'big');
    if (st.coop) coopJoin(); loop(); setTimeout(nextTurn, 900);
  }
  function coopParty(p) { var ps = (coop && coop.players) || [meId()]; var jobs = Object.keys(JOBS); var out = ps.slice(0, 6).map(function (id, i) { return { job: i === 0 ? p.party[0] : jobs[i % jobs.length], owner: id }; }); while (out.length < 4) out.push({ job: p.party[out.length] || jobs[out.length], owner: null }); return out; }
  var SC = 1, OX = 0, OY = 0;
  function layout() { if (!st) return; var cv = main.querySelector('#tcv'); if (!cv) return; var w = Math.min(main.querySelector('#tfield').clientWidth, 900), dpr = Math.min(2, devicePixelRatio || 1); var need = N * TW + 20; SC = w / need; cv.style.width = w + 'px'; cv.style.height = Math.round(w * .66) + 'px'; cv.width = w * dpr; cv.height = Math.round(w * .66) * dpr; SC = SC * dpr; OX = cv.width / 2; OY = 70 * SC; st.terrain = null; }
  function iso(x, y, h) { return [OX + (x - y) * TW / 2 * SC, OY + (x + y) * TH / 2 * SC - h * HS * SC]; }
  function shade(c, k) { var n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return 'rgb(' + Math.min(255, r * k | 0) + ',' + Math.min(255, g * k | 0) + ',' + Math.min(255, b * k | 0) + ')'; }
  function drawTerrain() {
    var cv = main.querySelector('#tcv'), c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; var x = c.getContext('2d'), r = st.r;
    var bg = x.createLinearGradient(0, 0, 0, c.height); bg.addColorStop(0, '#141a2e'); bg.addColorStop(1, '#0a0d18'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
    for (var s = 0; s < 2 * N; s++) for (var yy = 0; yy < N; yy++) { var xx = s - yy; if (xx < 0 || xx >= N) continue; var t = st.g[yy][xx], P = iso(xx, yy, t.h), hw = TW / 2 * SC, hh = TH / 2 * SC, dep = (t.h + 1) * HS * SC;
      var top = t.w ? '#3a7fc0' : t.lava ? '#ff6a1a' : r.top[(xx + yy) % 2];
      x.beginPath(); x.moveTo(P[0] - hw, P[1]); x.lineTo(P[0], P[1] + hh); x.lineTo(P[0], P[1] + hh + dep); x.lineTo(P[0] - hw, P[1] + dep); x.closePath(); x.fillStyle = shade(r.side, .8); x.fill();
      x.beginPath(); x.moveTo(P[0] + hw, P[1]); x.lineTo(P[0], P[1] + hh); x.lineTo(P[0], P[1] + hh + dep); x.lineTo(P[0] + hw, P[1] + dep); x.closePath(); x.fillStyle = shade(r.side, .58); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; for (var k = 1; k <= t.h; k++) { x.beginPath(); x.moveTo(P[0] - hw, P[1] + k * HS * SC); x.lineTo(P[0], P[1] + hh + k * HS * SC); x.lineTo(P[0] + hw, P[1] + k * HS * SC); x.stroke(); }
      x.beginPath(); x.moveTo(P[0], P[1] - hh); x.lineTo(P[0] + hw, P[1]); x.lineTo(P[0], P[1] + hh); x.lineTo(P[0] - hw, P[1]); x.closePath();
      var gr = x.createLinearGradient(P[0] - hw, P[1] - hh, P[0] + hw, P[1] + hh); gr.addColorStop(0, shade(top.charAt(0) === '#' ? top : '#888888', 1.18)); gr.addColorStop(1, shade(top, .92)); x.fillStyle = gr; x.fill();
      x.strokeStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.moveTo(P[0] - hw, P[1]); x.lineTo(P[0], P[1] - hh); x.lineTo(P[0] + hw, P[1]); x.stroke();
      if (!t.w && !t.lava) { var R = rnd(1 + xx * 13 + yy * 7); for (var d = 0; d < 7; d++) { var u = R() - .5, v = R() - .5; x.fillStyle = 'rgba(0,0,0,' + (.06 + R() * .08) + ')'; x.fillRect(P[0] + (u - v) * hw, P[1] + (u + v) * hh, 2 * SC, 1.4 * SC); } }
    }
    st.terrain = c;
  }
  // ---------------- gore (shared toggle, on by default) ----------------
  function gore(px, py, big) { if (!E.gore || !E.gore()) return; var cv = st.terrain; if (!cv) return; var x = cv.getContext('2d'); for (var i = 0; i < (big ? 9 : 5); i++) { var a = Math.random() * 6.28, d = Math.random() * 18 * SC; x.fillStyle = 'rgba(' + (110 + Math.random() * 50 | 0) + ',8,12,' + (.5 + Math.random() * .4) + ')'; x.beginPath(); x.ellipse(px + Math.cos(a) * d, py + Math.sin(a) * d * .5, (2 + Math.random() * 5) * SC, (1 + Math.random() * 2.5) * SC, 0, 0, 6.28); x.fill(); } E.fx.gibs && E.fx.gibs(main.querySelector('#tfx'), px / (devicePixelRatio > 1 ? Math.min(2, devicePixelRatio) : 1), py / (devicePixelRatio > 1 ? Math.min(2, devicePixelRatio) : 1), big); }
  var imgs = {}; function img(k) { if (!imgs[k]) { imgs[k] = new Image(); imgs[k].src = 'img/tac/' + k + '.webp'; } return imgs[k]; }
  function loop() {
    cancelAnimationFrame(raf); raf = requestAnimationFrame(function fr(now) {
      var cv = main && main.querySelector('#tcv'); if (!cv || !st) return; if (!st.terrain) drawTerrain(); var x = cv.getContext('2d'); x.drawImage(st.terrain, 0, 0);
      (st.hl || []).forEach(function (h) { var t = st.g[h[1]][h[0]], P = iso(h[0], h[1], t.h), hw = TW / 2 * SC, hh = TH / 2 * SC; x.beginPath(); x.moveTo(P[0], P[1] - hh); x.lineTo(P[0] + hw, P[1]); x.lineTo(P[0], P[1] + hh); x.lineTo(P[0] - hw, P[1]); x.closePath(); x.fillStyle = st.mode === 'move' ? 'rgba(90,190,255,' + (.28 + Math.sin(now / 200) * .08) + ')' : 'rgba(255,90,90,' + (.3 + Math.sin(now / 200) * .08) + ')'; x.fill(); x.strokeStyle = st.mode === 'move' ? '#9fe0ff' : '#ff9a9a'; x.lineWidth = 1.5 * SC; x.stroke(); });
      st.u.filter(function (u) { return u.hp > 0; }).sort(function (a, b) { return (a.x + a.y + a.ox) - (b.x + b.y + b.ox); }).forEach(function (u) {
        var t = st.g[u.y][u.x], P = iso(u.x + u.ox, u.y + u.oy, t.h + u.oz), im = img(u.img), sz = (u.boss ? 92 : 54) * SC, bob = Math.sin(now / 260 + u.ph) * 1.6 * SC;
        x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(P[0], P[1] + 2 * SC, sz * .32, sz * .12, 0, 0, 6.28); x.fill();
        if (st.cur === u) { x.strokeStyle = '#ffd84a'; x.lineWidth = 2 * SC; x.beginPath(); x.ellipse(P[0], P[1] + 2 * SC, sz * .4, sz * .16, 0, 0, 6.28); x.stroke(); }
        if (im.complete && im.naturalWidth) { var w = sz * im.naturalWidth / Math.max(im.naturalWidth, im.naturalHeight), h = sz * im.naturalHeight / Math.max(im.naturalWidth, im.naturalHeight); x.save(); x.translate(P[0], P[1] + bob - (u.hop || 0) * SC); x.rotate(u.rot || 0); if (u.team === 'e' && !u.boss) x.scale(-1, 1); if (u.hurt && now - u.hurt < 180) x.filter = 'brightness(2.4)'; x.drawImage(im, -w / 2, -h, w, h); x.restore(); }
        var bw = 30 * SC; x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(P[0] - bw / 2, P[1] - sz - 8 * SC, bw, 4 * SC); x.fillStyle = u.team === 'p' ? '#5fe08a' : '#ff5a5a'; x.fillRect(P[0] - bw / 2, P[1] - sz - 8 * SC, bw * Math.max(0, u.hp / u.mhp), 4 * SC);
      });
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
  function hurt(t, n, kind) { var P = scr(t), fx = main.querySelector('#tfx'); if (kind === 'heal') { t.hp = Math.min(t.mhp, t.hp + n); E.fx.num(fx, P[0], P[1] - 40, '+' + n, 'heal'); return; } t.hp = Math.max(0, t.hp - n); t.hurt = performance.now(); E.fx.num(fx, P[0], P[1] - 40, n, n > 30 ? 'crit' : ''); E.sfx('hit'); var tp = iso(t.x, t.y, st.g[t.y][t.x].h); gore(tp[0], tp[1], t.hp <= 0); if (t.hp <= 0) died(t); }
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
  async function tap(px, py) { if (!st || st.busy || !st.mode) return; var best = null; for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var t = st.g[y][x], P = iso(x, y, t.h), dx = Math.abs(px - P[0]) / (TW / 2 * SC), dy = Math.abs(py - P[1]) / (TH / 2 * SC); if (dx + dy <= 1 && (!best || x + y > best[0] + best[1])) best = [x, y]; }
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
  IC.saga = IC.saga || {}; IC.saga.classic = IC.saga.view; IC.saga.view = function (m) { worldMap(m); }; IC.tactics = { worldMap: worldMap, battle: battle, JOBS: JOBS, REG: REG, state: function () { return st; }, act: act, reach: reach, inRange: inRange };
})();
