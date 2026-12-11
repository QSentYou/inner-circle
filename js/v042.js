// The Inner Circle 0.4.2: in-world entrances for every town hub (original pixel art), Parasite Eve / Final Fantasy style highlights.
// All art is drawn here in code. No images, fonts or scripts from anywhere else.
(function () {
  'use strict';
  var IC = window.IC = window.IC || {};
  // ---------- palettes: one per theme hub (wall, trim, door, glow, style of roof) ----------
  var PAL = {
    galaxy:     { wall: '#3d4d68', wall2: '#2a364c', trim: '#9cc4e8', door: '#18202f', door2: '#26324a', glow: '#5ad2ff', roof: 'slab', stone: '#aebdd0' },
    cyberpunk:  { wall: '#2c2142', wall2: '#1d1530', trim: '#ff3fb4', door: '#120d1d', door2: '#241a38', glow: '#3ff0ff', roof: 'neon', stone: '#6c5a8a' },
    conspiracy: { wall: '#5e5543', wall2: '#463e30', trim: '#b09f6c', door: '#35261a', door2: '#4a3524', glow: '#ffd27a', roof: 'shingle', stone: '#a99d80' },
    vr:         { wall: '#2d2c63', wall2: '#1e1d47', trim: '#b04bff', door: '#0d0c2a', door2: '#1c1a52', glow: '#3ff0ff', roof: 'neon', stone: '#6f6ad8' },
    arcade:     { wall: '#41305c', wall2: '#2d2042', trim: '#ff5fa8', door: '#21122e', door2: '#38224d', glow: '#ffd23a', roof: 'awning', stone: '#b9a3d8' },
    wildroutes: { wall: '#7d5533', wall2: '#5d3d22', trim: '#c9a05a', door: '#3a2611', door2: '#53381a', glow: '#ffcf6a', roof: 'shingle', stone: '#a89c88' },
    sky:        { wall: '#d2a566', wall2: '#a97c44', trim: '#7a4a21', door: '#5b3b1c', door2: '#7a5128', glow: '#fff3b0', roof: 'shingle', stone: '#e8dcc2' },
    dropzone:   { wall: '#5d4c40', wall2: '#43362d', trim: '#b8a690', door: '#2a2420', door2: '#3a312b', glow: '#ff8a3b', roof: 'slab', stone: '#9b8c7c' },
    y2k:        { wall: '#d4dcf8', wall2: '#aab8e6', trim: '#6fc8ff', door: '#8ea6dc', door2: '#b4c6f0', glow: '#ff8fe0', roof: 'awning', stone: '#f0f4ff' },
    drivein:    { wall: '#3d3d4a', wall2: '#2a2a35', trim: '#ff5a5a', door: '#1a1a22', door2: '#2c2c38', glow: '#ffe27a', roof: 'awning', stone: '#a8a8bc' }
  };
  // Where each entrance stands in each hub (percent of the map: x = centre, y = ground line). Tuned to the open ground of each map.
  var BASE = { dm: [20, 36], mail: [80, 36], gallery: [14, 64], museum: [77, 64], room: [50, 92] };
  var POS = {};
  IC.ents = { PAL: PAL, POS: POS };
  IC.ents.pos = function (theme, id) { var p = (POS[theme] || {})[id] || BASE[id]; return p ? p.slice() : null; };

  // ---------- sprite painter ----------
  var cache = {};
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2; var x = c.getContext('2d'); x.translate(1, 1); return { c: c, x: x, w: w, h: h, R: function (a, b, ww, hh, col) { x.fillStyle = col; x.fillRect(a, b, ww, hh); } }; }
  function outline(o) { // 1px dark outline around everything drawn, so shapes read on any map
    var x = o.c.getContext('2d'), W = o.c.width, H = o.c.height, d = x.getImageData(0, 0, W, H), a = d.data, out = new Uint8ClampedArray(a);
    for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) { var i = (yy * W + xx) * 4; if (a[i + 3]) continue;
      if ((xx > 0 && a[i - 1]) || (xx < W - 1 && a[i + 7]) || (yy > 0 && a[i - W * 4 + 3]) || (yy < H - 1 && a[i + W * 4 + 3])) { out[i] = 10; out[i + 1] = 7; out[i + 2] = 16; out[i + 3] = 255; } }
    d.data.set(out); x.putImageData(d, 0, 0);
  }
  function glyph(R, kind, cx, cy, g) { // tiny icon on the sign above each entrance
    if (kind === 'dm') { R(cx - 4, cy - 2, 8, 4, g); R(cx - 3, cy + 2, 2, 1, g); R(cx - 2, cy - 1, 1, 1, '#0a0710'); R(cx, cy - 1, 1, 1, '#0a0710'); R(cx + 2, cy - 1, 1, 1, '#0a0710'); }
    else if (kind === 'gallery') { R(cx - 4, cy - 3, 8, 6, g); R(cx - 3, cy - 2, 6, 4, '#0a0710'); R(cx - 2, cy, 2, 1, g); R(cx, cy - 1, 2, 2, g); }
    else if (kind === 'room') { R(cx - 1, cy - 3, 2, 1, g); R(cx - 2, cy - 2, 4, 1, g); R(cx - 3, cy - 1, 6, 1, g); R(cx - 3, cy, 6, 3, g); R(cx - 1, cy + 1, 2, 2, '#0a0710'); }
  }
  function roofTop(o, P) { // style of the top of each entrance, from the theme
    var R = o.R, s = P.roof;
    if (s === 'awning') { for (var i = 0; i < 28; i += 4) { R(2 + i, 4, 4, 6, (i / 4) % 2 ? '#f4f1ff' : P.trim); } for (var j = 0; j < 28; j += 4) R(2 + j + 1, 10, 2, 1, (j / 4) % 2 ? '#f4f1ff' : P.trim); }
    else if (s === 'shingle') { for (var r = 0; r < 7; r++) R(2 - Math.floor(r / 2) + 0, 4 + r, 28 + Math.floor(r / 2) * 2, 1, r % 2 ? P.wall2 : P.trim); R(0, 10, 32, 1, P.wall2); }
    else if (s === 'neon') { R(1, 5, 30, 5, P.wall2); R(1, 4, 30, 1, P.trim); R(1, 10, 30, 1, P.trim); for (var k = 0; k < 7; k++) R(3 + k * 4, 6, 2, 3, k % 2 ? P.glow : P.trim); }
    else { R(1, 4, 30, 6, P.wall2); R(1, 4, 30, 1, P.trim); R(1, 9, 30, 1, P.stone); for (var m = 0; m < 5; m++) R(4 + m * 6, 6, 3, 2, P.glow); }
  }
  function door(kind, P) {
    var o = mk(32, 40), R = o.R;
    R(2, 10, 28, 28, P.wall); for (var y = 12; y < 38; y += 4) R(2, y, 28, 1, P.wall2); for (var x = 4; x < 30; x += 8) for (var y2 = 12; y2 < 38; y2 += 8) R(x, y2 + 1, 1, 3, P.wall2);
    roofTop(o, P);
    R(2, 10, 28, 1, P.trim); R(1, 36, 30, 4, P.stone); R(1, 36, 30, 1, '#ffffff55');
    R(4, 23, 5, 7, P.trim); R(5, 24, 3, 5, P.glow); R(23, 23, 5, 7, P.trim); R(24, 24, 3, 5, P.glow); R(6, 24, 1, 5, '#ffffff66'); R(25, 24, 1, 5, '#ffffff66');
    R(10, 12, 12, 6, '#0a0710'); R(11, 13, 10, 4, P.door2); glyph(R, kind, 16, 15, P.glow);
    R(10, 19, 12, 17, P.trim); R(11, 20, 10, 16, P.door); R(12, 21, 4, 7, P.door2); R(16, 21, 4, 7, P.door2); R(12, 29, 8, 6, P.door2);
    R(11, 20, 10, 1, P.glow); R(10, 19, 1, 17, P.glow); R(21, 19, 1, 17, P.glow); R(19, 29, 2, 2, P.glow); R(13, 36, 6, 1, P.glow);
    outline(o); return o.c;
  }
  function mailbox(P) {
    var o = mk(24, 40), R = o.R;
    R(10, 22, 4, 16, P.wall2); R(10, 22, 1, 16, P.trim); R(6, 37, 12, 3, P.stone);
    R(2, 12, 20, 11, P.trim); R(3, 11, 18, 1, P.trim); R(3, 13, 18, 9, P.wall); R(3, 13, 18, 1, '#ffffff44');
    R(5, 15, 14, 2, '#0a0710'); R(6, 19, 12, 1, P.wall2);
    R(7, 18, 4, 3, P.glow); R(8, 18, 2, 1, '#0a0710'); R(18, 4, 2, 9, '#c9d0da'); R(14, 3, 6, 4, '#ff4d4d'); R(15, 4, 4, 1, '#ff9d9d');
    outline(o); return o.c;
  }
  function museum(P) {
    var o = mk(48, 40), R = o.R;
    for (var i = 0; i < 8; i++) R(3 + i, 2 + i, 30 - i * 2, 1, i % 2 ? P.stone : P.trim); R(3, 10, 30, 3, P.trim); R(3, 13, 30, 1, P.wall2);
    R(6, 3, 24, 7, P.wall2); R(13, 4, 10, 5, P.stone);  R(16, 5, 4, 3, '#0a0710'); R(17, 6, 2, 1, P.glow);
    R(5, 14, 26, 20, P.wall); for (var c = 0; c < 4; c++) { var cx = [5, 11, 22, 28][c]; R(cx, 14, 3, 20, P.stone); R(cx, 14, 1, 20, '#ffffff77'); R(cx + 2, 14, 1, 20, P.wall2); R(cx - 1, 14, 5, 2, P.trim); R(cx - 1, 33, 5, 2, P.trim); }
    R(14, 20, 8, 14, P.trim); R(15, 21, 6, 13, P.door); R(15, 21, 6, 1, P.glow); R(14, 20, 1, 14, P.glow); R(21, 20, 1, 14, P.glow); R(19, 28, 1, 2, P.glow); R(17, 22, 2, 5, P.door2);
    R(2, 34, 34, 2, P.stone); R(0, 36, 38, 4, P.stone); R(0, 36, 38, 1, '#ffffff66'); R(3, 38, 32, 1, P.wall2);
    // the lamp post that belongs to the museum: pole, arm, lantern, base, and a lit sign tag on it
    R(43, 12, 2, 24, P.wall2); R(42, 12, 1, 24, P.trim); R(41, 34, 6, 3, P.wall2); R(40, 37, 8, 3, P.stone); R(41, 10, 6, 2, P.trim);
    R(40, 4, 8, 6, P.trim); R(41, 5, 6, 4, P.glow); R(42, 6, 4, 2, '#ffffff'); R(39, 3, 10, 1, P.trim); R(43, 2, 2, 1, P.trim);
    R(38, 20, 4, 5, '#0a0710'); R(39, 21, 2, 3, P.glow);
    outline(o); return o.c;
  }
  function hand() { // FF-style selection pointer: a chunky white arrow with a blue edge, drawn pixel by pixel
    var o = mk(11, 12), R = o.R; R(4, 0, 3, 5, '#ffffff'); R(6, 0, 1, 5, '#9fb4ff'); R(0, 5, 11, 1, '#ffffff'); R(1, 6, 9, 1, '#ffffff'); R(2, 7, 7, 1, '#ffffff'); R(3, 8, 5, 1, '#ffffff'); R(4, 9, 3, 1, '#ffffff'); R(5, 10, 1, 1, '#ffffff');
    R(6, 5, 5, 1, '#9fb4ff'); R(6, 6, 4, 1, '#9fb4ff'); R(6, 7, 3, 1, '#9fb4ff'); R(6, 8, 2, 1, '#9fb4ff'); R(6, 9, 1, 1, '#9fb4ff');
    outline(o); return o.c.toDataURL();
  }
  IC.ents.sprite = function (kind, theme) {
    var k = kind + ':' + theme; if (cache[k]) return cache[k];
    var P = PAL[theme] || PAL.galaxy, c = kind === 'mail' ? mailbox(P) : kind === 'museum' ? museum(P) : door(kind, P);
    return cache[k] = { url: c.toDataURL(), w: c.width - 2, h: c.height - 2 };
  };
  var W = { dm: 19, mail: 13, gallery: 19, museum: 27, room: 19 };
  IC.ents.html = function (id, name, theme) {
    var s = IC.ents.sprite(id, theme), P = PAL[theme] || PAL.galaxy, esc = function (t) { return IC.ui.esc(t); };
    var lamp = id === 'museum' ? '<span class="lampglow" aria-hidden="true"></span>' : '';
    return '<span class="entw" style="--g:' + P.glow + ';width:' + W[id] + 'cqw;aspect-ratio:' + (s.w + 2) + '/' + (s.h + 2) + '"><img class="entimg" alt="" src="' + s.url + '">' + lamp + '<i class="spk" aria-hidden="true"></i><img class="hand" alt="" src="' + (IC.ents._h = IC.ents._h || hand()) + '"></span><span class="plq">' + esc(name) + '</span>';
  };
  IC.ents.style = function (id, theme) { var P = PAL[theme] || PAL.galaxy; return '--g:' + P.glow; };

  // ---------- press flash for every clickable feature (Parasite Eve / Final Fantasy style selection) ----------
  var SEL = '.ent,.tile,.alb,.dmrow,.dmsg,.gtile,.btn:not(:disabled),.chip,.ib,.tab,.tp,.frame,.fpick,.re,.lnk,.it.tap,.wf,.boom,.dmstk,.dmq';
  document.addEventListener('pointerdown', function (e) {
    var t = e.target.closest && e.target.closest(SEL); if (!t || t.classList.contains('x')) return;
    t.classList.remove('ffs'); void t.offsetWidth; t.classList.add('ffs'); clearTimeout(t._ff); t._ff = setTimeout(function () { t.classList.remove('ffs'); }, 560);
  }, true);
  IC.ents.flash = function (el) { el.classList.remove('sel'); void el.offsetWidth; el.classList.add('sel'); };
})();
