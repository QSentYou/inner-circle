// Shardbound Saga: an original pixel RPG. Create a hero (your avatar), recruit a party, timed (ATB) battles, XP, levels, skills, bosses.
(function () {
  const ui = () => IC.ui, esc = s => IC.ui.esc(s), snd = e => IC.sound && IC.sound.play(e), $ = (el, s) => el.querySelector(s);
  const CLS = {
    knight: { n: 'Shieldbearer', ds: 'Tough front-liner. Guards allies.', b: [62, 8, 14, 3, 7], g: [9, 2.2, 2.4, .5, 1], item: 'rookshield', sk: [['Shield Bash', 1, 4, 'phys', 1.5], ['Taunt Wall', 3, 6, 'guard', 0], ['Valor Strike', 6, 10, 'phys', 2.4], ['Bulwark', 10, 14, 'partyguard', 0], ['Dawnbreaker', 15, 22, 'holy', 3.4]] },
    mage: { n: 'Spellweaver', ds: 'Fire, frost and thunder. Fragile.', b: [40, 4, 7, 14, 8], g: [5, .8, 1.2, 3, 1.2], item: 'lantern', sk: [['Ember', 1, 4, 'fire', 1.6], ['Frost Shard', 2, 5, 'ice', 1.7], ['Thunderclap', 4, 7, 'bolt', 1.9], ['Inferno', 9, 14, 'fireall', 1.6], ['Starfall', 14, 24, 'voidall', 2.4]] },
    ranger: { n: 'Wayfinder', ds: 'Fast archer. Hits weak points.', b: [48, 10, 9, 6, 12], g: [6.5, 2, 1.5, 1, 1.8], item: 'harpoon', sk: [['Aimed Shot', 1, 3, 'phys', 1.7], ['Volley', 4, 7, 'physall', 1.1], ['Venom Arrow', 6, 6, 'poison', 1.2], ['Hawk Eye', 10, 8, 'crit', 2.8], ['Rain of Arrows', 15, 18, 'physall', 1.9]] },
    cleric: { n: 'Lightkeeper', ds: 'Heals and revives. Holy magic.', b: [46, 6, 10, 12, 8], g: [6, 1.2, 1.8, 2.6, 1.1], item: 'lantern', sk: [['Mend', 1, 4, 'heal', 1.8], ['Holy Spark', 2, 4, 'holy', 1.5], ['Renew All', 6, 10, 'healall', 1.2], ['Raise', 9, 16, 'revive', 0], ['Sanctum', 14, 22, 'healall', 2.2]] },
    rogue: { n: 'Shadowstep', ds: 'Steals gold, strikes twice.', b: [44, 11, 8, 5, 14], g: [5.5, 2.3, 1.3, .8, 2], item: 'crowbar', sk: [['Twin Cut', 1, 4, 'twin', 1], ['Pilfer', 2, 3, 'steal', .8], ['Smoke Bomb', 5, 6, 'blind', 0], ['Backstab', 8, 9, 'crit', 2.6], ['Phantom Dance', 14, 18, 'twin', 2]] },
    monk: { n: 'Ironpalm', ds: 'Martial artist. Self-heals.', b: [56, 12, 10, 4, 10], g: [8, 2.6, 1.8, .6, 1.4], item: 'none', sk: [['Palm Strike', 1, 3, 'phys', 1.6], ['Inner Calm', 3, 5, 'selfheal', 2], ['Whirl Kick', 6, 8, 'physall', 1.3], ['Chi Burst', 10, 12, 'holy', 2.8], ['Hundred Fists', 15, 20, 'twin', 2.2]] }
  };
  const ORIG = { farm: ['Farmhand', 'HP +8', [8, 0, 0, 0, 0]], scholar: ['Scholar', 'Magic +3', [0, 0, 0, 3, 0]], soldier: ['Ex-soldier', 'Strength +3', [0, 3, 0, 0, 0]], sailor: ['Sailor', 'Speed +3', [0, 0, 0, 0, 3]], smith: ['Smith', 'Defense +3', [0, 0, 3, 0, 0]] };
  const ST = ['HP', 'STR', 'DEF', 'MAG', 'SPD'];
  const MATES = [{ id: 'm1', name: 'Brannoc', cls: 'knight', spec: { skin: 3, hair: 'short', hc: 0, shirt: 5, item: 'rookshield', hat: 'none', extra: 'none' } }, { id: 'm2', name: 'Lyria', cls: 'cleric', spec: { skin: 0, hair: 'long', hc: 3, shirt: 6, item: 'lantern', hat: 'band', extra: 'none' } }];
  const F = (n, img, hp, atk, def, mag, spd, xp, gold, weak, res) => ({ n, img, hp, atk, def, mag, spd, xp, gold, weak, res });
  const REG = [
    { id: 'wood', n: 'Whispering Wood', bg: 'forest', f: '', foes: [F('Moss Jelly', 'rf-slime', 28, 7, 4, 3, 5, 6, 5, 'fire'), F('Duskwing', 'rf-bat', 22, 8, 3, 2, 11, 7, 6, 'bolt'), F('Bramble Goblin', 'rf-goblin', 34, 9, 5, 2, 7, 9, 9, 'fire'), F('Capshroom', 'rf-shroom', 30, 7, 5, 6, 5, 8, 7, 'fire', 'poison')], boss: F('Elder Rootwarden', 'rb-treant', 260, 15, 9, 10, 6, 120, 120, 'fire', 'ice') },
    { id: 'cave', n: 'Frostvein Caverns', bg: 'forest', f: 'hue-rotate(170deg) saturate(.7) brightness(.8)', foes: [F('Rime Wolf', 'rf-icewolf', 48, 14, 8, 4, 12, 16, 14, 'fire', 'ice'), F('Cave Gargoyle', 'rf-gargoyle', 60, 13, 14, 4, 6, 18, 16, 'bolt'), F('Bone Sentinel', 'rf-skelknight', 56, 15, 11, 3, 8, 18, 18, 'holy'), F('Frost Wisp', 'rf-wisp', 40, 8, 6, 15, 10, 16, 14, 'fire', 'ice')], boss: F('Glacier Wyrm', 'rb-icedragon', 520, 22, 14, 18, 9, 260, 240, 'fire', 'ice') },
    { id: 'cinder', n: 'Cinderhold', bg: 'volcano', f: '', foes: [F('Ash Scorpion', 'rf-scorpion', 72, 20, 14, 4, 11, 28, 26, 'ice', 'fire'), F('Hollow Plate', 'rf-armor', 90, 21, 20, 4, 6, 32, 30, 'bolt'), F('Mire Stalker', 'rf-lizard', 78, 22, 13, 6, 12, 30, 28, 'ice'), F('Cinder Wisp', 'rf-wisp', 60, 10, 9, 22, 12, 28, 26, 'ice', 'fire')], boss: F('Ember Tyrant', 'rb-flameking', 900, 30, 18, 26, 11, 480, 420, 'ice', 'fire') },
    { id: 'void', n: 'Starfall Ruins', bg: 'volcano', f: 'hue-rotate(230deg) saturate(1.3) brightness(.7)', foes: [F('Hex Adept', 'rf-darkmage', 96, 14, 14, 30, 13, 44, 40, 'holy'), F('Ruin Knight', 'rf-skelknight', 120, 30, 22, 6, 10, 46, 42, 'holy'), F('Gloom Gargoyle', 'rf-gargoyle', 130, 28, 26, 8, 9, 46, 42, 'bolt'), F('Void Wing', 'rf-bat', 90, 28, 15, 10, 18, 42, 40, 'holy')], boss: F('The Hollow Serpent', 'rb-voidserpent', 1500, 38, 24, 34, 13, 900, 800, 'holy', 'void') }
  ];
  const SHOP = [['potion', 'Tonic', 'Heals 60 HP', 12], ['hipotion', 'Greater Tonic', 'Heals 200 HP', 40], ['ether', 'Mana Draught', 'Restores 25 MP', 30], ['feather', 'Phoenix Plume', 'Revives an ally at half HP', 60], ['weapon', 'Better weapon', 'Party STR +3', 0], ['armor', 'Better armor', 'Party DEF +3', 0]];
  let S = null, main = null;
  const need = lv => Math.round(20 * Math.pow(lv, 1.55));
  function mk(name, cls, spec, bonus, origin, id) { const c = CLS[cls], o = (ORIG[origin] || ORIG.farm)[2]; const h = { id: id || 'hero', name, cls, spec, lv: 1, xp: 0, base: c.b.map((v, i) => v + (bonus[i] || 0) * (i === 0 ? 4 : 1) + o[i]) }; h.hp = mhp(h); h.mp = mmp(h); return h; }
  const stat = (h, i) => Math.round(h.base[i] + CLS[h.cls].g[i] * (h.lv - 1)) + (i === 1 ? (S.gear.w || 0) * 3 : i === 2 ? (S.gear.a || 0) * 3 : 0);
  const mhp = h => Math.round(h.base[0] + CLS[h.cls].g[0] * (h.lv - 1));
  const mmp = h => Math.round(10 + h.base[3] * 1.5 + (h.lv - 1) * 2.5);
  const skills = h => CLS[h.cls].sk.filter(s => s[1] <= h.lv);
  const persist = () => { S.lv = S.party[0].lv; IC.x40.rpgSave(S).catch(e => IC.ui.toast('Saved on this device (' + e.message + ')')); };
  const hero = () => S.party[0];
  function sprite(h, dir) { return IC.sprite.url(h.spec, dir || 'S', 0); }
  IC.saga = { async view(m) { main = m; S = await IC.x40.rpgLoad().catch(() => null); if (!S || !S.party) return create(); town(); } };
  function create() {
    const me = IC.ui.me, sp = Object.assign({}, IC.pix.spec(me.id)); let cls = 'knight', origin = 'farm', pts = 5; const bonus = [0, 0, 0, 0, 0];
    const draw = () => {
      main.innerHTML = '<div class="view saga"><div class="row"><button class="btn g s" id="bk">← Game Night</button></div><h1>Shardbound Saga</h1><div class="sm mut">The four Shards that kept the realm alive have been swallowed by monsters. Create your hero. Your pixel avatar is your hero.</div>' +
        '<div class="card row wrap" style="gap:14px;align-items:flex-start"><img class="pxp xl" alt="Your hero" src="' + IC.sprite.url(sp, 'F', 0) + '"><div class="col" style="flex:1;min-width:200px"><label for="hn">Hero name</label><input id="hn" maxlength="14" value="' + esc((me.handle || 'Hero').slice(0, 14)) + '"><label>Shirt colour</label><div class="row wrap">' + IC.pix.SHIRT.map((c, i) => '<button class="swc' + (sp.shirt === i ? ' on' : '') + '" data-sh="' + i + '" style="background:' + c + '" aria-label="Shirt ' + (i + 1) + '"></button>').join('') + '</div><div class="xs mut">Hair, skin and items come from your pixel avatar (edit it in My Room).</div></div></div>' +
        '<div class="card"><div class="sec">Class</div><div class="sgrid">' + Object.entries(CLS).map(([k, c]) => '<button class="btn g scls' + (k === cls ? ' on' : '') + '" data-c="' + k + '"><b>' + c.n + '</b><span class="xs">' + c.ds + '</span></button>').join('') + '</div></div>' +
        '<div class="card"><div class="sec">Background</div><div class="row wrap">' + Object.entries(ORIG).map(([k, o]) => '<button class="btn g s' + (k === origin ? ' on' : '') + '" data-o="' + k + '">' + o[0] + ' <span class="xs">(' + o[1] + ')</span></button>').join('') + '</div></div>' +
        '<div class="card"><div class="sec">Bonus points: ' + pts + ' left</div>' + ST.map((s, i) => '<div class="row" style="gap:8px;align-items:center"><span style="width:44px">' + s + '</span><button class="btn g s" data-m="' + i + '" aria-label="Less ' + s + '">−</button><b style="width:24px;text-align:center">' + bonus[i] + '</b><button class="btn g s" data-p="' + i + '" aria-label="More ' + s + '">+</button><span class="xs mut">base ' + CLS[cls].b[i] + '</span></div>').join('') + '</div>' +
        '<div class="row"><span class="sp"></span><button class="btn" id="go">Begin the journey</button></div>' + IC.ui.footer() + '</div>';
      $(main, '#bk').onclick = () => IC.go('play');
      main.querySelectorAll('[data-sh]').forEach(b => b.onclick = () => { sp.shirt = +b.dataset.sh; keep(); });
      main.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cls = b.dataset.c; keep(); });
      main.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { origin = b.dataset.o; keep(); });
      main.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { if (pts > 0) { bonus[+b.dataset.p]++; pts--; keep(); } });
      main.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (bonus[+b.dataset.m] > 0) { bonus[+b.dataset.m]--; pts++; keep(); } });
      $(main, '#go').onclick = () => { const n = $(main, '#hn').value.trim() || 'Hero'; S = { v: 1, party: [], gold: 50, items: { potion: 3, ether: 1, feather: 1 }, gear: { w: 0, a: 0 }, reg: 0, stage: 0, beat: [], lv: 1 }; S.party.push(mk(n, cls, sp, bonus, origin)); persist(); snd('win'); town(); };
    };
    let name = null; const keep = () => { const i = $(main, '#hn'); name = i ? i.value : name; draw(); if (name != null) $(main, '#hn').value = name; };
    draw();
  }
  function bar(v, m, c) { return '<div class="sbar"><i style="width:' + Math.max(0, Math.min(100, v / m * 100)) + '%;background:' + c + '"></i></div>'; }
  function town() {
    const R = REG[S.reg] || REG[3], done = S.beat.length >= 4;
    main.innerHTML = '<div class="view saga"><div class="row"><button class="btn g s" id="bk">← Game Night</button><span class="sp"></span><span class="pill">🪙 ' + S.gold + '</span></div><h1>Shardbound Saga</h1>' +
      '<div class="card"><div class="sec">Party</div>' + S.party.map(h => '<div class="row sp-row" style="gap:10px;align-items:center"><img class="pxp sm" alt="" src="' + IC.sprite.url(h.spec, 'F', 0) + '"><div style="flex:1;min-width:0"><b>' + esc(h.name) + '</b> <span class="xs mut">' + CLS[h.cls].n + ' · Lv ' + h.lv + '</span>' + bar(h.hp, mhp(h), '#4fbf6a') + bar(h.mp, mmp(h), '#5aa9ff') + '<div class="xs mut">HP ' + h.hp + '/' + mhp(h) + ' · MP ' + h.mp + '/' + mmp(h) + ' · XP ' + h.xp + '/' + need(h.lv) + ' · STR ' + stat(h, 1) + ' DEF ' + stat(h, 2) + ' MAG ' + stat(h, 3) + ' SPD ' + stat(h, 4) + '</div></div></div>').join('') + '</div>' +
      '<div class="card"><div class="sec">Journey</div>' + REG.map((r, i) => '<div class="row" style="gap:8px;align-items:center;opacity:' + (i <= S.reg ? 1 : .45) + '"><span style="flex:1">' + (S.beat.includes(r.id) ? '✔ ' : i === S.reg ? '➤ ' : '🔒 ') + r.n + '</span>' + (i === S.reg && !done ? '<span class="xs mut">Stage ' + Math.min(S.stage + 1, 4) + '/4' + (S.stage >= 3 ? ' · BOSS' : '') + '</span>' : '') + '</div>').join('') +
      (done ? '<p class="sm"><b>All four Shards are restored. The realm is saved!</b> Keep training: the regions stay open for grinding.</p>' : '') +
      '<div class="row wrap" style="margin-top:10px"><button class="btn" id="adv">' + (done ? 'Patrol (random battle)' : S.stage >= 3 ? 'Face the boss: ' + R.boss.n : 'Venture into ' + R.n) + '</button><button class="btn g" id="inn">Inn (' + innCost() + ' gold)</button><button class="btn g" id="shop">Shop</button></div></div>' +
      '<div class="card"><div class="sec">Items</div><div class="xs">' + (Object.entries(S.items).filter(e => e[1] > 0).map(e => SHOP.find(s => s[0] === e[0])[1] + ' ×' + e[1]).join(' · ') || 'None') + ' · Weapon +' + S.gear.w + ' · Armor +' + S.gear.a + '</div><div class="row" style="margin-top:8px"><button class="btn g s" id="reset">Start a new hero</button></div></div>' + IC.ui.footer() + '</div>';
    $(main, '#bk').onclick = () => IC.go('play');
    $(main, '#inn').onclick = () => { const c = innCost(); if (S.gold < c) return IC.ui.toast('Not enough gold.'); S.gold -= c; S.party.forEach(h => { h.hp = mhp(h); h.mp = mmp(h); }); persist(); snd('ok'); IC.ui.toast('The party rests. Fully healed.'); town(); };
    $(main, '#shop').onclick = shop;
    $(main, '#adv').onclick = () => { if (S.party.every(h => h.hp <= 0)) return IC.ui.toast('Rest at the inn first.'); const boss = !done && S.stage >= 3; battle(boss); };
    $(main, '#reset').onclick = () => { if (confirm('Start over with a new hero? Your current save is replaced.')) { S = null; create(); } };
  }
  const innCost = () => 5 + S.reg * 10;
  function shop() {
    const price = k => k === 'weapon' ? 80 * (S.gear.w + 1) : k === 'armor' ? 70 * (S.gear.a + 1) : SHOP.find(s => s[0] === k)[3];
    IC.ui.modal('<h2>Shop</h2><div class="xs mut">Gold: ' + S.gold + '</div><div class="list">' + SHOP.map(s => '<div class="it"><div style="flex:1"><b>' + s[1] + '</b><div class="xs mut">' + s[2] + '</div></div><button class="btn s" data-buy="' + s[0] + '">' + price(s[0]) + ' 🪙</button></div>').join('') + '</div>', (md, close) => {
      md.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const k = b.dataset.buy, p = price(k); if (S.gold < p) return IC.ui.toast('Not enough gold.'); S.gold -= p; if (k === 'weapon') S.gear.w++; else if (k === 'armor') S.gear.a++; else S.items[k] = (S.items[k] || 0) + 1; persist(); snd('ok'); close(); shop(); town(); });
    });
  }
  // ---------- ATB battle ----------
  function battle(boss) {
    const R = REG[Math.min(S.reg, 3)], sc = 1 + (S.beat.length >= 4 ? .5 : 0);
    const mkFoe = (f, i) => ({ f, n: f.n, img: f.img, hp: Math.round(f.hp * sc), mhp: Math.round(f.hp * sc), atk: f.atk * sc, def: f.def * sc, mag: f.mag * sc, spd: f.spd, atb: Math.random() * 40, poison: 0, blind: 0, k: 'e' + i, boss: !!boss });
    const foes = boss ? [mkFoe(R.boss, 0)] : Array.from({ length: 1 + Math.floor(Math.random() * Math.min(3, 1 + S.stage)) }, (_, i) => mkFoe(R.foes[Math.floor(Math.random() * R.foes.length)], i));
    const allies = S.party.map((h, i) => ({ h, k: 'a' + i, atb: 30 + Math.random() * 30, guard: 0 }));
    let log = [boss ? R.boss.n + ' blocks the way!' : 'Monsters appear!'], busy = null, over = false, enraged = false, tm = null;
    const music = boss && IC.sound && !IC.sound.muted() ? (IC.music && IC.music.stop && IC.music.stop(), new Audio('audio/boss-rush.mp3')) : null; if (music) { music.loop = true; music.volume = .35; music.play().catch(() => { }); }
    main.innerHTML = '<div class="view saga"><div class="battle" style="background-image:url(img/w/rpg-bg-' + R.bg + '.webp)"><div class="bgf" style="' + (R.f ? 'backdrop-filter:' + R.f + ';-webkit-backdrop-filter:' + R.f : '') + '"></div><div class="foes"></div><div class="allies"></div></div><div class="blog" aria-live="polite"></div><div class="bcmd"></div></div>';
    const fEl = $(main, '.foes'), aEl = $(main, '.allies'), lEl = $(main, '.blog'), cEl = $(main, '.bcmd');
    const render = () => {
      fEl.innerHTML = foes.map((f, i) => '<button class="bf' + (f.boss ? ' boss' : '') + (f.hp <= 0 ? ' dead' : '') + '" data-t="' + i + '" aria-label="' + esc(f.n) + '"><img alt="" src="img/px/' + f.img + '.webp"><span class="xs">' + esc(f.n) + '</span>' + bar(f.hp, f.mhp, '#e05555') + '</button>').join('');
      aEl.innerHTML = allies.map(a => '<div class="ba' + (a.h.hp <= 0 ? ' dead' : '') + (busy === a ? ' act' : '') + '"><img alt="" class="pxp" src="' + sprite(a.h) + '" style="transform:scaleX(-1)"><div class="bst"><b class="xs">' + esc(a.h.name) + '</b>' + bar(a.h.hp, mhp(a.h), '#4fbf6a') + bar(a.h.mp, mmp(a.h), '#5aa9ff') + bar(a.atb, 100, '#f2c14e') + '<span class="xs">' + a.h.hp + '/' + mhp(a.h) + '</span></div></div>').join('');
      lEl.innerHTML = log.slice(-3).map(l => '<div class="xs">' + esc(l) + '</div>').join('');
    };
    const pop = (sel, txt, col) => { const t = main.querySelector(sel); if (!t) return; const p = document.createElement('span'); p.className = 'dmg'; p.style.color = col || '#fff'; p.textContent = txt; t.appendChild(p); setTimeout(() => p.remove(), 900); };
    const elemMul = (f, el) => f.f.weak === el ? 1.6 : f.f.res === el ? .5 : 1;
    function dmgTo(f, raw, el) { const d = Math.max(1, Math.round(raw * elemMul(f, el) * (.9 + Math.random() * .2))); f.hp = Math.max(0, f.hp - d); return d; }
    function act(a, kind, sk, ti) {
      const h = a.h, live = foes.filter(f => f.hp > 0), tgt = foes[ti] && foes[ti].hp > 0 ? foes[ti] : live[0], str = stat(h, 1), mag = stat(h, 3);
      if (kind === 'attack') { const d = dmgTo(tgt, str * 2.2 - tgt.def, 'phys'); log.push(h.name + ' attacks ' + tgt.n + ' for ' + d + '.'); render(); pop('[data-t="' + foes.indexOf(tgt) + '"]', d); snd('hit'); }
      else if (kind === 'defend') { a.guard = 1; log.push(h.name + ' defends.'); }
      else if (kind === 'item') { const [it, who] = sk; S.items[it]--; const t = allies[who].h; if (it === 'potion') t.hp = Math.min(mhp(t), t.hp + 60); if (it === 'hipotion') t.hp = Math.min(mhp(t), t.hp + 200); if (it === 'ether') t.mp = Math.min(mmp(t), t.mp + 25); if (it === 'feather' && t.hp <= 0) t.hp = Math.round(mhp(t) / 2); log.push(h.name + ' uses ' + SHOP.find(s => s[0] === it)[1] + ' on ' + t.name + '.'); snd('ok'); }
      else if (kind === 'skill') {
        const [n, , mp, ty, pw] = sk; h.mp -= mp; const magic = ['fire', 'ice', 'bolt', 'holy', 'fireall', 'voidall'].includes(ty), base = magic ? mag * 2.4 * pw - tgt.def * .4 : str * 2.2 * pw - tgt.def;
        if (ty.endsWith('all')) { live.forEach(f => { const d = dmgTo(f, base * .8, ty.replace('all', '')); pop('[data-t="' + foes.indexOf(f) + '"]', d, '#ffd460'); }); log.push(h.name + ' casts ' + n + ' on all foes!'); }
        else if (ty === 'heal' || ty === 'selfheal' || ty === 'healall') { const tg = ty === 'healall' ? allies.filter(x => x.h.hp > 0) : ty === 'selfheal' ? [a] : [allies.filter(x => x.h.hp > 0).sort((x, y) => x.h.hp / mhp(x.h) - y.h.hp / mhp(y.h))[0]]; tg.forEach(x => { const v = Math.round(mag * 3 * pw + 10); x.h.hp = Math.min(mhp(x.h), x.h.hp + v); }); log.push(h.name + ' uses ' + n + '. HP restored.'); snd('ok'); }
        else if (ty === 'revive') { const d = allies.find(x => x.h.hp <= 0); if (d) { d.h.hp = Math.round(mhp(d.h) / 2); log.push(h.name + ' raises ' + d.h.name + '!'); } else { h.mp += mp; log.push('No one needs raising.'); } }
        else if (ty === 'guard' || ty === 'partyguard') { (ty === 'guard' ? [a] : allies).forEach(x => x.guard = 2); log.push(h.name + ' uses ' + n + '. Damage taken drops.'); }
        else if (ty === 'poison') { const d = dmgTo(tgt, base, 'phys'); tgt.poison = 4; log.push(n + ' hits ' + tgt.n + ' for ' + d + '. Poisoned!'); }
        else if (ty === 'blind') { live.forEach(f => f.blind = 3); log.push('Smoke fills the field. Foes may miss.'); }
        else if (ty === 'steal') { const d = dmgTo(tgt, base, 'phys'), g = Math.round(tgt.f.gold * .5); S.gold += g; log.push(h.name + ' hits for ' + d + ' and pilfers ' + g + ' gold.'); }
        else if (ty === 'twin') { const d1 = dmgTo(tgt, base * .7, 'phys'), d2 = dmgTo(tgt, base * .7, 'phys'); log.push(n + ': ' + d1 + ' + ' + d2 + '!'); }
        else if (ty === 'crit') { const d = dmgTo(tgt, base * (Math.random() < .5 ? 1.5 : 1), 'phys'); log.push(n + ' strikes ' + tgt.n + ' for ' + d + '!'); }
        else { const d = dmgTo(tgt, base, ty === 'phys' ? 'phys' : ty); log.push(h.name + ' uses ' + n + ' on ' + tgt.n + ' for ' + d + (elemMul(tgt, ty) > 1 ? '. Weak spot!' : '.')); }
        render(); snd('hit');
      }
      a.atb = 0; busy = null; cEl.innerHTML = ''; check();
    }
    function foeTurn(f) {
      const live = allies.filter(a => a.h.hp > 0); if (!live.length) return; f.atb = 0;
      if (f.poison > 0) { const d = Math.round(f.mhp * .06); f.hp = Math.max(0, f.hp - d); f.poison--; log.push(f.n + ' takes ' + d + ' poison damage.'); if (f.hp <= 0) return check(); }
      if (f.boss && !enraged && f.hp < f.mhp / 2) { enraged = true; f.atk *= 1.3; f.spd += 3; log.push(f.n + ' is enraged!'); }
      const big = f.boss && Math.random() < .3, t = live[Math.floor(Math.random() * live.length)];
      if (f.blind > 0 && Math.random() < .5) { f.blind--; log.push(f.n + ' misses in the smoke.'); render(); return; }
      if (big) { live.forEach(a => { const d = Math.max(1, Math.round((f.mag * 1.8 - stat(a.h, 2) * .5) * (a.guard ? .5 : 1))); a.h.hp = Math.max(0, a.h.hp - d); }); log.push(f.n + ' unleashes a devastating blast on the whole party!'); }
      else { const d = Math.max(1, Math.round((f.atk * 2 - stat(t.h, 2)) * (t.guard ? .5 : 1) * (.9 + Math.random() * .2))); t.h.hp = Math.max(0, t.h.hp - d); log.push(f.n + ' hits ' + t.h.name + ' for ' + d + '.'); }
      allies.forEach(a => a.guard = Math.max(0, a.guard - 1)); snd('hit'); render(); check();
    }
    function check() {
      if (over) return;
      if (foes.every(f => f.hp <= 0)) { over = true; return win(); }
      if (allies.every(a => a.h.hp <= 0)) { over = true; return lose(); }
      render();
    }
    function menu(a) {
      busy = a; render(); const sk = skills(a.h), its = Object.entries(S.items).filter(e => e[1] > 0);
      cEl.innerHTML = '<div class="xs"><b>' + esc(a.h.name) + '</b>, your move. Tap a command, then a target.</div><div class="row wrap"><button class="btn s" data-c="attack">Attack</button>' + sk.map((s, i) => '<button class="btn g s" data-s="' + i + '"' + (a.h.mp < s[2] ? ' disabled' : '') + '>' + s[0] + ' <span class="xs">' + s[2] + 'MP</span></button>').join('') + '<button class="btn g s" data-c="item"' + (its.length ? '' : ' disabled') + '>Item</button><button class="btn g s" data-c="defend">Defend</button></div>';
      const pickT = fn => { const live = foes.filter(f => f.hp > 0); if (live.length === 1) return fn(foes.indexOf(live[0])); IC.ui.toast('Tap a target.'); fEl.querySelectorAll('.bf:not(.dead)').forEach(b => b.onclick = () => { fEl.querySelectorAll('.bf').forEach(x => x.onclick = null); fn(+b.dataset.t); }); };
      cEl.querySelector('[data-c=attack]').onclick = () => pickT(t => act(a, 'attack', null, t));
      cEl.querySelector('[data-c=defend]').onclick = () => act(a, 'defend');
      cEl.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const s = sk[+b.dataset.s]; if (['phys', 'fire', 'ice', 'bolt', 'holy', 'poison', 'steal', 'twin', 'crit'].includes(s[3])) pickT(t => act(a, 'skill', s, t)); else act(a, 'skill', s, 0); });
      const ib = cEl.querySelector('[data-c=item]'); if (ib) ib.onclick = () => IC.ui.modal('<h2>Use an item</h2><div class="list">' + its.map(([k, n]) => allies.map((x, w) => '<button class="it tap" data-u="' + k + ':' + w + '">' + SHOP.find(s => s[0] === k)[1] + ' ×' + n + ' → ' + esc(x.h.name) + ' <span class="xs mut">(' + x.h.hp + ' HP)</span></button>').join('')).join('') + '</div>', (md, close) => md.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const [k, w] = b.dataset.u.split(':'); close(); act(a, 'item', [k, +w]); }));
    }
    function loop() {
      if (over || !main.isConnected || !main.querySelector('.battle')) { clearInterval(tm); music && music.pause(); return; }
      if (busy) return;
      for (const a of allies) if (a.h.hp > 0) { a.atb += 2 + stat(a.h, 4) * .25; if (a.atb >= 100) { a.atb = 100; return menu(a); } }
      for (const f of foes) if (f.hp > 0) { f.atb += 2 + f.spd * .25; if (f.atb >= 100) { foeTurn(f); if (over) return; } }
      render();
    }
    function win() {
      clearInterval(tm); music && music.pause(); const xp = foes.reduce((s, f) => s + Math.round(f.f.xp * sc), 0), gold = foes.reduce((s, f) => s + Math.round(f.f.gold * sc), 0); S.gold += gold; const L = ['Victory! +' + xp + ' XP, +' + gold + ' gold.'];
      allies.forEach(a => { if (a.h.hp <= 0) return; a.h.xp += xp; while (a.h.xp >= need(a.h.lv) && a.h.lv < 99) { a.h.xp -= need(a.h.lv); a.h.lv++; a.h.hp = mhp(a.h); a.h.mp = mmp(a.h); L.push(a.h.name + ' reached level ' + a.h.lv + '!'); const ns = CLS[a.h.cls].sk.find(s => s[1] === a.h.lv); if (ns) L.push(a.h.name + ' learned ' + ns[0] + '!'); } });
      if (Math.random() < .3) { S.items.potion = (S.items.potion || 0) + 1; L.push('Found a Tonic.'); }
      if (boss) { const R = REG[S.reg]; S.beat.push(R.id); L.push('The ' + ['Verdant', 'Frost', 'Ember', 'Star'][S.reg] + ' Shard is restored!'); const mate = MATES[S.reg]; if (mate && S.party.length < 3) { const h = mk(mate.name, mate.cls, mate.spec, [0, 0, 0, 0, 0], 'farm', mate.id); h.lv = Math.max(1, hero().lv - 1); h.hp = mhp(h); h.mp = mmp(h); S.party.push(h); L.push(mate.name + ' the ' + CLS[mate.cls].n + ' joins your party!'); } if (S.reg < 3) { S.reg++; S.stage = 0; } else S.stage = 4; }
      else if (S.beat.length < 4) S.stage = Math.min(3, S.stage + 1);
      persist(); snd('win'); IC.sound && IC.ui.me && L.length;
      cEl.innerHTML = '<div class="card">' + L.map(l => '<div class="sm">' + esc(l) + '</div>').join('') + '<div class="row" style="margin-top:8px"><button class="btn s" id="cont">Continue</button></div></div>'; cEl.querySelector('#cont').onclick = town;
    }
    function lose() { clearInterval(tm); music && music.pause(); S.gold = Math.floor(S.gold / 2); S.party.forEach(h => h.hp = 1); persist(); snd('lose'); cEl.innerHTML = '<div class="card"><b>The party falls…</b><div class="sm">You wake at the inn with half your gold. Train up, buy gear, and try again.</div><div class="row" style="margin-top:8px"><button class="btn s" id="cont">Back to town</button></div></div>'; cEl.querySelector('#cont').onclick = town; }
    render(); tm = setInterval(loop, 90);
  }
})();
