// 0.5.1 Shardbound standalone polish: title screen with layered parallax + ambience + wandering NPCs, original title theme,
// settings, how-to-play, save summary / new journey, and battle ambience (parallax backdrop, fog, embers, rain, torch flicker, lighting).
(function () {
  'use strict';
  var V = IC.V; if (!V || !V.saga) return;
  var E = IC.engine || {}, esc = function (s) { return IC.ui.esc(String(s == null ? '' : s)); };
  var get = function (k, d) { try { var v = JSON.parse(localStorage.getItem('ic.v1.' + k)); return v == null ? d : v; } catch (e) { return d; } };
  var put = function (k, v) { try { localStorage.setItem('ic.v1.' + k, JSON.stringify(v)); } catch (e) { } };
  var SET = function () { return Object.assign({ amb: 'high', motion: true, title: true }, get('sb.set', {})); };
  var REG = ['Emberwood Vale', 'Saltmere Coast', 'Frostspire Pass', 'Ashveil Wastes', 'Hollow Crown', 'Shattered Spire'];
  var sfx = function (n) { try { E.sfx && E.sfx(n); } catch (e) { } };
  // ---------- original title theme (procedural WebAudio): slow D-minor pads, harp arpeggio, low bell ----------
  var MU = { ac: null, g: null, t: 0, on: false };
  function vol() { var v = E.vol ? E.vol() : { music: .5, mute: false }; return v.mute ? 0 : v.music; }
  function musicStart(chords, beat) { if (MU.on) return; try { var AC = window.AudioContext || window.webkitAudioContext; MU.ac = MU.ac || new AC(); MU.ac.resume && MU.ac.resume(); } catch (e) { return; }
    var ac = MU.ac; MU.g = ac.createGain(); MU.g.gain.value = 0; MU.g.connect(ac.destination); MU.g.gain.linearRampToValueAtTime(.22 * vol(), ac.currentTime + 2); MU.on = true;
    var ch = chords || [[50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 57, 60], [48, 55, 60, 64]], bar = 0, bt = beat || .5, f = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
    var next = ac.currentTime + .1, step = function () { if (!MU.on) return; while (next < ac.currentTime + 1.2) { var c = ch[bar % 4], t = next;
        c.forEach(function (m) { var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f(m - 12); var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; o.connect(lp).connect(g).connect(MU.g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 4); o.start(t); o.stop(t + 4.1); });
        [0, 1, 2, 3, 2, 1, 3, 2].forEach(function (k, i) { var o = ac.createOscillator(), g = ac.createGain(), tt = t + i * bt; o.type = 'triangle'; o.frequency.value = f(c[k] + 12); o.connect(g).connect(MU.g); g.gain.setValueAtTime(.09, tt); g.gain.exponentialRampToValueAtTime(.001, tt + 1.4); o.start(tt); o.stop(tt + 1.5); });
        if (bar % 2 === 0) { var b = ac.createOscillator(), bg = ac.createGain(); b.type = 'sine'; b.frequency.value = f(c[0] - 12); b.connect(bg).connect(MU.g); bg.gain.setValueAtTime(.18, t); bg.gain.exponentialRampToValueAtTime(.001, t + 3.5); b.start(t); b.stop(t + 3.6); }
        bar++; next += bt * 8; } MU.t = setTimeout(step, 400); }; step(); }
  function musicStop() { if (!MU.on) return; MU.on = false; clearTimeout(MU.t); try { var g = MU.g, ac = MU.ac; g.gain.cancelScheduledValues(ac.currentTime); g.gain.setValueAtTime(g.gain.value, ac.currentTime); g.gain.linearRampToValueAtTime(0, ac.currentTime + .8); setTimeout(function () { try { g.disconnect(); } catch (e) { } }, 900); } catch (e) { } }
  // ---------- layered parallax scene (title + battle backdrop) ----------
  function walkers() { var P = IC.pix2, ms = IC.ui.members || []; ms = (Array.isArray(ms) ? ms : Object.values(ms)).slice(0, 4); if (!P || !P.canvasOf) return []; return ms.map(function (m, i) { var fr = []; for (var w = 0; w < 4; w++) fr.push(P.canvasOf(IC.pix.spec(m.id), 1, 2, { w: w })); return { fr: fr, x: Math.random(), sp: (.012 + Math.random() * .01) * (i % 2 ? -1 : 1), d: 0 }; }); }
  function scene(cv, kind, opts) { var x = cv.getContext('2d'), P = [], NP = kind === 'title' ? walkers() : [], t0 = performance.now(), raf = 0, s = SET(), n = s.amb === 'off' ? 0 : s.amb === 'low' ? 40 : 110, wx = opts.weather || 'embers';
    for (var i = 0; i < n; i++) P.push({ x: Math.random(), y: Math.random(), v: .2 + Math.random(), r: Math.random() });
    var ridge = function (W, H, base, amp, seed, off, col) { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (var px = 0; px <= W + 8; px += 8) { var u = (px + off) / W * 6 + seed; x.lineTo(px, base - amp * (.5 + .5 * Math.sin(u) * Math.cos(u * .37 + seed) + .25 * Math.sin(u * 3.1))); } x.lineTo(W, H); x.closePath(); x.fill(); };
    function frame(now) { if (!cv.isConnected) return cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); var W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } x.setTransform(dpr, 0, 0, dpr, 0, 0);
      var t = (now - t0) / 1000, cam = opts.cam ? opts.cam() : 0, mo = s.motion ? 1 : 0, pal = opts.pal || ['#0b0f22', '#3a1d3a', '#a8432a'];
      if (kind === 'battle') x.clearRect(0, 0, W, H); else { var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, pal[0]); g.addColorStop(.6, pal[1]); g.addColorStop(1, pal[2]); x.fillStyle = g; x.fillRect(0, 0, W, H);
        // moon + shard
        x.fillStyle = 'rgba(255,240,220,.9)'; x.beginPath(); x.arc(W * .78, H * .2, Math.min(W, H) * .06, 0, 7); x.fill(); var sg = x.createRadialGradient(W * .5, H * .34, 2, W * .5, H * .34, H * .3); sg.addColorStop(0, 'rgba(140,220,255,.45)'); sg.addColorStop(1, 'rgba(140,220,255,0)'); x.fillStyle = sg; x.fillRect(0, 0, W, H);
        x.save(); x.translate(W * .5, H * .34 + Math.sin(t * .8) * 6 * mo); x.rotate(Math.sin(t * .3) * .05); x.fillStyle = '#9fe6ff'; x.beginPath(); x.moveTo(0, -H * .12); x.lineTo(H * .035, 0); x.lineTo(0, H * .1); x.lineTo(-H * .035, 0); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.moveTo(0, -H * .12); x.lineTo(H * .012, 0); x.lineTo(0, H * .1); x.closePath(); x.fill(); x.restore(); }
      var o = (t * 6 * mo) + cam * 120;
      if (kind === 'title' || opts.ridges) { ridge(W, H, H * .62, H * .16, 1.3, o * .2, kind === 'battle' ? 'rgba(20,16,36,.55)' : '#1b1430'); ridge(W, H, H * .74, H * .12, 4.1, o * .5, kind === 'battle' ? 'rgba(14,10,24,.6)' : '#120d22');
        // ruined spires on the near ridge
        for (var k = 0; k < 6; k++) { var sx = ((k * 0.19 + .05) * W - o * .8) % (W + 80); if (sx < -40) sx += W + 80; var hh = H * (.08 + (k % 3) * .03); x.fillStyle = kind === 'battle' ? 'rgba(10,8,18,.65)' : '#0c0918'; x.fillRect(sx, H * .8 - hh, 12, hh); x.fillRect(sx - 4, H * .8 - hh, 20, 4); if (k % 2 === 0) { var fl = .6 + .4 * Math.sin(t * 9 + k) * Math.sin(t * 4.3 + k * 2); x.fillStyle = 'rgba(255,170,80,' + (.55 * fl) + ')'; x.beginPath(); x.arc(sx + 6, H * .8 - hh * .6, 3 + fl * 2, 0, 7); x.fill(); } }
        ridge(W, H, H * .88, H * .06, 7.7, o, kind === 'battle' ? 'rgba(6,5,12,.7)' : '#07060e'); }
      // wandering NPCs on the near road
      NP.forEach(function (w) { w.x += w.sp * .016 * mo; if (w.x > 1.1) w.x = -.1; if (w.x < -.1) w.x = 1.1; w.d += Math.abs(w.sp) * 60; var fi = Math.floor(w.d / 6) & 3, sz = Math.min(64, H * .12); x.save(); x.translate(w.x * W, H * .93); if (w.sp < 0) x.scale(-1, 1); x.globalAlpha = .9; x.imageSmoothingEnabled = false; x.drawImage(w.fr[fi], -sz / 2, -sz, sz, sz); x.restore(); });
      // fog bands
      if (s.amb !== 'off') for (var f = 0; f < 3; f++) { var fy = H * (.55 + f * .14), fg = x.createLinearGradient(0, fy - 30, 0, fy + 30); fg.addColorStop(0, 'rgba(180,170,210,0)'); fg.addColorStop(.5, 'rgba(180,170,210,' + (.07 + .03 * Math.sin(t * .5 + f)) + ')'); fg.addColorStop(1, 'rgba(180,170,210,0)'); x.fillStyle = fg; x.fillRect(0, fy - 30, W, 60); }
      // particles
      P.forEach(function (p) { if (wx === 'rain') { p.y += .03 * p.v * mo + .01; p.x -= .004 * mo; if (p.y > 1) { p.y = 0; p.x = Math.random() * 1.1; } x.strokeStyle = 'rgba(170,200,255,.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(p.x * W, p.y * H); x.lineTo(p.x * W - 4, p.y * H + 12); x.stroke(); }
        else if (wx === 'snow') { p.y += .002 * p.v * mo + .0006; p.x += Math.sin(t + p.r * 9) * .0008; if (p.y > 1) { p.y = 0; p.x = Math.random(); } x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(p.x * W, p.y * H, 2, 2); }
        else { p.y -= .0016 * p.v * mo + .0004; p.x += Math.sin(t * 2 + p.r * 9) * .0006; if (p.y < 0) { p.y = 1; p.x = Math.random(); } var a = .4 + .6 * Math.abs(Math.sin(t * 3 + p.r * 10)); x.fillStyle = 'rgba(255,' + (140 + (p.r * 80 | 0)) + ',60,' + a + ')'; x.fillRect(p.x * W, p.y * H, 2, 2); } });
      // vignette + warm light pool
      var vg = x.createRadialGradient(W / 2, H * .6, Math.min(W, H) * .2, W / 2, H * .6, Math.max(W, H) * .75); vg.addColorStop(0, kind === 'battle' ? 'rgba(255,200,120,.06)' : 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (kind === 'battle' ? .35 : .55) + ')'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    } raf = requestAnimationFrame(frame); }
  // ---------- title screen ----------
  function summary() { var p = get('tac', { won: [], party: [] }), st = get('story', {}), won = (p.won || []).length; return { won: won, party: (p.party || []).length, lvl: p.lvl || p.level || null, story: st && st.ch ? st.ch : null, fresh: !won && !(p.party && p.party.length > 4) }; }
  var shownThisSession = false;
  function title(main, force) { var view = main.querySelector('.view') || main; if (view.querySelector('.sb-title')) return; var s = summary();
    var el = document.createElement('div'); el.className = 'sb-title'; el.innerHTML = '<canvas class="sb-cv" aria-hidden="true"></canvas><div class="sb-logo"><small>A tale of the Shattering</small><h1>SHARDBOUND</h1><span>SAGA</span></div><div class="sb-menu" role="menu">' +
      (s.fresh ? '' : '<button class="sb-b" data-m="go" role="menuitem">Continue<small>' + s.won + ' of 6 regions freed' + (s.won < 6 ? ' · next: ' + esc(REG[Math.min(5, s.won)]) : ' · the Spire is quiet') + '</small></button>') +
      '<button class="sb-b" data-m="new" role="menuitem">' + (s.fresh ? 'Begin the Journey' : 'New Journey') + '<small>' + (s.fresh ? 'Six regions, four companions, one Shard' : 'Start over from Emberwood Vale') + '</small></button>' +
      '<button class="sb-b" data-m="story" role="menuitem">After the Shattering<small>Story chapters and camp</small></button><button class="sb-b" data-m="how" role="menuitem">How to Play</button><button class="sb-b" data-m="set" role="menuitem">Settings</button></div><div class="sb-foot">Your progress saves automatically on this device.</div>';
    view.appendChild(el); scene(el.querySelector('.sb-cv'), 'title', {}); if (vol() > 0) musicStart();
    var leave = function () { musicStop(); el.classList.add('out'); setTimeout(function () { el.remove(); }, 450); };
    el.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { sfx('select'); var m = b.dataset.m;
      if (m === 'go') leave();
      else if (m === 'new') { if (s.fresh) return leave(); IC.ui.modal('<h2>Start a new journey?</h2><p class="sm">This clears your Shardbound region progress on this device. Loot, trophies and your story camp are kept.</p><div class="row wrap"><button class="btn s" id="sbny">Start over</button><button class="btn g s" id="sbnn">Keep my save</button></div>'); document.getElementById('sbny').onclick = function () { var p = get('tac', {}); put('tac', { won: [], party: ['squire', 'archer', 'whitemage', 'blackmage'] }); var ov = this.closest('.ov'); if (ov) ov.remove(); leave(); IC.go('saga'); }; document.getElementById('sbnn').onclick = function () { var ov = this.closest('.ov'); if (ov) ov.remove(); }; }
      else if (m === 'story') { leave(); setTimeout(function () { var b2 = document.querySelector('#tstory'); if (b2) b2.click(); else if (IC.story && IC.story.open) IC.story.open(); }, 460); }
      else if (m === 'how') how(); else if (m === 'set') settings(); }; }); }
  function how() { IC.ui.modal('<div class="sb-how"><h2>How to Play</h2><h3>The journey</h3><p>Free six regions from the Shattering, one battle at a time. Each victory unlocks the next region on the map, earns XP and can drop loot.</p><h3>Your turn</h3><p>Tap a hero, then <b>Move</b> and tap a lit tile, <b>Attack</b> an adjacent foe, or pick a <b>skill</b>. <b>Wait</b> ends that hero’s turn. Height matters: attacking from above hits harder, and water and lava change what skills do.</p><h3>The camera</h3><p>Twist two fingers or swipe to turn the board 90°, pinch to zoom, and use the camera bar for high or low tilt. Hidden heroes show as silhouettes.</p><h3>Elements</h3><p>Fire burns, ice freezes water into walkable floes, lightning chains through water, holy heals and smites, dark drains. Big skills play a short cinematic.</p><h3>Desktop</h3><p>M move · A attack · 1–4 skills · W wait · Q/E turn · T tilt · +/− zoom · H help.</p><h3>Saving</h3><p>Progress saves after every battle. Use New Journey on the title screen to start over.</p></div>'); }
  function settings() { var s = SET(), v = E.vol ? E.vol() : { music: .55, sfx: .8, mute: false };
    IC.ui.modal('<div class="sb-set"><h2>Settings</h2><label>Music <input type="range" min="0" max="1" step="0.05" id="sbmu" value="' + v.music + '"></label><label>Sound effects <input type="range" min="0" max="1" step="0.05" id="sbsf" value="' + v.sfx + '"></label><label class="sb-row"><input type="checkbox" id="sbmt"' + (v.mute ? ' checked' : '') + '> Mute all sound</label>' +
      '<div class="sb-lbl">Ambient effects</div><div class="row wrap">' + ['off', 'low', 'high'].map(function (k) { return '<button class="btn ' + (s.amb === k ? '' : 'g ') + 's" data-amb="' + k + '">' + k[0].toUpperCase() + k.slice(1) + '</button>'; }).join('') + '</div><label class="sb-row"><input type="checkbox" id="sbmo"' + (s.motion ? ' checked' : '') + '> Parallax motion</label><label class="sb-row"><input type="checkbox" id="sbti"' + (s.title ? ' checked' : '') + '> Show the title screen when I open Shardbound</label><p class="xs mut">Gore and quality tiers live in the app Settings.</p></div>');
    var sv = function (k, val) { put(k, val); }, md = document.querySelector('.ov .sb-set');
    md.querySelector('#sbmu').oninput = function (e) { sv('vmusic', +e.target.value); if (MU.g) MU.g.gain.value = .22 * vol(); };
    md.querySelector('#sbsf').oninput = function (e) { sv('vsfx', +e.target.value); }; md.querySelector('#sbsf').onchange = function () { sfx('select'); };
    md.querySelector('#sbmt').onchange = function (e) { sv('vmute', e.target.checked); if (e.target.checked) musicStop(); };
    md.querySelectorAll('[data-amb]').forEach(function (b) { b.onclick = function () { var o = SET(); o.amb = b.dataset.amb; put('sb.set', o); md.querySelectorAll('[data-amb]').forEach(function (x) { x.classList.toggle('g', x !== b); }); }; });
    md.querySelector('#sbmo').onchange = function (e) { var o = SET(); o.motion = e.target.checked; put('sb.set', o); };
    md.querySelector('#sbti').onchange = function (e) { var o = SET(); o.title = e.target.checked; put('sb.set', o); }; }
  // ---------- wire into the saga view ----------
  var sg0 = V.saga; V.saga = async function (main) { var r = await sg0.apply(this, arguments); try { var bar = main.querySelector('#tstory'); if (bar && !main.querySelector('#tsbt')) { var b = document.createElement('button'); b.id = 'tsbt'; b.className = bar.className; b.textContent = 'Title'; b.onclick = function () { title(main, true); }; bar.insertAdjacentElement('afterend', b); } if (!shownThisSession && SET().title) { shownThisSession = true; title(main); } } catch (e) { console.warn(e); } return r; };
  // battle ambience: parallax backdrop + weather + lighting layered over the board
  var PAL = [['#1a1030', '#4a2238', '#c0582c'], ['#0c1a2e', '#1f3d55', '#4f8aa0'], ['#101a2e', '#3a4a66', '#c8d6e8'], ['#1a1014', '#4a2a1a', '#d0702a'], ['#0e0a1a', '#2a1a3a', '#6a3a8a'], ['#080812', '#20203a', '#6aa8d8']], WX = ['embers', 'rain', 'snow', 'embers', 'embers', 'snow'];
  new MutationObserver(function () { var f = document.querySelector('#tfield'); if (!f || f.querySelector('.sb-amb')) return; var won = (get('tac', { won: [] }).won || []).length, ri = Math.min(5, won);
    var back = document.createElement('canvas'); back.className = 'sb-back'; back.setAttribute('aria-hidden', 'true'); var amb = document.createElement('canvas'); amb.className = 'sb-amb'; amb.setAttribute('aria-hidden', 'true');
    if (getComputedStyle(f).position === 'static') f.style.position = 'relative'; f.insertBefore(back, f.firstChild); f.appendChild(amb);
    var camA = function () { try { var c = IC.tactics.cam; return (c && (c.a || 0)) || 0; } catch (e) { return 0; } };
    scene(back, 'title', { pal: PAL[ri], cam: camA, weather: 'none' }); scene(amb, 'battle', { weather: WX[ri], cam: camA }); }).observe(document.body, { childList: true, subtree: true });
  IC.sbTitle = { scene: scene, musicStart: musicStart, vol: vol, title: title, settings: settings, how: how, musicStop: musicStop };
})();
