// 0.4.7: scene backdrops (Town, Star Chart, My Room) + ambient light layers. Pure presentation, no data.
(function () {
  'use strict';
  var R = function (a, b) { return (a + Math.random() * (b - a)).toFixed(1); };
  function town() { var h = ''; for (var i = 0; i < 14; i++) h += '<i class="tw" style="left:' + R(3, 97) + '%;top:' + R(2, 40) + '%;animation-delay:-' + R(0, 4) + 's;--s:' + R(.6, 1.4) + '"></i>'; return h + '<i class="holo"></i><i class="fog"></i>'; }
  function room() { var h = '<i class="lamp l1"></i><i class="lamp l2"></i><i class="moon"></i>'; for (var i = 0; i < 10; i++) h += '<i class="mote" style="left:' + R(8, 92) + '%;top:' + R(20, 90) + '%;animation-delay:-' + R(0, 9) + 's"></i>'; return h; }
  var busy = false;
  function upd() {
    busy = false;
    var app = document.getElementById('app'); if (!app) return;
    var w = app.querySelector('.world'), ch = app.querySelector('.chart');
    var s = w ? (w.classList.contains('room') ? 'room' : 'town') : ch ? 'chart' : '';
    if ((document.body.dataset.scn || '') !== s) { if (s) document.body.dataset.scn = s; else delete document.body.dataset.scn; }
    if (w && !w.querySelector(':scope > .amb')) { var a = document.createElement('div'); var rm = w.classList.contains('room'); a.className = 'amb ' + (rm ? 'amb-room' : 'amb-town'); a.setAttribute('aria-hidden', 'true'); a.innerHTML = rm ? room() : town(); w.appendChild(a); }
  }
  function kick() { if (!busy) { busy = true; requestAnimationFrame(upd); } }
  function init() { var app = document.getElementById('app'); if (!app) return; new MutationObserver(kick).observe(app, { childList: true, subtree: true }); kick(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
