// The Inner Circle 0.4.6 (+0.4.8 eyewear, outfits, patterns, fit): premium illustrated avatar. One renderer for every place an avatar shows
// (profile badge, Town, games, chat, DM scene, creator). Same saved spec as before, so old avatars keep working.
(function () {
  const IC = window.IC = window.IC || {}, PX = () => IC.pix;
  const hx = h => { const n = parseInt(String(h || '#808080').slice(1), 16) || 0; return [n >> 16, (n >> 8) & 255, n & 255]; };
  const sh = (h, f) => '#' + hx(h).map(v => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f))).toString(16).padStart(2, '0')).join('');
  const PANTS = ['#3a3f58', '#4a3b2a', '#2b2b2b', '#2f5a8a', '#5a5a5a', '#6b2f3a'];
  const INK = '#160f1c', LINE = 'rgba(22,15,28,.6)', TAU = Math.PI * 2;
  let x = null;
  const P = fn => { const p = new Path2D(); fn(p); return p; };
  const ell = (cx, cy, rx, ry) => P(p => p.ellipse(cx, cy, rx, ry, 0, 0, TAU));
  const rr = (a, b, w, h, r) => P(p => p.roundRect(a, b, w, h, r));
  const cap = (x0, y0, ang, w, len) => { const q = new Path2D(), p = new Path2D(); q.roundRect(-w / 2, -w / 2, w, len + w, w / 2); p.addPath(q, new DOMMatrix().translate(x0, y0).rotate(-ang * 180 / Math.PI)); return p; };
  const end = (a, len) => [a[0] + Math.sin(a[2]) * len, a[1] + Math.cos(a[2]) * len];
  function fillS(path, base, o) {
    o = o || {}; const s = o.s == null ? 7 : o.s;
    x.save(); x.fillStyle = base; x.fill(path); x.clip(path);
    if (s) { x.fillStyle = o.dk || sh(base, .72); x.fillRect(-60, -60, 400, 500); x.translate(-s, -s * .8); x.fillStyle = base; x.fill(path); x.translate(s, s * .8); }
    if (o.hl) { const [a, b, r] = o.hl, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(255,255,255,' + (o.ha || .38) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }
    if (o.rim) { x.strokeStyle = o.rim; x.lineWidth = 3; x.translate(2, 2); x.stroke(path); x.translate(-2, -2); }
    x.restore();
    if (!o.ns) { x.strokeStyle = o.ln || LINE; x.lineWidth = o.lw || 2; x.stroke(path); }
  }
  const line = (pts, col, w) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.strokeStyle = col; x.lineWidth = w; x.stroke(); };
  const glow = (cx, cy, r, col) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  const HEAD = P(p => { p.moveTo(100, 46); p.bezierCurveTo(134, 46, 152, 68, 152, 102); p.bezierCurveTo(152, 136, 128, 154, 100, 154); p.bezierCurveTo(72, 154, 48, 136, 48, 102); p.bezierCurveTo(48, 68, 66, 46, 100, 46); p.closePath(); });
  const BANG = P(p => { p.moveTo(46, 114); p.bezierCurveTo(32, 12, 168, 12, 154, 114); p.quadraticCurveTo(151, 92, 141, 82); p.quadraticCurveTo(135, 96, 122, 84); p.quadraticCurveTo(112, 99, 100, 84); p.quadraticCurveTo(88, 99, 78, 84); p.quadraticCurveTo(65, 96, 59, 82); p.quadraticCurveTo(49, 92, 46, 114); p.closePath(); });
  const BUMPS = (cx, cy, R, r, a0, a1, n) => P(p => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R; p.moveTo(px + r, py); p.arc(px, py, r, 0, TAU); } });
  function fillH(path, c, o) {
    fillS(path, c.hc, Object.assign({ s: 6, dk: sh(c.hc, .62) }, o || {}));
    x.save(); x.clip(path); x.globalAlpha = .75; x.strokeStyle = sh(c.hc, 1.5); x.lineWidth = 4;
    x.beginPath(); x.ellipse(96, 98, 40, 44, 0, Math.PI * 1.12, Math.PI * 1.42); x.stroke();
    x.lineWidth = 2; x.beginPath(); x.ellipse(96, 98, 32, 36, 0, Math.PI * 1.16, Math.PI * 1.36); x.stroke(); x.restore();
  }
  function hairBack(c) {
    const h = c.hair;
    if (h === 'long') fillH(rr(40, 72, 120, 136, [52, 52, 26, 26]), c);
    if (h === 'afro') fillH(P(p => { p.addPath(BUMPS(100, 86, 56, 18, 0, TAU, 16)); p.addPath(ell(100, 86, 60, 58)); }), c, { ns: 1 });
    if (h === 'curly') fillH(P(p => { p.addPath(BUMPS(100, 96, 54, 13, Math.PI * .85, Math.PI * 2.15, 12)); p.addPath(ell(100, 96, 54, 50)); }), c, { ns: 1 });
    if (h === 'ponytail') fillH(P(p => { p.moveTo(136, 66); p.bezierCurveTo(180, 78, 186, 150, 168, 198); p.quadraticCurveTo(160, 210, 152, 198); p.bezierCurveTo(162, 150, 150, 106, 128, 88); p.closePath(); }), c);
    if (h === 'bun') { fillH(ell(100, 34, 21, 19), c); }
  }
  function hairFront(c) {
    const h = c.hair;
    if (h === 'bald') { x.save(); x.clip(HEAD); glow(80, 66, 30, 'rgba(255,255,255,.35)'); x.restore(); return; }
    if (h === 'mohawk') {
      x.save(); x.clip(HEAD); x.globalAlpha = .28; x.fillStyle = sh(c.hc, .7); x.fillRect(40, 40, 120, 46); x.restore();
      fillH(P(p => { p.moveTo(84, 82); p.quadraticCurveTo(80, 34, 100, 4); p.quadraticCurveTo(120, 34, 116, 82); p.quadraticCurveTo(100, 72, 84, 82); p.closePath(); }), c); return;
    }
    if (h === 'spiky') { fillH(P(p => { p.moveTo(46, 114); [[36, 80], [52, 82], [42, 50], [68, 62], [70, 28], [90, 50], [100, 16], [112, 48], [132, 26], [134, 60], [158, 48], [150, 82], [166, 80], [154, 114]].forEach(q => p.lineTo(q[0], q[1])); p.quadraticCurveTo(150, 92, 140, 82); p.lineTo(130, 96); p.lineTo(120, 82); p.lineTo(110, 98); p.lineTo(100, 82); p.lineTo(90, 98); p.lineTo(80, 82); p.lineTo(70, 96); p.lineTo(60, 82); p.quadraticCurveTo(50, 92, 46, 114); p.closePath(); }), c); return; }
    if (h === 'afro') { fillH(P(p => { p.moveTo(46, 110); p.bezierCurveTo(36, 30, 164, 30, 154, 110); p.quadraticCurveTo(150, 86, 138, 80); p.quadraticCurveTo(120, 90, 100, 80); p.quadraticCurveTo(80, 90, 62, 80); p.quadraticCurveTo(50, 86, 46, 110); p.closePath(); }), c); return; }
    if (h === 'curly') { fillH(P(p => { p.addPath(BANG); p.addPath(BUMPS(100, 84, 0, 0, 0, 0, 0)); for (let i = 0; i < 7; i++) { const cx = 56 + i * 14.6; p.moveTo(cx + 10, 84); p.arc(cx, 84, 10, 0, TAU); } }), c, { ns: 1 }); return; }
    if (h === 'sidepart') { fillH(P(p => { p.moveTo(46, 114); p.bezierCurveTo(32, 12, 168, 12, 154, 114); p.quadraticCurveTo(152, 92, 146, 84); p.quadraticCurveTo(128, 68, 104, 74); p.quadraticCurveTo(78, 80, 64, 100); p.quadraticCurveTo(56, 108, 46, 114); p.closePath(); }), c); line([[118, 40], [110, 72]], sh(c.hc, .55), 2.5); return; }
    fillH(BANG, c);
    if (h === 'long') { fillH(P(p => { p.moveTo(47, 100); p.quadraticCurveTo(40, 150, 50, 192); p.lineTo(63, 188); p.quadraticCurveTo(57, 150, 60, 106); p.closePath(); }), c); fillH(P(p => { p.moveTo(153, 100); p.quadraticCurveTo(160, 150, 150, 192); p.lineTo(137, 188); p.quadraticCurveTo(143, 150, 140, 106); p.closePath(); }), c); }
    if (h === 'braids') [50, 150].forEach(bx => { for (let i = 0; i < 7; i++) fillH(ell(bx, 122 + i * 12, 9 - i * .4, 8), c, { s: 3 }); fillS(rr(bx - 6, 204, 12, 6, 3), '#e8433a', { s: 2 }); });
    if (h === 'bun') fillS(rr(88, 46, 24, 7, 3), '#c9a227', { s: 2 });
    if (h === 'ponytail') fillS(rr(138, 76, 10, 14, 4), '#e8433a', { s: 2 });
  }
  function eye(ex, ey, k, st, inner) {
    const wide = st === 'wide', sharp = st === 'sharp', gl = st === 'glow';
    const rx = (wide ? 10.5 : 8.6) * k, ry = (sharp ? 6.8 : wide ? 12.5 : 10.6);
    const w = ell(ex, ey, rx, ry);
    x.save(); x.fillStyle = '#fbf7f2'; x.fill(w); x.clip(w);
    const ic = gl ? '#33d6ff' : '#5a3a26', g = x.createLinearGradient(0, ey - ry, 0, ey + ry); g.addColorStop(0, sh(ic, .45)); g.addColorStop(1, sh(ic, gl ? 1.5 : 1.35));
    x.fillStyle = g; x.fill(ell(ex + inner * 1.2, ey + 1, rx * .74, ry * .86));
    x.fillStyle = gl ? '#e8fbff' : '#140c10'; x.fill(ell(ex + inner * 1.2, ey + 1.5, rx * .32, ry * .4));
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(ex - rx, ey - ry, rx * 2, ry * .35);
    x.fillStyle = '#fff'; x.fill(ell(ex - rx * .32, ey - ry * .34, wide ? 3.4 : 2.6, wide ? 3.4 : 2.6)); x.fill(ell(ex + rx * .32, ey + ry * .32, 1.3, 1.3));
    x.restore();
    if (gl) { x.save(); x.globalCompositeOperation = 'lighter'; glow(ex, ey, 14, 'rgba(60,210,255,.45)'); x.restore(); }
    x.strokeStyle = INK; x.lineWidth = 3;
    if (sharp) { x.beginPath(); x.moveTo(ex - rx - 2 * inner, ey - ry + (inner > 0 ? -1 : 4)); x.lineTo(ex + rx + 2 * inner, ey - ry + (inner > 0 ? 4 : -1)); x.stroke(); }
    else { x.beginPath(); x.ellipse(ex, ey, rx + .8, ry + .8, 0, Math.PI * 1.06, Math.PI * 1.94); x.stroke(); }
    x.lineWidth = 1.2; x.strokeStyle = LINE; x.beginPath(); x.ellipse(ex, ey, rx, ry, 0, Math.PI * .2, Math.PI * .8); x.stroke();
  }
  function face(c, sp) {
    const S = c.S, st = sp.eyes || 'dot', ex = S ? [98, 134] : [80, 120], k = S ? [.82, 1] : [1, 1], bc = sh(c.hc, .78);
    // blush
    x.save(); x.clip(HEAD); x.globalAlpha = .22; x.fillStyle = '#ff6f7d'; (S ? [[140, 130]] : [[70, 130], [130, 130]]).forEach(q => x.fill(ell(q[0], q[1], 9, 5))); x.restore();
    if (st !== 'shades') ex.forEach((e, i) => eye(e, 112, k[i], st, i ? -1 : 1));
    x.lineWidth = 4.2; x.strokeStyle = bc;
    ex.forEach((e, i) => { const d = i ? -1 : 1; x.beginPath(); if (st === 'sharp') { x.moveTo(e - 11 * d, 90); x.lineTo(e + 10 * d, 96); } else { x.moveTo(e - 10, 94); x.quadraticCurveTo(e, 88, e + 10, 93); } x.stroke(); });
    if (st === 'shades') {
      const L = P(p => { p.roundRect(ex[0] - 15, 102, 30, 19, [5, 5, 10, 10]); p.roundRect(ex[1] - 15, 102, 30, 19, [5, 5, 10, 10]); });
      const g = x.createLinearGradient(0, 102, 0, 121); g.addColorStop(0, '#0a0a12'); g.addColorStop(1, '#2c3a5c');
      x.fillStyle = g; x.fill(L); x.save(); x.clip(L); line([[60, 124], [80, 100]], 'rgba(255,255,255,.4)', 4); line([[100, 124], [120, 100]], 'rgba(255,255,255,.4)', 4); x.restore();
      x.strokeStyle = INK; x.lineWidth = 2.5; x.stroke(L); line([[ex[0] + 15, 108], [ex[1] - 15, 108]], INK, 3);
    }
    if (st === 'scar') { line([[S ? 140 : 126, 94], [S ? 146 : 132, 130]], '#a8423f', 2.6); [[0, 0], [1, 12], [2, 24]].forEach(([i, d]) => line([[(S ? 138 : 124) + i * 2, 100 + d], [(S ? 146 : 132) + i * 2, 98 + d]], '#a8423f', 1.6)); }
    // nose + mouth
    if (S) line([[150, 116], [156, 124], [150, 128]], sh(c.sk, .62), 2.2); else line([[100, 120], [104, 126], [99, 129]], sh(c.sk, .64), 2.2);
    const mx = S ? 132 : 100;
    x.beginPath(); x.moveTo(mx - 8, 139); x.quadraticCurveTo(mx, 146, mx + 8, 139); x.strokeStyle = '#7a3a34'; x.lineWidth = 2.6; x.stroke();
  }
  function beard(c, sp) {
    const b = sp.beard; if (!b || b === 'none') return;
    x.save(); if (c.S) x.translate(14, 0);
    const full = P(p => { p.moveTo(50, 108); p.bezierCurveTo(50, 150, 74, 172, 100, 172); p.bezierCurveTo(126, 172, 150, 150, 150, 108); p.bezierCurveTo(146, 128, 132, 134, 118, 132); p.quadraticCurveTo(100, 128, 82, 132); p.bezierCurveTo(68, 134, 54, 128, 50, 108); p.closePath(); });
    const mus = P(p => { p.moveTo(82, 135); p.quadraticCurveTo(92, 126, 100, 131); p.quadraticCurveTo(108, 126, 118, 135); p.quadraticCurveTo(110, 139, 100, 136); p.quadraticCurveTo(90, 139, 82, 135); p.closePath(); });
    if (b === 'stubble') { x.save(); x.clip(HEAD); x.clip(full); x.fillStyle = sh(c.sk, .55); x.globalAlpha = .35; x.fillRect(40, 100, 130, 80); x.globalAlpha = .5; x.fillStyle = sh(c.hc, .7); for (let i = 0; i < 90; i++) { const a = (i * 37) % 100, bq = (i * 53) % 44; x.fillRect(52 + a, 128 + bq, 1.6, 1.6); } x.restore(); }
    if (b === 'beard') { x.save(); x.clip(HEAD); fillH(full, c, { s: 5 }); x.restore(); fillH(mus, c, { s: 2 }); x.fillStyle = '#7a3a34'; x.fill(ell(100, 142, 6, 3)); }
    if (b === 'mustache') fillH(mus, c, { s: 2 });
    if (b === 'goatee') { fillH(ell(100, 156, 11, 10), c, { s: 3 }); fillH(mus, c, { s: 2 }); }
    x.restore();
  }
  function hat(c, sp) {
    const t = sp.hat, S = c.S, B = c.B; if (!t || t === 'none') return;
    if (t === 'cap') { fillS(P(p => { p.moveTo(46, 94); p.bezierCurveTo(44, 30, 156, 30, 154, 94); p.quadraticCurveTo(100, 82, 46, 94); p.closePath(); }), '#d94848', { hl: [76, 52, 30] }); line([[100, 40], [100, 86]], 'rgba(0,0,0,.25)', 2); if (!B) fillS(S ? ell(140, 92, 40, 8) : ell(100, 93, 58, 10), '#a33030', { s: 3 }); fillS(ell(100, 38, 6, 4), '#a33030', { s: 1 }); if (!B && !S) { x.fillStyle = '#fff'; x.fill(ell(100, 66, 9, 7)); x.fillStyle = '#d94848'; x.fill(ell(100, 66, 4, 3)); } }
    if (t === 'beanie') { fillS(P(p => { p.moveTo(46, 98); p.bezierCurveTo(42, 26, 158, 26, 154, 98); p.closePath(); }), '#3a8f7a', { hl: [74, 52, 30] }); fillS(rr(43, 84, 114, 20, 9), '#2d6e5e', { s: 3 }); for (let i = 0; i < 9; i++) line([[52 + i * 12, 87], [52 + i * 12, 101]], 'rgba(0,0,0,.22)', 2); fillS(ell(100, 32, 14, 13), '#f2efe6', { s: 4, hl: [95, 27, 8] }); }
    if (t === 'band') { fillS(P(p => { p.moveTo(47, 86); p.quadraticCurveTo(100, 66, 153, 86); p.lineTo(153, 99); p.quadraticCurveTo(100, 80, 47, 99); p.closePath(); }), '#e8433a', { s: 3 }); fillS(P(p => { p.moveTo(150, 90); p.lineTo(176, 108); p.lineTo(170, 116); p.closePath(); }), '#c43a32', { s: 2 }); fillS(P(p => { p.moveTo(150, 92); p.lineTo(166, 124); p.lineTo(158, 126); p.closePath(); }), '#c43a32', { s: 2 }); }
    if (t === 'crown') { const g = x.createLinearGradient(0, 30, 0, 76); g.addColorStop(0, '#fff2a8'); g.addColorStop(.5, '#f2c84b'); g.addColorStop(1, '#b8862a'); const cp = P(p => { p.moveTo(58, 76); p.lineTo(56, 40); p.lineTo(72, 56); p.lineTo(86, 28); p.lineTo(100, 50); p.lineTo(114, 28); p.lineTo(128, 56); p.lineTo(144, 40); p.lineTo(142, 76); p.quadraticCurveTo(100, 68, 58, 76); p.closePath(); }); fillS(cp, g, { s: 0 }); x.strokeStyle = '#7a5418'; x.lineWidth = 2; x.stroke(cp); [[86, 28], [114, 28], [56, 40], [144, 40]].forEach(q => fillS(ell(q[0], q[1], 4, 4), '#fff2a8', { s: 1 })); fillS(ell(100, 64, 6, 6), '#d63a6a', { s: 2, hl: [98, 62, 4] }); fillS(ell(78, 66, 4.5, 4.5), '#3aa0d6', { s: 1 }); fillS(ell(122, 66, 4.5, 4.5), '#3fbf6a', { s: 1 }); }
  }
  function wings() {
    [1, -1].forEach(d => { x.save(); if (d < 0) { x.translate(200, 0); x.scale(-1, 1); } const w = P(p => { p.moveTo(76, 172); p.bezierCurveTo(26, 112, 2, 158, 10, 206); p.bezierCurveTo(16, 236, 44, 230, 58, 214); p.bezierCurveTo(40, 232, 52, 250, 70, 222); p.closePath(); }); x.globalAlpha = .92; fillS(w, '#bff0d4', { s: 5, dk: '#8fd9b0', hl: [34, 160, 30] }); x.globalAlpha = 1; line([[72, 180], [30, 160]], '#5fb98a', 2); line([[70, 190], [22, 200]], '#5fb98a', 2); line([[68, 200], [44, 222]], '#5fb98a', 2); x.restore(); });
  }
  function item(it, h, S) {
    const [a, b] = h, steel = '#b8c2cc', wood = '#7a5230';
    const blade = (col, hi, thorn) => { const p = P(q => { q.moveTo(a - 6, b - 14); q.lineTo(a - 6, b - 108); q.lineTo(a, b - 124); q.lineTo(a + 6, b - 108); q.lineTo(a + 6, b - 14); q.closePath(); }); x.save(); x.shadowColor = col; x.shadowBlur = 14; const g = x.createLinearGradient(a - 6, 0, a + 6, 0); g.addColorStop(0, hi); g.addColorStop(.5, col); g.addColorStop(1, sh(col, .6)); x.fillStyle = g; x.fill(p); x.restore(); x.strokeStyle = LINE; x.lineWidth = 2; x.stroke(p); line([[a - 1, b - 20], [a - 1, b - 112]], 'rgba(255,255,255,.6)', 1.5); if (thorn) for (let i = 0; i < 4; i++) { const y = b - 34 - i * 20, d = i % 2 ? 1 : -1; fillS(P(q => { q.moveTo(a + 5 * d, y); q.lineTo(a + 14 * d, y - 6); q.lineTo(a + 5 * d, y - 8); q.closePath(); }), '#2f8a45', { s: 0 }); } fillS(rr(a - 17, b - 17, 34, 7, 3), '#c9a227', { s: 2 }); fillS(rr(a - 4, b - 10, 8, 22, 3), '#3a2618', { s: 2 }); };
    if (it === 'wrench') { fillS(rr(a - 4, b - 58, 8, 78, 4), steel, { s: 2 }); x.lineCap = 'butt'; x.beginPath(); x.arc(a, b - 66, 10, -Math.PI / 2 + .7, -Math.PI / 2 - .7 + TAU); x.strokeStyle = INK; x.lineWidth = 11; x.stroke(); x.strokeStyle = steel; x.lineWidth = 7; x.stroke(); x.lineCap = 'round'; }
    if (it === 'crowbar') { fillS(rr(a - 3.5, b - 72, 7, 96, 3), '#b33a3a', { s: 2 }); x.beginPath(); x.arc(a + 8, b - 72, 8, Math.PI, Math.PI * 1.9); x.strokeStyle = INK; x.lineWidth = 9; x.stroke(); x.strokeStyle = '#b33a3a'; x.lineWidth = 6; x.stroke(); }
    if (it === 'lantern') { x.save(); x.globalCompositeOperation = 'lighter'; glow(a, b + 26, 34, 'rgba(255,212,96,.55)'); x.restore(); line([[a, b], [a, b + 8]], INK, 2.5); fillS(rr(a - 13, b + 8, 26, 32, 7), '#4a3b2a', { s: 2 }); const gg = x.createRadialGradient(a, b + 24, 1, a, b + 24, 12); gg.addColorStop(0, '#fffbe0'); gg.addColorStop(1, '#ffb52e'); fillS(rr(a - 8, b + 12, 16, 24, 4), gg, { s: 0 }); }
    if (it === 'emberblade') blade('#ff7a2a', '#ffe08a');
    if (it === 'thornsword') blade('#4fbf6a', '#c8ffd4', 1);
    if (it === 'katana') { const p = P(q => { q.moveTo(a - 3, b - 16); q.quadraticCurveTo(a - 7, b - 82, a + 4, b - 142); q.lineTo(a + 7, b - 138); q.quadraticCurveTo(a + 3, b - 82, a + 4, b - 16); q.closePath(); }); const g = x.createLinearGradient(a - 6, 0, a + 6, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8a96a4'); fillS(p, g, { s: 0 }); fillS(ell(a, b - 15, 10, 4), '#c9a227', { s: 2 }); fillS(rr(a - 4, b - 12, 8, 30, 3), '#2a2230', { s: 0 }); for (let i = 0; i < 4; i++) line([[a - 4, b - 8 + i * 7], [a + 4, b - 4 + i * 7]], '#c9a227', 1.4); }
    if (it === 'harpoon') { fillS(rr(a - 3, b - 150, 6, 228, 3), wood, { s: 2 }); fillS(P(q => { q.moveTo(a, b - 176); q.lineTo(a + 9, b - 148); q.lineTo(a + 3, b - 150); q.lineTo(a + 3, b - 140); q.lineTo(a - 3, b - 140); q.lineTo(a - 3, b - 150); q.lineTo(a - 9, b - 148); q.closePath(); }), '#cfd6dc', { s: 2 }); }
    if (it === 'voltblaster') { fillS(rr(a - 6, b - 14, 46, 16, 7), '#5a6578', { s: 3, hl: [a + 6, b - 12, 14] }); fillS(rr(a + 38, b - 10, 12, 8, 2), '#3a4252', { s: 1 }); fillS(rr(a - 4, b - 2, 12, 18, 4), '#3a4252', { s: 2 }); x.save(); x.shadowColor = '#5ad1ff'; x.shadowBlur = 10; [0, 1, 2].forEach(i => line([[a + 12 + i * 8, b - 13], [a + 12 + i * 8, b + 1]], '#5ad1ff', 3)); x.restore(); }
    if (it === 'pistol') { fillS(rr(a - 4, b - 13, 34, 11, 3), '#3a3f48', { s: 2, hl: [a + 8, b - 12, 10] }); fillS(rr(a - 4, b - 5, 11, 19, 3), '#2a2e36', { s: 2 }); line([[a + 2, b - 10], [a + 26, b - 10]], 'rgba(255,255,255,.3)', 1.5); }
    if (it === 'rifle') { fillS(rr(a - 6, b - 2, 12, 50, 5), wood, { s: 2 }); fillS(rr(a - 5, b - 84, 10, 90, 3), '#3a3f48', { s: 2 }); fillS(rr(a - 2.5, b - 132, 5, 52, 2), '#2a2e36', { s: 1 }); fillS(rr(a + 5, b - 74, 8, 30, 3), '#22262e', { s: 1 }); x.fillStyle = '#5ad1ff'; x.fill(ell(a + 9, b - 74, 3, 2)); }
    if (it === 'axe') { fillS(rr(a - 4, b - 92, 8, 124, 4), wood, { s: 2 }); const g = x.createLinearGradient(a, 0, a + 40, 0); g.addColorStop(0, '#8a96a4'); g.addColorStop(1, '#eef3f8'); fillS(P(q => { q.moveTo(a + 2, b - 88); q.quadraticCurveTo(a + 34, b - 104, a + 40, b - 72); q.quadraticCurveTo(a + 36, b - 42, a + 2, b - 58); q.closePath(); }), g, { s: 0 }); fillS(P(q => { q.moveTo(a - 2, b - 84); q.quadraticCurveTo(a - 18, b - 76, a - 2, b - 64); q.closePath(); }), '#9aa3ad', { s: 0 }); }
    if (it === 'staff') { fillS(rr(a - 4, b - 132, 8, 212, 4), wood, { s: 2 }); x.save(); x.globalCompositeOperation = 'lighter'; glow(a, b - 152, 30, 'rgba(180,110,255,.6)'); x.restore(); const g = x.createLinearGradient(a - 8, 0, a + 8, 0); g.addColorStop(0, '#f0dcff'); g.addColorStop(1, '#7a3ac0'); fillS(P(q => { q.moveTo(a, b - 176); q.lineTo(a + 9, b - 152); q.lineTo(a, b - 134); q.lineTo(a - 9, b - 152); q.closePath(); }), g, { s: 0 }); line([[a - 8, b - 128], [a - 10, b - 142]], '#c9a227', 3); line([[a + 8, b - 128], [a + 10, b - 142]], '#c9a227', 3); }
  }
  function shield(h) {
    const [a, b] = h, p = P(q => { q.moveTo(a - 24, b - 52); q.lineTo(a + 24, b - 52); q.lineTo(a + 24, b - 16); q.quadraticCurveTo(a + 24, b + 14, a, b + 28); q.quadraticCurveTo(a - 24, b + 14, a - 24, b - 16); q.closePath(); });
    fillS(p, '#b8c2cc', { s: 4, hl: [a - 12, b - 44, 20] });
    const i = P(q => { q.moveTo(a - 17, b - 45); q.lineTo(a + 17, b - 45); q.lineTo(a + 17, b - 16); q.quadraticCurveTo(a + 17, b + 6, a, b + 18); q.quadraticCurveTo(a - 17, b + 6, a - 17, b - 16); q.closePath(); });
    fillS(i, '#3c62a8', { s: 3, ns: 1 });
    fillS(P(q => { q.moveTo(a - 8, b - 4); q.lineTo(a - 8, b - 30); q.lineTo(a - 4, b - 30); q.lineTo(a - 4, b - 25); q.lineTo(a + 4, b - 25); q.lineTo(a + 4, b - 30); q.lineTo(a + 8, b - 30); q.lineTo(a + 8, b - 4); q.closePath(); }), '#f2c84b', { s: 1 });
  }
  function arm(a, c, back) {
    const len = 70, h = end(a, len), dim = back ? .82 : 1, sk = sh(c.sk, dim);
    fillS(cap(a[0], a[1], a[2], 18, len), sk, { s: 4 });
    const full = !['tee', 'tactical', 'polo', 'tank', 'overalls'].includes(c.fit), col = sh(c.fit === 'suit' ? '#1e2230' : c.fit === 'armor' ? '#9aa3ad' : c.fit === 'varsity' ? c.ac : c.shc, dim);
    if (c.fit === 'tank') return h;
    fillS(cap(a[0], a[1], a[2], 23, full ? 60 : 26), col, { s: 4 });
    if (c.fit === 'armor') { fillS(cap(a[0], a[1], a[2], 25, 0), '#c9a227', { s: 0 }); const g = end(a, 54); fillS(rr(g[0] - 13, g[1] - 6, 26, 12, 4), '#d6dde4', { s: 2 }); }
    if (c.fit === 'suit') { const g = end(a, 60); fillS(ell(g[0], g[1], 10, 4), '#f2f2f2', { s: 1 }); }
    return h;
  }
  const hand = (h, c, back) => fillS(ell(h[0], h[1] + 3, 11, 11), sh(c.sk, back ? .82 : 1), { s: 3 });
  function torso(c, sp) {
    const S = c.S, B = c.B, fit = c.fit;
    const T = S ? P(p => { p.moveTo(72, 162); p.quadraticCurveTo(100, 150, 128, 162); p.lineTo(132, 240); p.quadraticCurveTo(100, 250, 68, 240); p.closePath(); })
      : P(p => { p.moveTo(60, 170); p.quadraticCurveTo(62, 154, 80, 152); p.lineTo(120, 152); p.quadraticCurveTo(138, 154, 140, 170); p.lineTo(136, 240); p.quadraticCurveTo(100, 250, 64, 240); p.closePath(); });
    const base = fit === 'suit' ? '#1e2230' : fit === 'armor' ? '#9aa3ad' : c.shc;
    fillS(T, base, { s: 8, hl: [78, 168, 34], ha: fit === 'armor' ? .55 : .28 });
    pattern(T, sp, base, c.ac); fit2(c, sp, T);
    x.save(); x.clip(T);
    const cx = S ? 112 : 100;
    if (B) { if (fit === 'hoodie') fillS(ell(100, 172, 30, 24), sh(base, .75), { s: 3 }); if (fit === 'tactical') fillS(rr(64, 160, 72, 80, 8), '#4a5a3a', { s: 4 }); line([[100, 160], [100, 236]], 'rgba(0,0,0,.18)', 2); x.restore(); return; }
    if (fit === 'tee') { fillS(ell(cx, 150, 15, 10), c.sk, { s: 2 }); x.beginPath(); x.ellipse(cx, 150, 17, 12, 0, .1, Math.PI - .1); x.strokeStyle = sh(base, .6); x.lineWidth = 3; x.stroke(); const st = P(p => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5, b = a + TAU / 10; p.lineTo(cx + Math.cos(a) * 9, 196 + Math.sin(a) * 9); p.lineTo(cx + Math.cos(b) * 4, 196 + Math.sin(b) * 4); } p.closePath(); }); x.fillStyle = sh(base, 1.45); x.fill(st); }
    if (fit === 'jacket') { fillS(P(p => { p.moveTo(cx - 11, 152); p.lineTo(cx + 11, 152); p.lineTo(cx + 7, 244); p.lineTo(cx - 7, 244); p.closePath(); }), '#ece6dc', { s: 3 }); fillS(P(p => { p.moveTo(cx - 12, 152); p.lineTo(cx - 24, 156); p.lineTo(cx - 8, 192); p.closePath(); }), sh(base, .78), { s: 0 }); fillS(P(p => { p.moveTo(cx + 12, 152); p.lineTo(cx + 24, 156); p.lineTo(cx + 8, 192); p.closePath(); }), sh(base, .78), { s: 0 }); line([[cx - 34, 214], [cx - 18, 214]], sh(base, .55), 2.5); line([[cx + 18, 214], [cx + 34, 214]], sh(base, .55), 2.5); }
    if (fit === 'hoodie') { fillS(rr(cx - 26, 204, 52, 26, 10), sh(base, .86), { s: 3 }); line([[cx - 7, 160], [cx - 9, 192]], '#f2efe6', 2.5); line([[cx + 7, 160], [cx + 9, 192]], '#f2efe6', 2.5); fillS(ell(cx - 9, 194, 2.5, 3), '#c9a227', { s: 0 }); fillS(ell(cx + 9, 194, 2.5, 3), '#c9a227', { s: 0 }); }
    if (fit === 'suit') { fillS(P(p => { p.moveTo(cx - 15, 152); p.lineTo(cx, 192); p.lineTo(cx + 15, 152); p.closePath(); }), '#f4f4f4', { s: 2 }); fillS(P(p => { p.moveTo(cx - 4, 158); p.lineTo(cx + 4, 158); p.lineTo(cx + 7, 196); p.lineTo(cx, 204); p.lineTo(cx - 7, 196); p.closePath(); }), c.shc, { s: 2 }); line([[cx - 15, 152], [cx - 4, 210]], '#3a4058', 2.5); line([[cx + 15, 152], [cx + 4, 210]], '#3a4058', 2.5); fillS(P(p => { p.moveTo(cx + 18, 178); p.lineTo(cx + 30, 176); p.lineTo(cx + 28, 184); p.lineTo(cx + 18, 184); p.closePath(); }), '#c9a227', { s: 0 }); [212, 226].forEach(y => fillS(ell(cx, y, 2.5, 2.5), '#c9a227', { s: 0 })); }
    if (fit === 'tactical') { fillS(rr(64, 160, 72, 80, 9), '#4a5a3a', { s: 5, hl: [76, 166, 24] }); [[70, 202], [92, 202], [114, 202]].forEach(q => fillS(rr(q[0], q[1], 17, 20, 4), '#38462c', { s: 2 })); line([[74, 160], [82, 196]], '#2a3320', 4); line([[126, 160], [118, 196]], '#2a3320', 4); fillS(rr(cx - 12, 172, 24, 10, 3), '#2a3320', { s: 0 }); }
    if (fit === 'armor') { [178, 198, 218].forEach(y => line([[60, y], [140, y]], 'rgba(40,46,56,.45)', 2)); line([[60, 170], [140, 170]], 'rgba(255,255,255,.6)', 3); fillS(ell(cx, 192, 12, 12), '#c9a227', { s: 3, hl: [cx - 4, 188, 8] }); fillS(ell(cx, 192, 5, 5), '#d63a3a', { s: 1 }); }
    x.restore();
  }

  // ---------- 0.4.8 eyewear: original takes on classic frame styles (no brands) ----------
  const TINT = { clear: ['rgba(200,230,255,.34)', 'rgba(255,255,255,.22)'], smoke: ['#1a1d26', '#3a4258'], amber: ['#6b3a0e', '#d98a2b'], rose: ['#7a2a44', '#f28aa8'], ocean: ['#0d2c5a', '#4aa8d8'], emerald: ['#0d3a2a', '#3fbf8a'], mirror: ['#c9d6e8', '#5a6a8a'], sunset: ['#5a1a6a', '#ff9a3a'] };
  const GFRAME = ['#15121a', '#c9a227', '#b8c2cc', '#7a3a24', '#8a1c2c', '#1f3a6a', '#f4f1ea', '#d0789a'];
  function lens(L, sp, dark) {
    const t = TINT[sp.tint || (dark ? 'smoke' : 'clear')] || TINT.clear, b = L.getBounds ? null : null;
    const g = x.createLinearGradient(0, 98, 0, 126); g.addColorStop(0, t[0]); g.addColorStop(1, t[1]);
    x.save(); x.fillStyle = g; x.fill(L); x.clip(L); line([[58, 128], [84, 96]], 'rgba(255,255,255,.45)', 4); line([[98, 128], [124, 96]], 'rgba(255,255,255,.45)', 4); line([[116, 128], [142, 96]], 'rgba(255,255,255,.25)', 2); x.restore();
  }
  function glasses(c, sp) {
    const t = sp.glasses; if (!t || t === 'none') return;
    const S = c.S, B = c.B, fc = GFRAME[sp.gc | 0] || GFRAME[0], ex = S ? [134] : [80, 120], y = 111;
    const sun = /^(aviator|wayfarer|sport|shield|cateye)$/.test(t) && !sp.tint ? 1 : 0;
    if (B) { [[50, 108], [150, 108]].forEach(q => line([[q[0], q[1]], [q[0] + (q[0] < 100 ? 10 : -10), q[1] + 4]], fc, 3)); line([[52, 106], [148, 106]], 'rgba(0,0,0,.0)', 1); return; }
    const shape = (cx, i) => P(p => {
      const d = i ? -1 : 1;
      if (t === 'aviator') { p.moveTo(cx - 15, y - 9); p.quadraticCurveTo(cx, y - 13, cx + 15, y - 9); p.bezierCurveTo(cx + 17, y + 6, cx + 8, y + 14, cx, y + 13); p.bezierCurveTo(cx - 10, y + 12, cx - 17, y + 4, cx - 15, y - 9); p.closePath(); }
      else if (t === 'wayfarer') { p.moveTo(cx - 17, y - 10); p.lineTo(cx + 17, y - 11); p.lineTo(cx + 13, y + 9); p.quadraticCurveTo(cx, y + 12, cx - 13, y + 9); p.closePath(); }
      else if (t === 'round') { p.arc(cx, y, 12, 0, TAU); }
      else if (t === 'cateye') { p.moveTo(cx - 14 * d, y - 4); p.quadraticCurveTo(cx, y - 11, cx + 18 * d, y - 13); p.quadraticCurveTo(cx + 14 * d, y + 10, cx, y + 10); p.quadraticCurveTo(cx - 14 * d, y + 9, cx - 14 * d, y - 4); p.closePath(); }
      else if (t === 'clubmaster' || t === 'rect') { p.roundRect(cx - 15, y - 9, 30, 19, t === 'rect' ? 4 : [3, 3, 9, 9]); }
      else if (t === 'oval') { p.ellipse(cx, y, 14, 9, 0, 0, TAU); }
      else if (t === 'square') { p.roundRect(cx - 16, y - 11, 32, 22, 5); }
      else { p.roundRect(cx - 15, y - 9, 30, 19, 6); }
    });
    if ((t === 'sport' || t === 'shield') && !S) {
      const W = P(p => { p.moveTo(52, y - 10); p.quadraticCurveTo(100, y - 18, 148, y - 10); p.quadraticCurveTo(150, y + 8, 132, y + 13); p.quadraticCurveTo(112, y + 15, 104, y + 4); p.quadraticCurveTo(100, y + 1, 96, y + 4); p.quadraticCurveTo(88, y + 15, 68, y + 13); p.quadraticCurveTo(50, y + 8, 52, y - 10); p.closePath(); });
      lens(W, sp, 1); x.strokeStyle = fc; x.lineWidth = t === 'sport' ? 4 : 2; x.stroke(W); if (t === 'sport') line([[54, y - 11], [146, y - 11]], fc, 5); return;
    }
    if ((t === 'sport' || t === 'shield') && S) { const W = P(p => { p.moveTo(110, y - 11); p.quadraticCurveTo(150, y - 14, 150, y - 4); p.quadraticCurveTo(148, y + 12, 128, y + 12); p.quadraticCurveTo(112, y + 10, 110, y - 11); p.closePath(); }); lens(W, sp, 1); x.strokeStyle = fc; x.lineWidth = 3; x.stroke(W); line([[110, y - 8], [72, y - 4]], fc, 4); return; }
    const L = new Path2D(); ex.forEach((e, i) => L.addPath(shape(e, i)));
    lens(L, sp, sun);
    const thick = t === 'wayfarer' || t === 'square' ? 5 : t === 'clubmaster' ? 2 : 2.6;
    // 0.4.9: bold frame + light rim so glasses read at Town scale (about 1/3 size)
    x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = Math.max(4.5, thick * 1.7) + 3.5; x.stroke(L);
    x.strokeStyle = fc; x.lineWidth = Math.max(4.5, thick * 1.7); x.stroke(L);
    if (t === 'clubmaster') ex.forEach(e => { x.beginPath(); x.moveTo(e - 16, y - 7); x.quadraticCurveTo(e, y - 13, e + 16, y - 8); x.strokeStyle = fc === '#c9a227' ? '#15121a' : fc; x.lineWidth = 6; x.stroke(); });
    if (t === 'aviator' && !S) { line([[95, y - 9], [105, y - 9]], fc, 2); line([[95, y - 4], [105, y - 4]], fc, 1.6); }
    if (!S) { x.beginPath(); x.moveTo(ex[0] + 13, y - 4); x.quadraticCurveTo(100, y - 9, ex[1] - 13, y - 4); x.strokeStyle = fc; x.lineWidth = Math.max(4, thick * 1.3); x.stroke(); line([[ex[0] - 15, y - 5], [50, y - 6]], fc, 4.5); line([[ex[1] + 15, y - 5], [150, y - 6]], fc, 4.5); }
    else { line([[ex[0] - 15, y - 5], [72, y - 3]], fc, 3.2); line([[ex[0] + 15, y - 4], [150, y]], fc, 2.4); }
    if (sp.chain && !S) { x.beginPath(); x.moveTo(50, y - 4); x.quadraticCurveTo(46, 150, 64, 160); x.moveTo(150, y - 4); x.quadraticCurveTo(154, 150, 136, 160); x.setLineDash([2, 2]); x.strokeStyle = '#f2c84b'; x.lineWidth = 2; x.stroke(); x.setLineDash([]); }
  }
  // ---------- 0.4.8 clothing: patterns, accent colour, fit ----------
  function pattern(T, sp, base, ac) {
    const p = sp.pat; if (!p || p === 'none') return; x.save(); x.clip(T); x.globalAlpha = .55;
    if (p === 'stripes') for (let yy = 150; yy < 260; yy += 12) { x.fillStyle = ac; x.fillRect(40, yy, 130, 5); }
    if (p === 'pinstripe') for (let xx = 54; xx < 150; xx += 8) line([[xx, 150], [xx, 250]], ac, 1.2);
    if (p === 'plaid') { for (let yy = 148; yy < 260; yy += 18) { x.fillStyle = ac; x.fillRect(40, yy, 130, 6); } x.globalAlpha = .4; for (let xx = 50; xx < 160; xx += 18) { x.fillStyle = ac; x.fillRect(xx, 140, 6, 120); } x.globalAlpha = .5; for (let yy = 154; yy < 260; yy += 18) line([[40, yy], [170, yy]], sh(base, .5), 1); }
    if (p === 'camo') { const cs = [sh(base, .6), ac, sh(base, 1.35)]; for (let i = 0; i < 26; i++) { x.fillStyle = cs[i % 3]; x.fill(ell(50 + (i * 37) % 100, 150 + (i * 53) % 100, 9 + (i % 4) * 3, 5 + (i % 3) * 3)); } }
    if (p === 'dots') { x.fillStyle = ac; for (let yy = 156; yy < 250; yy += 14) for (let xx = 52 + ((yy / 14) % 2) * 7; xx < 150; xx += 14) x.fill(ell(xx, yy, 2.6, 2.6)); }
    if (p === 'chevron') for (let yy = 150; yy < 260; yy += 16) line([[50, yy], [100, yy + 10], [150, yy]], ac, 4);
    if (p === 'colorblock') { x.globalAlpha = .9; x.fillStyle = ac; x.fillRect(40, 196, 130, 70); }
    x.restore();
  }
  function fit2(c, sp, T) {
    const f = c.fit, S = c.S, B = c.B, cx = S ? 112 : 100, ac = c.ac, base = c.shc;
    x.save(); x.clip(T);
    if (f === 'bomber') { fillS(rr(56, 228, 88, 16, 6), ac, { s: 2 }); if (!B) { fillS(ell(cx, 154, 22, 9), ac, { s: 2 }); line([[cx, 158], [cx, 236]], '#d6dde4', 2.5); fillS(rr(cx + 14, 178, 18, 8, 3), sh(base, .75), { s: 0 }); } }
    if (f === 'flannel' && !B) { line([[cx, 156], [cx, 240]], sh(base, .5), 2); [172, 192, 212, 230].forEach(y => fillS(ell(cx + 3, y, 2.4, 2.4), '#f4f1ea', { s: 0 })); fillS(P(p => { p.moveTo(cx - 16, 152); p.lineTo(cx - 2, 166); p.lineTo(cx - 20, 168); p.closePath(); }), sh(base, .8), { s: 0 }); fillS(P(p => { p.moveTo(cx + 16, 152); p.lineTo(cx + 2, 166); p.lineTo(cx + 20, 168); p.closePath(); }), sh(base, .8), { s: 0 }); fillS(rr(cx - 32, 178, 18, 16, 3), sh(base, .85), { s: 1 }); }
    if (f === 'varsity') { for (let i = 0; i < 3; i++) line([[56, 232 + i * 4], [144, 232 + i * 4]], i % 2 ? ac : sh(base, .6), 2.4); if (!B) { fillS(ell(cx, 154, 20, 8), ac, { s: 1 }); [170, 186, 202, 218].forEach(y => fillS(ell(cx, y, 2.6, 2.6), '#f4f1ea', { s: 0 })); const st = P(p => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5, b = a + TAU / 10; p.lineTo(cx - 22 + Math.cos(a) * 9, 186 + Math.sin(a) * 9); p.lineTo(cx - 22 + Math.cos(b) * 4, 186 + Math.sin(b) * 4); } p.closePath(); }); fillS(st, ac, { s: 1 }); } else fillS(rr(70, 170, 60, 40, 8), sh(ac, .9), { s: 2 }); }
    if (f === 'trench' && !B) { fillS(P(p => { p.moveTo(cx - 16, 152); p.lineTo(cx - 30, 160); p.lineTo(cx - 6, 206); p.closePath(); }), sh(base, .85), { s: 0 }); fillS(P(p => { p.moveTo(cx + 16, 152); p.lineTo(cx + 30, 160); p.lineTo(cx + 6, 206); p.closePath(); }), sh(base, .85), { s: 0 }); [[cx - 10, 196], [cx + 10, 196], [cx - 10, 214], [cx + 10, 214]].forEach(q => fillS(ell(q[0], q[1], 3, 3), '#3a2a1a', { s: 0 })); fillS(rr(56, 222, 88, 9, 3), sh(base, .7), { s: 1 }); fillS(rr(cx - 6, 220, 12, 13, 2), '#c9a227', { s: 0 }); }
    if (f === 'sweater') { for (let yy = 230; yy < 246; yy += 4) line([[56, yy], [144, yy]], sh(base, .7), 1.5); if (!B) { fillS(ell(cx, 152, 17, 9), sh(base, .8), { s: 1 }); [cx - 14, cx + 14].forEach(xx => { for (let yy = 170; yy < 226; yy += 9) { x.beginPath(); x.arc(xx, yy, 4.5, .3, Math.PI - .3); x.strokeStyle = sh(base, .7); x.lineWidth = 2; x.stroke(); } }); } }
    if (f === 'denim') { line([[cx - 30, 176], [cx + 30, 176]], '#e0a84a', 1.2); if (!B) { [cx - 22, cx + 22].forEach(xx => { fillS(rr(xx - 10, 180, 20, 16, 3), sh(base, .85), { s: 0 }); line([[xx - 10, 184], [xx + 10, 184]], '#e0a84a', 1); }); line([[cx, 156], [cx, 240]], '#e0a84a', 1.2); fillS(P(p => { p.moveTo(cx - 14, 152); p.lineTo(cx - 2, 170); p.lineTo(cx - 22, 166); p.closePath(); }), sh(base, .8), { s: 0 }); fillS(P(p => { p.moveTo(cx + 14, 152); p.lineTo(cx + 2, 170); p.lineTo(cx + 22, 166); p.closePath(); }), sh(base, .8), { s: 0 }); } }
    if (f === 'track') { [S ? 70 : 62, S ? 124 : 132].forEach(xx => { line([[xx, 158], [xx, 240]], ac, 4); line([[xx + 5, 158], [xx + 5, 240]], '#f4f1ea', 2); }); if (!B) { line([[cx, 156], [cx, 240]], '#d6dde4', 2.5); fillS(rr(cx - 3, 158, 6, 9, 2), '#d6dde4', { s: 0 }); fillS(ell(cx, 153, 18, 7), sh(base, .75), { s: 1 }); } }
    if (f === 'overalls') { fillS(rr(70, 186, 60, 60, 8), ac, { s: 4, hl: [80, 192, 20] }); line([[78, 154], [80, 190]], ac, 7); line([[122, 154], [120, 190]], ac, 7); if (!B) { fillS(rr(84, 194, 32, 20, 4), sh(ac, .85), { s: 1 }); [[80, 190], [120, 190]].forEach(q => fillS(ell(q[0], q[1], 4, 4), '#c9a227', { s: 1 })); } }
    if (f === 'polo' && !B) { fillS(P(p => { p.moveTo(cx - 18, 150); p.lineTo(cx, 162); p.lineTo(cx - 14, 168); p.closePath(); }), sh(base, 1.2), { s: 0 }); fillS(P(p => { p.moveTo(cx + 18, 150); p.lineTo(cx, 162); p.lineTo(cx + 14, 168); p.closePath(); }), sh(base, 1.2), { s: 0 }); fillS(rr(cx - 4, 160, 8, 22, 2), sh(base, .85), { s: 0 }); [166, 176].forEach(y => fillS(ell(cx, y, 1.8, 1.8), '#f4f1ea', { s: 0 })); }
    if (f === 'tank' && !B) { fillS(ell(cx, 150, 22, 14), c.sk, { s: 2 }); }
    x.restore();
  }
  function draw(sp, dir, fr) {
    const P0 = PX(), F = dir !== 'S' && dir !== 'B', S = dir === 'S', B = dir === 'B';
    const c = { sk: P0.SKIN[sp.skin] || P0.SKIN[1], hc: P0.HAIRC[sp.hc] || P0.HAIRC[0], shc: P0.SHIRT[sp.shirt] || P0.SHIRT[0], pc: PANTS[((sp.shirt | 0) + (sp.skin | 0)) % 6], fit: sp.fit || 'tee', hair: sp.hair || 'short', S, B, F };
    c.ac = P0.SHIRT[sp.sc == null ? ((sp.shirt | 0) + 3) % P0.SHIRT.length : sp.sc] || '#c9a227'; if (c.fit === 'denim' && sp.shirt == null) c.shc = '#3b5f8f';
    const sw = fr === 1 ? 1 : fr === 2 ? -1 : 0, it = sp.item || 'none', ex = sp.extra;
    x.translate(0, 4 + (fr ? -2 : 0));
    const La = S ? [94, 166, -sw * .5] : [62, 166, -.12 + sw * .07], Ra = S ? [106, 166, sw * .5] : [138, 166, .12 + sw * .07];
    const legs = S ? [[96, 234, sw * .42, 64], [104, 234, -sw * .42, 64]] : [[84, 234, 0, 66 - (fr === 1 ? 7 : 0)], [116, 234, 0, 66 - (fr === 2 ? 7 : 0)]];
    if (ex === 'wings' && !B) wings();
    if (!B) hairBack(c); else if (c.hair === 'long' || c.hair === 'afro') hairBack(c);
    if (S) { const h = arm(La, c, 1); hand(h, c, 1); }
    legs.forEach((l, i) => { const back = S && i === 0, col = sh(c.pc, back ? .82 : 1); fillS(cap(l[0], l[1], l[2], 30, l[3]), col, { s: 5 }); const e = end(l, l[3]); fillS(P(q => q.roundRect(e[0] - 17 + (S ? 6 : 0), e[1] + 4, 34, 18, [10, 10, 6, 6])), sh('#2e2738', back ? .82 : 1), { s: 3, hl: [e[0] - 6, e[1] + 8, 8] }); x.fillStyle = '#120e16'; x.fillRect(e[0] - 17 + (S ? 6 : 0), e[1] + 19, 34, 3); });
    fillS(rr(S ? 68 : 64, 222, S ? 64 : 72, 32, 10), c.pc, { s: 4 });
    if (c.fit === 'hoodie' && !B) fillS(ell(S ? 104 : 100, 156, 34, 13), sh(c.shc, .7), { s: 3 });
    fillS(rr(88, 136, 24, 26, 8), sh(c.sk, .8), { s: 3 });
    x.save(); if (sp.cut === 'slim') { x.translate(100, 0); x.scale(.92, 1); x.translate(-100, 0); } else if (sp.cut === 'loose') { x.translate(100, 0); x.scale(1.1, 1.03); x.translate(-100, -4); } torso(c, sp); x.restore();
    if (c.fit === 'trench') fillS(rr(S ? 70 : 62, 236, S ? 64 : 76, 40, [4, 4, 10, 10]), c.shc, { s: 5 });
    fillS(rr(S ? 66 : 62, 232, S ? 68 : 76, 9, 3), '#2a2230', { s: 0 }); if (!B) fillS(rr(S ? 110 : 94, 230, 12, 12, 2), '#c9a227', { s: 1, hl: [S ? 113 : 97, 233, 5] });
    let hL = null, hR = null;
    if (!S) { hL = arm(La, c); hR = arm(Ra, c); }
    if (c.fit === 'armor') [La, Ra].slice(S ? 1 : 0).forEach(a => fillS(ell(a[0], a[1] + 2, 20, 15), '#b8c2cc', { s: 4, hl: [a[0] - 6, a[1] - 4, 12], ha: .6 }));
    // head
    x.save(); if (S) x.translate(4, 0);
    if (!S) { fillS(ell(51, 108, 8, 11), c.sk, { s: 3 }); fillS(ell(149, 108, 8, 11), c.sk, { s: 3 }); }
    fillS(HEAD, c.sk, { s: 8, hl: [76, 72, 34], ha: .3 });
    if (S) { fillS(ell(70, 110, 8, 11), c.sk, { s: 3 }); line([[68, 106], [72, 114]], sh(c.sk, .65), 2); }
    if (!B) { face(c, sp); beard(c, sp); hairFront(c); }
    else { fillH(P(p => { p.moveTo(46, 120); p.bezierCurveTo(32, 12, 168, 12, 154, 120); p.quadraticCurveTo(100, 150, 46, 120); p.closePath(); }), c); if (c.hair === 'bun') fillH(ell(100, 34, 21, 19), c); if (c.hair === 'ponytail') fillH(rr(92, 100, 16, 90, 8), c); if (c.hair === 'braids') [80, 120].forEach(bx => { for (let i = 0; i < 6; i++) fillH(ell(bx, 132 + i * 12, 8, 7), c, { s: 2 }); }); if (c.hair === 'mohawk') fillH(rr(90, 6, 20, 120, 10), c); }
    glasses(c, sp);
    hat(c, sp);
    x.restore();
    if (S) { hR = arm(Ra, c); }
    if (!B) {
      const hold = S ? hR : hR;
      if (it === 'rookshield') { if (S) { hand(hR, c); shield(hR); } else { hand(hL, c); shield(hL); hand(hR, c); } }
      else { if (hL) hand(hL, c); if (it !== 'none') item(it, hold, S); hand(hold, c); }
      if (ex === 'goldchain') { x.beginPath(); x.moveTo(S ? 96 : 80, 156); x.quadraticCurveTo(S ? 112 : 100, 196, S ? 128 : 120, 156); x.setLineDash([3, 2]); x.strokeStyle = '#7a5418'; x.lineWidth = 5; x.stroke(); x.strokeStyle = '#f2c84b'; x.lineWidth = 3; x.stroke(); x.setLineDash([]); fillS(P(q => { const a = S ? 112 : 100; q.moveTo(a, 172); q.lineTo(a + 7, 180); q.lineTo(a, 190); q.lineTo(a - 7, 180); q.closePath(); }), '#f2c84b', { s: 2, hl: [S ? 110 : 98, 176, 5] }); }
    } else { hand(hL, c); hand(hR, c); if (ex === 'wings') wings(); }
  }
  const O8 = [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]];
  function render(sp, dir, fr) {
    const W = 200, H = 340, c = document.createElement('canvas'); c.width = W; c.height = H; x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round';
    try { draw(sp || {}, dir, fr | 0); } catch (e) { console.warn('avatar', e); }
    const o = document.createElement('canvas'); o.width = W; o.height = H; const ox = o.getContext('2d');
    O8.forEach(([a, b]) => ox.drawImage(c, a, b)); ox.globalCompositeOperation = 'source-in'; ox.fillStyle = INK; ox.fillRect(0, 0, W, H); ox.globalCompositeOperation = 'source-over'; ox.drawImage(c, 0, 0);
    return o;
  }
  const cache = {};
  const key = sp => JSON.stringify(sp || {});
  IC.avhd = {
    render, TINT, GFRAME,
    url(sp, dir, fr) { const k = 's' + key(sp) + dir + (fr | 0); return cache[k] || (cache[k] = render(sp, dir || 'F', fr).toDataURL('image/png')); },
    mini(sp) { const k = 'm' + key(sp); if (cache[k]) return cache[k]; const src = render(sp, 'F', 0), c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(src, 20, 12, 160, 160, 0, 0, 128, 128); return cache[k] = c.toDataURL('image/png'); }
  };
})();
