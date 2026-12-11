// Member circles: a member asks Fred for their own invite-only circle; once approved it gets its own board and codes.
(function () {
  const ui = new Proxy({}, { get: (_, k) => IC.ui[k] }), X = () => IC.ext, snd = e => IC.sound && IC.sound.play(e), esc = s => ui.esc(s), $ = (el, s) => el.querySelector(s);
  const CC = IC.circles = { cur: null };
  const TYPES = ['Family', 'Friends', 'Relatives', 'Work', 'Church'];
  CC.filter = '';
  const tag = c => '<span class="ctype">' + esc(c.type || 'Friends') + '</span>';
  const soon = () => '<div class="card soon"><b>' + IC.gw().G + ' are coming soon.</b><div class="sm mut">They switch on after a database update. Check back shortly.</div></div>';
  CC.view = async main => {
    const ready = await X().ready('circles').catch(() => false);
    if (!ready) { main.innerHTML = '<div class="view"><h1>' + IC.gw().G + '</h1>' + soon() + ui.footer() + '</div>'; return; }
    const me = ui.me.id, cs = await X().circles(), admin = ui.me.role === 'admin';
    const appr = cs.filter(c => c.status === 'approved'); const inC = admin ? await Promise.all(appr.map(c => c.owner === me ? true : X().roster(c.id).then(r => r.some(x => x.member === me)).catch(() => false))) : appr.map(() => true);
    const allMine = appr.filter((c, i) => inC[i]), types = [...new Set(allMine.map(c => c.type || 'Friends'))].sort(), mine = allMine.filter(c => !CC.filter || (c.type || 'Friends') === CC.filter).sort((a, b) => (a.type || '').localeCompare(b.type || '') || a.name.localeCompare(b.name)), myReq = cs.filter(c => c.owner === me && c.status !== 'approved'), queue = admin ? cs.filter(c => c.status === 'pending') : [];
    main.innerHTML = '<div class="view"><h1>' + IC.gw().G + '</h1><div class="sm mut">Smaller invite-only groups inside The Inner Circle. Each one’s board is private to its members.</div>' +
      '<div class="card"><div class="sec">Your ' + IC.gw().g + '</div>' + (types.length > 1 ? '<div class="row wrap" style="margin-bottom:8px" role="group" aria-label="Filter by type"><button class="chip' + (CC.filter ? '' : ' on') + '" data-f="">All types</button>' + types.map(t => '<button class="chip' + (CC.filter === t ? ' on' : '') + '" data-f="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>' : '') + '<div class="list">' + (mine.map(c => '<div class="it tap" data-o="' + c.id + '"><div style="flex:1;min-width:0"><b>' + esc(c.name) + '</b> ' + tag(c) + '<div class="xs mut">' + (c.owner === me ? 'You run this ' + IC.gw().s + '' : 'Run by ' + esc((ui.mem(c.owner) || {}).name || '?')) + (c.about ? ' · ' + esc(c.about.slice(0, 60)) : '') + '</div></div><span>›</span></div>').join('') || '<div class="mut sm">None yet.</div>') + '</div>' +
      '<div class="row wrap" style="margin-top:10px"><button class="btn s" id="rq">Start a ' + IC.gw().s + '</button><button class="btn g s" id="jn">Join with a code</button></div></div>' +
      (myReq.length ? '<div class="card"><div class="sec">Your requests</div>' + myReq.map(c => '<div class="it"><div style="flex:1"><b>' + esc(c.name) + '</b> ' + tag(c) + '<div class="xs mut">' + (c.status === 'pending' ? 'Waiting for Fred to take a look' : 'Not this time' + (c.note ? ': ' + esc(c.note) : '')) + '</div></div></div>').join('') + '</div>' : '') +
      (admin ? '<div class="card"><div class="sec">' + IC.gw().S + ' requests (' + queue.length + ')</div>' + (queue.map(c => '<div class="req"><b>' + esc(c.name) + '</b> ' + tag(c) + ' <span class="xs mut">from ' + esc((ui.mem(c.owner) || {}).name || '?') + ' · ' + ui.ago(c.at) + '</span>' + (c.about ? '<div class="sm">' + esc(c.about) + '</div>' : '') + Object.entries({ who: 'About them', how: 'How you know each other', crew: 'Who’s coming', vibe: 'What it’s for' }).filter(([k]) => c.intro[k]).map(([k, l]) => '<div class="sm"><span class="mut">' + l + ':</span> ' + esc(c.intro[k]) + '</div>').join('') + '<div class="row" style="margin-top:6px"><input type="text" placeholder="Note back (optional)" maxlength="300" data-n="' + c.id + '" aria-label="Note back"><button class="btn s" data-ok="' + c.id + '">Approve</button><button class="btn g s" data-no="' + c.id + '">Decline</button></div></div>').join('') || '<div class="mut sm">Nothing waiting.</div>') + '</div>' : '') + ui.footer() + '</div>';
    main.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { CC.filter = b.dataset.f; CC.view(main); });
    main.querySelectorAll('[data-o]').forEach(el => el.onclick = () => { CC.cur = el.dataset.o; IC.go('circle'); });
    $(main, '#rq').onclick = () => request(() => CC.view(main));
    $(main, '#jn').onclick = async () => { const k = await ui.prompt('Join a ' + IC.gw().s + '', '' + IC.gw().S + ' code (from the owner)'); if (!k) return; try { const id = await X().joinCircle(k); snd('ok'); ui.toast('You’re in!'); CC.cur = id; IC.go('circle'); } catch (e) { snd('err'); ui.toast(e.message); } };
    const rev = async (id, ok) => { try { await X().reviewCircle(id, ok, (main.querySelector('[data-n="' + id + '"]') || {}).value || ''); snd(ok ? 'ok' : 'close'); ui.toast(ok ? '' + IC.gw().S + ' approved.' : 'Request declined.'); CC.view(main); } catch (e) { ui.toast(e.message); } };
    main.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => rev(b.dataset.ok, true));
    main.querySelectorAll('[data-no]').forEach(b => b.onclick = () => rev(b.dataset.no, false));
  };
  function request(done) {
    const f = (id, l, ph, ta) => '<label for="' + id + '">' + l + '</label>' + (ta ? '<textarea id="' + id + '" maxlength="600" placeholder="' + esc(ph) + '"></textarea>' : '<input type="text" id="' + id + '" maxlength="' + (id === 'cn' ? 40 : 300) + '" placeholder="' + esc(ph) + '">');
    ui.modal('<h2>Start your own ' + IC.gw().s + '</h2><p class="sm mut">Tell Fred a little about it, like you would over coffee. He takes a look before it opens.</p><div class="col">' +
      f('cn', 'What should we call it?', 'e.g. Sunday Grillers') +
      '<label>What kind of ' + IC.gw().s + '?</label><div class="row wrap" id="ct">' + TYPES.map((t, i) => '<button class="chip' + (i === 1 ? ' on' : '') + '" data-t="' + t + '">' + t + '</button>').join('') + '<button class="chip" data-t="">Custom…</button></div><input type="text" id="cx" maxlength="24" placeholder="Your own label, e.g. Fishing Buddies" aria-label="Custom type" style="display:none;margin-top:6px">' +
      f('cw', 'So, who are you? A line or two is plenty.', 'e.g. Viper. Weekend mechanic, terrible at golf.', 1) +
      f('ch', 'How do you and Fred know each other?', 'e.g. We met at the range back in ’09.', 1) +
      f('cc', 'Who would you bring along? (optional)', 'e.g. My brothers and a couple of track-day ' + IC.fw().p) +
      f('cv', 'What’s it for?', 'e.g. Planning cookouts and sharing car photos', 1) +
      '<button class="btn" id="cs">Send to Fred</button></div>', (md, close) => {
      let ty = 'Friends'; md.querySelectorAll('#ct .chip').forEach(b => b.onclick = () => { ty = b.dataset.t; md.querySelectorAll('#ct .chip').forEach(x => x.classList.toggle('on', x === b)); $(md, '#cx').style.display = ty ? 'none' : ''; if (!ty) $(md, '#cx').focus(); });
      $(md, '#cs').onclick = async () => {
        const v = id => $(md, '#' + id).value.trim(), name = v('cn');
        if (name.length < 2) return ui.toast('Give your ' + IC.gw().s + ' a name first.');
        if (!v('cw') || !v('ch')) return ui.toast('Just a line about you and how you know Fred.');
        const type = ty || v('cx'); if (!type) return ui.toast('Pick a type or type your own label.');
        $(md, '#cs').disabled = true;
        try { await X().requestCircle({ name, type, about: v('cv'), intro: { who: v('cw'), how: v('ch'), crew: v('cc'), vibe: v('cv') } }); close(); snd('ok'); ui.toast('Sent! Fred will take a look.'); done(); } catch (e) { $(md, '#cs').disabled = false; ui.toast(e.message); }
      };
    });
  }
  CC.page = async main => {
    const id = CC.cur, me = ui.me.id; if (!id) return IC.go('circles');
    const c = (await X().circles()).find(x => x.id === id); if (!c) return IC.go('circles');
    const [posts, roster] = await Promise.all([X().posts(id), X().roster(id)]), owner = c.owner === me;
    const codes = owner ? await X().circleCodes(id) : [];
    main.innerHTML = '<div class="view"><div class="row"><button class="btn g s" id="bk">← ' + IC.gw().G + '</button><span class="sp"></span><button class="btn g s" id="lv">' + (owner ? 'Close ' + IC.gw().s + '' : 'Leave') + '</button></div><h1 style="margin-top:10px">' + esc(c.name) + '</h1><div style="margin:2px 0 4px">' + tag(c) + '</div>' + (c.about ? '<div class="sm mut">' + esc(c.about) + '</div>' : '') +
      '<div class="row wrap" style="margin:8px 0">' + roster.map(r => '<button class="chip" data-pc="' + r.member + '">' + (r.role === 'owner' ? '★ ' : '') + esc((ui.mem(r.member) || {}).name || '?') + '</button>').join('') + '</div>' +
      '<div class="card"><div class="msgs cposts">' + (posts.map(p => { const u = ui.mem(p.by) || { name: '?', accent: '#666' }; return '<div class="msg' + (p.by === me ? ' me' : '') + '">' + ui.av(u) + '<div class="bub"><div class="who">' + esc(u.name) + ' · ' + ui.ago(p.at) + (p.by === me || owner ? ' <button class="lnkb" data-del="' + p.id + '" aria-label="Delete">delete</button>' : '') + '</div>' + ui.fmt(p.text) + '</div></div>'; }).join('') || '<div class="mut sm">Say hi to your ' + IC.gw().s + '.</div>') + '</div><div class="send"><input type="text" id="ci" maxlength="2000" placeholder="Post to ' + esc(c.name) + '" aria-label="Post"><button class="btn" id="cs">Post</button></div></div>' +
      (owner ? '<div class="card"><div class="sec">Invite codes (single use, for Inner Circle members)</div><button class="btn s" id="mk">New code</button><div class="list" style="margin-top:8px">' + (codes.map(k => '<div class="it"><span class="code" style="flex:1">' + esc(k.code) + '</span><span class="xs mut">' + k.state + '</span>' + (k.state === 'active' ? '<button class="btn g s" data-cp="' + esc(k.code) + '">Copy</button><button class="btn g s" data-rv="' + esc(k.code) + '">Revoke</button>' : '') + '</div>').join('') || '<div class="mut sm">No codes yet.</div>') + '</div></div>' : '') + ui.footer() + '</div>';
    const cp = $(main, '.cposts'); cp.scrollTop = cp.scrollHeight;
    main.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => IC.town.card(b.dataset.pc));
    $(main, '#bk').onclick = () => IC.go('circles');
    $(main, '#lv').onclick = async () => { if (!confirm(owner ? 'Close this ' + IC.gw().s + ' for everyone? Its posts are deleted.' : 'Leave this ' + IC.gw().s + '?')) return; await X().leaveCircle(id); IC.go('circles'); };
    const send = async () => { const i0 = $(main, '#ci'), v = i0.value.trim(); if (!v) return; i0.value = ''; try { await X().post(id, v); snd('ok'); await CC.page(main); const j = $(main, '#ci'); if (j) j.focus(); } catch (e) { if (!i0.value) i0.value = v; ui.toast(e.message || 'Could not post.'); } };
    $(main, '#cs').onclick = send; $(main, '#ci').onkeydown = e => e.key === 'Enter' && send();
    main.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { await X().unpost(b.dataset.del); CC.page(main); });
    const mk = $(main, '#mk'); if (mk) mk.onclick = async () => { const k = await X().circleInvite(id); ui.toast('New code: ' + k, 4000); CC.page(main); };
    main.querySelectorAll('[data-cp]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.cp); ui.toast('Copied'); } catch (e) { ui.toast(b.dataset.cp, 5000); } });
    main.querySelectorAll('[data-rv]').forEach(b => b.onclick = async () => { await X().revokeCircleCode(b.dataset.rv); CC.page(main); });
  };
})();
