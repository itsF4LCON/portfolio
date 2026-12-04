(() => {
  const W = 152;
  const H = 92;

  function drawLinePx(ctx, x0, y0, x1, y1, color) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    ctx.fillStyle = color;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      if (x0 >= 0 && x0 < W && y0 >= 0 && y0 < H) {
        ctx.fillRect(x0, y0, 1, 1);
      }
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  function fillPolyPx(ctx, pts, color) {
    let minY = H;
    let maxY = 0;
    const n = pts.length;
    const vx = new Array(n);
    const vy = new Array(n);
    for (let i = 0; i < n; i++) {
      vx[i] = Math.round(pts[i][0]);
      vy[i] = Math.round(pts[i][1]);
      if (vy[i] < minY) minY = vy[i];
      if (vy[i] > maxY) maxY = vy[i];
    }
    minY = Math.max(0, minY);
    maxY = Math.min(H - 1, maxY);
    ctx.fillStyle = color;

    const nodes = [];
    for (let y = minY; y <= maxY; y++) {
      nodes.length = 0;
      let j = n - 1;
      for (let i = 0; i < n; i++) {
        if ((vy[i] < y && vy[j] >= y) || (vy[j] < y && vy[i] >= y)) {
          nodes.push(vx[i] + ((y - vy[i]) / (vy[j] - vy[i])) * (vx[j] - vx[i]));
        }
        j = i;
      }
      nodes.sort((a, b) => a - b);
      for (let i = 0; i < nodes.length - 1; i += 2) {
        const x0 = Math.max(0, Math.round(nodes[i]));
        const x1 = Math.min(W - 1, Math.round(nodes[i + 1]));
        if (x1 >= x0) ctx.fillRect(x0, y, x1 - x0 + 1, 1);
      }
    }
  }

  // Detailed F-16AM Fighting Falcon 3D mesh (+X nose, +Y right wing, +Z up)
  function buildF16Mesh() {
    const faces = [];

    function quad(a, b, c, d, color, edge = '#1b2027') {
      faces.push({ pts: [a, b, c, d], color, edge });
    }
    function tri(a, b, c, color, edge = '#1b2027') {
      faces.push({ pts: [a, b, c], color, edge });
    }
    function mirror(p) {
      return [p[0], -p[1], p[2]];
    }
    function symQuad(a, b, c, d, color, edge = '#1b2027') {
      quad(a, b, c, d, color, edge);
      quad(mirror(a), mirror(d), mirror(c), mirror(b), color, edge);
    }
    function symTri(a, b, c, color, edge = '#1b2027') {
      tri(a, b, c, color, edge);
      tri(mirror(a), mirror(c), mirror(b), color, edge);
    }

    // Two-tone tactical gunship gray palette matching the photo
    const RADOME = '#646d78';
    const SPINE_DARK = '#4d5661';
    const FUSE_MID = '#77818e';
    const FUSE_LIGHT = '#98a2ae';
    const UNDERBELLY = '#626c78';
    const CANOPY_DARK = '#252a30';
    const CANOPY_GLINT = '#7c765a'; // subtle gold-tinted F-16 canopy reflection
    const INTAKE_DARK = '#161a20';
    const WING_TOP = '#87919d';
    const WING_TRIM = '#6d7784';
    const TAIL_DARK = '#434c57';
    const NOZZLE = '#24282f';
    const STORE_TANK = '#535c67';
    const MISSILE = '#d8dce0';

    // 1. Sleek pointed radome nose cone (x: 4.95 -> 3.20)
    const tip = [4.95, 0, -0.05];
    const r0 = [3.20, 0, 0.25];
    const r1 = [3.20, 0.25, 0.04];
    const r2 = [3.20, 0.19, -0.18];
    const r3 = [3.20, 0, -0.24];
    symTri(tip, r1, r0, RADOME);
    symTri(tip, r2, r1, FUSE_LIGHT);
    symTri(tip, r3, r2, UNDERBELLY);

    // 2. Forward fuselage + cockpit sides (x: 3.20 -> 1.25)
    const f0 = [1.25, 0, 0.36];
    const f1 = [1.25, 0.42, 0.10];
    const f2 = [1.25, 0.34, -0.24];
    const f3 = [1.25, 0, -0.32];
    symQuad(r0, r1, f1, f0, FUSE_LIGHT);
    symQuad(r1, r2, f2, f1, FUSE_MID);
    symQuad(r2, r3, f3, f2, UNDERBELLY);

    // 3. Mid fuselage / blended wing-body with darker upper gunship spine (x: 1.25 -> -1.95)
    const m0 = [-1.95, 0, 0.40];
    const m1 = [-1.95, 0.56, 0.10];
    const m2 = [-1.95, 0.40, -0.22];
    const m3 = [-1.95, 0, -0.28];
    symQuad(f0, f1, m1, m0, SPINE_DARK);
    symQuad(f1, f2, m2, m1, FUSE_MID);
    symQuad(f2, f3, m3, m2, UNDERBELLY);

    // 4. Aft fuselage + engine nozzle (x: -1.95 -> -3.55 -> -4.05)
    const a0 = [-3.55, 0, 0.26];
    const a1 = [-3.55, 0.30, 0.05];
    const a2 = [-3.55, 0.22, -0.17];
    const a3 = [-3.55, 0, -0.22];
    symQuad(m0, m1, a1, a0, SPINE_DARK);
    symQuad(m1, m2, a2, a1, FUSE_MID);
    symQuad(m2, m3, a3, a2, UNDERBELLY);

    const n0 = [-4.05, 0, 0.20];
    const n1 = [-4.05, 0.23, 0.03];
    const n2 = [-4.05, 0.16, -0.14];
    const n3 = [-4.05, 0, -0.18];
    symQuad(a0, a1, n1, n0, NOZZLE);
    symQuad(a1, a2, n2, n1, NOZZLE);
    symQuad(a2, a3, n3, n2, NOZZLE);
    quad(n0, n1, n2, n3, '#101317');
    quad(n0, mirror(n3), mirror(n2), mirror(n1), '#101317');

    // 5. Gold-tinted F-16 Bubble Canopy (frameless teardrop)
    const cFront = [2.95, 0, 0.26];
    const cPeakF = [2.05, 0, 0.72];
    const cPeakR = [1.10, 0, 0.64];
    const cRear = [0.25, 0, 0.38];
    const cSideF = [2.05, 0.25, 0.32];
    const cSideR = [1.10, 0.26, 0.34];
    symTri(cFront, cSideF, cPeakF, CANOPY_GLINT);
    symQuad(cPeakF, cSideF, cSideR, cPeakR, CANOPY_DARK);
    symTri(cPeakR, cSideR, cRear, CANOPY_DARK);

    // 6. Iconic F-16 Chin Air Intake
    const iF0 = [2.00, 0.24, -0.24];
    const iF1 = [2.00, 0.20, -0.56];
    const iF2 = [2.00, 0, -0.60];
    const iR0 = [-0.20, 0.28, -0.24];
    const iR1 = [-0.20, 0.22, -0.44];
    const iR2 = [-0.20, 0, -0.46];
    quad(iF0, iF1, iF2, mirror(iF1), INTAKE_DARK);
    quad(iF0, mirror(iF1), mirror(iF0), [2.00, 0, -0.24], INTAKE_DARK);
    symQuad(iF0, iF1, iR1, iR0, FUSE_MID);
    symQuad(iF1, iF2, iR2, iR1, UNDERBELLY);

    // 7. Smooth Sweeping LERX (strakes) + Wide Cropped-Delta Main Wings
    const lerxF = [2.25, 0.32, 0.08];
    const lerxM = [0.85, 0.78, 0.06];
    const wRootF = [0.85, 0.44, 0.08];
    const wRootR = [-1.85, 0.56, 0.04];
    const wTipF = [-1.25, 3.25, -0.02];
    const wTipR = [-2.10, 3.25, -0.02];

    // LERX strake triangles
    symTri(lerxF, lerxM, wRootF, SPINE_DARK);
    symTri(lerxF, wRootF, lerxM, UNDERBELLY);

    // Main wing top & bottom
    symQuad(lerxM, wTipF, wTipR, wRootR, WING_TOP);
    symQuad(lerxM, wRootR, wTipR, wTipF, WING_TRIM);

    // 8. Underwing Ordnance Loadout (just like the photo!)
    // Wingtip AIM-120 / AIM-9 missiles (y = ±3.34)
    const mTipF = [-0.45, 3.34, -0.02];
    const mTipR = [-2.35, 3.34, -0.02];
    const mTipTF = [-0.45, 3.34, 0.09];
    const mTipTR = [-2.35, 3.34, 0.09];
    symQuad(mTipF, mTipTF, mTipTR, mTipR, MISSILE, '#343b44');

    // Outer underwing missiles (y = ±2.42)
    const mOutF = [-0.65, 2.42, -0.22];
    const mOutR = [-2.15, 2.42, -0.22];
    const mOutTF = [-0.65, 2.42, -0.10];
    const mOutTR = [-2.15, 2.42, -0.10];
    symQuad(mOutF, mOutTF, mOutTR, mOutR, MISSILE, '#2b313a');

    // Large sleek underwing drop fuel tanks (y = ±1.42)
    const tkNose = [0.55, 1.42, -0.34];
    const tkMidT = [-0.75, 1.42, -0.18];
    const tkMidB = [-0.75, 1.42, -0.50];
    const tkTail = [-2.20, 1.42, -0.32];
    symTri(tkNose, tkMidT, tkMidB, STORE_TANK);
    symTri(tkMidT, tkTail, tkMidB, STORE_TANK);

    // 9. Swept Horizontal Stabilators (slight downward anhedral)
    const sRootF = [-2.25, 0.40, 0.00];
    const sRootR = [-3.45, 0.30, -0.02];
    const sTipF = [-3.15, 1.85, -0.16];
    const sTipR = [-3.65, 1.85, -0.16];
    symQuad(sRootF, sTipF, sTipR, sRootR, WING_TOP);
    symQuad(sRootF, sRootR, sTipR, sTipF, WING_TRIM);

    // 10. Tall Narrow Swept Single Vertical Tail Fin + Dorsal Spine Fairing
    const tRootF = [-0.85, 0, 0.40];
    const tRootR = [-3.45, 0, 0.26];
    const tTipF = [-2.85, 0, 2.25];
    const tTipR = [-3.58, 0, 2.25];
    quad(tRootF, tTipF, tTipR, tRootR, TAIL_DARK);
    quad(tRootF, tRootR, tTipR, tTipF, SPINE_DARK);

    // Twin aft ventral fins
    const vF = [-2.15, 0.20, -0.22];
    const vR = [-3.15, 0.18, -0.18];
    const vBF = [-2.40, 0.34, -0.56];
    const vBR = [-3.20, 0.32, -0.52];
    symQuad(vF, vBF, vBR, vR, UNDERBELLY);
    symQuad(vF, vR, vBR, vBF, UNDERBELLY);

    return faces;
  }

  // Build crisp pixel-art scattered cumulus clouds for the sky backdrop
  function makeClouds() {
    const clouds = [];
    for (let i = 0; i < 34; i++) {
      clouds.push({
        x: (i * 29 + (i * i * 7) % 19) % (W + 30) - 15,
        y: (i * 17 + (i * 13) % 11) % (H + 16) - 8,
        w: 7 + (i % 5) * 4,
        h: 3 + (i % 3) * 2,
        spd: 3.5 + (i % 4) * 1.4
      });
    }
    return clouds;
  }

  function initF16() {
    const canvas = document.getElementById('f16Canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const modeBtn = document.getElementById('f16ModeBtn');
    const statusEl = document.getElementById('f16Status');

    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;

    const mesh = buildF16Mesh();
    const clouds = makeClouds();

    // Start in the iconic banking nose-down-left hero angle from the reference photo!
    let yaw = -2.35;
    let pitch = 0.42;
    let roll = -0.34;
    let autoCruise = true;
    let wireframe = false;
    let burner = 0;

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let movedDist = 0;

    canvas.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      dragging = true;
      autoCruise = false;
      movedDist = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture?.(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      movedDist += Math.hypot(dx, dy);
      yaw += dx * 0.015;
      pitch = Math.max(-1.15, Math.min(1.25, pitch + dy * 0.012));
      lastX = e.clientX;
      lastY = e.clientY;
    });

    function endOrbit(e) {
      if (!dragging) return;
      dragging = false;
      try { canvas.releasePointerCapture?.(e.pointerId); } catch (_) {}
      if (movedDist < 6) {
        burner = 1.0;
        if (statusEl) statusEl.textContent = 'MACH 2.0 · AB';
      }
      setTimeout(() => { if (!dragging) autoCruise = true; }, 2200);
    }

    canvas.addEventListener('pointerup', endOrbit);
    canvas.addEventListener('pointercancel', endOrbit);

    if (modeBtn) {
      modeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        wireframe = !wireframe;
        modeBtn.textContent = wireframe ? 'SKY' : 'WIRE';
      });
    }

    function rotatePt(p, cy, sy, cp, sp, cr, sr) {
      const x = p[0];
      const y = p[1] * cr - p[2] * sr;
      const z = p[1] * sr + p[2] * cr;
      const x1 = x * cy - y * sy;
      const y1 = x * sy + y * cy;
      const x2 = x1 * cp + z * sp;
      const z2 = -x1 * sp + z * cp;
      return [x2, y1, z2];
    }

    function project(p) {
      const fov = 148;
      const dist = 11.2;
      const depth = dist - p[0] * 0.42 + p[1] * 0.08;
      const scale = fov / Math.max(2.6, depth);
      return [
        W * 0.50 + p[1] * scale * 0.92 + p[0] * scale * 0.34,
        H * 0.54 - p[2] * scale + p[0] * scale * 0.12,
        depth
      ];
    }

    const light = [0.35, -0.45, 0.82];

    function shadeQuantized(hex, factor) {
      const band = Math.round(factor * 5) / 5;
      const n = parseInt(hex.slice(1), 16);
      const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * band)));
      const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * band)));
      const b = Math.min(255, Math.max(0, Math.round((n & 255) * band)));
      return `rgb(${r},${g},${b})`;
    }

    function drawPixelSky(dt) {
      // Crisp banded tactical blue sky gradient
      const bands = ['#4b6d96', '#5679a3', '#6285af', '#6e90b8', '#7b9bc0'];
      const bandH = Math.ceil(H / bands.length);
      for (let i = 0; i < bands.length; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(0, i * bandH, W, bandH);
      }

      // Drifting scattered pixel clouds (streaming up-right opposite the jet's nose!)
      const boost = 1 + burner * 2.4;
      for (const c of clouds) {
        c.x += c.spd * boost * dt;
        c.y -= c.spd * 0.55 * boost * dt;
        if (c.x > W + 16) c.x = -20;
        if (c.y < -12) c.y = H + 8;

        const cx = Math.round(c.x);
        const cy = Math.round(c.y);
        ctx.fillStyle = '#a8bdd4';
        ctx.fillRect(cx - 1, cy + 1, c.w + 2, c.h);
        ctx.fillStyle = '#dde7f0';
        ctx.fillRect(cx, cy, c.w, c.h);
        ctx.fillStyle = '#f3f7fb';
        ctx.fillRect(cx + 1, cy, Math.max(2, c.w - 3), Math.max(1, c.h - 1));
      }
    }

    let lastT = performance.now();
    let rafId = null;

    function frame(now) {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;

      if (autoCruise) {
        // Gentle banking patrol around the hero angle (or slowly orbits)
        yaw = -2.35 + Math.sin(now * 0.00055) * 0.32;
        roll = -0.34 + Math.sin(now * 0.00095) * 0.14;
        pitch = 0.42 + Math.cos(now * 0.0007) * 0.06;
      }
      if (burner > 0) {
        burner = Math.max(0, burner - dt * 0.55);
        if (burner === 0 && statusEl) statusEl.textContent = 'F-16AM · BE';
      }

      if (wireframe) {
        ctx.fillStyle = '#fbfaf7';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#e5e2d9';
        for (let gy = 10; gy < H; gy += 12) {
          for (let gx = 10; gx < W; gx += 12) {
            ctx.fillRect(gx, gy, 1, 1);
          }
        }
      } else {
        drawPixelSky(dt);
      }

      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const cr = Math.cos(roll), sr = Math.sin(roll);

      // Subtle LERX / wingtip contrail streaks in sky mode
      if (!wireframe) {
        const wL0 = project(rotatePt([-2.1, -3.25, -0.02], cy, sy, cp, sp, cr, sr));
        const wL1 = project(rotatePt([-5.2, -3.25, -0.02], cy, sy, cp, sp, cr, sr));
        const wR0 = project(rotatePt([-2.1, 3.25, -0.02], cy, sy, cp, sp, cr, sr));
        const wR1 = project(rotatePt([-5.2, 3.25, -0.02], cy, sy, cp, sp, cr, sr));
        drawLinePx(ctx, wL0[0], wL0[1], wL1[0], wL1[1], 'rgba(240, 246, 252, 0.32)');
        drawLinePx(ctx, wR0[0], wR0[1], wR1[0], wR1[1], 'rgba(240, 246, 252, 0.32)');
      }

      const renderList = [];
      for (const f of mesh) {
        const rotPts = f.pts.map((p) => rotatePt(p, cy, sy, cp, sp, cr, sr));
        const u = [rotPts[1][0] - rotPts[0][0], rotPts[1][1] - rotPts[0][1], rotPts[1][2] - rotPts[0][2]];
        const v = [rotPts[2][0] - rotPts[0][0], rotPts[2][1] - rotPts[0][1], rotPts[2][2] - rotPts[0][2]];
        const nx = u[1] * v[2] - u[2] * v[1];
        const ny = u[2] * v[0] - u[0] * v[2];
        const nz = u[0] * v[1] - u[1] * v[0];
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const dot = Math.abs((nx * light[0] + ny * light[1] + nz * light[2]) / nLen);

        const projPts = rotPts.map(project);
        const avgDepth = projPts.reduce((acc, p) => acc + p[2], 0) / projPts.length;

        renderList.push({
          projPts,
          avgDepth,
          fill: shadeQuantized(f.color, 0.68 + dot * 0.52),
          edge: f.edge
        });
      }

      // Afterburner flame plume behind exhaust nozzle
      if (burner > 0.02) {
        const flicker = Math.sin(now * 0.07) > 0 ? 0.2 : -0.15;
        const flameLen = 0.8 + burner * 1.9 + flicker;
        const nBase = rotatePt([-4.08, 0, 0.01], cy, sy, cp, sp, cr, sr);
        const nTip = rotatePt([-4.08 - flameLen, 0, 0.01], cy, sy, cp, sp, cr, sr);
        const nTop = rotatePt([-4.10, 0, 0.16 + burner * 0.06], cy, sy, cp, sp, cr, sr);
        const nBot = rotatePt([-4.10, 0, -0.14 - burner * 0.06], cy, sy, cp, sp, cr, sr);
        const pTip = project(nTip);
        const pTop = project(nTop);
        const pBot = project(nBot);
        const pBase = project(nBase);
        renderList.push({
          projPts: [pTop, pTip, pBot],
          avgDepth: (pBase[2] + pTip[2]) * 0.5,
          fill: '#f97316',
          edge: '#fde047',
          isFlame: true
        });
      }

      renderList.sort((a, b) => b.avgDepth - a.avgDepth);

      for (const item of renderList) {
        const pts = item.projPts;
        if (wireframe && !item.isFlame) {
          fillPolyPx(ctx, pts, '#fbfaf7');
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            drawLinePx(ctx, a[0], a[1], b[0], b[1], '#141413');
          }
        } else {
          fillPolyPx(ctx, pts, item.fill);
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            drawLinePx(ctx, a[0], a[1], b[0], b[1], item.edge);
          }
        }
      }

      // Needle pitot probe extending from radome tip
      const pNose0 = project(rotatePt([4.95, 0, -0.05], cy, sy, cp, sp, cr, sr));
      const pNose1 = project(rotatePt([5.45, 0, -0.06], cy, sy, cp, sp, cr, sr));
      drawLinePx(ctx, pNose0[0], pNose0[1], pNose1[0], pNose1[1], wireframe ? '#141413' : '#242a32');

      rafId = requestAnimationFrame(frame);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!rafId) {
        lastT = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    });

    rafId = requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initF16);
  } else {
    initF16();
  }
})();
