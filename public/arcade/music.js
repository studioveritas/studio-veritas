/*
 * SV MUSIC — Studio Veritas arcade chiptune engine
 * A tiny Web Audio step sequencer: square-wave lead with echo, bass, arpeggios
 * and a drum machine. Every track is original, written as chords + rhythm and
 * built into a 4-bar loop. No audio files.
 *
 *   SVMusic.want(songId | null, paused?)   call every frame; switches/fades as needed
 *   SVMusic.setMuted(bool)                 follows the game's M (sound) key
 *   N key toggles music on/off (sound effects stay on)
 */
(function () {
  const SONGS = {
    // ── TRUTH INVADERS (minor, spacey, driving) ──
    inv_title: { key: 'A', minor: true, bpm: 100, chords: ['Am', 'F', 'C', 'G'], bass: 'octave', lead: 'x...x...x.x.x...', drums: 'half', arp: true, seed: 11, soft: true },
    inv_1: { key: 'A', minor: true, bpm: 126, chords: ['Am', 'Am', 'F', 'G'], bass: 'gallop', lead: 'x.x.x...x.xxx...', drums: 'rock', seed: 21 },
    inv_2: { key: 'D', minor: true, bpm: 138, chords: ['Dm', 'Bb', 'C', 'Am'], bass: 'octave', lead: 'x..x..x.x.x.x...', drums: 'drive', arp: true, seed: 33 },
    inv_3: { key: 'E', minor: true, bpm: 146, chords: ['Em', 'C', 'D', 'B'], bass: 'pulse', lead: 'x.x.xx.xx.x.x.x.', drums: 'drive', arp: true, seed: 47 },
    inv_boss: { key: 'B', minor: true, bpm: 160, chords: ['Bm', 'G', 'A', 'F#'], bass: 'pulse', lead: 'xxx.xxx.x.x.xxxx', drums: 'drive', arp: true, fill: true, seed: 59 },
    inv_win: { key: 'C', minor: false, bpm: 120, chords: ['C', 'Am', 'F', 'G'], bass: 'walk', lead: 'x.x.x.x.x...x...', drums: 'disco', arp: true, seed: 61 },
    // ── VERITAS RUN (sunny synth-pop, faster each road) ──
    run_title: { key: 'C', minor: false, bpm: 112, chords: ['C', 'Am', 'F', 'G'], bass: 'octave', lead: 'x...x.x.x...x...', drums: 'disco', seed: 71, soft: true },
    run_1: { key: 'D', minor: false, bpm: 132, chords: ['D', 'Bm', 'G', 'A'], bass: 'octave', lead: 'x.x.x.x.xx..x.x.', drums: 'disco', arp: true, seed: 83 },
    run_2: { key: 'G', minor: false, bpm: 138, chords: ['G', 'F', 'C', 'G'], bass: 'gallop', lead: 'x..x..x.x..x..x.', drums: 'rock', seed: 97 },
    run_3: { key: 'F#', minor: true, bpm: 150, chords: ['F#m', 'D', 'E', 'C#'], bass: 'pulse', lead: 'x.xx.xx.x.x.xx.x', drums: 'drive', arp: true, fill: true, seed: 103 },
    run_garage: { key: 'E', minor: false, bpm: 104, chords: ['E', 'C#m', 'A', 'B'], bass: 'walk', lead: 'x...x...x.x.x...', drums: 'half', arp: true, seed: 109, soft: true },
    run_win: { key: 'A', minor: false, bpm: 124, chords: ['A', 'F#m', 'D', 'E'], bass: 'walk', lead: 'x.x.x.x.x...x...', drums: 'disco', arp: true, seed: 113 },
    // ── VERITASAURUS (bouncy platformer, five worlds) ──
    rex_title: { key: 'G', minor: false, bpm: 120, chords: ['G', 'Em', 'C', 'D'], bass: 'walk', lead: 'x.x.x...x.x.x...', drums: 'bounce', seed: 127, soft: true },
    rex_1: { key: 'C', minor: false, bpm: 140, chords: ['C', 'F', 'C', 'G'], bass: 'walk', lead: 'x.xx.x.xx.x.x...', drums: 'bounce', seed: 131 },
    rex_2: { key: 'F', minor: false, bpm: 145, chords: ['F', 'Bb', 'Gm', 'C'], bass: 'gallop', lead: 'x.x.x.xxx.x.x...', drums: 'bounce', seed: 137 },
    rex_3: { key: 'D', minor: true, bpm: 128, chords: ['Dm', 'Gm', 'A', 'Dm'], bass: 'octave', lead: 'x...x.x.x...xx..', drums: 'half', seed: 139 },
    rex_4: { key: 'E', minor: true, bpm: 154, chords: ['Em', 'C', 'Am', 'B'], bass: 'pulse', lead: 'x.x.xx.xx.x.x.x.', drums: 'drive', arp: true, seed: 149 },
    rex_5: { key: 'A', minor: true, bpm: 165, chords: ['Am', 'F', 'G', 'E'], bass: 'pulse', lead: 'xx.x.xx.x.xx.x.x', drums: 'drive', arp: true, fill: true, seed: 151 },
    rex_win: { key: 'C', minor: false, bpm: 124, chords: ['C', 'G', 'Am', 'F'], bass: 'walk', lead: 'x.x.x.x.x...x...', drums: 'disco', arp: true, seed: 157 },
  };

  const DRUMS = {
    rock: 'x.h.s.h.x.x.s.h.',
    disco: 'x.o.s.o.x.o.s.o.',
    drive: 'xhhhshhhxhxhshhh',
    bounce: 'k.h.s.h.k.hks.h.',
    half: 'x.h.h.h.s.h.h.h.',
  };
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const pc = (s) => NOTE[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
  function chord(name) {
    const m = name.match(/^([A-G][#b]?)(m?)$/);
    const r = (pc(m[1]) + 12) % 12, minor = !!m[2];
    return { root: r, tones: [r, (r + (minor ? 3 : 4)) % 12, (r + 7) % 12] };
  }
  const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* build a song definition into per-step events */
  const CACHE = {};
  function build(id) {
    if (CACHE[id]) return CACHE[id];
    const d = SONGS[id];
    const chords = d.chords.map(chord), bars = chords.length, steps = bars * 16;
    const keyPc = (pc(d.key) + 12) % 12, scale = (d.minor ? MIN : MAJ).map((x) => (x + keyPc) % 12);
    const inScale = (n) => scale.includes(((n % 12) + 12) % 12);
    const ev = Array.from({ length: steps }, () => []);
    const onsets = [...d.lead].map((c, i) => (c === 'x' ? i : -1)).filter((i) => i >= 0);
    let prev = 72 + keyPc;
    for (let b = 0; b < bars; b++) {
      const ch = chords[b], base = 36 + (ch.root < 4 ? ch.root + 12 : ch.root);
      // bass
      for (let p = 0; p < 16; p++) {
        const s = b * 16 + p;
        if (d.bass === 'octave' && p % 2 === 0) ev[s].push({ v: 'bass', n: base + (p % 4 === 2 ? 12 : 0), d: 1.6 });
        if (d.bass === 'gallop' && [0, 2, 3].includes(p % 4)) ev[s].push({ v: 'bass', n: base + (p % 8 === 6 ? 7 : 0), d: p % 4 === 0 ? 1.7 : 0.8 });
        if (d.bass === 'walk' && p % 4 === 0) ev[s].push({ v: 'bass', n: base + [0, 7, 12, 7][p / 4], d: 3.4 });
        if (d.bass === 'pulse') ev[s].push({ v: 'bass', n: base + (p % 8 === 7 ? 12 : 0), d: 0.85 });
        if (d.arp && !d.soft || (d.arp && p % 2 === 0)) {
          const tones = ch.tones.map((t) => 60 + ((t - keyPc + 12) % 12) + keyPc);
          const seq = [tones[0], tones[1], tones[2], tones[0] + 12];
          ev[s].push({ v: 'arp', n: seq[p % 4] + (b % 2 ? 12 : 0), d: 0.8 });
        }
        // drums
        let pat = DRUMS[d.drums] || DRUMS.rock;
        if (d.fill && b === bars - 1 && p >= 12) pat = pat.slice(0, 12) + 'ssss';
        const c = pat[p];
        if (!d.soft || c === 'h' || c === 'k' || c === 'x') {
          if (c === 'k' || c === 'x') ev[s].push({ v: 'k' });
          if (c === 'x' || c === 'h') ev[s].push({ v: 'h' });
          if (c === 'o') ev[s].push({ v: 'o' });
          if (c === 's' && !d.soft) ev[s].push({ v: 's' });
        }
      }
      // lead: bars 0 and 2 share a motif, 1 and 3 answer it; last note resolves
      const r = rng(d.seed * 31 + (b % 2) * 7 + (b === bars - 1 ? 101 : 0));
      onsets.forEach((p, i) => {
        const s = b * 16 + p;
        const next = i + 1 < onsets.length ? onsets[i + 1] : 16;
        const len = Math.min(4, next - p);
        let n;
        const lastOne = b === bars - 1 && i === onsets.length - 1;
        if (p % 4 === 0 || lastOne) {
          const cands = [];
          for (let o = 60; o <= 92; o += 12) for (const t of lastOne ? [ch.root] : ch.tones) cands.push(o + t);
          cands.sort((a, c) => Math.abs(a - prev) - Math.abs(c - prev));
          n = cands[Math.floor(r() * Math.min(lastOne ? 1 : 3, cands.length))];
        } else {
          const stepDir = r() < 0.5 ? -1 : 1, size = r() < 0.7 ? 1 : 2;
          n = prev; let k = 0;
          while (k < size) { n += stepDir; if (inScale(n)) k++; }
        }
        while (n < 67) n += 12; while (n > 88) n -= 12;
        prev = n;
        ev[s].push({ v: 'lead', n, d: len - 0.2 });
      });
    }
    return (CACHE[id] = { bpm: d.bpm, steps, ev, soft: !!d.soft });
  }

  /* ───────────── synth ───────────── */
  function makeBus(ac) {
    const master = ac.createGain(); master.gain.value = 0;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp).connect(ac.destination);
    const delay = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain();
    fb.gain.value = 0.28; wet.gain.value = 0.35;
    delay.connect(fb).connect(delay); delay.connect(wet).connect(master);
    const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), dd = nb.getChannelData(0);
    for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1;
    return { ac, master, delay, noise: nb };
  }
  function env(g, t, a, peak, hold, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
  }
  function play(bus, e, t, sd, soft) {
    const ac = bus.ac, out = bus.master, k = soft ? 0.7 : 1;
    if (e.v === 'lead' || e.v === 'bass' || e.v === 'arp') {
      const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = e.v === 'bass' ? 'square' : e.v === 'lead' ? 'square' : 'square';
      o.frequency.setValueAtTime(mtof(e.n), t);
      f.type = 'lowpass'; f.frequency.value = e.v === 'bass' ? 700 : e.v === 'lead' ? 2600 : 3200;
      const dur = Math.max(0.05, e.d * sd);
      const peak = (e.v === 'bass' ? 0.11 : e.v === 'lead' ? 0.075 : 0.022) * k;
      env(g, t, 0.006, peak, Math.max(0.01, dur - 0.06), 0.08);
      if (e.v === 'lead' && dur > 0.25) {
        const lfo = ac.createOscillator(), lg = ac.createGain();
        lfo.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(mtof(e.n) * 0.012, t + dur);
        lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.1);
      }
      o.connect(f).connect(g).connect(out);
      if (e.v === 'lead') g.connect(bus.delay);
      o.start(t); o.stop(t + dur + 0.12);
    } else if (e.v === 'k') {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      env(g, t, 0.002, 0.35 * k, 0.02, 0.14); o.connect(g).connect(out); o.start(t); o.stop(t + 0.2);
    } else {
      const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
      s.buffer = bus.noise;
      if (e.v === 's') { f.type = 'bandpass'; f.frequency.value = 1800; env(g, t, 0.002, 0.16 * k, 0.02, 0.11); }
      else { f.type = 'highpass'; f.frequency.value = 7000; env(g, t, 0.001, (e.v === 'o' ? 0.06 : 0.045) * k, e.v === 'o' ? 0.06 : 0.005, e.v === 'o' ? 0.1 : 0.03); }
      s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + 0.25);
    }
  }

  /* ───────────── live player ───────────── */
  const LEVEL = 0.45;
  let bus = null, cur = null, step = 0, nextT = 0, paused = false, timer = null;
  let muted = false, musicOn = (() => { try { return localStorage.getItem('sv_music') !== '0'; } catch (e) { return true; } })();
  function ensure() {
    if (bus) { if (bus.ac.state === 'suspended') bus.ac.resume(); return bus; }
    try { const AC = window.AudioContext || window.webkitAudioContext; bus = makeBus(new AC()); } catch (e) { bus = null; }
    if (bus && !timer) timer = setInterval(tick, 25);
    return bus;
  }
  function tick() {
    if (!bus || !cur || paused) return;
    const s = build(cur), sd = 60 / s.bpm / 4, ac = bus.ac;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.12) {
      for (const e of s.ev[step]) play(bus, e, nextT, sd, s.soft);
      nextT += sd; step = (step + 1) % s.steps;
    }
  }
  function fade(to, time = 0.25) { if (!bus) return; const g = bus.master.gain, t = bus.ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + time); }
  function want(id, isPaused = false) {
    if (!musicOn || muted) id = null;
    if (id && !SONGS[id]) id = null;
    if (!bus) { if (!id) { cur = null; return; } if (!ensure()) return; }
    if (id !== cur) {
      cur = id; step = 0; paused = false;
      if (id) { nextT = bus.ac.currentTime + 0.3; fade(0, 0.1); setTimeout(() => cur === id && !paused && fade(LEVEL, 0.4), 250); }
      else fade(0, 0.4);
    }
    if (cur && isPaused !== paused) { paused = isPaused; fade(paused ? 0 : LEVEL, 0.2); if (!paused) nextT = bus.ac.currentTime + 0.05; }
  }
  function toast(msg) {
    let el = document.getElementById('sv-music-toast');
    if (!el) { el = document.createElement('div'); el.id = 'sv-music-toast'; el.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top) + 12px);left:50%;transform:translateX(-50%);z-index:9;font:600 12px "IBM Plex Mono",ui-monospace,monospace;letter-spacing:2px;color:#111;background:#e8e8e8;padding:8px 14px;pointer-events:none;transition:opacity .3s'; document.body.appendChild(el); }
    el.textContent = msg; el.style.opacity = '1'; clearTimeout(el._t); el._t = setTimeout(() => (el.style.opacity = '0'), 1200);
  }
  // unlock audio on the first gesture (needed on iPad)
  const unlock = () => { if (cur || musicOn) ensure(); };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', (e) => {
    unlock();
    if (e.key === 'n' || e.key === 'N') {
      musicOn = !musicOn; try { localStorage.setItem('sv_music', musicOn ? '1' : '0'); } catch (err) { /* private */ }
      toast(musicOn ? '♪ MUSIC ON' : 'MUSIC OFF · N TO TURN ON');
      if (!musicOn) { const keep = cur; want(null); cur = null; void keep; }
    }
  }, true);
  document.addEventListener('visibilitychange', () => { if (!bus) return; if (document.hidden) bus.ac.suspend(); else bus.ac.resume(); });

  /* render a song offline (used to make listening previews) */
  async function render(id, seconds) {
    const s = build(id), sd = 60 / s.bpm / 4, sr = 44100;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const ac = new OAC(2, Math.ceil(sr * seconds), sr), b = makeBus(ac);
    b.master.gain.value = LEVEL;
    let t = 0.05, st = 0;
    while (t < seconds - 0.3) { for (const e of s.ev[st]) play(b, e, t, sd, s.soft); t += sd; st = (st + 1) % s.steps; }
    return ac.startRendering();
  }

  window.SVMusic = {
    want, render,
    setMuted(m) { muted = !!m; if (muted) want(null); },
    songs: () => Object.keys(SONGS),
    state: () => ({ cur, paused, musicOn, muted, step, ctx: bus ? bus.ac.state : 'none' }),
  };
})();
