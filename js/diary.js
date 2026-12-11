// Diary / Journal. Data model is backend-ready: each entry has owner, visibility ('private' | 'chosen' | 'all'),
// sharedWith[], status ('draft' | 'published'). A real backend must enforce canRead() server-side (e.g. Supabase row-level security).
(function () {
  const MOODS = ['😊 Happy', '😌 Calm', '🙏 Grateful', '💪 Motivated', '🤔 Thoughtful', '😴 Tired', '😢 Sad', '😤 Fired up', '🎉 Celebrating'];
  const VIS = { private: '🔒 Private', chosen: '👥 Chosen', all: '🌐 All members' };
  const canRead = (e, me) => e.owner === me.id || (e.status === 'published' && (e.visibility === 'all' || (e.visibility === 'chosen' && (e.sharedWith || []).includes(me.id))));
  const st = { scope: 'mine', q: '', day: '', month: null, editId: null };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  function sanitize(html) {
    const ok = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, H2: 1, H3: 1, P: 1, BR: 1, UL: 1, OL: 1, LI: 1, BLOCKQUOTE: 1, A: 1, DIV: 1, SPAN: 1 };
    const doc = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html');
    const walk = n => { [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) return; if (c.nodeType !== 1) { c.remove(); return; }
      if (!ok[c.tagName]) { if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|MATH|TEMPLATE|NOSCRIPT)$/.test(c.tagName)) { c.remove(); return; } walk(c); c.replaceWith(...c.childNodes); return; }
      const href = c.getAttribute('href'); [...c.attributes].forEach(a => c.removeAttribute(a.name));
      if (c.tagName === 'A') { if (href && /^(https?:|mailto:)/i.test(href.trim())) { c.setAttribute('href', href.trim()); c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener noreferrer'); } }
      walk(c); }); };
    const root = doc.body.firstChild; walk(root); return root.innerHTML.slice(0, 100000);
  }
  const text = html => { const d = document.createElement('div'); d.innerHTML = String(html || '').replace(/<\/(p|div|li|h2|h3|blockquote)>|<br\s*\/?>/gi, ' '); return d.textContent || ''; };
  function toMd(html) {
    const d = document.createElement('div'); d.innerHTML = html;
    const md = n => [...n.childNodes].map(c => { if (c.nodeType === 3) return c.textContent; const t = c.tagName, i = md(c);
      return t === 'B' || t === 'STRONG' ? '**' + i + '**' : t === 'I' || t === 'EM' ? '*' + i + '*' : t === 'H2' ? '\n## ' + i + '\n' : t === 'H3' ? '\n### ' + i + '\n' : t === 'LI' ? '\n- ' + i : t === 'BLOCKQUOTE' ? '\n> ' + i + '\n' : t === 'A' ? '[' + i + '](' + c.getAttribute('href') + ')' : t === 'BR' ? '\n' : (t === 'P' || t === 'DIV') ? '\n' + i + '\n' : i; }).join('');
    return md(d).replace(/\n{3,}/g, '\n\n').trim();
  }
  async function all() { return IC.data.list('diary'); }
  async function seedIfNeeded() {
    if (IC.data.mode !== 'demo') return;
    if (localStorage.getItem('ic.v1.diarySeeded')) return; localStorage.setItem('ic.v1.diarySeeded', '1');
    const t = Date.now(), H = 3600e3, d = n => { const x = new Date(t - n * 86400e3); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    const mk = (o) => Object.assign({ id: 'd-' + IC.uid(), sharedWith: [], status: 'published', pinned: false, media: [], reactions: {}, comments: [], createdAt: t, updatedAt: t }, o);
    for (const e of [
      mk({ owner: 'fred', title: 'Why I built this place', html: '<p>A quiet corner for the people who matter. <b>No algorithms, no ads.</b></p><ul><li>Family first</li><li>Friends who show up</li></ul>', mood: '🙏 Grateful', tags: ['circle', 'family'], date: d(0), visibility: 'private', pinned: true }),
      mk({ owner: 'nova', title: 'Meteor night notes', html: '<p>Counted <b>41 meteors</b> before the clouds rolled in. Bringing the big scope next time.</p><blockquote>Look up more.</blockquote>', mood: '😊 Happy', tags: ['stars'], date: d(2), visibility: 'chosen', sharedWith: ['fred', 'ghost'], reactions: { '🔥': ['ghost'] } }),
      mk({ owner: 'echo', title: 'Route planning', html: '<h3>Day 1</h3><p>Desert loop, sunrise start. @viper is driving the first leg.</p>', mood: '💪 Motivated', tags: ['roadtrip'], date: d(5), visibility: 'all', comments: [{ id: IC.uid(), by: 'sparrow', text: 'Pack extra water!', at: t - 20 * H }] })
    ]) await IC.data.put('diary', e);
  }

  async function view(main) {
    const ui = IC.ui, me = ui.me; await seedIfNeeded();
    const entries = (await all()).filter(e => canRead(e, me));
    let list = entries.filter(e => !st.owner || e.owner === st.owner).filter(e => st.scope === 'mine' ? e.owner === me.id : st.scope === 'shared' ? e.owner !== me.id && e.visibility === 'chosen' : e.owner !== me.id && e.visibility === 'all');
    const q = st.q.trim().toLowerCase();
    if (q) list = list.filter(e => (e.title + ' ' + text(e.html) + ' ' + (e.tags || []).join(' ') + ' ' + (e.mood || '')).toLowerCase().includes(q));
    const forCal = list.slice();
    if (st.day) list = list.filter(e => e.date === st.day);
    list.sort((a, b) => (b.pinned - a.pinned) || b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt);
    const m0 = st.month || today().slice(0, 7); st.month = m0;
    const [Y, M] = m0.split('-').map(Number); const first = new Date(Y, M - 1, 1).getDay(), days = new Date(Y, M, 0).getDate();
    const has = new Set(forCal.map(e => e.date));
    let cal = '<div class="cal"><div class="row"><button class="ib" id="pm" aria-label="Previous month">‹</button><b style="flex:1;text-align:center">' + new Date(Y, M - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' }) + '</b><button class="ib" id="nm" aria-label="Next month">›</button></div><div class="cg">' + ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => '<span class="mut xs">' + x + '</span>').join('') + '<span></span>'.repeat(first);
    for (let i = 1; i <= days; i++) { const ds = m0 + '-' + String(i).padStart(2, '0'); cal += '<button class="cd' + (has.has(ds) ? ' has' : '') + (st.day === ds ? ' on' : '') + (ds === today() ? ' td' : '') + '" data-d="' + ds + '" aria-label="' + ds + '">' + i + '</button>'; }
    cal += '</div>' + (st.day ? '<button class="btn g s" id="cdx" style="margin-top:6px">Show all days</button>' : '') + '</div>';
    const JN = IC.jname(), jn = JN.toLowerCase();
    main.innerHTML = '<div class="view"><div class="row"><h1 style="flex:1">' + JN + '</h1><button class="btn g s" id="ex">Export</button><button class="btn s" id="nw">+ New entry</button></div>' +
      (IC.data.mode === 'demo' ? '<div class="demo" style="margin:4px 0 10px">Demo mode: entry privacy is enforced only in this browser. Real per-entry privacy needs the backend\'s access rules (row-level security).</div>' : '<div class="xs mut" style="margin:4px 0 10px">🔒 Who can read each entry is enforced by the server.</div>') +
      '<div class="row wrap" style="margin-bottom:8px">' + [['mine', 'My ' + jn], ['shared', 'Shared with me'], ['all', 'All members']].map(s => '<button class="chip' + (st.scope === s[0] ? ' on' : '') + '" data-s="' + s[0] + '">' + s[1] + '</button>').join('') + '</div>' +
      '<div class="dgrid"><div><input type="search" id="dq" placeholder="Search entries, tags, moods" aria-label="Search ' + jn + '" value="' + ui.esc(st.q) + '"><div class="card" style="margin-top:8px">' + cal + '</div></div><div>' +
      (list.length ? list.map(e => { const o = ui.mem(e.owner) || { name: '?' }; return '<article class="card dent" data-id="' + e.id + '" tabindex="0"><div class="row xs mut">' + (e.pinned ? '<span style="color:var(--acc)">📌 Pinned</span>' : '') + '<span>' + e.date + '</span>' + (e.owner !== me.id ? '<span>· ' + ui.esc(o.name) + '</span>' : '') + '<span class="sp"></span><span class="vis">' + VIS[e.visibility] + (e.visibility === 'chosen' ? ' (' + (e.sharedWith || []).length + ')' : '') + '</span>' + (e.status === 'draft' ? '<span class="pill">DRAFT</span>' : '') + '</div><h3 style="margin:6px 0 4px">' + ui.esc(e.title || 'Untitled') + '</h3><div class="sm mut clamp">' + ui.esc(text(e.html).slice(0, 220)) + '</div><div class="row wrap xs" style="margin-top:6px">' + (e.mood ? '<span>' + ui.esc(e.mood) + '</span>' : '') + (e.tags || []).map(t => '<span class="chip" style="padding:2px 8px">#' + ui.esc(t) + '</span>').join('') + ((e.media || []).length ? '<span class="mut">📎 ' + e.media.length + '</span>' : '') + '</div></article>'; }).join('')
        : '<div class="card mut">' + (st.scope === 'mine' ? 'No entries yet. Tap + New entry to start your ' + jn + '.' : 'Nothing shared here yet.') + '</div>') +
      '</div></div>' + ui.footer() + '</div>';
    const $ = s => main.querySelector(s);
    main.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { st.scope = b.dataset.s; st.day = ''; view(main); });
    main.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { st.day = st.day === b.dataset.d ? '' : b.dataset.d; view(main); });
    if ($('#cdx')) $('#cdx').onclick = () => { st.day = ''; view(main); };
    const shift = k => { const d = new Date(Y, M - 1 + k, 1); st.month = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); view(main); };
    $('#pm').onclick = () => shift(-1); $('#nm').onclick = () => shift(1);
    let qt; $('#dq').oninput = e => { clearTimeout(qt); qt = setTimeout(() => { st.q = e.target.value; view(main).then(() => { const i = main.querySelector('#dq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 300); };
    $('#nw').onclick = () => { st.editId = null; IC.go('diaryedit'); };
    $('#ex').onclick = () => exportMenu(entries.filter(e => e.owner === me.id));
    main.querySelectorAll('.dent').forEach(el => { const open = () => read(entries.find(e => e.id === el.dataset.id), () => view(main)); el.onclick = open; el.onkeydown = e => { if (e.key === 'Enter') open(); }; });
  }

  async function read(e, done) {
    const ui = IC.ui, me = ui.me, own = e.owner === me.id, o = ui.mem(e.owner) || { name: '?' };
    const social = e.visibility !== 'private' && e.status === 'published';
    ui.modal('<div class="xs mut" style="padding-right:40px">' + e.date + ' · ' + ui.esc(o.name) + ' · ' + VIS[e.visibility] + (e.visibility === 'chosen' ? ': ' + (e.sharedWith || []).map(id => '@' + ui.esc((ui.mem(id) || {}).handle || '?')).join(', ') : '') + (e.status === 'draft' ? ' · DRAFT' : '') + '</div><h2 style="margin-top:6px">' + ui.esc(e.title || 'Untitled') + '</h2>' + (e.mood ? '<div class="sm">' + ui.esc(e.mood) + '</div>' : '') +
      '<div class="rich">' + sanitize(e.html) + '</div><div id="dm" class="dmedia"></div>' +
      ((e.tags || []).length ? '<div class="row wrap xs">' + e.tags.map(t => '<span class="chip" style="padding:2px 8px">#' + ui.esc(t) + '</span>').join('') + '</div>' : '') +
      (social ? '<div class="acts">' + ['❤️', '🔥', '🙏', '🫡'].map(x => '<button class="re' + ((e.reactions[x] || []).includes(me.id) ? ' on' : '') + '" data-e="' + x + '">' + x + ' ' + ((e.reactions[x] || []).length || '') + '</button>').join('') + '</div><div id="dc"></div>' : '<div class="xs mut" style="margin-top:10px">Private entry — comments and reactions are off.</div>') +
      (own ? '<div class="row wrap" style="margin-top:12px"><button class="btn g s" id="ed">Edit</button><button class="btn g s" id="pn">' + (e.pinned ? 'Unpin' : 'Pin') + '</button><button class="btn g s" id="dl">Delete</button></div>' : ''), async (md, close) => {
        const dm = md.querySelector('#dm');
        for (const m of e.media || []) { const b = await IC.data.getBlob(m.blob); if (!b) continue; const u = URL.createObjectURL(b); const el = document.createElement(m.type === 'video' ? 'video' : 'img'); el.src = u; if (m.type === 'video') { el.controls = true; el.playsInline = true; } else { el.alt = 'Diary photo'; el.onclick = () => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.click(); }; } dm.appendChild(el); }
        const save = () => IC.data.put('diary', e);
        md.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const a = e.reactions[b.dataset.e] = e.reactions[b.dataset.e] || []; const i = a.indexOf(me.id); i >= 0 ? a.splice(i, 1) : a.push(me.id); save(); b.classList.toggle('on', i < 0); b.textContent = b.dataset.e + ' ' + (a.length || ''); });
        const dc = md.querySelector('#dc');
        const rc = f => { dc.innerHTML = (e.comments || []).map(c => '<div class="cm"><b class="pname" data-uid="' + ui.esc(c.by) + '">' + ui.esc((ui.mem(c.by) || {}).name || '?') + '</b> ' + ui.fmt(c.text) + ' <span class="xs mut">' + ui.ago(c.at) + '</span></div>').join('') + '<div class="send"><input type="text" placeholder="Comment" aria-label="Comment"><button class="btn s">Send</button></div>'; const i = dc.querySelector('input'); if (f) i.focus(); const s = () => { const tv = i.value.trim(); if (!tv) return; i.value = ''; (e.comments = e.comments || []).push({ id: IC.uid(), by: me.id, text: tv, at: Date.now() }); save(); rc(true); }; dc.querySelector('button').onclick = s; i.onkeydown = k => { if (k.key === 'Enter') s(); }; };
        if (dc) rc();
        if (own) {
          md.querySelector('#ed').onclick = () => { close(); st.editId = e.id; IC.go('diaryedit'); };
          md.querySelector('#pn').onclick = async () => { e.pinned = !e.pinned; await save(); close(); done(); };
          md.querySelector('#dl').onclick = async () => { if (!confirm('Delete this entry?')) return; (e.media || []).forEach(m => IC.data.delBlob(m.blob)); await IC.data.remove('diary', e.id); close(); done(); };
        }
      });
  }

  function exportMenu(mine) {
    const ui = IC.ui;
    ui.modal('<h2>Export my ' + IC.jname().toLowerCase() + '</h2><p class="sm mut">' + mine.length + ' entries. Photos and videos stay on this device and are not included in JSON/Markdown.</p><div class="col"><button class="btn g" id="xj">Download JSON</button><button class="btn g" id="xm">Download Markdown</button><button class="btn g" id="xp">Print / Save as PDF</button></div>', (md) => {
      const dl = (name, data, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
      const srt = mine.slice().sort((a, b) => a.date.localeCompare(b.date));
      md.querySelector('#xj').onclick = () => dl('inner-circle-journal.json', JSON.stringify(srt.map(e => ({ date: e.date, title: e.title, mood: e.mood, tags: e.tags, visibility: e.visibility, status: e.status, html: e.html })), null, 2), 'application/json');
      md.querySelector('#xm').onclick = () => dl('inner-circle-journal.md', '# My ' + IC.jname() + ' — The Inner Circle\n\n' + srt.map(e => '## ' + (e.title || 'Untitled') + '\n*' + e.date + (e.mood ? ' · ' + e.mood : '') + (e.tags && e.tags.length ? ' · #' + e.tags.join(' #') : '') + '*\n\n' + toMd(e.html)).join('\n\n---\n\n'), 'text/markdown');
      md.querySelector('#xp').onclick = () => { const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; document.body.appendChild(f); const d = f.contentDocument; d.open(); d.write('<!doctype html><title>My ' + IC.jname() + '</title><style>body{font:14px Georgia,serif;margin:30px;color:#111}h2{margin:24px 0 4px}.m{color:#555;font-size:12px}</style><h1>My ' + IC.jname() + '</h1>' + srt.map(e => '<h2>' + ui.esc(e.title || 'Untitled') + '</h2><div class="m">' + e.date + ' ' + ui.esc(e.mood || '') + '</div>' + sanitize(e.html)).join('<hr>') + '<p class="m">© 2026 FRED. All Rights Reserved.</p>'); d.close(); setTimeout(() => { f.contentWindow.print(); setTimeout(() => f.remove(), 1000); }, 300); };
    });
  }

  async function edit(main) {
    const ui = IC.ui, me = ui.me;
    let e = st.editId && (await all()).find(x => x.id === st.editId && x.owner === me.id);
    const isNew = !e;
    e = e ? JSON.parse(JSON.stringify(e)) : { id: 'd-' + IC.uid(), owner: me.id, title: '', html: '', mood: '', tags: [], date: today(), visibility: 'private', sharedWith: [], status: 'draft', pinned: false, media: [], reactions: {}, comments: [], createdAt: Date.now(), updatedAt: Date.now() };
    const others = ui.members.filter(m => m.status === 'approved' && m.id !== me.id);
    main.innerHTML = '<div class="view ded"><button class="x" id="cx" aria-label="Close">✕</button><div class="row" style="padding-right:44px"><h1 style="flex:1">' + (isNew ? 'New entry' : 'Edit entry') + '</h1><span class="xs mut" id="as" aria-live="polite"></span></div><div class="card col">' +
      '<input type="text" id="tt" placeholder="Title" aria-label="Title" maxlength="120" value="' + ui.esc(e.title) + '">' +
      '<div class="row wrap"><div style="flex:1;min-width:140px"><label for="dt">Date</label><input type="date" id="dt" value="' + e.date + '" style="width:100%;min-height:42px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:8px 10px;color:var(--txt);color-scheme:dark"></div><div style="flex:1;min-width:140px"><label for="mo">Mood</label><select id="mo"><option value="">—</option>' + MOODS.map(m => '<option' + (m === e.mood ? ' selected' : '') + '>' + m + '</option>').join('') + '</select></div></div>' +
      '<div class="tbar" role="toolbar" aria-label="Formatting">' + [['bold', '<b>B</b>', 'Bold'], ['italic', '<i>I</i>', 'Italic'], ['underline', '<u>U</u>', 'Underline'], ['h2', 'H', 'Heading'], ['insertUnorderedList', '•', 'Bullet list'], ['insertOrderedList', '1.', 'Numbered list'], ['blockquote', '❝', 'Quote'], ['link', '🔗', 'Link'], ['removeFormat', '⌫', 'Clear formatting']].map(b => '<button class="ib" data-c="' + b[0] + '" aria-label="' + b[2] + '" title="' + b[2] + '">' + b[1] + '</button>').join('') + '</div>' +
      '<div id="ed" class="rich editor" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Entry text" data-ph="Write your entry…">' + sanitize(e.html) + '</div>' +
      '<div class="row wrap"><button class="btn g s" id="am">+ Photos / videos</button><input type="file" id="af" accept="image/*,video/*" multiple hidden><span class="xs mut" id="mc"></span></div><div id="mp" class="dmedia"></div>' +
      '<label for="tg">Tags (comma separated)</label><input type="text" id="tg" value="' + ui.esc((e.tags || []).join(', ')) + '" placeholder="family, travel">' +
      '<div class="sec" style="margin-top:6px">Who can read this</div><div class="row wrap" id="vs">' + Object.entries(VIS).map(([k, v]) => '<button class="chip' + (e.visibility === k ? ' on' : '') + '" data-v="' + k + '">' + v + '</button>').join('') + '</div>' +
      '<div id="sw" class="tagpick"' + (e.visibility === 'chosen' ? '' : ' hidden') + '>' + others.map(m => '<button class="chip' + (e.sharedWith.includes(m.id) ? ' on' : '') + '" data-m="' + m.id + '">@' + ui.esc(m.handle) + '</button>').join('') + '</div>' +
      (IC.data.mode === 'demo' ? '<div class="xs mut">Demo: privacy is enforced only in this browser until the backend is connected.</div>' : '<div class="xs mut">Enforced by the server: only the people you choose can open this entry.</div>') + '</div>' +
      '<div class="row"><span class="sp"></span><button class="btn g" id="sd">Save draft</button><button class="btn" id="pub">Publish</button></div>' + ui.footer() + '</div>';
    const $ = s => main.querySelector(s), ed = $('#ed');
    const F = { tt: $('#tt'), dt: $('#dt'), mo: $('#mo'), tg: $('#tg'), as: $('#as') };
    const collect = () => { e.title = F.tt.value.trim(); e.date = F.dt.value || today(); e.mood = F.mo.value; e.tags = F.tg.value.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean).slice(0, 12); e.html = sanitize(ed.innerHTML); e.updatedAt = Date.now(); };
    let dirty = false, timer;
    const autosave = async () => { if (!dirty) return; collect(); if (!e.title && !text(e.html).trim() && !e.media.length) return; await IC.data.put('diary', e); dirty = false; (F.as.textContent = 'Autosaved ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })); };
    const touch = () => { dirty = true; clearTimeout(timer); timer = setTimeout(autosave, 1500); };
    main.querySelectorAll('input,select').forEach(i => i.addEventListener('input', touch)); ed.addEventListener('input', touch);
    ed.addEventListener('paste', ev => { ev.preventDefault(); const t = (ev.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, t); });
    main.querySelectorAll('.tbar [data-c]').forEach(b => { b.onmousedown = ev => ev.preventDefault(); b.onclick = async () => { ed.focus(); const c = b.dataset.c; if (c === 'h2' || c === 'blockquote') document.execCommand('formatBlock', false, c); else if (c === 'link') { const sel = window.getSelection(); const r = sel.rangeCount ? sel.getRangeAt(0) : null; const u = prompt('Link (https://…)'); if (u && /^https?:\/\//i.test(u)) { if (r) { sel.removeAllRanges(); sel.addRange(r); } document.execCommand('createLink', false, u); } } else document.execCommand(c); touch(); }; });
    main.querySelectorAll('#vs [data-v]').forEach(b => b.onclick = () => { e.visibility = b.dataset.v; main.querySelectorAll('#vs .chip').forEach(x => x.classList.toggle('on', x === b)); $('#sw').hidden = e.visibility !== 'chosen'; touch(); });
    main.querySelectorAll('#sw [data-m]').forEach(b => b.onclick = () => { const i = e.sharedWith.indexOf(b.dataset.m); i >= 0 ? e.sharedWith.splice(i, 1) : e.sharedWith.push(b.dataset.m); b.classList.toggle('on'); touch(); });
    const showMedia = async () => { const mp = $('#mp'); mp.innerHTML = ''; for (const [k, m] of e.media.entries()) { const b = await IC.data.getBlob(m.blob); if (!b) continue; const w = document.createElement('div'); w.className = 'mi'; const el = document.createElement(m.type === 'video' ? 'video' : 'img'); el.src = URL.createObjectURL(b); if (m.type === 'video') el.muted = true; else el.alt = 'Attached photo'; const x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.setAttribute('aria-label', 'Remove'); x.onclick = () => { IC.data.delBlob(m.blob); e.media.splice(k, 1); touch(); showMedia(); }; w.append(el, x); mp.appendChild(w); } };
    $('#am').onclick = () => $('#af').click();
    $('#af').onchange = async ev => { for (const f of ev.target.files) { if (f.type.startsWith('image/')) { const c = await IC.photos.compress(f, 1600, 0.8); e.media.push({ type: 'image', blob: await IC.data.putBlob(c.blob, { diary: e.id }) }); } else if (f.type.startsWith('video/')) { if (f.size > IC.maxVideo) { ui.toast('Video over ' + Math.round(IC.maxVideo / 1e6) + ' MB skipped'); continue; } e.media.push({ type: 'video', blob: await IC.data.putBlob(f, { diary: e.id }) }); } } touch(); showMedia(); };
    showMedia();
    const finish = async status => { clearTimeout(timer); collect(); if (status === 'published' && e.visibility === 'chosen' && !e.sharedWith.length) return ui.toast('Pick at least one member to share with.'); if (!e.title && !text(e.html).trim() && !e.media.length) return ui.toast('Write something first.'); e.status = status; await IC.data.put('diary', e); ui.toast(status === 'draft' ? 'Draft saved' : 'Published'); IC.go('diary'); };
    $('#sd').onclick = () => finish('draft'); $('#pub').onclick = () => finish('published');
    $('#cx').onclick = async () => { clearTimeout(timer); await autosave(); IC.go('diary'); };
  }

  window.IC = window.IC || {};
  IC.diary = { view, edit, sanitize, canRead, st, all };
})();
