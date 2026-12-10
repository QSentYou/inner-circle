(function () {
  const C = window.IC_CONFIG, D = IC.data;
  IC.maxVideo = D.mode === 'demo' ? 80e6 : 50e6;
  addEventListener('unhandledrejection', e => { const m = (e.reason && e.reason.message) || String(e.reason || 'Something went wrong'); if (IC.ui && IC.ui.toast) IC.ui.toast('Error: ' + m.slice(0, 140), 4000); });
  const app = document.getElementById('app');
  const I = {
    chart: '<circle cx="6" cy="7" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="17" r="2.5"/><path d="M8 8l3 7M16.5 7.5L13 15M8 7h8"/>',
    feed: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    photos: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    ask: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5v.7"/><circle cx="12" cy="17" r=".6"/>',
    diary: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>',
    play: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="15.5" cy="11.5" r=".9"/><circle cx="17.5" cy="13.8" r=".9"/>',
    snd: '<path d="M4 10h3l5-4v12l-5-4H4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/>',
    mute: '<path d="M4 10h3l5-4v12l-5-4H4z"/><path d="M16 10l4 4M20 10l-4 4"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    theme: '<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.2-1.6-.4-1 .3-2 1.3-2H17a4 4 0 0 0 4-4c0-5-4-10.4-9-10.4z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    logo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5" opacity=".6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>'
  };
  const svg = (k, sz) => '<svg viewBox="0 0 24 24" width="' + (sz || 22) + '" height="' + (sz || 22) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg>';
  const SOC = [
    ['instagram', 'Instagram', 'IG', 'https://instagram.com/{h}'], ['x', 'X', 'X', 'https://x.com/{h}'], ['tiktok', 'TikTok', 'TT', 'https://www.tiktok.com/@{h}'],
    ['facebook', 'Facebook', 'FB', 'https://facebook.com/{h}'], ['youtube', 'YouTube', 'YT', 'https://youtube.com/@{h}'], ['snapchat', 'Snapchat', 'SC', 'https://snapchat.com/add/{h}'],
    ['threads', 'Threads', 'TH', 'https://www.threads.net/@{h}'], ['linkedin', 'LinkedIn', 'IN', 'https://linkedin.com/in/{h}'], ['discord', 'Discord', 'DC', ''],
    ['twitch', 'Twitch', 'TW', 'https://twitch.tv/{h}'], ['reddit', 'Reddit', 'RD', 'https://reddit.com/user/{h}'], ['github', 'GitHub', 'GH', 'https://github.com/{h}'],
    ['telegram', 'Telegram', 'TG', 'https://t.me/{h}'], ['rumble', 'Rumble', 'RM', 'https://rumble.com/user/{h}'], ['truth', 'Truth Social', 'TS', 'https://truthsocial.com/@{h}'],
    ['website', 'Website', 'WEB', '']
  ];
  const ui = IC.ui = {
    me: null, members: [], albums: [],
    esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    mem: id => ui.members.find(m => m.id === id),
    byHandle: h => ui.members.find(m => m.handle.toLowerCase() === String(h).toLowerCase()),
    albumName: id => (ui.albums.find(a => a.id === id) || { name: 'Photos' }).name,
    ago(t) { const s = (Date.now() - t) / 1000; if (s < 60) return 'now'; if (s < 3600) return Math.floor(s / 60) + 'm'; if (s < 86400) return Math.floor(s / 3600) + 'h'; if (s < 604800) return Math.floor(s / 86400) + 'd'; return new Date(t).toLocaleDateString(); },
    fmt(t) {
      let h = ui.esc(t);
      h = h.replace(/(https?:\/\/[^\s<]+)/g, u => '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>');
      h = h.replace(/(^|[^\w@\/])@([A-Za-z0-9_.]{2,24})/g, (all, pre, hd) => { const m = ui.byHandle(hd.replace(/\.$/, '')); return m ? pre + '<a class="mention" href="#" data-m="' + m.id + '">@' + ui.esc(m.handle) + '</a>' + (hd.endsWith('.') ? '.' : '') : all; });
      return h;
    },
    footer: () => '<div class="foot"><b>© 2026 FRED. All Rights Reserved.</b><br>Anon. Patriot. Soldier of Christ.</div>',
    av(m, cls) { m = m || { name: '?', accent: '#888' }; return '<span class="av ' + (cls || '') + '" style="background:' + ui.esc(m.accent) + '">' + (m.avatar ? '<img alt="" src="' + ui.esc(m.avatar) + '">' : ui.esc((m.name || '?').slice(0, 1).toUpperCase())) + '</span>'; },
    toast(msg, ms) { document.querySelectorAll('.toast').forEach(t => t.remove()); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; const md = document.querySelector('.ov .md'), vwt = document.querySelector('.vw .top');
      if (md) md.insertBefore(t, md.querySelector('.x').nextSibling);
      else if (vwt) vwt.insertBefore(t, vwt.firstChild.nextSibling);
      else { let sl = document.getElementById('statusline'); if (!sl) { sl = document.createElement('div'); sl.id = 'statusline'; document.body.appendChild(sl); } sl.appendChild(t); document.body.classList.add('has-toast'); document.body.style.setProperty('--toast-h', t.offsetHeight + 'px'); }
      setTimeout(() => { t.remove(); if (!document.querySelector('#statusline .toast')) document.body.classList.remove('has-toast'); }, ms || 2400); },
    modal(html, mount) {
      document.querySelectorAll('.ov').forEach(o => o.remove());
      const ov = document.createElement('div'); ov.className = 'ov';
      ov.innerHTML = '<div class="md" role="dialog" aria-modal="true"><button class="x" aria-label="Close">✕</button>' + html + '</div>';
      const close = () => { if (!ov.isConnected) return; ov.remove(); removeEventListener('keydown', k); IC.sound && IC.sound.play('close'); };
      const k = e => e.key === 'Escape' && close(); addEventListener('keydown', k);
      ov.addEventListener('click', e => { if (e.target === ov) close(); });
      ov.querySelector('.x').onclick = close; document.body.appendChild(ov); IC.sound && IC.sound.play('open'); mount && mount(ov.querySelector('.md'), close); return close;
    },
    prompt(title, label, val) { return new Promise(res => { let done = false; ui.modal('<h2>' + ui.esc(title) + '</h2><div class="col"><label for="pv">' + ui.esc(label) + '</label><input type="text" id="pv" value="' + ui.esc(val || '') + '"><button class="btn" id="pk">OK</button></div>', (md, close) => { const i = md.querySelector('#pv'); i.focus(); const ok = () => { done = true; close(); res(i.value.trim()); }; md.querySelector('#pk').onclick = ok; i.onkeydown = e => e.key === 'Enter' && ok(); new MutationObserver((_, o) => { if (!document.body.contains(md)) { o.disconnect(); if (!done) res(''); } }).observe(document.body, { childList: true }); }); }); },
    socUrl(k, v) { v = String(v || '').trim(); if (/^https?:\/\//i.test(v)) return v; const s = SOC.find(x => x[0] === k); if (!s || !s[3]) return ''; return s[3].replace('{h}', encodeURIComponent(v.replace(/^@/, ''))); },
    socials(m) { return '<div class="row wrap">' + SOC.filter(s => m.socials && m.socials[s[0]]).map(s => { const u = ui.socUrl(s[0], m.socials[s[0]]); return u ? '<a class="soc" href="' + ui.esc(u) + '" target="_blank" rel="noopener noreferrer" title="' + s[1] + ': ' + ui.esc(m.socials[s[0]]) + '" aria-label="' + s[1] + '">' + s[2] + '</a>' : '<span class="soc" title="' + s[1] + ': ' + ui.esc(m.socials[s[0]]) + '" aria-label="' + s[1] + ' ' + ui.esc(m.socials[s[0]]) + '">' + s[2] + '</span>'; }).join('') + '</div>'; },
    async profile(id) {
      const m = ui.mem(id); if (!m) return;
      const [links, photos] = await Promise.all([D.links(), D.list('photos')]);
      const con = links.filter(l => l.includes(id)).map(l => ui.mem(l[0] === id ? l[1] : l[0])).filter(Boolean);
      const tagged = photos.filter(p => (p.tags || []).some(t => t.m === id) || p.by === id);
      ui.modal('<div class="row" style="padding-right:40px">' + ui.av(m, 'l') + '<div><h2 style="margin:0">' + ui.esc(m.name) + '</h2><div class="mut sm">@' + ui.esc(m.handle) + (m.role === 'admin' ? ' · <span style="color:var(--acc)">Admin</span>' : '') + '</div>' + (m.mood ? '<div class="sm" style="margin-top:4px">● ' + ui.esc(m.mood) + '</div>' : '') + '</div></div>' +
        (m.bio ? '<p>' + ui.fmt(m.bio) + '</p>' : '') + ui.socials(m) +
        (con.length ? '<div class="sec" style="margin-top:14px">Connections</div><div class="row wrap">' + con.map(c => '<a class="chip mention" href="#" data-m="' + c.id + '">@' + ui.esc(c.handle) + '</a>').join('') + '</div>' : '') +
        '<div class="sec" style="margin-top:14px">In ' + tagged.length + ' photo' + (tagged.length === 1 ? '' : 's') + '</div><div class="row wrap" id="pt"></div>' +
        (id === ui.me.id ? '<button class="btn g" id="ed" style="margin-top:14px">Edit my profile</button>' : ''), async (md, close) => {
          const pt = md.querySelector('#pt');
          for (const [i, p] of tagged.slice(0, 8).entries()) { const im = document.createElement('img'); im.alt = p.caption || 'Photo'; im.style.cssText = 'width:64px;height:64px;object-fit:cover;border-radius:8px;cursor:zoom-in'; im.src = await IC.photos.photoUrl(p, 'thumb'); im.onclick = () => { close(); IC.photos.viewer(tagged, i); }; pt.appendChild(im); }
          const ed = md.querySelector('#ed'); if (ed) ed.onclick = () => { close(); go('me'); };
        });
    }
  };
  document.addEventListener('click', e => { const t = e.target.closest('.btn,.chip,.ib'); if (t && !t.closest('.tabs') && IC.sound) IC.sound.play('tap'); }, true);
  document.addEventListener('click', e => { const a = e.target.closest('.mention'); if (!a || a.closest('.vw')) return; e.preventDefault(); ui.profile(a.dataset.m); });

  async function refresh() { const s = await D.session(); if (!s) { ui.members = []; ui.albums = []; ui.me = null; return; } [ui.members, ui.albums] = await Promise.all([D.members(), D.list('albums')]); ui.me = ui.mem(s.id) || null; return freshStars(); }
  // ---------- New-member fanfare: every online member hears it and watches the new star appear ----------
  function freshStars() {
    if (!ui.me || ui.me.status !== 'approved') return null;
    const key = 'ic.seen.' + ui.me.id, ap = ui.members.filter(m => m.status === 'approved').map(m => m.id);
    let seen; try { seen = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { seen = null; }
    localStorage.setItem(key, JSON.stringify(ap));
    if (!seen) return null;
    const fresh = ap.filter(id => !seen.includes(id) && id !== ui.me.id);
    return fresh.length ? fresh[fresh.length - 1] : null;
  }
  function celebrate(id) {
    const m = ui.mem(id); if (!m) return;
    IC._born = { id, played: IC.sound ? IC.sound.fanfare() : false };
    const a = document.activeElement, typing = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.value;
    if (typing || document.querySelector('.ov')) { ui.toast('★ ' + m.name + ' just joined The Inner Circle! Open the Star Chart to see their star.', 6000); return; }
    go('chart');
  }
  IC.celebrate = celebrate;
  let watchT = null;
  function watch() {
    clearInterval(watchT);
    const tick = async () => { if (!ui.me || document.hidden) return; try { ui.members = await D.members(); const f = freshStars(); if (f) celebrate(f); } catch (e) { } };
    watchT = setInterval(tick, D.mode === 'demo' ? 60000 : 20000);
    if (D.lobby) D.lobby(k => { if (k === 'join') tick(); window.dispatchEvent(new CustomEvent('ic:nudge', { detail: k })); });
  }

  // ---------- Door ----------
  function door() {
    if (D.mode === 'supabase') return doorSB();
    app.innerHTML = '<div class="scan"></div><div class="door"><div class="bx"><div style="color:#f2c14e">' + svg('logo', 44) + '</div><h1>THE INNER CIRCLE</h1><div class="type mono" id="ty"></div>' +
      '<label for="code" class="sr" style="position:absolute;left:-9999px">Invite code</label><input id="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="INVITE CODE" maxlength="24"><button class="btn" id="go">UNLOCK</button><div class="err" id="er" role="alert"></div>' +
      (D.mode === 'demo' ? '<div class="demo" style="margin-top:12px;text-align:left"><b>DEMO MODE.</b> Everything you do stays in this browser only. Nothing is stored on a server and this is not yet a locked-down site. Demo code: <b class="mono">' + ui.esc(C.demoInviteCode) + '</b></div>' : '') +
      '</div>' + ui.footer() + '</div>';
    document.body.dataset.theme = 'door'; document.querySelector('#bg .bgimg').style.backgroundImage = 'url(img/door.webp)'; document.querySelector('#bg .ticker').innerHTML = '';
    const lines = ['SECURE CHANNEL ESTABLISHED', 'IDENTITY NOT VERIFIED', 'PRESENT YOUR INVITE CODE'];
    let li = 0, ci = 0; const ty = app.querySelector('#ty');
    const tick = () => { if (!document.body.contains(ty)) return; if (ci <= lines[li].length) { ty.textContent = '> ' + lines[li].slice(0, ci++) + '▌'; setTimeout(tick, 40); } else if (li < lines.length - 1) { li++; ci = 0; setTimeout(tick, 700); } };
    tick();
    const inp = app.querySelector('#code');
    const submit = async () => {
      const r = await D.enter(inp.value);
      if (!r.ok) { app.querySelector('#er').textContent = r.msg; inp.select(); return; }
      app.querySelector('.door').classList.add('open'); IC.scene.warp();
      setTimeout(start, 700);
    };
    app.querySelector('#go').onclick = submit; inp.onkeydown = e => e.key === 'Enter' && submit();
  }

  // ---------- Door (real backend): invite code -> create account, or sign in ----------
  async function doorSB(msg) {
    const signed = await D.hasSession();
    document.body.dataset.theme = 'door'; document.querySelector('#bg .bgimg').style.backgroundImage = 'url(img/door.webp)'; document.querySelector('#bg .ticker').innerHTML = '';
    const shellHtml = inner => '<div class="scan"></div><div class="door"><div class="bx"><div style="color:#f2c14e">' + svg('logo', 44) + '</div><h1>THE INNER CIRCLE</h1><div class="type mono" id="ty">' + (signed ? '&gt; SIGNED IN · INVITE NEEDED' : '&gt; PRIVATE · MEMBERS ONLY') + '</div>' + inner + '<div class="err" id="er" role="alert">' + ui.esc(msg || '') + '</div></div>' + ui.footer() + '</div>';
    const lbl = (id, t) => '<label for="' + id + '" style="display:block;text-align:left;margin-top:8px">' + t + '</label>';
    const inp = 'style="text-align:left;font:16px system-ui,sans-serif;letter-spacing:0;text-transform:none;margin:4px 0 0"';
    function codeStep() {
      app.innerHTML = shellHtml('<input id="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="INVITE CODE" maxlength="24" aria-label="Invite code"><button class="btn" id="go">UNLOCK</button>' +
        (signed ? '<button class="btn g s" id="so" style="margin-top:10px;width:100%">Sign out</button>' : '<button class="btn g s" id="si" style="margin-top:10px;width:100%">Already a member? Sign in</button>'));
      const c = app.querySelector('#code'), er = app.querySelector('#er');
      const go = async () => {
        const code = c.value.trim().toUpperCase(); if (!code) { er.textContent = 'Enter an invite code.'; return; }
        app.querySelector('#go').disabled = true;
        try {
          if (!(await D.checkInvite(code))) { er.textContent = 'Code not recognized, already used, or revoked.'; app.querySelector('#go').disabled = false; return; }
          if (signed) { const r = await D.redeem(code, '', ''); if (!r.ok) { er.textContent = r.msg; app.querySelector('#go').disabled = false; return; } return open(); }
          joinStep(code);
        } catch (e) { er.textContent = e.message; app.querySelector('#go').disabled = false; }
      };
      app.querySelector('#go').onclick = go; c.onkeydown = e => e.key === 'Enter' && go();
      const si = app.querySelector('#si'); if (si) si.onclick = signInStep;
      const so = app.querySelector('#so'); if (so) so.onclick = async () => { await D.logout(); doorSB(); };
    }
    function joinStep(code) {
      app.innerHTML = shellHtml('<div class="sm" style="margin:10px 0 4px">Code accepted. Create your account.</div>' +
        lbl('jn', 'Display name') + '<input id="jn" type="text" maxlength="30" autocomplete="nickname" ' + inp + '>' +
        lbl('jh', 'Handle (for @mentions)') + '<input id="jh" type="text" maxlength="24" autocapitalize="off" spellcheck="false" ' + inp + '>' +
        lbl('je', 'Email') + '<input id="je" type="email" autocomplete="email" ' + inp + '>' +
        lbl('jp', 'Password (8+ characters)') + '<input id="jp" type="password" autocomplete="new-password" ' + inp + '>' +
        '<button class="btn" id="jg" style="margin-top:14px">CREATE ACCOUNT</button><button class="btn g s" id="bk" style="margin-top:10px;width:100%">Back</button>');
      const $ = s => app.querySelector(s), er = $('#er');
      $('#bk').onclick = codeStep;
      $('#jg').onclick = async () => {
        const name = $('#jn').value.trim(), handle = $('#jh').value.trim().replace(/^@/, ''), email = $('#je').value.trim(), pw = $('#jp').value;
        if (!name) return er.textContent = 'Enter a display name.';
        if (!/^[A-Za-z0-9_]{2,24}$/.test(handle)) return er.textContent = 'Handle: 2–24 letters, numbers or _.';
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return er.textContent = 'Enter a valid email.';
        if (pw.length < 8) return er.textContent = 'Password must be at least 8 characters.';
        $('#jg').disabled = true; er.textContent = '';
        const r = await D.signUp({ code, name, handle, email, password: pw });
        if (!r.ok) { er.textContent = r.msg; $('#jg').disabled = false; return; }
        open();
      };
    }
    function signInStep() {
      app.innerHTML = shellHtml(lbl('se', 'Email') + '<input id="se" type="email" autocomplete="email" ' + inp + '>' + lbl('sp', 'Password') + '<input id="sp" type="password" autocomplete="current-password" ' + inp + '>' +
        '<button class="btn" id="sg" style="margin-top:14px">SIGN IN</button><button class="btn g s" id="bk" style="margin-top:10px;width:100%">I have an invite code</button>');
      const $ = s => app.querySelector(s), er = $('#er');
      $('#bk').onclick = codeStep;
      const go = async () => { $('#sg').disabled = true; const r = await D.signIn($('#se').value, $('#sp').value); if (!r.ok) { er.textContent = r.msg; $('#sg').disabled = false; return; } open(); };
      $('#sg').onclick = go; $('#sp').onkeydown = e => e.key === 'Enter' && go();
    }
    function open() { const d = app.querySelector('.door'); if (d) d.classList.add('open'); IC.scene.warp(); setTimeout(start, 600); }
    codeStep();
  }

  // ---------- Shell ----------
  let cur = 'chart', chart = null;
  const TABS = [['chart', 'Chart'], ['feed', 'Feed'], ['photos', 'Photos'], ['diary', 'Diary'], ['chat', 'Chat'], ['ask', 'Ask'], ['play', 'Play'], ['more', 'More']];
  function shell() {
    app.innerHTML = '<header class="hdr"><div class="brand" style="color:var(--acc)">' + svg('logo') + '<span>The Inner Circle</span></div>' + (D.mode === 'demo' ? '<span class="pill" title="Demo mode: data stays in this browser">DEMO</span>' : '') + '<span class="sp"></span><button class="ib" id="mu" aria-label="Sound" title="Sound on/off"></button><button class="ib" id="tb" aria-label="Themes" title="Themes">' + svg('theme') + '</button><button class="ib" id="pb" aria-label="My profile">' + ui.av(ui.me) + '</button></header>' +
      '<main id="main"></main><nav class="tabs">' + TABS.map(t => '<button class="tab" data-v="' + t[0] + '">' + svg(t[0]) + '<span>' + t[1] + '</span></button>').join('') + '</nav>';
    app.querySelectorAll('.tab').forEach(b => b.onclick = () => go(b.dataset.v));
    app.querySelector('#tb').onclick = themes;
    const mu = app.querySelector('#mu'), mui = () => { const off = IC.sound.muted(); mu.innerHTML = svg(off ? 'mute' : 'snd'); mu.setAttribute('aria-pressed', String(!off)); mu.title = off ? 'Sound is off' : 'Sound is on'; };
    mui(); mu.onclick = () => { IC.sound.toggle(); mui(); ui.toast(IC.sound.muted() ? 'Sound off' : 'Sound on'); };
    app.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => IC.sound.play('nav')));
    watch();
    app.querySelector('#pb').onclick = () => ui.profile(ui.me.id);
  }
  async function go(v) {
    cur = v; window.__icCur = v; const born = await refresh(); if (!ui.me) return door();
    if (born) { IC._born = { id: born, played: IC.sound ? IC.sound.fanfare() : false }; v = cur = 'chart'; }
    app.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.v === v || (v === 'me' || v === 'admin' || v === 'circles' || v === 'circle') && b.dataset.v === 'more' || v === 'diaryedit' && b.dataset.v === 'diary' || (v === 'game' || v === 'critters') && b.dataset.v === 'play'));
    const pb = app.querySelector('#pb'); if (pb) pb.innerHTML = ui.av(ui.me);
    if (chart) { chart.destroy(); chart = null; }
    IC.scene.warp(); scrollTo(0, 0);
    const main = app.querySelector('#main'); main.className = v === 'photos' || v === 'diary' || v === 'play' ? 'wide' : '';
    await (V[v] || V.chart)(main);
  }

  const V = {}; IC.go = v => go(v);
  V.chart = async main => {
    const links = await D.links(); const act = ui.members.filter(m => m.status === 'approved');
    const born = IC._born && ui.mem(IC._born.id); const bornInfo = IC._born; IC._born = null;
    main.innerHTML = '<div class="view">' + (born ? '<div class="card newstar" role="status"><div style="flex:1"><b>★ New star in the circle!</b><div class="sm">Welcome, ' + ui.esc(born.name) + '. Everyone online is watching your star light up.</div></div>' + (bornInfo.played ? '' : '<button class="btn s" id="ff">▶ Fanfare</button>') + '</div>' : '') + '<div class="row"><div style="flex:1"><h1>Star Chart</h1><div class="mut sm">' + act.length + ' agents in the circle · tap a star to fly there</div></div><button class="btn g s" id="hm">Center</button></div><div class="chart" id="ch" style="margin-top:10px"><div class="hint">Drag to move · pinch to zoom</div></div>' +
      '<div class="row wrap" style="margin-top:10px">' + act.map(m => '<a class="chip mention" href="#" data-m="' + m.id + '">' + ui.esc(m.name) + '</a>').join('') + '</div>' + ui.footer() + '</div>';
    chart = IC.scene.starChart(main.querySelector('#ch'), ui.members, links, m => ui.profile(m.id), born ? { born: born.id } : null);
    const ff = main.querySelector('#ff'); if (ff) ff.onclick = () => { if (IC.sound.muted()) IC.sound.setMuted(false); if (IC.sound.fanfare()) ff.remove(); };
    main.querySelector('#hm').onclick = () => chart.home();
  };

  const isYT = u => { const m = String(u).match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/); return m && m[1]; };
  V.feed = async main => {
    const posts = (await D.list('posts')).sort((a, b) => b.at - a.at), photos = await D.list('photos');
    let draft = { files: [], urls: [], ptl: [], video: null, link: '', tags: [] };
    main.innerHTML = '<div class="view"><h1>Feed</h1><div class="card"><textarea id="tx" placeholder="Share something with the circle. Use @handle to mention." aria-label="New post"></textarea><input type="url" id="lk" placeholder="Paste a link (YouTube links play here)" style="display:none;margin-top:8px" aria-label="Link"><div id="tg" class="tagpick" style="display:none;margin-top:8px"></div><div id="att" class="xs mut" style="margin-top:6px"></div><div id="fpv" class="ftags"></div>' +
      '<div class="row wrap" style="margin-top:8px"><button class="btn g s" id="bp">Photos</button><button class="btn g s" id="bv">Video</button><button class="btn g s" id="bl">Link</button><button class="btn g s" id="bt">Tag people</button><span class="sp"></span><button class="btn s" id="post">Post</button></div>' +
      '<input type="file" id="fp" accept="image/*" multiple hidden><input type="file" id="fv" accept="video/*" hidden></div><div id="pl"></div>' + ui.footer() + '</div>';
    const $ = s => main.querySelector(s);
    const att = () => { $('#att').textContent = [draft.files.length ? draft.files.length + ' photo(s)' : '', draft.video ? 'video: ' + draft.video.name : '', draft.tags.length ? 'with ' + draft.tags.map(t => '@' + ui.mem(t).handle).join(', ') : ''].filter(Boolean).join(' · ');
      const fpv = $('#fpv'); fpv.innerHTML = draft.files.map((f, i) => '<div class="ftag" data-i="' + i + '" role="button" tabindex="0" aria-label="Tag people in photo ' + (i + 1) + '"><img alt=""><button class="x" data-rm="' + i + '" aria-label="Remove photo">✕</button><div class="lbl">' + ((draft.ptl[i] || []).length ? '@ ' + draft.ptl[i].length + ' tagged · edit' : '@ Tag people') + '</div></div>').join('');
      fpv.querySelectorAll('img').forEach((im, i) => { im.src = draft.urls[i]; });
      fpv.querySelectorAll('[data-rm]').forEach(x => { x.addEventListener('pointerdown', e => e.stopPropagation()); x.onclick = e => { e.stopPropagation(); const i = +x.dataset.rm; URL.revokeObjectURL(draft.urls[i]); draft.files.splice(i, 1); draft.urls.splice(i, 1); draft.ptl.splice(i, 1); att(); }; });
      fpv.querySelectorAll('.ftag').forEach(el => el.onclick = () => { const i = +el.dataset.i; draft.ptl[i] = draft.ptl[i] || []; IC.photos.tagPlacer(draft.urls[i], draft.ptl[i], att); });
    };
    $('#bp').onclick = () => $('#fp').click(); $('#bv').onclick = () => $('#fv').click();
    $('#fp').onchange = e => { const fs = [...e.target.files].filter(f => /^image\//.test(f.type)); fs.forEach(f => { draft.files.push(f); draft.urls.push(URL.createObjectURL(f)); draft.ptl.push([]); }); e.target.value = ''; att(); };
    $('#fv').onchange = e => { const f = e.target.files[0]; if (f && f.size > IC.maxVideo) { ui.toast('Video is over ' + Math.round(IC.maxVideo / 1e6) + ' MB. Try a shorter clip.'); return; } draft.video = f || null; att(); };
    $('#bl').onclick = () => { const l = $('#lk'); l.style.display = l.style.display === 'none' ? '' : 'none'; l.focus(); };
    $('#bt').onclick = () => { const t = $('#tg'); t.style.display = t.style.display === 'none' ? 'flex' : 'none'; t.innerHTML = ui.members.filter(m => m.status === 'approved' && m.id !== ui.me.id).map(m => '<button class="chip' + (draft.tags.includes(m.id) ? ' on' : '') + '" data-m="' + m.id + '">@' + ui.esc(m.handle) + '</button>').join(''); t.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const i = draft.tags.indexOf(b.dataset.m); i >= 0 ? draft.tags.splice(i, 1) : draft.tags.push(b.dataset.m); b.classList.toggle('on'); att(); }); };
    $('#post').onclick = async () => {
      const text = $('#tx').value.trim(), link = $('#lk').value.trim();
      if (!text && !draft.files.length && !draft.video && !link) return ui.toast('Write something or attach media first.');
      if (link && !/^https?:\/\//i.test(link)) return ui.toast('Links must start with http:// or https://');
      $('#post').disabled = true;
      const added = draft.files.length ? await IC.photos.addFiles(draft.files, 'a-feed', ui.me.id) : [];
      added.forEach((p, k) => { p.caption = text.slice(0, 140); const i = draft.files.indexOf(p._file); p.tags = ((i >= 0 ? draft.ptl[i] : draft.ptl[k]) || []).map(t => ({ m: t.m, x: t.x, y: t.y })); D.put('photos', p); });
      const video = draft.video ? { blob: await D.putBlob(draft.video), type: draft.video.type } : null;
      await D.put('posts', { id: IC.uid(), by: ui.me.id, at: Date.now(), text, link, photos: added.map(p => p.id), video, tags: draft.tags, reactions: {}, comments: [] });
      ui.toast('Posted'); go('feed');
    };
    const pl = $('#pl');
    for (const p of posts) {
      const m = ui.mem(p.by) || { name: 'Former member', handle: 'gone', accent: '#666' };
      const el = document.createElement('article'); el.className = 'card post';
      const ph = (p.photos || []).map(id => photos.find(x => x.id === id)).filter(Boolean);
      const yt = isYT(p.link);
      el.innerHTML = '<div class="hd">' + ui.av(m) + '<div style="flex:1;min-width:0"><a class="mention" href="#" data-m="' + (p.by) + '" style="color:var(--txt)">' + ui.esc(m.name) + '</a> <span class="mut sm">@' + ui.esc(m.handle) + ' · ' + ui.ago(p.at) + '</span></div>' + (p.by === ui.me.id || ui.me.role === 'admin' ? '<button class="ib" data-del aria-label="Delete post" title="Delete post" style="width:34px;height:34px;color:var(--mut)">🗑</button>' : '') + '</div>' +
        (p.text ? '<div class="tx">' + ui.fmt(p.text) + '</div>' : '') +
        ((p.tags || []).length ? '<div class="row wrap sm" style="margin-top:6px"><span class="mut">with</span>' + p.tags.map(t => ui.mem(t)).filter(Boolean).map(t => '<a class="chip mention" href="#" data-m="' + t.id + '">@' + ui.esc(t.handle) + '</a>').join('') + '</div>' : '') +
        (ph.length ? '<div class="media n' + Math.min(3, ph.length) + '">' + ph.slice(0, 6).map((x, i) => '<img alt="' + ui.esc(x.caption || 'Photo') + '" data-i="' + i + '" loading="lazy">').join('') + '</div>' : '') +
        (p.video ? '<video controls preload="metadata" playsinline></video>' : '') +
        (yt ? '<div class="yt"><button class="btn" data-yt="' + yt + '">▶ Load video</button></div>' : p.link ? '<a class="lnk" href="' + ui.esc(p.link) + '" target="_blank" rel="noopener noreferrer"><span class="xs mut">' + ui.esc((() => { try { return new URL(p.link).hostname; } catch (e) { return 'link'; } })()) + '</span><br>' + ui.esc(p.link) + '</a>' : '') +
        '<div class="acts">' + ['❤️', '🔥', '😂', '🫡'].map(e => '<button class="re' + ((p.reactions[e] || []).includes(ui.me.id) ? ' on' : '') + '" data-e="' + e + '" aria-label="React ' + e + '">' + e + ' ' + ((p.reactions[e] || []).length || '') + '</button>').join('') + '<button class="re" data-c>💬 ' + ((p.comments || []).length || '') + '</button></div><div class="cms" hidden></div>';
      pl.appendChild(el);
      el.querySelectorAll('.media img').forEach(async im => { im.src = await IC.photos.photoUrl(ph[+im.dataset.i], 'thumb'); im.onclick = () => IC.photos.viewer(ph, +im.dataset.i); });
      if (p.video) { if (D.blobUrl) el.querySelector('video').src = await D.blobUrl(p.video.blob); else { const b = await D.getBlob(p.video.blob); if (b) el.querySelector('video').src = URL.createObjectURL(b); } }
      const y = el.querySelector('[data-yt]'); if (y) y.onclick = () => { y.parentNode.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + y.dataset.yt + '?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Video"></iframe>'; };
      el.querySelectorAll('[data-e]').forEach(b => b.onclick = async () => { const a = p.reactions[b.dataset.e] = p.reactions[b.dataset.e] || []; const i = a.indexOf(ui.me.id); i >= 0 ? a.splice(i, 1) : a.push(ui.me.id); await D.put('posts', p); b.classList.toggle('on', i < 0); b.textContent = b.dataset.e + ' ' + (a.length || ''); });
      const cms = el.querySelector('.cms');
      const rc = () => { cms.innerHTML = (p.comments || []).map(c => '<div class="cm"><b>' + ui.esc((ui.mem(c.by) || {}).name || '?') + '</b> ' + ui.fmt(c.text) + ' <span class="xs mut">' + ui.ago(c.at) + '</span></div>').join('') + '<div class="send"><input type="text" placeholder="Comment" aria-label="Comment"><button class="btn s">Send</button></div>'; const i = cms.querySelector('input'); const s = async () => { if (!i.value.trim()) return; (p.comments = p.comments || []).push({ id: IC.uid(), by: ui.me.id, text: i.value.trim(), at: Date.now() }); await D.put('posts', p); rc(); el.querySelector('[data-c]').textContent = '💬 ' + p.comments.length; }; cms.querySelector('button').onclick = s; i.onkeydown = e => e.key === 'Enter' && s(); };
      el.querySelector('[data-c]').onclick = () => { cms.hidden = !cms.hidden; if (!cms.hidden) rc(); };
      const del = el.querySelector('[data-del]'); if (del) del.onclick = async () => { if (confirm('Delete this post?')) { await D.remove('posts', p.id); el.remove(); } };
    }
  };

  V.photos = main => IC.photos.view(main);
  V.play = main => IC.games.view(main);
  V.game = main => IC.games.page(main);
  V.critters = main => IC.critters.view(main);
  V.circles = main => IC.circles.view(main);
  V.circle = main => IC.circles.page(main);
  V.diary = main => IC.diary.view(main);
  V.diaryedit = main => IC.diary.edit(main);

  V.chat = async main => {
    const msgs = (await D.list('chat')).sort((a, b) => a.at - b.at);
    main.innerHTML = '<div class="view chatbox"><h1>Chat Room</h1><div class="msgs" id="ms" aria-live="polite">' + msgs.map(m => { const u = ui.mem(m.by) || { name: '?', accent: '#666' }; return '<div class="msg' + (m.by === ui.me.id ? ' me' : '') + '">' + ui.av(u) + '<div class="bub"><div class="who">' + ui.esc(u.name) + ' · ' + ui.ago(m.at) + '</div>' + ui.fmt(m.text) + '</div></div>'; }).join('') + ui.footer() + '</div><div class="send"><input type="text" id="ci" placeholder="Message the circle" aria-label="Message" maxlength="1000"><button class="btn" id="cs">Send</button></div></div>';
    const ms = main.querySelector('#ms'); ms.scrollTop = ms.scrollHeight;
    const s = async () => { const i = main.querySelector('#ci'); const v = i.value.trim(); if (!v) return; await D.put('chat', { id: IC.uid(), by: ui.me.id, text: v, at: Date.now() }); await V.chat(main); main.querySelector('#ci').focus(); };
    main.querySelector('#cs').onclick = s; main.querySelector('#ci').onkeydown = e => e.key === 'Enter' && s();
    clearInterval(V._chatPoll);
    if (D.mode !== 'demo') V._chatPoll = setInterval(async () => {
      if (cur !== 'chat' || !document.body.contains(ms)) return clearInterval(V._chatPoll);
      const n = (await D.list('chat')).sort((a, b) => a.at - b.at); const last = n[n.length - 1], prev = msgs[msgs.length - 1];
      if (n.length !== msgs.length || (last && prev && last.id !== prev.id)) { const i = main.querySelector('#ci'), v = i.value, f = document.activeElement === i; await V.chat(main); const j = main.querySelector('#ci'); j.value = v; if (f) j.focus(); }
    }, 5000);
  };

  V.ask = async main => {
    const asks = (await D.list('asks')).sort((a, b) => (a.solved - b.solved) || (b.votes.length - a.votes.length) || (b.at - a.at));
    main.innerHTML = '<div class="view"><h1>Ask the Crew</h1><div class="card"><textarea id="aq" placeholder="What do you need help with?" aria-label="Your question" style="min-height:60px"></textarea><div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn s" id="ap">Ask</button></div></div>' +
      asks.map(a => { const m = ui.mem(a.by) || { name: '?' }; return '<div class="card row" style="align-items:flex-start" data-id="' + a.id + '"><button class="re vote' + (a.votes.includes(ui.me.id) ? ' on' : '') + '" data-v aria-label="Upvote">▲<b>' + a.votes.length + '</b></button><div style="flex:1;cursor:pointer" data-o><div style="font-weight:600">' + ui.fmt(a.q) + '</div><div class="xs mut" style="margin-top:4px">' + ui.esc(m.name) + ' · ' + ui.ago(a.at) + ' · ' + a.answers.length + ' answer' + (a.answers.length === 1 ? '' : 's') + (a.solved ? ' · <span style="color:var(--acc)">✓ Solved</span>' : '') + '</div></div></div>'; }).join('') + ui.footer() + '</div>';
    main.querySelector('#ap').onclick = async () => { const q = main.querySelector('#aq').value.trim(); if (!q) return; await D.put('asks', { id: IC.uid(), by: ui.me.id, at: Date.now(), q, votes: [], solved: false, answers: [] }); V.ask(main); };
    main.querySelectorAll('[data-id]').forEach(el => { const a = asks.find(x => x.id === el.dataset.id);
      el.querySelector('[data-v]').onclick = async () => { const i = a.votes.indexOf(ui.me.id); i >= 0 ? a.votes.splice(i, 1) : a.votes.push(ui.me.id); await D.put('asks', a); V.ask(main); };
      el.querySelector('[data-o]').onclick = () => openAsk(a, () => V.ask(main)); });
  };
  function openAsk(a, done) {
    const can = a.by === ui.me.id || ui.me.role === 'admin';
    ui.modal('<h2>' + ui.fmt(a.q) + '</h2><div class="xs mut">' + ui.esc((ui.mem(a.by) || {}).name || '') + ' · ' + ui.ago(a.at) + '</div><div style="margin-top:10px">' + (a.answers.map(x => '<div class="cm"><b>' + ui.esc((ui.mem(x.by) || {}).name || '?') + '</b> ' + ui.fmt(x.text) + ' <span class="xs mut">' + ui.ago(x.at) + '</span></div>').join('') || '<div class="mut sm">No answers yet.</div>') + '</div><textarea id="an" placeholder="Your answer" aria-label="Your answer" style="margin-top:10px;min-height:60px"></textarea><div class="row" style="margin-top:8px">' + (can ? '<button class="btn g s" id="sv">' + (a.solved ? 'Reopen' : 'Mark solved') + '</button>' : '') + '<span class="sp"></span><button class="btn s" id="sa">Answer</button></div>', (md, close) => {
      md.querySelector('#sa').onclick = async () => { const t = md.querySelector('#an').value.trim(); if (!t) return; a.answers.push({ id: IC.uid(), by: ui.me.id, text: t, at: Date.now() }); await D.put('asks', a); close(); done(); openAsk(a, done); };
      const sv = md.querySelector('#sv'); if (sv) sv.onclick = async () => { a.solved = !a.solved; await D.put('asks', a); close(); done(); };
    });
  }

  V.more = async main => {
    const me = ui.me;
    main.innerHTML = '<div class="view"><h1>Command</h1><div class="card row">' + ui.av(me, 'l') + '<div style="flex:1"><h2 style="margin:0">' + ui.esc(me.name) + '</h2><div class="mut sm">@' + ui.esc(me.handle) + (me.role === 'admin' ? ' · Admin' : '') + '</div></div><button class="btn g s" data-go="me">Edit</button></div>' +
      '<div class="card list">' +
      '<div class="it"><div style="flex:1"><b>Theme worlds</b><div class="xs mut">' + IC.scene.THEMES.length + ' worlds to travel</div></div><button class="btn g s" id="th">Open</button></div>' +
      '<div class="it"><div style="flex:1"><b>Circles</b><div class="xs mut">Your own invite-only groups</div></div><button class="btn g s" data-go="circles">Open</button></div>' +
      '<div class="it"><div style="flex:1"><b>Sound effects</b><div class="xs mut">Each theme world has its own sounds</div></div><button class="btn g s" id="sx">' + (IC.sound.muted() ? 'Turn on' : 'Turn off') + '</button></div>' +
      '<div class="it"><div style="flex:1"><b>Add to home screen</b><div class="xs mut">Install The Inner Circle like an app</div></div><button class="btn g s" id="ih">How</button></div>' +
      '<div class="it"><div style="flex:1"><b>Voice on Discord</b><div class="xs mut">' + (C.discord.inviteUrl ? 'Private server ready' : 'Not set up yet') + '</div></div><button class="btn g s" id="vc">Open</button></div>' +
      (me.role === 'admin' ? '<div class="it"><div style="flex:1"><b>Admin · Invites & members</b><div class="xs mut">Create, revoke, approve</div></div><button class="btn g s" data-go="admin">Open</button></div>' : '') +
      '<div class="it"><div style="flex:1"><b>Privacy & demo mode</b><div class="xs mut">How your data is stored</div></div><button class="btn g s" id="pv">Read</button></div>' +
      '<div class="it"><div style="flex:1"><b>Sign out</b><div class="xs mut">Return to the door</div></div><button class="btn g s" id="so">Sign out</button></div></div>' +
      '<div class="xs mut" style="text-align:center">The Inner Circle v' + C.version + '</div>' + ui.footer() + '</div>';
    main.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
    main.querySelector('#th').onclick = themes; main.querySelector('#vc').onclick = voice; main.querySelector('#pv').onclick = privacy;
    main.querySelector('#sx').onclick = () => { IC.sound.toggle(); const mu = document.querySelector('#mu'); if (mu) mu.innerHTML = svg(IC.sound.muted() ? 'mute' : 'snd'); V.more(main); };
    main.querySelector('#ih').onclick = install;
    main.querySelector('#so').onclick = async () => { await D.logout(); door(); };
  };
  let deferredInstall = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
  function install() {
    if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; return; }
    ui.modal('<h2>Add to home screen</h2><div class="row" style="gap:14px;align-items:flex-start"><img src="img/icon-192.png" alt="" width="72" height="72" style="border-radius:16px"><div class="sm"><p style="margin-top:0"><b>iPhone (Safari):</b> tap the Share button, then <b>Add to Home Screen</b>.</p><p><b>Android (Chrome):</b> tap the ⋮ menu, then <b>Add to Home screen</b> or <b>Install app</b>.</p></div></div>');
  }
  function privacy() {
    if (D.mode === 'supabase') return ui.modal('<h2>Privacy</h2><p class="sm">The Inner Circle is members only. Every member was invited with a single-use code and approved by the admin. The server only lets approved members read posts, photos, chat, questions and the member list.</p><p class="sm">Diary entries are checked by the server too: private entries are visible only to you, shared entries only to the members you choose, and all-member entries to approved members.</p><p class="sm">Photos and videos are stored in a private bucket and opened with short-lived links. No analytics, no trackers, no ads. YouTube videos load only when you tap them.</p>');
    ui.modal('<h2>Privacy & demo mode</h2><p class="sm">This first version runs in <b>demo mode</b>. Everything you post, upload or change is saved only in this browser on this device (local storage and IndexedDB). Nothing goes to a server, and other members cannot see it yet.</p><p class="sm">The website itself is publicly reachable, so it is <b>not locked down yet</b>. Real member-only access arrives when a private backend is connected and enforces it.</p><p class="sm">No analytics, no trackers, no ads. YouTube videos load only when you tap them.</p>');
  }
  function voice() {
    const d = C.discord;
    ui.modal('<h2>Voice on Discord</h2>' + (d.inviteUrl || d.widgetUrl ? '<p class="sm">Jump into the private voice channel.</p>' + (d.inviteUrl ? '<a class="btn" style="display:inline-block;text-decoration:none" href="' + ui.esc(d.inviteUrl) + '" target="_blank" rel="noopener noreferrer">Open Discord</a>' : '') + (d.widgetUrl ? '<iframe src="' + ui.esc(d.widgetUrl) + '" title="Discord" style="width:100%;height:420px;border:0;border-radius:12px;margin-top:12px" sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"></iframe>' : '')
      : '<p class="sm">Voice is not connected yet. Once Fred adds the private Discord server invite, this button opens the voice channel in the Discord app.</p><button class="btn" disabled>Open Discord</button>'));
  }
  function themes() {
    const ct = localStorage.getItem('ic.theme') || 'galaxy';
    ui.modal('<h2>Theme worlds</h2><div class="tgrid">' + IC.scene.THEMES.map(t => '<button class="th' + (t.id === ct ? ' on' : '') + '" data-t="' + t.id + '"><div class="im" style="background-image:url(img/' + t.id + '.webp)"></div><div class="nm">' + ui.esc(t.name) + '</div><div class="ds">' + ui.esc(t.ds) + '</div></button>').join('') + '</div>', (md, close) => {
      md.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { IC.scene.setTheme(b.dataset.t); IC.scene.warp(); close(); IC.sound.play('theme'); go(cur); });
    });
  }

  V.me = async main => {
    const m = JSON.parse(JSON.stringify(ui.me)); m.socials = m.socials || {};
    const SW = ['#f2c14e', '#ff5f7e', '#c79bff', '#7fe0a8', '#9ad1ff', '#ffb347', '#86ecff', '#ff6fb5'];
    main.innerHTML = '<div class="view"><h1>My Profile</h1><div class="card col"><div class="row">' + '<span id="avp">' + ui.av(m, 'l') + '</span><div class="col"><button class="btn g s" id="avb">Change photo</button>' + (m.avatar ? '<button class="btn g s" id="avr">Remove photo</button>' : '') + '</div><input type="file" id="avf" accept="image/*" hidden></div>' +
      '<label for="nm">Display name</label><input type="text" id="nm" maxlength="30" value="' + ui.esc(m.name) + '">' +
      '<label for="hd">Handle (for @mentions)</label><input type="text" id="hd" maxlength="24" value="' + ui.esc(m.handle) + '">' +
      '<label for="md">Status</label><input type="text" id="md" maxlength="40" value="' + ui.esc(m.mood || '') + '">' +
      '<label for="bi">Bio</label><textarea id="bi" maxlength="300">' + ui.esc(m.bio || '') + '</textarea>' +
      '<label>Star color</label><div class="row wrap" id="sw">' + SW.map(c => '<button class="chip' + (c === m.accent ? ' on' : '') + '" data-c="' + c + '" aria-label="Color ' + c + '"><span style="display:inline-block;width:16px;height:16px;border-radius:50%;background:' + c + '"></span></button>').join('') + '</div></div>' +
      '<div class="card col"><div class="sec">Social links</div><div class="xs mut">Enter a handle (like @name) or a full link. They show as icons on your profile and open in a new tab.</div>' +
      SOC.map(s => '<div class="row"><span class="soc" aria-hidden="true">' + s[2] + '</span><input type="text" data-s="' + s[0] + '" placeholder="' + s[1] + (s[0] === 'website' || s[0] === 'discord' ? ' (link or name)' : ' handle') + '" aria-label="' + s[1] + '" value="' + ui.esc(m.socials[s[0]] || '') + '"></div>').join('') + '</div>' +
      '<div class="row"><button class="btn g" id="cn">Cancel</button><span class="sp"></span><button class="btn" id="sv">Save profile</button></div>' + ui.footer() + '</div>';
    const $ = s => main.querySelector(s);
    $('#avb').onclick = () => $('#avf').click();
    $('#avf').onchange = async e => { const f = e.target.files[0]; if (!f) return; const r = await IC.photos.compress(f, 256, 0.8); m.avatar = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(r.blob); }); $('#avp').innerHTML = ui.av(m, 'l'); };
    if ($('#avr')) $('#avr').onclick = () => { delete m.avatar; $('#avp').innerHTML = ui.av(m, 'l'); };
    main.querySelectorAll('#sw [data-c]').forEach(b => b.onclick = () => { m.accent = b.dataset.c; main.querySelectorAll('#sw .chip').forEach(x => x.classList.toggle('on', x === b)); $('#avp').innerHTML = ui.av(m, 'l'); });
    $('#cn').onclick = () => go('more');
    $('#sv').onclick = async () => {
      const h = $('#hd').value.trim().replace(/^@/, '');
      if (!/^[A-Za-z0-9_]{2,24}$/.test(h)) return ui.toast('Handle: 2–24 letters, numbers or _');
      if (ui.members.some(x => x.id !== m.id && x.handle.toLowerCase() === h.toLowerCase())) return ui.toast('That handle is taken.');
      m.name = $('#nm').value.trim() || m.name; m.handle = h; m.mood = $('#md').value.trim(); m.bio = $('#bi').value.trim();
      main.querySelectorAll('[data-s]').forEach(i => { const v = i.value.trim(); if (v && /^[a-z]+:/i.test(v) && !/^https?:\/\//i.test(v)) return; if (v) m.socials[i.dataset.s] = v; else delete m.socials[i.dataset.s]; });
      await D.saveMember(m); ui.toast('Profile saved'); go('more');
    };
  };

  V.admin = async main => {
    if (ui.me.role !== 'admin') return go('more');
    const inv = await D.invites();
    const pend = ui.members.filter(m => m.status === 'pending'), act = ui.members.filter(m => m.status === 'approved');
    main.innerHTML = '<div class="view"><h1>Admin</h1>' + (D.mode === 'demo' ? '<div class="demo" style="margin-bottom:12px">Demo mode: invite codes work only in this browser. To try one, copy it, sign out, and enter it at the door. Then sign back in with the demo code to approve.</div>' : '') +
      '<div class="card"><div class="sec">Invite codes (single use)</div><div class="send" style="padding-top:0"><input type="text" id="nt" placeholder="Who is it for? (optional note)" maxlength="40" aria-label="Note"><button class="btn" id="mk">Create</button></div><div class="list" style="margin-top:8px">' +
      (inv.map(i => '<div class="it"><div style="flex:1;min-width:0"><span class="code">' + i.code + '</span><div class="xs mut">' + ui.esc(i.note || '—') + ' · ' + (i.state === 'used' ? 'used by @' + ui.esc((ui.mem(i.usedBy) || { handle: 'removed' }).handle) : i.state) + ' · ' + ui.ago(i.at) + '</div></div>' + (i.state === 'active' ? '<button class="btn g s" data-cp="' + i.code + '">Copy</button><button class="btn g s" data-rv="' + i.code + '">Revoke</button>' : '') + '</div>').join('') || '<div class="mut sm">No invites yet.</div>') + '</div></div>' +
      '<div class="card"><div class="sec">Waiting for approval (' + pend.length + ')</div><div class="list">' + (pend.map(m => '<div class="it">' + ui.av(m) + '<div style="flex:1">' + ui.esc(m.name) + ' <span class="mut sm">@' + ui.esc(m.handle) + '</span></div><button class="btn s" data-ap="' + m.id + '">Approve</button><button class="btn g s" data-rm="' + m.id + '">Deny</button></div>').join('') || '<div class="mut sm">Nobody waiting.</div>') + '</div></div>' +
      '<div class="card"><div class="sec">Members (' + act.length + ')</div><div class="list">' + act.map(m => '<div class="it">' + ui.av(m) + '<div style="flex:1">' + ui.esc(m.name) + ' <span class="mut sm">@' + ui.esc(m.handle) + (m.role === 'admin' ? ' · admin' : '') + '</span></div>' + (m.role !== 'admin' ? '<button class="btn g s" data-rm="' + m.id + '">Remove</button>' : '') + '</div>').join('') + '</div></div>' +
      (D.mode === 'demo' ? '<div class="card row"><div style="flex:1"><b>Reset demo</b><div class="xs mut">Wipes everything stored in this browser</div></div><button class="btn g s" id="rs">Reset</button></div>' : '') + ui.footer() + '</div>';
    main.querySelector('#mk').onclick = async () => { const i = await D.createInvite(main.querySelector('#nt').value.trim()); ui.toast('Invite created: ' + i.code, 4000); V.admin(main); };
    main.querySelectorAll('[data-cp]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.cp); ui.toast('Copied'); } catch (e) { ui.toast(b.dataset.cp, 5000); } });
    main.querySelectorAll('[data-rv]').forEach(b => b.onclick = async () => { await D.revokeInvite(b.dataset.rv); V.admin(main); });
    main.querySelectorAll('[data-ap]').forEach(b => b.onclick = async () => { await D.setStatus(b.dataset.ap, 'approved'); D.nudge && D.nudge('join'); const f = await refresh(); if (f) return celebrate(f); V.admin(main); });
    main.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (!confirm('Remove this member?')) return; await D.removeMember(b.dataset.rm); await refresh(); V.admin(main); });
    const rs = main.querySelector('#rs'); if (rs) rs.onclick = async () => { if (!confirm('Erase all demo data in this browser?')) return; await D.reset(); location.reload(); };
  };

  function pending() {
    app.innerHTML = '<div class="door"><div class="bx"><div style="color:#f2c14e">' + svg('logo', 44) + '</div><h1>CLEARANCE PENDING</h1><p class="sm">Your invite was accepted. An admin must approve you before you can enter The Inner Circle.</p><button class="btn" id="so">Back to the door</button></div>' + ui.footer() + '</div>';
    app.querySelector('#so').onclick = async () => { await D.logout(); door(); };
  }

  async function start() {
    await refresh();
    if (!ui.me) { if (D.mode === 'supabase' && await D.hasSession()) return doorSB('Signed in. Enter your invite code to finish joining.'); return door(); }
    if (ui.me.status !== 'approved') return pending();
    IC.scene.setTheme(localStorage.getItem('ic.theme') || 'galaxy');
    shell(); go(location.hash.slice(1) || 'chart');
  }
  D.init().then(start).catch(e => { app.innerHTML = '<div class="door"><div class="bx">Could not start: ' + ui.esc(e.message) + '</div></div>'; });
})();
