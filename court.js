(() => {
  const W = 192;
  const H = 166;
  const PAPER_BG = '#fbfaf7';

  // Exact 2:1 isometric projection
  // u: 0 (upper-right baseline / hoop) -> 1 (lower-left half-court)
  // v: 0 (upper-left sideline) -> 1 (lower-right sideline)
  const CX = 96;
  const TOP_Y = 56;
  const HALF_W = 68;
  const HALF_H = 34;

  function iso(u, v, z = 0) {
    return {
      x: CX + (v - u) * HALF_W,
      y: TOP_Y + (v + u) * HALF_H - z
    };
  }

  function screenToUV(px, py) {
    const dx = (px - CX) / HALF_W;
    const dy = (py - TOP_Y) / HALF_H;
    return {
      u: (dy - dx) * 0.5,
      v: (dy + dx) * 0.5
    };
  }

  function hash2(x, y) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function putPx(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x | 0, y | 0, 1, 1);
  }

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
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  function drawIsoLine(ctx, u0, v0, u1, v1, color) {
    const a = iso(u0, v0);
    const b = iso(u1, v1);
    drawLinePx(ctx, a.x, a.y, b.x, b.y, color);
  }

  function drawIsoArc(ctx, cu, cv, r, aStart, aEnd, color, clipFn) {
    const steps = 110;
    ctx.fillStyle = color;
    for (let i = 0; i <= steps; i++) {
      const a = aStart + (aEnd - aStart) * (i / steps);
      const u = cu + Math.cos(a) * r;
      const v = cv + Math.sin(a) * r;
      if (clipFn && !clipFn(u, v)) continue;
      const p = iso(u, v);
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
  }

  function hexToU32(hex) {
    const buf = new ArrayBuffer(4);
    const u8 = new Uint8ClampedArray(buf);
    u8[0] = parseInt(hex.slice(1, 3), 16);
    u8[1] = parseInt(hex.slice(3, 5), 16);
    u8[2] = parseInt(hex.slice(5, 7), 16);
    u8[3] = 255;
    return new Uint32Array(buf)[0];
  }

  function buildCourtBackground() {
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const ctx = off.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const grassPad = 0.14;
    const paperU32 = hexToU32(PAPER_BG);
    const grassNearU32 = hexToU32('#36591f');
    const grassColors = ['#4d7b2c', '#5b8c35', '#3f6924', '#6b9c40', '#467228'].map(hexToU32);
    const asphaltColors = ['#4e5156', '#565a60', '#474a4f', '#5d6168', '#52555b'].map(hexToU32);
    const keyColors = ['#3b6389', '#426d96', '#35597b', '#47749f'].map(hexToU32);

    const img = ctx.createImageData(W, H);
    const pixels = new Uint32Array(img.data.buffer);
    pixels.fill(paperU32);

    const invHalfW = 1 / HALF_W;
    const invHalfH = 1 / HALF_H;

    // 1. Textured diamond ground (grass border + asphalt court + blue key)
    for (let y = 0; y < H; y++) {
      const dy = (y - TOP_Y) * invHalfH;
      const rowOffset = y * W;
      const yHalf = y >> 1;
      for (let x = 0; x < W; x++) {
        const dx = (x - CX) * invHalfW;
        const u = (dy - dx) * 0.5;
        const v = (dy + dx) * 0.5;

        if (u < -0.16 || u > 1.16 || v < -0.16 || v > 1.16) continue;

        const h = hash2(x, y);
        const edgeJitter = (h - 0.5) * 0.025;
        const gMin = -grassPad + edgeJitter;
        const gMax = 1 + grassPad + edgeJitter;

        if (u >= gMin && u <= gMax && v >= gMin && v <= gMax) {
          let color;
          if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
            if (u <= 0.46 && v >= 0.30 && v <= 0.70) {
              color = keyColors[(h * keyColors.length) | 0];
            } else {
              const scuff = hash2(x >> 1, yHalf);
              color = asphaltColors[scuff > 0.86 ? 3 : ((h * asphaltColors.length) | 0)];
            }
          } else {
            const nearCourt = u > -0.03 && u < 1.03 && v > -0.03 && v < 1.03;
            color = (nearCourt && h < 0.45)
              ? grassNearU32
              : grassColors[(h * grassColors.length) | 0];
          }
          pixels[rowOffset + x] = color;
        }
      }
    }

    ctx.putImageData(img, 0, 0);

    // 2. Subtle isometric slab thickness on the two front-facing edges
    const slabH = 3;
    for (let t = 0; t <= 160; t++) {
      const f = t / 160;
      // Front-left edge: u = 1 + grassPad, v from -grassPad to 1 + grassPad
      const pl = iso(1 + grassPad, -grassPad + f * (1 + grassPad * 2));
      for (let dz = 1; dz <= slabH; dz++) {
        putPx(ctx, pl.x, pl.y + dz, dz === 1 ? '#365720' : '#29401a');
      }
      // Front-right edge: v = 1 + grassPad, u from -grassPad to 1 + grassPad
      const pr = iso(-grassPad + f * (1 + grassPad * 2), 1 + grassPad);
      for (let dz = 1; dz <= slabH; dz++) {
        putPx(ctx, pr.x, pr.y + dz, dz === 1 ? '#2f4c1c' : '#213414');
      }
    }

    // 3. Crisp white painted court lines
    const line = '#e5e7e9';
    const lineSoft = '#cfd3d8';

    // Outer boundary
    drawIsoLine(ctx, 0.02, 0.03, 0.02, 0.97, line);
    drawIsoLine(ctx, 0.98, 0.03, 0.98, 0.97, line);
    drawIsoLine(ctx, 0.02, 0.03, 0.98, 0.03, line);
    drawIsoLine(ctx, 0.02, 0.97, 0.98, 0.97, line);

    // Blue key outline
    drawIsoLine(ctx, 0.02, 0.30, 0.46, 0.30, line);
    drawIsoLine(ctx, 0.02, 0.70, 0.46, 0.70, line);
    drawIsoLine(ctx, 0.46, 0.30, 0.46, 0.70, line);

    // Lane hash ticks
    [0.14, 0.24, 0.34].forEach((hu) => {
      drawIsoLine(ctx, hu, 0.27, hu, 0.30, lineSoft);
      drawIsoLine(ctx, hu, 0.70, hu, 0.73, lineSoft);
    });

    // Free-throw circle
    drawIsoArc(ctx, 0.46, 0.50, 0.20, -Math.PI * 0.5, Math.PI * 0.5, line);
    // Dashed inner half of free-throw circle
    for (let s = 0; s < 7; s += 2) {
      const a0 = Math.PI * 0.5 + (s / 7) * Math.PI;
      const a1 = Math.PI * 0.5 + ((s + 1) / 7) * Math.PI;
      drawIsoArc(ctx, 0.46, 0.50, 0.20, a0, a1, lineSoft);
    }

    // Three-point arc + corner straightaways
    drawIsoLine(ctx, 0.02, 0.11, 0.22, 0.11, line);
    drawIsoLine(ctx, 0.02, 0.89, 0.22, 0.89, line);
    drawIsoArc(
      ctx,
      0.08,
      0.50,
      0.64,
      -Math.PI * 0.44,
      Math.PI * 0.44,
      line,
      (u, v) => u >= 0.22 && u <= 0.96 && v >= 0.11 && v <= 0.89
    );

    // Half-court center circle arc (at u = 0.98)
    drawIsoArc(ctx, 0.98, 0.50, 0.18, Math.PI * 0.5, Math.PI * 1.5, line);

    // 4. Sideline wooden bench + cooler + dark gym bag (left of hoop along upper-right edge)
    drawBenchAndProps(ctx);

    return off;
  }

  function drawBenchAndProps(ctx) {
    // Bench sits along u = -0.055, v from 0.14 to 0.35
    const b0 = iso(-0.055, 0.14);
    const b1 = iso(-0.055, 0.35);

    // Shadow under bench
    for (let i = 0; i <= 18; i++) {
      const f = i / 18;
      const x = Math.round(b0.x + (b1.x - b0.x) * f);
      const y = Math.round(b0.y + (b1.y - b0.y) * f);
      ctx.fillStyle = 'rgba(18, 26, 16, 0.45)';
      ctx.fillRect(x, y + 1, 2, 2);
    }

    // Dark bag tucked under left/center of bench
    const bag = iso(-0.04, 0.22);
    ctx.fillStyle = '#25282e';
    ctx.fillRect(Math.round(bag.x) - 2, Math.round(bag.y) - 2, 5, 3);
    ctx.fillStyle = '#3a3f48';
    ctx.fillRect(Math.round(bag.x) - 1, Math.round(bag.y) - 2, 3, 1);

    // Bench legs
    const legA = iso(-0.055, 0.16);
    const legB = iso(-0.055, 0.33);
    ctx.fillStyle = '#4e3119';
    ctx.fillRect(Math.round(legA.x), Math.round(legA.y) - 4, 2, 5);
    ctx.fillRect(Math.round(legB.x), Math.round(legB.y) - 4, 2, 5);

    // Wooden seat planks (isometric slope)
    drawLinePx(ctx, b0.x, b0.y - 5, b1.x, b1.y - 5, '#b27a47');
    drawLinePx(ctx, b0.x, b0.y - 4, b1.x, b1.y - 4, '#925e32');
    drawLinePx(ctx, b0.x, b0.y - 3, b1.x, b1.y - 3, '#6b4220');

    // Blue cooler box next to bench (closer to hoop)
    const cool = iso(-0.045, 0.38);
    const cx = Math.round(cool.x);
    const cy = Math.round(cool.y);
    ctx.fillStyle = 'rgba(15, 20, 26, 0.35)';
    ctx.fillRect(cx - 2, cy, 7, 2);
    ctx.fillStyle = '#2a5a96';
    ctx.fillRect(cx - 2, cy - 4, 6, 4);
    ctx.fillStyle = '#3e78be';
    ctx.fillRect(cx - 2, cy - 4, 3, 4);
    ctx.fillStyle = '#e5e9ee';
    ctx.fillRect(cx - 2, cy - 5, 6, 1);
  }

  // Hoop position & rim coordinates
  const HOOP_U = -0.02;
  const HOOP_V = 0.50;
  const RIM_U = 0.065;
  const RIM_V = 0.50;
  const RIM_Z = 31;

  function drawHoopBack(ctx) {
    const base = iso(HOOP_U, HOOP_V, 0);
    const bx = Math.round(base.x);
    const by = Math.round(base.y);

    // Pole base shadow on court/grass
    ctx.fillStyle = 'rgba(15, 20, 26, 0.38)';
    ctx.fillRect(bx + 1, by, 7, 2);
    ctx.fillRect(bx + 5, by + 1, 5, 1);

    // Tall dark pole
    const poleTopY = by - 40;
    ctx.fillStyle = '#1f2227';
    ctx.fillRect(bx - 1, poleTopY, 3, 41);
    ctx.fillStyle = '#3c414a';
    ctx.fillRect(bx - 1, poleTopY, 1, 41);

    // Support arm from pole to backboard
    ctx.fillStyle = '#2a2d33';
    ctx.fillRect(bx - 4, poleTopY + 5, 4, 2);

    // Backboard (isometric parallelogram parallel to upper-right baseline: slope +1/2)
    // Centered around u = 0.02, v = 0.50, z = 36
    const bbCenter = iso(0.02, 0.50, 36);
    const bcx = Math.round(bbCenter.x);
    const bcy = Math.round(bbCenter.y);

    // Draw backboard column by column (dx from -7 to +7, dy = Math.round(dx * 0.5))
    for (let dx = -7; dx <= 7; dx++) {
      const yShift = Math.round(dx * 0.5);
      const x = bcx + dx;
      const yTop = bcy - 6 + yShift;
      const h = 12;

      // Dark backing thickness on right edge
      if (dx === 7) {
        ctx.fillStyle = '#5a5d62';
        ctx.fillRect(x + 1, yTop, 1, h);
      }

      // White board face
      ctx.fillStyle = '#f3f2ee';
      ctx.fillRect(x, yTop, 1, h);

      // Red outer border
      ctx.fillStyle = '#b9342a';
      ctx.fillRect(x, yTop, 1, 1);
      ctx.fillRect(x, yTop + h - 1, 1, 1);
      if (dx === -7 || dx === 7) {
        ctx.fillRect(x, yTop, 1, h);
      }

      // Red inner shooter's square (dx in -3..3, lower middle)
      if (dx >= -3 && dx <= 3) {
        ctx.fillStyle = '#b9342a';
        ctx.fillRect(x, yTop + 5, 1, 1);
        ctx.fillRect(x, yTop + 9, 1, 1);
        if (dx === -3 || dx === 3) {
          ctx.fillRect(x, yTop + 5, 1, 5);
        }
      }
    }
  }

  function drawRimAndNet(ctx, swishTimer, layer) {
    const rim = iso(RIM_U, RIM_V, RIM_Z);
    const rx = Math.round(rim.x);
    const ry = Math.round(rim.y);

    const sway = swishTimer > 0 ? Math.round(Math.sin(swishTimer * 24) * 1.2) : 0;

    if (layer === 'back') {
      // Rim bracket & back half of orange rim
      ctx.fillStyle = '#c84b18';
      ctx.fillRect(rx - 2, ry - 1, 5, 1);
      // Back net strands
      ctx.fillStyle = '#cfd3d6';
      ctx.fillRect(rx - 2, ry + 1, 1, 3);
      ctx.fillRect(rx + 2, ry + 1, 1, 3);
    } else {
      // Front half of orange rim
      ctx.fillStyle = '#e56524';
      ctx.fillRect(rx - 3, ry, 7, 1);
      ctx.fillStyle = '#f28243';
      ctx.fillRect(rx - 2, ry, 5, 1);

      // White woven pixel net
      ctx.fillStyle = '#eceee9';
      ctx.fillRect(rx - 2 + sway, ry + 1, 1, 2);
      ctx.fillRect(rx + sway, ry + 1, 1, 3);
      ctx.fillRect(rx + 2 + sway, ry + 1, 1, 2);
      ctx.fillStyle = '#d3d7db';
      ctx.fillRect(rx - 1 + sway, ry + 2, 1, 3);
      ctx.fillRect(rx + 1 + sway, ry + 2, 1, 3);
      ctx.fillStyle = '#eef0ec';
      ctx.fillRect(rx + sway, ry + 4, 1, 1);
    }
  }

  const PALETTES = [
    {
      name: 'RED',
      hair: '#241b16',
      skin: '#c98c63',
      shirt: '#c7342c',
      shirtDark: '#96221c',
      shorts: '#23252a',
      shoes: '#ecebe7'
    },
    {
      name: 'WHT',
      hair: '#35261c',
      skin: '#d9a079',
      shirt: '#efeee9',
      shirtDark: '#c8c7c0',
      shorts: '#3e4e47',
      shoes: '#e5e4df'
    },
    {
      name: 'YLW',
      hair: '#e4c96b',
      skin: '#e0ab82',
      shirt: '#e3b835',
      shirtDark: '#ba901e',
      shorts: '#32588c',
      shoes: '#35383e'
    }
  ];

  function drawPlayerShadow(ctx, p) {
    const base = iso(p.u, p.v, 0);
    const sx = Math.round(base.x);
    const sy = Math.round(base.y);
    const jumpShrink = p.jumpZ > 1 ? 1 : 0;

    // Elongated shadow stretching right / slightly lower-right like the reference video
    ctx.fillStyle = 'rgba(14, 19, 25, 0.34)';
    ctx.fillRect(sx - 1 + jumpShrink, sy, 5 - jumpShrink, 2);
    ctx.fillRect(sx + 3, sy + 1, 5, 2);
    ctx.fillRect(sx + 7, sy + 2, 4, 1);
  }

  function drawPlayer(ctx, p) {
    const pal = PALETTES[p.id];
    const pos = iso(p.u, p.v, p.jumpZ);
    const x = Math.round(pos.x);
    const y = Math.round(pos.y);

    const moving = p.speed > 0.015;
    const stride = moving ? Math.sin(p.walkPhase) : 0;
    const leftLegY = stride > 0.35 ? -1 : 0;
    const rightLegY = stride < -0.35 ? -1 : 0;
    const shooting = p.shootPose > 0;

    // Shoes
    ctx.fillStyle = pal.shoes;
    ctx.fillRect(x - 2, y - 1 + leftLegY, 2, 1);
    ctx.fillRect(x + 1, y - 1 + rightLegY, 2, 1);

    // Lower legs (skin)
    ctx.fillStyle = pal.skin;
    ctx.fillRect(x - 2, y - 3 + leftLegY, 1, 2);
    ctx.fillRect(x + 1, y - 3 + rightLegY, 1, 2);

    // Shorts
    ctx.fillStyle = pal.shorts;
    ctx.fillRect(x - 2, y - 6, 5, 3);

    // Torso / jersey
    ctx.fillStyle = pal.shirt;
    ctx.fillRect(x - 2, y - 11, 5, 5);
    ctx.fillStyle = pal.shirtDark;
    ctx.fillRect(x + 2, y - 10, 1, 4);

    // Arms
    if (shooting) {
      // Both arms raised in jump-shot follow-through
      ctx.fillStyle = pal.skin;
      ctx.fillRect(x - 3, y - 15, 1, 5);
      ctx.fillRect(x + 3, y - 15, 1, 5);
      ctx.fillStyle = pal.shirt;
      ctx.fillRect(x - 3, y - 11, 1, 2);
      ctx.fillRect(x + 3, y - 11, 1, 2);
    } else if (p.hasBall) {
      // Dribbling arm slightly lowered on right side
      const drib = Math.sin(p.dribblePhase) > 0 ? 1 : 0;
      ctx.fillStyle = pal.skin;
      ctx.fillRect(x - 3, y - 9, 1, 3);
      ctx.fillRect(x + 3, y - 9 + drib, 1, 3);
    } else {
      const armSwing = moving ? Math.round(stride) : 0;
      ctx.fillStyle = pal.skin;
      ctx.fillRect(x - 3, y - 9 - armSwing, 1, 3);
      ctx.fillRect(x + 3, y - 9 + armSwing, 1, 3);
    }

    // Head
    ctx.fillStyle = pal.skin;
    ctx.fillRect(x - 1, y - 14, 3, 3);
    // Hair cap
    ctx.fillStyle = pal.hair;
    ctx.fillRect(x - 1, y - 15, 3, 1);
    ctx.fillRect(x - 2, y - 14, 1, 1);
  }

  function drawBall(ctx, ball) {
    // Ground shadow
    const g = iso(ball.u, ball.v, 0);
    const shadowAlpha = Math.max(0.12, 0.36 - ball.z * 0.005);
    ctx.fillStyle = `rgba(14, 18, 24, ${shadowAlpha.toFixed(2)})`;
    ctx.fillRect(Math.round(g.x) - 1, Math.round(g.y), 3, 1);

    // Orange pixel basketball
    const p = iso(ball.u, ball.v, ball.z);
    const bx = Math.round(p.x);
    const by = Math.round(p.y);
    ctx.fillStyle = '#c85016';
    ctx.fillRect(bx - 1, by - 2, 3, 3);
    ctx.fillStyle = '#ef7426';
    ctx.fillRect(bx - 1, by - 2, 2, 2);
    ctx.fillStyle = '#ffa359';
    ctx.fillRect(bx - 1, by - 2, 1, 1);
  }

  function createGame(canvas, scoreEl) {
    const ctx = canvas.getContext('2d');
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;

    const bgCanvas = buildCourtBackground();

    // Curated shooting spots matching the reference video (wings, free-throw, top of key)
    const SHOT_SPOTS = [
      { u: 0.44, v: 0.74 }, // lower-right wing (like red & yellow in video)
      { u: 0.56, v: 0.52 }, // free-throw line center (like white in video)
      { u: 0.58, v: 0.78 }, // deep right wing 3pt
      { u: 0.46, v: 0.24 }, // upper-left wing
      { u: 0.68, v: 0.46 }  // top of the key 3pt
    ];

    const OFFBALL_SPOTS = [
      { u: 0.26, v: 0.25 },
      { u: 0.36, v: 0.34 },
      { u: 0.42, v: 0.28 },
      { u: 0.30, v: 0.66 },
      { u: 0.50, v: 0.32 }
    ];

    const players = [
      { id: 0, u: 0.22, v: 0.64, tu: 0.44, tv: 0.74, speed: 0, walkPhase: 0, dribblePhase: 0, jumpZ: 0, shootPose: 0, hasBall: true },
      { id: 1, u: 0.28, v: 0.30, tu: 0.24, tv: 0.28, speed: 0, walkPhase: 1.5, dribblePhase: 0, jumpZ: 0, shootPose: 0, hasBall: false },
      { id: 2, u: 0.42, v: 0.36, tu: 0.48, tv: 0.26, speed: 0, walkPhase: 3.1, dribblePhase: 0, jumpZ: 0, shootPose: 0, hasBall: false }
    ];

    const ball = {
      u: players[0].u,
      v: players[0].v,
      z: 6,
      mode: 'dribble', // 'dribble' | 'shot' | 'drop' | 'bounce'
      t: 0,
      dur: 1,
      su: 0, sv: 0, sz: 0,
      eu: 0, ev: 0, ez: 0,
      peakZ: 46,
      willScore: true
    };

    let carrier = 0;
    let phase = 'dribble_out'; // 'dribble_out' | 'settle' | 'shot_air' | 'rebound'
    let phaseTimer = 0;
    let swishTimer = 0;
    let score = 0;
    let shotCount = 0;
    let lastSpotIdx = 0;

    function pickNextPossession(newCarrier) {
      carrier = newCarrier;
      players.forEach((p, idx) => { p.hasBall = idx === carrier; });

      // Pick a distinct shooting spot
      lastSpotIdx = (lastSpotIdx + 1 + Math.floor(Math.random() * 2)) % SHOT_SPOTS.length;
      const spot = SHOT_SPOTS[lastSpotIdx];
      players[carrier].tu = spot.u + (Math.random() - 0.5) * 0.05;
      players[carrier].tv = spot.v + (Math.random() - 0.5) * 0.05;

      // Space the two off-ball players around the key
      let offIdx = 0;
      players.forEach((p, idx) => {
        if (idx === carrier) return;
        const s = OFFBALL_SPOTS[(lastSpotIdx + offIdx * 2) % OFFBALL_SPOTS.length];
        p.tu = s.u + (Math.random() - 0.5) * 0.06;
        p.tv = s.v + (Math.random() - 0.5) * 0.06;
        offIdx++;
      });

      phase = 'dribble_out';
      phaseTimer = 0;
      ball.mode = 'dribble';
    }

    function launchShot() {
      const shooter = players[carrier];
      shooter.hasBall = false;
      shooter.shootPose = 0.78;
      shooter.jumpZ = 5.5;

      shotCount++;
      // Rhythm matching video: occasional miss + rebound, mostly satisfying makes (~68% make rate)
      const willScore = shotCount === 1 ? false : Math.random() < 0.72;

      ball.mode = 'shot';
      ball.t = 0;
      ball.dur = 0.92 + Math.hypot(shooter.u - RIM_U, shooter.v - RIM_V) * 0.35;
      ball.su = shooter.u;
      ball.sv = shooter.v;
      ball.sz = 14;
      ball.eu = RIM_U + (willScore ? 0 : (Math.random() - 0.5) * 0.04);
      ball.ev = RIM_V + (willScore ? 0 : (Math.random() - 0.5) * 0.04);
      ball.ez = RIM_Z + 1;
      ball.peakZ = 48 + Math.random() * 8;
      ball.willScore = willScore;

      // Off-ball players crash the paint for the rebound
      players.forEach((p, idx) => {
        if (idx === carrier) return;
        p.tu = 0.14 + Math.random() * 0.14;
        p.tv = 0.36 + Math.random() * 0.28;
      });

      phase = 'shot_air';
      phaseTimer = 0;
    }

    function updateScoreUI() {
      if (scoreEl) {
        scoreEl.textContent = `${String(score).padStart(2, '0')} PTS`;
      }
    }

    function movePlayer(p, dt, maxSpeed) {
      const du = p.tu - p.u;
      const dv = p.tv - p.v;
      const dist = Math.hypot(du, dv);
      if (dist > 0.012) {
        const step = Math.min(dist, maxSpeed * dt);
        p.u += (du / dist) * step;
        p.v += (dv / dist) * step;
        p.speed = step / Math.max(dt, 0.001);
        p.walkPhase += dt * 11;
      } else {
        p.speed = 0;
      }
      if (p.jumpZ > 0) {
        p.jumpZ = Math.max(0, p.jumpZ - dt * 15);
      }
      if (p.shootPose > 0) {
        p.shootPose = Math.max(0, p.shootPose - dt);
      }
      if (p.hasBall) {
        p.dribblePhase += dt * 11;
      }
    }

    function step(dt) {
      if (swishTimer > 0) swishTimer = Math.max(0, swishTimer - dt);
      phaseTimer += dt;

      // Move all 3 players
      players.forEach((p, idx) => {
        const spd = idx === carrier ? 0.24 : (phase === 'rebound' ? 0.29 : 0.17);
        movePlayer(p, dt, spd);
      });

      if (phase === 'dribble_out') {
        const shooter = players[carrier];
        const dist = Math.hypot(shooter.tu - shooter.u, shooter.tv - shooter.v);
        // Dribble ball next to carrier
        const bounce = Math.abs(Math.sin(shooter.dribblePhase));
        ball.u = shooter.u + 0.02;
        ball.v = shooter.v + 0.04;
        ball.z = 1.5 + bounce * 6.5;

        if (dist < 0.025 || phaseTimer > 3.2) {
          phase = 'settle';
          phaseTimer = 0;
        }
      } else if (phase === 'settle') {
        const shooter = players[carrier];
        const bounce = Math.abs(Math.sin(shooter.dribblePhase));
        ball.u = shooter.u + 0.02;
        ball.v = shooter.v + 0.03;
        ball.z = 2 + bounce * 5.5;

        if (phaseTimer > 0.65) {
          launchShot();
        }
      } else if (phase === 'shot_air') {
        ball.t += dt / ball.dur;
        const t = Math.min(1, ball.t);
        ball.u = ball.su + (ball.eu - ball.su) * t;
        ball.v = ball.sv + (ball.ev - ball.sv) * t;
        // Parabolic 3D arc
        const baseZ = ball.sz + (ball.ez - ball.sz) * t;
        const arc = 4 * t * (1 - t) * (ball.peakZ - Math.max(ball.sz, ball.ez));
        ball.z = baseZ + arc;

        if (t >= 1) {
          if (ball.willScore) {
            swishTimer = 0.55;
            score += 2;
            updateScoreUI();
            ball.mode = 'drop';
            ball.t = 0;
            ball.dur = 0.55;
            ball.su = RIM_U;
            ball.sv = RIM_V;
            ball.sz = RIM_Z;
            ball.eu = RIM_U + 0.07;
            ball.ev = RIM_V + (Math.random() - 0.5) * 0.08;
            ball.ez = 2;
          } else {
            // Miss: high bounce off rim/backboard
            ball.mode = 'bounce';
            ball.t = 0;
            ball.dur = 0.82;
            ball.su = ball.u;
            ball.sv = ball.v;
            ball.sz = RIM_Z + 1;
            ball.eu = 0.16 + Math.random() * 0.18;
            ball.ev = 0.34 + Math.random() * 0.32;
            ball.ez = 2;
            ball.peakZ = RIM_Z + 12;
          }

          // Nearest non-shooter runs to collect
          let rebounder = (carrier + 1) % 3;
          let bestD = Infinity;
          players.forEach((p, idx) => {
            if (idx === carrier) return;
            const d = Math.hypot(p.u - ball.eu, p.v - ball.ev);
            if (d < bestD) { bestD = d; rebounder = idx; }
          });
          players[rebounder].tu = ball.eu;
          players[rebounder].tv = ball.ev;
          phase = 'rebound';
          phaseTimer = 0;
        }
      } else if (phase === 'rebound') {
        ball.t = Math.min(1, ball.t + dt / ball.dur);
        const t = ball.t;
        if (ball.mode === 'drop') {
          ball.u = ball.su + (ball.eu - ball.su) * t;
          ball.v = ball.sv + (ball.ev - ball.sv) * t;
          ball.z = ball.sz * (1 - t * t) + ball.ez * (t * t);
        } else {
          ball.u = ball.su + (ball.eu - ball.su) * t;
          ball.v = ball.sv + (ball.ev - ball.sv) * t;
          const baseZ = ball.sz + (ball.ez - ball.sz) * t;
          const arc = 4 * t * (1 - t) * (ball.peakZ - ball.sz);
          ball.z = Math.max(1.5, baseZ + arc);
        }

        // Check if a player reached the ball
        if (t >= 0.85) {
          let catcher = -1;
          let bestD = 0.13;
          players.forEach((p, idx) => {
            if (idx === carrier && phaseTimer < 1.2) return;
            const d = Math.hypot(p.u - ball.u, p.v - ball.v);
            if (d < bestD) { bestD = d; catcher = idx; }
          });
          if (catcher !== -1 || phaseTimer > 1.6) {
            pickNextPossession(catcher !== -1 ? catcher : (carrier + 1) % 3);
          }
        }
      }
    }

    function render() {
      ctx.drawImage(bgCanvas, 0, 0);

      // Draw all ground shadows first
      players.forEach((p) => drawPlayerShadow(ctx, p));

      // Back of hoop (pole + backboard + back rim)
      drawHoopBack(ctx);
      drawRimAndNet(ctx, swishTimer, 'back');

      // Depth-sort players and ball by isometric depth (u + v)
      const entities = players.map((p) => ({
        depth: p.u + p.v,
        draw: () => drawPlayer(ctx, p)
      }));

      // Ball draws slightly ahead when high in the air
      const ballInNet = ball.mode === 'drop' && ball.t < 0.35;
      entities.push({
        depth: ballInNet ? (RIM_U + RIM_V - 0.01) : (ball.u + ball.v + (ball.z > 18 ? 0.25 : 0.02)),
        draw: () => drawBall(ctx, ball)
      });

      entities.sort((a, b) => a.depth - b.depth);
      entities.forEach((e) => e.draw());

      // Front of rim & net (so ball visibly passes through the white net)
      drawRimAndNet(ctx, swishTimer, 'front');
    }

    // Activate button (click, Enter, or Space) to pull up & shoot immediately
    const shootTrigger = document.getElementById('courtShootBtn') || canvas;
    shootTrigger.addEventListener('click', () => {
      if (phase === 'dribble_out' || phase === 'settle') {
        launchShot();
      }
    });

    updateScoreUI();

    let lastTime = performance.now();
    let rafId = null;
    let inView = true;

    function syncLoop() {
      const shouldRun = !document.hidden && inView;
      if (!shouldRun) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    }

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      step(dt);
      render();
      rafId = requestAnimationFrame(loop);
    }

    // Pause animation when tab is hidden or canvas is offscreen
    document.addEventListener('visibilitychange', syncLoop);
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        inView = entries.some((e) => e.isIntersecting);
        syncLoop();
      }, { threshold: 0.01 });
      io.observe(canvas);
    }

    rafId = requestAnimationFrame(loop);
  }

  function boot() {
    const canvas = document.getElementById('courtCanvas');
    if (!canvas) return;
    const scoreEl = document.getElementById('courtScore');
    createGame(canvas, scoreEl);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
