// Original WebAudio sound design: every theme world has its own synthesized effects. No samples, no franchise audio.
(function () {
  let ctx = null, master = null, unlocked = false;
  const muted = () => localStorage.getItem('ic.mute') === '1';
  function ac() {
    if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); master = ctx.createGain(); master.gain.value = muted() ? 0 : 0.5; master.connect(ctx.destination); }
    return ctx;
  }
  // Browsers only allow audio after a user gesture: unlock on the first tap/key.
  const unlock = () => { const c = ac(); unlocked = true; if (muted()) { applyMute(); return; } if (c && c.state === 'suspended') c.resume(); };
  addEventListener('pointerdown', unlock, { capture: true }); addEventListener('keydown', unlock, { capture: true });
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function tone(note, t0, dur, o) {
    o = o || {}; const c = ctx, t = c.currentTime + t0;
    const osc = c.createOscillator(), g = c.createGain(); let out = g;
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(hz(note), t); if (o.detune) osc.detune.value = o.detune;
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(hz(note + o.slide), t + dur);
    const peak = (o.gain || 0.25);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + (o.atk || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lpTo) f.frequency.exponentialRampToValueAtTime(o.lpTo, t + dur); f.Q.value = o.q || 1; g.connect(f); out = f; }
    out.connect(master);
    if (o.echo) { const d = c.createDelay(); d.delayTime.value = o.echo; const fb = c.createGain(); fb.gain.value = 0.32; out.connect(d); d.connect(fb); fb.connect(d); d.connect(master); setTimeout(() => { try { fb.disconnect(); d.disconnect(); } catch (e) {} }, (t0 + dur + 2) * 1000); }
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noise(t0, dur, o) {
    o = o || {}; const c = ctx, t = c.currentTime + t0; const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = o.hp ? 'highpass' : 'lowpass'; f.frequency.value = o.f || 1200; const g = c.createGain();
    g.gain.setValueAtTime(o.gain || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur);
  }
  // Theme palettes: waveform, root note, scale, character.
  const P = {
    galaxy:     { type: 'sine', root: 72, sc: [0, 2, 4, 7, 9, 12, 14], echo: 0.22, gain: 0.18 },
    cyberpunk:  { type: 'sawtooth', root: 57, sc: [0, 3, 5, 7, 10, 12, 15], lp: 2400, lpTo: 500, q: 6, gain: 0.16 },
    sky:        { type: 'triangle', root: 74, sc: [0, 2, 4, 5, 7, 9, 12], echo: 0.15, gain: 0.22 },
    conspiracy: { type: 'square', root: 62, sc: [0, 1, 3, 6, 7, 10, 12], lp: 1400, gain: 0.1 },
    vr:         { type: 'square', root: 69, sc: [0, 4, 7, 11, 12, 16, 19], lp: 3200, gain: 0.09, arp: 1 },
    dropzone:   { type: 'sawtooth', root: 45, sc: [0, 3, 5, 7, 10, 12, 15], lp: 900, gain: 0.2, thump: 1 },
    arcade:     { type: 'square', root: 76, sc: [0, 2, 4, 7, 9, 12, 16], gain: 0.09, chip: 1 },
    y2k:        { type: 'sine', root: 79, sc: [0, 4, 7, 9, 11, 14, 16], echo: 0.12, gain: 0.2, bub: 1 },
    wildroutes: { type: 'triangle', root: 79, sc: [0, 2, 4, 7, 9, 12, 14], gain: 0.2, chirp: 1 },
    drivein:    { type: 'sine', root: 67, sc: [0, 4, 7, 9, 12, 16, 19], gain: 0.14, organ: 1, echo: 0.09 },
    door:       { type: 'sine', root: 60, sc: [0, 3, 7, 10, 12, 15, 19], echo: 0.25, gain: 0.15 }
  };
  const pal = () => P[document.body.dataset.theme] || P.galaxy;
  function seq(degs, step, dur, extra) {
    const p = pal();
    degs.forEach((d, i) => {
      if (d == null) return; const n = p.root + p.sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
      const o = Object.assign({ type: p.type, gain: p.gain, lp: p.lp, lpTo: p.lpTo, q: p.q, echo: p.echo }, extra || {});
      if (p.chirp) o.slide = 2; if (p.bub) o.slide = 5;
      tone(n, i * step, dur, o);
      if (p.organ) { tone(n + 12, i * step, dur, Object.assign({}, o, { gain: p.gain * 0.5 })); tone(n + 19, i * step, dur, Object.assign({}, o, { gain: p.gain * 0.25 })); }
      if (p.arp) tone(n + 12, i * step + step / 2, dur / 2, Object.assign({}, o, { gain: p.gain * 0.6 }));
    });
    if (p.thump) noise(0, 0.18, { f: 180, gain: 0.35 });
    if (p.chip) noise(0, 0.03, { hp: 1, f: 6000, gain: 0.05 });
  }
  const EV = {
    tap: () => seq([4], 0.05, 0.07, { gain: pal().gain * 0.55 }),
    nav: () => seq([0, 4], 0.05, 0.09),
    open: () => seq([2, 4, 6], 0.045, 0.12),
    close: () => seq([4, 1], 0.05, 0.09, { gain: pal().gain * 0.7 }),
    ok: () => seq([0, 2, 4, 7], 0.06, 0.16),
    err: () => { const p = pal(); tone(p.root - 5, 0, 0.18, { type: 'square', gain: 0.08, lp: 900 }); tone(p.root - 6, 0.12, 0.25, { type: 'square', gain: 0.08, lp: 700 }); },
    move: () => seq([3], 0.05, 0.1, { slide: -3 }),
    hit: () => { noise(0, 0.35, { f: 500, gain: 0.45 }); seq([0], 0.05, 0.2, { slide: -12 }); },
    miss: () => { noise(0, 0.4, { hp: 1, f: 2500, gain: 0.12 }); seq([5], 0.05, 0.12, { slide: -5, gain: pal().gain * 0.5 }); },
    win: () => seq([0, 2, 4, 7, 9, 11, 14], 0.07, 0.3),
    lose: () => seq([4, 3, 1, 0], 0.12, 0.3, { slide: -1 }),
    level: () => seq([0, 4, 7, 11, 14], 0.06, 0.2),
    theme: () => { const p = pal(); [0, 2, 4, 6].forEach((d, i) => tone(p.root + p.sc[d] - 12, i * 0.09, 0.6, { type: p.type, gain: p.gain * 0.9, lp: p.lp, echo: p.echo || 0.2 })); if (p.thump) noise(0, 0.5, { f: 120, gain: 0.5 }); }
  };
  // Original fanfare for a new member (Bb major brass + timpani). Written for this site; not based on any game theme.
  function fanfare() {
    if (muted() || !ac() || ctx.state !== 'running') return false;
    const brass = (n, t, d, g) => { tone(n, t, d, { type: 'sawtooth', gain: g || 0.13, lp: 2600, lpTo: 1400, atk: 0.03 }); tone(n, t, d, { type: 'square', gain: (g || 0.13) * 0.35, lp: 1800, detune: 6, atk: 0.03 }); };
    const b = 0.16; // eighth note
    // pickup F4, rising Bb arpeggio, held F5, turn Eb-D-C, step D-Bb, climb F-G-A, land on a Bb chord.
    const mel = [[65, 0, 1], [70, 1, 1], [74, 2, 1], [77, 3, 4], [75, 7, 1], [74, 8, 1], [72, 9, 1], [74, 10, 1.5], [70, 11.5, 1.5], [77, 13, 1], [79, 14, 1], [81, 15, 1], [82, 16, 6]];
    mel.forEach(([n, s, l]) => brass(n, s * b, l * b * 0.95 + 0.05, 0.14));
    [[58, 0, 7], [63, 7, 3], [65, 10, 3], [65, 13, 3], [70, 16, 6], [74, 16, 6], [77, 16, 6]].forEach(([n, s, l]) => brass(n - 12 + (n > 69 ? 12 : 0), s * b, l * b, 0.08));
    [0, 3, 7, 10, 13, 16].forEach(s => noise(s * b, 0.25, { f: 140, gain: 0.5 }));
    for (let i = 0; i < 10; i++) noise((16 + i * 0.2) * b, 0.12, { f: 160, gain: 0.25 });
    noise(16 * b, 1.4, { hp: 1, f: 5000, gain: 0.12 });
    return true;
  }
  function applyMute() {
    if (!ctx) return;
    try {
      if (muted()) { master.gain.cancelScheduledValues(0); master.gain.value = 0; if (ctx.state === 'running') ctx.suspend(); }
      else { master.gain.value = 0.5; if (unlocked && ctx.state === 'suspended') ctx.resume(); }
    } catch (e) { }
  }
  addEventListener('storage', e => { if (e.key === 'ic.mute') { applyMute(); window.dispatchEvent(new CustomEvent('ic:mute')); } });
  const S = IC.sound = {
    muted, play(ev) { if (muted() || !unlocked) return; const c = ac(); if (!c || c.state !== 'running') return; try { (EV[ev] || EV.tap)(); } catch (e) {} },
    _ctxState: () => ctx ? ctx.state + '/gain ' + master.gain.value : 'none',
    fanfare, ready: () => unlocked && ctx && ctx.state === 'running',
    // Off means off: the master gain drops to 0 and the audio clock is suspended, so a fanfare or theme sound that is
    // already playing is cut at once. The choice is stored in localStorage ('ic.mute') and applied on every page load.
    setMuted(v) { try { localStorage.setItem('ic.mute', v ? '1' : '0'); } catch (e) {} applyMute(); if (!v) { unlock(); const c = ctx; Promise.resolve(c && c.resume ? c.resume() : null).then(() => S.play('ok'), () => { }); } },
    toggle() { S.setMuted(!muted()); return muted(); }
  };
  window.IC = window.IC || {};
})();
