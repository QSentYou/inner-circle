// The Inner Circle 0.4.1: keyboard-safe composers, online list (Realtime presence), one unified map, boombox music player.
// All art, names and music are original. No third-party embeds.
(function () {
  'use strict';
  var IC = window.IC, D = IC.data, V = IC.V;
  var ui = new Proxy({}, { get: function (_, k) { return IC.ui[k]; } });
  var esc = function (s) { return IC.ui.esc(s); };
  var hash = function (s) { var h = 7; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  var meId = function () { return IC.ui.me && IC.ui.me.id; };
  var SB = D.mode === 'supabase';
  var theme = function () { return document.body.dataset.theme || 'galaxy'; };

  // ================= 1. Keyboard-safe layout (Android + iPhone) =================
  var root = document.documentElement, vv = window.visualViewport;
  var isField = function (el) { return !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|file|range|color|image|reset|hidden)$/i.test(el.type)) || el.isContentEditable); };
  var base = Math.max(innerHeight, vv ? vv.height : 0), kbOn = false, rvT = 0;
  function reveal() { clearTimeout(rvT); rvT = setTimeout(function () { var el = document.activeElement; if (isField(el) && el.scrollIntoView) { try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e) { el.scrollIntoView(); } } }, 120); }
  function kbUpdate() {
    var h = vv ? vv.height : innerHeight, f = isField(document.activeElement);
    if (!f) base = Math.max(innerHeight, h); else base = Math.max(base, innerHeight, h);
    var kb = f && h < base - 110;
    root.style.setProperty('--vvh', h + 'px'); root.style.setProperty('--vvt', (vv ? vv.offsetTop : 0) + 'px');
    if (kb !== kbOn) { kbOn = kb; document.body.classList.toggle('kb', kb); if (kb) { var ms = document.querySelector('.chatbox .msgs, .dmv .msgs'); if (ms) ms.scrollTop = ms.scrollHeight; } }
    if (kb) reveal();
  }
  if (vv) { vv.addEventListener('resize', kbUpdate); vv.addEventListener('scroll', kbUpdate); }
  addEventListener('resize', kbUpdate);
  document.addEventListener('focusin', function (e) { if (isField(e.target)) { kbUpdate(); setTimeout(kbUpdate, 250); setTimeout(kbUpdate, 650); reveal(); } });
  document.addEventListener('focusout', function () { setTimeout(kbUpdate, 150); });
  // Tapping Send must not close the keyboard (keeps typing flow, and the field stays focused).
  document.addEventListener('mousedown', function (e) { var b = e.target.closest && e.target.closest('.send button, .send .btn'); var a = document.activeElement; if (b && a && isField(a) && b.closest('.send').contains(a)) e.preventDefault(); }, true);
  kbUpdate();

  // ================= 2. Online list (Supabase Realtime presence, no database change) =================
  var ON = IC.online = { st: {}, ch: null, ready: false, who: null, hidden: localStorage.getItem('ic.invisible') === '1' };
  var stat = function (id) { if (id === meId()) return ON.hidden ? 'inv' : (document.hidden ? 'away' : 'on'); return ON.st[id] || 'off'; };
  var LBL = { on: 'Online', away: 'Away', off: 'Offline', inv: 'Invisible' };
  ON.count = function () { var n = 0; (IC.ui.members || []).forEach(function (m) { if (m.status === 'approved' && (stat(m.id) === 'on' || stat(m.id) === 'away')) n++; }); return n; };
  function changed() {
    var b = document.querySelector('#onl'); if (b) b.textContent = '● Online ' + ON.count();
    window.dispatchEvent(new CustomEvent('ic:presence'));
  }
  function track() { if (!ON.ch || !ON.ready) return; try { if (ON.hidden) ON.ch.untrack(); else ON.ch.track({ s: document.hidden ? 'away' : 'on' }); } catch (e) { } changed(); }
  function startPresence() {
    var me = IC.ui.me; if (!me || ON.who === me.id) return; ON.who = me.id;
    if (!SB) { ON.st = {}; (IC.ui.members || []).forEach(function (m) { if (m.id !== me.id && hash(m.id) % 2) ON.st[m.id] = hash(m.id) % 5 === 0 ? 'away' : 'on'; }); changed(); return; }
    try {
      var ch = D.client().channel('ic-presence', { config: { presence: { key: me.id } } }); ON.ch = ch;
      ch.on('presence', { event: 'sync' }, function () { var s = ch.presenceState(), o = {}; Object.keys(s).forEach(function (k) { var p = s[k] && s[k][s[k].length - 1]; o[k] = (p && p.s) || 'on'; }); ON.st = o; changed(); });
      ch.subscribe(function (st) { if (st === 'SUBSCRIBED') { ON.ready = true; ON.failed = false; track(); } });
      setTimeout(function () { if (!ON.ready) { ON.failed = true; changed(); } }, 8000);
    } catch (e) { }
  }
  document.addEventListener('visibilitychange', track);
  setInterval(function () { if (IC.ui.me) startPresence(); }, 1500);
  async function onlineRows() {
    var ms = (IC.ui.members || []).filter(function (m) { return m.status === 'approved'; }), out = [];
    for (var i = 0; i < ms.length; i++) { var m = ms[i], s = stat(m.id), reach = m.id === meId() ? true : await IC.ext.canReach(m.id).catch(function () { return false; }); out.push({ m: m, s: s, reach: reach }); }
    return out;
  }
  var row = function (r) { return '<div class="it tap orow" data-id="' + esc(r.m.id) + '"><span class="pdw">' + IC.ui.av(r.m) + '<i class="pdot ' + r.s + '"></i></span><div style="flex:1;min-width:0"><b class="ell">' + esc(r.m.id === meId() ? 'You' : r.m.name) + '</b><div class="xs mut">' + LBL[r.s] + (r.m.cover && r.m.id !== meId() ? ' · cover name' : '') + '</div></div>' + (r.reach && r.m.id !== meId() ? '<button class="btn g s" data-dm="' + esc(r.m.id) + '">Message</button>' : '') + '</div>'; };
  ON.open = function () {
    ui.modal('<h2>Who is online</h2><div id="olb"></div><label class="it" style="margin-top:10px"><input type="checkbox" id="olv"' + (ON.hidden ? '' : ' checked') + '> <span style="flex:1">Show me as online<div class="xs mut">Turn off to appear offline to everyone.</div></span></label><p class="xs mut">Updates live. People you are not connected with show only their cover name.</p>', function (md, close) {
      var box = md.querySelector('#olb');
      async function render() {
        var rows = await onlineRows(); if (!md.isConnected) return;
        var on = rows.filter(function (r) { return r.s === 'on'; }), aw = rows.filter(function (r) { return r.s === 'away'; }), off = rows.filter(function (r) { return (r.s === 'off' || r.s === 'inv') && r.reach; });
        box.innerHTML = '<div class="sec">Online — ' + on.length + '</div><div class="list">' + (on.map(row).join('') || '<div class="mut sm">Nobody right now.</div>') + '</div>' + (aw.length ? '<div class="sec" style="margin-top:10px">Away — ' + aw.length + '</div><div class="list">' + aw.map(row).join('') + '</div>' : '') + '<div class="sec" style="margin-top:10px">Offline — ' + off.length + '</div><div class="list">' + (off.map(row).join('') || '<div class="mut sm">Everyone you know is on.</div>') + '</div>';
        box.querySelectorAll('.orow').forEach(function (el) { el.onclick = function (e) { var d = e.target.closest('[data-dm]'); if (d) { close(); IC.dmPeer = d.dataset.dm; IC.go('dm'); return; } IC.town.card(el.dataset.id); }; });
      }
      var h = function () { if (!md.isConnected) return removeEventListener('ic:presence', h); render(); }; addEventListener('ic:presence', h); render();
      md.querySelector('#olv').onchange = function (e) { ON.hidden = !e.target.checked; localStorage.setItem('ic.invisible', ON.hidden ? '1' : '0'); track(); };
    });
  };

  // ================= 3. Music: boombox + background player =================
  var X = function () { return IC.x40; }, M = IC.music;
  var TR = { 'starlit-plaza': 'Starlit Plaza', 'neon-drift': 'Neon Drift', 'campfire-waltz': 'Campfire Waltz', 'boss-rush': 'Boss Rush' };
  var MIXES = [['Chill mix', ['starlit-plaza', 'campfire-waltz'], 'order'], ['Night drive', ['neon-drift', 'starlit-plaza', 'boss-rush'], 'shuffle'], ['Boss rush', ['boss-rush', 'neon-drift'], 'shuffle'], ['All originals', Object.keys(TR), 'shuffle']];
  var CK = function () { return 'ic.v1.x41.music.' + (meId() || 'x'); };
  var cfg = { list: [], up: [], mode: 'shuffle', vol: 0.7, auto: false };
  function loadCfg() { var o = null; try { o = JSON.parse(localStorage.getItem(CK()) || 'null'); } catch (e) { } cfg = Object.assign({ list: [], up: [], mode: 'shuffle', vol: 0.7, auto: false }, o || {}); return cfg; }
  var saveCfg = function () { localStorage.setItem(CK(), JSON.stringify(cfg)); };
  var au = new Audio(); au.preload = 'auto'; au.setAttribute('playsinline', ''); au.setAttribute('webkit-playsinline', '');
  var P = { who: null, q: [], i: 0, title: '', want: false }, urlCache = {};
  var ext = function () { return au.canPlayType('audio/ogg') ? '.ogg' : '.mp3'; };
  async function itemUrl(it) {
    if (it.k === 'x') return it.url;
    if (it.k === 't') return 'audio/' + it.id + ext();
    var c = urlCache[it.path]; if (c && Date.now() - c.t < 40 * 60000) return c.u;
    var u = await X().mediaUrl(it.path); urlCache[it.path] = { u: u, t: Date.now() }; return u;
  }
  function items() { return cfg.list.map(function (id) { if (id.indexOf('track:') === 0) { var k = id.slice(6); return TR[k] ? { k: 't', id: k, title: TR[k] } : null; } var u = cfg.up.filter(function (x) { return 'up:' + x.id === id; })[0]; return u ? { k: 'u', path: u.path, title: u.title } : null; }).filter(Boolean); }
  function shuffled(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function sync() {
    var on = !au.paused && !!P.who, mine = meId();
    document.querySelectorAll('.boom').forEach(function (b) { b.classList.toggle('on', on && b.dataset.owner === (P.who === 'me' ? mine : P.who)); });
    var bx = document.querySelector('#bx'); if (bx) bx.classList.toggle('on', on && P.who === 'me');
    var ms = navigator.mediaSession; if (ms) { try { ms.playbackState = au.paused ? 'paused' : 'playing'; } catch (e) { } }
    var nt = document.querySelector('.mnow'); if (nt) nt.textContent = on ? 'Now playing: ' + P.title : 'Stopped';
  }
  function meta() { var ms = navigator.mediaSession; if (!ms || !window.MediaMetadata) return; try { ms.metadata = new MediaMetadata({ title: P.title || 'My music', artist: 'The Inner Circle', album: P.who === 'me' ? 'My mix' : 'Profile music', artwork: [{ src: 'img/icon-512.png', sizes: '512x512', type: 'image/png' }] }); } catch (e) { } }
  async function playIdx(i) {
    var it = P.q[i]; if (!it) return false; P.i = i; P.title = it.title || 'Music'; P.want = true;
    try { au.src = await itemUrl(it); au.loop = P.q.length === 1; au.volume = cfg.vol; await au.play(); } catch (e) { sync(); if (e && e.name === 'NotAllowedError') ui.toast('Tap the boombox again to play.'); return false; }
    meta(); sync();
    var nx = P.q[(i + 1) % P.q.length]; if (nx && nx.k === 'u' && P.q.length > 1) itemUrl(nx).catch(function () { });
    return true;
  }
  function next() { if (!P.q.length) return; playIdx((P.i + 1) % P.q.length); }
  function prev() { if (!P.q.length) return; playIdx((P.i - 1 + P.q.length) % P.q.length); }
  au.addEventListener('ended', function () { if (P.q.length > 1) next(); });
  au.addEventListener('play', sync); au.addEventListener('pause', sync);
  au.addEventListener('error', function () { if (P.want && P.q.length > 1) setTimeout(next, 400); });
  try { var msn = navigator.mediaSession; if (msn) { msn.setActionHandler('play', function () { au.play(); }); msn.setActionHandler('pause', function () { P.want = false; au.pause(); }); msn.setActionHandler('nexttrack', next); msn.setActionHandler('previoustrack', prev); } } catch (e) { }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && P.want && au.paused && au.src && P.who) au.play().catch(function () { }); });
  async function startMine() {
    loadCfg(); var its = items();
    if (!its.length) { var e = X().mine(); if (e && e.music_kind !== 'none') { var s = await M.src(e); if (s) { P.who = 'me'; P.q = [{ k: 'x', url: s, title: e.music_title || 'My profile song' }]; return playIdx(0); } } picker(); return false; }
    P.who = 'me'; P.q = cfg.mode === 'one' ? [its[0]] : cfg.mode === 'shuffle' ? shuffled(its) : its; return playIdx(0);
  }
  async function toggle(owner) {
    var mine = owner === meId() || owner === 'me';
    if (mine) { if (P.who === 'me' && !au.paused) { P.want = false; au.pause(); return false; } if (P.who === 'me' && au.paused && au.src) { P.want = true; return au.play().then(function () { return true; }, function () { return false; }); } return startMine(); }
    if (P.who === owner && !au.paused) { P.want = false; au.pause(); return false; }
    await X().loadExtras().catch(function () { }); var e = X().extras[owner], s = e && e.music_kind !== 'none' ? await M.src(e) : '';
    if (!s) { ui.toast('No profile music yet.'); return false; }
    P.who = owner; P.q = [{ k: 'x', url: s, title: e.music_title || 'Profile music' }]; return playIdx(0);
  }
  M.toggle = toggle; M.stop = function () { P.want = false; au.pause(); }; M.wire = function () { };
  M.boom = function (owner, label) {
    var mine = owner === meId(), on = !au.paused && P.who && owner === (P.who === 'me' ? meId() : P.who);
    return '<span class="boomw"><button class="boom' + (on ? ' on' : '') + '" type="button" data-owner="' + esc(owner) + '" aria-label="' + esc(label || (mine ? 'My music: tap to play or pause, use Choose music to pick songs' : 'Play or stop profile music')) + '"><img alt="" src="img/px/boombox.webp"><span class="notes" aria-hidden="true">♪ ♫</span></button>' + (mine ? '<button class="boomset" type="button" aria-label="Choose my music: songs, playlist or mix">♫ Choose music</button>' : '') + '</span>';
  };
  // One delegated handler drives every boombox (header, My Room, player cards, profiles).
  var lpT = 0, lpDone = false, isMineEl = function (b) { return b.id === 'bx' || b.dataset.owner === meId(); };
  document.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest('.boom[data-owner], #bx'); if (!b || !isMineEl(b)) return; lpDone = false; clearTimeout(lpT); lpT = setTimeout(function () { lpDone = true; picker(); }, 500); }, true);
  ['pointerup', 'pointercancel'].forEach(function (t) { document.addEventListener(t, function () { clearTimeout(lpT); }, true); });
  document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.boom, #bx')) e.preventDefault(); });
  document.addEventListener('click', function (e) {
    var s = e.target.closest && e.target.closest('.boomset, #bxset'); if (s) { e.preventDefault(); e.stopPropagation(); picker(); return; }
    var b = e.target.closest && e.target.closest('.boom[data-owner], #bx'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); if (lpDone) { lpDone = false; return; }
    toggle(b.dataset.owner || meId());
  }, true);
  // Optional: start my mix on the first tap after opening the app (browsers need a tap before audio).
  var armed = false;
  function arm() { if (armed) return; armed = true; var f = function () { if (!meId()) { return; } removeEventListener('click', f, true); loadCfg(); if (cfg.auto && cfg.list.length && !P.who) startMine(); }; addEventListener('click', f, true); }
  var ar = setInterval(function () { if (meId()) { clearInterval(ar); loadCfg(); if (cfg.auto) arm(); } }, 800);

  function picker() {
    loadCfg();
    ui.modal('<h2>My music</h2><div class="xs mut mnow">Stopped</div><div class="sec">Quick mixes</div><div class="row wrap" id="mx">' + MIXES.map(function (m, i) { return '<button class="chip" data-mx="' + i + '">' + esc(m[0]) + '</button>'; }).join('') + '</div>' +
      '<div class="sec" style="margin-top:12px">Play order</div><div class="row wrap" id="mm"><button class="chip" data-m="one">Loop one song</button><button class="chip" data-m="order">Playlist in order</button><button class="chip" data-m="shuffle">Shuffle mix</button></div>' +
      '<div class="sec" style="margin-top:12px">My songs <span class="xs mut">tick the ones you want</span></div><div class="list mlist" id="ml"></div>' +
      '<div class="row wrap" style="margin-top:8px"><label class="btn g s" for="mup">＋ Add my own audio</label><input type="file" id="mup" accept="audio/*" multiple hidden></div>' +
      '<div class="row" style="margin-top:10px;gap:10px"><span class="xs">Volume</span><input type="range" id="mv" min="0" max="100" step="5" aria-label="Music volume" style="flex:1"></div>' +
      '<label class="it" style="margin-top:6px"><input type="checkbox" id="ma"> <span style="flex:1">Start my music when I open the app<div class="xs mut">Your first tap starts it (browsers do not allow sound before a tap).</div></span></label>' +
      '<div class="row wrap" style="margin-top:12px"><button class="btn s" id="msv">Save &amp; play</button><button class="btn g s" id="mst">Stop</button><span class="sp"></span><button class="btn g s" id="mpf">Profile song…</button></div>' +
      '<p class="xs mut" style="margin-top:10px">Only original loops and files you upload yourself (private to the circle, 8 MB each; upload music you have the rights to). Nothing is embedded from YouTube or other sites, so it can not be blocked. <b>Background play:</b> Android keeps playing with the screen off and shows lock-screen controls. On iPhone, music keeps playing when you switch apps or lock the screen once it is started, with lock-screen controls; iOS may stop it after a call, a low-memory event, or if you close the app. Volume on iPhone uses the side buttons.</p>', function (md, close) {
      var q = function (s) { return md.querySelector(s); };
      function paint() {
        q('#ml').innerHTML = Object.keys(TR).map(function (k) { return { id: 'track:' + k, t: TR[k], s: 'original loop', k: k }; }).concat(cfg.up.map(function (u) { return { id: 'up:' + u.id, t: u.title, s: 'my upload', u: u.id }; })).map(function (r) {
          return '<div class="it mrow"><label class="mck"><input type="checkbox" data-id="' + esc(r.id) + '"' + (cfg.list.indexOf(r.id) >= 0 ? ' checked' : '') + '><span class="mt"><b class="ell">' + esc(r.t) + '</b><span class="xs mut">' + r.s + '</span></span></label><button class="btn g s" data-pl="' + esc(r.id) + '" aria-label="Play ' + esc(r.t) + '">▶</button>' + (r.u ? '<button class="btn g s" data-rm="' + esc(r.u) + '">Remove</button>' : '') + '</div>';
        }).join('');
        md.querySelectorAll('#mm .chip').forEach(function (c) { c.classList.toggle('on', c.dataset.m === cfg.mode); c.setAttribute('aria-pressed', String(c.dataset.m === cfg.mode)); });
        q('#mv').value = Math.round(cfg.vol * 100); q('#ma').checked = !!cfg.auto; sync();
        md.querySelectorAll('[data-id]').forEach(function (c) { c.onchange = function () { var id = c.dataset.id, i = cfg.list.indexOf(id); if (c.checked && i < 0) cfg.list.push(id); if (!c.checked && i >= 0) cfg.list.splice(i, 1); saveCfg(); }; });
        md.querySelectorAll('[data-pl]').forEach(function (b) { b.onclick = function () { var id = b.dataset.pl, tmp = cfg.list; cfg.list = [id]; var its = items(); cfg.list = tmp; if (!its.length) return; P.who = 'me'; P.q = its; playIdx(0); }; });
        md.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { var id = b.dataset.rm, u = cfg.up.filter(function (x) { return x.id === id; })[0]; cfg.up = cfg.up.filter(function (x) { return x.id !== id; }); cfg.list = cfg.list.filter(function (x) { return x !== 'up:' + id; }); saveCfg(); if (u && D.delBlob) D.delBlob(u.path).catch(function () { }); paint(); }; });
      }
      md.querySelectorAll('[data-mx]').forEach(function (b) { b.onclick = function () { var m = MIXES[+b.dataset.mx]; cfg.list = m[1].map(function (k) { return 'track:' + k; }); cfg.mode = m[2]; saveCfg(); paint(); }; });
      md.querySelectorAll('#mm .chip').forEach(function (c) { c.onclick = function () { cfg.mode = c.dataset.m; saveCfg(); paint(); }; });
      q('#mv').oninput = function (e) { cfg.vol = e.target.value / 100; au.volume = cfg.vol; saveCfg(); };
      q('#ma').onchange = function (e) { cfg.auto = e.target.checked; saveCfg(); };
      q('#mup').onchange = async function (e) {
        var fs = Array.prototype.slice.call(e.target.files || []); e.target.value = '';
        for (var i = 0; i < fs.length; i++) { var f = fs[i]; try { if (f.size > 8e6) throw new Error(f.name + ' is over 8 MB.'); if (!/^audio\//.test(f.type) && !/\.(mp3|ogg|m4a|aac|wav)$/i.test(f.name)) throw new Error(f.name + ' is not an audio file.'); ui.toast('Uploading ' + f.name + '…'); var p = await D.putBlob(f), id = 'u' + Date.now().toString(36) + i; cfg.up.push({ id: id, path: p, title: f.name.replace(/\.[^.]+$/, '').slice(0, 50) }); cfg.list.push('up:' + id); saveCfg(); paint(); } catch (er) { ui.toast(er.message || 'Upload failed.'); } }
      };
      q('#msv').onclick = async function () { if (!cfg.list.length) return ui.toast('Tick at least one song first, or pick a quick mix.'); saveCfg(); P.who = null; au.pause(); var ok = await startMine(); if (ok) { ui.toast('Playing ' + P.title); close(); } };
      q('#mst').onclick = function () { P.want = false; au.pause(); sync(); };
      q('#mpf').onclick = function () { close(); X().musicPicker(); };
      paint();
    });
  }
  IC.musicPicker = picker; IC.player = { toggle: toggle, next: next, prev: prev, audio: au, state: P };

  // ================= 4. Town (who is here now) + Star chart (who is connected to whom) =================
  // Distinct jobs, linked together:
  //   TOWN  = the walkable themed place with rooms and signs. Only people who are online right now are in it.
  //   CHART = the map of connections: everyone, friends, friends of friends (cover names), and circles as halos.
  // Every player card has "Visit in town" and "Show on chart" so the two stay "all connected".
  var STY = {
    galaxy: { k: 'star', c: '#bcd4ff', c2: '#f2c14e', f: 'Georgia,serif' }, cyberpunk: { k: 'neon', c: '#ff5cf0', c2: '#41f0ff', f: 'ui-monospace,Menlo,monospace' },
    arcade: { k: 'pixel', c: '#ff6fb5', c2: '#ffe14a', f: 'ui-monospace,Menlo,monospace' }, conspiracy: { k: 'yarn', c: '#e8433a', c2: '#f3e9c6', f: '"Courier New",monospace' },
    vr: { k: 'wire', c: '#5cc2ff', c2: '#9dffef', f: 'ui-monospace,Menlo,monospace' }, wildroutes: { k: 'trail', c: '#d6ad6a', c2: '#7fe08a', f: 'Georgia,serif' },
    sky: { k: 'ribbon', c: '#ffffff', c2: '#ffd27a', f: 'system-ui,sans-serif' }, dropzone: { k: 'hazard', c: '#ffd23f', c2: '#ff8a3d', f: 'ui-monospace,Menlo,monospace' },
    y2k: { k: 'glit', c: '#86ecff', c2: '#ff9be8', f: '"Trebuchet MS",sans-serif' }, drivein: { k: 'road', c: '#ffd23f', c2: '#ff5f7e', f: 'Georgia,serif' }
  };
  var PAL = ['#ffb347', '#7fe0a8', '#c79bff', '#ff5f7e', '#7fb8ff', '#f2e04e', '#4fe0d8', '#ff8fd0'];
  var SEL = null, SHOWL = true;
  function drawLink(g, a, b, S, t, al, seed) {
    g.save(); g.globalAlpha = al; g.lineCap = 'round'; g.lineJoin = 'round';
    var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, u = ((t / 2600) + seed) % 1;
    var line = function () { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); };
    var bow = function (k) { g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(mx - dy * k, my + dx * k, b.x, b.y); g.stroke(); };
    switch (S.k) {
      case 'star': g.strokeStyle = S.c; g.lineWidth = 1.2; g.setLineDash([2, 7]); line(); g.setLineDash([]); g.fillStyle = S.c2; g.beginPath(); g.arc(a.x + dx * u, a.y + dy * u, 2.4, 0, 7); g.fill(); break;
      case 'neon': var col = seed > 0.5 ? S.c : S.c2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, a.y); g.lineTo(b.x, b.y); g.strokeStyle = col; g.globalAlpha = al * 0.2; g.lineWidth = 7; g.stroke(); g.globalAlpha = al; g.lineWidth = 1.8; g.shadowColor = col; g.shadowBlur = 8; g.stroke(); break;
      case 'pixel': var n = Math.max(2, Math.round(d / 9)); for (var i = 0; i <= n; i++) { var px = Math.round((a.x + dx * i / n) / 4) * 4, py = Math.round((a.y + dy * i / n) / 4) * 4; g.fillStyle = i % 2 ? S.c : S.c2; g.fillRect(px - 2, py - 2, 4, 4); } break;
      case 'yarn': g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(a.x, a.y + 2); g.quadraticCurveTo(mx, my + 16 + d * 0.12, b.x, b.y + 2); g.stroke(); g.strokeStyle = S.c; g.lineWidth = 2; g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(mx, my + 14 + d * 0.12, b.x, b.y); g.stroke(); g.fillStyle = S.c2; g.strokeStyle = '#000'; g.lineWidth = 1; [a, b].forEach(function (p) { g.beginPath(); g.arc(p.x, p.y, 3.4, 0, 7); g.fill(); g.stroke(); }); break;
      case 'wire': g.strokeStyle = S.c; g.lineWidth = 1.2; g.shadowColor = S.c; g.shadowBlur = 6; line(); g.fillStyle = S.c2; g.fillRect(mx - 2.5, my - 2.5, 5, 5); break;
      case 'trail': g.strokeStyle = S.c; g.lineWidth = 3; g.setLineDash([1, 8]); bow(0.16); break;
      case 'ribbon': g.strokeStyle = '#fff'; g.globalAlpha = al * 0.3; g.lineWidth = 6; bow(-0.14); g.globalAlpha = al; g.strokeStyle = S.c2; g.lineWidth = 1.4; bow(-0.14); break;
      case 'hazard': g.lineWidth = 3.5; g.strokeStyle = '#111'; g.setLineDash([9, 9]); line(); g.strokeStyle = S.c; g.lineDashOffset = 9; line(); break;
      case 'glit': var gr = g.createLinearGradient(a.x, a.y, b.x, b.y); gr.addColorStop(0, S.c); gr.addColorStop(1, S.c2); g.strokeStyle = gr; g.lineWidth = 3.5; g.setLineDash([0.5, 7]); bow(0.1); g.setLineDash([]); g.fillStyle = '#fff'; g.fillRect(a.x + dx * u - 1.5, a.y + dy * u - 1.5, 3, 3); break;
      default: g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 7; line(); g.strokeStyle = S.c; g.lineWidth = 2.4; g.setLineDash([12, 9]); line();
    }
    g.restore();
  }
  function convex(pts) {
    pts = pts.slice().sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; }); if (pts.length < 3) return pts;
    var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [];
    pts.forEach(function (p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    pts.slice().reverse().forEach(function (p) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
    up.pop(); lo.pop(); return lo.concat(up);
  }
  function drawHull(g, pts, col, S, al, label) {
    var P2 = []; pts.forEach(function (p) { for (var k = 0; k < 8; k++) P2.push([p.x + Math.cos(k * Math.PI / 4) * 34, p.y + Math.sin(k * Math.PI / 4) * 34]); });
    var h = convex(P2); if (h.length < 3) return; g.save(); g.beginPath();
    for (var i = 0; i < h.length; i++) { var a = h[i], b = h[(i + 1) % h.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (i === 0) g.moveTo(m[0], m[1]); else g.quadraticCurveTo(a[0], a[1], m[0], m[1]); }
    var a0 = h[0], b0 = h[1]; g.quadraticCurveTo(a0[0], a0[1], (a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2); g.closePath();
    g.fillStyle = col; g.globalAlpha = al * 0.1; g.fill(); g.globalAlpha = al * 0.9; g.strokeStyle = col; g.lineWidth = S.k === 'pixel' ? 3 : 1.6; g.setLineDash(S.k === 'neon' || S.k === 'wire' ? [] : S.k === 'pixel' ? [4, 4] : [7, 6]); if (S.k === 'neon') { g.shadowColor = col; g.shadowBlur = 8; } g.stroke(); g.setLineDash([]); g.shadowBlur = 0;
    var minY = Math.min.apply(null, h.map(function (p) { return p[1]; })), cx = h.reduce(function (s, p) { return s + p[0]; }, 0) / h.length;
    g.globalAlpha = al; g.font = '700 12px ' + S.f; g.textAlign = 'center'; var w = g.measureText(label).width + 12, cw = g.canvas.clientWidth || 400, lx = Math.max(w / 2 + 2, Math.min(cw - w / 2 - 2, cx)), ly = Math.max(14, minY - 10);
    g.fillStyle = 'rgba(0,0,0,.68)'; g.fillRect(lx - w / 2, ly - 12, w, 17); g.strokeStyle = col; g.lineWidth = 1; g.strokeRect(lx - w / 2 + 0.5, ly - 11.5, w - 1, 16); g.fillStyle = '#fff'; g.fillText(label, lx, ly + 1); g.restore();
  }
  async function loadCircles(actIds) {
    var out = []; try {
      var cs = (await IC.ext.circles()).filter(function (c) { return c.status === 'approved'; });
      for (var i = 0; i < cs.length; i++) { var c = cs[i], r = await IC.ext.roster(c.id).catch(function () { return []; }), ids = r.map(function (x) { return x.member; }); if (ids.indexOf(c.owner) < 0) ids.push(c.owner); ids = ids.filter(function (x) { return actIds.indexOf(x) >= 0; }); if (ids.length >= 2) out.push({ id: c.id, name: c.name, ids: ids }); }
    } catch (e) { }
    out.sort(function (a, b) { return b.ids.length - a.ids.length; }); out = out.slice(0, 8); out.forEach(function (c, i) { c.col = PAL[i % PAL.length]; }); return out;
  }
  var here = function (m) { var s = stat(m.id); return m.id === meId() || s === 'on' || s === 'away' || ON.failed; };
  V.chart = async function (main) {
    if (IC._chart) { try { IC._chart.destroy(); } catch (e) { } IC._chart = null; }
    var links = await D.links(), act = IC.ui.members.filter(function (m) { return m.status === 'approved'; }), ids = act.map(function (m) { return m.id; });
    var born = IC._born && IC.ui.mem(IC._born.id), bornInfo = IC._born, focus = IC._focus, visit = IC._visit; IC._born = IC._focus = IC._visit = null;
    var mode = (born || focus) ? 'chart' : visit ? 'town' : (localStorage.getItem('ic.cm') || 'town'), gw = IC.gw(), T = IC.town.TOWNS[theme()] || IC.town.TOWNS.galaxy;
    var seg = '<div class="seg" role="group" aria-label="View"><button class="chip' + (mode === 'town' ? ' on' : '') + '" data-cm="town" aria-pressed="' + (mode === 'town') + '">Town</button><button class="chip' + (mode === 'chart' ? ' on' : '') + '" data-cm="chart" aria-pressed="' + (mode === 'chart') + '">' + esc(gw.chart) + '</button></div>';
    var wireSeg = function () { main.querySelectorAll('[data-cm]').forEach(function (b) { b.onclick = function () { localStorage.setItem('ic.cm', b.dataset.cm); V.chart(main); }; }); };
    var ons;
    async function strip() {
      if (!ons || !ons.isConnected) return removeEventListener('ic:presence', strip);
      var rows = (await onlineRows()).filter(function (r) { return r.s === 'on' || r.s === 'away'; });
      ons.innerHTML = '<div class="row"><b style="flex:1">Online now · ' + rows.length + '</b><button class="btn g s" id="olo">See everyone</button></div><div class="row wrap" style="margin-top:8px">' + (rows.slice(0, 14).map(function (r) { return '<button class="chip onchip" data-pc="' + esc(r.m.id) + '"><i class="pdot ' + r.s + '"></i>' + esc(r.m.id === meId() ? 'You' : r.m.name) + '</button>'; }).join('') || '<span class="mut sm">Nobody else is on right now.</span>') + (rows.length > 14 ? '<span class="xs mut">+' + (rows.length - 14) + ' more</span>' : '') + '</div>';
      ons.querySelector('#olo').onclick = ON.open; ons.querySelectorAll('[data-pc]').forEach(function (b) { b.onclick = function () { IC.town.card(b.dataset.pc); }; });
    }
    if (mode === 'town') {
      main.innerHTML = '<div class="view">' + seg + '<div class="mut sm" id="tsub" style="margin-top:8px"></div><div id="tw" style="margin-top:6px"></div><div class="card onstrip" id="ons"></div>' + ui.footer() + '</div>';
      wireSeg(); ons = main.querySelector('#ons'); var tw = main.querySelector('#tw'), sig = null, firstVisit = visit;
      var build = function () {
        if (!tw.isConnected) return removeEventListener('ic:presence', build);
        if (tw.querySelector('.world.room')) return;
        var folk = act.filter(here), s = folk.map(function (m) { return m.id; }).sort().join(','); if (s === sig) return; sig = s;
        main.querySelector('#tsub').textContent = folk.length + ' here now · tap a sign to go inside, tap a person for their card. Everyone else is on the ' + gw.chart + '.';
        IC.town.scene(tw, folk);
        if (firstVisit) { var v = firstVisit; firstVisit = null; setTimeout(function () { visitSpot(main, tw, v); }, 450); }
      };
      addEventListener('ic:presence', build); build(); addEventListener('ic:presence', strip); strip(); return;
    }
    var circles = await loadCircles(ids), vis = links.filter(function (l) { return ids.indexOf(l[0]) >= 0 && ids.indexOf(l[1]) >= 0; }), S = STY[theme()] || STY.galaxy;
    main.innerHTML = '<div class="view">' + seg + (born ? '<div class="card newstar" role="status"><div style="flex:1"><b>★ New star in the circle!</b><div class="sm">Welcome, ' + esc(born.name) + '. Everyone online is watching your star light up.</div></div>' + (bornInfo.played ? '' : '<button class="btn s" id="ff">▶ Fanfare</button>') + '</div>' : '') +
      '<div class="row" style="margin-top:8px"><div style="flex:1;min-width:0"><h1>' + esc(gw.chart) + '</h1><div class="mut sm chartsub">Who is connected to whom · ' + act.length + ' people · ' + vis.length + ' friend links · ' + circles.length + ' ' + esc(circles.length === 1 ? gw.s : gw.g) + '</div></div><button class="btn g s" id="hm">Center</button></div>' +
      '<div class="row wrap mlg" id="lg" style="margin-top:8px"></div><div class="chart" id="ch" style="margin-top:8px"><div class="hint">Drag to move · pinch to zoom · tap a star</div></div>' +
      '<div class="row wrap" style="margin-top:10px">' + act.map(function (m) { return '<button class="chip" data-pc="' + esc(m.id) + '">' + esc(m.name) + '</button>'; }).join('') + '</div>' + ui.footer() + '</div>';
    wireSeg(); main.querySelectorAll('[data-pc]').forEach(function (b) { b.onclick = function () { IC.town.card(b.dataset.pc); }; });
    var lg = main.querySelector('#lg');
    function legend() {
      lg.innerHTML = '<button class="chip' + (SHOWL ? ' on' : '') + '" data-k="links" aria-pressed="' + SHOWL + '"><i class="lgd"></i>Friends</button>' + circles.map(function (c) { return '<button class="chip lgc' + (SEL === c.id ? ' on' : '') + '" data-c="' + esc(c.id) + '" style="--cc:' + c.col + '" aria-pressed="' + (SEL === c.id) + '"><i class="lgd"></i>' + esc(c.name) + ' <span class="xs">' + c.ids.length + '</span></button>'; }).join('');
      lg.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { SEL = SEL === b.dataset.c ? null : b.dataset.c; legend(); }; });
      lg.querySelector('[data-k=links]').onclick = function () { SHOWL = !SHOWL; legend(); };
    }
    legend();
    var selc = function () { return SEL && circles.filter(function (c) { return c.id === SEL; })[0]; };
    var chart = IC.scene.starChart(main.querySelector('#ch'), IC.ui.members, SHOWL ? vis : [], function (m) { IC.town.card(m.id); }, {
      born: born ? born.id : null,
      under: function (g, pos) { var sc = selc(); circles.forEach(function (c) { var ps = c.ids.map(function (i) { var m = IC.ui.mem(i); return m && m.star ? pos(m) : null; }).filter(Boolean); if (ps.length >= 2) drawHull(g, ps, c.col, S, sc && sc !== c ? 0.15 : 1, c.name); }); },
      link: function (g, p, q, t, A, B) { if (!SHOWL) return; var sc = selc(), inSel = !sc || (sc.ids.indexOf(A.id) >= 0 && sc.ids.indexOf(B.id) >= 0); drawLink(g, p, q, S, t, inSel ? 0.85 : 0.1, (hash(A.id + B.id) % 100) / 100); }
    });
    IC._chart = chart; if (focus) setTimeout(function () { chart.focus(focus); }, 350);
    var ff = main.querySelector('#ff'); if (ff) ff.onclick = function () { if (IC.sound.muted()) return ui.toast('Sound effects are off. Turn them on (speaker button) to hear the fanfare.'); if (IC.sound.fanfare()) ff.remove(); };
    main.querySelector('#hm').onclick = function () { chart.home(); };
  };
  // Chart -> Town: walk over to a person (or tell them they are offline and show them on the chart).
  function visitSpot(main, tw, id) {
    var m = IC.ui.mem(id), W = tw.querySelector('.world'), t = tw.querySelector('.wf[data-pc="' + id + '"]');
    if (!W || !t) { ui.toast((m ? m.name : 'They') + ' is not in town right now. Showing their star.'); IC._focus = id; localStorage.setItem('ic.cm', 'chart'); return V.chart(main); }
    var r = t.getBoundingClientRect(); W.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width / 2 - 46, clientY: r.bottom - 6 }));
    t.classList.add('visit'); setTimeout(function () { t.classList.remove('visit'); }, 5000); ui.toast('Walking over to ' + (m ? m.name : 'them') + '.');
  }
  var card1 = IC.town.card;
  IC.town.card = async function (id) {
    await card1(id); var md = document.querySelector('.ov .md'); if (!md || id === meId() || md.querySelector('.xlink')) return;
    md.insertAdjacentHTML('beforeend', '<div class="row wrap xlink" style="margin-top:12px"><button class="btn g s" data-xv="town">Visit in town</button><button class="btn g s" data-xv="chart">Show on ' + esc(IC.gw().chart) + '</button></div>');
    md.querySelectorAll('[data-xv]').forEach(function (b) { b.onclick = function () { var ov = md.closest('.ov'); if (ov) ov.querySelector('.x').click(); if (b.dataset.xv === 'town') { IC._visit = id; localStorage.setItem('ic.cm', 'town'); } else { IC._focus = id; localStorage.setItem('ic.cm', 'chart'); } IC.go('chart'); }; });
  };

  // In-app confirmation sheet (plain red X from the shared modal; no browser popups).
  IC.ui.confirmSheet = function (title, text, okLabel) {
    return new Promise(function (res) {
      var done = false;
      ui.modal('<h2>' + esc(title) + '</h2><p class="sm">' + esc(text) + '</p><div class="row" style="margin-top:12px;gap:8px"><button class="btn g s" id="cn">Cancel</button><span class="sp"></span><button class="btn s dng" id="cy">' + esc(okLabel || 'Delete') + '</button></div>', function (md, close) {
        md.querySelector('#cn').onclick = function () { done = true; close(); res(false); };
        md.querySelector('#cy').onclick = function () { done = true; close(); res(true); };
        new MutationObserver(function (_, o) { if (!document.body.contains(md)) { o.disconnect(); if (!done) res(false); } }).observe(document.body, { childList: true, subtree: true });
      });
    });
  };

  // Chat room: wire the Online button once the view is drawn.
  var chat0 = V.chat;
  V.chat = async function (main) { await chat0(main); var b = main.querySelector('#onl'); if (b) { b.textContent = '● Online ' + ON.count(); b.onclick = ON.open; } };
})();
