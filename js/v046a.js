// The Inner Circle 0.4.6: avatar creator redesign. More skins, hair, faces, facial hair, outfits and gear,
// drawn the same in the mini avatar and the walking sprite (Town, games, DM scene). Old saved avatars keep every value.
(function () {
  const PX = IC.pix; if (!PX) return;
  const sh = (hex, f) => { const n = parseInt(String(hex).slice(1), 16) || 0x808080, c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
  // append only, so every old index still means the same colour
  PX.SKIN.push('#ffe0c7', '#d7a27a', '#b87a4e', '#8d5a36', '#5e3a22', '#3b2416');
  PX.HAIRC.push('#2e2a4a', '#8a8f99', '#f0e6c8', '#ff7a2f', '#2fbf8f', '#ff6fb1');
  PX.SHIRT.push('#1f2a44', '#6b2f3a', '#4a5a3a', '#c9a227', '#3fa7b5', '#f4f1ea');
  PX.HAIR.push('afro', 'curly', 'ponytail', 'sidepart', 'braids');
  const EYES = { dot: 'Classic', wide: 'Bright', sharp: 'Sharp', glow: 'Cyber glow', shades: 'Shades', scar: 'Battle scar' };
  const BEARD = { none: 'Clean', stubble: 'Stubble', mustache: 'Mustache', goatee: 'Goatee', beard: 'Full beard' };
  const FIT = { tee: 'Tee', jacket: 'Jacket', hoodie: 'Hoodie', suit: 'Suit and tie', tactical: 'Tactical vest', armor: 'Knight armor', bomber: 'Bomber', flannel: 'Flannel shirt', varsity: 'Varsity jacket', trench: 'Trench coat', sweater: 'Cable sweater', denim: 'Denim jacket', track: 'Track jacket', overalls: 'Overalls', polo: 'Polo', tank: 'Tank top' };
  const GLS = { none: 'None', aviator: 'Aviator', wayfarer: 'Classic square', round: 'Round wire', cateye: 'Cat-eye', clubmaster: 'Browline', rect: 'Rectangle Rx', oval: 'Oval Rx', square: 'Bold square', sport: 'Sport wrap', shield: 'Shield visor' };
  const TNT = { clear: 'Clear', smoke: 'Smoke', amber: 'Amber', rose: 'Rose', ocean: 'Ocean', emerald: 'Emerald', mirror: 'Silver mirror', sunset: 'Sunset fade' };
  const PAT = { none: 'Solid', stripes: 'Stripes', pinstripe: 'Pinstripe', plaid: 'Plaid', camo: 'Camo', dots: 'Dots', chevron: 'Chevron', colorblock: 'Colour block' };
  const CUT = { regular: 'Regular', slim: 'Slim', loose: 'Oversized' };
  const GEAR = { katana: 'Katana', pistol: 'Sidearm', rifle: 'Long rifle', axe: 'Battle axe', staff: 'Crystal staff' };
  Object.assign(PX.ITEMS, GEAR);
  PX.EYES = EYES; PX.BEARD = BEARD; PX.FIT = FIT; PX.FREE2 = Object.keys(GEAR);
  const GC = { katana: '#dfe6ee', pistol: '#3a3f48', rifle: '#3a3f48', axe: '#b8c2cc', staff: '#9b4fd1' };
  IC.pixx = {
    person(g, R, P, sp, dir, fr, c) {
      const hc = c.hc, F = dir === 'F', S = dir === 'S', B = dir === 'B', hr = sp.hair;
      if (hr === 'afro') { if (S) { R(4, 0, 9, 4, hc); R(3, 1, 2, 6, hc); } else { R(3, 0, 10, 4, hc); R(2, 1, 1, 5, hc); R(13, 1, 1, 5, hc); if (B) R(3, 4, 10, 4, hc); } }
      if (hr === 'curly') { if (S) { P(5, 0, hc); P(7, 0, hc); P(9, 0, hc); R(4, 2, 1, 5, hc); } else { [4, 6, 8, 10].forEach(x => P(x, 0, hc)); R(3, 2, 1, 4, hc); R(12, 2, 1, 4, hc); } }
      if (hr === 'ponytail') { if (S) R(3, 3, 2, 8, hc); else if (B) R(7, 4, 2, 9, hc); else { R(12, 5, 1, 5, hc); } }
      if (hr === 'braids') { if (S) R(4, 4, 1, 9, hc); else { R(3, 4, 1, 9, hc); R(12, 4, 1, 9, hc); P(3, 13, c.hl); P(12, 13, c.hl); } }
      if (hr === 'sidepart' && F) { R(4, 1, 8, 2, hc); R(4, 3, 5, 1, hc); P(9, 1, c.hl); P(9, 2, c.hl); }
      if (F || S) {
        const e = sp.eyes, ex = F ? [6, 9] : [10];
        if (e === 'wide') ex.forEach(x => { R(x, 5, 1, 2, c.eye); P(x, 5, '#ffffff'); });
        if (e === 'sharp') ex.forEach(x => { P(x, 6, c.eye); P(x - 1 + (F && x === 9 ? 2 : 0), 5, sh(hc, .8)); });
        if (e === 'glow') ex.forEach(x => P(x, 6, '#5ad1ff'));
        if (e === 'shades') { if (F) { R(5, 6, 6, 1, '#101018'); P(6, 6, '#4aa8d8'); P(9, 6, '#4aa8d8'); } else R(9, 6, 3, 1, '#101018'); }
        if (e === 'scar') P(F ? 10 : 9, 5, '#b04848'), P(F ? 10 : 9, 7, '#b04848');
        const b = sp.beard, bc = b === 'stubble' ? sh(c.sk, .72) : hc, mouth = '#a0524a';
        if (b === 'beard' || b === 'stubble') { if (F) { R(5, 8, 6, 2, bc); R(4, 7, 1, 2, bc); R(11, 7, 1, 2, bc); P(7, 8, mouth); P(8, 8, mouth); } else { R(8, 8, 4, 2, bc); P(10, 8, mouth); } }
        if (b === 'goatee') { if (F) R(7, 9, 2, 2, bc); else R(10, 9, 2, 2, bc); }
        if (b === 'mustache') { if (F) R(6, 7, 4, 1, bc); else R(9, 7, 3, 1, bc); }
      }
      const fit = sp.fit;
      if (fit && fit !== 'tee' && !S) {
        if (fit === 'jacket') { if (!B) { R(6, 11, 4, 6, sh(c.sh, 1.55)); R(7, 11, 2, 1, sh(c.sh, .5)); } R(3, 11, 1, 7, c.sh2); R(12, 11, 1, 7, c.sh2); }
        if (fit === 'hoodie') { R(4, 9, 8, 2, c.sh2); if (!B) { P(7, 12, '#e8e8e8'); P(8, 12, '#e8e8e8'); R(6, 15, 4, 2, c.sh2); } else R(5, 8, 6, 3, c.sh2); }
        if (fit === 'suit') { R(3, 11, 10, 7, '#1e2230'); if (!B) { R(7, 11, 2, 6, '#f2f2f2'); R(7, 12, 2, 4, c.sh); } R(1, 11, 2, 6, '#1e2230'); R(13, 11, 2, 6, '#191c28'); }
        if (fit === 'tactical') { R(4, 12, 8, 5, '#4a5a3a'); if (!B) { R(5, 14, 2, 2, '#38462c'); R(9, 14, 2, 2, '#38462c'); P(6, 12, '#2a3320'); P(9, 12, '#2a3320'); } }
        if (fit === 'armor') { R(3, 11, 10, 7, '#9aa3ad'); R(3, 11, 10, 1, '#d6dde4'); R(1, 11, 2, 3, '#c2cad2'); R(13, 11, 2, 3, '#7d8792'); if (!B) { R(7, 12, 2, 4, '#c9a227'); } R(3, 17, 10, 1, '#6b4a2a'); }
      }
      if (GEAR[sp.item] && !B) {
        const up = c.up || 0, x0 = S ? 10 : 15;
        R(x0, 9 + up, 1, 10, null);
        if (sp.item === 'katana') { R(x0, 3 + up, 1, 12, '#dfe6ee'); P(x0, 3 + up, '#ffffff'); R(x0 - 1, 15 + up, 3, 1, '#c9a227'); R(x0, 16 + up, 1, 3, '#2a2230'); }
        if (sp.item === 'axe') { R(x0, 7 + up, 1, 12, '#6b4a2a'); R(x0 - 2, 6 + up, 3, 4, '#b8c2cc'); R(x0 - 2, 6 + up, 1, 4, '#e8eef4'); }
        if (sp.item === 'staff') { R(x0, 4 + up, 1, 15, '#6b4a2a'); R(x0 - 1, 1 + up, 3, 3, '#9b4fd1'); P(x0, 2 + up, '#e7c8ff'); }
        if (sp.item === 'pistol') { R(x0 - 2, 17 + up, 3, 2, '#3a3f48'); P(x0 - 2, 19 + up, '#2a2e36'); P(x0, 17 + up, '#6a7380'); }
        if (sp.item === 'rifle') { R(S ? 5 : 6, 15 + up, 10, 2, '#3a3f48'); R(S ? 5 : 6, 15 + up, 3, 2, '#6b4a2a'); P(S ? 13 : 14, 14 + up, '#3a3f48'); P(S ? 10 : 11, 17 + up, '#2a2e36'); }
      }
    },
    mini(g, R, P, sp, c) {
      const hc = c.hc, hr = sp.hair;
      if (hr === 'afro') { R(6, 0, 8, 4, hc); R(5, 1, 1, 6, hc); R(14, 1, 1, 6, hc); }
      if (hr === 'curly') { R(7, 2, 6, 1, hc); [7, 9, 11].forEach(x => P(x, 1, hc)); P(6, 3, hc); P(13, 3, hc); P(6, 5, hc); P(13, 5, hc); }
      if (hr === 'ponytail') { R(7, 2, 6, 2, hc); R(13, 3, 2, 6, hc); }
      if (hr === 'braids') { R(7, 2, 6, 2, hc); R(6, 3, 1, 8, hc); R(13, 3, 1, 8, hc); }
      if (hr === 'sidepart') { R(7, 2, 6, 2, hc); R(7, 4, 3, 1, hc); P(10, 2, sh(hc, 1.4)); }
      const e = sp.eyes;
      if (e === 'wide') { P(8, 5, c.dk); P(11, 5, c.dk); }
      if (e === 'glow') { P(8, 6, '#5ad1ff'); P(11, 6, '#5ad1ff'); }
      if (e === 'shades') { R(7, 6, 6, 1, '#101018'); P(8, 6, '#4aa8d8'); P(11, 6, '#4aa8d8'); }
      if (e === 'scar') { P(12, 5, '#b04848'); P(12, 7, '#b04848'); }
      if (e === 'sharp') { P(7, 5, sh(hc, .8)); P(12, 5, sh(hc, .8)); }
      const b = sp.beard, bc = b === 'stubble' ? sh(c.sk, .72) : hc;
      if (b === 'beard' || b === 'stubble') { R(7, 7, 6, 2, bc); P(9, 8, '#c0705a'); P(10, 8, '#c0705a'); }
      if (b === 'goatee') R(9, 8, 2, 1, bc);
      if (b === 'mustache') R(8, 7, 4, 1, bc);
      const f = sp.fit;
      if (f === 'jacket') { R(7, 9, 2, 5, sh(c.sh, .6)); R(11, 9, 2, 5, sh(c.sh, .6)); }
      if (f === 'hoodie') { R(6, 8, 8, 1, sh(c.sh, .7)); P(9, 10, '#e8e8e8'); P(10, 10, '#e8e8e8'); }
      if (f === 'suit') { R(6, 9, 8, 5, '#1e2230'); R(9, 9, 2, 4, '#f2f2f2'); R(9, 10, 1, 3, c.sh); }
      if (f === 'tactical') { R(7, 10, 6, 3, '#4a5a3a'); P(8, 11, '#2a3320'); P(11, 11, '#2a3320'); }
      if (f === 'armor') { R(6, 9, 8, 5, '#9aa3ad'); R(6, 9, 8, 1, '#d6dde4'); R(9, 10, 2, 2, '#c9a227'); }
      const it = sp.item;
      if (it === 'katana') { R(15, 1, 1, 10, '#dfe6ee'); R(14, 11, 3, 1, '#c9a227'); R(15, 12, 1, 2, '#2a2230'); }
      if (it === 'axe') { R(15, 4, 1, 10, '#6b4a2a'); R(14, 4, 3, 3, '#b8c2cc'); }
      if (it === 'staff') { R(15, 2, 1, 13, '#6b4a2a'); R(14, 0, 3, 2, '#9b4fd1'); }
      if (it === 'pistol') { R(14, 12, 3, 1, '#3a3f48'); P(14, 13, '#3a3f48'); }
      if (it === 'rifle') { R(11, 12, 8, 1, '#3a3f48'); R(11, 12, 2, 2, '#6b4a2a'); }
    }
  };
  // save: keep the new fields; before the server update, explain instead of failing silently
  const unl0 = PX.unlocks.bind(PX);
  PX.unlocks = async () => (await unl0()).concat(PX.FREE2);
  PX.save = async function (spec) {
    const s = { skin: +spec.skin | 0, hair: String(spec.hair), hc: +spec.hc | 0, shirt: +spec.shirt | 0, item: spec.item || 'none', hat: spec.hat || 'none', extra: spec.extra || 'none' };
    ['eyes', 'beard', 'fit', 'glasses', 'tint', 'pat', 'cut'].forEach(k => { if (spec[k] && spec[k] !== ({ eyes: 'dot', beard: 'none', fit: 'tee', glasses: 'none', pat: 'none', cut: 'regular' })[k]) s[k] = spec[k]; });
    ['gc', 'sc'].forEach(k => { if (spec[k] != null && spec[k] !== '') s[k] = +spec[k] | 0; });
    const un = await PX.unlocks(); if (![s.item, s.hat, s.extra].every(x => un.includes(x))) throw new Error('That item is not unlocked yet.');
    const me = IC.ui.me.id;
    if (IC.data.mode === 'supabase') { const r = await IC.data.client().rpc('avatar_save', { p_spec: s }); if (r.error) { if (/bad avatar|bad hair|not unlocked/.test(r.error.message)) throw new Error('New faces, outfits, hair and gear switch on after the 0.4.6 database update. Classic options save now.'); throw new Error(r.error.message); } }
    else { const m = JSON.parse(localStorage.getItem('ic.v1.pix') || '{}'); m[me] = s; localStorage.setItem('ic.v1.pix', JSON.stringify(m)); }
    PX.map[me] = s;
  };
  // visual creator: categories, thumbnails, big live preview
  PX.editor = async function () {
    const ui = IC.ui, me = ui.me.id, esc = ui.esc, un = await PX.unlocks(), sp = Object.assign({ eyes: 'dot', beard: 'none', fit: 'tee' }, PX.spec(me));
    const U = (s, d) => IC.sprite ? IC.sprite.url(s, d || 'F', 0) : PX.url(s);
    const LBL = { short: 'Short', long: 'Long', spiky: 'Spiky', bun: 'Bun', mohawk: 'Mohawk', bald: 'Bald', afro: 'Afro', curly: 'Curly', ponytail: 'Ponytail', sidepart: 'Side part', braids: 'Braids' };
    const CATS = [
      ['Body', [['Skin tone', 'skin', PX.SKIN.map((c, i) => [i, c])]]],
      ['Hair', [['Style', 'hair', PX.HAIR.map(h => [h, LBL[h] || h])], ['Colour', 'hc', PX.HAIRC.map((c, i) => [i, c])]]],
      ['Face', [['Eyes', 'eyes', Object.entries(EYES)], ['Facial hair', 'beard', Object.entries(BEARD)]]],
      ['Outfit', [['Style', 'fit', Object.entries(FIT)], ['Colour', 'shirt', PX.SHIRT.map((c, i) => [i, c])], ['Pattern', 'pat', Object.entries(PAT)], ['Accent colour', 'sc', PX.SHIRT.map((c, i) => [i, c])], ['Fit', 'cut', Object.entries(CUT)]]],
      ['Eyewear', [['Frames', 'glasses', Object.entries(GLS)], ['Lens tint', 'tint', Object.entries(TNT)], ['Frame colour', 'gc', (IC.avhd ? IC.avhd.GFRAME : ['#15121a']).map((c, i) => [i, c])]]],
      ['Gear', [['In hand', 'item', Object.entries(PX.ITEMS)]]],
      ['Extras', [['Hat', 'hat', Object.entries(PX.HATS)], ['Extra', 'extra', Object.entries(PX.EXTRAS)]]]
    ];
    let cat = 0;
    ui.modal('<h2>Avatar creator</h2><div class="avc"><div class="avstage"><img id="avf" class="avbig" alt="Your avatar, front"><div class="avturn" role="group" aria-label="Turn your avatar"><button type="button" class="chip on" data-dir="F" aria-pressed="true">Front</button><button type="button" class="chip" data-dir="S" aria-pressed="false">Side</button><button type="button" class="chip" data-dir="B" aria-pressed="false">Back</button></div><span class="avped" aria-hidden="true"></span></div><div class="avpane"><div class="avtabs" role="tablist">' + CATS.map((c, i) => '<button class="chip avtab' + (i ? '' : ' on') + '" role="tab" data-c="' + i + '">' + c[0] + '</button>').join('') + '</div><div id="avopts"></div></div></div><div class="row" style="margin-top:12px"><span class="xs mut" id="avlock" style="flex:1"></span><button class="btn" id="avsave">Save avatar</button></div>', (md, close) => {
      md.classList.add('avmd');
      let vdir = 'F'; const prev = () => { const f = md.querySelector('#avf'); f.src = U(sp, vdir); f.alt = 'Your avatar, ' + ({ F: 'front', S: 'side', B: 'back' })[vdir]; };
      md.querySelectorAll('.avturn [data-dir]').forEach(b => b.onclick = () => { vdir = b.dataset.dir; md.querySelectorAll('.avturn [data-dir]').forEach(o => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); }); prev(); });
      const draw = () => {
        const box = md.querySelector('#avopts');
        box.innerHTML = CATS[cat][1].map(([title, f, list]) => '<div class="sec">' + title + '</div><div class="avgrid' + (typeof list[0][1] === 'string' && list[0][1][0] === '#' ? ' sw2' : '') + '">' + list.map(([k, v]) => {
          const isCol = typeof v === 'string' && v[0] === '#', lock = (f === 'item' || f === 'hat' || f === 'extra') && !un.includes(k), on = String(sp[f]) === String(k);
          if (isCol) return '<button class="avsw' + (on ? ' on' : '') + '" data-f="' + f + '" data-k="' + k + '" style="--c:' + v + '" aria-label="' + title + ' ' + (+k + 1) + '"></button>';
          const t = Object.assign({}, sp, { [f]: k });
          return '<button class="avopt' + (['hair', 'eyes', 'beard', 'hat', 'glasses', 'tint'].includes(f) ? ' zh' : '') + (on ? ' on' : '') + (lock ? ' lk' : '') + '" data-f="' + f + '" data-k="' + esc(k) + '"' + (lock ? ' aria-disabled="true" title="' + esc(PX.HOW[k] || 'Locked') + '"' : '') + ' aria-label="' + esc(v) + (lock ? ' (locked)' : '') + '">' + (['hair', 'eyes', 'beard', 'hat', 'glasses', 'tint'].includes(f) ? '<span class="avth"><img alt="" src="' + U(t, 'F') + '"></span>' : '<img alt="" src="' + U(t, 'F') + '">') + '<span class="xs ell">' + (lock ? '🔒 ' : '') + esc(v) + '</span></button>';
        }).join('') + '</div>').join('');
        box.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
          const f = b.dataset.f, k = b.dataset.k;
          if (b.classList.contains('lk')) { md.querySelector('#avlock').textContent = 'Locked: ' + (PX.HOW[k] || 'earn it in Game Night') + '.'; return; }
          sp[f] = ['skin', 'hc', 'shirt', 'gc', 'sc'].includes(f) ? +k : k; if (f === 'glasses' && k !== 'none' && !sp.tint) sp.tint = /^(aviator|wayfarer|sport|shield|cateye)$/.test(k) ? 'smoke' : 'clear'; md.querySelector('#avlock').textContent = ''; IC.sound && IC.sound.play('tap'); prev(); draw();
        });
      };
      md.querySelectorAll('.avtab').forEach(t => t.onclick = () => { cat = +t.dataset.c; md.querySelectorAll('.avtab').forEach(x => x.classList.toggle('on', x === t)); draw(); });
      prev(); draw();
      md.querySelector('#avsave').onclick = async () => { try { await PX.save(sp); ui.toast('Avatar saved.'); IC.sound && IC.sound.play('ok'); close(); IC.go(window.__icCur || 'me'); } catch (e) { ui.toast(e.message, 5000); } };
    });
  };
})();
