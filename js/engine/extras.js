// The Inner Circle 0.5.0 engine extras: quality tiers, gore toggle, pooled gore particles, rewards.
(function () {
  'use strict';
  var IC = window.IC, E = IC.engine; if (!E) return;
  // quality tier: visuals only. Game rules, maps and RNG never read it, so desktop and phone play the same sessions.
  E.detectTier = function () {
    var fine = matchMedia('(pointer:fine)').matches, w = Math.max(screen.width, innerWidth), mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4, gpu = '';
    try { var c = document.createElement('canvas').getContext('webgl'), dbg = c && c.getExtension('WEBGL_debug_renderer_info'); gpu = dbg ? c.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { }
    var strongGpu = /nvidia|geforce|radeon|rtx|gtx|apple m|intel\(r\) (iris|arc)/i.test(gpu);
    return (fine && w >= 1200 && (strongGpu || (mem >= 8 && cores >= 8))) ? 'desktop' : 'mobile';
  };
  E.tier = function () { var o = E.LS('tier', 'auto'); return o === 'auto' ? (E._tier || (E._tier = E.detectTier())) : o; };
  E.gore = function () { return E.LS('gore', true); };
  E.setGore = function (v) { E.SV('gore', !!v); };
  // pooled gore particles (DOM, recycled, capped per tier); old splats are baked into each game's ground canvas
  var pool = [], live = 0;
  E.fx.gibs = function (root, x, y, big) {
    if (!E.gore() || !root) return; var cap = E.tier() === 'desktop' ? 60 : 24, n = Math.min(big ? 12 : 6, cap - live); if (E._lowfps) n = Math.min(n, 3);
    for (var i = 0; i < n; i++) { var p = pool.pop() || document.createElement('i'); p.className = 'en-gib'; var a = Math.random() * Math.PI * 2, d = 20 + Math.random() * (big ? 70 : 40); p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d * .6 - 10 + 'px'); p.style.setProperty('--s', (3 + Math.random() * 6) + 'px'); root.appendChild(p); live++;
      (function (q) { setTimeout(function () { q.remove(); live--; pool.push(q); }, 700); })(p); }
  };
  // FPS watchdog: steps quality down when a game drops frames
  E.fpsWatch = function (onLow) { var fr = 0, t0 = performance.now(), on = true; (function f(now) { if (!on) return; fr++; if (now - t0 > 2000) { var fps = fr * 1000 / (now - t0); if (fps < 40 && !E._lowfps) { E._lowfps = true; onLow && onLow(fps); } fr = 0; t0 = now; } requestAnimationFrame(f); })(t0); return function () { on = false; }; };
  // rewards: shared XP pool every game feeds (shown in the bag and used by raids)
  E.reward = function (game, xp) { var s = (+localStorage.getItem('ic.v1.sagaxp') || 0) + xp; localStorage.setItem('ic.v1.sagaxp', s); var g = E.LS('xpby', {}); g[game] = (g[game] || 0) + xp; E.SV('xpby', g); IC.ui.toast('+' + xp + ' XP'); };
  // settings: gore, quality tier, intro replay (added to More)
  E.settingsCard = function () {
    var t = E.LS('tier', 'auto');
    return '<div class="card en-set"><b>Games and intro</b><label class="row" style="gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="engore"' + (E.gore() ? ' checked' : '') + '> Blood and gore in games</label><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><span class="xs mut">Quality:</span>' + ['auto', 'mobile', 'desktop'].map(function (k) { return '<button class="chip' + (t === k ? ' on' : '') + '" data-tier="' + k + '">' + (k === 'auto' ? 'Auto (' + E.detectTier() + ')' : k === 'mobile' ? 'Phone' : 'Desktop') + '</button>'; }).join('') + '</div><div class="row" style="gap:8px;margin-top:8px"><button class="btn g s" id="enintro">Replay the door intro</button><button class="btn g s" id="ensound">Sound</button></div></div>';
  };
  E.wireSettings = function (root) {
    var g = root.querySelector('#engore'); if (!g) return; g.onchange = function () { E.setGore(g.checked); IC.ui.toast(g.checked ? 'Gore on.' : 'Gore off.'); };
    root.querySelectorAll('[data-tier]').forEach(function (b) { b.onclick = function () { E.SV('tier', b.dataset.tier); E._tier = null; root.querySelectorAll('[data-tier]').forEach(function (o) { o.classList.toggle('on', o === b); }); document.body.dataset.tier = E.tier(); }; });
    root.querySelector('#enintro').onclick = function () { IC.intro && IC.intro.play(true); };
    root.querySelector('#ensound').onclick = function () { var v = document.createElement('div'); v.innerHTML = E.chrome(''); E.wire(v); v.querySelector('.en-volb').click(); };
  };
  document.body.dataset.tier = E.tier();
  var V = IC.V; if (V && V.more) { var more0 = V.more; V.more = async function (main) { await more0(main); var v = main.querySelector('.view'); if (!v || v.querySelector('.en-set')) return; var f = v.querySelector(':scope > .foot'); var d = document.createElement('div'); d.innerHTML = E.settingsCard(); f ? v.insertBefore(d.firstChild, f) : v.appendChild(d.firstChild); E.wireSettings(v); }; }
})();
