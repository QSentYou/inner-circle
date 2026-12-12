// Starfall Vanguard 0.5.0: an original drop-pod squad shooter on the shared engine. Up to 6 drop in/out (Realtime),
// arrow-code call-ins, timed objectives, friendly fire, escalating waves, extraction. All names, art, sounds and music are original.
(function () {
  'use strict';
  var IC = window.IC, E = IC.engine, V = IC.V; if (!E || !V) return;
  var esc = function (s) { return IC.ui.esc(s); }, meId = function () { return (IC.ui.me && IC.ui.me.id) || 'me'; };
  var WEAP = [
    { n: 'Ranger Rifle', cd: .1, dmg: 14, sp: .05, pel: 1, v: 950, kick: 2, shake: 1.2, mag: 30, snd: 'ar' },
    { n: 'Breacher Pump', cd: .85, dmg: 13, sp: .26, pel: 8, v: 820, kick: 7, shake: 5, mag: 6, snd: 'sg' },
    { n: 'Hailstorm LMG', cd: .07, dmg: 12, sp: .09, pel: 1, v: 950, kick: 2.6, shake: 1.8, mag: 100, snd: 'lmg' },
    { n: 'Longshot Rifle', cd: 1.2, dmg: 130, sp: .004, pel: 1, v: 2100, kick: 9, shake: 6, mag: 5, snd: 'sn', pierce: 1 },
    { n: 'Sunburst Launcher', cd: 1.4, dmg: 0, sp: .01, pel: 1, v: 620, kick: 10, shake: 8, mag: 3, snd: 'rk', rocket: 1 },
    { n: 'Dragonbreath', cd: .035, dmg: 4, sp: .22, pel: 1, v: 360, kick: .5, shake: .4, mag: 220, snd: 'fl', flame: 1 }
  ];
  // our own call-ins and codes (U/D/L/R)
  var CALL = [
    { k: 'hammer', n: 'Sky Hammer', c: 'RULUD', cd: 40, d: 2.6, ds: 'Orbital strike on the beacon.' },
    { k: 'thunder', n: 'Thunder Run', c: 'UURDL', cd: 30, d: 1.8, ds: 'Strafing run along your aim.' },
    { k: 'sentry', n: 'Watchdog Sentry', c: 'DRULL', cd: 45, d: 2, ds: 'Auto turret drops in.' },
    { k: 'crate', n: 'Ration Crate', c: 'LDDRU', cd: 50, d: 2, ds: 'Ammo, grenades and a medkit.' },
    { k: 'shield', n: 'Bulwark Pack', c: 'RDLDR', cd: 60, d: 1.5, ds: 'Backpack energy shield.' },
    { k: 'mech', n: 'Titan Frame', c: 'DLURDU', cd: 120, d: 3, ds: 'Walk a heavy mech suit.' },
    { k: 'pod', n: 'Second Wind Pod', c: 'LURRL', cd: 30, d: 2.2, ds: 'Drop pod: revive fallen squadmates.' }
  ];
  var ARW = { U: '▲', D: '▼', L: '◀', R: '▶' };
  var FOE = { bug: { hp: 30, sp: 120, dmg: 14, r: 14, img: 'bug', bio: 1, xp: 2 }, brute: { hp: 260, sp: 70, dmg: 40, r: 30, img: 'brute', bio: 1, xp: 10 }, wasp: { hp: 22, sp: 190, dmg: 9, r: 13, img: 'wasp', bio: 1, fly: 1, xp: 3 }, drone: { hp: 70, sp: 85, dmg: 8, r: 16, img: 'drone', gun: 1.2, xp: 4 }, walker: { hp: 420, sp: 45, dmg: 30, r: 32, img: 'walker', gun: 2.2, rk: 1, xp: 14 } };
  // ---------------- seeded RNG (identical on every tier and client) ----------------
  function mul(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var S = null, main = null, raf = 0, net = null, imgs = {};
  var IMG = function (k) { if (!imgs[k]) { imgs[k] = new Image(); imgs[k].src = 'img/sv/' + k + '.webp'; } return imgs[k]; };
  // ---------------- audio: original synthesized gun voices + a patriotic march cue ----------------
  var ac = function () { return E.ctx(); };
  function gun(k, vol) { try { var c = ac(), t = c.currentTime, v = E.vol(); if (v.mute) return; var out = c.createGain(); out.gain.value = v.sfx * (vol || 1); out.connect(c.destination);
      var P = { ar: [1800, .09, 180, .5], sg: [900, .28, 90, .9], lmg: [1400, .1, 140, .55], sn: [2600, .45, 70, 1], rk: [500, .6, 60, .8], fl: [700, .08, 0, .25], ex: [300, 1.4, 40, 1.2], gr: [600, .9, 50, 1] }[k];
      var n = E.noise(P[1] + .05), f = c.createBiquadFilter(), g = c.createGain(); f.type = k === 'fl' ? 'bandpass' : 'lowpass'; f.frequency.setValueAtTime(P[0] * 2, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, P[0] / 4), t + P[1]); n.connect(f).connect(g).connect(out); g.gain.setValueAtTime(P[3], t); g.gain.exponentialRampToValueAtTime(.001, t + P[1]); n.start(t);
      if (P[2]) { var o = c.createOscillator(), og = c.createGain(); o.type = 'square'; o.frequency.setValueAtTime(P[2] * 2, t); o.frequency.exponentialRampToValueAtTime(P[2] * .4, t + P[1] * .6); o.connect(og).connect(out); og.gain.setValueAtTime(P[3] * .35, t); og.gain.exponentialRampToValueAtTime(.001, t + P[1] * .6); o.start(t); o.stop(t + P[1]); }
      if (k === 'sg' || k === 'sn') { var o2 = c.createOscillator(), g2 = c.createGain(); o2.type = 'triangle'; o2.frequency.value = 2400; o2.connect(g2).connect(out); g2.gain.setValueAtTime(0, t + .35); g2.gain.linearRampToValueAtTime(.05, t + .36); g2.gain.exponentialRampToValueAtTime(.001, t + .45); o2.start(t + .35); o2.stop(t + .5); }
    } catch (e) { } }
  // ---------------- pooled particles + baked decals ----------------
  var PCAP = function () { return (E.tier() === 'desktop' ? 1400 : 500) / (E._lowfps ? 2 : 1); };
  function part(o) { if (S.parts.length >= PCAP()) { var old = S.parts.shift(); Object.keys(old).forEach(function (k) { delete old[k]; }); S.pool.push(old); } var p = S.pool.pop() || {}; Object.assign(p, { z: 0, vz: 0, g: 0, life: 1, t: 0, add: false, sz: 3, col: '#fff', fade: 1, grow: 0, bake: null, ring: 0 }, o); S.parts.push(p); return p; }
  function decal(fn) { var x = S.dec.getContext('2d'); fn(x); }
  function splat(x0, y0, bio, big) {
    if (!E.gore()) { decal(function (x) { x.fillStyle = 'rgba(40,30,20,.25)'; x.beginPath(); x.arc(x0, y0, big ? 20 : 10, 0, 6.3); x.fill(); }); return; }
    var col = bio ? ['#9ad13a', '#d6c02a', '#6a8a1a', '#c84a2a'] : ['#ffcf5a', '#ff8a2a', '#8a8f9a'], n = big ? 30 : 14;
    for (var i = 0; i < n; i++) { var a = S.rng2() * 6.3, s = 60 + S.rng2() * (big ? 260 : 160); part({ x: x0, y: y0, vx: Math.cos(a) * s, vy: Math.sin(a) * s, z: 4, vz: 80 + S.rng2() * 160, g: 500, life: .9 + S.rng2() * .6, sz: bio ? 2 + S.rng2() * 4 : 1.5, col: col[i % col.length], bake: bio ? col[i % col.length] : null, add: !bio }); }
    decal(function (x) { for (var i = 0; i < (big ? 9 : 5); i++) { var a = S.rng2() * 6.3, d = S.rng2() * (big ? 34 : 18); x.fillStyle = bio ? (i % 2 ? 'rgba(130,180,40,.7)' : 'rgba(200,180,40,.55)') : 'rgba(20,20,20,.5)'; x.beginPath(); x.ellipse(x0 + Math.cos(a) * d, y0 + Math.sin(a) * d, 4 + S.rng2() * (big ? 16 : 9), 3 + S.rng2() * 6, a, 0, 6.3); x.fill(); } });
  }
  function boom(x0, y0, r, dmg, owner) {
    gun('ex', Math.min(1.4, r / 80)); S.shake = Math.max(S.shake, r / 7);
    part({ x: x0, y: y0, life: .45, ring: r * 1.6, col: 'rgba(255,240,200,.8)', add: true });
    for (var i = 0; i < 26; i++) { var a = S.rng2() * 6.3, s = S.rng2() * r * 2.2; part({ x: x0, y: y0, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .35 + S.rng2() * .4, sz: 10 + S.rng2() * 16, col: i % 3 ? '#ff8a2a' : '#ffe08a', add: true, grow: -10 }); }
    for (var j = 0; j < 14; j++) { var b = S.rng2() * 6.3, s2 = S.rng2() * r; part({ x: x0, y: y0, vx: Math.cos(b) * s2 * .5, vy: Math.sin(b) * s2 * .5, life: 1.6 + S.rng2(), sz: 12 + S.rng2() * 10, col: 'rgba(60,55,50,.45)', grow: 26 }); }
    for (var k = 0; k < 12; k++) { var c = S.rng2() * 6.3, s3 = 120 + S.rng2() * 300; part({ x: x0, y: y0, vx: Math.cos(c) * s3, vy: Math.sin(c) * s3, z: 2, vz: 150 + S.rng2() * 250, g: 600, life: 1.2, sz: 3, col: '#2a2420', bake: 'rgba(30,25,20,.8)' }); }
    decal(function (x) { var g = x.createRadialGradient(x0, y0, 0, x0, y0, r * .8); g.addColorStop(0, 'rgba(10,8,6,.75)'); g.addColorStop(1, 'rgba(10,8,6,0)'); x.fillStyle = g; x.beginPath(); x.arc(x0, y0, r * .8, 0, 6.3); x.fill(); });
    all().forEach(function (u) { var d = Math.hypot(u.x - x0, u.y - y0); if (d < r) hurt(u, dmg * (1 - d / r * .6), owner, true); });
    S.nests.forEach(function (n) { if (n.hp > 0 && Math.hypot(n.x - x0, n.y - y0) < r + 30) hitNest(n, dmg * 1.5); });
  }
  // ---------------- units ----------------
  function all() { return S.foes.concat(S.allies, S.players.filter(function (p) { return p.hp > 0; })); }
  function mkP(id, x, y) { return { id: id, kind: 'p', x: x, y: y, vx: 0, vy: 0, ang: -Math.PI / 2, hp: 100, mhp: 100, w: 0, ammo: WEAP.map(function (w) { return w.mag * 4; }), clip: WEAP.map(function (w) { return w.mag; }), cd: 0, gren: 4, shield: 0, mech: 0, r: 14, team: 'v', cds: {}, drop: 1.1 }; }
  function spawnFoe(k, x, y) { var f = FOE[k]; S.foes.push({ id: 'f' + (S.nid++), kind: k, x: x, y: y, hp: f.hp, mhp: f.hp, r: f.r, team: 'x', cd: S.rng() * 2, ang: 0 }); }
  function spawnAllies(n, x, y) { for (var i = 0; i < n; i++) S.allies.push({ id: 'a' + (S.nid++), kind: 'a', x: x + (i - 1) * 26, y: y + S.rng() * 20, hp: 70, mhp: 70, r: 13, team: 'v', cd: S.rng(), ang: 0, w: S.rng() < .3 ? 2 : 0, goal: null }); }
  function hurt(u, d, owner, ex) {
    if (u.hp <= 0) return; if (u.shield > 0 && !ex) { u.shield -= d; return; } if (u.mech > 0) { u.mech -= d; if (u.mech <= 0) { boom(u.x, u.y, 70, 30); } return; }
    u.hp -= d; u.flash = .08; if (u.kind === 'p' && u.id === meId()) { S.shake = Math.max(S.shake, 4); S.hurtT = .3; }
    if (u.hp <= 0) { var f = FOE[u.kind]; if (f) { splat(u.x, u.y, f.bio, u.kind === 'brute' || u.kind === 'walker'); if (!f.bio) { for (var i = 0; i < 10; i++) part({ x: u.x, y: u.y, vx: (S.rng2() - .5) * 400, vy: (S.rng2() - .5) * 400, life: .4, sz: 2, col: '#ffd060', add: true }); } S.kills++; if (owner === meId()) S.myk++; if ((u.kind === 'brute' || u.kind === 'walker') && S.rng2() < .5) S.loot.push({ x: u.x, y: u.y, it: E.roll(1.2) }); }
      else splat(u.x, u.y, true, false); }
  }
  function hitNest(n, d) { n.hp -= d; n.flash = .1; if (n.hp <= 0) { n.hp = 0; boom(n.x, n.y, 110, 0); splat(n.x, n.y, true, true); S.nestsDown++; banner('Hive destroyed! ' + S.nestsDown + '/' + S.nests.length); if (S.nestsDown >= S.nests.length) startExtract(); } }
  function banner(t, k) { var fx = main.querySelector('#svfx'); if (fx) E.fx.banner(fx, t, k); }
  // ---------------- mission ----------------
  var MISSIONS = [{ id: 'kessel', n: 'Ashveil Flats', brief: 'Destroy 3 hive nests, then hold the extraction zone until the shuttle lands. Friendly fire is on.', time: 420, nests: 3, robots: true }];
  function newMission(seed) {
    var big = E.tier() === 'desktop', W = 1800, H = 1800; // same world on every tier
    S = { seed: seed, rng: mul(seed), rng2: mul(seed * 7 + 1), W: W, H: H, players: [], foes: [], allies: [], bullets: [], parts: [], pool: [], loot: [], drops: [], sentries: [], crates: [], nests: [], t: 0, phase: 'drop', left: MISSIONS[0].time, wave: 0, nid: 1, kills: 0, myk: 0, nestsDown: 0, shake: 0, cam: { x: 0, y: 0 }, keys: {}, mouse: { x: 0, y: 0, down: false }, combo: '', comboOn: false, spawnT: 3, npcT: 8, ext: null, big: big };
    S.dec = document.createElement('canvas'); S.dec.width = W; S.dec.height = H;
    for (var i = 0; i < 3; i++) S.nests.push({ x: 300 + S.rng() * 1200, y: 200 + S.rng() * 700, hp: 700, mhp: 700, spawn: 2 });
    var me = mkP(meId(), W / 2, H - 260); S.players.push(me); S.me = me;
    spawnAllies(3, W * .25, H * .7); spawnAllies(3, W * .75, H * .65);
    for (var j = 0; j < 8; j++) spawnFoe(S.rng() < .7 ? 'bug' : 'drone', 200 + S.rng() * 1400, 200 + S.rng() * 900);
  }
  function startExtract() { if (S.phase !== 'fight') return; S.phase = 'extract'; S.ext = { x: S.W / 2 + (S.rng() - .5) * 600, y: S.H - 300, t: 45 }; banner('Extraction called: hold the zone!', 'big'); E.music.play('boss'); }
  // ---------------- input ----------------
  function aim() { var me = S.me; return me.ang; }
  function keyDown(e) { if (!S || !main.querySelector('#svc')) return; var k = e.key; S.keys[k.toLowerCase()] = true;
    if (S.comboOn || e.ctrlKey) { var m = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', w: 'U', s: 'D', a: 'L', d: 'R' }[k]; if (m && (S.comboOn || e.ctrlKey)) { comboKey(m); e.preventDefault(); return; } }
    if (/^[1-6]$/.test(k)) S.me.w = +k - 1; if (k === 'g' || k === 'G') throwGren(); if (k === 'f' || k === 'F') openCombo(); if (k === 'q' || k === 'Q') camRot(-1); if (k === 'e' || k === 'E') camRot(1); if (k === '+' || k === '=') camZoom(1.15); if (k === '-') camZoom(1 / 1.15); if (k === 'h' || k === 'H') help(); if (k === 'Escape' && S.comboOn) closeCombo(); if (k === ' ') e.preventDefault(); }
  function keyUp(e) { if (S) S.keys[e.key.toLowerCase()] = false; }
  function openCombo() { S.comboOn = true; S.combo = ''; drawCombo(); }
  function closeCombo() { S.comboOn = false; S.combo = ''; drawCombo(); }
  function comboKey(m) { if (!S.comboOn) { S.comboOn = true; S.combo = ''; } S.combo += m; E.sfx('select'); var hit = CALL.find(function (c) { return c.c === S.combo; }), any = CALL.some(function (c) { return c.c.indexOf(S.combo) === 0; });
    if (hit) { callIn(hit); closeCombo(); } else if (!any) { S.combo = ''; S.comboBad = .3; } drawCombo(); }
  function drawCombo() { var el = main.querySelector('#svcombo'); if (!el) return; el.hidden = !S.comboOn; if (!S.comboOn) return; el.querySelector('.sv-clist').innerHTML = CALL.map(function (c) { var ready = !(S.me.cds[c.k] > S.t), on = c.c.indexOf(S.combo) === 0 && S.combo; return '<div class="sv-ci' + (ready ? '' : ' cd') + (on ? ' on' : '') + '"><b>' + c.n + '</b><span>' + c.c.split('').map(function (x, i) { return '<i class="' + (i < S.combo.length && on ? 'hit' : '') + '">' + ARW[x] + '</i>'; }).join('') + '</span>' + (ready ? '' : '<em>' + Math.ceil(S.me.cds[c.k] - S.t) + 's</em>') + '</div>'; }).join(''); }
  function callIn(c, remote) { var me = remote ? remote.p : S.me; if (!remote) { if (me.cds[c.k] > S.t) { banner(c.n + ' is recharging'); return; } me.cds[c.k] = S.t + c.cd; }
    var tx = remote ? remote.x : me.x + Math.cos(me.ang) * 140, ty = remote ? remote.y : me.y + Math.sin(me.ang) * 140; S.drops.push({ c: c, x: tx, y: ty, t: c.d, ang: me.ang, by: me.id }); banner(c.n + ' inbound'); E.sfx('magic'); if (!remote && net) net.send({ t: 'call', k: c.k, x: tx, y: ty, a: me.ang }); }
  function land(d) { var c = d.c;
    if (c.k === 'hammer') { boom(d.x, d.y, 150, 260, d.by); part({ x: d.x, y: d.y, life: .3, ring: 30, col: 'rgba(160,220,255,.9)', add: true }); }
    else if (c.k === 'thunder') { for (var i = 0; i < 6; i++) (function (i) { setTimeout(function () { if (S) boom(d.x + Math.cos(d.ang) * (i - 2) * 70, d.y + Math.sin(d.ang) * (i - 2) * 70, 80, 120, d.by); }, i * 110); })(i); }
    else if (c.k === 'sentry') { podFx(d.x, d.y); S.sentries.push({ x: d.x, y: d.y, ammo: 250, cd: 0, ang: 0, t: 60 }); }
    else if (c.k === 'crate') { podFx(d.x, d.y); S.crates.push({ x: d.x, y: d.y }); }
    else if (c.k === 'shield') { podFx(d.x, d.y); var p = S.players.find(function (q) { return q.id === d.by; }); if (p) p.shield = 150; }
    else if (c.k === 'mech') { podFx(d.x, d.y); var q = S.players.find(function (z) { return z.id === d.by; }); if (q) { q.mech = 500; q.x = d.x; q.y = d.y; } }
    else if (c.k === 'pod') { podFx(d.x, d.y); S.players.forEach(function (z) { if (z.hp <= 0) { z.hp = 60; z.x = d.x; z.y = d.y; } }); spawnAllies(2, d.x, d.y); } }
  function podFx(x0, y0) { S.shake = Math.max(S.shake, 6); gun('gr', .8); for (var i = 0; i < 16; i++) { var a = S.rng2() * 6.3; part({ x: x0, y: y0, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, life: 1, sz: 9, col: 'rgba(120,100,80,.5)', grow: 16 }); } all().forEach(function (u) { if (Math.hypot(u.x - x0, u.y - y0) < 30) hurt(u, 60, null, true); }); decal(function (x) { x.fillStyle = 'rgba(20,15,10,.6)'; x.beginPath(); x.arc(x0, y0, 22, 0, 6.3); x.fill(); }); }
  function throwGren() { var me = S.me; if (me.gren <= 0 || me.hp <= 0) return; me.gren--; S.bullets.push({ x: me.x, y: me.y, vx: Math.cos(me.ang) * 420, vy: Math.sin(me.ang) * 420, gren: 1.4, by: me.id, life: 1.4 }); }
  // ---------------- simulation (fixed step; tier-independent) ----------------
  function fire(u, w, ang) { var W = WEAP[w];
    if (u.kind === 'p') { if (u.clip[w] <= 0) { if (u.ammo[w] > 0 && !u.rel) { u.rel = 1.2; } return; } u.clip[w]--; }
    for (var i = 0; i < W.pel; i++) { var a = ang + (S.rng2() - .5) * W.sp * (u.mech ? .5 : 1), v = W.v * (W.flame ? .7 + S.rng2() * .5 : 1); S.bullets.push({ x: u.x + Math.cos(ang) * 18, y: u.y + Math.sin(ang) * 18, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg: W.dmg * (u.mech ? 1.6 : 1), by: u.id, life: W.flame ? .45 : 1.2, rocket: W.rocket, flame: W.flame, pierce: W.pierce, team: u.team }); }
    if (u === S.me || u.kind === 'p') { S.kick = W.kick; S.shake = Math.max(S.shake, W.shake); gun(W.snd, u === S.me ? .9 : .4); }
    else gun(W.snd, .25);
    if (!W.flame) { part({ x: u.x + Math.cos(ang) * 22, y: u.y + Math.sin(ang) * 22, life: .05, sz: W.kick * 3 + 8, col: '#fff2b0', add: true }); var ca = ang + Math.PI / 2; part({ x: u.x, y: u.y, vx: Math.cos(ca) * (80 + S.rng2() * 60), vy: Math.sin(ca) * (80 + S.rng2() * 60), z: 8, vz: 90, g: 500, life: .6, sz: 1.6, col: '#d8b24a', bake: '#b8922a' }); }
  }
  function step(dt) {
    S.t += dt; var me = S.me;
    if (S.phase === 'drop') { me.drop -= dt; if (me.drop <= 0) { S.phase = 'fight'; podFx(me.x, me.y); banner('Boots down! For the Free Stars!', 'big'); E.music.play('battle'); } }
    if (S.phase === 'fight' || S.phase === 'extract') { S.left -= dt; if (S.left <= 0) return lose('Out of time'); }
    // player move (keyboard or stick)
    var mx0 = (S.keys.d ? 1 : 0) - (S.keys.a ? 1 : 0) + (S.stick ? S.stick.x : 0), my0 = (S.keys.s ? 1 : 0) - (S.keys.w ? 1 : 0) + (S.stick ? S.stick.y : 0); if (S.comboOn && !S.stick) { mx0 = my0 = 0; } var CA = Math.cos(S.camA || 0), SA = Math.sin(S.camA || 0), mx = mx0 * CA - my0 * SA, my = mx0 * SA + my0 * CA;
    var ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    if (me.hp > 0 && S.phase !== 'drop') { var spd = me.mech ? 120 : 190; me.x = Math.max(20, Math.min(S.W - 20, me.x + mx * spd * dt)); me.y = Math.max(20, Math.min(S.H - 20, me.y + my * spd * dt)); }
    if (S.mouse.has) me.ang = Math.atan2(S.mouse.wy - me.y, S.mouse.wx - me.x); if (S.aimStick && (S.aimStick.x || S.aimStick.y)) me.ang = Math.atan2(S.aimStick.y, S.aimStick.x) + (S.camA || 0);
    me.cd -= dt; if (me.rel) { me.rel -= dt; if (me.rel <= 0) { var w = me.w, need = WEAP[w].mag - me.clip[w], got = Math.min(need, me.ammo[w]); me.clip[w] += got; me.ammo[w] -= got; me.rel = 0; } }
    var firing = (S.mouse.down || (S.aimStick && Math.hypot(S.aimStick.x, S.aimStick.y) > .55)) && me.hp > 0 && S.phase !== 'drop' && !S.comboOn;
    if (firing && me.cd <= 0 && !me.rel) { fire(me, me.w, me.ang); me.cd = WEAP[me.w].cd * (me.mech ? .6 : 1); }
    S.crates = S.crates.filter(function (c) { if (Math.hypot(c.x - me.x, c.y - me.y) < 30) { me.ammo = me.ammo.map(function (a, i) { return a + WEAP[i].mag * 2; }); me.gren = 4; me.hp = Math.min(me.mhp, me.hp + 50); banner('Resupplied'); E.sfx('bag'); return false; } return true; });
    S.loot = S.loot.filter(function (l) { if (Math.hypot(l.x - me.x, l.y - me.y) < 34) { var r = main.querySelector('#svfx'), c = main.querySelector('#svc'), k = c.clientWidth / c.width * (c.width / S.vw); var q = w2s(l.x, l.y); E.drop(r, q.fx * c.clientWidth, q.fy * c.clientHeight, l.it, 'Starfall Vanguard: ' + MISSIONS[0].n); return false; } return true; });
    // spawns + escalation
    var host = !net || net.host;
    if (host && S.phase !== 'drop') { S.spawnT -= dt; var esc2 = 1 + S.t / 60; if (S.phase === 'extract') esc2 *= 1.8;
      if (S.spawnT <= 0) { S.spawnT = Math.max(.6, 3.2 / esc2); var cap = 26 + Math.floor(esc2 * 6); if (S.foes.length < cap) { S.nests.forEach(function (n) { if (n.hp > 0 && S.rng() < .6) spawnFoe(S.rng() < .12 * esc2 ? 'brute' : (S.rng() < .3 ? 'wasp' : 'bug'), n.x + (S.rng() - .5) * 60, n.y + (S.rng() - .5) * 60); }); if (S.rng() < .35) { var ex = S.rng() < .5 ? 40 : S.W - 40; spawnFoe(S.rng() < .1 * esc2 ? 'walker' : 'drone', ex, 200 + S.rng() * 1000); } if (S.phase === 'extract') for (var q = 0; q < 2; q++) spawnFoe('bug', S.ext.x + (S.rng() - .5) * 900, S.ext.y - 500); } }
      S.npcT -= dt; if (S.npcT <= 0) { S.npcT = Math.max(8, 22 - S.t / 20); if (S.allies.length < 14) spawnAllies(3, S.rng() < .5 ? 60 : S.W - 60, 300 + S.rng() * 1200); for (var z = 0; z < Math.min(10, 2 + S.t / 40); z++) spawnFoe(S.rng() < .5 ? 'bug' : 'drone', S.W * S.rng(), 120 + S.rng() * 300); } }
    // foes
    var targets = S.players.filter(function (p) { return p.hp > 0 && S.phase !== 'drop'; }).concat(S.allies);
    S.foes.forEach(function (f) { var F = FOE[f.kind], best = null, bd = 1e9; targets.forEach(function (t) { var d = Math.hypot(t.x - f.x, t.y - f.y); if (d < bd) { bd = d; best = t; } }); f.cd -= dt; if (f.flash) f.flash -= dt;
      if (!best) return; var a = Math.atan2(best.y - f.y, best.x - f.x); f.ang = a;
      if (F.gun) { if (bd > 220) { f.x += Math.cos(a) * F.sp * dt; f.y += Math.sin(a) * F.sp * dt; } if (bd < 420 && f.cd <= 0) { f.cd = F.gun; if (F.rk) S.bullets.push({ x: f.x, y: f.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, rocket: 1, by: f.id, life: 2, team: 'x', red: 1 }); else S.bullets.push({ x: f.x, y: f.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, dmg: F.dmg, by: f.id, life: 1.2, team: 'x', red: 1 }); } }
      else { if (bd > f.r + best.r) { f.x += Math.cos(a) * F.sp * dt; f.y += Math.sin(a) * F.sp * dt; } else if (f.cd <= 0) { f.cd = .8; hurt(best, F.dmg, f.id); } } });
    // allies (NPC squads): pick the nearest foe, advance and shoot; they fight their own battles across the map
    S.allies.forEach(function (al) { al.cd -= dt; var best = null, bd = 1e9; S.foes.forEach(function (f) { var d = Math.hypot(f.x - al.x, f.y - al.y); if (d < bd) { bd = d; best = f; } }); if (!best) return; var a = Math.atan2(best.y - al.y, best.x - al.x); al.ang = a; if (bd > 260) { al.x += Math.cos(a) * 110 * dt; al.y += Math.sin(a) * 110 * dt; } else if (al.cd <= 0) { al.cd = al.w === 2 ? .1 : .18; fire(al, al.w, a + (S.rng2() - .5) * .08); } });
    S.sentries.forEach(function (s) { s.t -= dt; s.cd -= dt; var best = null, bd = 480; S.foes.forEach(function (f) { var d = Math.hypot(f.x - s.x, f.y - s.y); if (d < bd) { bd = d; best = f; } }); if (best && s.cd <= 0 && s.ammo > 0) { s.ang = Math.atan2(best.y - s.y, best.x - s.x); s.cd = .09; s.ammo--; fire({ x: s.x, y: s.y, id: 'sentry', team: 'v', kind: 's' }, 2, s.ang); } }); S.sentries = S.sentries.filter(function (s) { return s.t > 0 && s.ammo > 0; });
    // bullets (friendly fire: hits anyone but the shooter)
    S.bullets = S.bullets.filter(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.gren !== undefined) { b.vx *= .97; b.vy *= .97; b.gren -= dt; if (b.gren <= 0) { boom(b.x, b.y, 110, 150, b.by); return false; } return true; }
      if (b.flame) { part({ x: b.x, y: b.y, life: .25, sz: 10 + S.rng2() * 10, col: S.rng2() < .5 ? '#ff7a1a' : '#ffd25a', add: true, grow: 30 }); }
      if (b.life <= 0) { if (b.rocket) boom(b.x, b.y, 95, 140, b.by); return false; }
      var hitU = null; all().some(function (u) { if (u.id === b.by) return false; if (Math.hypot(u.x - b.x, u.y - b.y) < u.r + (b.flame ? 10 : 2)) { hitU = u; return true; } return false; });
      if (hitU) { if (b.rocket) { boom(b.x, b.y, 95, 140, b.by); return false; } if (net && !net.host && hitU.team === 'x') net.send({ t: 'hit', id: hitU.id, d: b.dmg }); hurt(hitU, b.dmg, b.by); if (E.gore() && FOE[hitU.kind] && FOE[hitU.kind].bio) part({ x: b.x, y: b.y, vx: b.vx * .1, vy: b.vy * .1, life: .3, sz: 3, col: '#9ad13a', bake: 'rgba(130,180,40,.6)' }); return !!b.pierce; }
      var hn = S.nests.find(function (n) { return n.hp > 0 && Math.hypot(n.x - b.x, n.y - b.y) < 40; }); if (hn) { if (b.rocket) boom(b.x, b.y, 95, 140, b.by); else hitNest(hn, b.dmg); return false; }
      return b.x > 0 && b.y > 0 && b.x < S.W && b.y < S.H; });
    S.foes = S.foes.filter(function (f) { return f.hp > 0; }); S.allies = S.allies.filter(function (a) { return a.hp > 0; });
    S.drops = S.drops.filter(function (d) { d.t -= dt; if (d.t <= 0) { land(d); return false; } return true; });
    // particles
    S.parts = S.parts.filter(function (p) { p.t += dt; if (p.t >= p.life) { if (p.bake) { var dx = S.dec.getContext('2d'); dx.fillStyle = p.bake; dx.fillRect(p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz * .7); } S.pool.push(p); return false; } p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; if (p.g) { p.vz -= p.g * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz *= -.3; p.vx *= .5; p.vy *= .5; } } else { p.vx = (p.vx || 0) * .94; p.vy = (p.vy || 0) * .94; } p.sz = Math.max(.5, p.sz + p.grow * dt); return true; });
    S.shake *= .86; S.kick = (S.kick || 0) * .7; if (S.hurtT) S.hurtT -= dt;
    if (S.phase === 'extract') { var inZ = S.players.some(function (p) { return p.hp > 0 && Math.hypot(p.x - S.ext.x, p.y - S.ext.y) < 90; }); if (inZ) S.ext.t -= dt; if (S.ext.t <= 0) win(); }
    if (S.players.every(function (p) { return p.hp <= 0; }) && S.phase !== 'drop' && !S.reviving) { S.reviving = 1; banner('You are down! Call a Second Wind Pod or wait for your squad.'); setTimeout(function () { if (S && S.players.every(function (p) { return p.hp <= 0; })) lose('Squad lost'); else if (S) S.reviving = 0; }, 8000); }
  }
  function win() { if (S.over) return; S.over = 1; E.music.play('victory'); banner('Mission complete! Extraction!', 'big win'); E.trophy.add({ kind: 'mission', name: 'Extracted from ' + MISSIONS[0].n, base: 'helm', where: 'Starfall Vanguard' }); E.reward('vanguard', 40 + S.myk); end(true); }
  function lose(why) { if (S.over) return; S.over = 1; banner(why, 'big'); end(false); }
  function end(ok) { var el = main.querySelector('#svend'); el.hidden = false; el.innerHTML = '<div class="sv-endc"><h2>' + (ok ? 'Mission complete' : 'Mission failed') + '</h2><p class="sm">' + S.myk + ' kills by you · ' + S.kills + ' by the squad · ' + S.nestsDown + '/' + S.nests.length + ' hives</p><div class="row" style="gap:8px;justify-content:center"><button class="btn" id="svagain">Drop again</button><button class="btn g" id="svout">Back to Game Night</button></div></div>'; el.querySelector('#svagain').onclick = function () { start(main); }; el.querySelector('#svout').onclick = function () { quit(); IC.go('play'); }; }
  // ---------------- render (visual quality scales with tier) ----------------
  function s2w(fx, fy) { var vc = S.vc || { cx: S.cam.x + S.vw / 2, cy: S.cam.y + S.vh / 2 }, z = S.zm || 1, dx = (fx - .5) * S.vw / z, dy = (fy - .5) * S.vh / z, A = S.camA || 0; return { x: vc.cx + dx * Math.cos(A) - dy * Math.sin(A), y: vc.cy + dx * Math.sin(A) + dy * Math.cos(A) }; }
  function w2s(wx, wy) { var vc = S.vc || { cx: S.cam.x + S.vw / 2, cy: S.cam.y + S.vh / 2 }, z = S.zm || 1, A = -(S.camA || 0), dx = wx - vc.cx, dy = wy - vc.cy; return { fx: .5 + (dx * Math.cos(A) - dy * Math.sin(A)) * z / S.vw, fy: .5 + (dx * Math.sin(A) + dy * Math.cos(A)) * z / S.vh }; }
  var ICO = { l: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 3v5h5"/></svg>', r: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3v5h-5"/></svg>', i: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="6"/><path d="M11 8v6M8 11h6M16 16l4 4"/></svg>', o: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="6"/><path d="M8 11h6M16 16l4 4"/></svg>' };
  function camRot(d) { if (!S) return; S.camTA = (S.camTA || 0) + d * Math.PI / 2; E.sfx('select'); }
  function camZoom(f) { if (!S) return; S.tzm = Math.max(.75, Math.min(1.8, (S.tzm || 1) * f)); }
  function render(c, x) { var me = S.me, vw = S.vw, vh = S.vh, sc = c.width / vw; S.cam.x += ((me.x - vw / 2) - S.cam.x) * .12; S.cam.y += ((me.y - vh / 2) - S.cam.y) * .12; S.cam.x = Math.max(0, Math.min(S.W - vw, S.cam.x)); S.cam.y = Math.max(0, Math.min(S.H - vh, S.cam.y));
    var sx = (S.rng2() - .5) * S.shake, sy = (S.rng2() - .5) * S.shake; if (S.camTA == null) { S.camTA = S.camA = 0; S.zm = S.tzm = 1; } S.camA += (S.camTA - S.camA) * .14; S.zm += (S.tzm - S.zm) * .14; var cx = S.cam.x + vw / 2, cy = S.cam.y + vh / 2, RR = Math.hypot(vw, vh) / 2 / Math.min(1, S.zm) + 40; S.vc = { cx: cx, cy: cy }; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#2a1810'; x.fillRect(0, 0, c.width, c.height); x.translate(c.width / 2, c.height / 2); x.scale(sc * S.zm, sc * S.zm); x.rotate(-S.camA); x.translate(-cx + sx - Math.cos(me.ang) * (S.kick || 0), -cy + sy - Math.sin(me.ang) * (S.kick || 0)); if (S.mouse.has && S.mouse.sx != null) { var w0 = s2w(S.mouse.sx, S.mouse.sy); S.mouse.wx = w0.x; S.mouse.wy = w0.y; }
    if (!S.pat) { var gi = IMG('ground'); if (gi.complete && gi.naturalWidth) S.pat = x.createPattern(gi, 'repeat'); } x.fillStyle = S.pat || '#5a3424'; x.fillRect(cx - RR, cy - RR, RR * 2, RR * 2); var dx0 = Math.max(0, cx - RR), dy0 = Math.max(0, cy - RR), dw = Math.min(S.dec.width, cx + RR) - dx0, dh = Math.min(S.dec.height, cy + RR) - dy0; if (dw > 0 && dh > 0) x.drawImage(S.dec, dx0, dy0, dw, dh, dx0, dy0, dw, dh);
    if (S.ext) { x.strokeStyle = 'rgba(120,220,255,' + (.5 + Math.sin(S.t * 5) * .3) + ')'; x.lineWidth = 4; x.setLineDash([12, 8]); x.beginPath(); x.arc(S.ext.x, S.ext.y, 90, 0, 6.3); x.stroke(); x.setLineDash([]); }
    var spr = function (k, X, Y, a, s, fl) { var im = IMG(k); if (!im.complete || !im.naturalWidth) return; var w = s, h = s * im.naturalHeight / im.naturalWidth; x.save(); x.translate(X, Y); x.rotate(a + Math.PI / 2); if (fl > 0) x.filter = 'brightness(2.5)'; x.drawImage(im, -w / 2, -h / 2, w, h); x.restore(); };
    S.nests.forEach(function (n) { if (n.hp > 0) { spr('nest', n.x, n.y, -Math.PI / 2, 96 + Math.sin(S.t * 3) * 3, n.flash -= .016); bar(x, n.x, n.y - 56, n.hp / n.mhp, '#ffcf5a'); } });
    S.crates.forEach(function (c2) { spr('crate', c2.x, c2.y, -Math.PI / 2, 38, 0); }); S.sentries.forEach(function (s) { spr('sentry', s.x, s.y, s.ang, 46, 0); });
    S.drops.forEach(function (d) { x.strokeStyle = '#ff4a4a'; x.lineWidth = 2; x.beginPath(); x.arc(d.x, d.y, 16 + Math.sin(S.t * 12) * 4, 0, 6.3); x.stroke(); x.fillStyle = 'rgba(255,80,80,.35)'; x.fillRect(d.x - 1.5, d.y - 400, 3, 400); });
    S.foes.forEach(function (f) { var F = FOE[f.kind]; if (f.kind === 'wasp') { x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(f.x + 8, f.y + 14, 10, 6, 0, 0, 6.3); x.fill(); } spr(F.img, f.x, f.y, f.ang, f.r * 2.6, f.flash); if (f.hp < f.mhp && f.mhp > 100) bar(x, f.x, f.y - f.r - 8, f.hp / f.mhp, '#ff5a5a'); });
    S.allies.forEach(function (a) { spr('trooper', a.x, a.y, a.ang, 30, 0); });
    S.players.forEach(function (p) { if (p.hp <= 0) return; var dy = p.drop > 0 ? -p.drop * 500 : 0; if (p.drop > 0) { spr('pod', p.x, p.y + dy, -Math.PI / 2, 40, 0); return; } if (p.mech > 0) spr('mech', p.x, p.y, p.ang, 64, 0); else spr(p.shield > 0 ? 'trooperpack' : 'trooper', p.x, p.y, p.ang, 34, p.flash); if (p.shield > 0) { x.strokeStyle = 'rgba(120,200,255,.6)'; x.lineWidth = 2; x.beginPath(); x.arc(p.x, p.y, 24, 0, 6.3); x.stroke(); } if (p !== S.me) { x.fillStyle = '#9fe0ff'; x.font = '11px sans-serif'; x.textAlign = 'center'; x.fillText((IC.ui.mem(p.id) || { name: 'Squad' }).name, p.x, p.y - 26); } });
    S.bullets.forEach(function (b) { if (b.gren !== undefined) { x.fillStyle = '#3a4a2a'; x.beginPath(); x.arc(b.x, b.y, 5, 0, 6.3); x.fill(); return; } if (b.flame) return; x.strokeStyle = b.red ? '#ff4a3a' : b.rocket ? '#ffb04a' : '#fff0a0'; x.lineWidth = b.rocket ? 4 : 2; x.globalCompositeOperation = 'lighter'; x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x - b.vx * .03, b.y - b.vy * .03); x.stroke(); x.globalCompositeOperation = 'source-over'; });
    S.parts.forEach(function (p) { var k = 1 - p.t / p.life; if (p.add) x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.max(0, k * p.fade); if (p.ring) { x.strokeStyle = p.col; x.lineWidth = 3; x.beginPath(); x.arc(p.x, p.y, p.ring * (p.t / p.life), 0, 6.3); x.stroke(); } else { x.fillStyle = p.col; x.beginPath(); x.arc(p.x, p.y - p.z, p.sz, 0, 6.3); x.fill(); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; });
    S.loot.forEach(function (l) { x.fillStyle = E.rarColor(l.it.rar); x.beginPath(); x.arc(l.x, l.y, 6 + Math.sin(S.t * 6) * 2, 0, 6.3); x.fill(); });
    // muzzle light + aim line
    if (S.me.hp > 0) { x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1; x.beginPath(); x.moveTo(me.x, me.y); x.lineTo(me.x + Math.cos(me.ang) * 160, me.y + Math.sin(me.ang) * 160); x.stroke(); }
    x.setTransform(1, 0, 0, 1, 0, 0); if (S.hurtT > 0) { x.fillStyle = 'rgba(200,0,0,' + S.hurtT * .6 + ')'; x.fillRect(0, 0, c.width, c.height); }
    function bar(x, X, Y, k, col) { x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(X - 22, Y, 44, 5); x.fillStyle = col; x.fillRect(X - 22, Y, 44 * k, 5); }
  }
  function hud() { var me = S.me, W = WEAP[me.w], el = main.querySelector('#svhud'); if (!el) return; var m = Math.max(0, Math.ceil(S.left)), obj = S.phase === 'extract' ? 'Hold the extraction zone: ' + Math.ceil(S.ext.t) + 's' : 'Destroy hive nests: ' + S.nestsDown + '/' + S.nests.length;
    el.innerHTML = '<div class="sv-obj"><b>' + obj + '</b><span>' + Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2) + '</span></div><div class="sv-stat"><div class="sv-hp"><i style="width:' + Math.max(0, me.hp) + '%"></i></div>' + (me.mech > 0 ? '<span class="xs">Titan Frame ' + Math.ceil(me.mech) + '</span>' : '') + (me.shield > 0 ? '<span class="xs">Shield ' + Math.ceil(me.shield) + '</span>' : '') + '<span class="sv-w">' + W.n + ' · ' + (me.rel ? 'reloading' : me.clip[me.w] + '/' + me.ammo[me.w]) + ' · grenades ' + me.gren + '</span><span class="xs mut">Squad kills ' + S.kills + '</span></div>'; }
  // ---------------- view + loop ----------------
  function start(m) {
    main = m; quit(); newMission(1234 + Math.floor(Date.now() / 600000)); // same 10-minute seed for everyone joining
    main.innerHTML = '<div class="view sv">' + E.chrome('Starfall Vanguard') + '<div class="sv-wrap" id="svwrap"><canvas id="svc"></canvas><div class="tac-cam sv-cam" role="toolbar" aria-label="Camera"><button data-c="l" aria-label="Turn camera left">' + ICO.l + '</button><button data-c="r" aria-label="Turn camera right">' + ICO.r + '</button><button data-c="i" aria-label="Zoom in">' + ICO.i + '</button><button data-c="o" aria-label="Zoom out">' + ICO.o + '</button></div><div class="sv-fx" id="svfx"></div><div class="sv-hud" id="svhud"></div>' +
      '<div class="sv-btns"><button class="sv-b" id="svwep" aria-label="Switch weapon">Weapon</button><button class="sv-b" id="svgr" aria-label="Throw grenade">Grenade</button><button class="sv-b hot" id="svcall" aria-label="Call-in codes">Call-in</button></div>' +
      '<div class="sv-combo" id="svcombo" hidden><div class="sv-clist"></div><div class="sv-pad"><button data-k="U">▲</button><button data-k="L">◀</button><button data-k="D">▼</button><button data-k="R">▶</button></div><button class="sv-x" aria-label="Close call-ins">✕</button></div><div class="sv-end" id="svend" hidden></div></div>' +
      '<div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap"><button class="btn g s" id="svquit">Game Night</button><button class="btn g s" id="svhelp">Controls</button><span class="xs mut">' + esc(MISSIONS[0].brief) + '</span></div></div>';
    E.wire(main); main.querySelector('.view').insertAdjacentHTML('beforeend', IC.ui.footer());
    var c = main.querySelector('#svc'), wrap = main.querySelector('#svwrap');
    var size = function () { var w = wrap.clientWidth, h = Math.min(innerHeight * .72, w * (E.tier() === 'desktop' ? .6 : 1.25)), dpr = Math.min(E.tier() === 'desktop' ? 2 : 1.5, devicePixelRatio || 1) / (E._lowfps ? 1.4 : 1); c.style.height = h + 'px'; c.width = w * dpr; c.height = h * dpr; S.vw = E.tier() === 'desktop' ? 1100 : 560; S.vh = S.vw * h / w; };
    size(); addEventListener('resize', size); S.size = size;
    main.querySelectorAll('.sv-cam [data-c]').forEach(function (b) { b.onclick = function () { var d = b.dataset.c; if (d === 'l') camRot(-1); else if (d === 'r') camRot(1); else camZoom(d === 'i' ? 1.2 : 1 / 1.2); }; }); c.addEventListener('wheel', function (e) { e.preventDefault(); camZoom(e.deltaY < 0 ? 1.1 : 1 / 1.1); }, { passive: false });
    main.querySelector('#svquit').onclick = function () { quit(); IC.go('play'); }; main.querySelector('#svhelp').onclick = help;
    main.querySelector('#svwep').onclick = function () { S.me.w = (S.me.w + 1) % WEAP.length; E.sfx('select'); }; main.querySelector('#svgr').onclick = throwGren; main.querySelector('#svcall').onclick = function () { S.comboOn ? closeCombo() : openCombo(); };
    main.querySelectorAll('.sv-pad [data-k]').forEach(function (b) { b.onpointerdown = function (e) { e.preventDefault(); comboKey(b.dataset.k); }; }); main.querySelector('.sv-x').onclick = closeCombo;
    // touch: left half moves, right half aims (fires when pushed far)
    var tp = {}; var toW = function (e) { var r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width }; };
    c.addEventListener('pointerdown', function (e) { var p = toW(e); if (e.pointerType === 'mouse') { S.mouse.down = true; return; } tp[e.pointerId] = { sx: p.x, sy: p.y, side: p.x < p.w / 2 ? 'L' : 'R' }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', function (e) { var p = toW(e), r = c.getBoundingClientRect(); if (e.pointerType === 'mouse') { S.mouse.has = true; S.mouse.sx = p.x / r.width; S.mouse.sy = p.y / r.height; var w1 = s2w(S.mouse.sx, S.mouse.sy); S.mouse.wx = w1.x; S.mouse.wy = w1.y; return; } var t = tp[e.pointerId]; if (!t) return; var dx = (p.x - t.sx) / 50, dy = (p.y - t.sy) / 50, l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } if (t.side === 'L') S.stick = { x: dx, y: dy }; else S.aimStick = { x: dx, y: dy }; });
    var up = function (e) { if (e.pointerType === 'mouse') { S.mouse.down = false; return; } var t = tp[e.pointerId]; if (t) { if (t.side === 'L') S.stick = null; else S.aimStick = null; } delete tp[e.pointerId]; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    addEventListener('keydown', keyDown); addEventListener('keyup', keyUp);
    S.stopFps = E.fpsWatch(function () { size(); });
    E.music.play('battle'); netJoin(); var last = performance.now(), acc = 0, x = c.getContext('2d'), hudT = 0;
    raf = requestAnimationFrame(function fr(now) { if (!S || !main.querySelector('#svc')) return quit(); var dt = Math.min(.1, (now - last) / 1000); last = now; acc += dt; while (acc >= 1 / 60) { if (!S.over) step(1 / 60); acc -= 1 / 60; } render(c, x); hudT -= dt; if (hudT <= 0) { hud(); hudT = .15; if (S.comboOn) drawCombo(); } if (net) net.tick(dt); raf = requestAnimationFrame(fr); });
  }
  function help() { IC.ui.modal('<h2>Controls</h2><div class="sv-help"><p class="sm"><b>Phone:</b> drag on the left half to move, drag on the right half to aim (push far to fire). Buttons: Weapon, Grenade, Call-in.</p><p class="sm"><b>Keyboard and mouse:</b> WASD move · mouse aim · click fire · 1–6 weapons · G grenade · F or hold Ctrl for call-ins, then type the code with the arrow keys · Q / E turn the camera · mouse wheel zoom · H this help.</p><div class="sm"><b>Call-in codes</b>' + CALL.map(function (c) { return '<div class="sv-hrow"><span>' + c.n + '</span><span class="sv-code">' + c.c.split('').map(function (k) { return ARW[k]; }).join(' ') + '</span><span class="xs mut">' + c.ds + '</span></div>'; }).join('') + '</div><div class="sm"><b>Weapons</b> ' + WEAP.map(function (w) { return w.n; }).join(' · ') + '</div><p class="xs mut">Friendly fire is on. Strikes hurt anyone inside the blast.</p></div>'); }
  function quit() { cancelAnimationFrame(raf); removeEventListener('keydown', keyDown); removeEventListener('keyup', keyUp); if (S && S.size) removeEventListener('resize', S.size); if (S && S.stopFps) S.stopFps(); if (net) net.leave(); E.music.stop(); }
  // ---------------- drop-in co-op: each client owns its trooper; the host owns enemies (Supabase Realtime) ----------------
  function netJoin() { net = null; if (!(IC.data && IC.data.mode === 'supabase')) return; var ch = IC.data.client().channel('ic-vanguard-' + S.seed, { config: { presence: { key: meId() }, broadcast: { self: false } } }), t = 0, te = 0;
    net = { host: true, send: function (m) { ch.send({ type: 'broadcast', event: 'm', payload: m }); }, leave: function () { try { ch.unsubscribe(); } catch (e) { } net = null; },
      tick: function (dt) { t -= dt; te -= dt; var me = S.me; if (t <= 0) { t = .1; net.send({ t: 'p', id: me.id, x: me.x, y: me.y, a: me.ang, hp: me.hp, w: me.w, f: S.mouse.down || !!(S.aimStick && Math.hypot(S.aimStick.x, S.aimStick.y) > .55), m: me.mech > 0, s: me.shield > 0 }); } if (net.host && te <= 0) { te = .2; net.send({ t: 'e', f: S.foes.slice(0, 80).map(function (f) { return [f.id, f.kind, f.x | 0, f.y | 0, f.hp | 0]; }), n: S.nests.map(function (n) { return n.hp | 0; }), ph: S.phase, ex: S.ext }); } } };
    ch.on('presence', { event: 'sync' }, function () { var ids = Object.keys(ch.presenceState()).sort(); net.host = ids[0] === meId(); S.players = S.players.filter(function (p) { return p === S.me || ids.indexOf(p.id) >= 0; }); });
    ch.on('broadcast', { event: 'm' }, function (e) { var m = e.payload; if (!S) return;
      if (m.t === 'p') { var p = S.players.find(function (q) { return q.id === m.id; }); if (!p) { if (S.players.length >= 6) return; p = mkP(m.id, m.x, m.y); p.drop = 0; S.players.push(p); } p.x = m.x; p.y = m.y; p.ang = m.a; p.hp = m.hp; p.w = m.w; p.mech = m.m ? 1 : 0; p.shield = m.s ? 1 : 0; if (m.f) { p.cd = (p.cd || 0) - .1; if (p.cd <= 0) { fire(p, p.w, p.ang); p.cd = WEAP[p.w].cd; } } }
      if (m.t === 'e' && !net.host) { var map = {}; S.foes.forEach(function (f) { map[f.id] = f; }); S.foes = m.f.map(function (a) { var f = map[a[0]] || { id: a[0], kind: a[1], r: FOE[a[1]].r, team: 'x', cd: 1, ang: 0, mhp: FOE[a[1]].hp }; f.x = a[2]; f.y = a[3]; f.hp = a[4]; return f; }); m.n.forEach(function (h, i) { if (S.nests[i]) S.nests[i].hp = h; }); if (m.ph === 'extract' && S.phase !== 'extract') { S.phase = 'extract'; S.ext = m.ex; } }
      if (m.t === 'hit' && net.host) { var f = S.foes.find(function (q) { return q.id === m.id; }); if (f) hurt(f, m.d, 'remote'); }
      if (m.t === 'call') { var c = CALL.find(function (q) { return q.k === m.k; }); if (c) callIn(c, { p: { id: 'remote', ang: m.a, cds: {} }, x: m.x, y: m.y }); } });
    ch.subscribe(function (s) { if (s === 'SUBSCRIBED') ch.track({ at: Date.now() }); });
  }
  IC.vanguard = { camRot: camRot, camZoom: camZoom, start: start, state: function () { return S; }, CALL: CALL, WEAP: WEAP, callIn: callIn };
  V.vanguard = function (m) { start(m); };
  var play0 = V.play; V.play = async function (m) { await play0(m); var v = m.querySelector('.view') || m; if (v.querySelector('.sv-tile')) return; var t = document.createElement('button'); t.className = 'sv-tile card'; t.innerHTML = '<img alt="" src="img/sv/trooper.webp"><div><b>Starfall Vanguard</b><div class="xs mut">Drop-pod squad shooter · up to 6 · call-ins · extraction</div></div><img alt="" src="img/sv/bug.webp">'; t.onclick = function () { IC.go('vanguard'); }; var g = v.querySelector('.gtiles'); (g ? g.parentElement : v).insertBefore(t, g || v.firstChild.nextSibling); };
})();
