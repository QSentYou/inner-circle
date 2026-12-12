// The Inner Circle 0.4.9: room visits + server-side decor (owner privacy), Karaoke Stage (word-by-word lyrics, pitch guide,
// vocal effects, headphone check, countdown, per-take volume/offset mix, duet colours), automatic song ID (Chromaprint + AcoustID).
// Demo mode keeps everything in this browser. Connected mode uses the 0.4.9 table room_decor and the kar_* functions.
(function () {
  'use strict';
  var IC = window.IC, D = IC.data, V = IC.V, Q = IC.v48; if (!V || !Q) return;
  var SB = D.mode === 'supabase', cl = function () { return D.client(); };
  var esc = function (s) { return IC.ui.esc(s); }, meId = function () { return IC.ui.me && IC.ui.me.id; };
  var toast = function (m, t) { IC.ui.toast(m, t); }, snd = function (e) { IC.sound && IC.sound.play(e); };
  var NEED9 = 'This switches on after the 0.4.9 database update.';
  var dbErr = function (e) { return /relation|does not exist|schema|function/i.test(e.message || '') ? NEED9 : (e.message || 'Something went wrong.'); };
  var mates = function () { try { return (IC.v46 && IC.v46.squad && IC.v46.squad.mates) ? IC.v46.squad.mates() : []; } catch (e) { return []; } };

  // =============================== ROOMS ===============================
  var DEC = [['plant', 'Monstera plant', 70], ['lamp', 'Brass lamp', 54], ['rug', 'Woven rug', 120], ['poster', 'Galaxy print', 66], ['trophy', 'Gold trophy', 52], ['books', 'Old books', 60], ['neon', 'Neon bolt', 46], ['cat', 'Cat bed', 80], ['aquarium', 'Aquarium', 88], ['record', 'Record player', 70], ['guitar', 'Guitar', 46], ['beanbag', 'Bean bag', 80]];
  var DW = {}; DEC.forEach(function (d) { DW[d[0]] = d[2]; });
  var RVIS = { private: 'Only me', squad: 'My squad', friends: 'Friends', fof: 'Friends of friends', circle: 'Whole circle' };
  var RLS = 'ic.v1.rooms';
  var demoOk = function (id, vis) { return vis === 'circle' || vis === 'friends' || vis === 'fof' || (vis === 'squad' && mates().indexOf(id) >= 0 && false) || (vis === 'squad' && (IC.v46 && IC.v46.squad && IC.v46.squad.of ? IC.v46.squad.of(id).indexOf(meId()) >= 0 : false)); };
  var R = {
    async get(id) {
      if (!SB) { var a = Q.LS('rooms', {}), x = a[id]; if (!x) return null; return (id === meId() || demoOk(id, x.vis)) ? x : null; }
      var r = await cl().from('room_decor').select('items,vis').eq('member', id).maybeSingle(); if (r.error) throw new Error(dbErr(r.error)); return r.data;
    },
    async save(items, vis) {
      if (!SB) { var a = Q.LS('rooms', {}); a[meId()] = { items: items, vis: vis }; Q.SV('rooms', a); return; }
      var r = await cl().from('room_decor').upsert({ member: meId(), items: items, vis: vis, updated_at: new Date().toISOString() }); if (r.error) throw new Error(dbErr(r.error));
    },
    async visible() {
      if (!SB) { var a = Q.LS('rooms', {}); return Object.keys(a).filter(function (id) { return id !== meId() && demoOk(id, a[id].vis); }); }
      var r = await cl().from('room_decor').select('member').neq('member', meId()); return r.error ? [] : r.data.map(function (x) { return x.member; });
    }
  };
  var decHtml = function (items, edit) { return items.map(function (d, i) { var w = (DW[d.k] || 60) * (d.s || 1); return '<button class="dec9" data-i="' + i + '" style="left:' + d.x + '%;top:' + d.y + '%;width:' + w + 'px;z-index:' + (d.k === 'rug' ? 1 : 2 + Math.round(d.y)) + '" aria-label="' + esc((DEC.find(function (x) { return x[0] === d.k; }) || [0, d.k])[1]) + (edit ? ' (tap to wiggle, hold to remove)' : '') + '"><img alt="" src="img/decor/' + esc(d.k) + '.webp"' + (d.f ? ' style="transform:scaleX(-1)"' : '') + '></button>'; }).join(''); };
  var wig = function (b) { b.classList.remove('wig'); void b.offsetWidth; b.classList.add('wig'); snd('tap'); };
  async function roomUp(w) {
    if (w._v49) return; w._v49 = 1; if (!w.classList.contains('myroom')) return;
    var me = meId(), mine = [], vis = 'friends', pick = null, synced = true;
    try { var row = await R.get(me); if (row) { mine = row.items || []; vis = row.vis || 'friends'; } else { var old = (JSON.parse(localStorage.getItem('ic.v1.decor') || '{}'))[me] || []; if (old.length) { mine = old.map(function (d) { return { k: d.k, x: d.x, y: d.y }; }); await R.save(mine, vis); toast('Your room decor now saves to your account, the same on every device.'); } } }
    catch (e) { synced = false; mine = (JSON.parse(localStorage.getItem('ic.v1.decor') || '{}'))[me] || []; }
    if (!w.isConnected) return;
    var layer = document.createElement('div'); layer.className = 'decor9'; w.appendChild(layer);
    var tm = null, save = function () { clearTimeout(tm); tm = setTimeout(function () { R.save(mine, vis).catch(function (e) { toast(e.message, 4000); }); var all = JSON.parse(localStorage.getItem('ic.v1.decor') || '{}'); all[me] = mine; localStorage.setItem('ic.v1.decor', JSON.stringify(all)); }, 400); };
    var draw = function () { layer.innerHTML = decHtml(mine, 1);
      layer.querySelectorAll('.dec9').forEach(function (b) { var t; b.onpointerdown = function (e) { e.stopPropagation(); t = setTimeout(function () { mine.splice(+b.dataset.i, 1); save(); draw(); toast('Removed.'); t = null; }, 650); }; b.onpointerup = function (e) { e.stopPropagation(); if (t) { clearTimeout(t); wig(b); } }; b.onclick = function (e) { e.stopPropagation(); }; }); };
    var old = w.parentElement.querySelector('.decbar'); if (old) old.remove();
    var bar = document.createElement('div'); bar.className = 'decbar9';
    bar.innerHTML = '<div class="row dec9h"><b>Decorate</b><span class="xs mut">Pick an item, then tap your room. Hold an item to remove it.</span></div><div class="decpick9">' + DEC.map(function (d) { return '<button class="decp9" data-k="' + d[0] + '" aria-label="' + d[1] + '"><img alt="" src="img/decor/' + d[0] + '.webp"><i>' + d[1] + '</i></button>'; }).join('') + '</div>' +
      '<div class="row dec9h"><b>Who can visit</b>' + (synced ? '' : '<span class="xs mut">' + NEED9 + '</span>') + '</div><div class="fam-vis rvis">' + Object.keys(RVIS).map(function (k) { return '<label class="chip' + (vis === k ? ' on' : '') + '"><input type="radio" name="rvis" value="' + k + '"' + (vis === k ? ' checked' : '') + '> ' + RVIS[k] + '</label>'; }).join('') + '</div>' +
      '<button class="btn s" id="rvgo">Visit a friend' + "'" + 's room</button>';
    (w.parentElement.querySelector('.rmbar') || w).insertAdjacentElement('afterend', bar);
    bar.querySelectorAll('.decp9').forEach(function (b) { b.onclick = function () { pick = pick === b.dataset.k ? null : b.dataset.k; bar.querySelectorAll('.decp9').forEach(function (o) { o.classList.toggle('on', o.dataset.k === pick); }); }; });
    bar.querySelectorAll('.rvis input').forEach(function (i) { i.onchange = function () { vis = i.value; bar.querySelectorAll('.rvis label').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); save(); toast('Visitors: ' + RVIS[vis] + '.'); }; });
    bar.querySelector('#rvgo').onclick = chooseRoom;
    w.addEventListener('click', function (e) { if (!pick || e.target.closest('button,.boom,.dec9')) return; var r = w.getBoundingClientRect(); if (mine.length >= 24) return toast('Room is full (24 items).'); mine.push({ k: pick, x: Math.round((e.clientX - r.left) / r.width * 1000) / 10, y: Math.round((e.clientY - r.top) / r.height * 1000) / 10 }); save(); draw(); snd('ok'); });
    draw();
  }
  async function chooseRoom() {
    var ids = []; try { ids = await R.visible(); } catch (e) { }
    IC.ui.modal('<h2>Visit a room</h2><p class="sm mut">Rooms you are allowed in. Each owner picks who can visit.</p><div class="list rvlist">' + (ids.length ? ids.map(function (id) { var m = IC.ui.mem(id) || { name: 'Member' }; return '<button class="it tap rvit" data-id="' + esc(id) + '">' + IC.ui.av(m) + '<b style="flex:1;text-align:left">' + esc(m.name) + '</b><span class="xs mut">Visit</span></button>'; }).join('') : '<div class="mut sm">No rooms open to you yet.</div>') + '</div>', function (md, close) { md.querySelectorAll('.rvit').forEach(function (b) { b.onclick = function () { close(); visit(b.dataset.id); }; }); });
  }
  async function visit(id) {
    var w = document.querySelector('#app .world');
    if (!w) { localStorage.setItem('ic.cm', 'town'); IC.go('chart'); for (var n = 0; n < 30 && !(w = document.querySelector('#app .world')); n++) await new Promise(function (r) { setTimeout(r, 120); }); if (!w) return; }
    var el = w.parentElement, row = null; try { row = await R.get(id); } catch (e) { return toast(e.message, 4000); }
    if (!row) return toast('That room is private.');
    clearInterval(el._t); var m = IC.ui.mem(id) || { name: 'Member' }, spr = IC.avhd && IC.pix ? IC.avhd.url(IC.pix.spec(id), 'F', 0) : '';
    el.innerHTML = '<div class="wbar"><button class="btn g s" id="rvbk">My room</button><b>' + esc(m.name) + '’s room</b></div><div class="world room visitroom" data-owner="' + esc(id) + '" style="background-image:url(img/w/room-room.webp)"><div class="tint"></div><div class="rmstage"><div class="rmme2"><img class="pxp" alt="' + esc(m.name) + '" src="' + spr + '"></div>' + (IC.music && IC.music.boom ? '<div class="rmboom2">' + IC.music.boom(id, 'Play their music') + '</div>' : '') + '</div><div class="decor9">' + decHtml(row.items || [], 0) + '</div><span class="rvtag">Visiting</span></div>' +
      '<div class="rmbar"><div class="rmnow"><span class="xs mut">Open to: ' + esc(RVIS[row.vis] || '') + '</span><b class="ell">' + (row.items || []).length + ' things to look at</b></div><div class="rmbtns2"><button class="btn g s" id="rvcard">Their card</button><button class="btn g s" id="rvmore">Another room</button></div></div>';
    IC.music && IC.music.wire && IC.music.wire(el);
    el.querySelectorAll('.dec9').forEach(function (b) { b.onclick = function () { wig(b); }; });
    el.querySelector('#rvbk').onclick = function () { IC.world.room(el, 'room', IC.ui.members || []); };
    el.querySelector('#rvcard').onclick = function () { IC.town.card(id); };
    el.querySelector('#rvmore').onclick = chooseRoom; snd('open');
  }
  IC.roomUp49 = roomUp; IC.rooms = { R: R, visit: visit, DEC: DEC };
  var card9 = IC.town && IC.town.card; if (card9) IC.town.card = async function (id) {
    await card9(id); if (id === meId()) return; var md = document.querySelector('.ov .md'); if (!md) return;
    var row = null; try { row = await R.get(id); } catch (e) { } if (!row || !md.isConnected || md.querySelector('#rvvisit')) return;
    md.insertAdjacentHTML('beforeend', '<button class="btn s" id="rvvisit" style="margin-top:10px">Visit their room</button>');
    md.querySelector('#rvvisit').onclick = function () { var x = md.parentElement.querySelector('.x'); x && x.click(); visit(id); };
  };

  // =============================== KARAOKE 0.4.9 ===============================
  var K = Q.K, fileUrl = Q.fileUrl, putFile = Q.putFile, mname = Q.mname;
  var COLS = ['#ff5fa2', '#4fd1ff', '#ffd23a', '#7dff8a', '#c08bff', '#ff8a3d', '#5fffd7', '#ff6b6b'];
  var colorOf = function (s, who) { if (!who) return '#9aa3b2'; var ws = []; s.parts.forEach(function (p) { if (p.who && ws.indexOf(p.who) < 0) ws.push(p.who); }); return COLS[ws.indexOf(who) % COLS.length]; };
  var FX = { dry: 'Dry', room: 'Room', hall: 'Concert hall', echo: 'Echo', radio: 'Old radio', stadium: 'Stadium' };
  var clean = function (t) { return String(t || '').replace(/<\d+:\d+(?:\.\d+)?>/g, '').replace(/\s+/g, ' ').trim(); };
  // word timing: LRCLIB enhanced <mm:ss.xx> tags when present, otherwise spread by word length across the line
  function words(p) {
    var tags = String(p.text || '').split(/(<\d+:\d+(?:\.\d+)?>)/), out = [], t = null;
    if (tags.length > 2) { tags.forEach(function (x) { var m = x.match(/^<(\d+):(\d+(?:\.\d+)?)>$/); if (m) t = +m[1] * 60 + +m[2]; else x.trim().split(/\s+/).filter(Boolean).forEach(function (w) { out.push({ w: w, t: t == null ? p.s : t }); }); }); }
    else { var ws = clean(p.text).split(' ').filter(Boolean), tot = ws.reduce(function (a, w) { return a + w.length + 1; }, 0) || 1, acc = 0, span = Math.max(.5, (p.e - p.s) * .92); ws.forEach(function (w) { out.push({ w: w, t: p.s + acc / tot * span }); acc += w.length + 1; }); }
    return out;
  }
  // ---------- vocal effects (Web Audio) ----------
  function impulse(ac, sec, decay) { var n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate); for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); } return b; }
  function fxChain(ac, input, out, fx) {
    var dry = ac.createGain(); input.connect(dry); dry.connect(out);
    if (fx === 'room' || fx === 'hall' || fx === 'stadium') { var cv = ac.createConvolver(); cv.buffer = impulse(ac, fx === 'room' ? .7 : fx === 'hall' ? 2.4 : 3.6, fx === 'room' ? 3 : 2.2); var wg = ac.createGain(); wg.gain.value = fx === 'room' ? .28 : fx === 'hall' ? .42 : .5; input.connect(cv).connect(wg).connect(out); }
    if (fx === 'echo' || fx === 'stadium') { var dl = ac.createDelay(2), fb = ac.createGain(), eg = ac.createGain(); dl.delayTime.value = fx === 'echo' ? .32 : .12; fb.gain.value = fx === 'echo' ? .38 : .2; eg.gain.value = .35; input.connect(dl); dl.connect(fb).connect(dl); dl.connect(eg).connect(out); }
    if (fx === 'radio') { dry.disconnect(); var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = .9; var ws = ac.createWaveShaper(), cu = new Float32Array(256); for (var i = 0; i < 256; i++) { var x = i / 128 - 1; cu[i] = Math.tanh(x * 2.5); } ws.curve = cu; input.connect(bp).connect(ws).connect(out); }
  }
  // "Lower original vocals": centre-channel cancel (left minus right), mixed with a little low end so the beat stays
  function vocalCut(ac, src, out) { var sp = ac.createChannelSplitter(2), inv = ac.createGain(), side = ac.createGain(), lp = ac.createBiquadFilter(); inv.gain.value = -1; side.gain.value = .9; lp.type = 'lowpass'; lp.frequency.value = 180; src.connect(sp); sp.connect(side, 0); sp.connect(inv, 1); inv.connect(side); side.connect(out); src.connect(lp).connect(out); }
  // ---------- pitch (autocorrelation) ----------
  var NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  function pitch(buf, sr) { var n = buf.length, rms = 0; for (var i = 0; i < n; i++) rms += buf[i] * buf[i]; if (Math.sqrt(rms / n) < .015) return 0; var best = 0, bo = -1; for (var o = Math.floor(sr / 1000); o < Math.floor(sr / 70); o++) { var c = 0; for (var j = 0; j < n - o; j += 2) c += buf[j] * buf[j + o]; if (c > best) { best = c; bo = o; } } return bo > 0 ? sr / bo : 0; }
  var midi = function (f) { return 69 + 12 * Math.log2(f / 440); };
  // ---------- automatic song ID: Chromaprint (WASM, in this browser) + AcoustID lookup ----------
  var ACOUSTID = function () { return ((window.IC_CONFIG || {}).acoustidKey || '').trim(); };
  async function identify(file) {
    var key = ACOUSTID(); if (!key) throw new Error('Automatic song ID switches on once the AcoustID app key is added.');
    var cp = await import('./vendor/chromaprint/index.js'); var ab = await file.arrayBuffer(), fp = null;
    for await (var f of cp.processAudioFile(ab)) { fp = f; break; }
    var c = new (window.AudioContext || window.webkitAudioContext)(), dur = Math.round((await c.decodeAudioData(await file.arrayBuffer())).duration); c.close();
    var body = new URLSearchParams({ client: key, duration: String(dur), fingerprint: fp, meta: 'recordings releasegroups compress', format: 'json' });
    var r = await fetch('https://api.acoustid.org/v2/lookup', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() }); var j = await r.json();
    if (j.status !== 'ok') throw new Error('Song ID: ' + ((j.error || {}).message || 'lookup failed'));
    var best = (j.results || []).sort(function (a, b) { return b.score - a.score; }).find(function (x) { return x.recordings && x.recordings.some(function (y) { return y.title; }); });
    if (!best) throw new Error('Song not recognised. Type the title and artist.');
    var rec = best.recordings.find(function (y) { return y.title; }); return { title: rec.title, artist: (rec.artists || []).map(function (a) { return a.name; }).join(', '), score: best.score };
  }
  IC.songId = identify;

  function newSong(main) {
    var hasKey = !!ACOUSTID();
    IC.ui.modal('<h2>New karaoke song</h2><div class="col fam-f"><label class="btn g">🎵 Choose the song file<input type="file" accept="audio/*" id="kf" hidden></label><div class="xs mut" id="kfn">No file yet. Use a song you own.</div>' + (hasKey ? '<button class="btn g s" id="kid" disabled>Identify the song</button>' : '') + '<div class="xs" id="kids"></div><label>Title<input type="text" id="kt" maxlength="80"></label><label>Artist<input type="text" id="ka" maxlength="80"></label><p class="xs mut">' + (hasKey ? 'The song is identified automatically from its sound. Check the title and artist, or type them.' : 'Type or confirm the title and artist.') + ' Lyrics come from LRCLIB (free).</p>' +
      '<div class="sec">How parts are given out</div><div class="fam-vis"><label class="chip on"><input type="radio" name="kmode" value="claim" checked> Anyone claims the next part</label><label class="chip"><input type="radio" name="kmode" value="random"> Random assignment</label></div><div class="sec">Who can hear it</div><div class="fam-vis"><label class="chip"><input type="radio" name="kvis" value="squad"> My squad</label><label class="chip on"><input type="radio" name="kvis" value="circle" checked> Whole circle</label></div><label class="chip kvr on"><input type="checkbox" id="kvr" checked> Lower the original vocals while people sing</label><button class="btn" id="kgo">Get lyrics and split</button></div>', function (md, close) {
      var file = null;
      md.querySelectorAll('.fam-vis input').forEach(function (i) { i.onchange = function () { i.closest('.fam-vis').querySelectorAll('label').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); }; });
      md.querySelector('#kvr').onchange = function () { md.querySelector('.kvr').classList.toggle('on', this.checked); };
      var runId = async function () { var st = md.querySelector('#kids'); st.textContent = 'Listening to the song…'; try { var x = await identify(file); md.querySelector('#kt').value = x.title; md.querySelector('#ka').value = x.artist; st.textContent = 'Found: ' + x.title + (x.artist ? ' by ' + x.artist : '') + ' (' + Math.round(x.score * 100) + '% match). Check it, then continue.'; } catch (e) { st.textContent = e.message; } };
      md.querySelector('#kf').onchange = function (e) { file = e.target.files[0]; if (!file) return; md.querySelector('#kfn').textContent = file.name; var g = file.name.replace(/\.[a-z0-9]+$/i, '').split(/\s+-\s+/); if (g.length > 1) { md.querySelector('#ka').value = g[0]; md.querySelector('#kt').value = g.slice(1).join(' - '); } else md.querySelector('#kt').value = g[0]; var b = md.querySelector('#kid'); if (b) { b.disabled = false; runId(); } };
      var kid = md.querySelector('#kid'); if (kid) kid.onclick = runId;
      md.querySelector('#kgo').onclick = async function () {
        var t = md.querySelector('#kt').value.trim(), a = md.querySelector('#ka').value.trim(); if (!file) return toast('Choose the song file first.'); if (!t) return toast('Add the title.');
        var b = this; b.disabled = true; b.textContent = 'Looking up lyrics…';
        try {
          var L = await Q.lrclib(t, a), id = Q.uid(), mode = md.querySelector('[name=kmode]:checked').value, vis = md.querySelector('[name=kvis]:checked').value, parts = Q.splitParts(L.lines, L.dur);
          if (mode === 'random') { var ms = (IC.ui.members || []).filter(function (m) { return m.status === 'approved'; }).map(function (m) { return m.id; }); parts.forEach(function (p) { p.who = ms[Math.floor(Math.random() * ms.length)]; }); }
          var path = await putFile('kar/' + id + '/song', file);
          await K.save({ id: id, by: meId(), vis: vis, title: L.title || t, artist: L.artist || a, synced: L.synced, mode: mode, vr: md.querySelector('#kvr').checked, song: path, parts: parts, mix: null, at: Date.now() });
          close(); toast(parts.length + ' parts ready.'); karOne(main, id);
        } catch (e) { b.disabled = false; b.textContent = 'Get lyrics and split'; toast(e.message, 5000); }
      };
    });
  }
  // claim + take go through the 0.4.9 security-definer functions (connected) or this browser (demo)
  async function rpc(fn, args, s, apply) {
    if (!SB) { apply(); await K.save(s); return s; }
    var r = await cl().rpc(fn, args); if (r.error) throw new Error(dbErr(r.error)); Object.assign(s, r.data, { id: s.id, by: s.by, vis: s.vis }); return s;
  }
  var claim = function (s, p) { return rpc('kar_claim', { p_song: s.id, p_part: p.i }, s, function () { if (p.who && p.who !== meId()) throw new Error('Part already taken.'); p.who = meId(); }); };
  var unclaim = function (s, p) { return rpc('kar_unclaim', { p_song: s.id, p_part: p.i }, s, function () { p.who = null; p.take = null; }); };
  var saveTake = function (s, p, path, fx) { return rpc('kar_take', { p_song: s.id, p_part: p.i, p_path: path, p_fx: fx }, s, function () { p.who = meId(); p.take = path; p.fx = fx; }); };

  async function headphones() {
    try { var ds = await navigator.mediaDevices.enumerateDevices(); return ds.some(function (d) { return d.kind === 'audiooutput' && /head|ear|bud|airpod|bluetooth|bt|galaxy buds|pods/i.test(d.label); }); } catch (e) { return false; }
  }
  function record(s, p, after) {
    IC.ui.modal('<h2>Sing your part</h2><div class="kar-rec9"><div class="k9-hp" id="khp"><b>🎧 Headphones on?</b><span class="xs">Headphones keep the track out of your voice, like the big karaoke apps ask. <span id="khps"></span></span></div>' +
      '<div class="k9-lyr"><div class="k9-prev xs mut">' + esc(clean((s.parts[p.i - 1] || {}).text || '')) + '</div><div class="k9-cur" id="kcur">' + words(p).map(function (w, i) { return '<span data-w="' + i + '">' + esc(w.w) + '</span>'; }).join(' ') + '</div><div class="k9-next xs mut">' + esc(clean((s.parts[p.i + 1] || {}).text || '')) + '</div><div class="k9-count" id="kcd" hidden></div></div>' +
      '<div class="k9-pitch"><canvas id="kpc" width="600" height="90"></canvas><b id="knote">--</b></div><div class="kar-meter"><i id="kbar"></i></div>' +
      '<div class="row k9-btns"><button class="btn" id="krec">● Record</button><button class="btn g" id="kplay" disabled>▶ Listen</button><button class="btn g" id="kkeep" disabled>Keep this take</button></div>' +
      '<div class="sec">Vocal effect</div><div class="fam-vis k9-fx">' + Object.keys(FX).map(function (k) { return '<label class="chip' + (k === (p.fx || 'room') ? ' on' : '') + '"><input type="radio" name="kfx" value="' + k + '"' + (k === (p.fx || 'room') ? ' checked' : '') + '> ' + FX[k] + '</label>'; }).join('') + '</div><div class="xs mut" id="kst">' + p.s.toFixed(1) + 's to ' + p.e.toFixed(1) + 's. A 3 second count-in plays first. Unlimited retakes.</div></div>', function (md, close) {
      var take = null, songUrl = null, fx = p.fx || 'room', W = words(p), live = true;
      headphones().then(function (h) { var e = md.querySelector('#khps'); if (e) e.textContent = h ? 'Headphones found.' : 'No headphones found. You can still record.'; md.querySelector('#khp').classList.toggle('ok', h); });
      md.querySelectorAll('.k9-fx input').forEach(function (i) { i.onchange = function () { fx = i.value; md.querySelectorAll('.k9-fx label').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); }; });
      var pc = md.querySelector('#kpc'), px = pc.getContext('2d'), trace = [];
      var drawPitch = function (f) { trace.push(f); if (trace.length > 150) trace.shift(); px.clearRect(0, 0, 600, 90); px.strokeStyle = 'rgba(255,255,255,.08)'; for (var y = 0; y < 90; y += 15) { px.beginPath(); px.moveTo(0, y); px.lineTo(600, y); px.stroke(); } px.lineWidth = 4; px.lineCap = 'round'; px.strokeStyle = colorOf(s, meId()); px.shadowColor = px.strokeStyle; px.shadowBlur = 8; px.beginPath(); var on = false; trace.forEach(function (v, i) { if (!v) { on = false; return; } var y = 90 - ((midi(v) - 40) / 40) * 90; if (!on) px.moveTo(i * 4, y); else px.lineTo(i * 4, y); on = true; }); px.stroke(); px.shadowBlur = 0; };
      md.querySelector('#krec').onclick = async function () {
        var btn = this; btn.disabled = true; var ac = null, st = null;
        try {
          st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); songUrl = songUrl || await fileUrl(s.song);
          ac = new (window.AudioContext || window.webkitAudioContext)(); var au = new Audio(songUrl); au.crossOrigin = 'anonymous'; var lead = Math.min(3, p.s); au.currentTime = Math.max(0, p.s - lead);
          try { var ms = ac.createMediaElementSource(au); if (s.vr) vocalCut(ac, ms, ac.destination); else ms.connect(ac.destination); } catch (e) { }
          var an = ac.createAnalyser(); an.fftSize = 2048; ac.createMediaStreamSource(st).connect(an); var fb = new Float32Array(2048);
          await au.play().catch(function () { });
          var cd = md.querySelector('#kcd'); cd.hidden = false; for (var c = Math.ceil(lead) || 3; c > 0; c--) { cd.textContent = c; cd.classList.remove('pop'); void cd.offsetWidth; cd.classList.add('pop'); snd('tap'); await new Promise(function (r) { setTimeout(r, lead ? lead * 1000 / Math.ceil(lead) : 700); }); } cd.textContent = 'Sing!'; setTimeout(function () { cd.hidden = true; }, 600);
          var rec = new MediaRecorder(st), ch = []; rec.ondataavailable = function (e) { ch.push(e.data); }; rec.start();
          var len = (p.e - p.s) * 1000, t0 = performance.now(), bar = md.querySelector('#kbar'), spans = md.querySelectorAll('#kcur span');
          await new Promise(function (res) { (function loop() { var el = performance.now() - t0; if (!md.isConnected) return res(); bar.style.width = Math.min(100, el / len * 100) + '%'; var now = p.s + el / 1000; W.forEach(function (w, i) { spans[i] && spans[i].classList.toggle('lit', now >= w.t); }); an.getFloatTimeDomainData(fb); var f = pitch(fb, ac.sampleRate); drawPitch(f); if (f) { var m = Math.round(midi(f)); md.querySelector('#knote').textContent = NOTES[(m % 12 + 12) % 12] + (Math.floor(m / 12) - 1); } if (el < len + 300) requestAnimationFrame(loop); else res(); })(); });
          rec.stop(); au.pause(); await new Promise(function (r) { rec.onstop = r; });
          take = new Blob(ch, { type: rec.mimeType || 'audio/webm' }); md.querySelector('#kplay').disabled = md.querySelector('#kkeep').disabled = false; md.querySelector('#kst').textContent = 'Listen back with your effect, retake, or keep it.';
        } catch (e) { toast('Microphone not available: ' + e.message, 5000); }
        if (st) st.getTracks().forEach(function (t) { t.stop(); }); if (ac) ac.close(); btn.disabled = false; btn.textContent = '● Retake';
      };
      md.querySelector('#kplay').onclick = async function () { if (!take) return; var ac = new (window.AudioContext || window.webkitAudioContext)(), b = await ac.decodeAudioData(await take.arrayBuffer()), src = ac.createBufferSource(); src.buffer = b; fxChain(ac, src, ac.destination, fx); src.start(); src.onended = function () { ac.close(); }; };
      md.querySelector('#kkeep').onclick = async function () { var path = 'kar/' + s.id + '/p' + p.i + '-' + meId(); try { await putFile(path, take); await saveTake(s, p, path, fx); close(); toast('Take saved.'); after(); } catch (e) { toast(e.message, 5000); } };
    });
  }
  // owner mix: per-take volume + timing offset + the singer's effect, rendered offline in this browser
  async function mixSong(s) {
    var base = await Q.decode(await fileUrl(s.song)), sr = base.sampleRate, oc = new OfflineAudioContext(2, Math.ceil(base.duration * sr), sr);
    var b0 = oc.createBufferSource(); b0.buffer = base; var g0 = oc.createGain(); g0.gain.value = .6; b0.connect(g0); if (s.vr) vocalCut(oc, g0, oc.destination); else g0.connect(oc.destination); b0.start(0);
    for (var i = 0; i < s.parts.length; i++) { var p = s.parts[i]; if (!p.take) continue; try { var tb = await Q.decode(await fileUrl(p.take)), src = oc.createBufferSource(); src.buffer = tb; var g = oc.createGain(); g.gain.value = 1.15 * (p.vol == null ? 1 : p.vol); src.connect(g); fxChain(oc, g, oc.destination, p.fx || 'dry'); var at = Math.max(0, p.s + (p.off || 0)); src.start(at, 0, Math.min(tb.duration, p.e - p.s + .4)); } catch (e) { } }
    return Q.wav(await oc.startRendering());
  }
  function mixPanel(main, s) {
    var takes = s.parts.filter(function (p) { return p.take; });
    IC.ui.modal('<h2>Mix the performance</h2><p class="xs mut">Set each take’s volume and nudge its timing, then mix. Effects are the ones each singer picked.</p><div class="k9-mix">' + takes.map(function (p) { return '<div class="k9-mrow" style="--c:' + colorOf(s, p.who) + '"><div class="ell"><b>' + esc(mname(p.who)) + '</b> <span class="xs mut">' + esc(clean(p.text)) + ' · ' + FX[p.fx || 'dry'] + '</span></div><label class="xs">Volume <input type="range" min="0" max="150" value="' + Math.round((p.vol == null ? 1 : p.vol) * 100) + '" data-v="' + p.i + '"></label><label class="xs">Timing <input type="range" min="-400" max="400" step="10" value="' + Math.round((p.off || 0) * 1000) + '" data-o="' + p.i + '"><output>' + Math.round((p.off || 0) * 1000) + ' ms</output></label></div>'; }).join('') + '</div><button class="btn" id="kmx">' + (s.mix ? 'Remix' : 'Mix the group performance') + '</button>', function (md, close) {
      md.querySelectorAll('[data-o]').forEach(function (r) { r.oninput = function () { r.nextElementSibling.textContent = r.value + ' ms'; }; });
      md.querySelector('#kmx').onclick = async function () { var b = this; md.querySelectorAll('[data-v]').forEach(function (r) { s.parts[+r.dataset.v].vol = +r.value / 100; }); md.querySelectorAll('[data-o]').forEach(function (r) { s.parts[+r.dataset.o].off = +r.value / 1000; }); b.disabled = true; b.textContent = 'Mixing…';
        try { s.mix = await putFile('kar/' + s.id + '/mix.wav', await mixSong(s)); await K.save(s); close(); toast('Group performance saved.'); karOne(main, s.id); } catch (e) { b.disabled = false; b.textContent = 'Mix the group performance'; toast(e.message, 5000); } };
    });
  }
  // owner edits the part list: fix lyric text, free a part, or remove a part
  function editParts(main, s) {
    IC.ui.modal('<h2>Edit parts</h2><p class="xs mut">Only you, the song owner, can change the part list.</p><div class="k9-ed">' + s.parts.map(function (p) { return '<div class="k9-erow"><span class="xs mut">' + Math.floor(p.s / 60) + ':' + ('0' + Math.floor(p.s % 60)).slice(-2) + '</span><input type="text" maxlength="160" value="' + esc(clean(p.text)) + '" data-t="' + p.i + '"><button class="btn g s" data-free="' + p.i + '"' + (p.who ? '' : ' disabled') + '>Free</button><button class="btn g s" data-del="' + p.i + '">Remove</button></div>'; }).join('') + '</div><button class="btn" id="ksv">Save parts</button>', function (md, close) {
      var del = {}; md.querySelectorAll('[data-free]').forEach(function (b) { b.onclick = function () { var p = s.parts[+b.dataset.free]; p.who = null; p.take = null; b.disabled = true; }; });
      md.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { del[b.dataset.del] = 1; b.closest('.k9-erow').classList.add('gone'); }; });
      md.querySelector('#ksv').onclick = async function () { md.querySelectorAll('[data-t]').forEach(function (i) { var p = s.parts[+i.dataset.t]; if (clean(p.text) !== i.value.trim()) p.text = i.value.trim(); }); s.parts = s.parts.filter(function (p) { return !del[p.i]; }); s.parts.forEach(function (p, i) { p.i = i; }); try { await K.save(s); close(); toast('Parts saved.'); karOne(main, s.id); } catch (e) { toast(/row-level|policy|permission/i.test(e.message) ? 'Only the song owner can edit parts.' : e.message, 5000); } };
    });
  }
  // the Stage: polished playback with scrolling, word-by-word lyrics coloured per singer (duet sides alternate)
  async function stage(main, s) {
    var url = await fileUrl(s.mix || s.song), side = {}, n = 0; s.parts.forEach(function (p) { if (p.who && side[p.who] == null) side[p.who] = n++ % 2; });
    var lines = s.parts.map(function (p) { return '<div class="k9-sl' + (p.who && side[p.who] ? ' r' : '') + '" data-i="' + p.i + '" style="--c:' + colorOf(s, p.who) + '"><span class="k9-who">' + esc(p.who ? mname(p.who) : 'Open') + '</span><div class="k9-st">' + words(p).map(function (w, i) { return '<span data-w="' + i + '">' + esc(w.w) + '</span>'; }).join(' ') + '</div></div>'; }).join('');
    main.innerHTML = '<div class="view kar k9-stage"><div class="k9-top"><button class="btn g s" id="kback">Song page</button><div style="flex:1;min-width:0;text-align:center"><b class="ell">' + esc(s.title) + '</b><div class="xs mut ell">' + esc(s.artist || '') + (s.mix ? ' · group performance' : ' · backing track') + '</div></div><span class="k9-disc" aria-hidden="true"></span></div><div class="k9-lyrics" id="klx"><div class="k9-pad"></div>' + lines + '<div class="k9-pad"></div></div><div class="k9-ctl"><button class="btn" id="kpp">▶ Play</button><div class="k9-seek"><i id="kpos"></i></div><span class="xs mut" id="ktm">0:00</span></div><div class="k9-legend">' + Object.keys(side).map(function (w) { return '<span style="--c:' + colorOf(s, w) + '"><i></i>' + esc(mname(w)) + '</span>'; }).join('') + '</div></div>'; Q.foot(main);
    var au = new Audio(url), klx = main.querySelector('#klx'), cur = -1, W = s.parts.map(words), fmt = function (t) { return Math.floor(t / 60) + ':' + ('0' + Math.floor(t % 60)).slice(-2); };
    main.querySelector('#kback').onclick = function () { au.pause(); karOne(main, s.id); };
    var pp = main.querySelector('#kpp'); pp.onclick = function () { if (au.paused) { au.play(); pp.textContent = '❚❚ Pause'; main.querySelector('.k9-stage').classList.add('on'); } else { au.pause(); pp.textContent = '▶ Play'; main.querySelector('.k9-stage').classList.remove('on'); } };
    main.querySelector('.k9-seek').onclick = function (e) { var r = this.getBoundingClientRect(); if (au.duration) au.currentTime = (e.clientX - r.left) / r.width * au.duration; };
    (function loop() { if (!klx.isConnected) { au.pause(); return; } var t = au.currentTime, i = -1; s.parts.forEach(function (p, k) { if (t >= p.s - .05) i = k; });
      if (i !== cur) { klx.querySelectorAll('.k9-sl').forEach(function (l, k) { l.classList.toggle('now', k === i); l.classList.toggle('past', k < i); }); var el = klx.querySelectorAll('.k9-sl')[i]; if (el) klx.scrollTo({ top: el.offsetTop - klx.clientHeight / 2 + el.clientHeight / 2, behavior: 'smooth' }); cur = i; }
      if (i >= 0) klx.querySelectorAll('.k9-sl')[i].querySelectorAll('[data-w]').forEach(function (sp, k) { sp.classList.toggle('lit', t >= W[i][k].t); });
      main.querySelector('#kpos').style.width = (au.duration ? t / au.duration * 100 : 0) + '%'; main.querySelector('#ktm').textContent = fmt(t); requestAnimationFrame(loop); })();
  }
  async function karOne(main, id) {
    var s = (await K.list()).find(function (x) { return x.id === id; }); if (!s) return karList(main); if (s.yt && IC.yt) return IC.yt.one(main, s);
    var done = s.parts.filter(function (p) { return p.take; }).length, me = meId(), owner = s.by === me, next = s.parts.find(function (p) { return !p.take && !p.who; });
    var singers = []; s.parts.forEach(function (p) { if (p.who && singers.indexOf(p.who) < 0) singers.push(p.who); });
    main.innerHTML = '<div class="view kar"><div class="kar-hero"><div class="kar-disc" aria-hidden="true"></div><div style="flex:1;min-width:0"><h1 class="kar-ti">' + esc(s.title) + '</h1><div class="sm mut ell">' + esc(s.artist || '') + '</div><div class="xs">' + done + ' of ' + s.parts.length + ' parts sung · ' + (s.mode === 'random' ? 'Random parts' : 'Claim the next part') + (s.synced ? ' · timed lyrics' : ' · untimed lyrics (rough timing)') + (s.vr ? ' · original vocals lowered' : '') + '</div><div class="kar-prog"><i style="width:' + (s.parts.length ? done / s.parts.length * 100 : 0) + '%"></i></div></div></div>' +
      '<div class="row fam-act"><button class="btn g s" id="kback">All songs</button><button class="btn g s" id="kstage">' + (s.mix ? '▶ Play the performance' : '▶ Stage view') + '</button><span class="sp"></span>' + (s.mode === 'claim' && next ? '<button class="btn s" id="kclaim">Claim the next part</button>' : '') + (owner ? '<button class="btn g s" id="kedit">Edit parts</button>' : '') + (owner && done ? '<button class="btn s" id="kmix">' + (s.mix ? 'Remix' : 'Mix') + '</button>' : '') + '</div>' +
      (singers.length ? '<div class="k9-legend">' + singers.map(function (w) { return '<span style="--c:' + colorOf(s, w) + '"><i></i>' + esc(mname(w)) + '</span>'; }).join('') + '</div>' : '') +
      (s.mix ? '<div class="card kar-final"><b>Group performance</b><audio controls preload="none" id="kfa"></audio></div>' : '') +
      '<div class="kar-parts">' + s.parts.map(function (p) { var mine = p.who === me; return '<div class="kar-part k9-p' + (p.take ? ' done' : '') + (mine ? ' mine' : '') + '" style="--c:' + colorOf(s, p.who) + '"><span class="kar-t xs">' + Math.floor(p.s / 60) + ':' + ('0' + Math.floor(p.s % 60)).slice(-2) + '</span><span class="kar-tx">' + esc(clean(p.text)) + '</span><span class="xs kar-who">' + (p.who ? esc(mname(p.who)) : 'Open') + (p.take ? ' ✓' + (p.fx && p.fx !== 'dry' ? ' · ' + FX[p.fx] : '') : '') + '</span>' + (mine ? '<button class="btn s" data-rec="' + p.i + '">' + (p.take ? 'Retake' : 'Sing') + '</button>' + (s.mode === 'claim' && !p.take ? '<button class="btn g s" data-un="' + p.i + '">Give back</button>' : '') : (!p.who && s.mode === 'claim' ? '<button class="btn g s" data-cl="' + p.i + '">Take this part</button>' : '')) + '</div>'; }).join('') + '</div></div>'; Q.foot(main);
    var q = function (x) { return main.querySelector(x); }, reopen = function () { karOne(main, id); };
    q('#kback').onclick = function () { karList(main); }; q('#kstage').onclick = function () { stage(main, s); };
    if (q('#kclaim')) q('#kclaim').onclick = async function () { try { await claim(s, next); record(s, s.parts[next.i], reopen); } catch (e) { toast(e.message, 5000); reopen(); } };
    main.querySelectorAll('[data-cl]').forEach(function (b) { b.onclick = async function () { var p = s.parts[+b.dataset.cl]; try { await claim(s, p); record(s, s.parts[p.i], reopen); } catch (e) { toast(e.message, 5000); reopen(); } }; });
    main.querySelectorAll('[data-un]').forEach(function (b) { b.onclick = async function () { try { await unclaim(s, s.parts[+b.dataset.un]); reopen(); } catch (e) { toast(e.message, 5000); } }; });
    main.querySelectorAll('[data-rec]').forEach(function (b) { b.onclick = function () { record(s, s.parts[+b.dataset.rec], reopen); }; });
    if (q('#kedit')) q('#kedit').onclick = function () { editParts(main, s); };
    if (q('#kmix')) q('#kmix').onclick = function () { mixPanel(main, s); };
    var fa = q('#kfa'); if (fa) fa.src = await fileUrl(s.mix);
  }
  async function karList(main) {
    var all = [], err = ''; try { all = await K.list(); } catch (e) { err = e.message; }
    main.innerHTML = '<div class="view kar"><div class="row"><h1 style="flex:1">Idle Karaoke</h1><button class="btn s" id="knew">＋ New song</button></div><p class="sm mut">Upload a song, it splits into short lyric parts, and everyone sings their part on their own time with a count-in, word-by-word lyrics, a pitch line and vocal effects. When the parts are in, the song owner mixes the group performance and everyone watches it on the Stage.</p>' + (err ? '<div class="card sm">' + esc(err) + '</div>' : '') +
      '<div class="kar-list">' + (all.length ? all.map(function (s) { var d = s.parts.filter(function (p) { return p.take; }).length; return '<button class="card kar-row" data-id="' + esc(s.id) + '"><span class="kar-disc sm" aria-hidden="true"></span><span style="flex:1;min-width:0;text-align:left"><b class="ell">' + esc(s.title) + '</b><span class="xs mut ell" style="display:block">' + esc(s.artist || '') + ' · ' + d + '/' + s.parts.length + ' sung' + (s.mix ? ' · performance ready' : '') + '</span></span></button>'; }).join('') : '<div class="card mut sm">No songs yet. Start one.</div>') + '</div></div>'; Q.foot(main);
    main.querySelector('#knew').onclick = function () { newSong(main); };
    main.querySelectorAll('.kar-row').forEach(function (b) { b.onclick = function () { karOne(main, b.dataset.id); }; });
  }
  V.karaoke = karList; IC.v49 = { karOne: karOne, stage: stage, words: words, record: record, mixPanel: mixPanel, editParts: editParts, newSong: newSong, visit: visit, R: R };
})();
