(() => {
  const section = document.createElement('section');
  section.id = 'offline-hill';
  section.className = 'offline-stage no-print';
  section.setAttribute('aria-label', 'Footer and retro CRT monitor');
  section.innerHTML = `
    <canvas id="hillCanvas" class="offline-canvas"></canvas>

    <div class="offline-nav-grid">
      <div class="space-y-3">
        <div class="font-editorial text-4xl tracking-tight leading-none text-white">f4lcon</div>
        <p class="text-xs leading-relaxed text-white/75 max-w-[210px] font-light">
          Personal notes, security tools, and side quests from Belgium.
        </p>
        <p class="text-[10px] text-white/45 pt-2">
          © 2026 Ran Geerts · F4LCON
        </p>
      </div>

      <div>
        <h4>Tinkering</h4>
        <a href="./projects.html">Projects Ledger</a>
        <a href="./projects.html#left-behind">Left Behind (Jam)</a>
        <a href="./aps-api.html">APS Edge API</a>
        <a href="./oss.html">Open Source</a>
      </div>

      <div>
        <h4>Observatory</h4>
        <a href="./hive.html">Live Attack Map</a>
        <a href="./reports.html">Weekly Reports</a>
        <a href="./resume.html">Resume</a>
        <a href="./resume.pdf" download="F4LCON-resume.pdf">Resume PDF</a>
      </div>

      <div>
        <h4>Elsewhere</h4>
        <a href="https://github.com/itsF4LCON" target="_blank" rel="noopener">GitHub</a>
        <a href="https://pypi.org/user/itsF4LCON/" target="_blank" rel="noopener">PyPI</a>
        <a href="https://me.developers.google.com/u/GeertsRan" target="_blank" rel="noopener">Google Dev</a>
        <a href="https://www.linkedin.com/in/rangeerts/" target="_blank" rel="noopener">LinkedIn</a>
      </div>
    </div>

    <div class="crt-wrapper">
      <div id="macCrt" class="mac-shell" role="button" tabindex="0" aria-label="Click retro monitor to switch signal" title="Click monitor to switch signal">
        <div class="mac-bezel">
          <div id="crtScreen" class="mac-screen"></div>
        </div>
        <div class="mac-chin">
          <div id="macLed" class="mac-led" aria-hidden="true"></div>
          <span id="crtChLabel" class="font-mono text-[8px] tracking-widest uppercase text-[#5c5548]">COLOR BARS</span>
          <div class="mac-floppy" aria-hidden="true"></div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(section);

  const canvas = document.getElementById('hillCanvas');
  const mac = document.getElementById('macCrt');
  const screen = document.getElementById('crtScreen');
  const led = document.getElementById('macLed');
  const chLabel = document.getElementById('crtChLabel');
  const skyCycleBtn = document.getElementById('skyCycleBtn');
  if (!canvas || !screen) return;

  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  let skyMode = 'auto';
  let phase = 0;
  const startTime = performance.now();

  const stars = Array.from({ length: 85 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.62,
    r: Math.random() * 1.15 + 0.3,
    twinkle: Math.random() * Math.PI * 2
  }));

  const clouds = [
    { x: 0.14, y: 0.24, rx: 140, ry: 22, speed: 0.000008 },
    { x: 0.62, y: 0.18, rx: 190, ry: 26, speed: 0.000006 },
    { x: 0.84, y: 0.34, rx: 120, ry: 18, speed: 0.000010 }
  ];

  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpColor(c1, c2, t) {
    return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width;
    H = rect.height;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function renderScene(now) {
    const elapsed = Math.max(0, now - startTime);

    if (skyMode === 'auto') {
      const activeMs = Math.max(0, elapsed - 4000);
      phase = (1 - Math.cos(activeMs * 0.00018)) * 0.5;
    } else if (skyMode === 'day') phase += (0 - phase) * 0.06;
    else if (skyMode === 'dusk') phase += (0.5 - phase) * 0.06;
    else if (skyMode === 'night') phase += (1 - phase) * 0.06;

    const dayZenith = [56, 114, 186], dayMid = [118, 168, 218], dayHoriz = [212, 226, 234];
    const duskZenith = [28, 42, 82], duskMid = [98, 78, 108], duskHoriz = [206, 146, 114];
    const nightZenith = [10, 14, 28], nightMid = [18, 25, 48], nightHoriz = [32, 42, 68];

    let cTop, cMid, cHoriz;
    if (phase < 0.5) {
      const k = phase * 2;
      cTop = lerpColor(dayZenith, duskZenith, k);
      cMid = lerpColor(dayMid, duskMid, k);
      cHoriz = lerpColor(dayHoriz, duskHoriz, k);
    } else {
      const k = (phase - 0.5) * 2;
      cTop = lerpColor(duskZenith, nightZenith, k);
      cMid = lerpColor(duskMid, nightMid, k);
      cHoriz = lerpColor(duskHoriz, nightHoriz, k);
    }

    const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.85);
    skyGrad.addColorStop(0, cTop);
    skyGrad.addColorStop(0.58, cMid);
    skyGrad.addColorStop(1, cHoriz);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    const sunGlowAlpha = Math.max(0, 1 - phase * 1.45) * 0.32;
    if (sunGlowAlpha > 0.01) {
      const sunX = W * 0.16;
      const sunY = lerp(H * 0.36, H * 0.72, phase * 1.4);
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, W * 0.45);
      sunGrad.addColorStop(0, `rgba(255, 240, 205, ${sunGlowAlpha.toFixed(3)})`);
      sunGrad.addColorStop(1, 'rgba(255, 240, 205, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, W, H);
    }

    const cloudAlpha = Math.max(0, 1 - phase * 1.3) * 0.22;
    if (cloudAlpha > 0.01) {
      ctx.save();
      for (const c of clouds) {
        const cx = ((c.x + elapsed * c.speed) % 1.25 - 0.12) * W;
        const cy = c.y * H;
        const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, c.rx);
        cg.addColorStop(0, `rgba(255, 252, 246, ${cloudAlpha.toFixed(3)})`);
        cg.addColorStop(1, 'rgba(255, 252, 246, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, c.rx, c.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const starAlpha = Math.max(0, (phase - 0.44) / 0.56);
    if (starAlpha > 0.01) {
      for (const s of stars) {
        const tw = 0.55 + 0.45 * Math.sin(now * 0.0018 + s.twinkle);
        ctx.fillStyle = `rgba(245,248,255,${(starAlpha * tw * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `rgba(255,255,255,${(starAlpha * 0.94).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(W * 0.5 - 108, H * 0.52, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    const farTop = phase < 0.5
      ? lerpColor([104, 134, 148], [66, 68, 86], phase * 2)
      : lerpColor([66, 68, 86], [22, 27, 42], (phase - 0.5) * 2);
    const farBot = phase < 0.5
      ? lerpColor([78, 108, 112], [44, 48, 60], phase * 2)
      : lerpColor([44, 48, 60], [15, 19, 30], (phase - 0.5) * 2);
    const farGrad = ctx.createLinearGradient(0, H * 0.72, 0, H);
    farGrad.addColorStop(0, farTop);
    farGrad.addColorStop(1, farBot);
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 28) {
      const y = H * 0.77 + Math.sin(x * 0.0038 + 0.8) * 18 + Math.cos(x * 0.0085) * 7;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = farGrad;
    ctx.fill();

    const hillLeft = phase < 0.5
      ? lerpColor([112, 136, 76], [92, 78, 52], phase * 2)
      : lerpColor([92, 78, 52], [24, 30, 26], (phase - 0.5) * 2);
    const hillRight = phase < 0.5
      ? lerpColor([58, 76, 46], [36, 36, 32], phase * 2)
      : lerpColor([36, 36, 32], [11, 14, 15], (phase - 0.5) * 2);
    const hillGrad = ctx.createLinearGradient(0, H * 0.78, W, H);
    hillGrad.addColorStop(0, hillLeft);
    hillGrad.addColorStop(0.55, hillRight);
    hillGrad.addColorStop(1, hillRight);

    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) {
      const nx = (x / W - 0.5) * 2;
      const y = H * 0.825 + nx * nx * H * 0.115;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = hillGrad;
    ctx.fill();

    const shGrad = ctx.createRadialGradient(W * 0.5 + 16, H * 0.855, 8, W * 0.5 + 16, H * 0.855, 135);
    shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
    shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(W * 0.5 + 16, H * 0.855, 135, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    if (mac) {
      const bri = lerp(1.0, 0.58, phase);
      mac.style.filter = `brightness(${bri.toFixed(2)})`;
    }

    requestAnimationFrame(renderScene);
  }

  const skyModes = ['auto', 'day', 'dusk', 'night'];
  let skyIdx = 0;
  skyCycleBtn?.addEventListener('click', () => {
    skyIdx = (skyIdx + 1) % skyModes.length;
    skyMode = skyModes[skyIdx];
    skyCycleBtn.textContent = skyMode;
  });

  const states = [
    {
      label: 'COLOR BARS',
      on: true,
      html: `<div class="crt-bars"><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>`
    },
    {
      label: 'NO SIGNAL',
      on: true,
      html: `<div class="crt-static"></div>`
    },
    {
      label: 'STANDBY',
      on: false,
      html: `<div class="w-full h-full bg-[#07080a]"></div>`
    }
  ];

  let stIdx = 0;
  function applyState() {
    const s = states[stIdx];
    screen.innerHTML = s.html;
    if (chLabel) chLabel.textContent = s.label;
    if (led) led.classList.toggle('is-off', !s.on);
  }

  mac?.addEventListener('click', () => {
    stIdx = (stIdx + 1) % states.length;
    applyState();
  });
  mac?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      stIdx = (stIdx + 1) % states.length;
      applyState();
    }
  });

  applyState();
  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(renderScene);
})();
