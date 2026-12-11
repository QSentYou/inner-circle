// The Inner Circle 0.4.3: envelope invite. Draws Fred's real envelope art (img/env/*, cut from the wax seal #2 images) on a canvas,
// animates seal break + flap open + card slide, writes the real code on the card, and encodes the same animation as a GIF on the device.
(function () {
  'use strict';
  var IC = window.IC = window.IC || {};
  var W = 1152, H = 864, CX0 = 140, CY0 = 298, CW = 868, CH = 420;   // card crop placement in the art
  var SEAL = { x: 404, y: 317, w: 396, h: 337 }, SEAL_TO = { x: 375, y: 30 }; // closed seal, and where the broken halves end up
  var CODE_Y = 507, CODE_X = 573;
  var SRC = { closed: 'img/env/closed.webp', card: 'img/env/card.webp', front: 'img/env/front.webp', seal: 'img/env/seal.webp' };
  var imgs = null;
  function load(base) {
    if (imgs) return imgs;
    imgs = Promise.all(Object.keys(SRC).map(function (k) { return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res([k, i]); }; i.onerror = function () { rej(new Error('Could not load envelope art')); }; i.src = (base || '') + SRC[k]; }); }))
      .then(function (a) { var o = {}; a.forEach(function (p) { o[p[0]] = p[1]; }); return o; });
    imgs.catch(function () { imgs = null; });
    return imgs;
  }
  var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (t) { t = cl(t); return 1 - Math.pow(1 - t, 3); };
  var inout = function (t) { t = cl(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var TOTAL = 3.0;
  // t in seconds (0 .. TOTAL). Draws one frame of the 1152x864 art into ctx (already scaled by the caller).
  function frame(ctx, I, t, code) {
    var crack = ease((t - .45) / .35), fade = inout((t - .8) / .7), slide = ease((t - 1.45) / .95), ink = cl((t - 2.2) / .5);
    ctx.clearRect(0, 0, W, H);
    if (fade < 1) { ctx.globalAlpha = 1; ctx.drawImage(I.closed, 0, 0, W, H); }
    if (fade > 0) {
      ctx.save(); ctx.globalAlpha = fade;
      var g = ctx.createLinearGradient(0, CY0, 0, CY0 + CH); g.addColorStop(0, '#2a0709'); g.addColorStop(1, '#5c1418');
      ctx.fillStyle = g; ctx.fillRect(CX0, CY0, CW, CH);
      var dy = (1 - slide) * 300;
      ctx.drawImage(I.card, CX0, CY0 + dy, CW, CH);
      if (ink > 0 && code) { ctx.globalAlpha = fade * ink; ctx.fillStyle = '#1e1912'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '600 60px Georgia, "Times New Roman", serif'; try { ctx.letterSpacing = '3px'; } catch (e) { }
        ctx.fillText(code, CODE_X, CODE_Y + dy); try { ctx.letterSpacing = '0px'; } catch (e) { } ctx.globalAlpha = fade; }
      ctx.drawImage(I.front, 0, 0, W, H);
      ctx.restore();
    }
    var sa = 1 - inout((t - .9) / .55);
    if (sa > 0) { // the two halves of the closed seal crack apart, rise toward the opened flap, and fade into the broken seal
      var up = inout((t - .8) / .7);
      [-1, 1].forEach(function (side) {
        ctx.save(); ctx.globalAlpha = sa;
        var ox = SEAL.x + (SEAL_TO.x - SEAL.x) * up + side * 22 * crack, oy = SEAL.y + (SEAL_TO.y - SEAL.y) * up + 6 * crack;
        var cx = ox + SEAL.w / 2, cy = oy + SEAL.h / 2;
        ctx.translate(cx, cy); ctx.rotate(side * .12 * crack); ctx.translate(-cx, -cy);
        ctx.beginPath(); var m = ox + SEAL.w * .5, pts = [[0, 0], [.04, .14], [-.05, .3], [.03, .46], [-.04, .62], [.05, .8], [-.02, 1]];
        ctx.moveTo(side < 0 ? ox - 4 : ox + SEAL.w + 4, oy - 4);
        pts.forEach(function (p) { ctx.lineTo(m + p[0] * SEAL.w * .5, oy + p[1] * SEAL.h); });
        ctx.lineTo(side < 0 ? ox - 4 : ox + SEAL.w + 4, oy + SEAL.h + 4); ctx.closePath(); ctx.clip();
        ctx.drawImage(I.seal, ox, oy, SEAL.w, SEAL.h); ctx.restore();
      });
    }
    ctx.globalAlpha = 1;
  }
  // ---------- invite link: the code rides in the #fragment (never sent to any server or written to its logs), lightly scrambled ----------
  var KEY = 'ICENV-SEAL2-FRED';
  function token(code) { var s = ''; for (var i = 0; i < code.length; i++) s += String.fromCharCode(code.charCodeAt(i) ^ KEY.charCodeAt(i % KEY.length)); return 'v1.' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function untoken(t) { try { t = String(t || ''); if (t.slice(0, 3) !== 'v1.') return null; var b = atob(t.slice(3).replace(/-/g, '+').replace(/_/g, '/')), s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b.charCodeAt(i) ^ KEY.charCodeAt(i % KEY.length)); return /^[A-Z0-9-]{6,24}$/.test(s) ? s : null; } catch (e) { return null; } }
  function link(code) { var u = location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, ''); return u + 'invite.html#i=' + token(code); }

  // ---------- copy with fallbacks ----------
  function copy(text, btn) {
    var done = function (ok) {
      if (btn) { var o = btn.dataset.lbl || btn.textContent; btn.dataset.lbl = o; btn.textContent = ok ? 'Copied ✓' : 'Select & copy'; btn.classList.toggle('copied', ok); setTimeout(function () { btn.textContent = o; btn.classList.remove('copied'); }, 1800); }
      if (IC.ui && IC.ui.toast) IC.ui.toast(ok ? 'Copied' : 'Press and hold the code to copy it'); else { var t = document.getElementById('toast'); if (t) { t.textContent = ok ? 'Copied' : 'Press and hold the code to copy it'; t.className = 'show'; setTimeout(function () { t.className = ''; }, 1800); } }
      return ok;
    };
    var legacy = function () { try { var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length); var ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; } };
    var sel = function () { var el = btn && btn.closest && btn.closest('[data-codebox]'); el = el && el.querySelector('.bigcode'); if (el) { var r = document.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } };
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(function () { return done(true); }, function () { var ok = legacy(); if (!ok) sel(); return done(ok); });
    var ok = legacy(); if (!ok) sel(); return Promise.resolve(done(ok));
  }

  // ---------- GIF encoder (global 256-colour palette by median cut, LZW) ----------
  function palette(samples) {
    var hist = new Map();
    samples.forEach(function (d) { for (var i = 0; i < d.length; i += 8) { var k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3); hist.set(k, (hist.get(k) || 0) + 1); } });
    var cols = []; hist.forEach(function (n, k) { cols.push([(k >> 10) & 31, (k >> 5) & 31, k & 31, n]); });
    var boxes = [cols];
    while (boxes.length < 256) {
      var bi = -1, br = 0, bc = 0;
      boxes.forEach(function (b, i) { if (b.length < 2) return; for (var c = 0; c < 3; c++) { var lo = 99, hi = -1; for (var j = 0; j < b.length; j++) { var v = b[j][c]; if (v < lo) lo = v; if (v > hi) hi = v; } var r = (hi - lo) * Math.log(b.length + 1); if (r > br) { br = r; bi = i; bc = c; } } });
      if (bi < 0) break;
      var b = boxes[bi].sort(function (x, y) { return x[bc] - y[bc]; }), tot = 0, half = 0, cut = 1; b.forEach(function (x) { tot += x[3]; });
      for (var j = 0; j < b.length - 1; j++) { half += b[j][3]; if (half >= tot / 2) { cut = j + 1; break; } }
      boxes.splice(bi, 1, b.slice(0, cut), b.slice(cut));
    }
    var pal = boxes.map(function (b) { var r = 0, g = 0, bb = 0, n = 0; b.forEach(function (x) { r += x[0] * x[3]; g += x[1] * x[3]; bb += x[2] * x[3]; n += x[3]; }); n = n || 1; return [Math.round(r / n * 8.22), Math.round(g / n * 8.22), Math.round(bb / n * 8.22)]; });
    while (pal.length < 256) pal.push([0, 0, 0]);
    var map = new Uint8Array(32768).fill(255), used = new Uint8Array(32768);
    return { pal: pal, idx: function (k) { if (used[k]) return map[k]; var r = ((k >> 10) & 31) * 8.22, g = ((k >> 5) & 31) * 8.22, b = (k & 31) * 8.22, best = 0, bd = 1e9; for (var i = 0; i < 256; i++) { var p = pal[i], dr = p[0] - r, dg = p[1] - g, db = p[2] - b, d = dr * dr * 2 + dg * dg * 4 + db * db * 3; if (d < bd) { bd = d; best = i; } } used[k] = 1; map[k] = best; return best; } };
  }
  function lzw(px) {
    var out = [], cur = 0, nb = 0, size = 9, dict = new Map(), next = 258, buf = [];
    var put = function (c) { cur |= c << nb; nb += size; while (nb >= 8) { buf.push(cur & 255); cur >>= 8; nb -= 8; } };
    put(256); var w = px[0];
    for (var i = 1; i < px.length; i++) { var k = px[i], key = w * 256 + k, v = dict.get(key);
      if (v !== undefined) { w = v; continue; }
      put(w); if (next < 4096) { dict.set(key, next++); if (next > (1 << size) && size < 12) size++; } else { put(256); dict.clear(); next = 258; size = 9; }
      w = k; }
    put(w); put(257); if (nb > 0) buf.push(cur & 255);
    for (var j = 0; j < buf.length; j += 255) { var n = Math.min(255, buf.length - j); out.push(n); for (var q = 0; q < n; q++) out.push(buf[j + q]); }
    out.push(0); return out;
  }
  function gif(code, opt) {
    opt = opt || {}; var w = opt.w || 320, h = Math.round(w * 3 / 4), fps = opt.fps || 10;
    return load(opt.base).then(function (I) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d', { willReadFrequently: true });
      x.scale(w / W, h / H);
      var times = []; for (var t = 0; t <= TOTAL + 1e-6; t += 1 / fps) times.push(t);
      var datas = [], dl = [], same = function (a, b) { if (!b) return false; for (var i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) return false; return true; };
      times.forEach(function (t) { frame(x, I, t, code); var d = x.getImageData(0, 0, w, h).data; if (same(d, datas[datas.length - 1])) dl[dl.length - 1] += Math.round(100 / fps); else { datas.push(d); dl.push(Math.round(100 / fps)); } });
      var P = palette([datas[0], datas[Math.floor(datas.length * .45)], datas[datas.length - 1]]);
      var B = [], s = function (str) { for (var i = 0; i < str.length; i++) B.push(str.charCodeAt(i)); }, u16 = function (v) { B.push(v & 255, (v >> 8) & 255); };
      s('GIF89a'); u16(w); u16(h); B.push(0xF7, 0, 0); P.pal.forEach(function (p) { B.push(p[0] & 255, p[1] & 255, p[2] & 255); });
      B.push(0x21, 0xFF, 11); s('NETSCAPE2.0'); B.push(3, 1, 0, 0, 0);
      var D4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      datas.forEach(function (d, fi) {
        var px = new Uint8Array(w * h);
        for (var i = 0, p = 0; p < px.length; p++, i += 4) { var o = (D4[((p / w | 0) & 3) * 4 + (p % w & 3)] - 7.5) * .5; var r = d[i] + o, g = d[i + 1] + o, b = d[i + 2] + o; r = r < 0 ? 0 : r > 255 ? 255 : r; g = g < 0 ? 0 : g > 255 ? 255 : g; b = b < 0 ? 0 : b > 255 ? 255 : b; px[p] = P.idx(((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)); }
        var delay = fi === 0 ? Math.max(dl[0], 60) : fi === datas.length - 1 ? 450 : dl[fi];
        B.push(0x21, 0xF9, 4, 0, delay & 255, delay >> 8, 0, 0);
        B.push(0x2C); u16(0); u16(0); u16(w); u16(h); B.push(0, 8);
        var z = lzw(px); for (var k = 0; k < z.length; k++) B.push(z[k]);
      });
      B.push(0x3B);
      return new Blob([new Uint8Array(B)], { type: 'image/gif' });
    });
  }
  IC.env = { W: W, H: H, TOTAL: TOTAL, load: load, frame: frame, token: token, untoken: untoken, link: link, copy: copy, gif: gif };
})();
