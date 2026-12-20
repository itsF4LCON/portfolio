(() => {
  const canvas = document.getElementById('inkCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let animId = null;

  const STROKES = [
    [
      [36, 36, 0.70], [29, 68, 0.85], [22, 100, 0.92]
    ],

    [
      [26, 44, 0.58], [52, 33, 0.80], [65, 48, 0.86], [48, 68, 0.78], [30, 72, 0.66],
      [54, 98, 0.90], [70, 90, 0.44],

      [94, 69, 0.68], [78, 65, 0.78], [67, 84, 0.88], [78, 101, 0.92], [95, 73, 0.62], [93, 99, 0.86], [112, 90, 0.46],

      [123, 67, 0.76], [118, 99, 0.88], [125, 76, 0.55], [142, 66, 0.78], [144, 99, 0.90], [164, 91, 0.42]
    ],

    [

      [214, 71, 0.62], [196, 63, 0.82], [180, 82, 0.92], [190, 100, 0.90], [212, 74, 0.66],
      [194, 134, 0.95], [176, 148, 1.05], [186, 128, 0.72], [220, 92, 0.44],

      [242, 77, 0.65], [244, 65, 0.78], [229, 67, 0.84], [223, 86, 0.90], [236, 100, 0.88], [256, 89, 0.46],

      [276, 77, 0.65], [278, 65, 0.78], [263, 67, 0.84], [257, 86, 0.90], [270, 100, 0.88], [289, 89, 0.46],

      [299, 67, 0.74], [307, 72, 0.65], [317, 67, 0.60], [312, 99, 0.86], [332, 87, 0.45],

      [356, 30, 0.72], [342, 97, 0.92], [364, 90, 0.46],

      [380, 67, 0.76], [390, 87, 0.92], [376, 101, 0.90], [364, 94, 0.68], [404, 86, 0.85]
    ],

    [
      [330, 56, 0.35], [354, 52, 0.62], [376, 47, 0.25]
    ]
  ];

  function catmullRom3(pts, samplesPerSeg = 18) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let s = 0; s < samplesPerSeg; s++) {
        const t = s / samplesPerSeg, t2 = t * t, t3 = t2 * t;
        const interp = (idx) => 0.5 * (
          (2 * p1[idx]) +
          (-p0[idx] + p2[idx]) * t +
          (2 * p0[idx] - 5 * p1[idx] + 4 * p2[idx] - p3[idx]) * t2 +
          (-p0[idx] + 3 * p1[idx] - 3 * p2[idx] + p3[idx]) * t3
        );
        out.push([interp(0), interp(1), Math.max(0.12, interp(2))]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  const curves = STROKES.map(s => catmullRom3(s, 18));

  const dabBrush = (() => {
    const size = 64;
    const half = size * 0.5;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const bctx = off.getContext('2d');
    const g = bctx.createRadialGradient(half, half, half * 0.15, half, half, half);
    g.addColorStop(0, 'rgba(22, 22, 21, 1)');
    g.addColorStop(0.55, 'rgba(28, 28, 26, 0.65)');
    g.addColorStop(1, 'rgba(28, 28, 26, 0)');
    bctx.fillStyle = g;
    bctx.fillRect(0, 0, size, size);
    return off;
  })();

  function stampInkDab(x, y, radius, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(dabBrush, x - radius, y - radius, radius * 2, radius * 2);
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: rect.width, h: rect.height };
  }

  function playCalligraphy() {
    if (animId) cancelAnimationFrame(animId);
    const { w, h } = resize();
    ctx.clearRect(0, 0, w, h);

    const isMobile = w < 768;
    const slot = document.getElementById('mobileInkSlot');
    const parentRect = canvas.parentElement.getBoundingClientRect();
    const mobileY = slot ? (slot.getBoundingClientRect().top - parentRect.top + slot.offsetHeight * 0.62) : 210;
    const scale = isMobile ? Math.min((w - 44) / 410, 0.84) : Math.min(w * 0.56 / 420, 1.48);
    const originX = isMobile ? Math.max(18, (w - 395 * scale) * 0.48) : w * 0.11;
    const originY = isMobile ? mobileY : h * 0.63;
    const angle = isMobile ? -0.15 : -0.32;
    const cosA = Math.cos(angle), sinA = Math.sin(angle);

    const toCanvas = (pt) => {
      const sx = pt[0] * scale;
      const sy = (pt[1] - 88) * scale;
      return [
        originX + sx * cosA - sy * sinA,
        originY + sx * sinA + sy * cosA,
        pt[2]
      ];
    };

    const dabs = [];
    for (const c of curves) {
      const strokeDabs = [];
      for (let i = 1; i < c.length; i++) {
        const a = toCanvas(c[i - 1]);
        const b = toCanvas(c[i]);
        const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const steps = Math.max(1, Math.ceil(dist / 1.4));
        for (let k = 0; k < steps; k++) {
          const f = k / steps;
          const x = a[0] + (b[0] - a[0]) * f;
          const y = a[1] + (b[1] - a[1]) * f;
          const p = a[2] + (b[2] - a[2]) * f;
          strokeDabs.push([x, y, p]);
        }
      }
      dabs.push(strokeDabs);
    }

    let sIdx = 0;
    let dIdx = 0;
    let pauseFrames = 0;

    function tick() {
      if (sIdx >= dabs.length) { animId = null; return; }
      if (pauseFrames > 0) { pauseFrames--; animId = requestAnimationFrame(tick); return; }

      const list = dabs[sIdx];

      const batch = 11;
      for (let n = 0; n < batch; n++) {
        if (dIdx >= list.length) {
          sIdx++;
          dIdx = 0;
          pauseFrames = 7;
          break;
        }
        const [x, y, p] = list[dIdx];

        const jx = Math.sin(dIdx * 1.7 + sIdx) * 0.45;
        const jy = Math.cos(dIdx * 2.3 + sIdx) * 0.45;
        const r = Math.max(1.8, (1.6 + p * 8.4) * Math.min(1.2, scale));
        const alpha = 0.12 + p * 0.20;
        stampInkDab(x + jx, y + jy, r, alpha);
        dIdx++;
      }
      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(tick);
    }

    animId = requestAnimationFrame(tick);
  }

  document.getElementById('replayInkBtn')?.addEventListener('click', playCalligraphy);
  let resizeTimer = null;
  let lastWidth = canvas.parentElement.getBoundingClientRect().width;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const w = canvas.parentElement.getBoundingClientRect().width;
      if (Math.abs(w - lastWidth) > 1) {
        lastWidth = w;
        playCalligraphy();
      }
    }, 150);
  });
  setTimeout(playCalligraphy, 240);
})();

(() => {
  const btn = document.getElementById('pokeToggle');
  const img = document.getElementById('pokeImg');
  const label = document.getElementById('pokeLabel');
  if (!btn || !img || !label) return;
  const mons = [
    { name: 'NOTE-002 — #560 Scrafty', src: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/560.png', alt: 'Scrafty Gen V sprite' },
    { name: 'NOTE-002 — #644 Zekrom', src: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/644.png', alt: 'Zekrom Gen V sprite' }
  ];
  let idx = 0;
  btn.addEventListener('click', () => {
    idx = (idx + 1) % mons.length;
    img.src = mons[idx].src;
    img.alt = mons[idx].alt;
    label.textContent = mons[idx].name;
    btn.setAttribute('aria-label', `Switch Pokémon sprite: currently ${idx === 0 ? 'Scrafty' : 'Zekrom'}`);
  });
})();

(() => {
  const btn = document.getElementById('adFlyBtn');
  const card = btn?.closest('.court-board--ad');
  if (!btn || !card) return;
  let launched = false;
  btn.addEventListener('click', () => {
    if (launched) return;
    launched = true;
    card.classList.add('is-fold-1');
    setTimeout(() => card.classList.add('is-fold-2'), 140);
    setTimeout(() => card.classList.add('is-flying'), 280);
    setTimeout(() => {
      window.location.href = 'https://perbal-belibaste.com';
    }, 680);
  });
  window.addEventListener('pageshow', () => {
    launched = false;
    card.classList.remove('is-fold-1', 'is-fold-2', 'is-flying');
  });
})();

(() => {
  const btn = document.getElementById('albumVinylBtn');
  const card = btn?.closest('.court-board--album');
  if (!btn || !card) return;
  let launched = false;
  btn.addEventListener('click', () => {
    if (launched) return;
    launched = true;
    card.classList.add('is-vinyl-1');
    setTimeout(() => card.classList.add('is-vinyl-2'), 160);
    setTimeout(() => card.classList.add('is-vinyl-out'), 580);
    setTimeout(() => {
      window.location.href = 'https://soundcloud.com/jannescambier/sets/im-the-fish-in-a-tank?si=24086c8694944bd9a12dbf5bd7b82cb8&utm_source=clipboard&utm_medium=text&utm_campaign=social_sharing';
    }, 900);
  });
  window.addEventListener('pageshow', () => {
    launched = false;
    card.classList.remove('is-vinyl-1', 'is-vinyl-2', 'is-vinyl-out');
  });
})();
