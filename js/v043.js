// The Inner Circle 0.4.3: one-tap invites for every member, trusted inviters, approval queue, envelope invite (email / GIF), easy copy.
// Works with or without the v043 database update: without it, the old admin-only invites keep working and nothing errors out.
(function () {
  'use strict';
  var IC = window.IC, D = IC.data, ui = IC.ui, E = IC.env, V = IC.V;
  var esc = function (s) { return ui.esc(s == null ? '' : String(s)); };
  var $ = function (r, s) { return r.querySelector(s); };
  // ---------------- data ----------------
  var LSK = 'ic.v1.v043';
  var dget = function () { try { return JSON.parse(localStorage.getItem(LSK)) || { flags: {}, by: {} }; } catch (e) { return { flags: {}, by: {} }; } };
  var dset = function (o) { localStorage.setItem(LSK, JSON.stringify(o)); };
  var noMigDemo = function () { return D.mode === 'demo' && localStorage.getItem('ic.demoNoV043') === '1'; };
  var sb = function () { return D.client && D.client(); };
  var chk = function (r) { if (r.error) throw new Error(r.error.message); return r.data; };
  var capsCache = null;
  if (D.mode === 'demo') { // demo only: add Legend (the trusted-inviter example) once
    try { var k = 'ic.v1.members', ms = JSON.parse(localStorage.getItem(k) || '[]'), st = dget();
      if (ms.length && !ms.some(function (m) { return m.id === 'legend'; }) && !st.legendDone) {
        ms.push({ id: 'legend', name: 'Legend', handle: 'legend', role: 'member', status: 'approved', bio: '', mood: '', accent: '#ffd27a', socials: {}, star: [140, -90] });
        localStorage.setItem(k, JSON.stringify(ms)); var ls = JSON.parse(localStorage.getItem('ic.v1.links') || '[]'); ls.push(['fred', 'legend']); localStorage.setItem('ic.v1.links', JSON.stringify(ls));
        st.flags.legend = { trusted: true, canInvite: true }; st.legendDone = 1; dset(st);
      } } catch (e) { }
  }
  var A = IC.inv = {
    async caps() {
      var me = ui.me || {}, admin = me.role === 'admin' && me.status === 'approved';
      var legacy = { legacy: true, member: me.status === 'approved', admin: admin, trusted: admin, can_invite: admin };
      if (D.mode === 'demo') { if (noMigDemo()) return legacy; var f = dget().flags[me.id] || {}; return { v: 43, member: legacy.member, admin: admin, trusted: admin || !!f.trusted, can_invite: admin || f.canInvite !== false }; }
      if (capsCache && capsCache.id === me.id && Date.now() - capsCache.at < 30000) return capsCache.c;
      var c; try { var r = await sb().rpc('invite_caps'); c = r.error || !r.data || r.data.v !== 43 ? legacy : r.data; } catch (e) { c = legacy; }
      capsCache = { id: me.id, at: Date.now(), c: c }; return c;
    },
    async create(note) {
      var c = await A.caps(); note = (note || '').slice(0, 40);
      if (c.legacy) { if (!c.admin) throw new Error('Member invites switch on after the next server update.'); return (await D.createInvite(note)).code; }
      if (!c.can_invite) throw new Error('Invites are switched off for your account.');
      if (D.mode === 'demo') { var mine = await A.mine(); if (mine.filter(function (i) { return i.state === 'active'; }).length >= 10) throw new Error('You already have 10 unused codes. Revoke one first.'); var i = await D.createInvite(note); var s = dget(); s.by[i.code] = ui.me.id; dset(s); return i.code; }
      return chk(await sb().rpc('member_invite', { p_note: note }));
    },
    async mine() {
      var c = await A.caps(), me = ui.me.id;
      if (D.mode === 'demo') { var by = dget().by; return (await D.invites()).filter(function (i) { return (by[i.code] || 'fred') === me; }); }
      if (c.legacy) return c.admin ? D.invites() : [];
      return chk(await sb().from('invites').select('code,note,state,created_at,used_by').eq('created_by', me).order('created_at', { ascending: false })).map(function (r) { return { code: r.code, note: r.note, state: r.state, at: Date.parse(r.created_at), usedBy: r.used_by }; });
    },
    async pending() {
      var c = await A.caps(); if (!c.trusted) return [];
      if (D.mode === 'supabase' && !c.legacy) return chk(await sb().rpc('pending_members')).map(function (r) { return { id: r.id, name: r.name, handle: r.handle, by: r.invited_by, byHandle: r.invited_by_handle }; });
      var inv = await D.invites(), by = dget().by;
      return ui.members.filter(function (m) { return m.status === 'pending'; }).map(function (m) { var i = inv.find(function (x) { return x.usedBy === m.id; }), b = i ? (by[i.code] || 'fred') : null, bm = b && ui.mem(b); return { id: m.id, name: m.name, handle: m.handle, by: b, byHandle: bm ? bm.handle : '' }; });
    },
    async review(id, ok) {
      var c = await A.caps(); if (!c.trusted) throw new Error('Only Fred or a trusted inviter can approve.');
      if (D.mode === 'supabase' && !c.legacy) await sb().rpc('review_pending', { p_member: id, p_ok: !!ok }).then(chk);
      else if (ok) await D.setStatus(id, 'approved'); else await D.removeMember(id);
      try { ui.members = await IC.ext.mask(await D.members()); } catch (e) { }
      if (ok && D.nudge) D.nudge('join');
    },
    async flags() {
      if (D.mode === 'demo') return dget().flags;
      var o = {}; chk(await sb().rpc('inviter_flags')).forEach(function (r) { o[r.id] = { trusted: r.trusted_inviter, canInvite: r.can_invite }; }); return o;
    },
    async setFlags(id, trusted, canInvite) {
      if (D.mode === 'demo') { var s = dget(), f = s.flags[id] = s.flags[id] || { trusted: false, canInvite: true }; if (trusted != null) f.trusted = trusted; if (canInvite != null) f.canInvite = canInvite;
        if (canInvite === false) { var inv = JSON.parse(localStorage.getItem('ic.v1.invites') || '[]'); inv.forEach(function (i) { if (s.by[i.code] === id && i.state === 'active') i.state = 'revoked'; }); localStorage.setItem('ic.v1.invites', JSON.stringify(inv)); }
        dset(s); return; }
      chk(await sb().rpc('admin_set_inviter', { p_member: id, p_trusted: trusted, p_can_invite: canInvite }));
    }
  };
  // Demo: people invited by Fred or a trusted inviter get in at once; anyone else's invitees wait (same rule as the server).
  if (D.mode === 'demo' && D.enter) {
    var enter0 = D.enter.bind(D);
    D.enter = async function (code) {
      var cd = String(code || '').trim().toUpperCase(), by = dget().by[cd] || 'fred';
      var r = await enter0(code);
      if (r.ok && r.id && r.id !== 'fred' && !noMigDemo()) {
        var ms = JSON.parse(localStorage.getItem('ic.v1.members') || '[]'), m = ms.find(function (x) { return x.id === r.id; }), f = dget().flags[by] || {};
        if (m) { m.status = (by === 'fred' || f.trusted) ? 'approved' : 'pending'; localStorage.setItem('ic.v1.members', JSON.stringify(ms)); }
        var ls = JSON.parse(localStorage.getItem('ic.v1.links') || '[]').map(function (l) { return l[0] === 'fred' && l[1] === r.id ? [by, r.id] : l; }); localStorage.setItem('ic.v1.links', JSON.stringify(ls));
      }
      return r;
    };
  }
  // ---------------- UI helpers ----------------
  var codeBox = function (code, big) { return '<div class="icode' + (big ? ' big' : '') + '" data-codebox><button type="button" class="bigcode" data-copy="' + esc(code) + '" aria-label="Invite code ' + esc(code) + '. Tap to copy.">' + esc(code) + '</button><button type="button" class="btn copyb" data-copy="' + esc(code) + '">Copy</button></div>'; };
  var wireCopy = function (root) { root.querySelectorAll('[data-copy]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); var box = b.closest('[data-codebox]'), btn = box ? box.querySelector('.copyb') : b; E.copy(b.dataset.copy, btn || b); }; }); };
  var shareText = function (code) { return 'You are invited to The Inner Circle. Tap to open your envelope: ' + E.link(code); };
  function sendPanel(code) {
    return '<div class="sendp"><div class="sec">Your new invite</div>' + codeBox(code, true) +
      '<div class="xs mut" style="margin:6px 0 10px">Single use. It stops working once someone uses it.</div>' +
      '<div class="sec">Send it as an envelope</div><div class="envrow"><img src="img/env/closed.webp" alt="Red envelope sealed with the black and gold IC wax seal" class="envthumb"><div class="envbtns">' +
      '<button class="btn" data-act="gif">Text or share as GIF</button><button class="btn g" data-act="mail">Email invite</button><button class="btn g" data-act="share">Share link</button><button class="btn g" data-act="link">Copy link</button><button class="btn g" data-act="view">Preview envelope</button></div></div>' +
      '<div class="gifout" hidden></div><div class="xs mut" style="margin-top:8px">The link opens a sealed envelope. When they tap it, the seal breaks and the card shows this code.</div></div>';
  }
  function wireSend(root, code) {
    wireCopy(root);
    var link = E.link(code), out = $(root, '.gifout');
    root.querySelectorAll('[data-act]').forEach(function (b) { b.onclick = async function () {
      var a = b.dataset.act;
      if (a === 'link') return E.copy(link, b);
      if (a === 'view') return window.open(link, '_blank', 'noopener');
      if (a === 'mail') { location.href = 'mailto:?subject=' + encodeURIComponent('You are invited to The Inner Circle') + '&body=' + encodeURIComponent('You have been invited to The Inner Circle.\n\nOpen your envelope here:\n' + link + '\n\nThe code inside works once.'); return; }
      if (a === 'share') { if (navigator.share) { try { await navigator.share({ title: 'The Inner Circle', text: 'You are invited to The Inner Circle. Tap to open your envelope:', url: link }); } catch (e) { } } else E.copy(link, b); return; }
      if (a === 'gif') {
        var t0 = b.textContent; b.disabled = true; b.textContent = 'Making the GIF…';
        try {
          var blob = await E.gif(code), file = new File([blob], 'inner-circle-invite.gif', { type: 'image/gif' }), url = URL.createObjectURL(blob);
          out.hidden = false; out.innerHTML = '<img src="' + url + '" alt="Envelope opening and showing the invite code" class="gifprev"><div class="xs mut">' + Math.round(blob.size / 1024) + ' KB GIF</div><div class="row wrap" style="gap:8px;margin-top:6px"><a class="btn g s" download="inner-circle-invite.gif" href="' + url + '">Download GIF</a><button class="btn g s" data-l>Copy link</button></div>';
          $(out, '[data-l]').onclick = function () { E.copy(link, this); };
          var shared = false;
          if (navigator.canShare && navigator.share) { try { if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'The Inner Circle', text: shareText(code) }); shared = true; } } catch (e) { shared = e && e.name === 'AbortError'; } }
          if (!shared) { var dl = document.createElement('a'); dl.href = url; dl.download = 'inner-circle-invite.gif'; document.body.appendChild(dl); dl.click(); dl.remove(); await E.copy(link); ui.toast('GIF saved. The link is copied too: paste it with the GIF in your text.', 5000); }
        } catch (e) { ui.toast('Could not make the GIF: ' + e.message); }
        b.disabled = false; b.textContent = t0;
      }
    }; });
  }
  function codeRow(i, canRevoke) {
    var used = i.state === 'used', who = used ? ('used by @' + esc((ui.mem(i.usedBy) || { handle: 'someone' }).handle)) : i.state;
    return '<div class="it invrow"><div style="flex:1;min-width:0">' + (i.state === 'active' ? codeBox(i.code) : '<span class="code mut">' + esc(i.code) + '</span>') + '<div class="xs mut">' + esc(i.note || '—') + ' · ' + who + ' · ' + ui.ago(i.at) + '</div></div>' +
      (i.state === 'active' ? '<div class="col" style="gap:6px"><button class="btn g s" data-send="' + esc(i.code) + '">Send</button>' + (canRevoke ? '<button class="btn g s" data-rv="' + esc(i.code) + '">Revoke</button>' : '') + '</div>' : '') + '</div>';
  }
  function pendRow(p) { return '<div class="it"><div style="flex:1;min-width:0"><b>@' + esc(p.handle) + '</b><div class="xs mut">' + (p.byHandle ? 'invited by @' + esc(p.byHandle) : 'invited') + '</div></div><button class="btn s" data-ap="' + esc(p.id) + '">Approve</button><button class="btn g s" data-dn="' + esc(p.id) + '">Deny</button></div>'; }
  function wirePend(root, again) {
    root.querySelectorAll('[data-ap],[data-dn]').forEach(function (b) { b.onclick = async function () { var ok = !!b.dataset.ap, id = b.dataset.ap || b.dataset.dn;
      if (!ok && !(await ui.confirmSheet('Deny this person?', 'They will not get in. Their invite code is already used.', 'Deny'))) return;
      try { await A.review(id, ok); ui.toast(ok ? 'Approved. Welcome them in!' : 'Denied.'); IC.notes && IC.notes.refresh && IC.notes.refresh(); again(); } catch (e) { ui.toast(e.message); } }; });
  }
  // ---------------- the Invite sheet ----------------
  var openInvite = IC.openInvite = async function (focusCode) {
    var c = await A.caps();
    if (!c.can_invite) return ui.modal('<h2>Invite someone</h2><p class="sm">' + (c.legacy ? 'Invites for every member switch on after Fred\'s next server update. Until then, ask Fred for a code.' : 'Fred has switched invites off for your account. Ask him if you think that is a mistake.') + '</p>' + ui.footer());
    var rule = c.trusted ? 'People you invite get in right away.' : 'People you invite wait until Fred or a trusted inviter approves them.';
    ui.modal('<h2>Invite someone</h2><p class="sm mut" style="margin-top:-4px">' + rule + '</p><div class="send" style="padding:0"><input type="text" id="int" placeholder="Who is it for? (optional)" maxlength="40" aria-label="Who is it for"></div><button class="btn invbig" id="inmk">✉ Make an invite code</button><div id="inres"></div><div id="inlist"></div><div id="inpend"></div>' + ui.footer(), function (md, close) {
      var res = $(md, '#inres');
      var show = function (code) { res.innerHTML = sendPanel(code); wireSend(res, code); res.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
      var draw = async function () {
        var mine = []; try { mine = await A.mine(); } catch (e) { }
        $(md, '#inlist').innerHTML = '<div class="sec" style="margin-top:14px">Your invite codes</div><div class="list">' + (mine.map(function (i) { return codeRow(i, true); }).join('') || '<div class="mut sm">None yet.</div>') + '</div>';
        wireCopy($(md, '#inlist'));
        md.querySelectorAll('#inlist [data-send]').forEach(function (b) { b.onclick = function () { show(b.dataset.send); }; });
        md.querySelectorAll('#inlist [data-rv]').forEach(function (b) { b.onclick = async function () { await D.revokeInvite(b.dataset.rv); ui.toast('Revoked.'); draw(); }; });
        if (c.trusted) { var p = []; try { p = await A.pending(); } catch (e) { }
          $(md, '#inpend').innerHTML = '<div class="sec" style="margin-top:14px">Waiting for approval (' + p.length + ')</div><div class="list">' + (p.map(pendRow).join('') || '<div class="mut sm">Nobody waiting.</div>') + '</div>'; wirePend($(md, '#inpend'), draw); }
      };
      $(md, '#inmk').onclick = async function () { var b = this; b.disabled = true; try { var code = await A.create($(md, '#int').value.trim()); $(md, '#int').value = ''; show(code); IC.sound && IC.sound.play('ok'); await draw(); } catch (e) { ui.toast(e.message); } b.disabled = false; };
      draw(); if (focusCode) show(focusCode);
    });
  };
  // ---------------- header button, Command row, door prefill ----------------
  function decorate() {
    var hdr = document.querySelector('header.hdr'); if (hdr && !$(hdr, '#invb') && ui.me && ui.me.status === 'approved') {
      var nb = $(hdr, '#nb'), b = document.createElement('button'); b.className = 'ib invb'; b.id = 'invb'; b.type = 'button'; b.title = 'Invite someone'; b.setAttribute('aria-label', 'Invite someone');
      b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6.5L20.5 7"/></svg><span class="mlb">INVITE</span>';
      b.onclick = function () { openInvite(); }; hdr.insertBefore(b, nb || null);
    }
    var code = document.querySelector('.door #code');
    if (code && !code.value) { var p = null; try { p = sessionStorage.getItem('ic.prefill'); } catch (e) { } if (p) { code.value = p; try { sessionStorage.removeItem('ic.prefill'); } catch (e) { } var g = document.querySelector('.door #go'); g && g.focus(); } }
  }
  new MutationObserver(decorate).observe(document.getElementById('app'), { childList: true, subtree: true }); decorate();
  var more0 = V.more;
  V.more = async function (main) {
    await more0(main); var c = await A.caps(), list = main.querySelector('.card.list'); if (!list) return;
    var h = '<div class="it invite-row"><div style="flex:1"><b>Invite someone</b><div class="xs mut">One tap makes a single-use code you can copy, text or send as an envelope</div></div><button class="btn s" id="invm">✉ Invite</button></div>';
    if (c.trusted && !c.admin) { var n = 0; try { n = (await A.pending()).length; } catch (e) { } h += '<div class="it"><div style="flex:1"><b>Waiting for approval</b><div class="xs mut">' + n + ' waiting · you are a trusted inviter</div></div><button class="btn g s" id="invp">Open</button></div>'; }
    list.insertAdjacentHTML('afterbegin', h); $(main, '#invm').onclick = function () { openInvite(); }; var ip = $(main, '#invp'); if (ip) ip.onclick = function () { openInvite(); };
  };
  // ---------------- Admin page: big copy, send, trusted inviter switches ----------------
  var admin0 = V.admin;
  V.admin = async function (main) {
    await admin0(main); if (!ui.me || ui.me.role !== 'admin') return;
    var c = await A.caps();
    main.querySelectorAll('span.code').forEach(function (s) { var it = s.closest('.it'), cp = it && it.querySelector('[data-cp]'); if (!cp) return; var code = cp.dataset.cp; it.classList.add('invrow'); s.outerHTML = codeBox(code); cp.outerHTML = '<button class="btn g s" data-send="' + esc(code) + '">Send</button>'; });
    wireCopy(main);
    main.querySelectorAll('[data-send]').forEach(function (b) { b.onclick = function () { openInvite(b.dataset.send); }; });
    var mk = $(main, '#mk'); if (mk) mk.onclick = async function () { try { var i = await D.createInvite($(main, '#nt').value.trim()); await V.admin(main); openInvite(i.code); } catch (e) { ui.toast(e.message); } };
    var cards = main.querySelectorAll('.card'), memCard = Array.prototype.find.call(cards, function (x) { var s = x.querySelector('.sec'); return s && /^Members/.test(s.textContent); });
    if (!memCard) return;
    if (c.legacy) { memCard.insertAdjacentHTML('beforebegin', '<div class="card"><div class="sec">Trusted inviters</div><div class="sm mut">Invites for every member, trusted inviters and the approval queue switch on after the 0.4.3 database update is applied. Until then only you make codes, as before.</div></div>'); return; }
    var fl = {}; try { fl = await A.flags(); } catch (e) { }
    memCard.insertAdjacentHTML('afterbegin', '<div class="xs mut" style="margin-bottom:6px"><b>Trusted inviter</b>: people they invite get in at once, and they can approve the waiting list. They cannot remove members. <b>Can invite</b>: off stops their invites and revokes their unused codes.</div>');
    memCard.querySelectorAll('[data-rm]').forEach(function (b) {
      var id = b.dataset.rm, f = fl[id] || { trusted: false, canInvite: true }, box = b.closest('.it').querySelector('div[style*="flex:1"]');
      box.insertAdjacentHTML('beforeend', '<div class="row wrap invflags"><label class="row tgl"><input type="checkbox" data-tr="' + esc(id) + '"' + (f.trusted ? ' checked' : '') + '><span class="sm">Trusted inviter</span></label><label class="row tgl"><input type="checkbox" data-ci="' + esc(id) + '"' + (f.canInvite !== false ? ' checked' : '') + '><span class="sm">Can invite</span></label></div>');
    });
    memCard.querySelectorAll('[data-tr],[data-ci]').forEach(function (i) { i.onchange = async function () { var tr = i.dataset.tr; try { await A.setFlags(tr || i.dataset.ci, tr ? i.checked : null, tr ? null : i.checked); capsCache = null; ui.toast(tr ? (i.checked ? 'Trusted inviter on.' : 'Trust revoked.') : (i.checked ? 'Invites allowed.' : 'Invites switched off and unused codes revoked.')); } catch (e) { i.checked = !i.checked; ui.toast(e.message); } }; });
  };
  // ---------------- notifications: tell Fred and trusted inviters someone is waiting ----------------
  if (IC.notes && IC.notes.collect) {
    var col0 = IC.notes.collect.bind(IC.notes);
    IC.notes.collect = async function () {
      var out = await col0(); try { var c = await A.caps(); if (c.trusted) (await A.pending()).forEach(function (p) { out.push({ t: '@' + esc(p.handle) + ' is waiting for approval' + (p.byHandle ? ' (invited by @' + esc(p.byHandle) + ')' : ''), acts: [['Approve', function () { return A.review(p.id, true); }], ['Deny', function () { return A.review(p.id, false); }]] }); }); } catch (e) { }
      return out;
    };
  }
})();
