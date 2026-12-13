// Photo wall: albums, multi-upload with compression, thumbnails, lazy loading, viewer with pinch/pan/double-tap, slideshow, tags, reactions, comments, favorites, share/download.
(function () {
  const urlCache = new Map();
  async function photoUrl(p, kind) {
    if (p.src) return p.src;
    const id = kind === 'thumb' ? (p.thumb || p.blob) : p.blob;
    if (urlCache.has(id)) return urlCache.get(id);
    if (IC.data.blobUrl) { const su = await IC.data.blobUrl(id); if (su) urlCache.set(id, su); return su; }
    const b = await IC.data.getBlob(id); if (!b) return '';
    const u = URL.createObjectURL(b); urlCache.set(id, u); return u;
  }
  async function compress(file, max, q) {
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) { bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); }
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
    return { blob, w, h };
  }
  function vposter(f) { return new Promise((res, rej) => { const v = document.createElement('video'), u = URL.createObjectURL(f); v.muted = true; v.preload = 'auto'; v.playsInline = true; const t = setTimeout(() => { URL.revokeObjectURL(u); rej(new Error('timeout')); }, 15000); v.onerror = () => { clearTimeout(t); URL.revokeObjectURL(u); rej(new Error('bad video')); }; v.onloadeddata = () => { try { v.currentTime = Math.min(0.5, (v.duration || 1) / 4); } catch (e) { } }; v.onseeked = () => { clearTimeout(t); const sc = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight, 1)), w = Math.round(v.videoWidth * sc) || 480, h = Math.round(v.videoHeight * sc) || 270, c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h); const dur = v.duration, vw = v.videoWidth, vh = v.videoHeight; c.toBlob(b => { URL.revokeObjectURL(u); res({ blob: b, w: vw || w, h: vh || h, dur: Math.round(dur || 0) }); }, 'image/jpeg', 0.75); }; v.src = u; }); }
  const fmtDur = d => d ? Math.floor(d / 60) + ':' + String(d % 60).padStart(2, '0') : '';
  async function addFiles(files, album, by, main) {
    const ui = IC.ui; const out = []; let i = 0;
    for (const f of files) {
      if (/^video\//.test(f.type)) { i++; ui.toast('Processing video ' + i + ' of ' + files.length + '…', 1200); try { if (IC.videoOk && !(await IC.videoOk(f))) continue; const pv = await vposter(f); const p = { _file: f, id: 'p-' + IC.uid(), kind: 'video', album, blob: await IC.data.putBlob(f), thumb: await IC.data.putBlob(pv.blob), w: pv.w, h: pv.h, dur: pv.dur, caption: '', by, main: !!main, at: Date.now() + i, tags: [], reactions: {}, comments: [], fav: [] }; await IC.data.put('photos', p); out.push(p); } catch (e) { ui.toast('Could not read ' + f.name); } continue; }
      if (!/^image\//.test(f.type)) continue;
      i++; ui.toast('Processing photo ' + i + ' of ' + files.length + '…', 900);
      try {
        const full = await compress(f, 2048, 0.82), th = await compress(f, 480, 0.72);
        const p = { _file: f, id: 'p-' + IC.uid(), album, blob: await IC.data.putBlob(full.blob), thumb: await IC.data.putBlob(th.blob), w: full.w, h: full.h, caption: '', by, main: !!main, at: Date.now() + i, tags: [], reactions: {}, comments: [], fav: [] };
        await IC.data.put('photos', p); out.push(p);
      } catch (e) { ui.toast('Could not read ' + f.name); }
    }
    return out;
  }

  const st = { album: 'all', q: '', sort: 'new' };
  async function view(main) {
    const ui = IC.ui, me = ui.me;
    const [photos, albums] = await Promise.all([IC.data.list('photos'), IC.data.list('albums')]);
    let list = photos.slice(); const wallOf = st.wall, wm = wallOf ? ui.mem(wallOf) : null, mine = !wallOf || wallOf === me.id;
    list = wallOf ? list.filter(p => p.by === wallOf) : list.filter(p => p.main !== false);
    const vidOn = localStorage.getItem('ic.v1.mwvid') !== '0'; if (!wallOf && !vidOn) list = list.filter(p => p.kind !== 'video');
    if (st.album === 'fav') list = list.filter(p => (p.fav || []).includes(me.id));
    else if (st.album !== 'all') list = list.filter(p => p.album === st.album);
    const q = st.q.trim().toLowerCase();
    if (q) list = list.filter(p => { const al = albums.find(a => a.id === p.album); const names = (p.tags || []).map(t => { const m = ui.mem(t.m); return m ? m.name + ' ' + m.handle : ''; }).join(' '); return (p.caption + ' ' + names + ' ' + (al ? al.name : '') + ' ' + (ui.mem(p.by) || {}).name).toLowerCase().includes(q); });
    const score = p => Object.values(p.reactions || {}).reduce((a, b) => a + b.length, 0) + (p.fav || []).length;
    const sorts = { new: (a, b) => b.at - a.at, old: (a, b) => a.at - b.at, loved: (a, b) => score(b) - score(a), cap: (a, b) => (a.caption || '').localeCompare(b.caption || '') };
    list.sort(sorts[st.sort]);
    const cover = id => photos.filter(p => id === 'all' || (id === 'fav' ? (p.fav || []).includes(me.id) : p.album === id)).sort((a, b) => b.at - a.at)[0];
    const cnt = id => photos.filter(p => id === 'all' || (id === 'fav' ? (p.fav || []).includes(me.id) : p.album === id)).length;
    const cards = [{ id: 'all', name: 'All photos' }, { id: 'fav', name: '♥ Favorites' }, ...albums];
    main.innerHTML = '<div class="view"><div class="row"><h1 style="flex:1">' + (wallOf ? ui.esc(wallOf === me.id ? 'My Photo Wall' : ((wm || {}).name || 'Member') + '’s Photo Wall') : 'Main Wall') + '</h1>' + (wallOf ? '<button class="btn g s" id="mainwall">Main wall</button>' : '<button class="btn g s" id="mywall">My wall</button>') + (mine ? '<button class="btn s" id="up">+ Upload</button>' : '') + '<input type="file" id="fi" accept="image/*,video/*" multiple hidden></div>' + (mine ? '<label class="mw-opt"><input type="checkbox" id="mwc"' + (localStorage.getItem('ic.v1.mwdef') === '1' ? ' checked' : '') + '> Display new uploads on the main wall</label>' : '') + (wallOf ? '' : '<label class="mw-opt"><input type="checkbox" id="mwv"' + (vidOn ? ' checked' : '') + '> Show videos on the main wall</label>') + (wallOf ? '' : '<div class="xs mut" style="margin:-4px 0 8px">Only photos their owners chose to display here. Everyone’s full collection lives on their own Photo Wall.</div>') +
      '<div class="albums" id="albs">' + cards.map(a => '<div class="alb' + (st.album === a.id ? ' on' : '') + '" data-a="' + a.id + '" role="button" tabindex="0"><div class="cv" data-cover="' + ((cover(a.id) || {}).id || '') + '"></div><div class="nm">' + ui.esc(a.name) + '<div class="ct">' + cnt(a.id) + ' photos</div></div></div>').join('') + '<div class="alb new" id="na" role="button" tabindex="0"><div class="cv">+</div><div class="nm">New album<div class="ct">&nbsp;</div></div></div></div>' +
      '<div class="tools"><input type="search" id="q" placeholder="Search captions, people, albums" value="' + ui.esc(st.q) + '" aria-label="Search photos"><select id="so" aria-label="Sort"><option value="new">Newest</option><option value="old">Oldest</option><option value="loved">Most loved</option><option value="cap">Caption A–Z</option></select></div>' +
      (list.length ? '<div class="grid" id="grid">' + list.map((p, i) => '<figure class="tile' + (p.kind === 'video' ? ' vid' : '') + '" data-i="' + i + '" style="margin:0 0 8px">' + (p.kind === 'video' ? '<span class="vbadge" aria-hidden="true">▶' + (p.dur ? ' ' + fmtDur(p.dur) : '') + '</span>' : '') + '<img alt="' + ui.esc(p.caption || 'Photo') + '" data-p="' + p.id + '"' + (p.w ? ' width="' + p.w + '" height="' + p.h + '" style="aspect-ratio:' + p.w + '/' + p.h + ';height:auto"' : '') + '><figcaption class="meta"><span class="cap">' + ui.esc(p.caption || '') + '</span>' + ((p.fav || []).includes(me.id) ? '<span class="fav">♥</span>' : '') + (score(p) ? '<span>✦ ' + score(p) + '</span>' : '') + ((p.tags || []).length ? '<span>@' + p.tags.length + '</span>' : '') + '</figcaption>' + (p.by === me.id ? '<button class="mw-tg' + (p.main !== false ? ' on' : '') + '" data-mw="' + p.id + '" aria-label="Toggle display on main wall">' + (p.main !== false ? 'On main wall' : 'My wall only') + '</button>' : '') + '</figure>').join('') + '</div>'
        : '<div class="card mut">No photos or videos here yet. Tap + Upload to add some (you can pick many at once).</div>') +
      ui.footer() + '</div>';
    main.querySelector('#so').value = st.sort;
    const io = new IntersectionObserver(es => es.forEach(async e => { if (!e.isIntersecting) return; io.unobserve(e.target); const el = e.target; if (el.tagName === 'IMG') { const p = photos.find(x => x.id === el.dataset.p); el.onload = () => el.classList.add('ld'); el.src = await photoUrl(p, 'thumb'); } else { const p = photos.find(x => x.id === el.dataset.cover); if (p) el.style.backgroundImage = 'url("' + await photoUrl(p, 'thumb') + '")'; } }), { rootMargin: '300px' });
    main.querySelectorAll('img[data-p],.cv[data-cover]').forEach(el => io.observe(el));
    main.querySelectorAll('.alb[data-a]').forEach(el => el.onclick = () => { st.album = el.dataset.a; view(main); });
    main.querySelector('#na').onclick = async () => { const n = await ui.prompt('New album', 'Album name'); if (!n) return; const a = { id: 'a-' + IC.uid(), name: n.slice(0, 40) }; await IC.data.put('albums', a); st.album = a.id; view(main); };
    let qt; main.querySelector('#q').oninput = e => { clearTimeout(qt); qt = setTimeout(() => { st.q = e.target.value; view(main).then(() => { const q = main.querySelector('#q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }); }, 300); };
    main.querySelector('#so').onchange = e => { st.sort = e.target.value; view(main); };
    const fi = main.querySelector('#fi');
    const upb = main.querySelector('#up'); if (upb) upb.onclick = () => fi.click();
    const mwv = main.querySelector('#mwv'); if (mwv) mwv.onchange = () => { localStorage.setItem('ic.v1.mwvid', mwv.checked ? '1' : '0'); view(main); };
    const mwc = main.querySelector('#mwc'); if (mwc) mwc.onchange = () => localStorage.setItem('ic.v1.mwdef', mwc.checked ? '1' : '0');
    const mwb = main.querySelector('#mywall'); if (mwb) mwb.onclick = () => { st.wall = me.id; view(main); };
    const mnb = main.querySelector('#mainwall'); if (mnb) mnb.onclick = () => { st.wall = null; view(main); };
    main.querySelectorAll('[data-mw]').forEach(b => b.onclick = async e => { e.stopPropagation(); const p = photos.find(x => x.id === b.dataset.mw); if (!p || p.by !== me.id) return; p.main = p.main === false ? true : false; try { await IC.data.put('photos', p); ui.toast(p.main ? 'Now on the main wall.' : 'Pulled off the main wall. Still on your wall.'); } catch (er) { ui.toast(er.message); } view(main); });
    fi.onchange = async () => { const files = [...fi.files]; if (!files.length) return; const album = (st.album === 'all' || st.album === 'fav') ? 'a-roll' : st.album; const added = await addFiles(files, album, me.id, !!(main.querySelector('#mwc') || {}).checked); ui.toast(added.length + ' item' + (added.length === 1 ? '' : 's') + ' added'); view(main); };
    main.querySelectorAll('.tile').forEach(el => el.onclick = () => viewer(list, +el.dataset.i, () => view(main)));
  }

  function viewer(list, idx, onClose) {
    const ui = IC.ui, me = ui.me;
    const el = document.createElement('div'); el.className = 'vw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Photo viewer');
    el.innerHTML = '<div class="top"><span id="ct"></span></div><button class="x" aria-label="Close">✕</button><div class="stagewrap"><div class="stage"><img alt=""></div><button class="nav p" aria-label="Previous">‹</button><button class="nav n" aria-label="Next">›</button><div class="zl"></div></div><div class="vbar"></div>';
    document.body.appendChild(el);
    const wrap = el.querySelector('.stagewrap'), stage = el.querySelector('.stage'), img = stage.querySelector('img'), vidEl = document.createElement('video'), bar = el.querySelector('.vbar'), zl = el.querySelector('.zl');
    let s = 1, tx = 0, ty = 0, fw = 0, fh = 0, cw = 0, ch = 0, showTags = true, tagMode = false, drawer = '', slide = null;
    const P = () => list[idx];
    function fit(keep) {
      const r = wrap.getBoundingClientRect(); cw = r.width; ch = r.height;
      const isV = P().kind === 'video', iw = (isV ? 0 : img.naturalWidth) || P().w || 1000, ih = (isV ? 0 : img.naturalHeight) || P().h || 1000;
      // Tall infographics open at full width (scroll by panning); others fit the screen.
      const kFit = Math.min(cw / iw, ch / ih), kW = cw / iw;
      const k = (ih / iw > 2.2) ? kW : kFit;
      fw = iw * k; fh = ih * k; stage.style.width = fw + 'px'; stage.style.height = fh + 'px'; stage.style.left = (cw - fw) / 2 + 'px'; stage.style.top = (ch - fh) / 2 + 'px';
      if (!keep) { s = 1; tx = 0; ty = fh > ch ? (fh - ch) / 2 : 0; } apply();
    }
    function clamp() { const mx = Math.max(0, (fw * s - cw) / 2), my = Math.max(0, (fh * s - ch) / 2); tx = Math.min(mx, Math.max(-mx, tx)); ty = Math.min(my, Math.max(-my, ty)); }
    function apply() { clamp(); stage.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')'; stage.style.setProperty('--is', 1 / s); zl.textContent = s > 1.01 ? s.toFixed(1) + '×' : ''; }
    function zoomAt(px, py, ns) { ns = Math.min(5, Math.max(1, ns)); const c = { x: cw / 2, y: ch / 2 }; const dx = (px - c.x - tx) / s, dy = (py - c.y - ty) / s; s = ns; tx = px - c.x - s * dx; ty = py - c.y - s * dy; apply(); }
    async function load() {
      const p = P(); el.querySelector('#ct').textContent = (idx + 1) + ' / ' + list.length;
      stage.classList.remove('fade'); void stage.offsetWidth; stage.classList.add('fade');
      stage.querySelectorAll('.tg').forEach(t => t.remove());
      stage.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); });
      if (p.kind === 'video') { img.style.display = 'none'; const vu = await photoUrl(p, 'full'), pu = await photoUrl(p, 'thumb'); const v = document.createElement('video'); v.className = 'icv vwv'; v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'none'; v.poster = pu; v.src = vu; v.dataset.icv = 1; v.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;background:#000'; ['pointerdown', 'pointerup', 'click', 'dblclick'].forEach(t => v.addEventListener(t, e => e.stopPropagation())); stage.appendChild(v); fit(); tags(); renderBar(); return; }
      img.style.display = ''; const u = await photoUrl(p, 'full'); img.onload = () => { fit(); tags(); }; img.src = u; if (img.complete && img.naturalWidth) { fit(); tags(); }
      renderBar();
    }
    function tags() {
      stage.querySelectorAll('.tg').forEach(t => t.remove()); if (!showTags) return;
      for (const t of P().tags || []) { const m = ui.mem(t.m); if (!m) continue; const b = document.createElement('button'); b.className = 'tg'; b.style.left = t.x * 100 + '%'; b.style.top = t.y * 100 + '%'; b.style.transform = 'translate(-50%,0) scale(var(--is,1))'; b.style.transformOrigin = 'top center'; b.textContent = '@' + m.handle; b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('pointerup', e => e.stopPropagation()); b.onclick = e => { e.stopPropagation(); close(); ui.profile(m.id); }; stage.appendChild(b); }
    }
    const save = () => IC.data.put('photos', P());
    function renderBar() {
      const p = P(), al = ui.albumName(p.album), rc = Object.entries(p.reactions || {}).filter(([, v]) => v.length);
      bar.innerHTML = '<div class="cap">' + (p.caption ? ui.fmt(p.caption) : '<span class="mut">No caption</span>') + '</div>' +
        '<div class="xs mut" style="margin-bottom:6px"><span class="pname" data-uid="' + ui.esc(p.by) + '">' + ui.esc((ui.mem(p.by) || {}).name || '') + '</span>' + ' · ' + ui.esc(al) + ' · ' + ui.ago(p.at) + (rc.length ? ' · ' + rc.map(([k, v]) => k + ' ' + v.length).join('  ') : '') + '</div>' +
        '<div class="btns">' +
        '<button class="ib' + ((p.fav || []).includes(me.id) ? ' on' : '') + '" data-a="fav" aria-label="Favorite" title="Favorite">' + ((p.fav || []).includes(me.id) ? '♥' : '♡') + '</button>' +
        '<button class="ib' + (drawer === 'react' ? ' on' : '') + '" data-a="react" aria-label="React" title="React">☺</button>' +
        '<button class="ib' + (drawer === 'cm' ? ' on' : '') + '" data-a="cm" aria-label="Comments" title="Comments">💬<span class="xs">' + ((p.comments || []).length || '') + '</span></button>' +
        '<button class="ib' + (tagMode ? ' on' : '') + '" data-a="tag" aria-label="Tag people" title="Tag people">@</button>' +
        '<button class="ib' + (showTags ? ' on' : '') + '" data-a="eye" aria-label="Show tags" title="Show or hide tags">◉</button>' +
        '<button class="ib" data-a="cap" aria-label="Edit caption" title="Edit caption">✎</button>' +
        '<button class="ib' + (slide ? ' on' : '') + '" data-a="play" aria-label="Slideshow" title="Slideshow">' + (slide ? '❚❚' : '▶') + '</button>' +
        '<button class="ib" data-a="dl" aria-label="Download" title="Download">⤓</button>' +
        '<button class="ib" data-a="sh" aria-label="Share" title="Share">⤴</button>' +
        ((p.by === me.id || me.role === 'admin') && !p.src ? '<button class="ib" data-a="del" aria-label="Delete" title="Delete">🗑</button>' : '') +
        '</div>' + (drawer ? '<div class="drawer" id="dr"></div>' : '');
      bar.querySelectorAll('.cap .mention').forEach(a => a.onclick = () => { close(); ui.profile(a.dataset.m); });
      bar.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(b.dataset.a));
      const dr = bar.querySelector('#dr'); if (!dr) return;
      if (drawer === 'react') { dr.innerHTML = '<div class="row wrap">' + ['❤️', '🔥', '😂', '😮', '🫡', '🙏'].map(e => '<button class="re' + ((p.reactions[e] || []).includes(me.id) ? ' on' : '') + '" data-e="' + e + '">' + e + ' ' + ((p.reactions[e] || []).length || '') + '</button>').join('') + '</div>'; dr.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const a = p.reactions[b.dataset.e] = p.reactions[b.dataset.e] || []; const i = a.indexOf(me.id); i >= 0 ? a.splice(i, 1) : a.push(me.id); save(); renderBar(); }); }
      if (drawer === 'cm') { dr.innerHTML = (p.comments || []).map(c => '<div class="cm"><b class="pname" data-uid="' + ui.esc(c.by) + '">' + ui.esc((ui.mem(c.by) || {}).name || '?') + '</b> ' + ui.fmt(c.text) + ' <span class="xs mut">' + ui.ago(c.at) + '</span></div>').join('') + '<div class="send"><input type="text" id="ci" placeholder="Add a comment" aria-label="Comment"><button class="btn s" id="cs">Send</button></div>'; const go = () => { const v = dr.querySelector('#ci').value.trim(); if (!v) return; dr.querySelector('#ci').value = ''; (p.comments = p.comments || []).push({ id: IC.uid(), by: me.id, text: v, at: Date.now() }); save(); renderBar(); const c2 = document.querySelector('#ci'); if (c2) c2.focus(); }; dr.querySelector('#cs').onclick = go; dr.querySelector('#ci').onkeydown = e => { if (e.key === 'Enter') go(); }; dr.querySelectorAll('.mention').forEach(a => a.onclick = () => { close(); ui.profile(a.dataset.m); }); }
      if (drawer === 'tagpick') { dr.innerHTML = '<div class="xs mut" style="margin-bottom:6px">Who is this?</div><div class="tagpick">' + ui.members.filter(m => m.status === 'approved').map(m => '<button class="chip" data-m="' + m.id + '">@' + ui.esc(m.handle) + '</button>').join('') + '</div>' + ((p.tags || []).length ? '<div class="xs mut" style="margin:8px 0 4px">Tagged (tap to remove)</div><div class="tagpick">' + p.tags.map((t, i) => '<button class="chip on" data-r="' + i + '">@' + ui.esc((ui.mem(t.m) || {}).handle || '?') + ' ✕</button>').join('') + '</div>' : ''); dr.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (pending) { (p.tags = p.tags || []).push({ m: b.dataset.m, x: pending.x, y: pending.y }); pending = null; save(); tagMode = false; drawer = ''; renderBar(); tags(); } }); dr.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { p.tags.splice(+b.dataset.r, 1); save(); renderBar(); tags(); }); }
      if (drawer === 'cap') { dr.innerHTML = '<div class="send"><input type="text" id="cp" value="' + ui.esc(p.caption || '') + '" placeholder="Caption — use @handle to mention" aria-label="Caption"><button class="btn s" id="cps">Save</button></div><div class="row" style="margin-top:6px"><label for="am">Album</label><select id="am">' + ui.albums.map(a => '<option value="' + a.id + '"' + (a.id === p.album ? ' selected' : '') + '>' + ui.esc(a.name) + '</option>').join('') + '</select></div>'; dr.querySelector('#cps').onclick = () => { p.caption = dr.querySelector('#cp').value.trim().slice(0, 300); p.album = dr.querySelector('#am').value; drawer = ''; save(); renderBar(); }; }
    }
    let pending = null;
    async function act(a) {
      const p = P();
      if (a === 'fav') { p.fav = p.fav || []; const i = p.fav.indexOf(me.id); i >= 0 ? p.fav.splice(i, 1) : p.fav.push(me.id); save(); renderBar(); }
      else if (a === 'react' || a === 'cm' || a === 'cap') { drawer = drawer === a ? '' : a; renderBar(); }
      else if (a === 'tag') { tagMode = !tagMode; drawer = tagMode ? 'tagpick' : ''; pending = null; renderBar(); if (tagMode) ui.toast('Tap the photo where the person is'); }
      else if (a === 'eye') { showTags = !showTags; tags(); renderBar(); }
      else if (a === 'play') { if (slide) { clearInterval(slide); slide = null; } else { slide = setInterval(() => { idx = (idx + 1) % list.length; load(); }, 4000); } renderBar(); }
      else if (a === 'dl' || a === 'sh') {
        const isVid = p.kind === 'video';
        const u = await photoUrl(p, 'full'); const blob = await (await fetch(u)).blob(); const name = 'inner-circle-' + p.id + (isVid ? '.mp4' : '.jpg');
        if (a === 'sh') { try { const f = new File([blob], name, { type: blob.type || (isVid ? 'video/mp4' : 'image/jpeg') }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'The Inner Circle', text: p.caption || '' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } ui.toast('Sharing not supported here — downloading instead'); }
        const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = name; document.body.appendChild(l); l.click(); l.remove();
      }
      else if (a === 'del') { if (!confirm('Delete this ' + (p.kind === 'video' ? 'video' : 'photo') + '?')) return; await IC.data.remove('photos', p.id); if (p.blob) { IC.data.delBlob(p.blob); IC.data.delBlob(p.thumb); } list.splice(idx, 1); if (!list.length) return close(); idx = Math.min(idx, list.length - 1); load(); }
    }
    function go(d) { if (list.length < 2) return; idx = (idx + d + list.length) % list.length; load(); }
    el.querySelector('.nav.p').onclick = e => { e.stopPropagation(); go(-1); };
    el.querySelector('.nav.n').onclick = e => { e.stopPropagation(); go(1); };
    ['pointerdown', 'pointerup'].forEach(t => el.querySelectorAll('.nav').forEach(b => b.addEventListener(t, e => e.stopPropagation())));
    // gestures
    const pts = new Map(); let pin = null, start = null, lastTap = null, tapT = null;
    const rel = e => { const r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    wrap.addEventListener('pointerdown', e => { wrap.setPointerCapture(e.pointerId); pts.set(e.pointerId, rel(e)); if (slide) { clearInterval(slide); slide = null; renderBar(); } if (pts.size === 1) start = { ...rel(e), t: Date.now(), tx, ty, moved: 0 }; if (pts.size === 2) { const [a, b] = [...pts.values()]; pin = { d: Math.hypot(a.x - b.x, a.y - b.y), s }; start.moved = 99; } });
    wrap.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; const n = rel(e); pts.set(e.pointerId, n);
      if (pts.size === 2 && pin) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, pin.s * d / pin.d); }
      else if (pts.size === 1 && start) { const dx = n.x - start.x, dy = n.y - start.y; start.moved = Math.max(start.moved, Math.abs(dx) + Math.abs(dy)); if (s > 1.01 || fh > ch) { tx = start.tx + dx; ty = start.ty + dy; apply(); } }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; const n = rel(e); pts.delete(e.pointerId); if (pts.size < 2) pin = null;
      if (pts.size || !start) return;
      const dx = n.x - start.x, dt = Date.now() - start.t;
      if (start.moved > 60 && s <= 1.01 && Math.abs(dx) > 60 && fh <= ch) { go(dx < 0 ? 1 : -1); start = null; return; }
      if (start.moved < 10 && dt < 350) {
        if (lastTap && Date.now() - lastTap.t < 320 && Math.hypot(n.x - lastTap.x, n.y - lastTap.y) < 40) { clearTimeout(tapT); lastTap = null; if (s > 1.01) { s = 1; tx = 0; ty = fh > ch ? (fh - ch) / 2 : 0; apply(); } else zoomAt(n.x, n.y, 2.5); }
        else { lastTap = { ...n, t: Date.now() }; tapT = setTimeout(() => { lastTap = null; single(n); }, 320); }
      }
      start = null;
    };
    function single(n) {
      if (tagMode) { const r = stage.getBoundingClientRect(), w = wrap.getBoundingClientRect(); const x = (n.x + w.left - r.left) / r.width, y = (n.y + w.top - r.top) / r.height; if (x < 0 || x > 1 || y < 0 || y > 1) return; pending = { x, y }; ui.toast('Now pick who it is below'); return; }
      if (s <= 1.01) close();
    }
    wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
    wrap.addEventListener('wheel', e => { e.preventDefault(); const n = rel(e); zoomAt(n.x, n.y, s * (e.deltaY < 0 ? 1.15 : 0.87)); }, { passive: false });
    const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); };
    addEventListener('keydown', key);
    const ro = new ResizeObserver(() => fit(true)); ro.observe(wrap);
    function close() { if (slide) clearInterval(slide); removeEventListener('keydown', key); ro.disconnect(); el.remove(); onClose && onClose(); }
    el.querySelector('.x').onclick = close;
    load();
    return { close };
  }


  // Place people tags on a draft feed photo (before posting). tags is mutated in place.
  function tagPlacer(src, tags, onDone) {
    const ui = IC.ui;
    let pending = null;
    ui.modal('<h2>Tag people in this photo</h2><div class="xs mut" style="margin-bottom:8px">Tap the photo where the person is, then pick who it is below.</div><div class="tplace"><img alt="Photo to tag"></div><div id="tp" style="margin-top:10px"></div><div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn s" id="td">Done</button></div>', (md, close) => {
      const box = md.querySelector('.tplace'), im = box.querySelector('img'), tp = md.querySelector('#tp');
      im.src = src;
      const drawTags = () => { box.querySelectorAll('.tg').forEach(t => t.remove()); tags.forEach(t => { const m = ui.mem(t.m); const b = document.createElement('span'); b.className = 'tg'; b.style.left = (t.x * 100) + '%'; b.style.top = (t.y * 100) + '%'; b.textContent = '@' + (m ? m.handle : '?'); box.appendChild(b); }); };
      drawTags();
      const pick = () => {
        tp.innerHTML = (pending ? '<div class="xs mut" style="margin-bottom:6px">Who is this?</div><div class="tagpick">' + ui.members.filter(m => m.status === 'approved').map(m => '<button class="chip" data-m="' + m.id + '">@' + ui.esc(m.handle) + '</button>').join('') + '</div>' : '') +
          (tags.length ? '<div class="xs mut" style="margin:8px 0 4px">Tagged (tap to remove)</div><div class="tagpick">' + tags.map((t, i) => '<button class="chip on" data-r="' + i + '">@' + ui.esc((ui.mem(t.m) || {}).handle || '?') + ' ✕</button>').join('') + '</div>' : '');
        tp.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (pending) { tags.push({ m: b.dataset.m, x: pending.x, y: pending.y }); pending = null; drawTags(); pick(); } });
        tp.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { tags.splice(+b.dataset.r, 1); drawTags(); pick(); });
      };
      pick();
      let down = null;
      box.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
      box.addEventListener('pointerup', e => {
        if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) { down = null; return; } down = null;
        const r = im.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        if (x < 0 || x > 1 || y < 0 || y > 1) return; pending = { x, y }; pick();
      });
      md.querySelector('#td').onclick = () => { close(); onDone && onDone(); };
    });
  }
  window.IC = window.IC || {};
  IC.photos = { view, viewer, addFiles, photoUrl, compress, tagPlacer, st };
  IC.wall = id => { st.wallNext = id; IC.go('photos'); };
})();
