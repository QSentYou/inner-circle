// The Inner Circle 0.4.6: profiles from every name and avatar, clear voice recording with preview, press-and-hold labels,
// Squadmates (ranked, MySpace Top Friends style) with squad effects, conversation scene in DMs, in-app Back + exit prompt.
(function () {
  const D = IC.data, V = IC.V, esc = s => IC.ui.esc(s), snd = e => IC.sound && IC.sound.play(e);
  const SB = D.mode === 'supabase', sb = () => D.client(), meId = () => IC.ui.me && IC.ui.me.id;
  const LS = 'ic.v1.x46.', load = (k, d) => { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, save = (k, v) => localStorage.setItem(LS + k, JSON.stringify(v));
  const fmtT = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const ICO = { play: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>', pause: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>' };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('visibilitychange', () => document.body.classList.toggle('icHid', document.hidden));

  // ---------------- voice notes: player that works with webm/mp4 (duration fix) ----------------
  let playing = null;
  function vnote(m) { const d = (m.meta || {}).dur; return '<div class="vn" data-vm="' + esc(m.media || '') + '" data-dur="' + (+d || '') + '"><button class="vnp" aria-label="Play voice note">' + ICO.play + '</button><div class="vnbar"><i></i></div><span class="vnt xs">' + (d ? fmtT(d) : '0:00') + '</span></div>'; }
  function fixDur(a) { return new Promise(res => { if (isFinite(a.duration) && a.duration > 0) return res(a.duration); const t = () => { a.removeEventListener('timeupdate', t); const d = a.duration; a.currentTime = 0; res(isFinite(d) ? d : 0); }; a.addEventListener('timeupdate', t); try { a.currentTime = 1e7; } catch (e) { res(0); } }); }
  function player(el, getUrl) {
    if (el._w) return; el._w = 1; let a = null, dur = +el.dataset.dur || 0; const btn = el.querySelector('.vnp'), bar = el.querySelector('.vnbar i'), t = el.querySelector('.vnt');
    el.addEventListener('click', e => e.stopPropagation());
    const setup = async () => {
      if (a) return a; const u = await getUrl(); if (!u) { ui().toast('This voice note is not available.'); return null; }
      a = new Audio(); a.preload = 'metadata'; a.src = u;
      await new Promise(r => { a.onloadedmetadata = r; a.onerror = r; setTimeout(r, 4000); });
      if (a.error) { ui().toast('This voice note could not be played on this device.'); a = null; return null; }
      const d = await fixDur(a); if (d) dur = d; t.textContent = fmtT(dur);
      a.ontimeupdate = () => { if (dur) bar.style.width = Math.min(100, a.currentTime / dur * 100) + '%'; t.textContent = fmtT(a.paused && !a.currentTime ? dur : a.currentTime); };
      a.onended = () => { btn.innerHTML = ICO.play; el.classList.remove('on'); bar.style.width = '0'; t.textContent = fmtT(dur); };
      a.onpause = () => { btn.innerHTML = ICO.play; el.classList.remove('on'); };
      a.onplay = () => { btn.innerHTML = ICO.pause; el.classList.add('on'); };
      return a;
    };
    btn.onclick = async e => { e.stopPropagation(); const x = await setup(); if (!x) return; if (x.paused) { if (playing && playing !== x) playing.pause(); playing = x; x.play().catch(er => ui().toast('Could not play: ' + er.message)); } else x.pause(); };
    if (!dur) setup().catch(() => { });
  }
  function wireNotes(ms) {
    ms.querySelectorAll('.vn[data-vm]').forEach(el => player(el, () => IC.x40.mediaUrl(el.dataset.vm)));
    if (!ms.querySelector('.foot')) ms.insertAdjacentHTML('beforeend', IC.ui.footer());
    scene.update && scene.update();
  }
  const ui = () => IC.ui;

  // ---------------- voice recorder: obvious state, preview, send or discard ----------------
  let REC = null;
  async function voice(main, peer, send) {
    const mic = main.querySelector('#dmv'), host = main.querySelector('.dmsend'); if (!mic || !host) return;
    if (REC && REC.rec) { REC.rec.state !== 'inactive' && REC.rec.stop(); return; }
    if (REC && REC.preview) return;
    if (!navigator.mediaDevices || !window.MediaRecorder) return ui().toast('Voice notes are not supported in this browser.');
    let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (er) { return ui().toast('Microphone permission is needed.'); }
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    const rec = type ? new MediaRecorder(s, { mimeType: type }) : new MediaRecorder(s), ch = [], t0 = Date.now();
    const pan = document.createElement('div'); pan.className = 'vrec'; pan.setAttribute('role', 'status');
    pan.innerHTML = '<span class="rdot" aria-hidden="true"></span><b>Recording…</b><span class="rt mono">0:00</span><span class="xs mut">max 1:00</span><span class="sp"></span><button class="btn s" id="vrs">Stop</button><button class="x sx" id="vrx" aria-label="Cancel recording">✕</button>';
    host.parentNode.insertBefore(pan, host); mic.classList.add('recing'); mic.setAttribute('aria-label', 'Stop recording');
    REC = { rec, pan, cancel: false }; snd('tap');
    const tm = setInterval(() => { const q = pan.querySelector('.rt'); if (q) q.textContent = fmtT((Date.now() - t0) / 1000); }, 250);
    const auto = setTimeout(() => rec.state !== 'inactive' && rec.stop(), 60000);
    const end = () => { clearInterval(tm); clearTimeout(auto); s.getTracks().forEach(t => t.stop()); mic.classList.remove('recing'); mic.setAttribute('aria-label', 'Record a voice note'); };
    rec.ondataavailable = e => e.data && e.data.size && ch.push(e.data);
    rec.onstop = () => {
      end(); const dur = Math.round((Date.now() - t0) / 100) / 10, cancel = REC && REC.cancel;
      if (cancel) { pan.remove(); REC = null; return; }
      const blob = new Blob(ch, { type: (rec.mimeType || type || 'audio/webm').split(';')[0] });
      if (blob.size < 600 || dur < .4) { pan.remove(); REC = null; return ui().toast('Too short. Hold on a little longer.'); }
      const url = URL.createObjectURL(blob); REC = { preview: true };
      pan.className = 'vrec pv'; pan.innerHTML = '<div class="vn" data-dur="' + dur + '"><button class="vnp" aria-label="Play preview">' + ICO.play + '</button><div class="vnbar"><i></i></div><span class="vnt xs">' + fmtT(dur) + '</span></div><span class="xs mut">Preview</span><span class="sp"></span><button class="btn g s" id="vrd">Discard</button><button class="btn s" id="vrok">Send</button>';
      player(pan.querySelector('.vn'), async () => url);
      const done = () => { URL.revokeObjectURL(url); pan.remove(); REC = null; };
      pan.querySelector('#vrd').onclick = () => { done(); ui().toast('Voice note discarded.'); };
      pan.querySelector('#vrok').onclick = async () => { const b = pan.querySelector('#vrok'); b.disabled = true; b.textContent = 'Sending…'; try { const p = await IC.x40.upload(peer, blob); await send({ kind: 'voice', media: p, meta: { dur } }); done(); } catch (er) { b.disabled = false; b.textContent = 'Send'; ui().toast(er.message); } };
    };
    pan.querySelector('#vrs').onclick = () => rec.state !== 'inactive' && rec.stop();
    pan.querySelector('#vrx').onclick = () => { REC.cancel = true; rec.state !== 'inactive' && rec.stop(); };
    rec.start(250);
  }

  // ---------------- Squadmates (ranked top friends) ----------------
  const SQ = IC.squad = {
    ok: null, rows: [],
    async ready() { if (!SB) return true; if (SQ.ok !== null) return SQ.ok; const r = await sb().from('squadmates').select('owner').limit(1); return (SQ.ok = !r.error); },
    async load() {
      if (SB) { if (!(await SQ.ready())) return (SQ.rows = []); const r = await sb().from('squadmates').select('owner,mate,rank').order('rank'); SQ.rows = r.error ? [] : r.data; }
      else { const all = load('squad', {}); SQ.rows = []; Object.entries(all).forEach(([o, ids]) => ids.forEach((m, i) => SQ.rows.push({ owner: o, mate: m, rank: i + 1 }))); }
      SQ.mates = new Set(SQ.rows.map(r => r.mate)); return SQ.rows;
    },
    of(owner) { return SQ.rows.filter(r => r.owner === owner).sort((a, b) => a.rank - b.rank).map(r => r.mate).filter(id => IC.ui.mem(id)); },
    async save(ids) {
      ids = ids.slice(0, 8);
      if (SB) { if (!(await SQ.ready())) throw new Error('Squadmates switch on after the 0.4.6 database update.'); const r = await sb().rpc('squad_save', { p_mates: ids }); if (r.error) throw new Error(r.error.message); }
      else { const all = load('squad', {}); all[meId()] = ids; save('squad', all); }
      await SQ.load();
    },
    async canSee(owner) { if (owner === meId() || IC.ui.me.role === 'admin') return true; if (SB) return true; /* server RLS decides */ const ls = await D.links(); return ls.some(l => l.includes(owner) && l.includes(meId())); },
    isMate: id => !!(SQ.mates && SQ.mates.has(id))
  };
  SQ.mates = new Set();
  async function squadSection(md, id) {
    if (!md || md.querySelector('.sqsec')) return;
    const ready = await SQ.ready().catch(() => false), self = id === meId();
    if (!ready) { if (self) md.insertAdjacentHTML('beforeend', '<div class="sqsec"><div class="sec">Squadmates</div><div class="xs mut">Squadmates switch on after the next database update.</div></div>'); return; }
    await SQ.load().catch(() => { }); if (!(await SQ.canSee(id))) return;
    if (SQ.isMate(id)) badge(md, id);
    const ids = SQ.of(id); if (!ids.length && !self) return;
    const h = '<div class="sqsec"><div class="row"><div class="sec" style="flex:1">' + (self ? 'My Squadmates' : 'Squadmates') + '</div>' + (self ? '<button class="btn g s" id="sqe">Edit</button>' : '') + '</div>' +
      (ids.length ? '<div class="sqgrid">' + ids.map((m, i) => { const u = IC.ui.mem(m); return '<button class="sqt' + (i === 0 ? ' top' : '') + '" data-sqp="' + esc(m) + '" aria-label="Open profile: ' + esc(u.name) + '"><span class="sqr">' + (i + 1) + '</span>' + IC.ui.av(u, 'l') + '<span class="xs ell">' + esc(u.name) + '</span></button>'; }).join('') + '</div>' : '<div class="xs mut">Pick and rank up to 8 of your ' + IC.fw().p + '. They show here and get squad perks.</div>') + '</div>';
    md.insertAdjacentHTML('beforeend', h);
    md.querySelectorAll('[data-sqp]').forEach(b => b.onclick = e => { e.stopPropagation(); IC.ui.profile(b.dataset.sqp); });
    const ed = md.querySelector('#sqe'); if (ed) ed.onclick = () => squadEditor();
  }
  function badge(md, id) {
    const hd = md.querySelector('h2'); if (!hd || md.querySelector('.sqbadge')) return;
    hd.insertAdjacentHTML('afterend', '<button class="sqbadge" aria-label="Squadmate. Tap three times for a surprise">★ Squadmate</button>');
    let n = 0, tt = 0; md.querySelector('.sqbadge').onclick = e => { e.stopPropagation(); n = Date.now() - tt < 900 ? n + 1 : 1; tt = Date.now(); if (n >= 3) { n = 0; treasure(e.currentTarget); } };
  }
  function treasure(el) {
    const r = el.getBoundingClientRect(), box = document.createElement('div'); box.className = 'tburst'; box.style.left = (r.left + r.width / 2) + 'px'; box.style.top = (r.top + r.height / 2) + 'px';
    if (!reduced()) for (let i = 0; i < 18; i++) { const c = document.createElement('i'); const a = (i / 18) * Math.PI * 2, d = 50 + (i % 3) * 22; c.style.setProperty('--dx', Math.cos(a) * d + 'px'); c.style.setProperty('--dy', Math.sin(a) * d - 30 + 'px'); c.className = i % 3 ? 'coin' : 'gem'; box.appendChild(c); }
    document.body.appendChild(box); setTimeout(() => box.remove(), 1400); snd('ok'); IC.ui.toast('Secret squad seal found! Gold name unlocked.'); save('egg', 1); document.body.classList.add('sqegg');
  }
  if (load('egg', 0)) document.body.classList.add('sqegg');
  async function squadEditor() {
    const me = meId(), ls = await D.links(); let ids = SQ.of(me).slice();
    const pool = () => IC.ui.members.filter(m => m.status === 'approved' && m.id !== me && ls.some(l => l.includes(me) && l.includes(m.id)) && !ids.includes(m.id));
    IC.ui.modal('<h2>My Squadmates</h2><p class="sm mut" style="margin-top:-4px">Pick up to 8 of your ' + IC.fw().p + ' and rank them. Number 1 is your top squadmate.</p><div id="sql"></div><div class="sec" style="margin-top:12px">Add</div><div class="row wrap" id="sqa"></div><div class="row" style="margin-top:14px"><span class="sp"></span><button class="btn" id="sqs">Save Squad</button></div>', (md, close) => {
      const draw = () => {
        md.querySelector('#sql').innerHTML = ids.length ? '<div class="list">' + ids.map((id, i) => { const u = IC.ui.mem(id); return '<div class="it sqrow"><span class="sqr">' + (i + 1) + '</span>' + IC.ui.av(u) + '<b class="ell" style="flex:1">' + esc(u.name) + '</b><button class="btn g s" data-up="' + i + '"' + (i ? '' : ' disabled') + '>Up</button><button class="btn g s" data-dn="' + i + '"' + (i < ids.length - 1 ? '' : ' disabled') + '>Down</button><button class="x sx" data-rm="' + i + '" aria-label="Remove ' + esc(u.name) + '">✕</button></div>'; }).join('') + '</div>' : '<div class="xs mut">No squadmates yet.</div>';
        const p = pool(); md.querySelector('#sqa').innerHTML = ids.length >= 8 ? '<span class="xs mut">Your squad is full (8).</span>' : p.length ? p.map(m => '<button class="chip" data-add="' + esc(m.id) + '">+ ' + esc(m.name) + '</button>').join('') : '<span class="xs mut">Connect with more ' + IC.fw().p + ' to add them.</span>';
        md.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const i = +b.dataset.up; [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; draw(); });
        md.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => { const i = +b.dataset.dn; [ids[i + 1], ids[i]] = [ids[i], ids[i + 1]]; draw(); });
        md.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { ids.splice(+b.dataset.rm, 1); draw(); });
        md.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { if (ids.length < 8) ids.push(b.dataset.add); draw(); });
      };
      draw();
      md.querySelector('#sqs').onclick = async () => { try { await SQ.save(ids); close(); snd('ok'); IC.ui.toast('Squad saved.'); IC.ui.profile(me); } catch (e) { IC.ui.toast(e.message); } };
    });
  }

  // ---------------- avatars: data-uid on every avatar, squad ring ----------------
  const av1 = IC.ui.av;
  IC.ui.av = function (m, cls) { const h = av1.call(IC.ui, m, cls); if (!m || !m.id) return h; return h.replace('<span class="av', '<span data-uid="' + esc(m.id) + '" class="av' + (SQ.isMate(m.id) ? ' sq' : '')); };

  // ---------------- profile from every name and avatar ----------------
  let profOpen = null;
  const prof1 = IC.ui.profile;
  IC.ui.profile = async function (id) { profOpen = id; const r = await prof1.call(IC.ui, id); const md = document.querySelector('.ov .md'); if (md) { md.classList.add('prof'); await squadSection(md, id).catch(() => { }); } return r; };
  function openFrom(t, id) {
    if (!id || !IC.ui.mem(id)) return false;
    const ov = t.closest('.ov'); if (ov && profOpen === id && ov.querySelector('.md.prof')) return false;
    const vw = t.closest('.vw'); if (vw) { const x = vw.querySelector('.x'); x && x.click(); }
    IC.ui.profile(id); return true;
  }
  document.addEventListener('click', e => {
    const t = e.target; if (!(t instanceof Element) || !IC.ui.me) return;
    const av = t.closest('.av[data-uid],.pname[data-uid]');
    if (av) { if (av.closest('button,a,label,.tabs,.hdr')) return; if (openFrom(t, av.dataset.uid)) { e.preventDefault(); e.stopPropagation(); } return; }
    const nm = t.closest('.who,b,strong'); if (!nm || nm.closest('button,a,label,.tabs,.hdr,.vn')) return;
    const box = nm.closest('.msg,.it,.cm,.post,.sqrow'); if (!box) return;
    for (let p = nm; p && p !== box; p = p.parentElement) if (p.onclick) return;
    if (box.onclick && !box.classList.contains('msg')) return;
    const a = box.querySelector('[data-uid]'); if (!a) return; const m = IC.ui.mem(a.dataset.uid); if (!m || !nm.textContent.trim().startsWith(m.name)) return;
    if (openFrom(t, m.id)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  // ---------------- press-and-hold labels (never fires the button after a hold) ----------------
  const LP = { t: 0, x: 0, y: 0, sup: 0, tip: null };
  const labelOf = el => { const l = el.getAttribute('aria-label') || el.getAttribute('title') || ''; const txt = (el.innerText || '').trim(); if (el.classList.contains('tab')) return txt || l; if (!l) return ''; return /[A-Za-z]{3,}/.test(txt) && !el.closest('.hdr') ? '' : l; };
  function tip(el, text) {
    hideTip(); const r = el.getBoundingClientRect(), d = document.createElement('div'); d.className = 'lptip'; d.textContent = text; document.body.appendChild(d);
    const w = d.offsetWidth, h = d.offsetHeight; let x = r.left + r.width / 2 - w / 2, y = r.top - h - 8; if (y < 6) y = r.bottom + 8; x = Math.max(6, Math.min(innerWidth - w - 6, x));
    d.style.left = x + 'px'; d.style.top = y + 'px'; LP.tip = d; requestAnimationFrame(() => d.classList.add('on')); if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) { }
  }
  function hideTip() { if (LP.tip) { const d = LP.tip; LP.tip = null; d.classList.remove('on'); setTimeout(() => d.remove(), 180); } }
  document.addEventListener('pointerdown', e => {
    clearTimeout(LP.t); const el = e.target instanceof Element && e.target.closest('button,[role=button],a.btn,label.btn,.tab'); if (!el) return; const l = labelOf(el); if (!l) return;
    LP.x = e.clientX; LP.y = e.clientY; LP.t = setTimeout(() => { LP.sup = Date.now(); tip(el, l); }, 480);
  }, true);
  document.addEventListener('pointermove', e => { if (Math.abs(e.clientX - LP.x) + Math.abs(e.clientY - LP.y) > 12) clearTimeout(LP.t); }, true);
  ['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, () => { clearTimeout(LP.t); if (LP.tip) setTimeout(hideTip, 1300); }, true));
  document.addEventListener('click', e => { if (LP.sup && Date.now() - LP.sup < 1500) { LP.sup = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('contextmenu', e => { if (e.target instanceof Element && e.target.closest('button,[role=button],.tab,a.btn')) e.preventDefault(); }, true);

  // ---------------- Back: close panels, then previous screen, then exit prompt ----------------
  let curV = window.__icCur, back = false; const stack = [];
  try { Object.defineProperty(window, '__icCur', { configurable: true, get: () => curV, set: v => { if (v !== curV) { if (curV && !back) { stack.push(curV); if (stack.length > 30) stack.shift(); } curV = v; } back = false; } }); } catch (e) { }
  let exitUp = false;
  const guard = () => history.pushState({ ic: 1 }, '');
  history.replaceState({ ic: 0 }, ''); guard();
  const vis = el => el && el.offsetParent !== null;
  addEventListener('popstate', () => {
    if (!IC.ui.me) return guard();
    if (exitUp) { exitUp = false; return; } // second Back while the prompt is up: leave
    const ov = document.querySelector('.ov'); if (ov) { const x = ov.querySelector('.md > .x') || ov.querySelector('.x'); if (x) x.click(); else ov.remove(); return guard(); }
    const vw = document.querySelector('.vw'); if (vw) { const x = vw.querySelector('.x'); if (x) { x.click(); return guard(); } }
    if (REC && REC.pan) { REC.cancel = true; REC.rec && REC.rec.state !== 'inactive' && REC.rec.stop(); return guard(); }
    const bk = ['#main #rmbk', '#main #bk', '#main #cx'].map(s => document.querySelector(s)).find(vis); if (bk) { bk.click(); return guard(); }
    if (stack.length) { back = true; IC.go(stack.pop()); return guard(); }
    if (curV && curV !== 'chart') { back = true; IC.go('chart'); return guard(); }
    exitUp = true;
    IC.ui.modal('<h2>Leave The Inner Circle?</h2><p class="sm mut">You can come back any time with the same link.</p><div class="row" style="margin-top:12px"><button class="btn g" id="xst">Stay</button><span class="sp"></span><button class="btn" id="xlv">Leave</button></div>', (md, close) => {
      md.classList.add('exitp');
      md.querySelector('#xst').onclick = close;
      md.querySelector('#xlv').onclick = () => { exitUp = false; md.closest('.ov').dataset.leaving = 1; history.back(); };
      const ov = md.closest('.ov'), w = setInterval(() => { if (!ov.isConnected) { clearInterval(w); if (!ov.dataset.leaving && exitUp) { exitUp = false; guard(); } } }, 200);
    });
  });

  // ---------------- conversation scene (DMs + Meet from Town) ----------------
  const scene = {};
  function face(m, flip) {
    const e = (IC.x40.extras || {})[m.id] || {}, sp = IC.pix.spec(m.id);
    const art = e.face === 'photo' && m.avatar ? '<span class="cvpic"><img alt="" src="' + esc(m.avatar) + '"></span>' : '<img class="pxp cvspr" alt="" src="' + IC.sprite.url(sp, 'S', 0) + '"' + (flip ? ' style="transform:scaleX(-1)"' : '') + '>';
    return '<div class="cvp' + (flip ? ' r' : '') + (SQ.isMate(m.id) ? ' sq' : '') + '" data-uid="' + esc(m.id) + '"><div class="cvb" aria-live="polite"></div>' + art + '<span class="cvshadow"></span><span class="cvname ell">' + esc(m.name) + '</span></div>';
  }
  function mountScene(main) {
    const v = main.querySelector('.dmv'); if (!v || v.querySelector('.convo')) return; const peer = IC.dmPeer, u = IC.ui.mem(peer), me = IC.ui.me; if (!u) return;
    const st = document.createElement('div'); st.className = 'convo'; st.setAttribute('aria-label', 'You and ' + u.name + ' talking');
    st.innerHTML = '<div class="cvstage"><span class="cvbg" aria-hidden="true"></span><span class="cvlights" aria-hidden="true"></span>' + face(me, false) + face(u, true) + '</div>';
    v.querySelector('.dmh').insertAdjacentElement('afterend', st);
    st.querySelectorAll('.cvp').forEach(p => p.onclick = () => IC.ui.profile(p.dataset.uid));
    scene.update = () => {
      if (!st.isConnected) return; const ms = v.querySelector('#ms'); if (!ms) return;
      const last = sel => { const l = [...ms.querySelectorAll(sel)].pop(); if (!l) return ''; const b = l.querySelector('.bub'); if (!b) return ''; if (b.querySelector('.vn')) return '🎤 Voice note'; if (b.querySelector('img')) return b.querySelector('.dmstk') ? 'Sticker!' : '📷 Photo'; const c = b.cloneNode(true); c.querySelectorAll('.who,.rq').forEach(x => x.remove()); return c.textContent.trim().slice(0, 70); };
      [[st.querySelector('.cvp:not(.r) .cvb'), last('.dmsg.me')], [st.querySelector('.cvp.r .cvb'), last('.dmsg:not(.me)')]].forEach(([b, t]) => { if (!b) return; if ((b.dataset.t || '') !== t) { b.dataset.t = t; b.textContent = t; b.classList.toggle('on', !!t); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } });
    };
    scene.update();
  }
  const dm0 = V.dm;
  V.dm = async function (main) { await dm0(main); if (IC.dmPeer) mountScene(main); else scene.update = null; };
  const card1 = IC.town.card;
  IC.town.card = async function (id) {
    await card1(id); const md = document.querySelector('.ov .md'); if (!md || id === meId()) return;
    const reach = await IC.ext.canMessage(id).catch(() => false); if (!reach) return;
    const row = md.querySelector('#pcv') && md.querySelector('#pcv').parentNode; if (!row || row.querySelector('#pcm')) return;
    row.insertAdjacentHTML('afterbegin', '<button class="btn" id="pcm">Meet and talk</button>'); md.querySelector('#pcv').classList.add('g');
    md.querySelector('#pcm').onclick = () => { md.closest('.ov').querySelector('.x').click(); IC.dmPeer = id; IC.go('dm'); };
  };

  // squad data loads once members are known; avatars re-render with the ring on next draw
  const r0 = setInterval(() => { if (IC.ui.me) { clearInterval(r0); SQ.load().catch(() => { }); } }, 600);
  IC.v46 = { voice, vnote, wireNotes, squad: SQ };
})();
