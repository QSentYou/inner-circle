// 0.5.1 Kindred Clash depth: original per-type SFX, level-up / bond / evolution cinematics, trainer progression,
// type chart + matchup signposts, four more kindred and more moves. Runs after critters.js; old saves keep working.
(function () {
  'use strict';
  var K = IC.critters; if (!K) return;
  var E = IC.engine, esc = IC.ui.esc, SP = K.SP, TY = K.TY;
  var get = function (k, d) { try { var v = JSON.parse(localStorage.getItem('ic.v1.' + k)); return v == null ? d : v; } catch (e) { return d; } }, put = function (k, v) { try { localStorage.setItem('ic.v1.' + k, JSON.stringify(v)); } catch (e) { } };
  var STRONG = { Ember: ['Bloom'], Tide: ['Ember', 'Stone'], Bloom: ['Tide', 'Stone'], Volt: ['Tide', 'Shade'], Stone: ['Volt', 'Ember'], Shade: ['Bloom', 'Volt'] };
  // ---------- more kindred ----------
  var m = function (n, t, p, k, lv) { return { n: n, t: t, p: p, k: k || 'dmg', lv: lv || 1 }; };
  var NEW = {
    lumifin: { n: 'Lumifin', t: 'Tide', b: [44, 12, 11, 11], ds: 'A deep-sea lizard whose lantern lure lights the way home.', mv: [m('Nibble', 'Plain', 6), m('Lantern Lure', 'Shade', 8), m('Glow Calm', 'Tide', 0, 'heal', 3), m('Deep Dive', 'Tide', 12, 'dmg', 5), m('Dazzle Flash', 'Volt', 0, 'weak', 7), m('Pressure Wave', 'Tide', 16, 'dmg', 10)] },
    quartzling: { n: 'Quartzling', t: 'Stone', b: [48, 12, 15, 7], ds: 'Crystals grow on its back and hum in the rain.', mv: [m('Claw Scrape', 'Plain', 6), m('Shard Shot', 'Stone', 8), m('Crystal Skin', 'Stone', 0, 'def', 3), m('Prism Beam', 'Volt', 12, 'dmg', 5), m('Rattle Hum', 'Shade', 0, 'weak', 7), m('Geode Crash', 'Stone', 16, 'dmg', 10)] },
    galewisp: { n: 'Galewisp', t: 'Volt', b: [38, 14, 9, 16], ds: 'A storm-cloud fox. It chases lightning for fun.', mv: [m('Tail Flick', 'Plain', 6), m('Spark Dash', 'Volt', 8), m('Static Fur', 'Volt', 0, 'def', 3), m('Thunder Fang', 'Volt', 12, 'dmg', 5), m('Cloudburst', 'Tide', 10, 'dmg', 7), m('Storm Surge', 'Volt', 16, 'dmg', 10)] },
    dewvine: { n: 'Dewvine', t: 'Bloom', b: [46, 11, 12, 11], ds: 'A fawn crowned in blossoms. Wherever it rests, flowers follow.', mv: [m('Nuzzle', 'Plain', 6), m('Seed Shot', 'Bloom', 8), m('Dew Veil', 'Bloom', 0, 'heal', 3), m('Antler Bloom', 'Bloom', 12, 'dmg', 5), m('Soft Step', 'Plain', 0, 'def', 7), m('Canopy Crash', 'Bloom', 16, 'dmg', 10)] }
  };
  Object.keys(NEW).forEach(function (k) { if (!SP[k]) SP[k] = NEW[k]; });
  var MORE = { Ember: ['Searing Rush', 'Kindle Ward', 'Sunfall'], Tide: ['Crashing Tide', 'Mist Veil', 'Tsunami Bell'], Bloom: ['Thorn Barrage', 'Verdant Mend', 'Wildbloom Nova'], Volt: ['Overcharge', 'Ion Shell', 'Skyfall Arc'], Stone: ['Avalanche', 'Granite Wall', 'Mountain Drop'], Shade: ['Umbral Rend', 'Fade Out', 'Midnight Maw'], Plain: ['Mighty Tackle', 'Second Wind', 'Titan Strike'] };
  Object.keys(SP).forEach(function (k) { var s = SP[k], names = s.mv.map(function (x) { return x.n; }); if (s.mv.some(function (x) { return x.lv >= 12; }) || names.indexOf((MORE[s.t] || [])[0]) >= 0) return; var q = MORE[s.t]; if (!q) return;
    s.mv.push(m(q[0], s.t, 18, 'dmg', 12), m(q[1], s.t, 0, s.t === 'Shade' ? 'weak' : s.t === 'Plain' || s.t === 'Bloom' || s.t === 'Tide' ? 'heal' : 'def', 14), m(q[2], s.t, 22, 'dmg', 20)); });
  // ---------- original procedural SFX ----------
  var AC = null, NB = null;
  function ctx() { try { if (!AC) { var C = window.AudioContext || window.webkitAudioContext; AC = new C(); var n = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = n.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NB = n; } if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } }
  function sfx(name) { if (name.indexOf('kc:') !== 0) return false; var v = E && E.vol ? E.vol() : { sfx: .8, mute: false }; if (v.mute) return true; var ac = ctx(); if (!ac) return false; var t0 = ac.currentTime + .005, vol = (v.sfx == null ? .8 : v.sfx) * .9, k = name.slice(3);
    var out = ac.createGain(); out.gain.value = vol; out.connect(ac.destination);
    var tone = function (f, ty, a, d, g, f2) { var o = ac.createOscillator(), e = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t0 + a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + a + d); o.connect(e).connect(out); e.gain.setValueAtTime(0, t0 + a); e.gain.linearRampToValueAtTime(g, t0 + a + .01); e.gain.exponentialRampToValueAtTime(.0008, t0 + a + d); o.start(t0 + a); o.stop(t0 + a + d + .05); };
    var noise = function (a, d, g, ft, f1, f2) { var s = ac.createBufferSource(), e = ac.createGain(), fl = ac.createBiquadFilter(); s.buffer = NB; fl.type = ft || 'bandpass'; fl.frequency.setValueAtTime(f1 || 1200, t0 + a); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + a + d); s.connect(fl).connect(e).connect(out); e.gain.setValueAtTime(0, t0 + a); e.gain.linearRampToValueAtTime(g, t0 + a + .01); e.gain.exponentialRampToValueAtTime(.0008, t0 + a + d); s.start(t0 + a, Math.random() * .5); s.stop(t0 + a + d + .05); };
    if (k === 'wind') { tone(180, 'sine', 0, .22, .12, 420); }
    else if (k === 'Ember') { noise(0, .45, .35, 'lowpass', 400, 3000); for (var i = 0; i < 6; i++) noise(.08 + i * .06, .05, .22, 'highpass', 3000); tone(110, 'sawtooth', 0, .3, .06, 220); }
    else if (k === 'Tide') { tone(420, 'sine', 0, .25, .2, 900); tone(600, 'sine', .08, .2, .12, 1200); [0, .1, .17].forEach(function (a, i) { tone(900 + i * 220, 'sine', .15 + a, .07, .14, 1500); }); noise(0, .3, .15, 'bandpass', 700, 1800); }
    else if (k === 'Bloom') { tone(523, 'triangle', 0, .35, .2); tone(659, 'triangle', .07, .35, .17); tone(784, 'triangle', .14, .45, .15); noise(0, .3, .1, 'highpass', 5000); }
    else if (k === 'Volt') { tone(2400, 'sawtooth', 0, .22, .16, 180); tone(1200, 'square', 0, .12, .08, 90); noise(0, .1, .35, 'highpass', 5000); noise(.1, .08, .3, 'highpass', 4000); tone(70, 'sine', .02, .3, .2); }
    else if (k === 'Stone') { tone(140, 'sine', 0, .35, .42, 45); noise(0, .25, .4, 'lowpass', 900, 200); noise(.12, .3, .18, 'lowpass', 600, 150); }
    else if (k === 'Shade') { tone(330, 'sine', 0, .6, .15, 140); tone(335, 'sine', 0, .6, .15, 130); tone(660, 'triangle', .05, .5, .06, 220); noise(0, .5, .08, 'bandpass', 400, 150); }
    else if (k === 'Plain') { noise(0, .08, .35, 'bandpass', 1500); tone(190, 'sine', 0, .16, .35, 80); }
    else if (k === 'hit') { noise(0, .09, .4, 'bandpass', 1000); tone(160, 'square', 0, .1, .18, 70); }
    else if (k === 'crit') { noise(0, .12, .45, 'bandpass', 1400); tone(140, 'square', 0, .14, .22, 55); tone(1318, 'sine', .04, .5, .16); tone(1976, 'sine', .08, .55, .1); }
    else if (k === 'faint') { tone(520, 'sine', 0, .7, .24, 70); tone(262, 'triangle', .1, .7, .12, 50); }
    else if (k === 'heal') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 'sine', i * .08, .4, .13); }); }
    else if (k === 'level') { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 'triangle', i * .09, .6, .16); tone(f * 2, 'sine', i * .09 + .02, .5, .05); }); tone(131, 'sine', 0, 1.2, .2); }
    else if (k === 'bond') { [392, 494, 587].forEach(function (f) { tone(f, 'sine', 0, 1.4, .13); }); [1047, 1319, 1568, 2093].forEach(function (f, i) { tone(f, 'sine', .3 + i * .12, .5, .08); }); }
    else if (k === 'evolve') { tone(200, 'sawtooth', 0, 1.6, .08, 1600); [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 'triangle', 1.2 + i * .08, .9, .15); }); noise(1.2, .6, .2, 'highpass', 4000); }
    else if (k === 'se') { tone(880, 'square', 0, .1, .1); tone(1320, 'square', .08, .18, .1); }
    return true; }
  IC.kcSfx = sfx;
  // ---------- type chart + signposts ----------
  function chart() { var T = Object.keys(STRONG).concat(['Plain']);
    IC.ui.modal('<div class="kc-tc"><h2>Type matchups</h2><p class="xs mut">A move of the first type hits the types after “Strong” for x1.5, and weak types take less. Plain is always neutral.</p>' + T.map(function (t) { var s = STRONG[t] || [], w = Object.keys(STRONG).filter(function (x) { return (STRONG[x] || []).indexOf(t) >= 0; }); var ch = function (a) { return a.length ? a.map(function (x) { return '<span class="ty" style="background:' + TY[x] + '">' + x + '</span>'; }).join(' ') : '<span class="xs mut">none</span>'; }; return '<div class="kc-tcr"><span class="ty big" style="background:' + TY[t] + '">' + t + '</span><div><div class="xs"><b>Strong against</b> ' + ch(s) + '</div><div class="xs"><b>Weak to</b> ' + ch(w) + '</div></div></div>'; }).join('') + '</div>'); }
  // ---------- trainer progression ----------
  var TIT = ['Rookie', 'Wanderer', 'Handler', 'Tamer', 'Ranger', 'Warden', 'Champion', 'Legend'];
  var xpNeed = function (l) { return 40 * l + 10 * l * l; };
  function trainer() { var t = Object.assign({ xp: 0, lvl: 1, wins: 0, bonds: 0 }, get('kc.trainer', {})); return t; }
  function tTitle(l) { return TIT[Math.min(TIT.length - 1, Math.floor((l - 1) / 2))]; }
  function tAdd(xp, why) { var t = trainer(), up = 0; t.xp += xp; while (t.xp >= xpNeed(t.lvl) && t.lvl < 16) { t.xp -= xpNeed(t.lvl); t.lvl++; up = t.lvl; } put('kc.trainer', t); return up ? t : null; }
  function strip() { var t = trainer(); return '<div class="kc-trn"><span class="kc-trl">Trainer Lv ' + t.lvl + '</span><b>' + tTitle(t.lvl) + '</b><div class="xpb"><i style="width:' + Math.round(100 * t.xp / xpNeed(t.lvl)) + '%"></i></div><button class="btn g s" data-tc>Type chart</button></div>'; }
  // ---------- cinematics ----------
  function overlay(host, html, ms, cls) { return new Promise(function (res) { var o = document.createElement('div'); o.className = 'kc-cine ' + (cls || ''); o.innerHTML = '<button class="kc-cx" aria-label="Close">✕</button>' + html; host.appendChild(o); if (getComputedStyle(o.parentNode).position === 'static') o.parentNode.style.position = 'relative'; var done = false, fin = function () { if (done) return; done = true; o.classList.add('out'); setTimeout(function () { o.remove(); res(); }, 300); }; o.querySelector('.kc-cx').onclick = fin; o.onclick = function (e) { if (e.target === o) fin(); }; if (ms) setTimeout(fin, ms); o._fin = fin; }); }
  async function levelUp(host, b0) { var c = b0.c, a = K.stats({ sp: c.sp, lv: b0.lv }), b = K.stats({ sp: c.sp, lv: c.lv }), mv = (SP[c.sp].mv.filter(function (x) { return x.lv > b0.lv && x.lv <= c.lv; }).map(function (x) { return x.n; }))[0]; sfx('kc:level');
    await overlay(host, '<div class="kc-rays"></div><img class="kc-cimg" alt="" src="' + K.IMG(c.sp) + '"><h2>LEVEL UP</h2><div class="kc-cl">' + esc(c.nick) + ' · Lv ' + b0.lv + ' to ' + c.lv + '</div><div class="kc-cs"><span>HP +' + (b.hp - a.hp) + '</span><span>ATK +' + (b.atk - a.atk) + '</span><span>DEF +' + (b.def - a.def) + '</span><span>SPD +' + (b.spd - a.spd) + '</span></div>' + (mv ? '<div class="kc-cm">New move: ' + esc(mv) + '</div>' : ''), 2600, 'lv'); }
  async function bond(host, nc) { sfx('kc:bond'); var s = SP[nc.sp];
    await overlay(host, '<div class="kc-rays soft"></div><div class="kc-hearts">' + Array(10).fill(0).map(function (_, i) { return '<i style="--i:' + i + '"></i>'; }).join('') + '</div><img class="kc-cimg" alt="" src="' + K.IMG(nc.sp) + '"><h2>A bond is formed</h2><div class="kc-cl">' + esc(s.n) + ' <span class="ty" style="background:' + TY[s.t] + '">' + s.t + '</span> joins your collection</div><p class="xs">' + esc(s.ds) + '</p><button class="btn s kc-ok">Welcome</button>', 0, 'bond'); }
  async function evolve(name, fromImg, toImg, stage) { sfx('kc:evolve'); var host = document.querySelector('.view') || document.body;
    await overlay(host, '<div class="kc-rays"></div><img class="kc-cimg evo from" alt="" src="' + fromImg + '"><img class="kc-cimg evo to" alt="" src="' + toImg + '"><h2>' + esc(name) + ' is evolving</h2><div class="kc-cl">It became ' + esc(stage) + '</div>', 3600, 'evo'); }
  async function after(el, before, won, st, foeC) { var host = el, root = el;
    var xp = won ? 20 + (foeC ? foeC.lv * 2 : 0) : 5, up = tAdd(xp), t = trainer(); if (won) { t.wins++; put('kc.trainer', Object.assign(t, trainer(), { wins: t.wins })); }
    try { for (var i = 0; i < before.length; i++) if (before[i].c.lv > before[i].lv) await levelUp(root, before[i]); } catch (e) { }
    if (st && st.joined) { var tt = trainer(); tt.bonds = (tt.bonds || 0) + 1; put('kc.trainer', tt); var u2 = tAdd(25); await bond(root, st.joined); if (u2) up = u2; }
    if (won && E && E.drop && E.roll && Math.random() < .55) { try { var it = E.roll(.3 + before.reduce(function (s, b) { return s + b.c.lv; }, 0) / before.length / 40); var r = host.getBoundingClientRect(); if (getComputedStyle(host).position === 'static') host.style.position = 'relative'; E.drop(host, Math.max(40, r.width / 2 - 30), 60, it, 'Kindred Clash'); } catch (e) { } }
    if (up) { sfx('kc:level'); var d = await K.loadDex(); if (d) { d.coins = (d.coins || 0) + 25 * up.lvl; await K.saveDex(d); } await overlay(root, '<div class="kc-rays"></div><h2>Trainer Lv ' + up.lvl + '</h2><div class="kc-cl">You are now a ' + tTitle(up.lvl) + '</div><div class="kc-cm">+' + (25 * up.lvl) + ' coins</div>', 2400, 'lv'); } }
  IC.kcCine = { after: after, evolve: evolve, chart: chart, strip: strip, trainer: trainer, title: tTitle, levelUp: levelUp, bond: bond };
  IC.kcTypeChart = chart;
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-tc]'); if (b) { e.preventDefault(); chart(); } }, true);
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.kc-ok'); if (b) { var o = b.closest('.kc-cine'); o && o._fin && o._fin(); } }, true);
})();

// ---------- hand-drawn arena props (canvas pixel art, one set per type) ----------
(function () {
  var K = IC.critters, SP = K.SP;
  var BG = { Ember: ['#2a0c0c', '#5a1d10'], Tide: ['#0b2238', '#17506e'], Bloom: ['#10240f', '#2c5a24'], Volt: ['#1d1a05', '#4a4310'], Stone: ['#1a1822', '#3d3a4a'], Shade: ['#120c20', '#2e1f52'], Plain: ['#1c2210', '#4a5a2a'] };
  function R(c, u, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x / u) * u, Math.round(y / u) * u, w * u, h * u); }
  var D = {
    Ember: function (c, u, x, y, t, i) { R(c, u, x - 5 * u, y - 3 * u, 10, 3, '#2b1a18'); R(c, u, x - 4 * u, y - 6 * u, 8, 3, '#3a2420'); R(c, u, x - 2 * u, y - 8 * u, 4, 2, '#4a2e26'); R(c, u, x - 3 * u, y - 4 * u, 1, 1, '#ff7a1a'); R(c, u, x + 1 * u, y - 2 * u, 2, 1, '#ff5a10'); var f = Math.sin(t * 9 + i) * u; R(c, u, x - 1 * u, y - 11 * u - f, 2, 3, '#ff8a1a'); R(c, u, x - 0 * u, y - 13 * u - f, 1, 2, '#ffd84a'); R(c, u, x - 2 * u, y - 9 * u, 4, 1, '#ff6a10'); },
    Tide: function (c, u, x, y, t, i) { for (var k = 0; k < 4; k++) { var sw = Math.sin(t * 2 + k + i) * u; R(c, u, x + (k - 2) * 3 * u + sw, y - (9 + k % 2 * 3) * u, 1, 9 + k % 2 * 3, k % 2 ? '#3f9a6a' : '#2f7a56'); R(c, u, x + (k - 2) * 3 * u + sw, y - (10 + k % 2 * 3) * u, 2, 2, '#6a4a2a'); } R(c, u, x - 6 * u, y - 1 * u, 12, 1, '#5ac0d8'); R(c, u, x + 5 * u, y - 2 * u, 5, 1, '#2f9a58'); },
    Bloom: function (c, u, x, y, t, i) { R(c, u, x - 3 * u, y - 4 * u, 6, 1, '#c8483a'); R(c, u, x - 2 * u, y - 5 * u, 4, 1, '#c8483a'); R(c, u, x - 2 * u, y - 5 * u, 1, 1, '#fff'); R(c, u, x + 1 * u, y - 4 * u, 1, 1, '#fff'); R(c, u, x - 1 * u, y - 3 * u, 2, 3, '#e8dcc0'); var sw = Math.sin(t * 1.6 + i) * u; R(c, u, x + 6 * u + sw, y - 8 * u, 1, 8, '#2f8a3a'); R(c, u, x + 5 * u + sw, y - 10 * u, 3, 2, '#ff8ac0'); R(c, u, x + 6 * u + sw, y - 11 * u, 1, 1, '#ffe27a'); R(c, u, x - 8 * u, y - 2 * u, 3, 2, '#2f8a3a'); },
    Volt: function (c, u, x, y, t, i) { R(c, u, x - 1 * u, y - 14 * u, 2, 14, '#5a5a66'); R(c, u, x - 3 * u, y - 14 * u, 6, 2, '#8a8a99'); R(c, u, x - 2 * u, y - 16 * u, 4, 2, '#ffe27a'); R(c, u, x - 3 * u, y - 1 * u, 6, 1, '#3a3a44'); if (Math.sin(t * 7 + i * 3) > .1) { c.strokeStyle = '#fff6a0'; c.lineWidth = Math.max(1, u * .6); c.beginPath(); c.moveTo(x, y - 17 * u); for (var k = 1; k < 5; k++) c.lineTo(x + (i ? -1 : 1) * k * 3 * u, y - (17 - k * 2 + (k % 2 ? 2 : -2)) * u); c.stroke(); } },
    Stone: function (c, u, x, y, t, i) { R(c, u, x - 6 * u, y - 4 * u, 12, 4, '#4a4858'); R(c, u, x - 4 * u, y - 7 * u, 8, 3, '#5a586a'); R(c, u, x - 2 * u, y - 8 * u, 4, 1, '#6a687a'); var g = (Math.sin(t * 2 + i) + 1) / 2; R(c, u, x + 5 * u, y - 7 * u, 2, 6, 'rgba(190,120,255,' + (.6 + g * .4) + ')'); R(c, u, x + 7 * u, y - 5 * u, 1, 4, '#a070e0'); R(c, u, x + 5 * u, y - 8 * u, 1, 1, '#f0d8ff'); R(c, u, x - 5 * u, y - 3 * u, 2, 1, '#2f2d3a'); },
    Shade: function (c, u, x, y, t, i) { R(c, u, x - 1 * u, y - 14 * u, 2, 14, '#1a1226'); R(c, u, x - 5 * u, y - 12 * u, 5, 1, '#1a1226'); R(c, u, x + 1 * u, y - 10 * u, 5, 1, '#1a1226'); R(c, u, x - 6 * u, y - 14 * u, 1, 3, '#1a1226'); R(c, u, x + 5 * u, y - 12 * u, 1, 3, '#1a1226'); var f = Math.sin(t * 2 + i) * 2 * u; R(c, u, x + 8 * u, y - 9 * u + f, 2, 2, 'rgba(160,255,230,.85)'); R(c, u, x + 9 * u, y - 7 * u + f, 1, 1, 'rgba(160,255,230,.4)'); R(c, u, x - 10 * u, y - 5 * u, 3, 5, '#3a3248'); R(c, u, x - 9 * u, y - 4 * u, 1, 2, '#1a1226'); },
    Plain: function (c, u, x, y, t, i) { R(c, u, x - 6 * u, y - 7 * u, 1, 7, '#7a5a30'); R(c, u, x + 5 * u, y - 7 * u, 1, 7, '#7a5a30'); R(c, u, x - 6 * u, y - 6 * u, 12, 1, '#9a7440'); R(c, u, x - 6 * u, y - 3 * u, 12, 1, '#9a7440'); var sw = Math.sin(t * 2.4 + i) * u; R(c, u, x - 4 * u, y - 12 * u, 1, 6, '#6a4a28'); R(c, u, x - 3 * u + sw, y - 12 * u, 4, 3, '#d8503a'); R(c, u, x + 8 * u, y - 4 * u, 5, 4, '#d8b860'); R(c, u, x + 8 * u, y - 3 * u, 5, 1, '#a88a3a'); }
  };
  function mount(a) { if (a.querySelector('.kc-props')) return; var im = a.querySelector('img.mon.f'), m = im && (im.getAttribute('src') || '').match(/cr-(\w+)\.webp/), sp = m && SP[m[1]], ty = sp && D[sp.t] ? sp.t : 'Plain';
    var cv = document.createElement('canvas'); cv.className = 'kc-props'; cv.setAttribute('aria-hidden', 'true'); a.insertBefore(cv, a.firstChild); var c = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), t0 = performance.now(), last = 0;
    function frame(now) { if (!cv.isConnected) return; requestAnimationFrame(frame); if (now - last < 70) return; last = now; var W = a.clientWidth, H = a.clientHeight; if (!W) return; if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); var u = Math.max(2, Math.round(W / 110)), t = (now - t0) / 1000, g = c.createLinearGradient(0, H * .55, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, BG[ty][1] + 'cc'); c.fillStyle = g; c.fillRect(0, H * .55, W, H * .45);
      var P = D[ty]; P(c, u, W * .09, H * .56, t, 0); P(c, u, W * .93, H * .93, t, 1); P(c, u, W * .1, H * .97, t, 2); }
    requestAnimationFrame(frame); }
  var q = 0; new MutationObserver(function () { if (q) return; q = setTimeout(function () { q = 0; var a = document.querySelector('.kc-arena'); a && mount(a); if (document.querySelector('#wild') && !document.querySelector('.kc-trn') && IC.kcCine) { var v = document.querySelector('#wild').closest('.view') || document.querySelector('main') || document.body, h = v.querySelector('h1,h2'); var d = document.createElement('div'); d.innerHTML = IC.kcCine.strip(); (h && h.parentNode === v ? v.insertBefore(d.firstChild, h.nextSibling) : v.insertBefore(d.firstChild, v.firstChild)); } }, 60); }).observe(document.body, { childList: true, subtree: true });
})();

