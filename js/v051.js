// 0.5.1 app-wide additions: Other apps by FRED, desktop helpers, flow sweep fixes.
(function () {
  'use strict';
  var IC = window.IC, V = IC.V, E = IC.engine; if (!V) return;
  var esc = function (s) { return IC.ui.esc(s); };
  // Only URLs confirmed from local repos / release notes and checked with curl on Dec 11, 2026.
  var APPS = [
    { n: 'OVERWATCH', ds: 'Live situational map: flights, weather, cameras and more on one screen.', url: 'https://qsentyou.github.io/overwatch/', img: 'img/seal-b.webp' },
    { n: 'FNF Loadout', ds: 'QUARTERMASTER loadout builder for Friday Night Fights.', url: 'https://github.com/campfishscore/loadout-fnf/releases/latest', img: 'img/seal-b.webp' },
    { n: 'Finders Keepers', ds: 'Find, tag and keep track of your stuff.', url: null, img: 'img/seal-b.webp', why: 'Public download page coming soon.' }
  ];
  V.otherapps = function (main) {
    main.innerHTML = '<div class="view oa"><h1>Other apps by FRED</h1><p class="sm mut">More from the same workshop. Each one is Android only for now.</p><div class="oa-grid">' + APPS.map(function (a) { return '<div class="oa-card"><img alt="" src="' + a.img + '"><div class="oa-b"><b>' + esc(a.n) + '</b><span class="oa-tag">Android only for now</span><span class="xs mut">' + esc(a.ds) + '</span>' + (a.url ? '<a class="btn s" href="' + a.url + '" target="_blank" rel="noopener">Open download page</a>' : '<button class="btn s" disabled>Download page coming soon</button>') + '</div></div>'; }).join('') + '</div>' + IC.ui.footer() + '</div>';
  };
  if (V.more) { var more0 = V.more; V.more = async function (main) { await more0(main); var v = main.querySelector('.view'); if (!v || v.querySelector('.oa-link')) return; var d = document.createElement('div'); d.innerHTML = '<button class="card oa-link" type="button"><img alt="" src="img/seal-b.webp"><span><b>Other apps by FRED</b><span class="xs mut">OVERWATCH, FNF Loadout, Finders Keepers</span></span></button>'; var first = v.querySelector('h1'); (first || v.firstChild).insertAdjacentElement(first ? 'afterend' : 'beforebegin', d.firstChild); v.querySelector('.oa-link').onclick = function () { IC.go('otherapps'); }; var set = v.querySelector('.en-set'); if (set && !set.querySelector('.oa-set')) { set.insertAdjacentHTML('beforeend', '<div class="oa-set" style="margin-top:8px"><button class="btn g s" type="button">Other apps by FRED</button></div>'); set.querySelector('.oa-set button').onclick = function () { IC.go('otherapps'); }; } }; }
  IC.otherApps = APPS;
})();
