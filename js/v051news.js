// 0.5.1 P1 personal Photo Walls (routing + profile/room links) and P2 the Paper Stand: a Town newsstand with a pixel paper boy
// and "The Circle Courier", a newspaper-styled feed of the latest public activity.
(function () {
  'use strict';
  var V = IC.V, ui = IC.ui, esc = function (s) { return ui.esc(String(s == null ? '' : s)); };
  // ---------- P1 routing ----------
  if (V.photos && IC.photos) { var ph0 = V.photos; V.photos = function (main) { var st = IC.photos.st; st.wall = st.wallNext || null; st.wallNext = null; return ph0(main); }; }
  var prof2 = ui.profile; ui.profile = async function (id) { var r = await prof2.apply(ui, arguments); try { var md = [].slice.call(document.querySelectorAll('.ov .md')).pop(); if (md && !md.querySelector('.pw-btn')) { var b = document.createElement('button'); b.className = 'btn g s pw-btn'; b.textContent = 'Photo Wall'; b.onclick = function () { var ov = md.closest('.ov'); if (ov) ov.remove(); IC.wall(id); }; var row = md.querySelector('.row.wrap') || md; row.appendChild(b); } } catch (e) { } return r; };
  new MutationObserver(function () { var bar = document.querySelector('.rmbar'); if (!bar || bar.parentNode.querySelector('.pw-room')) return; var room = bar.closest('[data-owner]') || document.querySelector('[data-owner]'), id = room ? room.dataset.owner : (ui.me && ui.me.id); var b = document.createElement('button'); b.className = 'btn g s pw-room'; b.textContent = 'Photo Wall'; b.onclick = function () { IC.wall(id || ui.me.id); }; bar.insertAdjacentElement('afterend', b); }).observe(document.body, { childList: true, subtree: true });

  // ---------- P2 Paper Stand ----------
  var SEEN = 'ic.v1.paper.seen';
  function boySpec() { return { body: 'slim', skin: 2, face: 'smile', hair: 'short', hc: 1, beard: 'none', top: 'tee', tc: 1, jacket: 'field', jc: 8, neck: 'scarf', nc: 0, belt: 'brown', pants: 'cargo', boots: 'work', glasses: 'none' }; }
  var frames = null;
  function boyFrames() { if (frames) return frames; var P = IC.pix2; if (!P || !P.canvasOf) return null; var a = P.canvasOf(boySpec(), 0, 3, {}), b = P.canvasOf(boySpec(), 0, 3, {}), x = b.getContext('2d');
    // waving arm: raise the right sleeve and hand above the shoulder
    var k = 3; x.clearRect((4 + 22) * k, 14 * k, 3 * k, 12 * k); x.fillStyle = '#5a6a3a'; x.fillRect((4 + 22) * k, 8 * k, 2 * k, 7 * k); x.fillStyle = '#d9a37a'; x.fillRect((4 + 22) * k, 5 * k, 2 * k, 3 * k);
    // newsboy cap on both frames
    [a, b].forEach(function (c) { var y = c.getContext('2d'); y.fillStyle = '#5b4a3a'; y.fillRect((4 + 11) * k, 2 * k, 10 * k, 3 * k); y.fillRect((4 + 19) * k, 4 * k, 4 * k, 1 * k); });
    frames = [a.toDataURL(), b.toDataURL()]; return frames; }
  async function activity() { var D = IC.data, out = [], now = Date.now();
    var r = await Promise.all([D.list('posts').catch(function () { return []; }), D.list('photos').catch(function () { return []; }), Promise.resolve(ui.members || [])]);
    r[0].forEach(function (p) { out.push({ at: p.at, k: 'post', h: (ui.mem(p.by) || {}).name + ' posts', b: String(p.text || '').replace(/<[^>]+>/g, '').slice(0, 140), go: 'feed' }); });
    r[1].filter(function (p) { return p.main !== false; }).forEach(function (p) { out.push({ at: p.at, k: 'photo', h: 'New on the main wall', b: ((ui.mem(p.by) || {}).name || 'A member') + (p.caption ? ': “' + String(p.caption).slice(0, 90) + '”' : ' shared a photo'), go: 'photos' }); });
    (Array.isArray(r[2]) ? r[2] : Object.values(r[2])).forEach(function (m) { var j = m.joined || m.joinedAt || m.created_at; j = typeof j === 'string' ? Date.parse(j) : j; if (j && now - j < 30 * 864e5) out.push({ at: j, k: 'join', h: m.name + ' joins the Circle', b: 'Say hello and invite them to a game.', go: 'chart' }); });
    try { var tr = JSON.parse(localStorage.getItem('ic.v1.trophies') || '[]'); (tr || []).slice(-10).forEach(function (t) { out.push({ at: t.at || now, k: 'trophy', h: 'Trophy won: ' + (t.name || 'a rare find'), b: (t.where || 'Somewhere in the Circle'), go: 'me' }); }); } catch (e) { }
    try { var cd = JSON.parse(localStorage.getItem('ic.v1.cards') || '{}'); if (cd.holdem) out.push({ at: now - 36e5, k: 'game', h: 'Card Table: ' + cd.holdem + ' chips at Hold’em', b: 'Play chips only. Take a seat in Game Night.', go: 'cardtable' }); } catch (e) { }
    try { var kar = await (D.list('karaoke') || Promise.resolve([])).catch(function () { return []; }); (kar || []).slice(0, 5).forEach(function (s) { out.push({ at: s.at || now, k: 'karaoke', h: 'On stage: ' + (s.title || 'a new song'), b: 'Idle Karaoke · sing your part', go: 'play' }); }); } catch (e) { }
    return out.filter(function (o) { return o.at; }).sort(function (a, b) { return b.at - a.at; }).slice(0, 18); }
  function fresh(list) { var s = +localStorage.getItem(SEEN) || 0; return list.length && list[0].at > s; }
  async function open() { var list = await activity(), d = new Date(), ed = Math.floor(Date.now() / 864e5) - 20400;
    localStorage.setItem(SEEN, String(Date.now())); document.querySelectorAll('.ps-badge,.cou-badge').forEach(function (b) { b.remove(); });
    var lead = list[0], rest = list.slice(1);
    var ov = document.createElement('div'); ov.className = 'ov cou-ov'; ov.innerHTML = '<div class="cou" role="dialog" aria-label="The Circle Courier"><button class="cou-x" aria-label="Close">✕</button><div class="cou-paper"><div class="cou-mast"><small>Edition No. ' + ed + ' · ' + d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + '</small><h1>The Circle Courier</h1><small>All the news that’s fit for family and friends</small></div>' +
      (lead ? '<article class="cou-lead" data-go="' + lead.go + '"><h2>' + esc(lead.h) + '</h2><p>' + esc(lead.b) + '</p><span class="cou-k">' + lead.k + ' · ' + ui.ago(lead.at) + '</span></article>' : '<p class="cou-empty">A quiet day in the Circle. Post something and make the front page.</p>') +
      '<div class="cou-cols">' + rest.map(function (o) { return '<article data-go="' + o.go + '"><h3>' + esc(o.h) + '</h3><p>' + esc(o.b) + '</p><span class="cou-k">' + o.k + ' · ' + ui.ago(o.at) + '</span></article>'; }).join('') + '</div><div class="cou-foot">Tap a story to go there.</div></div></div>';
    document.body.appendChild(ov); try { IC.engine.sfx('select'); } catch (e) { }
    var close = function () { ov.remove(); }; ov.querySelector('.cou-x').onclick = close; ov.onclick = function (e) { if (e.target === ov) close(); };
    ov.querySelectorAll('[data-go]').forEach(function (a) { a.onclick = function () { close(); IC.go(a.dataset.go); }; }); }
  IC.courier = { open: open, activity: activity };
  function stand(el) { var tp = el.querySelector('.tp'), root = (tp && tp.parentNode) || el.querySelector('.dist') || el; if (!root || root.querySelector('.ps-stand')) return; var f = boyFrames(); if (!f) return;
    var s = document.createElement('div'); s.className = 'ps-stand'; s.setAttribute('role', 'button'); s.tabIndex = 0; s.setAttribute('aria-label', 'Paper Stand: read The Circle Courier');
    s.innerHTML = '<span class="ps-kiosk"><b>PAPERS</b><i></i><i></i><i></i></span><img class="ps-boy" alt="" src="' + f[0] + '"><span class="ps-bub">Extra! Extra!</span><span class="ps-lab">Paper Stand</span>';
    if (getComputedStyle(root).position === 'static') root.style.position = 'relative'; root.appendChild(s);
    s.onclick = function (e) { e.stopPropagation(); var b = s.querySelector('.ps-boy'); s.classList.add('hand'); setTimeout(function () { s.classList.remove('hand'); open(); }, 420); };
    s.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') s.onclick(e); };
    var img = s.querySelector('.ps-boy'), t = 0; var iv = setInterval(function () { if (!s.isConnected) return clearInterval(iv); t++; var waving = (t % 14) < 5; img.src = waving && (t & 1) ? f[1] : f[0]; s.classList.toggle('shout', (t % 14) === 0 || (t % 14) === 1 || (t % 14) === 2); }, 380);
    activity().then(function (l) { if (fresh(l) && !s.querySelector('.ps-badge')) { var bd = document.createElement('span'); bd.className = 'ps-badge'; bd.textContent = 'NEW'; s.appendChild(bd); } }); }
  if (IC.town && IC.town.scene) { var sc0 = IC.town.scene; IC.town.scene = function (el) { var r = sc0.apply(this, arguments); try { stand(el); } catch (e) { console.warn(e); } return r; }; }
  // Feed + More hooks
  if (V.feed) { var fd0 = V.feed; V.feed = async function (main) { await fd0(main); try { var v = main.querySelector('.view'); if (v && !v.querySelector('.cou-card')) { var c = document.createElement('div'); c.className = 'card cou-card'; c.setAttribute('role', 'button'); c.tabIndex = 0; c.innerHTML = '<span class="cou-mini">C</span><div style="flex:1;min-width:0"><b>The Circle Courier</b><div class="xs mut">Today’s edition from the Paper Stand in Town.</div></div><span class="btn s">Read</span>'; c.onclick = open; var h = v.querySelector('h1'); (h && h.parentNode === v ? h : v.firstChild).insertAdjacentElement('afterend', c); activity().then(function (l) { if (fresh(l)) { var b = document.createElement('span'); b.className = 'cou-badge'; b.textContent = 'Fresh edition'; c.querySelector('b').after(b); } }); } } catch (e) { } }; }
})();
