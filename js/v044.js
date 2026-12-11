// The Inner Circle 0.4.5: one Boombox panel for all music (my mix, my own audio, Fred's private uploads, song requests, my songs + order, profile song, volume).
// Works with or without the v044 database update: without it the originals + this device's choices still work and nothing errors out.
(function () {
  'use strict';
  var IC = window.IC, D = IC.data, ui = IC.ui, P = IC.player;
  if (!P) return;
  var esc = function (s) { return ui.esc(s == null ? '' : String(s)); };
  var sb = function () { return D.client && D.client(); };
  var isAdmin = function () { var m = ui.me; return !!m && m.role === 'admin' && m.status === 'approved'; };
  var uid = function () { return (ui.me && ui.me.id) || 'x'; };
  var noMig = function () { return D.mode === 'demo' && localStorage.getItem('ic.demoNoV044') === '1'; };
  var LK = 'ic.v1.mlib', RK = 'ic.v1.mreq', MAXREQ = 15, MAXMB = 25, MYMB = 8;
  var jget = function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  var kb = function (n) { return n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1000)) + ' KB'; };

  // ---------------- library + requests + prefs (server or demo) ----------------
  var L = IC.lib = {
    tracks: [], ok: null, at: 0, urls: {}, pulled: false, pt: 0,
    get: function (id) { return L.tracks.filter(function (t) { return t.id === id; })[0]; },
    async load(force) {
      if (!force && L.ok !== null && Date.now() - L.at < 30000) return L.ok;
      L.at = Date.now();
      if (D.mode === 'demo') { if (noMig()) { L.ok = false; L.tracks = []; return false; } L.tracks = jget(LK, []); L.ok = true; return true; }
      try { var r = await sb().from('music_tracks').select('id,title,path,size_bytes,created_at').order('created_at', { ascending: true }); L.ok = !r.error; L.tracks = r.error ? [] : (r.data || []); } catch (e) { L.ok = false; L.tracks = []; }
      return L.ok;
    },
    async url(path) {
      var c = L.urls[path]; if (c && Date.now() - c.t < 40 * 60000) return c.u;
      var u = '';
      if (D.mode === 'demo') { var b = await D.getBlob(path); u = b ? URL.createObjectURL(b) : ''; }
      else { var r = await sb().storage.from('music').createSignedUrl(path, 3600); u = r.error ? '' : r.data.signedUrl; }
      if (!u) throw new Error('That song is not available.');
      L.urls[path] = { u: u, t: Date.now() }; return u;
    },
    async upload(file, title) {
      if (!isAdmin()) throw new Error('Only the admin can upload music.');
      if (!(await L.load(true))) throw new Error('Uploads switch on after the next server update.');
      if (file.size > MAXMB * 1e6) throw new Error('That file is over ' + MAXMB + ' MB.');
      var ext = (/\.([a-z0-9]{2,5})$/i.exec(file.name) || [0, 'mp3'])[1].toLowerCase();
      if (!/^audio\//.test(file.type) && !/^(mp3|ogg|m4a|aac|wav|webm)$/.test(ext)) throw new Error('That is not an audio file.');
      title = (title || file.name.replace(/\.[^.]+$/, '')).trim().slice(0, 80) || 'Untitled';
      if (D.mode === 'demo') { var p = await D.putBlob(file), t = { id: 'l' + Date.now().toString(36), title: title, path: p, size_bytes: file.size, created_at: new Date().toISOString() }; var a = jget(LK, []); a.push(t); localStorage.setItem(LK, JSON.stringify(a)); }
      else {
        var path = 'lib/' + crypto.randomUUID() + '.' + ext, up = await sb().storage.from('music').upload(path, file, { contentType: file.type || 'audio/mpeg', upsert: false });
        if (up.error) throw new Error(up.error.message);
        var ins = await sb().from('music_tracks').insert({ title: title, path: path, size_bytes: file.size });
        if (ins.error) { await sb().storage.from('music').remove([path]).catch(function () { }); throw new Error(ins.error.message); }
      }
      await L.load(true);
    },
    async remove(id) {
      var t = L.get(id); if (!t) return;
      if (D.mode === 'demo') { localStorage.setItem(LK, JSON.stringify(jget(LK, []).filter(function (x) { return x.id !== id; }))); D.delBlob && D.delBlob(t.path); }
      else { var r = await sb().from('music_tracks').delete().eq('id', id); if (r.error) throw new Error(r.error.message); await sb().storage.from('music').remove([t.path]).catch(function () { }); }
      var c = P.cfg(); c.list = c.list.filter(function (x) { return x !== 'lib:' + id; }); P.save(); delete L.urls[t.path]; await L.load(true);
    },
    // my own audio (any member): private "media" bucket under m/<my id>/, exactly as in 0.4.3. Only I can add or delete my own files.
    async myAdd(file) {
      if (file.size > MYMB * 1e6) throw new Error(file.name + ' is over ' + MYMB + ' MB.');
      if (!/^audio\//.test(file.type) && !/\.(mp3|ogg|m4a|aac|wav)$/i.test(file.name)) throw new Error(file.name + ' is not an audio file.');
      var c = P.cfg(), p = await D.putBlob(file), id = 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1e3);
      c.up.push({ id: id, path: p, title: file.name.replace(/\.[^.]+$/, '').slice(0, 50) }); c.list.push('up:' + id); commit(); return id;
    },
    async myDel(id) {
      var c = P.cfg(), u = c.up.filter(function (x) { return x.id === id; })[0]; if (!u) return;
      var X = IC.x40; if (X) { await X.loadExtras().catch(function () { }); var e = X.mine(); if (e && e.music_kind === 'upload' && e.music_ref === u.path) await X.saveExtras({ music_kind: 'none', music_ref: '', music_title: '' }); }
      c.up = c.up.filter(function (x) { return x.id !== id; }); c.list = c.list.filter(function (x) { return x !== 'up:' + id; }); commit();
      if (D.delBlob) await D.delBlob(u.path).catch(function () { }); delete L.urls[u.path];
    },
    // song requests
    async reqs() {
      if (D.mode === 'demo') { if (noMig()) return null; var all = jget(RK, []); return isAdmin() ? all : all.filter(function (r) { return r.member === uid(); }); }
      var r = await sb().from('music_requests').select('id,member,kind,body,created_at').order('created_at', { ascending: true }); return r.error ? null : (r.data || []);
    },
    async reqAdd(text) {
      text = (text || '').replace(/\s+/g, ' ').trim(); if (!text) throw new Error('Type a song, artist, or paste a link.'); if (text.length > 300) throw new Error('Keep it under 300 characters.');
      var kind = /^https?:\/\/\S+$/i.test(text) ? 'link' : 'text';
      if (D.mode === 'demo') { var all = jget(RK, []); if (all.filter(function (r) { return r.member === uid(); }).length >= MAXREQ) throw new Error('You can request up to ' + MAXREQ + ' songs. Remove one first.'); all.push({ id: 'r' + Date.now().toString(36), member: uid(), kind: kind, body: text, created_at: new Date().toISOString() }); localStorage.setItem(RK, JSON.stringify(all)); return; }
      var r = await sb().from('music_requests').insert({ kind: kind, body: text }); if (r.error) throw new Error(r.error.message);
    },
    async reqDel(id) {
      if (D.mode === 'demo') { localStorage.setItem(RK, JSON.stringify(jget(RK, []).filter(function (r) { return r.id !== id || (r.member !== uid() && !isAdmin()); }))); return; }
      var r = await sb().from('music_requests').delete().eq('id', id); if (r.error) throw new Error(r.error.message);
    },
    // my chosen songs + order, saved per member (this device always; the server too once it is set up)
    async pull(cfg, save) {
      if (L.pulled || D.mode === 'demo') return; L.pulled = true;
      try { var r = await sb().from('music_prefs').select('songs,mode,volume,updated_at').eq('member', uid()).maybeSingle(); if (r.error || !r.data) { if (!r.error) L.push(); return; }
        var sv = Date.parse(r.data.updated_at) || 0; if (sv > (cfg.ts || 0)) { cfg.list = Array.isArray(r.data.songs) ? r.data.songs : cfg.list; cfg.mode = r.data.mode || cfg.mode; cfg.vol = +r.data.volume; if (isNaN(cfg.vol)) cfg.vol = 0.7; cfg.ts = sv; save(); } } catch (e) { }
    },
    push() {
      if (D.mode === 'demo' || L.ok === false) return; clearTimeout(L.pt);
      L.pt = setTimeout(function () { var c = P.cfg(); sb().from('music_prefs').upsert({ member: uid(), songs: c.list.slice(0, 200), mode: c.mode, volume: Math.round(c.vol * 100) / 100, updated_at: new Date(c.ts || Date.now()).toISOString() }).then(function () { }, function () { }); }, 1500);
    }
  };
  function commit() { var c = P.cfg(); c.ts = Date.now(); P.save(); L.push(); }

  // ---------------- the Boombox panel ----------------
  var tab = 'mix';
  var infoOf = function (id) {
    var c = P.cfg();
    if (id.indexOf('track:') === 0) { var k = id.slice(6); return P.TR[k] ? { t: P.TR[k], s: 'original loop' } : null; }
    if (id.indexOf('lib:') === 0) { var l = L.get(id.slice(4)); return l ? { t: l.title, s: "Fred's upload" } : null; }
    if (id.indexOf('up:') === 0) { var u = c.up.filter(function (x) { return 'up:' + x.id === id; })[0]; return u ? { t: u.title, s: 'my own audio' } : null; }
    return null;
  };
  function linkHtml(b) { try { var u = new URL(b); if (!/^https?:$/.test(u.protocol)) throw 0; return '<a href="' + esc(u.href) + '" target="_blank" rel="noopener noreferrer">' + esc((u.hostname + u.pathname + u.search).replace(/^www\./, '').slice(0, 70)) + '</a>'; } catch (e) { return esc(b); } }
  function open() {
    P.load(); var cfg = P.cfg();
    ui.modal('<h2>Boombox</h2>' +
      '<div class="bxp"><b class="mnow ell">Stopped</b><div class="bxtr"><button class="btn g" id="bxpv" type="button" aria-label="Previous song"><svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="5" width="2.6" height="14" rx="1.3"/><path d="M19 5.9v12.2a1 1 0 0 1-1.55.83L9.3 13.25a1.5 1.5 0 0 1 0-2.5l8.15-5.68A1 1 0 0 1 19 5.9z"/></svg></button><button class="btn" id="bxpp" type="button"><svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a1.1 1.1 0 0 0 1.7.92l10.2-6.8a1.1 1.1 0 0 0 0-1.84L9.7 4.28A1.1 1.1 0 0 0 8 5.2z"/></svg><span>Play my mix</span></button><button class="btn g" id="bxnx" type="button" aria-label="Next song"><svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><rect x="16.9" y="5" width="2.6" height="14" rx="1.3"/><path d="M5 5.9v12.2a1 1 0 0 0 1.55.83l8.15-5.68a1.5 1.5 0 0 0 0-2.5L6.55 5.07A1 1 0 0 0 5 5.9z"/></svg></button></div>' +
      '<div class="bxvol"><span class="xs">Volume</span><input type="range" id="bxv" min="0" max="100" step="5" aria-label="Music volume"><span class="xs" id="bxvp"></span></div></div>' +
      '<div class="seg bxtabs" role="tablist"><button class="chip" role="tab" data-tab="mix">My mix</button><button class="chip" role="tab" data-tab="lib">Library</button><button class="chip" role="tab" data-tab="req">Requests</button><button class="chip" role="tab" data-tab="prof">Profile</button></div>' +
      '<div id="bxb"></div>' +
      '<div class="bxset"><label class="it"><input type="checkbox" id="bxa"> <span style="flex:1">Start my music when I open the app<span class="xs mut" style="display:block">Your first tap starts it (browsers need a tap first).</span></span></label>' +
      '<label class="it"><input type="checkbox" id="bxg"> <span style="flex:1">Keep playing with the screen off<span class="xs mut" style="display:block">Off saves battery and heat: music pauses when you leave the tab or lock the phone, and resumes when you come back.</span></span></label>' +
      '</div>', function (md, close) {
      var q = function (s) { return md.querySelector(s); };
      var setPP = function () { var on = !P.audio.paused && P.state.who === 'me'; q('#bxpp').innerHTML = on ? '<svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.8" width="4.2" height="14.4" rx="1.4"/><rect x="13.8" y="4.8" width="4.2" height="14.4" rx="1.4"/></svg><span>Pause</span>' : '<svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a1.1 1.1 0 0 0 1.7.92l10.2-6.8a1.1 1.1 0 0 0 0-1.84L9.7 4.28A1.1 1.1 0 0 0 8 5.2z"/></svg><span>' + (P.state.who === 'me' && P.audio.src ? 'Resume' : 'Play my mix') + '</span>'; P.sync(); };
      P.audio.addEventListener('play', setPP); P.audio.addEventListener('pause', setPP);
      new MutationObserver(function (_, o) { if (!md.isConnected) { o.disconnect(); P.audio.removeEventListener('play', setPP); P.audio.removeEventListener('pause', setPP); } }).observe(document.body, { childList: true });
      var busy = function (b, f) { return async function () { if (b.disabled) return; b.disabled = true; try { await f(); } catch (er) { ui.toast(er.message || 'Something went wrong.'); } b.disabled = false; }; };
      var rowBtn = function (a, l, t) { return '<button class="btn g s mini" type="button" ' + a + ' aria-label="' + t + '">' + l + '</button>'; };
      async function paint() {
        md.querySelectorAll('[data-tab]').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-selected', String(b.dataset.tab === tab)); });
        q('#bxv').value = Math.round(cfg.vol * 100); q('#bxvp').textContent = Math.round(cfg.vol * 100) + '%'; q('#bxa').checked = !!cfg.auto; q('#bxg').checked = !!cfg.bg; setPP();
        var b = q('#bxb'); await L.load();
        if (!md.isConnected) return;
        if (tab === 'mix') {
          var ids = cfg.list.filter(function (id) { return !!infoOf(id); });
          b.innerHTML = '<div class="sec">Play order</div><div class="row wrap" id="mm"><button class="chip" data-m="one">Loop one song</button><button class="chip" data-m="order">In my order</button><button class="chip" data-m="shuffle">Shuffle</button></div>' +
            '<div class="sec" style="margin-top:12px">My songs <span class="xs mut">in play order</span></div>' +
            (ids.length ? '<div class="list" id="ml">' + ids.map(function (id, i) { var f = infoOf(id); return '<div class="it mrow"><span class="mn">' + (i + 1) + '</span><span class="mt"><b class="ell">' + esc(f.t) + '</b><span class="xs mut">' + f.s + '</span></span>' + rowBtn('data-pl="' + esc(id) + '"', '▶', 'Play ' + esc(f.t)) + rowBtn('data-up="' + esc(id) + '"' + (i === 0 ? ' disabled' : ''), '▲', 'Move up') + rowBtn('data-dn="' + esc(id) + '"' + (i === ids.length - 1 ? ' disabled' : ''), '▼', 'Move down') + rowBtn('data-rm="' + esc(id) + '"', '−', 'Take out of my mix') + '</div>'; }).join('') + '</div>'
              : '<p class="sm mut">No songs picked yet. Open the Library tab and tick the ones you want, or start from a quick mix.</p>') +
            '<div class="sec" style="margin-top:12px">Quick mixes</div><div class="row wrap" id="mx">' + P.MIXES.map(function (m, i) { return '<button class="chip" data-mx="' + i + '">' + esc(m[0]) + '</button>'; }).join('') + '</div>';
          b.querySelectorAll('#mm .chip').forEach(function (c) { c.classList.toggle('on', c.dataset.m === cfg.mode); c.setAttribute('aria-pressed', String(c.dataset.m === cfg.mode)); c.onclick = function () { cfg.mode = c.dataset.m; commit(); paint(); }; });
          b.querySelectorAll('[data-mx]').forEach(function (c) { c.onclick = function () { var m = P.MIXES[+c.dataset.mx]; cfg.list = m[1].map(function (k) { return 'track:' + k; }).concat(cfg.list.filter(function (x) { return x.indexOf('track:') !== 0; })); cfg.mode = m[2]; commit(); paint(); }; });
          var mv = function (id, d) { var i = cfg.list.indexOf(id), j = i + d, vis = cfg.list.filter(function (x) { return !!infoOf(x); }), vi = vis.indexOf(id), tgt = vis[vi + d]; if (i < 0 || !tgt) return; j = cfg.list.indexOf(tgt); cfg.list[i] = tgt; cfg.list[j] = id; commit(); paint(); };
          b.querySelectorAll('[data-up]').forEach(function (c) { c.onclick = function () { mv(c.dataset.up, -1); }; });
          b.querySelectorAll('[data-dn]').forEach(function (c) { c.onclick = function () { mv(c.dataset.dn, 1); }; });
          b.querySelectorAll('[data-rm]').forEach(function (c) { c.onclick = function () { cfg.list = cfg.list.filter(function (x) { return x !== c.dataset.rm; }); commit(); paint(); }; });
          b.querySelectorAll('[data-pl]').forEach(function (c) { c.onclick = function () { var tmp = cfg.list; cfg.list = [c.dataset.pl]; var its = P.items(); cfg.list = tmp; if (its.length) P.play(its); }; });
        } else if (tab === 'lib') {
          var ups = L.tracks, row = function (id, t, s, extra) { return '<div class="it mrow"><label class="mck"><input type="checkbox" data-id="' + esc(id) + '"' + (cfg.list.indexOf(id) >= 0 ? ' checked' : '') + '><span class="mt"><b class="ell">' + esc(t) + '</b><span class="xs mut">' + s + '</span></span></label>' + rowBtn('data-pv="' + esc(id) + '"', '▶', 'Play ' + esc(t)) + (extra || '') + '</div>'; };
          b.innerHTML = (isAdmin() ? '<div class="bxup"><div class="sec">Upload a track <span class="xs mut">only you can</span></div>' + (L.ok ? '<input type="text" id="ut" maxlength="80" placeholder="Title (optional)" aria-label="Track title"><div class="row wrap" style="margin-top:8px"><label class="btn g s" for="uf">Choose audio file</label><input type="file" id="uf" accept="audio/*" hidden><span class="xs mut ell" id="ufn" style="flex:1;min-width:0">No file chosen</span><button class="btn s" id="ugo" type="button">Upload</button></div><p class="xs mut" style="margin-top:6px">MP3, OGG or M4A, up to ' + MAXMB + ' MB. Stored privately: only approved members can play it. Only upload music you have the rights to.</p>' : '<p class="sm mut">Uploads switch on after the next server update.</p>') + '</div>' : '') +
            '<div class="sec" style="margin-top:' + (isAdmin() ? '12' : '0') + 'px">Fred’s uploads <span class="xs mut">tick the ones you want</span></div>' +
            (L.ok === false ? '<p class="sm mut">Fred’s uploads switch on after the next server update.</p>' : ups.length ? '<div class="list">' + ups.map(function (t) { return row('lib:' + t.id, t.title, "Fred's upload" + (t.size_bytes ? ' · ' + kb(t.size_bytes) : ''), isAdmin() ? '<button class="btn g s" type="button" data-del="' + esc(t.id) + '" aria-label="Delete ' + esc(t.title) + '">Delete</button>' : ''); }).join('') + '</div>' : '<p class="sm mut">Nothing uploaded yet. When Fred adds songs they show up here.</p>') +
            '<div class="sec" style="margin-top:12px">My own audio <span class="xs mut">private to the circle · only you can remove yours</span></div>' + (cfg.up.length ? '<div class="list">' + cfg.up.map(function (u) { return row('up:' + u.id, u.title, 'my own audio', '<button class="btn g s" type="button" data-mdel="' + esc(u.id) + '" aria-label="Remove ' + esc(u.title) + '">Remove</button>'); }).join('') + '</div>' : '') +
            '<div class="row wrap" style="margin-top:8px"><label class="btn g s" for="mup">Add my own audio</label><input type="file" id="mup" accept="audio/*" multiple hidden></div><p class="xs mut" style="margin-top:6px">MP3, OGG or M4A, up to ' + MYMB + ' MB each. Only music you have the rights to.</p>' +
            '<div class="sec" style="margin-top:12px">Original loops</div><div class="list">' + Object.keys(P.TR).map(function (k) { return row('track:' + k, P.TR[k], 'original loop'); }).join('') + '</div>';
          b.querySelectorAll('[data-id]').forEach(function (c) { c.onchange = function () { var id = c.dataset.id, i = cfg.list.indexOf(id); if (c.checked && i < 0) cfg.list.push(id); if (!c.checked && i >= 0) cfg.list.splice(i, 1); commit(); }; });
          b.querySelectorAll('[data-pv]').forEach(function (c) { c.onclick = function () { var tmp = cfg.list; cfg.list = [c.dataset.pv]; var its = P.items(); cfg.list = tmp; if (its.length) P.play(its); }; });
          b.querySelectorAll('[data-mdel]').forEach(function (c) { c.onclick = busy(c, async function () { await L.myDel(c.dataset.mdel); paint(); }); });
          q('#mup').onchange = async function (e) { var fs = Array.prototype.slice.call(e.target.files || []); e.target.value = ''; for (var i = 0; i < fs.length; i++) { try { ui.toast('Adding ' + fs[i].name + '…'); await L.myAdd(fs[i]); IC.sound && IC.sound.play('ok'); } catch (er) { ui.toast(er.message || 'Upload failed.'); } } paint(); };
          b.querySelectorAll('[data-del]').forEach(function (c) { c.onclick = busy(c, async function () { if (!confirm('Delete this track for everyone?')) return; await L.remove(c.dataset.del); ui.toast('Deleted.'); paint(); }); });
          if (q('#uf')) { q('#uf').onchange = function (e) { var f = e.target.files[0]; q('#ufn').textContent = f ? f.name + ' · ' + kb(f.size) : 'No file chosen'; }; q('#ugo').onclick = busy(q('#ugo'), async function () { var f = q('#uf').files[0]; if (!f) throw new Error('Choose an audio file first.'); ui.toast('Uploading…'); await L.upload(f, q('#ut').value); ui.toast('Uploaded.'); IC.sound && IC.sound.play('ok'); paint(); }); }
        } else if (tab === 'prof') {
          var X = IC.x40; await X.loadExtras().catch(function () { }); var e = X.mine(), cur = e.music_kind === 'track' ? 'track:' + e.music_ref : e.music_kind === 'upload' ? 'upload:' + e.music_ref : 'none';
          var opts = [['none', 'No profile song', '']].concat(Object.keys(P.TR).map(function (k) { return ['track:' + k, P.TR[k], 'original loop']; })).concat(cfg.up.map(function (u) { return ['upload:' + u.path, u.title, 'my own audio']; }));
          if (cur.indexOf('upload:') === 0 && !cfg.up.some(function (u) { return 'upload:' + u.path === cur; })) opts.push([cur, e.music_title || 'Current song', 'current']);
          b.innerHTML = '<div class="sec">Profile song <span class="xs mut">plays when someone taps your boombox</span></div><div class="list">' + opts.map(function (o) { return '<label class="it"><input type="radio" name="ps" value="' + esc(o[0]) + '"' + (o[0] === cur ? ' checked' : '') + '> <span style="flex:1;min-width:0"><b class="ell">' + esc(o[1]) + '</b>' + (o[2] ? '<span class="xs mut" style="display:block">' + o[2] + '</span>' : '') + '</span></label>'; }).join('') + '</div>' +
            '<p class="xs mut" style="margin-top:8px">Want your own song here? Add it in the Library tab under My own audio, then pick it. Only your own files can be your profile song.</p><div class="row" style="margin-top:10px"><span class="sp"></span><button class="btn s" id="psv" type="button">Save profile song</button></div>';
          q('#psv').onclick = busy(q('#psv'), async function () {
            var v = (b.querySelector('input[name=ps]:checked') || {}).value || 'none', o = opts.filter(function (x) { return x[0] === v; })[0];
            await X.saveExtras(v === 'none' ? { music_kind: 'none', music_ref: '', music_title: '' } : v.indexOf('track:') === 0 ? { music_kind: 'track', music_ref: v.slice(6), music_title: P.TR[v.slice(6)] } : { music_kind: 'upload', music_ref: v.slice(7), music_title: String(o && o[1] || 'My song').slice(0, 60) });
            ui.toast('Profile song saved.'); IC.sound && IC.sound.play('ok'); paint();
          });
        } else {
          var rs = await L.reqs(), mine = (rs || []).filter(function (r) { return r.member === uid(); }).length, adm = isAdmin();
          var who = function (id) { var m = ui.mem && ui.mem(id); return m ? m.name : 'Member'; };
          b.innerHTML = '<div class="sec">Request a song or playlist</div>' + (rs === null ? '<p class="sm mut">Song requests switch on after the next server update.</p>' :
            '<div class="row" style="gap:8px"><input type="text" id="rq" maxlength="300" placeholder="Song, artist, or a link (YouTube or anywhere)" aria-label="Song or link" style="flex:1;min-width:0"><button class="btn" id="rqs" type="button">Send</button></div><div class="xs mut" style="margin-top:4px" id="rqc">' + mine + ' of ' + MAXREQ + ' used</div>') +
            (rs && rs.length ? '<div class="sec" style="margin-top:12px">' + (adm ? 'All requests <span class="xs mut">only you see everyone’s</span>' : 'My requests') + '</div><div class="list" id="rl">' + rs.slice().reverse().map(function (r) { return '<div class="it mrow"><span class="mt" style="flex:1;min-width:0">' + (adm ? '<span class="xs" style="color:var(--acc)">' + esc(who(r.member)) + '</span>' : '') + '<span class="rqb">' + (r.kind === 'link' ? linkHtml(r.body) : esc(r.body)) + '</span></span><button class="btn g s" type="button" data-rd="' + esc(r.id) + '" aria-label="Remove request">Remove</button></div>'; }).join('') + '</div>' : (rs ? '<p class="sm mut" style="margin-top:10px">No requests yet.</p>' : ''));
          if (q('#rqs')) { var go = busy(q('#rqs'), async function () { await L.reqAdd(q('#rq').value); ui.toast('Request sent.'); paint(); }); q('#rqs').onclick = go; q('#rq').onkeydown = function (e) { if (e.key === 'Enter') go(); }; }
          b.querySelectorAll('[data-rd]').forEach(function (c) { c.onclick = busy(c, async function () { await L.reqDel(c.dataset.rd); paint(); }); });
        }
      }
      md.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; paint(); }; });
      q('#bxv').oninput = function (e) { cfg.vol = e.target.value / 100; P.audio.volume = cfg.vol; q('#bxvp').textContent = e.target.value + '%'; };
      q('#bxv').onchange = commit;
      q('#bxa').onchange = function (e) { cfg.auto = e.target.checked; commit(); };
      q('#bxg').onchange = function (e) { cfg.bg = e.target.checked; commit(); };
      q('#bxpv').onclick = function () { P.prev(); }; q('#bxnx').onclick = function () { P.next(); };
      q('#bxpp').onclick = busy(q('#bxpp'), async function () {
        var A = P.audio, S = P.state;
        if (S.who === 'me' && !A.paused) { S.want = false; A.pause(); return; }
        if (S.who === 'me' && A.src) { S.want = true; await A.play(); return; }
        if (!cfg.list.some(function (id) { return !!infoOf(id); })) { tab = 'lib'; paint(); ui.toast('Tick at least one song first, or pick a quick mix.'); return; }
        await P.start();
      });
      L.pull(cfg, P.save).then(function () { return L.load(true); }).then(paint, paint); paint();
    });
  }
  IC.boombox = { open: open };
})();
