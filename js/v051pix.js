// 0.5.1 Pixel character creator: realistic adult proportions (squared head, defined face), layered clothing,
// front / side / back views. Replaces the mini avatar renderer app-wide; old avatar choices auto-migrate.
(function () {
  'use strict';
  var IC = window.IC, PX = IC.pix; if (!PX) return;
  var esc = function (s) { return IC.ui.esc(s); };
  var SKIN = ['#f6d3b3', '#e8b48a', '#c98d5f', '#a26a42', '#7a4a2a', '#4f2f1b'];
  var HAIRC = ['#1d1a1a', '#5a3a22', '#a8642c', '#e3c16f', '#d9d9d9', '#c43b3b', '#3b7bd9', '#9b4fd1'];
  var CLR = ['#3b6fd9', '#d94848', '#3ba55d', '#e0a526', '#8a4fd1', '#2b2b2b', '#e8e8e8', '#e06aa6', '#6b4a2e', '#556b2f', '#1f3a5a', '#8a8f9a'];
  var O = {
    body: ['slim', 'average', 'broad'], face: ['calm', 'stern', 'smile', 'tired'], hair: ['short', 'long', 'spiky', 'bun', 'mohawk', 'bald', 'buzz', 'curly'],
    beard: ['none', 'stubble', 'mustache', 'goatee', 'full'], top: ['tee', 'flannel', 'tank'], jacket: ['none', 'leather', 'denim', 'hoodie', 'field'],
    neck: ['none', 'bandana', 'scarf'], belt: ['none', 'brown', 'black'], pants: ['jeans', 'darkjeans', 'cargo', 'black'], boots: ['work', 'combat', 'sneakers'], glasses: ['none', 'round', 'square', 'shades']
  };
  var LBL = { body: 'Body type', face: 'Face', hair: 'Hair', beard: 'Facial hair', top: 'Shirt', jacket: 'Jacket', neck: 'Bandana or scarf', belt: 'Belt', pants: 'Pants', boots: 'Boots', glasses: 'Glasses' };
  var V2 = {}; try { V2 = JSON.parse(localStorage.getItem('ic.v1.pix2') || '{}'); } catch (e) { }
  function h(s) { var x = 0; s = String(s); for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0; return x; }
  // migrate an old 0.4.x spec onto the new sprite
  function full(sp) { sp = sp || {}; var k = h(JSON.stringify(sp)), d = { body: O.body[k % 3], face: O.face[(k >> 3) % 4], hair: O.hair.indexOf(sp.hair) >= 0 ? sp.hair : 'short', beard: (k >> 5) % 3 === 0 ? 'stubble' : 'none', top: 'tee', jacket: (k >> 7) % 2 ? 'none' : 'denim', neck: 'none', belt: 'brown', pants: 'jeans', boots: 'work', glasses: sp.glasses && sp.glasses !== 'none' ? 'round' : 'none', jc: 8, nc: 1, tc: +sp.shirt | 0 };
    return Object.assign({ skin: 0, hc: 0, shirt: 0, hat: 'none', item: 'none', extra: 'none' }, d, sp); }
  function shade(c, k) { var n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return 'rgb(' + Math.min(255, r * k | 0) + ',' + Math.min(255, g * k | 0) + ',' + Math.min(255, b * k | 0) + ')'; }
  // grid 32 x 40; facing 0 front, 1 side, 2 back
  function draw(sp, facing, pose) { var stv = side0(facing) && pose && pose.w != null ? [-3, 0, 3, 0][pose.w & 3] : 0; var W = 32, H = 40, g = []; for (var y = 0; y < H; y++) g.push(new Array(W).fill(null));
    function side0(f) { return f === 1; }
    var R = function (x, y, w, hh, c) { for (var j = y; j < y + hh; j++) for (var i = x; i < x + w; i++) if (g[j] && i >= 0 && i < W) g[j][i] = c; }, P = function (x, y, c) { if (g[y] && x >= 0 && x < W) g[y][x] = c; };
    var s = full(sp), sk = SKIN[s.skin] || SKIN[0], skd = shade(sk, .82), hc = HAIRC[s.hc] || HAIRC[0], tc = CLR[s.tc != null ? s.tc : s.shirt] || CLR[0], jc = CLR[s.jc] || CLR[8], nc = CLR[s.nc] || CLR[1];
    var bw = s.body === 'slim' ? 9 : s.body === 'broad' ? 13 : 11, cx = 16, side = facing === 1, back = facing === 2, tw = side ? Math.round(bw * .6) : bw, tx = cx - (tw >> 1);
    // legs + pants
    var pc = { jeans: '#3d5f9a', darkjeans: '#24344f', cargo: '#8a7a52', black: '#222226' }[s.pants], lw = side ? 4 : Math.max(3, (tw >> 1) - 1);
    if (side) { if (stv) { for (var lj = 24; lj < 36; lj++) { var lo = Math.round((lj - 24) / 11 * stv); R(cx - 2 - lo, lj, 3, 1, shade(pc, .72)); } for (var lj2 = 24; lj2 < 36; lj2++) { var lo2 = Math.round((lj2 - 24) / 11 * stv); R(cx - 1 + lo2, lj2, 3, 1, pc); } } else { R(cx - 2, 24, 4, 12, pc); R(cx - 2, 24, 1, 12, shade(pc, .8)); } } else { R(tx + 1, 24, lw, 12, pc); R(tx + tw - 1 - lw, 24, lw, 12, pc); R(tx + 1, 24, 1, 12, shade(pc, .8)); R(tx + tw - 1 - lw, 24, 1, 12, shade(pc, .8)); if (s.pants === 'cargo') { R(tx + 1, 29, 2, 3, shade(pc, .85)); R(tx + tw - 3, 29, 2, 3, shade(pc, .85)); } if (s.pants === 'jeans' || s.pants === 'darkjeans') { P(tx + lw, 27, shade(pc, 1.2)); } }
    var bc = { work: '#6b4a2e', combat: '#1e1e22', sneakers: '#e8e8e8' }[s.boots];
    if (side) { if (stv) { R(cx - 3 - stv, 36, 5, 3, shade(bc, .7)); R(cx - 1 + stv, 36, 5, 3, bc); R(cx - 1 + stv, 38, 5, 1, shade(bc, .7)); } else { R(cx - 2, 36, 6, 3, bc); R(cx - 2, 38, 6, 1, shade(bc, .7)); } } else { R(tx + 1, 36, lw + (s.boots === 'combat' ? 1 : 0), 3, bc); R(tx + tw - 1 - lw - (s.boots === 'combat' ? 1 : 0), 36, lw + (s.boots === 'combat' ? 1 : 0), 3, bc); R(tx + 1, 38, lw, 1, shade(bc, .7)); R(tx + tw - 1 - lw, 38, lw, 1, shade(bc, .7)); if (s.boots === 'sneakers') { R(tx + 1, 38, lw, 1, '#c43b3b'); R(tx + tw - 1 - lw, 38, lw, 1, '#c43b3b'); } }
    // torso + arms (shirt)
    var tco = s.top === 'flannel' ? tc : tc; R(tx, 14, tw, 10, tco); R(tx, 14, 1, 10, shade(tco, .8));
    if (s.top === 'flannel') for (var fy = 14; fy < 24; fy += 2) for (var fx = tx; fx < tx + tw; fx += 2) P(fx, fy, shade(tc, .7));
    var armc = s.top === 'tank' ? sk : tco;
    var AS = function (c) { for (var aj = 15; aj < 23; aj++) R(cx - 1 - Math.round((aj - 15) / 8 * stv * .8), aj, 3, 1, c); }; if (side) { AS(armc); R(cx - 1 - Math.round(stv * .8), 23, 3, 2, sk); } else { R(tx - 2, 15, 2, 8, armc); R(tx + tw, 15, 2, 8, armc); R(tx - 2, 23, 2, 2, sk); R(tx + tw, 23, 2, 2, sk); if (s.top === 'tank') { R(tx - 2, 15, 2, 8, sk); R(tx + tw, 15, 2, 8, sk); } }
    // jacket layer
    if (s.jacket !== 'none') { var jcc = { leather: '#2a1d16', denim: '#4a6a9a', hoodie: jc, field: '#5a6a3a' }[s.jacket]; if (side) { R(tx, 14, tw, 11, jcc); AS(shade(jcc, .9)); R(cx - 1 - Math.round(stv * .8), 23, 3, 2, sk); } else { R(tx, 14, 3, 11, jcc); R(tx + tw - 3, 14, 3, 11, jcc); R(tx - 2, 15, 2, 8, jcc); R(tx + tw, 15, 2, 8, jcc); R(tx - 2, 15, 1, 8, shade(jcc, .75)); if (back) R(tx, 14, tw, 11, jcc); if (s.jacket === 'field') { R(tx, 18, 2, 2, shade(jcc, .8)); R(tx + tw - 2, 18, 2, 2, shade(jcc, .8)); } if (s.jacket === 'leather') { P(tx + 2, 15, '#6a5a4a'); P(tx + tw - 3, 15, '#6a5a4a'); } if (s.jacket === 'hoodie' && back) R(tx + 2, 12, tw - 4, 3, shade(jcc, .85)); } }
    // belt
    if (s.belt !== 'none') { var blc = s.belt === 'brown' ? '#4a2e1a' : '#111114'; R(tx, 23, tw, 1, blc); if (!side && !back) P(cx, 23, '#d9b45a'); }
    // neck + head (squared)
    R(cx - 1, 12, 3, 2, skd); var hw = side ? 7 : 8, hx = cx - (hw >> 1); R(hx, 4, hw, 8, sk); R(hx, 11, hw, 1, skd); if (!side) R(hx + hw - 1, 5, 1, 6, skd);
    if (side) { P(hx + hw, 8, sk); P(hx + hw, 9, skd); }
    // face
    if (!back) { var ex = side ? [hx + hw - 2] : [hx + 2, hx + hw - 3]; ex.forEach(function (x) { P(x, 7, '#1a1420'); if (s.face === 'stern') P(x, 6, shade(hc, .9)); else if (s.face !== 'tired') P(x, 6, shade(hc, 1.05)); if (s.face === 'tired') P(x, 8, skd); if (pose && pose.b) { P(x, 7, skd); P(x, 6, sk); } });
      var my = 10; if (side) P(hx + hw - 2, my, '#7a3a3a'); else { if (s.face === 'smile') { P(cx - 1, my, '#7a3a3a'); P(cx, my, '#7a3a3a'); P(cx - 2, my - 1, '#7a3a3a'); P(cx + 1, my - 1, '#7a3a3a'); } else R(cx - 1, my, s.face === 'stern' ? 3 : 2, 1, '#7a3a3a'); P(cx, 8, skd); P(cx, 9, skd); } }
    // facial hair
    if (!back && s.beard !== 'none') { var bh = shade(hc, .95); if (s.beard === 'stubble') { for (var sx = hx + 1; sx < hx + hw - 1; sx += 2) { P(sx, 11, bh); P(sx + 1, 10, side ? null : skd); } } if (s.beard === 'mustache' || s.beard === 'full') R(side ? hx + hw - 3 : cx - 2, 9, side ? 2 : 4, 1, bh); if (s.beard === 'goatee') { R(cx - 1, 11, 2, 2, bh); R(cx - 2, 9, 4, 1, bh); } if (s.beard === 'full') { R(hx, 9, 1, 3, bh); R(hx + hw - 1, 9, 1, 3, bh); R(hx + 1, 11, hw - 2, 2, bh); } }
    // hair
    var hd = shade(hc, .8);
    if (s.hair !== 'bald') { if (s.hair === 'buzz') R(hx, 4, hw, 1, hd); else { R(hx - 1, 3, hw + 2, 2, hc); R(hx - 1, 5, 1, 2, hc); if (!side) R(hx + hw, 5, 1, 2, hc); if (back) R(hx - 1, 3, hw + 2, 8, hc); }
      if (s.hair === 'long') { R(hx - 1, 5, 1, 8, hc); R(hx + hw, 5, 1, 8, hc); if (back) R(hx - 1, 3, hw + 2, 11, hc); }
      if (s.hair === 'spiky') for (var k = hx; k < hx + hw; k += 2) P(k, 2, hc);
      if (s.hair === 'bun') R(cx - 1, 1, 3, 2, hc);
      if (s.hair === 'mohawk') { R(hx - 1, 3, hw + 2, 2, null); R(cx - 1, 0, 2, 5, hc); R(hx, 4, hw, 1, hd); }
      if (s.hair === 'curly') { for (var q = hx - 1; q < hx + hw + 1; q++) if (q % 2) P(q, 2, hc); R(hx - 1, 5, 1, 4, hc); if (!side) R(hx + hw, 5, 1, 4, hc); } }
    // neckwear
    if (s.neck === 'bandana') { R(cx - 3, 12, 7, 2, nc); if (!back && !side) { P(cx, 14, nc); P(cx - 1, 14, shade(nc, .8)); for (var bx = cx - 3; bx < cx + 4; bx += 2) P(bx, 12, '#ffffff'); } }
    if (s.neck === 'scarf') { R(cx - 3, 12, 7, 2, nc); R(cx - 3, 12, 7, 1, shade(nc, 1.15)); if (!back) R(side ? cx - 2 : cx + 1, 14, 2, 5, nc); }
    // glasses
    if (!back && s.glasses !== 'none') { var gc = s.glasses === 'shades' ? '#111' : '#2a2a30'; if (side) { R(hx + hw - 3, 7, 3, 1, gc); } else { R(hx + 1, 7, 3, 1, gc); R(hx + hw - 4, 7, 3, 1, gc); P(cx, 7, gc); if (s.glasses === 'shades') { R(hx + 1, 7, 3, 2, '#111'); R(hx + hw - 4, 7, 3, 2, '#111'); } if (s.glasses === 'round') { P(hx + 1, 6, gc); P(hx + hw - 2, 6, gc); } } }
    // hats from the old avatar
    if (s.hat === 'cap') { R(hx - 1, 2, hw + 2, 3, '#c43b3b'); if (!back) R(side ? hx + hw : hx, 4, side ? 3 : hw, 1, '#8a2222'); }
    if (s.hat === 'beanie') { R(hx - 1, 1, hw + 2, 4, '#3b6fd9'); R(hx - 1, 4, hw + 2, 1, '#2a4fa0'); }
    if (s.hat === 'band') R(hx, 4, hw, 1, '#e0a526');
    if (s.hat === 'crown') { R(hx, 1, hw, 3, '#e0b23a'); P(hx, 0, '#e0b23a'); P(cx, 0, '#e0b23a'); P(hx + hw - 1, 0, '#e0b23a'); P(cx, 2, '#c43b3b'); }
    if (s.extra === 'goldchain' && !back) { R(cx - 2, 14, 5, 1, '#e0b23a'); P(cx, 15, '#e0b23a'); }
    if (s.extra === 'wings') { R(tx - 5, 14, 3, 8, side ? null : '#4fbf6a'); R(tx + tw + 2, 14, 3, 8, side ? null : '#4fbf6a'); }
    if (s.item && s.item !== 'none' && !back) { var ic = { wrench: '#9aa3ad', crowbar: '#c43b3b', lantern: '#e0b23a', emberblade: '#ff7a3a', rookshield: '#9aa3ad', harpoon: '#8a6a42', voltblaster: '#5ad1ff', thornsword: '#4fbf6a' }[s.item] || '#9aa3ad'; var ix = side ? cx + 2 : tx + tw + 1; R(ix, 16, 1, 9, ic); P(ix, 15, shade(ic, 1.2)); }
    // outline
    var o = g.map(function (r) { return r.slice(); }); for (var y2 = 0; y2 < H; y2++) for (var x2 = 0; x2 < W; x2++) if (!g[y2][x2] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { return (g[y2 + d[1]] || [])[x2 + d[0]]; })) o[y2][x2] = '#120e16';
    return o; }
  var cache = {};
  function canvasOf(sp, facing, scale, pose) { var g = draw(sp, facing || 0, pose), c = document.createElement('canvas'); c.width = 40 * scale; c.height = 40 * scale; var x = c.getContext('2d'); g.forEach(function (r, j) { r.forEach(function (v, i) { if (v) { x.fillStyle = v; x.fillRect((i + 4) * scale, j * scale, scale, scale); } }); }); return c; }
  function render(sp, facing, scale) { scale = scale || 2; var k = JSON.stringify([sp, facing, scale]); if (cache[k]) return cache[k]; var g = draw(sp, facing || 0), c = document.createElement('canvas'); c.width = 40 * scale; c.height = 40 * scale; var x = c.getContext('2d'); var ox = 4; g.forEach(function (r, j) { r.forEach(function (v, i) { if (v) { x.fillStyle = v; x.fillRect((i + ox) * scale, j * scale, scale, scale); } }); }); return cache[k] = c.toDataURL('image/png'); }
  // app-wide: every avatar uses the new sprite (higher-res scale on the desktop tier)
  var hi = function () { return IC.engine && IC.engine.tier && IC.engine.tier() === 'desktop' ? 4 : 2; };
  if (IC.avhd) { IC.avhd.mini0 = IC.avhd.mini; IC.avhd.mini = function (sp) { return render(sp, 0, hi()); }; }
  var spec0 = PX.spec.bind(PX), get0 = PX.get.bind(PX), img0 = PX.img;
  PX.spec = function (id) { return Object.assign({}, spec0(id), V2[id] || {}); };
  PX.get = function (id) { var s = get0(id); return s ? Object.assign({}, s, V2[id] || {}) : (V2[id] ? Object.assign({}, V2[id]) : null); };
  PX.img = function (id, cls) { var s = PX.get(id); return s ? '<img class="pxav ' + (cls || '') + '" alt="" src="' + render(s, 0, hi()) + '">' : ''; };
  PX.url = function (sp) { return render(sp, 0, hi()); };
  async function loadV2() { if (IC.data && IC.data.mode === 'supabase') { try { var r = await IC.data.client().from('avatar_v2').select('member,spec'); if (!r.error) (r.data || []).forEach(function (x) { V2[x.member] = x.spec; }); } catch (e) { } } }
  setTimeout(loadV2, 1200);
  async function saveV2(s) { var me = IC.ui.me.id, v = {}; Object.keys(O).concat(['jc', 'nc', 'tc']).forEach(function (k) { if (s[k] != null) v[k] = s[k]; }); V2[me] = v; localStorage.setItem('ic.v1.pix2', JSON.stringify(V2)); if (IC.data && IC.data.mode === 'supabase') { try { await IC.data.client().rpc('avatar_v2_save', { p_spec: v }); } catch (e) { } } try { await PX.save(s); } catch (e) { } cache = {}; }
  var CHEV = { l: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>', r: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>' };
  function creator() { var me = IC.ui.me.id, s = full(PX.spec(me)), facing = 0, FN = ['Front', 'Side', 'Back'];
    var opt = function (k) { return '<div class="cc-row"><span class="cc-l">' + LBL[k] + '</span><div class="cc-ch">' + O[k].map(function (v) { return '<button class="chip' + (s[k] === v ? ' on' : '') + '" data-k="' + k + '" data-v="' + v + '">' + v + '</button>'; }).join('') + '</div></div>'; };
    var sw = function (k, arr, lbl) { return '<div class="cc-row"><span class="cc-l">' + lbl + '</span><div class="cc-ch">' + arr.map(function (c, i) { return '<button class="cc-sw' + (+s[k] === i ? ' on' : '') + '" data-k="' + k + '" data-n="' + i + '" style="background:' + c + '" aria-label="' + lbl + ' ' + (i + 1) + '"></button>'; }).join('') + '</div></div>'; };
    IC.ui.modal('<h2>Character creator</h2><div class="cc"><div class="cc-prev"><button class="cc-rot" data-r="-1" aria-label="Turn left">' + CHEV.l + '</button><div class="cc-fig"><img id="ccimg" alt="Your character preview"><span class="xs" id="ccf">Front</span></div><button class="cc-rot" data-r="1" aria-label="Turn right">' + CHEV.r + '</button></div><div class="cc-opts">' + opt('body') + sw('skin', SKIN, 'Skin') + opt('face') + opt('hair') + sw('hc', HAIRC, 'Hair color') + opt('beard') + opt('top') + sw('tc', CLR, 'Shirt color') + opt('jacket') + sw('jc', CLR, 'Jacket color') + opt('neck') + sw('nc', CLR, 'Bandana or scarf color') + opt('belt') + opt('pants') + opt('boots') + opt('glasses') + '</div></div><p class="xs mut">Hats, held items and extras you have unlocked stay on, from your earlier avatar.</p><div class="row" style="justify-content:flex-end;gap:8px"><button class="btn s" id="ccsave">Save character</button></div>', function (md, close) {
      var paint = function () { md.querySelector('#ccimg').src = render(s, facing, 6); md.querySelector('#ccf').textContent = FN[facing]; };
      md.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { s[b.dataset.k] = b.dataset.v; md.querySelectorAll('[data-k="' + b.dataset.k + '"]').forEach(function (o) { o.classList.toggle('on', o === b); }); paint(); }; });
      md.querySelectorAll('[data-n]').forEach(function (b) { b.onclick = function () { s[b.dataset.k] = +b.dataset.n; md.querySelectorAll('[data-k="' + b.dataset.k + '"]').forEach(function (o) { o.classList.toggle('on', o === b); }); paint(); }; });
      md.querySelectorAll('.cc-rot').forEach(function (b) { b.onclick = function () { facing = (facing + (+b.dataset.r) + 3) % 3; paint(); }; });
      md.querySelector('#ccsave').onclick = async function () { await saveV2(s); IC.ui.toast('Character saved.'); close(); }; paint(); }); }
  var V = IC.V; if (V && V.more) { var more0 = V.more; V.more = async function (main) { await more0(main); var v = main.querySelector('.view'); if (!v || v.querySelector('.cc-link')) return; var d = document.createElement('div'); d.innerHTML = '<button class="card oa-link cc-link" type="button"><img class="pxav" alt="" src="' + render(PX.spec(IC.ui.me.id), 0, 2) + '"><span><b>Character creator</b><span class="xs mut">Body, face, hair, beard and layered clothing</span></span></button>'; var a = v.querySelector('.oa-link'); (a || v.querySelector('h1')).insertAdjacentElement('afterend', d.firstChild); v.querySelector('.cc-link').onclick = creator; }; }
  IC.pix2 = { canvasOf: canvasOf, render: render, full: full, creator: creator, O: O };
})();
