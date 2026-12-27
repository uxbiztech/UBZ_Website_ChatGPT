/**
 * Procedurally generates a crisp 2048x2048 architectural & engineering blueprint
 * drafting paper texture (graph grid, hatched cross-sections, dimension arrows,
 * drafting curves, concentric spin targets, and subtle math/CAD notations)
 * for mipmapped anisotropic 3D projection beneath the Inception spinning top.
 */
export function createBlueprintPaperCanvas(): HTMLCanvasElement {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // 1. Warm architectural vellum paper base (#f2f3ef)
  ctx.fillStyle = '#f2f3ef';
  ctx.fillRect(0, 0, size, size);

  // Subtle paper fiber noise
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = 128;
  grainCanvas.height = 128;
  const gctx = grainCanvas.getContext('2d')!;
  const imgData = gctx.createImageData(128, 128);
  let seed = 4219;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < imgData.data.length; i += 4) {
    const v = 232 + Math.floor((rand() - 0.5) * 18);
    imgData.data[i] = v;
    imgData.data[i + 1] = v;
    imgData.data[i + 2] = v - 2;
    imgData.data[i + 3] = 28;
  }
  gctx.putImageData(imgData, 0, 0);
  const pat = ctx.createPattern(grainCanvas, 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, size, size);
  }

  // Helper: architectural dimension line with end ticks/arrows
  const drawDimension = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    label: string,
    offset = 14
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    const ax = x1 + nx * offset;
    const ay = y1 + ny * offset;
    const bx = x2 + nx * offset;
    const by = y2 + ny * offset;

    ctx.save();
    ctx.strokeStyle = 'rgba(26, 36, 46, 0.34)';
    ctx.fillStyle = 'rgba(26, 36, 46, 0.45)';
    ctx.lineWidth = 1.25;

    // Extension lines
    ctx.beginPath();
    ctx.moveTo(x1 + nx * 4, y1 + ny * 4);
    ctx.lineTo(ax + nx * 7, ay + ny * 7);
    ctx.moveTo(x2 + nx * 4, y2 + ny * 4);
    ctx.lineTo(bx + nx * 7, by + ny * 7);
    // Main dimension line
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Crisp architectural arrow tips
    const drawTip = (px: number, py: number, dirX: number, dirY: number) => {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + dirX * 9 + ny * 3.2, py + dirY * 9 - nx * 3.2);
      ctx.lineTo(px + dirX * 9 - ny * 3.2, py + dirY * 9 + nx * 3.2);
      ctx.closePath();
      ctx.fill();
    };
    drawTip(ax, ay, ux, uy);
    drawTip(bx, by, -ux, -uy);

    // Label centered cleanly along line
    ctx.translate((ax + bx) * 0.5 + nx * 11, (ay + by) * 0.5 + ny * 11);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.font = 'italic 500 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0);
    ctx.restore();
  };

  // Helper: hatched architectural blueprint rectangle
  const drawHatchedBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    hatch: boolean,
    crossX: boolean
  ) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(26, 38, 48, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);

    if (crossX) {
      ctx.strokeStyle = 'rgba(26, 38, 48, 0.16)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y + h);
      ctx.moveTo(x + w, y);
      ctx.lineTo(x, y + h);
      ctx.stroke();
    }

    if (hatch) {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.strokeStyle = 'rgba(22, 34, 46, 0.19)';
      ctx.lineWidth = 1.05;
      for (let d = -h; d < w + h; d += 10) {
        ctx.beginPath();
        ctx.moveTo(x + d, y);
        ctx.lineTo(x + d - h, y + h);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  // 2. Fine architectural graph-paper grid (minor 32px, major 128px)
  for (let i = 0; i <= size; i += 32) {
    const isMajor = i % 128 === 0;
    ctx.strokeStyle = isMajor ? 'rgba(30, 44, 58, 0.14)' : 'rgba(30, 44, 58, 0.068)';
    ctx.lineWidth = isMajor ? 1.25 : 0.85;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // 3. Subtle crossing oblique construction lines across the entire drafting sheet
  ctx.save();
  ctx.strokeStyle = 'rgba(24, 38, 50, 0.095)';
  ctx.lineWidth = 1.0;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(0, 320);
  ctx.lineTo(size, 1680);
  ctx.moveTo(0, 1740);
  ctx.lineTo(size, 260);
  ctx.moveTo(280, 0);
  ctx.lineTo(1760, size);
  ctx.moveTo(1760, 0);
  ctx.lineTo(280, size);
  ctx.stroke();
  ctx.restore();

  // 4. Center focal precision drafting assembly (right underneath the spinning Inception top!)
  const cx = size * 0.5;
  const cy = size * 0.5;

  // Squared drafting frame around the central target circle (exact match to reference photo!)
  const boxR = 176;
  ctx.save();
  ctx.strokeStyle = 'rgba(20, 32, 44, 0.36)';
  ctx.lineWidth = 1.7;
  ctx.strokeRect(cx - boxR, cy - boxR, boxR * 2, boxR * 2);

  // Inner concentric circles + fine protractor ring
  ctx.beginPath();
  ctx.arc(cx, cy, boxR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(11, 122, 128, 0.38)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, boxR * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(20, 32, 44, 0.24)';
  ctx.setLineDash([8, 7]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, boxR * 1.38, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, boxR * 1.92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Protractor ticks around outer target circle
  ctx.strokeStyle = 'rgba(20, 32, 44, 0.28)';
  ctx.lineWidth = 1.1;
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const inner = deg % 15 === 0 ? boxR * 1.33 : boxR * 1.36;
    const outer = boxR * 1.41;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
    ctx.lineTo(cx + Math.cos(rad) * outer, cy + Math.sin(rad) * outer);
    ctx.stroke();
  }

  // Fine crosshairs extending through the top pivot center
  ctx.strokeStyle = 'rgba(20, 32, 44, 0.26)';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(cx - 420, cy);
  ctx.lineTo(cx + 420, cy);
  ctx.moveTo(cx, cy - 420);
  ctx.lineTo(cx, cy + 420);
  ctx.stroke();
  ctx.restore();

  // Dimension arrows around central target square
  drawDimension(cx - boxR, cy + boxR, cx + boxR, cy + boxR, 'Ø 240.0', 26);
  drawDimension(cx + boxR, cy - boxR, cx + boxR, cy + boxR, 'H 136.5', 26);

  // 5. Surrounding architectural technical drawings (hatched blocks, curves, circles — echoing reference photo!)
  // Bottom-left hatched architectural section plan
  drawHatchedBox(320, 1280, 290, 195, false, true);
  drawHatchedBox(470, 1385, 140, 90, true, false);
  drawDimension(320, 1280, 610, 1280, 'SECT. A-A', -24);

  // Upper-left architectural module & hatched detail
  drawHatchedBox(240, 560, 230, 145, true, false);
  drawHatchedBox(520, 520, 240, 180, false, true);
  drawDimension(240, 705, 470, 705, 'W 185.0', 22);

  // Upper-right divided technical square with hatched quadrant
  drawHatchedBox(1220, 440, 290, 220, false, true);
  drawHatchedBox(1365, 440, 145, 110, true, false);
  drawDimension(1220, 660, 1510, 660, 'GRID 04', 22);

  // Mid-right circular harmonic graph & asymptote curve (directly inspired by user reference!)
  ctx.save();
  const gx = 1520;
  const gy = 980;
  ctx.strokeStyle = 'rgba(20, 32, 44, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(gx, gy, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(gx - 140, gy);
  ctx.lineTo(gx + 280, gy);
  ctx.moveTo(gx, gy - 130);
  ctx.lineTo(gx, gy + 130);
  ctx.stroke();
  // Smooth damped sine / gyroscopic resonance curve
  ctx.strokeStyle = 'rgba(11, 122, 128, 0.45)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (let k = -110; k <= 240; k += 4) {
    const t = k / 52;
    const py = gy - Math.exp(-Math.abs(t) * 0.45) * Math.cos(t * 2.4) * 78;
    if (k === -110) ctx.moveTo(gx + k, py);
    else ctx.lineTo(gx + k, py);
  }
  ctx.stroke();
  ctx.restore();

  // Lower-right elliptical projection & hatched block
  drawHatchedBox(1320, 1440, 220, 140, false, false);
  ctx.save();
  ctx.strokeStyle = 'rgba(20, 32, 44, 0.30)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(1430, 1510, 88, 48, -0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 6. Crisp Architectural / Engineering Formula & CAD Typography directly on the blueprint sheet
  const drawFormula = (text: string, x: number, y: number, sizePx = 24, angle = 0, teal = false) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = teal ? 'rgba(11, 122, 128, 0.46)' : 'rgba(24, 34, 46, 0.44)';
    ctx.font = `italic 500 ${sizePx}px Georgia, "Times New Roman", serif`;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  const drawCadTag = (text: string, x: number, y: number, angle = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(24, 34, 46, 0.36)';
    ctx.font = '600 15px "Space Grotesk", ui-monospace, monospace';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  // Mathematical & gyroscopic precession notations (matching the vibe of the reference photo!)
  drawFormula('ω_p = (m·g·r) / (I_s · ω_s)', 1310, 1185, 25);
  drawFormula('∫ (x + y) dx  +  F(y) = (c − t) / 2π', 1320, 1265, 24);
  drawFormula('y = 4 − 8 cos(t · φ)', 1295, 1345, 23, 0, true);
  drawFormula('θ(t) = θ₀ · cos(Ω t) + ε sin(2t)', 260, 1170, 22);
  drawFormula('dL / dt = τ = r × F', 260, 480, 23);
  drawFormula('x² · g(x) = r · cos(φ)', 1380, 835, 22);
  drawFormula('I = ½ M R²  ·  TOL ±0.02 mm', 660, 1520, 21);

  // CAD Engineering Sheet Metadata
  drawCadTag('DWG NO. UBZ-01 / ARTIST-AI GYRO TOTEM', 240, 380);
  drawCadTag('ISO-30° PROJECTION · SCALE 1:1', 1220, 380);
  drawCadTag('MATERIAL: SATIN BRUSHED STAINLESS STEEL 316L', 780, 1620);
  drawCadTag('NOMAD STUDIO · AXIS-X 37.56°N', 240, 1590);
  drawCadTag('ELEV. +12.40  ·  REV 04', 1420, 1650);

  return canvas;
}
