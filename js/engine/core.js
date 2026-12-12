// The Inner Circle 0.5.0 shared game engine: sound + procedural orchestral music, effects, loot, trophies, menus.
// Every Inner Circle game uses IC.engine so they share one look, one sound and one bag/trophy case. All original.
(function () {
  'use strict';
  var IC = window.IC = window.IC || {};
  var LS = function (k, d) { try { var v = JSON.parse(localStorage.getItem('ic.v1.' + k)); return v == null ? d : v; } catch (e) { return d; } };
  var SV = function (k, v) { localStorage.setItem('ic.v1.' + k, JSON.stringify(v)); };
  var E = IC.engine = { LS: LS, SV: SV };
  // ---------------- audio graph: master -> (music, sfx), saved volume + mute ----------------
  var ac = null, master, musicBus, sfxBus, verb;
  function impulse(c, sec, dec) { var n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate); for (var ch = 0; ch < 2; ch++) { var d = b.getChannelData(ch); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, dec); } return b; }
  E.ctx = function () {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); musicBus = ac.createGain(); sfxBus = ac.createGain();
    verb = ac.createConvolver(); verb.buffer = impulse(ac, 2.8, 2.6); var vg = ac.createGain(); vg.gain.value = .32; verb.connect(vg).connect(master);
    musicBus.connect(master); sfxBus.connect(master); musicBus.connect(verb); master.connect(ac.destination); E.applyVol(); return ac;
  };
  E.vol = function () { return { music: LS('vmusic', .55), sfx: LS('vsfx', .8), mute: LS('vmute', false) }; };
  E.setVol = function (k, v) { SV(k === 'mute' ? 'vmute' : 'v' + k, v); E.applyVol(); };
  E.applyVol = function () { if (!ac) return; var v = E.vol(); master.gain.value = v.mute ? 0 : 1; musicBus.gain.value = v.music * .5; sfxBus.gain.value = v.sfx; };
  // ---------------- instruments (synthesised; no samples) ----------------
  var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  function env(g, t, a, d, peak, rel) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(peak * .75, t + a, d); g.gain.setTargetAtTime(0, t + a + d + rel * 0, rel); }
  var INST = {
    strings: function (m, t, dur, v, out) { var g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700; f.connect(g).connect(out); [-7, 0, 6].forEach(function (dt) { var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + dur + .8); }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * v, t + Math.min(.3, dur * .4)); g.gain.setValueAtTime(.05 * v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .6); },
    stacc: function (m, t, dur, v, out) { var g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200; f.connect(g).connect(out); [-5, 5].forEach(function (dt) { var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + .3); }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06 * v, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .22); },
    brass: function (m, t, dur, v, out) { var g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(2600, t + .08); f.frequency.setTargetAtTime(1300, t + .1, .3); f.connect(g).connect(out); ['sawtooth', 'square'].forEach(function (ty, i) { var o = ac.createOscillator(); o.type = ty; o.frequency.value = hz(m) * (i ? 1.001 : 1); o.connect(f); o.start(t); o.stop(t + dur + .4); }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * v, t + .05); g.gain.setValueAtTime(.045 * v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .25); },
    flute: function (m, t, dur, v, out) { var g = ac.createGain(), o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(m); l.frequency.value = 5.2; lg.gain.value = hz(m) * .006; l.connect(lg).connect(o.frequency); o.connect(g).connect(out); o.start(t); l.start(t); o.stop(t + dur + .4); l.stop(t + dur + .4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08 * v, t + .08); g.gain.setValueAtTime(.07 * v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .3); },
    harp: function (m, t, dur, v, out) { [1, 2].forEach(function (h, i) { var g = ac.createGain(), o = ac.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = hz(m) * h; o.connect(g).connect(out); g.gain.setValueAtTime(.07 * v / h, t); g.gain.exponentialRampToValueAtTime(.0005, t + 1.6); o.start(t); o.stop(t + 1.7); }); },
    timp: function (m, t, dur, v, out) { var g = ac.createGain(), o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(hz(m) * 1.5, t); o.frequency.exponentialRampToValueAtTime(hz(m), t + .08); o.connect(g).connect(out); g.gain.setValueAtTime(.32 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .9); o.start(t); o.stop(t + 1); var n = noise(.15), ng = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; n.connect(lp).connect(ng).connect(out); ng.gain.setValueAtTime(.15 * v, t); ng.gain.exponentialRampToValueAtTime(.001, t + .15); n.start(t); },
    cym: function (m, t, dur, v, out) { var n = noise(1.2), g = ac.createGain(), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000; n.connect(hp).connect(g).connect(out); g.gain.setValueAtTime(.06 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); n.start(t); }
  };
  function noise(sec) { var b = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; var s = ac.createBufferSource(); s.buffer = b; return s; }
  E.noise = function (s) { E.ctx(); return noise(s); };
  // ---------------- original cues: chord progressions + motifs, sequenced live ----------------
  // chords as MIDI roots + quality; melody as [step, midi, length] per bar. Written for Inner Circle 0.5.0.
  var CH = { M: [0, 4, 7], m: [0, 3, 7] };
  var CUES = {
    map: { bpm: 84, beats: 3, loop: true, chords: [[62, 'M'], [59, 'm'], [55, 'M'], [57, 'M'], [62, 'M'], [54, 'm'], [55, 'M'], [57, 'M']],
      mel: [[[0, 74, 1], [1, 76, .5], [1.5, 78, 1.5]], [[0, 78, 1], [1, 76, 1], [2, 74, 1]], [[0, 71, 1.5], [1.5, 74, .5], [2, 79, 1]], [[0, 78, 2], [2, 76, 1]], [[0, 74, 1], [1, 78, 1], [2, 81, 1]], [[0, 81, 1.5], [1.5, 79, .5], [2, 78, 1]], [[0, 76, 1], [1, 74, 1], [2, 71, 1]], [[0, 73, 2], [2, 69, 1]]], lead: 'flute', arp: 'harp' },
    battle: { bpm: 144, beats: 4, loop: true, chords: [[50, 'm'], [46, 'M'], [48, 'M'], [45, 'M'], [50, 'm'], [53, 'M'], [55, 'm'], [45, 'M']],
      mel: [[[0, 74, 1.5], [1.5, 72, .5], [2, 74, 2]], [[0, 77, 1], [1, 74, 1], [2, 70, 2]], [[0, 72, 1.5], [1.5, 76, .5], [2, 79, 2]], [[0, 76, 3], [3, 73, 1]], [[0, 74, .5], [.5, 77, .5], [1, 81, 2], [3, 79, 1]], [[0, 77, 1.5], [1.5, 76, .5], [2, 72, 2]], [[0, 70, 1], [1, 74, 1], [2, 79, 2]], [[0, 76, 2], [2, 73, 1], [3, 69, 1]]], lead: 'brass', ost: true },
    boss: { bpm: 152, beats: 4, loop: true, chords: [[48, 'm'], [44, 'M'], [41, 'm'], [43, 'M'], [48, 'm'], [46, 'M'], [44, 'M'], [43, 'M']],
      mel: [[[0, 60, 2], [2, 63, 1], [3, 67, 1]], [[0, 68, 3], [3, 67, 1]], [[0, 65, 1], [1, 68, 1], [2, 72, 2]], [[0, 71, 3], [3, 67, 1]], [[0, 72, 1.5], [1.5, 70, .5], [2, 68, 2]], [[0, 70, 2], [2, 74, 2]], [[0, 75, 2], [2, 72, 1], [3, 68, 1]], [[0, 67, 2], [2, 71, 2]]], lead: 'brass', ost: true, low: true },
    victory: { bpm: 120, beats: 4, loop: false, chords: [[58, 'M'], [63, 'M'], [65, 'M'], [58, 'M']],
      mel: [[[0, 70, .5], [.5, 74, .5], [1, 77, .5], [1.5, 82, 2.5]], [[0, 79, 1], [1, 82, 1], [2, 84, 2]], [[0, 81, .5], [.5, 82, .5], [1, 84, .5], [1.5, 86, 2.5]], [[0, 82, 4]]], lead: 'brass', fanfare: true }
  };
  var cur = null, timer = null;
  E.music = {
    play: function (name) {
      if (cur && cur.name === name) return; E.music.stop(); var c = CUES[name]; if (!c) return; E.ctx();
      var spb = 60 / c.bpm, bar = 0, next = ac.currentTime + .1, out = ac.createGain(); out.gain.value = 1; out.connect(musicBus); cur = { name: name, out: out };
      var me = cur;
      timer = setInterval(function () {
        if (cur !== me) return; while (next < ac.currentTime + .6) {
          if (!c.loop && bar >= c.chords.length) { clearInterval(timer); timer = null; cur = null; return; }
          var ch = c.chords[bar % c.chords.length], notes = CH[ch[1]].map(function (x) { return ch[0] + x + 12; }), T = next, L = c.beats * spb;
          notes.forEach(function (n) { INST.strings(n, T, L * .98, c.fanfare ? 1.2 : 1, out); }); INST.strings(ch[0], T, L * .98, 1.1, out);
          if (c.arp) for (var i = 0; i < c.beats * 2; i++) INST.harp(notes[i % 3] + 12 * (i % 6 > 2 ? 1 : 0), T + i * spb / 2, .3, .8, out);
          if (c.ost) { for (var j = 0; j < c.beats * 2; j++) INST.stacc((j % 4 === 3 ? notes[1] : ch[0] + 12) - (c.low ? 12 : 0), T + j * spb / 2, .2, 1, out); INST.timp(ch[0] - 12 + (c.low ? 0 : 12) - 12, T, 1, 1, out); INST.timp(ch[0] - 12 + 7, T + 2 * spb, 1, .8, out); if (c.low) INST.timp(ch[0] - 12, T + 3 * spb + spb / 2, 1, .6, out); if (bar % 4 === 0) INST.cym(0, T, 1, 1, out); }
          if (c.fanfare) { INST.timp(ch[0] - 24, T, 1, 1, out); for (var k = 1; k < 6; k++) INST.timp(ch[0] - 24, T + L - k * .07, 1, .25, out); if (bar === 0) INST.cym(0, T, 1, 1.4, out); notes.forEach(function (n) { INST.brass(n - 12, T, L * .9, .7, out); }); }
          (c.mel[bar % c.mel.length] || []).forEach(function (n) { INST[c.lead](n[1] - (c.lead === 'brass' && !c.fanfare ? 12 : 0), T + n[0] * spb, n[2] * spb * .95, 1, out); });
          next += L; bar++;
        }
      }, 120);
    },
    stop: function () { if (timer) clearInterval(timer); timer = null; if (cur && ac) { var o = cur.out; o.gain.setTargetAtTime(0, ac.currentTime, .25); setTimeout(function () { o.disconnect(); }, 1500); } cur = null; },
    now: function () { return cur && cur.name; }
  };
  // ---------------- sound effects (original, synthesised) ----------------
  E.sfx = function (k) {
    try { E.ctx(); } catch (e) { return; } var t = ac.currentTime, out = sfxBus;
    var tone = function (f, ty, a, d, v, f2) { var g = ac.createGain(), o = ac.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f, t + a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d); o.connect(g).connect(out); g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(v, t + a + .005); g.gain.exponentialRampToValueAtTime(.0005, t + a + d); o.start(t + a); o.stop(t + a + d + .05); };
    if (k === 'clink') { [2793, 3729, 4699, 6272].forEach(function (f, i) { tone(f * (1 + Math.random() * .01), 'sine', 0, .5 - i * .08, .09 / (i + 1)); tone(f * 1.003, 'sine', .09, .35 - i * .05, .05 / (i + 1)); }); }
    else if (k === 'hit') { var n = noise(.12), g = ac.createGain(), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; n.connect(bp).connect(g).connect(out); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); n.start(t); tone(160, 'square', 0, .12, .12, 60); }
    else if (k === 'swing') { var n2 = noise(.2), g2 = ac.createGain(), bp2 = ac.createBiquadFilter(); bp2.type = 'bandpass'; bp2.frequency.setValueAtTime(600, t); bp2.frequency.exponentialRampToValueAtTime(3000, t + .18); n2.connect(bp2).connect(g2).connect(out); g2.gain.setValueAtTime(.0, t); g2.gain.linearRampToValueAtTime(.25, t + .08); g2.gain.exponentialRampToValueAtTime(.001, t + .2); n2.start(t); }
    else if (k === 'hop') tone(320, 'triangle', 0, .09, .08, 520);
    else if (k === 'magic') { for (var i = 0; i < 6; i++) tone(880 * Math.pow(1.26, i), 'sine', i * .05, .5, .05); }
    else if (k === 'crystal') { for (var j = 0; j < 8; j++) tone(2000 + Math.random() * 3000, 'triangle', j * .025, .35, .04); }
    else if (k === 'heal') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 'sine', i * .07, .6, .06); }); }
    else if (k === 'select') tone(1200, 'sine', 0, .06, .05, 1500);
    else if (k === 'bag') { tone(700, 'triangle', 0, .08, .08, 400); tone(1800, 'sine', .05, .2, .05); }
  };
  // ---------------- effects layer: banners, flashes, bouncing numbers, rune circles, crystal bursts ----------------
  E.fx = {
    banner: function (root, text, kind) { root.querySelectorAll('.en-banner').forEach(function (o) { o.remove(); }); var b = document.createElement('div'); b.className = 'en-banner ' + (kind || ''); b.innerHTML = '<span>' + IC.ui.esc(text) + '</span>'; root.appendChild(b); setTimeout(function () { b.remove(); }, 1500); },
    flash: function (root, color) { var f = document.createElement('div'); f.className = 'en-flash'; f.style.background = color || '#fff'; root.appendChild(f); setTimeout(function () { f.remove(); }, 450); },
    num: function (root, x, y, txt, kind) { var n = document.createElement('div'); n.className = 'en-num ' + (kind || ''); n.textContent = txt; n.style.left = x + 'px'; n.style.top = y + 'px'; root.appendChild(n); setTimeout(function () { n.remove(); }, 1300); },
    runes: function (root, x, y, color) { var r = document.createElement('div'); r.className = 'en-rune'; r.style.left = x + 'px'; r.style.top = y + 'px'; r.style.setProperty('--c', color || '#7fd8ff');
      var g = ''; for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; g += '<text x="' + (50 + Math.cos(a) * 38).toFixed(1) + '" y="' + (50 + Math.sin(a) * 38 + 3).toFixed(1) + '">' + 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ'[i] + '</text>'; }
      r.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="30"/><polygon points="50,6 88,72 12,72"/><polygon points="50,94 12,28 88,28"/>' + g + '</svg>'; root.appendChild(r); setTimeout(function () { r.remove(); }, 1200); },
    crystals: function (root, x, y, color) { for (var i = 0; i < 14; i++) { var s = document.createElement('i'); s.className = 'en-shard'; var a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 50; s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d - 20 + 'px'); s.style.setProperty('--r', (Math.random() * 360) + 'deg'); s.style.background = 'linear-gradient(160deg,#fff,' + (color || '#9ff') + ')'; root.appendChild(s); setTimeout(function () { s.remove(); }, 900); } },
    shake: function (el) { el.classList.remove('en-shake'); void el.offsetWidth; el.classList.add('en-shake'); }
  };
  // ---------------- loot: pop, wobble-flip, rarity name, clink; tap = snap into the bag ----------------
  var RAR = [['common', 'Common', '#e8e8e8', 60], ['magic', 'Magic', '#6aa8ff', 25], ['rare', 'Rare', '#ffd84a', 11], ['epic', 'Epic', '#c27bff', 3.4], ['legend', 'Legendary', '#ff9a2e', .6]];
  var BASE = [['sword', 'Blade'], ['shield', 'Guard'], ['ring', 'Ring'], ['amulet', 'Amulet'], ['helm', 'Helm'], ['potion', 'Tonic'], ['gem', 'Shard'], ['boots', 'Boots']];
  var PRE = { common: ['Plain', 'Worn', 'Sturdy'], magic: ['Glinting', 'Swift', 'Warded'], rare: ['Stormbound', 'Emberforged', 'Moonlit'], epic: ['Starwoven', 'Dreadhallow', 'Sunspire'], legend: ['Circle-Sworn', 'Heartflame', 'Everdawn'] };
  E.RAR = RAR;
  E.roll = function (luck) { var r = Math.random() * 100 / (1 + (luck || 0)), acc = 0, rr = RAR[0]; for (var i = RAR.length - 1; i >= 0; i--) { acc += RAR[i][3]; if (r < acc) { rr = RAR[i]; break; } } var b = BASE[Math.floor(Math.random() * BASE.length)], p = PRE[rr[0]]; return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), base: b[0], name: p[Math.floor(Math.random() * p.length)] + ' ' + b[1], rar: rr[0], at: Date.now() }; };
  E.rarColor = function (r) { return (RAR.find(function (x) { return x[0] === r; }) || RAR[0])[2]; };
  E.bag = { all: function () { return LS('bag', []); }, add: function (it) { var a = LS('bag', []); a.unshift(it); SV('bag', a.slice(0, 200)); document.querySelectorAll('.en-bagn').forEach(function (n) { n.textContent = a.length; }); } };
  E.drop = function (root, x, y, item, where) {
    var d = document.createElement('button'); d.className = 'en-loot ' + item.rar; d.style.left = x + 'px'; d.style.top = y + 'px'; d.setAttribute('aria-label', item.name + ' (tap to pick up)');
    d.innerHTML = '<span class="en-lspin"><img alt="" src="img/loot/' + item.base + '.webp"></span><b style="color:' + E.rarColor(item.rar) + '">' + IC.ui.esc(item.name) + '</b>'; root.appendChild(d);
    setTimeout(function () { E.sfx('clink'); }, 520);
    d.onclick = function (e) { e.stopPropagation(); if (d.dataset.got) return; d.dataset.got = 1; d.classList.add('wob'); E.sfx('select');
      setTimeout(function () { var bag = document.querySelector('.en-bag'), r = root.getBoundingClientRect(), b = bag ? bag.getBoundingClientRect() : { left: r.right - 40, top: r.top }; d.style.setProperty('--tx', (b.left - r.left - x) + 'px'); d.style.setProperty('--ty', (b.top - r.top - y) + 'px'); d.classList.add('snap'); E.sfx('bag'); E.bag.add(item); if (item.rar === 'rare' || item.rar === 'epic' || item.rar === 'legend') E.trophy.add({ kind: 'drop', name: item.name, rar: item.rar, base: item.base, where: where || 'Inner Circle' }); setTimeout(function () { d.remove(); }, 520); }, 380); };
    return d;
  };
  // ---------------- trophies: rare drops + boss kills, saved per member (server when connected) ----------------
  var SB = function () { return IC.data && IC.data.mode === 'supabase'; };
  E.trophy = {
    async add(t) { t = Object.assign({ at: Date.now() }, t); var a = LS('trophies', []); a.unshift(t); SV('trophies', a.slice(0, 120));
      if (SB()) { try { var r = await IC.data.client().rpc('trophy_add', { p_kind: t.kind, p_name: t.name, p_rarity: t.rar || null, p_icon: t.base || null, p_where: t.where }); if (r.error) throw r.error; } catch (e) { } }
      IC.ui && IC.ui.toast && IC.ui.toast((t.kind === 'boss' ? 'Trophy: ' : 'Trophy case: ') + t.name); },
    async list(member) { var me = IC.ui.me && IC.ui.me.id; if (!SB()) return member === me ? LS('trophies', []) : (LS('trophies_demo', {})[member] || []);
      var r = await IC.data.client().from('trophies').select('kind,name,rarity,icon,won_where,won_at').eq('member', member).order('won_at', { ascending: false }).limit(60); if (r.error) throw new Error(r.error.message);
      return r.data.map(function (x) { return { kind: x.kind, name: x.name, rar: x.rarity, base: x.icon, where: x.won_where, at: Date.parse(x.won_at) }; }); }
  };
  // ---------------- shared game chrome: title bar row with music/sfx volume, mute and the bag ----------------
  E.chrome = function (title, opts) {
    opts = opts || {}; var v = E.vol();
    return '<div class="en-top"><b class="en-title">' + IC.ui.esc(title) + '</b><span class="sp"></span><button class="en-ico en-bag" aria-label="Bag"><img alt="" src="img/loot/gem.webp"><i class="en-bagn">' + E.bag.all().length + '</i></button><button class="en-ico en-mute" aria-label="' + (v.mute ? 'Sound on' : 'Mute') + '">' + (v.mute ? '🔇' : '🔊') + '</button><button class="en-ico en-volb" aria-label="Volume">🎚</button></div>';
  };
  E.wire = function (root) {
    var m = root.querySelector('.en-mute'); if (m) m.onclick = function () { var v = !E.vol().mute; E.setVol('mute', v); m.textContent = v ? '🔇' : '🔊'; m.setAttribute('aria-label', v ? 'Sound on' : 'Mute'); };
    var vb = root.querySelector('.en-volb'); if (vb) vb.onclick = function () { var v = E.vol(); IC.ui.modal('<h2>Sound</h2><div class="col"><label>Music <input type="range" min="0" max="100" id="evm" value="' + Math.round(v.music * 100) + '"></label><label>Effects <input type="range" min="0" max="100" id="evs" value="' + Math.round(v.sfx * 100) + '"></label><p class="xs mut">Saved on this device. All music and sounds are original and made live in your browser.</p></div>', function (md) { md.querySelector('#evm').oninput = function () { E.setVol('music', this.value / 100); }; md.querySelector('#evs').oninput = function () { E.setVol('sfx', this.value / 100); E.sfx('select'); }; }); };
    var bg = root.querySelector('.en-bag'); if (bg) bg.onclick = function () { var a = E.bag.all(); IC.ui.modal('<h2>Bag</h2><div class="en-baggrid">' + (a.length ? a.slice(0, 60).map(function (it) { return '<div class="en-bi ' + it.rar + '" title="' + IC.ui.esc(it.name) + '"><img alt="" src="img/loot/' + it.base + '.webp"><span style="color:' + E.rarColor(it.rar) + '">' + IC.ui.esc(it.name) + '</span></div>'; }).join('') : '<p class="mut sm">Empty. Win battles to find loot.</p>') + '</div>'); };
  };
})();
