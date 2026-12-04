(() => {
  let audioCtx = null;
  let noiseBuf = null;
  let satCurve = null;
  let chordToggle = 0;

  function makeSatCurve(amount = 24) {
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      const len = audioCtx.sampleRate * 0.4;
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      satCurve = makeSatCurve(22);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  // 01: Heavy saturated trap 808 sub
  function play808(t) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = t ?? ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(43, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.48);

    const shaper = ctx.createWaveShaper();
    shaper.curve = satCurve;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.95, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

    osc.connect(shaper);
    shaper.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.54);
  }

  // 02: Crisp layered underground trap clap
  function playClap(t) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = t ?? ctx.currentTime;

    // 3 micro-flammed noise bursts for authentic trap clap snap
    [0, 0.011, 0.022].forEach((offset, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1650 + idx * 180, now + offset);
      bp.Q.setValueAtTime(1.2, now + offset);
      const g = ctx.createGain();
      const dur = idx === 2 ? 0.16 : 0.032;
      g.gain.setValueAtTime(idx === 2 ? 0.52 : 0.34, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(now + offset);
      src.stop(now + offset + dur + 0.02);
    });
  }

  // 03: Tight razor trap hi-hat
  function playHat(t) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = t ?? ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(8400, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.055);
  }

  // 04: Dark underground R&B / trap minor pad-bell stab
  function playSynth(t) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = t ?? ctx.currentTime;
    // Moody dark voicings (Fm9 <-> DbMaj9)
    const voicings = [
      [174.61, 207.65, 261.63, 311.13, 392.0],
      [138.59, 174.61, 207.65, 261.63, 311.13]
    ];
    const notes = voicings[chordToggle % voicings.length];
    chordToggle++;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1900, now);
    lp.frequency.exponentialRampToValueAtTime(420, now + 0.6);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.2, now + 0.015);
    master.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

    lp.connect(master);
    master.connect(ctx.destination);

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((i - 2) * 6, now);
      osc.connect(lp);
      osc.start(now);
      osc.stop(now + 0.7);
    });
  }

  // Subtle metronome click on quarter-notes while recording
  function playMetro(accent) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 1200 : 880, now);
    g.gain.setValueAtTime(accent ? 0.06 : 0.03, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  const TRIGGERS = {
    kick: play808,
    snare: playClap,
    hat: playHat,
    chord: playSynth
  };

  const KEY_MAP = {
    '1': 'kick',
    '2': 'snare',
    '3': 'hat',
    '4': 'chord'
  };

  const STEPS = 16;
  const BPM = 138; // Underground trap / dark R&B tempo (16th-note grid)

  function initBeatPad() {
    const root = document.getElementById('beatPadRoot');
    if (!root) return;
    const recBtn = document.getElementById('beatRecBtn');
    const playBtn = document.getElementById('beatPlayBtn');
    const clrBtn = document.getElementById('beatClrBtn');
    const leds = Array.from(root.querySelectorAll('.beat-led'));
    const pads = {};
    root.querySelectorAll('[data-pad]').forEach((btn) => {
      pads[btn.dataset.pad] = btn;
    });

    // Empty 16-step user sequence (no preset demo)
    const sequence = Array.from({ length: STEPS }, () => new Set());
    const lastUserHit = { kick: 0, snare: 0, hat: 0, chord: 0 };

    let mode = 'idle'; // 'idle' | 'play' | 'rec'
    let activeStep = 0; // step currently playing (already triggered by tick)
    let nextStep = 0;   // step that will trigger on the next tick
    let timer = null;
    const stepMs = Math.round((60 / BPM / 4) * 1000);

    function syncLedData() {
      leds.forEach((el, i) => {
        el.classList.toggle('has-hit', sequence[i].size > 0);
        el.classList.toggle('is-on', mode !== 'idle' && i === activeStep);
      });
    }

    function flashPad(name) {
      const btn = pads[name];
      if (!btn) return;
      btn.classList.add('is-hit');
      setTimeout(() => btn.classList.remove('is-hit'), 115);
    }

    function hitPad(name, fromUser = true) {
      if (fromUser) {
        const nowMs = performance.now();
        if (nowMs - (lastUserHit[name] || 0) < 40) return;
        lastUserHit[name] = nowMs;
      }
      TRIGGERS[name]?.();
      flashPad(name);
      if (fromUser && mode === 'rec') {
        // Record into activeStep (already ticked) so it never double-triggers on the upcoming tick
        sequence[activeStep].add(name);
        syncLedData();
      }
    }

    Object.entries(pads).forEach(([name, btn]) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        hitPad(name, true);
      });
    });

    // 1 / 2 / 3 / 4 keyboard triggers
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      const padName = KEY_MAP[e.key];
      if (padName) {
        e.preventDefault();
        hitPad(padName, true);
      }
    });

    function tick() {
      activeStep = nextStep;
      nextStep = (nextStep + 1) % STEPS;

      if (mode === 'rec' && activeStep % 4 === 0) {
        playMetro(activeStep === 0);
      }
      sequence[activeStep].forEach((name) => hitPad(name, false));
      syncLedData();
    }

    function setMode(nextMode) {
      mode = nextMode;
      if (timer) { clearInterval(timer); timer = null; }

      if (recBtn) {
        recBtn.classList.toggle('is-rec', mode === 'rec');
        recBtn.textContent = mode === 'rec' ? 'REC ●' : 'REC';
      }
      if (playBtn) {
        playBtn.classList.toggle('is-playing', mode === 'play');
        playBtn.textContent = mode === 'play' ? 'STOP' : 'PLAY';
      }

      if (mode !== 'idle') {
        ensureAudio();
        activeStep = 0;
        nextStep = 0;
        tick();
        timer = setInterval(tick, stepMs);
      } else {
        syncLedData();
      }
    }

    recBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      setMode(mode === 'rec' ? 'play' : 'rec');
    });

    playBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      setMode(mode === 'play' ? 'idle' : 'play');
    });

    clrBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      sequence.forEach((s) => s.clear());
      if (mode === 'play') setMode('idle');
      else syncLedData();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && mode !== 'idle') setMode('idle');
    });

    syncLedData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBeatPad);
  } else {
    initBeatPad();
  }
})();
