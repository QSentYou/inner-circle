// The Inner Circle 0.4.8: Pets & Kids (owners, photos, updates, milestones, growth, privacy) and Idle Karaoke.
// Demo mode keeps everything in this browser. Connected mode uses the 0.4.8 tables + the private "vault" bucket (signed URLs).
(function () {
  'use strict';
  var IC = window.IC, D = IC.data, V = IC.V; if (!V) return;
  var ui = function () { return IC.ui; }, esc = function (s) { return IC.ui.esc(s); };
  var SB = D.mode === 'supabase', cl = function () { return D.client(); };
  var meId = function () { return IC.ui.me && IC.ui.me.id; };
  var uid = function () { return (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)); };
  var LS = function (k, d) { try { return JSON.parse(localStorage.getItem('ic.v1.' + k)) || d; } catch (e) { return d; } };
  var SV = function (k, v) { localStorage.setItem('ic.v1.' + k, JSON.stringify(v)); };
  var NEED = 'This switches on after the 0.4.8 database update.';
  var VIS = { owners: 'Owners only', squad: 'Owners + their squads', circle: 'Whole circle' };
  var foot = function (main) { var v = main.querySelector('.view'); if (v && !v.querySelector(':scope > .foot')) v.insertAdjacentHTML('beforeend', IC.ui.footer()); };
  var mates = function () { try { return (IC.v46 && IC.v46.squad && IC.v46.squad.mates) ? IC.v46.squad.mates() : []; } catch (e) { return []; } };
  // ---------- tiny IndexedDB blob store for demo mode ----------
  var dbp; function idb() { return dbp || (dbp = new Promise(function (res, rej) { var r = indexedDB.open('ic-048', 1); r.onupgradeneeded = function () { r.result.createObjectStore('b'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; })); }
  function bput(k, v) { return idb().then(function (d) { return new Promise(function (res) { var t = d.transaction('b', 'readwrite'); t.objectStore('b').put(v, k); t.oncomplete = function () { res(k); }; }); }); }
  function bget(k) { return idb().then(function (d) { return new Promise(function (res) { var q = d.transaction('b').objectStore('b').get(k); q.onsuccess = function () { res(q.result); }; q.onerror = function () { res(null); }; }); }); }
  // private storage: demo = IndexedDB, connected = private bucket + short signed URLs
  async function putFile(path, blob) { if (!SB) { await bput(path, blob); return path; } var r = await cl().storage.from('vault').upload(path, blob, { upsert: true, contentType: blob.type }); if (r.error) throw new Error(/not found|bucket/i.test(r.error.message) ? NEED : r.error.message); return path; }
  async function fileUrl(path) { if (!path) return ''; if (!SB) { var b = await bget(path); return b ? URL.createObjectURL(b) : ''; } var r = await cl().storage.from('vault').createSignedUrl(path, 600); return r.data ? r.data.signedUrl : ''; }
  async function shrink(file) { var img = await createImageBitmap(file); var s = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return new Promise(function (r) { c.toBlob(r, 'image/jpeg', .84); }); }

  // =============================== PETS & KIDS ===============================
  var F = {
    async list() {
      if (!SB) return LS('fam', []).filter(F.canSee);
      var r = await cl().from('family_profiles').select('*').order('created_at'); if (r.error) throw new Error(NEED); return r.data.map(function (p) { return { id: p.id, kind: p.kind, name: p.name, species: p.species, born: p.born, owners: p.owners || [], vis: p.vis, notes: p.notes || {}, by: p.created_by, photo: p.photo_path || null }; });
    },
    canSee(p) { var me = meId(); if (p.owners.indexOf(me) >= 0 || p.by === me) return true; if (p.vis === 'circle') return true; if (p.vis === 'squad') return p.owners.some(function (o) { return o === me || mates().indexOf(o) >= 0; }); return false; },
    async save(p) {
      if (!SB) { var a = LS('fam', []), i = a.findIndex(function (x) { return x.id === p.id; }); if (i >= 0) a[i] = p; else a.push(p); SV('fam', a); return p; }
      var row = { id: p.id, kind: p.kind, name: p.name, species: p.species || null, born: p.born || null, owners: p.owners, vis: p.vis, notes: p.notes || {}, photo_path: p.photo || null };
      var r = await cl().from('family_profiles').upsert(row).select().single(); if (r.error) throw new Error(/relation|does not exist|schema/.test(r.error.message) ? NEED : r.error.message); return p;
    },
    async posts(pid) {
      if (!SB) return LS('famp', []).filter(function (x) { return x.pid === pid; }).sort(function (a, b) { return b.at - a.at; });
      var r = await cl().from('family_posts').select('*').eq('profile_id', pid).order('created_at', { ascending: false }); if (r.error) throw new Error(NEED);
      return r.data.map(function (x) { return { id: x.id, pid: x.profile_id, by: x.author, at: Date.parse(x.created_at), text: x.body, photo: x.photo_path, ms: x.milestone, vis: x.vis, h: x.height_cm, w: x.weight_kg }; });
    },
    async addPost(q) {
      if (!SB) { var a = LS('famp', []); a.push(q); SV('famp', a); return; }
      var r = await cl().from('family_posts').insert({ id: q.id, profile_id: q.pid, body: q.text || null, photo_path: q.photo || null, milestone: q.ms || null, vis: q.vis, height_cm: q.h || null, weight_kg: q.w || null }); if (r.error) throw new Error(r.error.message);
    }
  };
  var MS = { pet: ['Gotcha day', 'First walk', 'Learned a trick', 'Vet visit', 'Vaccines done', 'Birthday', 'New toy'], kid: ['First smile', 'First word', 'First steps', 'First day of school', 'Lost a tooth', 'Birthday', 'Award', 'Graduation'] };
  var age = function (d) { if (!d) return ''; var b = new Date(d), n = new Date(), m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth(); return m < 24 ? m + ' months' : Math.floor(m / 12) + ' years'; };
  var nextBday = function (d) { if (!d) return ''; var b = new Date(d), n = new Date(), x = new Date(n.getFullYear(), b.getMonth(), b.getDate()); if (x < n) x.setFullYear(x.getFullYear() + 1); var days = Math.ceil((x - n) / 864e5); return days === 0 ? 'Birthday today!' : 'Birthday in ' + days + ' days'; };
  var avh = function (p) { return p.photo ? '<img class="fam-avi" data-p="' + esc(p.photo) + '" alt="Photo of ' + esc(p.name) + '">' : ico(p); };
  var loadImgs = function (root) { root.querySelectorAll('img[data-p]').forEach(async function (i) { var u = await fileUrl(i.dataset.p); if (u) i.src = u; }); };
  var ico = function (p) { return p.kind === 'kid' ? '🧒' : ({ dog: '🐕', cat: '🐈', bird: '🦜', fish: '🐠', rabbit: '🐇', horse: '🐎', reptile: '🦎' })[(p.species || '').toLowerCase()] || '🐾'; };
  var mname = function (id) { var m = IC.ui.mem(id); return m ? m.name : 'Member'; };
  function memberPicker(sel) { return (IC.ui.members || []).filter(function (m) { return m.status === 'approved'; }).map(function (m) { return '<label class="chip fam-o' + (sel.indexOf(m.id) >= 0 ? ' on' : '') + '"><input type="checkbox" value="' + esc(m.id) + '"' + (sel.indexOf(m.id) >= 0 ? ' checked' : '') + '> ' + esc(m.name) + '</label>'; }).join(''); }
  function editProfile(p, kind, after) {
    p = p || { id: uid(), kind: kind, name: '', species: kind === 'pet' ? 'Dog' : '', born: '', owners: [meId()], vis: 'squad', notes: {}, by: meId() };
    IC.ui.modal('<h2>' + (p.name ? 'Edit ' + esc(p.name) : (kind === 'kid' ? 'Add a kid' : 'Add a pet')) + '</h2><div class="col fam-f"><div class="fam-ppick"><div class="fam-av big" id="fppv">' + avh(p) + '</div><label class="btn g s">📷 ' + (p.photo ? 'Change profile photo' : 'Add a profile photo') + '<input type="file" accept="image/*" id="fpp" hidden></label></div><label>Name<input type="text" id="fn" maxlength="40" value="' + esc(p.name) + '"></label>' + (p.kind === 'pet' ? '<label>Kind of pet<input type="text" id="fs" maxlength="24" value="' + esc(p.species || '') + '" placeholder="Dog, cat, bird…"></label>' : '') + '<label>Birthday<input type="date" id="fb" value="' + esc(p.born || '') + '"></label><div class="sec">Owners (they can post photos and updates)</div><div class="fam-ow">' + memberPicker(p.owners) + '</div><label>' + (p.kind === 'kid' ? 'School / care notes' : 'Vet notes') + '<textarea id="fv" rows="2" maxlength="400">' + esc((p.notes || {}).care || '') + '</textarea></label><div class="sec">Who can see ' + (p.kind === 'kid' ? 'this kid' : 'this pet') + '</div><div class="fam-vis">' + Object.keys(VIS).map(function (k) { return '<label class="chip' + (p.vis === k ? ' on' : '') + '"><input type="radio" name="fvis" value="' + k + '"' + (p.vis === k ? ' checked' : '') + '> ' + VIS[k] + '</label>'; }).join('') + '</div><p class="xs mut">No location is ever stored. Only owners can post or change this page.</p><button class="btn" id="fsave">Save</button></div>', function (md, close) {
      var pfile = null; loadImgs(md); md.querySelector('#fpp').onchange = function (e) { pfile = e.target.files[0]; if (pfile) md.querySelector('#fppv').innerHTML = '<img class="fam-avi" alt="" src="' + URL.createObjectURL(pfile) + '">'; };
      md.querySelectorAll('.fam-ow input,.fam-vis input').forEach(function (i) { i.onchange = function () { md.querySelectorAll('.fam-ow label,.fam-vis label').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); }; });
      md.querySelector('#fsave').onclick = async function () {
        p.name = md.querySelector('#fn').value.trim(); if (!p.name) return IC.ui.toast('Add a name.');
        var s = md.querySelector('#fs'); if (s) p.species = s.value.trim(); p.born = md.querySelector('#fb').value || '';
        p.owners = [].slice.call(md.querySelectorAll('.fam-ow input:checked')).map(function (i) { return i.value; }); if (p.owners.indexOf(meId()) < 0 && p.by === meId()) p.owners.unshift(meId());
        p.vis = (md.querySelector('.fam-vis input:checked') || {}).value || 'owners'; p.notes = Object.assign({}, p.notes, { care: md.querySelector('#fv').value.trim() });
        try { await F.save(p); if (pfile) { p.photo = await putFile('fam/' + p.id + '/avatar-' + Date.now() + '.jpg', await shrink(pfile)); await F.save(p); } close(); IC.ui.toast('Saved.'); after && after(p); } catch (e) { IC.ui.toast(e.message, 5000); }
      };
    });
  }
  function addPost(p, after) {
    IC.ui.modal('<h2>Add to ' + esc(p.name) + '</h2><div class="col fam-f"><label class="btn g fam-ph">📷 Add a photo<input type="file" accept="image/*" id="pf" hidden></label><img id="pprev" class="fam-prev" alt="" hidden><label>Update<textarea id="pt" rows="3" maxlength="600" placeholder="What happened?"></textarea></label><div class="sec">Milestone (optional)</div><div class="fam-ms">' + MS[p.kind].map(function (m) { return '<button type="button" class="chip" data-m="' + esc(m) + '">' + esc(m) + '</button>'; }).join('') + '</div><div class="row" style="gap:8px"><label style="flex:1">Height (cm)<input type="number" id="ph" min="0" max="250" step="0.1"></label><label style="flex:1">Weight (kg)<input type="number" id="pw" min="0" max="200" step="0.1"></label></div><div class="sec">Who can see this post</div><div class="fam-vis">' + Object.keys(VIS).map(function (k) { return '<label class="chip' + (k === p.vis ? ' on' : '') + '"><input type="radio" name="pvis" value="' + k + '"' + (k === p.vis ? ' checked' : '') + '> ' + VIS[k] + '</label>'; }).join('') + '</div><button class="btn" id="psave">Post</button></div>', function (md, close) {
      var file = null, ms = '';
      md.querySelector('#pf').onchange = async function (e) { file = e.target.files[0]; if (!file) return; var i = md.querySelector('#pprev'); i.src = URL.createObjectURL(file); i.hidden = false; };
      md.querySelectorAll('.fam-ms [data-m]').forEach(function (b) { b.onclick = function () { ms = ms === b.dataset.m ? '' : b.dataset.m; md.querySelectorAll('.fam-ms .chip').forEach(function (o) { o.classList.toggle('on', o.dataset.m === ms); }); }; });
      md.querySelectorAll('.fam-vis input').forEach(function (i) { i.onchange = function () { md.querySelectorAll('.fam-vis label').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); }; });
      md.querySelector('#psave').onclick = async function () {
        var q = { id: uid(), pid: p.id, by: meId(), at: Date.now(), text: md.querySelector('#pt').value.trim(), ms: ms, vis: (md.querySelector('.fam-vis input:checked') || {}).value || p.vis, h: +md.querySelector('#ph').value || 0, w: +md.querySelector('#pw').value || 0 };
        if (!q.text && !file && !q.ms && !q.h && !q.w) return IC.ui.toast('Add a photo, an update or a milestone.');
        try { if (file) q.photo = await putFile('fam/' + p.id + '/' + q.id + '.jpg', await shrink(file)); await F.addPost(q); close(); IC.ui.toast('Posted.'); after && after(); } catch (e) { IC.ui.toast(e.message, 5000); }
      };
    });
  }
  async function famOne(main, p) {
    var owner = p.owners.indexOf(meId()) >= 0, posts = []; try { posts = await F.posts(p.id); } catch (e) { }
    posts = posts.filter(function (q) { return owner || q.vis === 'circle' || (q.vis === 'squad' && F.canSee({ owners: p.owners, vis: 'squad' })); });
    var g = posts.filter(function (q) { return q.h || q.w; }).reverse();
    main.innerHTML = '<div class="view fam"><div class="fam-hero ' + p.kind + '"><div class="fam-av">' + avh(p) + '</div><div style="flex:1;min-width:0"><h1 class="fam-nm">' + esc(p.name) + '</h1><div class="sm">' + esc(p.species || (p.kind === 'kid' ? 'Kid' : 'Pet')) + (p.born ? ' · ' + age(p.born) : '') + '</div><div class="xs mut">' + esc(nextBday(p.born)) + '</div><div class="xs fam-owners">Owners: ' + p.owners.map(function (o) { return '<b class="pname" data-uid="' + esc(o) + '">' + esc(mname(o)) + '</b>'; }).join(', ') + ' · 🔒 ' + VIS[p.vis] + '</div></div></div>' +
      '<div class="row fam-act"><button class="btn g s" id="fback">All pets and kids</button><span class="sp"></span>' + (owner ? '<button class="btn g s" id="fedit">Edit and privacy</button><button class="btn s" id="fpost">＋ Photo or update</button>' : '') + '</div>' +
      ((p.notes || {}).care && owner ? '<div class="card fam-note"><b>' + (p.kind === 'kid' ? 'School / care' : 'Vet') + ' notes</b><div class="sm">' + esc(p.notes.care) + '</div></div>' : '') +
      (g.length ? '<div class="card"><b>Growth</b><div class="fam-gr">' + g.map(function (q) { return '<div class="fam-gp"><span class="xs mut">' + new Date(q.at).toLocaleDateString() + '</span>' + (q.h ? '<b>' + q.h + ' cm</b>' : '') + (q.w ? '<span class="sm">' + q.w + ' kg</span>' : '') + '</div>'; }).join('') + '</div></div>' : '') +
      (posts.some(function (q) { return q.photo; }) ? '<div class="fam-strip">' + posts.filter(function (q) { return q.photo; }).slice(0, 12).map(function (q) { return '<img class="fam-th" data-p="' + esc(q.photo) + '" alt="Photo of ' + esc(p.name) + '">'; }).join('') + '</div>' : '') + '<div class="fam-tl">' + (posts.length ? posts.map(function (q) { return '<div class="card fam-post' + (q.ms ? ' ms' : '') + (q.photo ? ' ph' : '') + '">' + (q.photo ? '<div class="fam-phw"><img class="fam-img" data-p="' + esc(q.photo) + '" alt="Photo of ' + esc(p.name) + '">' + (q.ms ? '<div class="fam-badge on-ph">★ ' + esc(q.ms) + '</div>' : '') + '</div>' : (q.ms ? '<div class="fam-badge">★ ' + esc(q.ms) + '</div>' : '')) + (q.text ? '<div>' + IC.ui.fmt(q.text) + '</div>' : '') + (q.h || q.w ? '<div class="xs mut">' + (q.h ? q.h + ' cm ' : '') + (q.w ? q.w + ' kg' : '') + '</div>' : '') + '<div class="xs mut">' + esc(mname(q.by)) + ' · ' + IC.ui.ago(q.at) + ' · ' + VIS[q.vis] + '</div></div>'; }).join('') : '<div class="card mut sm">No updates yet.' + (owner ? ' Add the first photo or milestone.' : '') + '</div>') + '</div></div>'; foot(main);
    loadImgs(main);
    main.querySelector('#fback').onclick = function () { famList(main); };
    if (owner) { main.querySelector('#fedit').onclick = function () { editProfile(p, p.kind, function () { famOne(main, p); }); }; main.querySelector('#fpost').onclick = function () { addPost(p, function () { famOne(main, p); }); }; }
  }
  async function famList(main) {
    var all = [], err = ''; try { all = await F.list(); } catch (e) { err = e.message; }
    var sec = function (k, t) { var a = all.filter(function (p) { return p.kind === k; }); return '<div class="row"><h2 style="flex:1">' + t + '</h2><button class="btn s" data-add="' + k + '">＋ Add ' + (k === 'kid' ? 'a kid' : 'a pet') + '</button></div><div class="fam-grid">' + (a.length ? a.map(function (p) { return '<button class="fam-card ' + k + '" data-id="' + esc(p.id) + '"><span class="fam-av">' + avh(p) + '</span><b class="ell">' + esc(p.name) + '</b><span class="xs mut ell">' + esc(p.species || '') + (p.born ? ' · ' + age(p.born) : '') + '</span><span class="xs ell">' + p.owners.slice(0, 3).map(mname).map(esc).join(' & ') + '</span><span class="xs mut">🔒 ' + VIS[p.vis] + '</span></button>'; }).join('') : '<div class="mut sm fam-empty">None yet.</div>') + '</div>'; };
    main.innerHTML = '<div class="view fam"><h1>Pets &amp; Kids</h1><p class="sm mut">Add the little ones in your life with their owners (like Mom and Dad). Owners post photos, updates and milestones. You choose who sees each one.</p>' + (err ? '<div class="card sm">' + esc(err) + '</div>' : '') + sec('pet', 'Pets') + sec('kid', 'Kids') + '</div>'; foot(main);
    main.querySelectorAll('[data-add]').forEach(function (b) { b.onclick = function () { editProfile(null, b.dataset.add, function (p) { famOne(main, p); }); }; });
    loadImgs(main); main.querySelectorAll('.fam-card').forEach(function (b) { b.onclick = function () { famOne(main, all.find(function (p) { return p.id === b.dataset.id; })); }; });
  }
  V.family = famList;

  // =============================== IDLE KARAOKE ===============================
  // Song ID: AcoustID needs a client key + a server function (not embedded here), so members type or confirm title/artist.
  // Lyrics: LRCLIB (free, no key, CORS) -> synced lines when available.
  var K = {
    async list() { if (!SB) return LS('kar', []); var r = await cl().from('karaoke_songs').select('*').order('created_at', { ascending: false }); if (r.error) throw new Error(NEED); return r.data.map(function (s) { return Object.assign({ id: s.id, by: s.created_by, vis: s.vis }, s.data); }); },
    async save(s) { if (!SB) { var a = LS('kar', []), i = a.findIndex(function (x) { return x.id === s.id; }); if (i >= 0) a[i] = s; else a.unshift(s); SV('kar', a); return; } var d = Object.assign({}, s); delete d.id; delete d.by; delete d.vis; var r = await cl().from('karaoke_songs').upsert({ id: s.id, vis: s.vis, data: d }); if (r.error) throw new Error(/relation|does not exist/.test(r.error.message) ? NEED : r.error.message); }
  };
  function parseLrc(t) { var out = []; (t || '').split('\n').forEach(function (l) { var m = l.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/); if (m) out.push({ t: +m[1] * 60 + +m[2], text: m[3].trim() }); }); return out; }
  function splitParts(lines, dur) {
    var parts = [];
    lines.forEach(function (l, i) { if (!l.text) return; var end = i + 1 < lines.length ? lines[i + 1].t : Math.min(dur || l.t + 6, l.t + 8); var s = l.t; while (end - s > 10.001) { parts.push({ s: s, e: s + 10, text: l.text }); s += 10; } parts.push({ s: s, e: Math.min(end, s + 10), text: l.text }); });
    return parts.map(function (p, i) { return Object.assign(p, { i: i, who: null, take: null }); }); // instrumental gaps never become parts
  }
  async function lrclib(title, artist) {
    var u = 'https://lrclib.net/api/search?track_name=' + encodeURIComponent(title) + (artist ? '&artist_name=' + encodeURIComponent(artist) : '');
    var r = await fetch(u); if (!r.ok) throw new Error('Lyrics lookup failed.'); var a = await r.json(); var hit = a.find(function (x) { return x.syncedLyrics; }) || a[0]; if (!hit) throw new Error('No lyrics found. Check the title and artist.');
    return { synced: !!hit.syncedLyrics, lines: hit.syncedLyrics ? parseLrc(hit.syncedLyrics) : (hit.plainLyrics || '').split('\n').map(function (t, i) { return { t: i * 4, text: t.trim() }; }), title: hit.trackName, artist: hit.artistName, dur: hit.duration };
  }
  function newSong(main) {
    IC.ui.modal('<h2>New karaoke song</h2><div class="col fam-f"><label class="btn g">🎵 Choose the song file<input type="file" accept="audio/*" id="kf" hidden></label><div class="xs mut" id="kfn">No file yet. Use a song you own.</div><label>Title<input type="text" id="kt" maxlength="80"></label><label>Artist<input type="text" id="ka" maxlength="80"></label><p class="xs mut">Automatic song ID (AcoustID) needs a free key on a server function, so for now type or confirm the title and artist. Lyrics come from LRCLIB (free).</p><div class="sec">How parts are given out</div><div class="fam-vis"><label class="chip on"><input type="radio" name="kmode" value="claim" checked> Anyone claims the next part</label><label class="chip"><input type="radio" name="kmode" value="random"> Random assignment</label></div><div class="sec">Who can hear it</div><div class="fam-vis"><label class="chip"><input type="radio" name="kvis" value="squad"> My squad</label><label class="chip on"><input type="radio" name="kvis" value="circle" checked> Whole circle</label></div><button class="btn" id="kgo">Get lyrics and split</button></div>', function (md, close) {
      var file = null;
      md.querySelectorAll('.fam-vis input').forEach(function (i) { i.onchange = function () { i.closest('.fam-vis').querySelectorAll('label').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); }; });
      md.querySelector('#kf').onchange = function (e) { file = e.target.files[0]; if (!file) return; md.querySelector('#kfn').textContent = file.name; var g = file.name.replace(/\.[a-z0-9]+$/i, '').split(/\s+-\s+/); if (g.length > 1) { md.querySelector('#ka').value = g[0]; md.querySelector('#kt').value = g.slice(1).join(' - '); } else md.querySelector('#kt').value = g[0]; };
      md.querySelector('#kgo').onclick = async function () {
        var t = md.querySelector('#kt').value.trim(), a = md.querySelector('#ka').value.trim(); if (!file) return IC.ui.toast('Choose the song file first.'); if (!t) return IC.ui.toast('Add the title.');
        var b = this; b.disabled = true; b.textContent = 'Looking up lyrics…';
        try {
          var L = await lrclib(t, a), id = uid(), mode = md.querySelector('[name=kmode]:checked').value, vis = md.querySelector('[name=kvis]:checked').value;
          var parts = splitParts(L.lines, L.dur);
          if (mode === 'random') { var ms = (IC.ui.members || []).filter(function (m) { return m.status === 'approved'; }).map(function (m) { return m.id; }); parts.forEach(function (p) { p.who = ms[Math.floor(Math.random() * ms.length)]; }); }
          var path = await putFile('kar/' + id + '/song', file);
          await K.save({ id: id, by: meId(), vis: vis, title: L.title || t, artist: L.artist || a, synced: L.synced, mode: mode, song: path, parts: parts, mix: null, at: Date.now() });
          close(); IC.ui.toast(parts.length + ' parts ready.'); karOne(main, id);
        } catch (e) { b.disabled = false; b.textContent = 'Get lyrics and split'; IC.ui.toast(e.message, 5000); }
      };
    });
  }
  async function decode(url) { var ab = await (await fetch(url)).arrayBuffer(); var c = new (window.AudioContext || window.webkitAudioContext)(); var buf = await c.decodeAudioData(ab); c.close(); return buf; }
  async function mixSong(s) {
    var base = await decode(await fileUrl(s.song)), sr = base.sampleRate, oc = new OfflineAudioContext(2, Math.ceil(base.duration * sr), sr);
    var b0 = oc.createBufferSource(); b0.buffer = base; var g0 = oc.createGain(); g0.gain.value = .55; b0.connect(g0).connect(oc.destination); b0.start(0);
    for (var i = 0; i < s.parts.length; i++) { var p = s.parts[i]; if (!p.take) continue; try { var tb = await decode(await fileUrl(p.take)); var src = oc.createBufferSource(); src.buffer = tb; var g = oc.createGain(); g.gain.value = 1.15; src.connect(g).connect(oc.destination); src.start(p.s, 0, Math.min(tb.duration, p.e - p.s + .4)); } catch (e) { } }
    var out = await oc.startRendering(); return wav(out);
  }
  function wav(b) { var n = b.length, ch = b.numberOfChannels, buf = new ArrayBuffer(44 + n * ch * 2), v = new DataView(buf), w = function (o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }; w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true); var o = 44, d = []; for (var c = 0; c < ch; c++) d.push(b.getChannelData(c)); for (var i = 0; i < n; i++) for (c = 0; c < ch; c++) { var x = Math.max(-1, Math.min(1, d[c][i])); v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2; } return new Blob([buf], { type: 'audio/wav' }); }
  function record(s, p, after) {
    IC.ui.modal('<h2>Your part</h2><div class="kar-rec"><div class="kar-line">“' + esc(p.text) + '”</div><div class="xs mut">' + p.s.toFixed(1) + 's – ' + p.e.toFixed(1) + 's · the backing track plays a 3 second lead-in, then sing.</div><div class="kar-meter"><i id="kbar"></i></div><div class="row" style="gap:8px;justify-content:center"><button class="btn" id="krec">● Record</button><button class="btn g" id="kplay" disabled>▶ Listen</button><button class="btn g" id="kkeep" disabled>Keep this take</button></div><div class="xs mut" id="kst">Unlimited retakes. Use headphones so the track stays out of your take.</div></div>', function (md, close) {
      var take = null, songUrl = null;
      md.querySelector('#krec').onclick = async function () {
        var btn = this; btn.disabled = true;
        try {
          var st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); songUrl = songUrl || await fileUrl(s.song);
          var au = new Audio(songUrl), lead = Math.min(3, p.s); au.currentTime = Math.max(0, p.s - lead); await au.play().catch(function () { });
          var rec = new MediaRecorder(st), ch = []; rec.ondataavailable = function (e) { ch.push(e.data); };
          md.querySelector('#kst').textContent = 'Get ready…'; await new Promise(function (r) { setTimeout(r, lead * 1000); });
          rec.start(); md.querySelector('#kst').textContent = 'Sing!'; var len = (p.e - p.s) * 1000, t0 = Date.now(), bar = md.querySelector('#kbar'), iv = setInterval(function () { bar.style.width = Math.min(100, (Date.now() - t0) / len * 100) + '%'; }, 60);
          await new Promise(function (r) { setTimeout(r, len + 300); }); clearInterval(iv); rec.stop(); au.pause(); await new Promise(function (r) { rec.onstop = r; }); st.getTracks().forEach(function (t) { t.stop(); });
          take = new Blob(ch, { type: rec.mimeType || 'audio/webm' }); md.querySelector('#kplay').disabled = md.querySelector('#kkeep').disabled = false; md.querySelector('#kst').textContent = 'Listen back, retake, or keep it.';
        } catch (e) { IC.ui.toast('Microphone not available: ' + e.message, 5000); }
        btn.disabled = false; btn.textContent = '● Retake';
      };
      md.querySelector('#kplay').onclick = function () { if (take) new Audio(URL.createObjectURL(take)).play(); };
      md.querySelector('#kkeep').onclick = async function () { try { p.take = await putFile('kar/' + s.id + '/p' + p.i + '-' + meId(), take); p.who = meId(); await K.save(s); close(); IC.ui.toast('Take saved.'); after(); } catch (e) { IC.ui.toast(e.message, 5000); } };
    });
  }
  async function karOne(main, id) {
    var s = (await K.list()).find(function (x) { return x.id === id; }); if (!s) return karList(main);
    var done = s.parts.filter(function (p) { return p.take; }).length, me = meId(), next = s.parts.find(function (p) { return !p.take && !p.who; });
    main.innerHTML = '<div class="view kar"><div class="kar-hero"><div class="kar-disc" aria-hidden="true"></div><div style="flex:1;min-width:0"><h1 class="kar-ti">' + esc(s.title) + '</h1><div class="sm mut ell">' + esc(s.artist || '') + '</div><div class="xs">' + done + ' of ' + s.parts.length + ' parts sung · ' + (s.mode === 'random' ? 'Random parts' : 'Claim the next part') + (s.synced ? ' · timed lyrics' : ' · untimed lyrics (rough timing)') + '</div><div class="kar-prog"><i style="width:' + (s.parts.length ? done / s.parts.length * 100 : 0) + '%"></i></div></div></div>' +
      '<div class="row fam-act"><button class="btn g s" id="kback">All songs</button><span class="sp"></span>' + (s.mode === 'claim' && next ? '<button class="btn s" id="kclaim">Claim the next part</button>' : '') + (done === s.parts.length && s.parts.length ? '<button class="btn s" id="kmix">' + (s.mix ? 'Remix' : 'Mix the group performance') + '</button>' : '') + '</div>' +
      (s.mix ? '<div class="card kar-final"><b>Group performance</b><audio controls preload="none" id="kfa"></audio></div>' : '') +
      '<div class="kar-parts">' + s.parts.map(function (p) { var mine = p.who === me; return '<div class="kar-part' + (p.take ? ' done' : '') + (mine ? ' mine' : '') + '"><span class="kar-t xs">' + Math.floor(p.s / 60) + ':' + ('0' + Math.floor(p.s % 60)).slice(-2) + '</span><span class="kar-tx">' + esc(p.text) + '</span><span class="xs mut kar-who">' + (p.who ? esc(mname(p.who)) : 'Open') + (p.take ? ' ✓' : '') + '</span>' + (mine ? '<button class="btn s" data-rec="' + p.i + '">' + (p.take ? 'Retake' : 'Sing') + '</button>' : '') + '</div>'; }).join('') + '</div></div>'; foot(main);
    main.querySelector('#kback').onclick = function () { karList(main); };
    var c = main.querySelector('#kclaim'); if (c) c.onclick = async function () { next.who = me; await K.save(s); record(s, next, function () { karOne(main, id); }); };
    main.querySelectorAll('[data-rec]').forEach(function (b) { b.onclick = function () { record(s, s.parts[+b.dataset.rec], function () { karOne(main, id); }); }; });
    var mx = main.querySelector('#kmix'); if (mx) mx.onclick = async function () { mx.disabled = true; mx.textContent = 'Mixing…'; try { s.mix = await putFile('kar/' + s.id + '/mix.wav', await mixSong(s)); await K.save(s); IC.ui.toast('Group performance saved.'); karOne(main, id); } catch (e) { mx.disabled = false; mx.textContent = 'Mix the group performance'; IC.ui.toast(e.message, 5000); } };
    var fa = main.querySelector('#kfa'); if (fa) fa.src = await fileUrl(s.mix);
  }
  async function karList(main) {
    var all = [], err = ''; try { all = await K.list(); } catch (e) { err = e.message; }
    main.innerHTML = '<div class="view kar"><div class="row"><h1 style="flex:1">Idle Karaoke</h1><button class="btn s" id="knew">＋ New song</button></div><p class="sm mut">Upload a song, it splits into short lyric parts, and everyone sings their part on their own time. When every part is in, mix the whole group performance.</p>' + (err ? '<div class="card sm">' + esc(err) + '</div>' : '') + '<div class="kar-list">' + (all.length ? all.map(function (s) { var d = s.parts.filter(function (p) { return p.take; }).length; return '<button class="kar-song" data-id="' + esc(s.id) + '"><span class="kar-disc sm" aria-hidden="true"></span><span style="flex:1;min-width:0;text-align:left"><b class="ell">' + esc(s.title) + '</b><span class="xs mut ell" style="display:block">' + esc(s.artist || '') + ' · ' + d + '/' + s.parts.length + ' parts</span></span>' + (s.mix ? '<span class="chip on">Ready</span>' : '') + '</button>'; }).join('') : '<div class="card mut sm">No songs yet. Start one.</div>') + '</div></div>'; foot(main);
    main.querySelector('#knew').onclick = function () { newSong(main); };
    main.querySelectorAll('.kar-song').forEach(function (b) { b.onclick = function () { karOne(main, b.dataset.id); }; });
  }
  V.karaoke = karList;
  IC.v48 = { F: F, K: K, splitParts: splitParts, parseLrc: parseLrc, putFile: putFile, fileUrl: fileUrl, lrclib: lrclib, decode: decode, wav: wav, uid: uid, mname: mname, foot: foot, LS: LS, SV: SV, NEED: NEED };

  // ---------- entry points: More list + Play page ----------
  var more0 = V.more;
  V.more = async function (main) { await more0(main); var list = main.querySelector('.card.list'); if (!list || list.querySelector('#famgo')) return; list.insertAdjacentHTML('afterbegin', '<div class="it"><div style="flex:1"><b>Pets &amp; Kids</b><div class="xs mut">Photos, updates and milestones, with privacy you control</div></div><button class="btn s" id="famgo">Open</button></div><div class="it"><div style="flex:1"><b>Idle Karaoke</b><div class="xs mut">Sing one part each, on your own time</div></div><button class="btn s" id="kargo">Open</button></div>'); main.querySelector('#famgo').onclick = function () { IC.go('family'); }; main.querySelector('#kargo').onclick = function () { IC.go('karaoke'); }; };
  var play0 = V.play;
  if (play0) V.play = async function (main) { await play0(main); var v = main.querySelector('.view') || main; if (v.querySelector('.kar-tile')) return; var h = document.createElement('button'); h.className = 'kar-tile card'; h.innerHTML = '<span class="kar-disc sm" aria-hidden="true"></span><span style="flex:1;text-align:left"><b>Idle Karaoke</b><span class="xs mut" style="display:block">New · sing your part whenever you like</span></span>'; h.onclick = function () { IC.go('karaoke'); }; var h1 = v.querySelector('h1'); if (h1) h1.insertAdjacentElement('afterend', h); else v.prepend(h); };
})();

// ================= 0.4.8 Town + rooms: emotes, sitting, tappable wisps, ambient life, room decor =================
(function () {
  'use strict';
  var IC = window.IC; if (!IC || !IC.V) return;
  var LSK = 'ic.v1.decor', snd = function (e) { IC.sound && IC.sound.play(e); };
  var EMO = [['wave', 'wave', 'Wave'], ['laugh', 'laugh', 'Laugh'], ['love', 'love', 'Love'], ['dance', 'dance', 'Dance'], ['cheer', 'cheer', 'Cheer'], ['sit', 'sit', 'Sit']];
  var DECOR = [['plant', 'Plant'], ['lamp', 'Lamp'], ['rug', 'Rug'], ['poster', 'Poster'], ['trophy', 'Trophy'], ['books', 'Books'], ['neon', 'Neon sign'], ['cat', 'Cat bed']];
  function pop(el, txt, cls) { var b = document.createElement('span'); b.className = 'emo ' + (cls || ''); b.innerHTML = '<img alt="" src="img/emo/' + txt + '.webp">'; el.appendChild(b); setTimeout(function () { b.remove(); }, 1800); }
  function townUp(w) {
    if (w._v48) return; w._v48 = 1; var me = w.querySelector('.wf.me');
    var bar = document.createElement('div'); bar.className = 'emobar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Emotes');
    bar.innerHTML = EMO.map(function (e) { return '<button class="emob" data-e="' + e[0] + '" aria-label="' + e[2] + '"><span><img alt="" src="img/emo/' + e[1] + '.webp"></span><i>' + e[2] + '</i></button>'; }).join('');
    w.insertAdjacentElement('afterend', bar);
    bar.querySelectorAll('.emob').forEach(function (b) { b.onclick = function (ev) { ev.stopPropagation(); if (!me) return; var e = b.dataset.e; snd('tap');
      if (e === 'sit') { me.classList.toggle('sit'); return; } me.classList.remove('sit'); me.classList.remove('dance', 'jump'); void me.offsetWidth; me.classList.add(e === 'dance' ? 'dance' : 'jump'); setTimeout(function () { me.classList.remove('dance', 'jump'); }, 1600);
      pop(me, EMO.find(function (x) { return x[0] === e; })[1]); }; });
    // collectible wisps: tap to catch, counts toward the daily quest in Shardbound raids
    for (var i = 0; i < 3; i++) { var s = document.createElement('button'); s.className = 'wisp'; s.setAttribute('aria-label', 'Catch a wisp'); s.style.left = (12 + Math.random() * 76) + '%'; s.style.top = (40 + Math.random() * 46) + '%'; s.style.animationDelay = (-Math.random() * 4) + 's'; w.appendChild(s);
      s.onclick = function (ev) { ev.stopPropagation(); var t = ev.currentTarget; t.classList.add('got'); snd('ok'); var n = (+localStorage.getItem('ic.v1.wisps') || 0) + 1; localStorage.setItem('ic.v1.wisps', n); IC.ui.toast('Wisp caught! ' + n + ' total'); setTimeout(function () { t.classList.remove('got'); t.style.left = (12 + Math.random() * 76) + '%'; t.style.top = (40 + Math.random() * 46) + '%'; }, 900); }; }
    // ambient life: other people emote now and then
    var t = setInterval(function () { if (!w.isConnected) return clearInterval(t); var o = w.querySelectorAll('.wf:not(.me)'); if (!o.length || document.hidden) return; var b = o[Math.floor(Math.random() * o.length)]; pop(b, EMO[Math.floor(Math.random() * 5)][1], 'sm'); }, 4200);
  }
  function roomUp(w) {
    if (w._v48 || !w.classList.contains('myroom')) return; w._v48 = 1;
    var me = IC.ui.me && IC.ui.me.id, all = JSON.parse(localStorage.getItem(LSK) || '{}'), mine = all[me] || [];
    var layer = document.createElement('div'); layer.className = 'decor'; w.appendChild(layer);
    var draw = function () { layer.innerHTML = mine.map(function (d, i) { return '<button class="dec dec-' + d.k + '" data-i="' + i + '" style="left:' + d.x + '%;top:' + d.y + '%" aria-label="' + d.k + ' (tap to wiggle, hold to remove)"></button>'; }).join('');
      layer.querySelectorAll('.dec').forEach(function (b) { var tm; b.onpointerdown = function () { tm = setTimeout(function () { mine.splice(+b.dataset.i, 1); save(); draw(); IC.ui.toast('Removed.'); tm = null; }, 650); }; b.onpointerup = function () { if (tm) { clearTimeout(tm); b.classList.remove('wig'); void b.offsetWidth; b.classList.add('wig'); snd('tap'); } }; }); };
    var save = function () { all[me] = mine; localStorage.setItem(LSK, JSON.stringify(all)); };
    var bar = document.createElement('div'); bar.className = 'decbar'; bar.innerHTML = '<span class="xs mut">Decorate: pick an item, then tap your room</span><div class="decpick">' + DECOR.map(function (d) { return '<button class="decp dec-' + d[0] + '" data-k="' + d[0] + '" aria-label="' + d[1] + '"></button>'; }).join('') + '</div>';
    w.insertAdjacentElement('afterend', bar); var pick = null;
    bar.querySelectorAll('.decp').forEach(function (b) { b.onclick = function () { pick = pick === b.dataset.k ? null : b.dataset.k; bar.querySelectorAll('.decp').forEach(function (o) { o.classList.toggle('on', o.dataset.k === pick); }); }; });
    w.addEventListener('click', function (e) { if (!pick || e.target.closest('button,.boom')) return; var r = w.getBoundingClientRect(); if (mine.length >= 16) return IC.ui.toast('Room is full (16 items).'); mine.push({ k: pick, x: Math.round((e.clientX - r.left) / r.width * 100), y: Math.round((e.clientY - r.top) / r.height * 100) }); save(); draw(); snd('ok'); });
    draw();
  }
  function scan() { var w = document.querySelector('#app .world'); if (!w) return; if (w.classList.contains('room')) (IC.roomUp49 || roomUp)(w); else townUp(w); }
  var busy = 0; new MutationObserver(function () { if (!busy) { busy = 1; requestAnimationFrame(function () { busy = 0; scan(); }); } }).observe(document.getElementById('app'), { childList: true, subtree: true });
})();

// ================= 0.4.8 Shardbound Saga: drop-in raids (up to 6, nobody waits), combos, loot rarity, daily quests =================
(function () {
  'use strict';
  var IC = window.IC, V = IC.V, D = IC.data; if (!V) return;
  var SB = D.mode === 'supabase', esc = function (s) { return IC.ui.esc(s); }, snd = function (e) { IC.sound && IC.sound.play(e); };
  var BOSSES = [{ id: 'flameking', n: 'The Cinder King', img: 'img/px/rb-flameking.webp', hp: 6000, gear: 'crown', gn: 'Cinder Crown' }, { id: 'voidserpent', n: 'The Hollow Serpent', img: 'img/px/rb-voidserpent.webp', hp: 8000, gear: 'wings', gn: 'Starlit Wings' }];
  var RAR = [['Common', '#cfd6dc', 60], ['Rare', '#5ab4ff', 28], ['Epic', '#b46bff', 10], ['Legendary', '#ffb52e', 2]];
  var LOOT = { Common: ['Tonic x2', 'Shard dust'], Rare: ['Title: Raid Regular', 'Smoke lens tint'], Epic: ['Title: Shardbreaker', 'Gold chain'], Legendary: ['Title: Legend of the Circle', 'Royal crown'] };
  var L = function (k, d) { try { return JSON.parse(localStorage.getItem('ic.v1.' + k)) || d; } catch (e) { return d; } }, S = function (k, v) { localStorage.setItem('ic.v1.' + k, JSON.stringify(v)); };
  var today = function () { return new Date().toISOString().slice(0, 10); };
  function quests() { var q = L('sagaq', {}); if (q.d !== today()) q = { d: today(), dmg: 0, combo: 0, raid: 0, done: {} }; return q; }
  var QL = [['dmg', 'Deal 1,500 raid damage', 1500, 120], ['combo', 'Land 5 bursts', 5, 90], ['raid', 'Join a raid', 1, 60]];
  function rewards() { return L('sagarew', []); }
  function grant(r) { var a = rewards(); if (a.indexOf(r) < 0) { a.push(r); S('sagarew', a); } }
  // rewards are usable across the app: raid gear unlocks avatar items, titles show on player cards
  if (IC.pix && IC.pix.unlocks) { var u0 = IC.pix.unlocks.bind(IC.pix); IC.pix.unlocks = async function () { var a = await u0(); var r = rewards(); if (r.indexOf('crown') >= 0) a.push('crown'); if (r.indexOf('wings') >= 0) a.push('wings'); if (r.indexOf('goldchain') >= 0) a.push('goldchain'); return a; }; }
  var card0 = IC.town && IC.town.card; if (card0) IC.town.card = async function (id) { await card0(id); if (id !== (IC.ui.me || {}).id) return; var t = rewards().filter(function (r) { return /^title:/.test(r); }).pop(); var md = document.querySelector('.ov .md'); if (t && md && !md.querySelector('.rtitle')) { var h = md.querySelector('h2'); h && h.insertAdjacentHTML('afterend', '<div class="rtitle">' + esc(t.slice(6)) + '</div>'); } };

  async function raidView(main) {
    var me = IC.ui.me, B = BOSSES[new Date().getDate() % BOSSES.length], raid = null, combo = 0, cd = 0, q = quests(), sim = null, chan = null;
    var mem = (IC.ui.members || []).filter(function (m) { return m.status === 'approved' && m.id !== me.id; });
    if (SB) { try { var o = await D.client().rpc('saga_raid_open', { p_boss: B.id, p_hp: B.hp }); if (o.error) throw o.error; var r = await D.client().from('saga_raids').select('*').eq('id', o.data).single(); raid = r.data; } catch (e) { raid = null; } }
    var demo = !raid; if (demo) { raid = L('sagaraid', null); if (!raid || raid.boss !== B.id || raid.hp <= 0) raid = { id: 'demo', boss: B.id, max_hp: B.hp, hp: B.hp, party: [me.id], dmg: {} }; }
    main.innerHTML = '<div class="view raid"><div class="row"><button class="btn g s" id="bk">Shardbound Saga</button></div><h1>Drop-in Raid</h1><p class="sm mut">Jump in any time, hit as much as you like, leave whenever. No turns, nobody waits. Up to 6 heroes share the boss.' + (demo ? ' (Demo: allies are simulated until the 0.4.8 database update.)' : '') + '</p>' +
      '<div class="raidstage"><img class="rboss" src="' + B.img + '" alt="' + esc(B.n) + '"><div class="rbname">' + esc(B.n) + '</div><div class="rhp"><i></i><b></b></div><div class="rparty"></div><div class="rfloat"></div></div>' +
      '<div class="rbtns"><button class="btn rb" data-a="strike">Strike<span class="xs">builds combo</span></button><button class="btn rb" data-a="skill">Class skill<span class="xs">3s cooldown</span></button><button class="btn rb burst" data-a="burst" disabled>Burst<span class="xs">needs 3 combo</span></button></div><div class="rcombo xs mut"></div>' +
      '<div class="card"><b>Daily quests</b><div class="rq"></div></div><div class="card"><b>Your raid rewards</b><div class="rrew sm"></div><div class="xs mut">Gear rewards unlock in the avatar creator. Titles show on your player card.</div></div>' + IC.ui.footer() + '</div>';
    var $ = function (s) { return main.querySelector(s); };
    $('#bk').onclick = function () { IC.go('saga'); };
    function paint() { if (!$('.rhp i')) return; // the player left the raid before a delayed repaint
      var pct = Math.max(0, raid.hp / raid.max_hp * 100); $('.rhp i').style.width = pct + '%'; $('.rhp b').textContent = raid.hp.toLocaleString() + ' / ' + raid.max_hp.toLocaleString();
      $('.rparty').innerHTML = raid.party.slice(0, 6).map(function (id) { var m = IC.ui.mem(id) || { name: 'Hero' }; return '<span class="rpm"><img alt="" src="' + IC.sprite.url(IC.pix.spec(id), 'F', 0) + '"><i class="ell">' + esc(m.name) + '</i><em>' + ((raid.dmg || {})[id] || 0) + '</em></span>'; }).join('');
      var bonus = Math.max(0, raid.party.length - 1) * 5; $('.rcombo').textContent = 'Combo ' + combo + ' · party bonus +' + bonus + '% damage';
      $('[data-a=burst]').disabled = combo < 3; $('[data-a=skill]').disabled = Date.now() < cd;
      $('.rq').innerHTML = QL.map(function (x) { var v = Math.min(q[x[0]] || 0, x[2]); return '<div class="rqi' + (v >= x[2] ? ' done' : '') + '"><span>' + x[1] + '</span><span class="xs">' + v + '/' + x[2] + ' · ' + x[3] + ' XP</span><div class="rqb"><i style="width:' + v / x[2] * 100 + '%"></i></div></div>'; }).join('');
      var rw = rewards(); $('.rrew').textContent = rw.length ? rw.map(function (r) { return r.replace(/^title:/, 'Title: '); }).join(' · ') : 'None yet. Defeat a boss.';
    }
    function float(t, c) { var f = document.createElement('span'); f.className = 'rdmg' + (c ? ' ' + c : ''); f.textContent = t; f.style.left = (30 + Math.random() * 40) + '%'; $('.rfloat').appendChild(f); setTimeout(function () { f.remove(); }, 1100); }
    function addXp(n) { var s = L('sagaxp', 0) + n; S('sagaxp', s); }
    function checkQ() { QL.forEach(function (x) { if ((q[x[0]] || 0) >= x[2] && !q.done[x[0]]) { q.done[x[0]] = 1; addXp(x[3]); IC.ui.toast('Quest done: ' + x[1] + ' (+' + x[3] + ' XP)'); } }); S('sagaq', q); }
    function defeated() {
      var roll = Math.random() * 100, acc = 0, rar = RAR[0]; for (var i = RAR.length - 1; i >= 0; i--) { } for (i = 0; i < RAR.length; i++) { acc += RAR[RAR.length - 1 - i][2]; } acc = 0; for (i = RAR.length - 1; i >= 0; i--) { acc += RAR[i][2]; if (roll < acc) { rar = RAR[i]; break; } }
      var it = LOOT[rar[0]][Math.floor(Math.random() * 2)]; grant(B.gear); if (/^Title: /.test(it)) grant('title:' + it.slice(7)); if (it === 'Gold chain') grant('goldchain'); if (it === 'Royal crown') grant('crown');
      var xp = Math.round(B.hp / 10); addXp(xp); snd('win');
      IC.ui.modal('<h2>' + esc(B.n) + ' falls!</h2><div class="rloot" style="--rc:' + rar[1] + '"><div class="rlr">' + rar[0] + '</div><div class="rli">' + esc(it) + '</div></div><p class="sm">+' + xp + ' XP for every hero in the party. ' + esc(B.gn) + ' unlocked for your avatar.</p>', function () { });
      raid = { id: 'demo', boss: B.id, max_hp: B.hp, hp: B.hp, party: [me.id], dmg: {} }; if (demo) S('sagaraid', raid); paint();
    }
    async function hit(base, label, cls) {
      var bonus = 1 + Math.max(0, raid.party.length - 1) * .05, crit = Math.random() < .12, d = Math.round(base * bonus * (crit ? 1.8 : 1) * (.85 + Math.random() * .3));
      float((crit ? 'CRIT ' : '') + d, crit ? 'crit' : cls); $('.rboss').classList.remove('hit'); void $('.rboss').offsetWidth; $('.rboss').classList.add('hit'); snd(crit ? 'win' : 'tap');
      q.dmg = (q.dmg || 0) + d; if (!q.raid) q.raid = 1; checkQ();
      if (!demo) { var r = await D.client().rpc('saga_hit', { p_raid: raid.id, p_dmg: Math.min(120, d) }); if (!r.error && r.data) { raid.hp = r.data.hp; raid.party = r.data.party; raid.dmg = r.data.dmg; } }
      else { if (raid.party.indexOf(me.id) < 0 && raid.party.length < 6) raid.party.push(me.id); raid.hp = Math.max(0, raid.hp - d); raid.dmg[me.id] = (raid.dmg[me.id] || 0) + d; S('sagaraid', raid); }
      if (raid.hp <= 0) return defeated(); paint();
    }
    main.querySelectorAll('.rb').forEach(function (b) { b.onclick = function () { var a = b.dataset.a; if (a === 'strike') { combo = Math.min(9, combo + 1); hit(40, 'Strike'); } else if (a === 'skill') { if (Date.now() < cd) return; cd = Date.now() + 3000; hit(95, 'Skill', 'sk'); setTimeout(paint, 3050); } else if (a === 'burst' && combo >= 3) { var c = combo; combo = 0; q.combo = (q.combo || 0) + 1; hit(60 * c, 'Burst', 'bu'); } }; });
    // allies drop in and out (demo: simulated; connected: realtime updates of the shared raid row)
    if (demo) sim = setInterval(function () { if (!main.isConnected || !$('.raidstage')) return clearInterval(sim); if (Math.random() < .25 && mem.length) { var m = mem[Math.floor(Math.random() * mem.length)]; var i = raid.party.indexOf(m.id); if (i > 0 && Math.random() < .4) raid.party.splice(i, 1); else if (i < 0 && raid.party.length < 6) raid.party.push(m.id); }
      raid.party.forEach(function (id) { if (id === me.id) return; var d = 20 + Math.round(Math.random() * 50); raid.hp = Math.max(1, raid.hp - d); raid.dmg[id] = (raid.dmg[id] || 0) + d; }); paint(); }, 1600);
    else { try { chan = D.client().channel('raid-' + raid.id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'saga_raids', filter: 'id=eq.' + raid.id }, function (p) { raid = p.new; if (main.isConnected) paint(); }).subscribe(); var w = setInterval(function () { if (!main.isConnected) { clearInterval(w); chan && D.client().removeChannel(chan); } }, 1000); } catch (e) { } }
    paint();
  }
  V.raid = raidView;
  // entry: a Raid card on the Saga screen
  new MutationObserver(function () { var v = document.querySelector('#app .view.saga'); if (!v || v.querySelector('.raidcard') || !v.querySelector('h1')) return; var c = document.createElement('button'); c.className = 'raidcard card'; c.innerHTML = '<img alt="" src="img/px/rb-voidserpent.webp"><span style="flex:1;text-align:left"><b>Drop-in Raids</b> <span class="pill">NEW</span><span class="xs mut" style="display:block">Up to 6 heroes, no turns, nobody waits. Loot, daily quests, avatar rewards.</span></span>'; c.onclick = function () { IC.go('raid'); }; v.querySelector('h1').insertAdjacentElement('afterend', c); }).observe(document.getElementById('app'), { childList: true, subtree: true });
})();
