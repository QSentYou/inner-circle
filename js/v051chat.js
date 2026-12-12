// 0.5.1 C: DM balcony scene with real walk cycle, idle loop (breathing, blink, weight shift), eased approach to a
// conversational distance, both facing each other, depth-sorted; solid themed chat backing; no footer on the chat screen.
(function () {
  'use strict';
  var V = IC.V; if (!V || !V.dm) return;
  var dm1 = V.dm;
  function frames(id) { var P2 = IC.pix2, sp = IC.pix.spec(id), o = { walk: [], idle: null, blink: null, front: null }; for (var w = 0; w < 4; w++) o.walk.push(P2.canvasOf(sp, 1, 3, { w: w })); o.idle = P2.canvasOf(sp, 1, 3, {}); o.blink = P2.canvasOf(sp, 1, 3, { b: 1 }); return o; }
  function mount(main) {
    var st = main.querySelector('.convo .cvstage'); if (!st || st.querySelector('.cv2')) return;
    var me = IC.ui.me, peer = IC.dmPeer; if (!me || !peer) return;
    var cv = document.createElement('canvas'); cv.className = 'cv2'; cv.setAttribute('aria-hidden', 'true'); st.appendChild(cv); st.classList.add('cv2on');
    var A = [{ id: me.id, el: st.querySelector('.cvp:not(.r)'), f: frames(me.id), x: -.1, tx: .36, dir: 1, y: .97, ph: 0, t0: 0 }, { id: peer, el: st.querySelector('.cvp.r'), f: frames(peer), x: 1.1, tx: .64, dir: -1, y: .93, ph: 1.7, t0: 250 }];
    var x = cv.getContext('2d'), t0 = performance.now(), raf = 0, D = 1500;
    var ease = function (k) { return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; };
    function tick(now) {
      if (!cv.isConnected) return cancelAnimationFrame(raf);
      var W = st.clientWidth, H = st.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = false;
      var sz = Math.min(H * .78, 150);
      A.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (a) {
        var k = Math.max(0, Math.min(1, (now - t0 - a.t0) / D)), from = a.dir > 0 ? -.1 : 1.1, px = from + (a.tx - from) * ease(k), moving = k < 1;
        var spd = Math.abs(px - (a.lx == null ? px : a.lx)); a.lx = px; a.dist = (a.dist || 0) + spd * W;
        var img, bob = 0, sx = 1, sy = 1, sway = 0;
        if (moving) { var fi = Math.floor(a.dist / 9) & 3; img = a.f.walk[fi]; bob = (fi & 1) ? -2 : 0; }
        else { var tt = (now - t0) / 1000 + a.ph; sy = 1 + .018 * Math.sin(tt * 2.2); sx = 1 - .008 * Math.sin(tt * 2.2); sway = Math.sin(tt * .7) * 1.2; img = (tt % 3.6) < .14 ? a.f.blink : a.f.idle; }
        var cx = px * W + sway, by = a.y * H;
        x.save(); x.translate(cx, by + bob); x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(0, -2 - bob, sz * .2, sz * .045, 0, 0, 7); x.fill();
        x.scale(a.dir * sx, sy); x.drawImage(img, -sz / 2, -sz, sz, sz); x.restore();
        if (a.el) { a.el.style.left = (cx - 60) + 'px'; a.el.style.zIndex = Math.round(a.y * 100); }
      });
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }
  V.dm = async function (main) { await dm1(main); try { mount(main); main.querySelectorAll('.foot').forEach(function (f) { f.remove(); }); } catch (e) { console.warn(e); } };
})();
