// Theme worlds: generated backdrop art + canvas particles (environment only, no characters).
(function () {
  const THEMES = [
    { id: 'galaxy', name: 'Galaxy', ds: 'Drift the star lanes', acc: '#f2c14e', fx: 'stars' },
    { id: 'cyberpunk', name: "Neon '88", ds: 'Old-school cyberpunk rain', acc: '#ff5cf0', fx: 'rain' },
    { id: 'sky', name: 'Sky Realm', ds: 'Airships over green lands', acc: '#ffd27a', fx: 'sky' },
    { id: 'conspiracy', name: 'Shadow File', ds: 'Red string and false flags', acc: '#8dff7a', fx: 'code' },
    { id: 'vr', name: 'The Grid', ds: 'Fly an endless virtual world', acc: '#5cc2ff', fx: 'grid' },
    { id: 'dropzone', name: 'Drop Zone', ds: 'Orbital drop, hostile planet', acc: '#ffd23f', fx: 'embers' },
    { id: 'arcade', name: "Arcade '85", ds: 'Gen X mall arcade night', acc: '#ff6fb5', fx: 'neon' },
    { id: 'y2k', name: 'Dial-Up Dream', ds: 'Millennial Y2K chrome sky', acc: '#86ecff', fx: 'bubbles' },
    { id: 'wildroutes', name: 'Wild Routes', ds: 'Grassy routes and small towns', acc: '#7fe08a', fx: 'pollen' },
    { id: 'drivein', name: 'Drive-In', ds: 'Dusk at the picture show', acc: '#ffb75e', fx: 'fireflies' }
  ];
  const THEORIES = ['BIRDS ARE BATTERY POWERED?', 'THE MOON LANDING WAS CATERED', 'WHO REALLY INVENTED THE SPORK', 'AREA 51 HAS A GIFT SHOP', 'FILE 17 // REDACTED', 'THE PIGEONS ARE WATCHING', 'SIGNAL INTERCEPTED // DECRYPTING', 'FALSE FLAG DETECTED // STAND DOWN', 'TRUST NO ONE. EXCEPT THE CREW.', 'HACK ATTEMPT BLOCKED // ORIGIN: UNKNOWN', 'THE TRUTH IS IN THE GROUP CHAT'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.getElementById('fx'), cx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1, P = [], mode = 'stars', warpT = 0, last = 0, accent = '#f2c14e';
  function size() { DPR = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0); }
  addEventListener('resize', size); size();
  const R = (a, b) => a + Math.random() * (b - a);
  function mk() {
    const n = Math.round(Math.min(110, (W * H) / 9000));
    P = [];
    for (let i = 0; i < n; i++) P.push({ x: R(0, W), y: R(0, H), z: R(.2, 1), s: R(.5, 2), v: R(.2, 1), a: R(0, 6.28), c: Math.random() });
  }
  function setTheme(id) {
    const t = THEMES.find(x => x.id === id) || THEMES[0];
    document.body.dataset.theme = t.id; mode = t.fx; accent = t.acc;
    document.documentElement.style.setProperty('--acc', t.acc);
    document.querySelector('#bg .bgimg').style.backgroundImage = 'url(img/' + t.id + '.webp)';
    const tk = document.querySelector('#bg .ticker');
    tk.innerHTML = t.id === 'conspiracy' ? THEORIES.map((s, i) => '<div style="top:' + (8 + i * 8) + '%;animation-duration:' + (26 + (i * 7) % 19) + 's;animation-delay:-' + (i * 5) + 's">' + s + '</div>').join('') : '';
    mk(); localStorage.setItem('ic.theme', t.id); return t;
  }
  function warp() { if (!reduce) warpT = 1; }
  function frame(ts) {
    const dt = Math.min(50, ts - last) / 16.7; last = ts;
    if (document.hidden) return requestAnimationFrame(frame);
    cx.clearRect(0, 0, W, H);
    const cxm = W / 2, cym = H / 2;
    if (warpT > 0) {
      warpT = Math.max(0, warpT - 0.02 * dt);
      cx.strokeStyle = 'rgba(255,255,255,' + (0.6 * warpT) + ')'; cx.lineWidth = 1.2;
      for (const p of P) { const dx = p.x - cxm, dy = p.y - cym, k = 1 + 0.35 * warpT * p.z; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(cxm + dx * k, cym + dy * k); cx.stroke(); p.x = cxm + dx * (1 + 0.04 * warpT * dt); p.y = cym + dy * (1 + 0.04 * warpT * dt); if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) { p.x = cxm + R(-40, 40); p.y = cym + R(-40, 40); } }
    }
    for (const p of P) {
      p.a += 0.03 * dt;
      switch (mode) {
        case 'stars': { p.x -= 0.15 * p.z * dt; p.y += 0.05 * p.z * dt; if (p.x < 0) p.x = W; if (p.y > H) p.y = 0; const tw = 0.55 + 0.45 * Math.sin(p.a * p.v * 2); cx.fillStyle = p.c > .85 ? 'rgba(255,215,140,' + tw + ')' : 'rgba(220,230,255,' + tw + ')'; cx.beginPath(); cx.arc(p.x, p.y, p.s * p.z, 0, 6.28); cx.fill(); break; }
        case 'rain': { p.y += 9 * p.z * dt; p.x -= 1.5 * p.z * dt; if (p.y > H) { p.y = -20; p.x = R(0, W + 60); } cx.strokeStyle = p.c > .5 ? 'rgba(255,92,240,.35)' : 'rgba(90,220,255,.35)'; cx.lineWidth = p.z; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x + 3, p.y - 16 * p.z); cx.stroke(); break; }
        case 'sky': { p.x += 0.35 * p.z * dt; if (p.x > W + 10) p.x = -10; const g = 0.4 + 0.4 * Math.sin(p.a); cx.fillStyle = 'rgba(255,240,200,' + g * .8 + ')'; cx.beginPath(); cx.arc(p.x, p.y + Math.sin(p.a) * 6, p.s * 1.1, 0, 6.28); cx.fill(); break; }
        case 'code': { p.y += 1.6 * p.z * dt; if (p.y > H) { p.y = -10; p.x = R(0, W); } cx.fillStyle = 'rgba(141,255,122,' + (0.15 + 0.35 * p.z) + ')'; cx.font = (10 + 6 * p.z) + 'px monospace'; cx.fillText(String.fromCharCode(48 + ((p.a * 10) | 0) % 42), p.x, p.y); break; }
        case 'grid': { p.y -= 0.8 * p.z * dt; if (p.y < -10) { p.y = H + 10; p.x = R(0, W); } cx.strokeStyle = 'rgba(92,194,255,' + (0.25 + 0.4 * p.z) + ')'; cx.lineWidth = 1; const s = 3 + 6 * p.z; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a * .3); cx.strokeRect(-s / 2, -s / 2, s, s); cx.restore(); break; }
        case 'embers': { p.y -= 1.2 * p.z * dt; p.x += Math.sin(p.a) * 0.6; if (p.y < -10) { p.y = H + 10; p.x = R(0, W); } cx.fillStyle = 'rgba(255,' + (120 + 100 * p.c | 0) + ',40,' + (0.35 + 0.5 * p.z) + ')'; cx.beginPath(); cx.arc(p.x, p.y, p.s * p.z * 1.3, 0, 6.28); cx.fill(); break; }
        case 'neon': { p.x += Math.cos(p.a * .5) * .4; p.y += Math.sin(p.a * .4) * .4; const g = .3 + .3 * Math.sin(p.a * 2); cx.fillStyle = p.c > .5 ? 'rgba(255,111,181,' + g + ')' : 'rgba(80,240,230,' + g + ')'; cx.beginPath(); cx.arc(p.x, p.y, p.s * 1.4, 0, 6.28); cx.fill(); break; }
        case 'bubbles': { p.y -= 0.5 * p.z * dt; p.x += Math.sin(p.a * .5) * .3; if (p.y < -30) { p.y = H + 30; p.x = R(0, W); } const r = 4 + 14 * p.z * p.s / 2; cx.strokeStyle = 'rgba(200,250,255,.35)'; cx.lineWidth = 1; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 6.28); cx.stroke(); cx.fillStyle = 'rgba(255,255,255,.25)'; cx.beginPath(); cx.arc(p.x - r * .35, p.y - r * .35, r * .2, 0, 6.28); cx.fill(); break; }
        case 'pollen': { p.x += 0.4 * p.z * dt + Math.cos(p.a * .7) * .5; p.y -= 0.15 * p.z * dt + Math.sin(p.a * .5) * .4; if (p.x > W + 10) { p.x = -10; p.y = R(0, H); } if (p.y < -10) p.y = H + 10; const gg = 0.35 + 0.45 * Math.sin(p.a * 1.3); cx.fillStyle = p.c > .66 ? 'rgba(255,245,200,' + gg + ')' : p.c > .33 ? 'rgba(255,190,220,' + gg + ')' : 'rgba(255,255,255,' + gg * .8 + ')'; cx.beginPath(); cx.arc(p.x, p.y, p.s * p.z * 1.2, 0, 6.28); cx.fill(); break; }
        case 'fireflies': { p.x += Math.cos(p.a * p.v) * .5; p.y += Math.sin(p.a * .7) * .3; const g = Math.max(0, Math.sin(p.a * p.v * 1.5)); cx.fillStyle = 'rgba(255,220,120,' + g * .9 + ')'; cx.shadowColor = '#ffd27a'; cx.shadowBlur = 8; cx.beginPath(); cx.arc(p.x, p.y, 1.6, 0, 6.28); cx.fill(); cx.shadowBlur = 0; break; }
      }
    }
    if ((mode === 'stars' || mode === 'embers') && Math.random() < 0.006 * dt) shoot.push({ x: R(W * .2, W), y: R(-20, H * .3), l: 1 });
    for (const s of shoot) { s.x -= 9 * dt; s.y += 5 * dt; s.l -= 0.02 * dt; const g = cx.createLinearGradient(s.x, s.y, s.x + 60, s.y - 34); g.addColorStop(0, mode === 'embers' ? 'rgba(255,190,90,' + s.l + ')' : 'rgba(255,255,255,' + s.l + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); cx.strokeStyle = g; cx.lineWidth = mode === 'embers' ? 3 : 1.5; cx.beginPath(); cx.moveTo(s.x, s.y); cx.lineTo(s.x + 60, s.y - 34); cx.stroke(); }
    shoot = shoot.filter(s => s.l > 0);
    if (!reduce || warpT > 0) requestAnimationFrame(frame);
  }
  let shoot = [];
  mk();
  requestAnimationFrame(frame);

  // Star chart of members: drag to pan, pinch/wheel to zoom, tap a star to fly to it.
  function starChart(host, members, links, onPick, opts) {
    const born = opts && opts.born; let bornAt = 0;
    const c = document.createElement('canvas'); host.appendChild(c);
    const g = c.getContext('2d');
    let w = 0, h = 0, cam = { x: 0, y: 0, z: 1 }, tgt = null, alive = true;
    const bgStars = Array.from({ length: 160 }, () => ({ x: R(-900, 900), y: R(-900, 900), s: R(.3, 1.4), d: R(.2, .8) }));
    function rs() { const r = host.getBoundingClientRect(); w = r.width; h = r.height; c.width = w * DPR; c.height = h * DPR; g.setTransform(DPR, 0, 0, DPR, 0, 0); cam.z = Math.min(1.2, Math.max(.55, Math.min(w, h) / 720)); }
    rs(); const ro = new ResizeObserver(rs); ro.observe(host);
    if (born) { const bm = members.find(x => x.id === born); if (bm) tgt = { x: bm.star[0], y: bm.star[1], z: 1.5 }; }
    const pos = m => ({ x: (m.star[0] - cam.x) * cam.z + w / 2, y: (m.star[1] - cam.y) * cam.z + h / 2 });
    const byId = Object.fromEntries(members.map(m => [m.id, m]));
    function draw(t) {
      if (!alive) return;
      if (tgt) { cam.x += (tgt.x - cam.x) * .08; cam.y += (tgt.y - cam.y) * .08; cam.z += (tgt.z - cam.z) * .08; if (Math.abs(tgt.x - cam.x) < 1 && Math.abs(tgt.z - cam.z) < .01) { const m = tgt.m; tgt = null; m && onPick(m); } }
      g.clearRect(0, 0, w, h);
      for (const s of bgStars) { const x = (s.x - cam.x * s.d) * cam.z * .6 + w / 2, y = (s.y - cam.y * s.d) * cam.z * .6 + h / 2; g.fillStyle = 'rgba(220,230,255,' + (.35 + .3 * Math.sin(t / 900 + s.x)) + ')'; g.fillRect(x, y, s.s, s.s); }
      g.lineWidth = 1; if (opts && opts.under) opts.under(g, pos, t);
      for (const [a, b] of links) { const A = byId[a], B = byId[b]; if (!A || !B) continue; const p = pos(A), q = pos(B); if (opts && opts.link) { opts.link(g, p, q, t, A, B); continue; } const gr = g.createLinearGradient(p.x, p.y, q.x, q.y); gr.addColorStop(0, A.accent + 'aa'); gr.addColorStop(1, B.accent + 'aa'); g.strokeStyle = gr; g.setLineDash([4, 6]); g.lineDashOffset = -t / 60; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); }
      g.setLineDash([]);
      for (const m of members) {
        if (m.status !== 'approved') continue;
        let k = 1; if (m.id === born) { if (!bornAt) bornAt = t + 900; k = Math.max(0, Math.min(1, (t - bornAt) / 1600)); }
        const p = pos(m), r = (m.role === 'admin' ? 9 : 6) * Math.max(.8, cam.z) * (k < 1 ? (k * k * (3 - 2 * k)) * 1.6 - (k > .7 ? (k - .7) * 2 : 0) : 1);
        if (m.id === born && t > bornAt) { const e = (t - bornAt) / 2600; if (e < 1) { for (let j = 0; j < 3; j++) { const q = Math.max(0, e - j * .12); g.strokeStyle = 'rgba(255,240,190,' + Math.max(0, .9 - q) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 8 + q * 140, 0, 6.28); g.stroke(); } for (let j = 0; j < 14; j++) { const an = j / 14 * 6.28, dd = 10 + e * 110; g.fillStyle = 'rgba(255,230,150,' + (1 - e) + ')'; g.fillRect(p.x + Math.cos(an) * dd - 1.5, p.y + Math.sin(an) * dd - 1.5, 3, 3); } } }
        if (r <= 0.2) continue;
        const pulse = 1 + .25 * Math.sin(t / 500 + p.x);
        const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4 * pulse); gr.addColorStop(0, m.accent); gr.addColorStop(.25, m.accent + '88'); gr.addColorStop(1, 'transparent');
        g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r * 4 * pulse, 0, 6.28); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, r * .55, 0, 6.28); g.fill();
        if (p.x < -60 || p.x > w + 60 || p.y < -60 || p.y > h + 60) continue; g.font = '600 13px system-ui,sans-serif'; g.textAlign = 'center'; const tw = g.measureText(m.name).width, bw = tw + 10; const lx = Math.min(Math.max(p.x, bw / 2 + 4), w - bw / 2 - 4); let ly = p.y + r + 6; if (ly + 19 > h - 2) ly = p.y - r - 25; ly = Math.min(Math.max(ly, 2), h - 21); g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(lx - bw / 2, ly, bw, 19); g.fillStyle = '#fff'; g.fillText(m.name, lx, ly + 14);
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
    const pts = new Map(); let moved = 0, pd = 0;
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; tgt = null; });
    c.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; const o = pts.get(e.pointerId); const n = { x: e.clientX, y: e.clientY };
      if (pts.size === 1) { cam.x -= (n.x - o.x) / cam.z; cam.y -= (n.y - o.y) / cam.z; moved += Math.abs(n.x - o.x) + Math.abs(n.y - o.y); }
      pts.set(e.pointerId, n);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pd) cam.z = Math.min(3, Math.max(.3, cam.z * d / pd)); pd = d; moved = 99; }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (pts.size < 2) pd = 0;
      if (moved < 8 && pts.size === 0) { const r = c.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 40; for (const m of members) { if (m.status !== 'approved') continue; const p = pos(m); const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = m; } } if (best) { warp(); tgt = { x: best.star[0], y: best.star[1], z: 1.8, m: best }; } }
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); cam.z = Math.min(3, Math.max(.3, cam.z * (e.deltaY < 0 ? 1.1 : .9))); }, { passive: false });
    return { destroy() { alive = false; ro.disconnect(); }, focus(id) { const m = byId[id]; if (m && m.star) tgt = { x: m.star[0], y: m.star[1], z: 1.8 }; }, where(id) { const m = byId[id]; if (!m) return null; const p = pos(m), r = c.getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; }, home() { warp(); tgt = { x: 0, y: 0, z: Math.min(1.2, Math.max(.55, Math.min(w, h) / 720)) }; } };
  }

  window.IC = window.IC || {};
  IC.scene = { THEMES, setTheme, warp, starChart };
})();
