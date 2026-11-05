import type { MotionBeat } from './motion-plan';
import type { MotionStyle } from './motion-styles';

type Canvas = CanvasRenderingContext2D;
type Area = { x: number; y: number; width: number; height: number };
type TextBlock = { font: string; lines: string[]; lineHeight: number };

const FONT = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

function fillRound(ctx: Canvas, x: number, y: number, w: number, h: number, radius: number, color: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

function line(ctx: Canvas, x: number, y: number, x2: number, y2: number, color: string, width: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function circle(ctx: Canvas, x: number, y: number, radius: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

function wrapText(ctx: Canvas, value: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of value.trim().split(/\s+/)) {
    const combined = current ? `${current} ${word}` : word;
    if (ctx.measureText(combined).width <= maxWidth) {
      current = combined;
      continue;
    }
    if (current) lines.push(current);
    current = '';
    for (const char of Array.from(word)) {
      if (current && ctx.measureText(current + char).width > maxWidth) {
        lines.push(current);
        current = '';
      }
      current += char;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function layoutText(ctx: Canvas, value: string, maxWidth: number, maxLines: number, size: number, weight: number): TextBlock {
  let lines: string[] = [];
  let font = '';
  for (const scale of [1, 0.9, 0.8, 0.7]) {
    font = `${weight} ${size * scale}px ${FONT}`;
    ctx.font = font;
    lines = wrapText(ctx, value, maxWidth);
    if (lines.length <= maxLines) return { font, lines, lineHeight: size * scale * 1.32 };
  }
  const finalLine = Array.from(lines[maxLines - 1]);
  while (finalLine.length && ctx.measureText(finalLine.join('') + '…').width > maxWidth) finalLine.pop();
  lines[maxLines - 1] = finalLine.join('').trimEnd() + '…';
  return { font, lines: lines.slice(0, maxLines), lineHeight: size * 0.7 * 1.32 };
}

function paintText(ctx: Canvas, block: TextBlock, x: number, y: number, color: string) {
  ctx.font = block.font;
  ctx.fillStyle = color;
  block.lines.forEach((text, index) => ctx.fillText(text, x, y + index * block.lineHeight));
}

function paintLabel(ctx: Canvas, label: string, x: number, y: number, width: number, size: number, color: string) {
  paintText(ctx, layoutText(ctx, label, width, 1, size, 700), x, y, color);
}

function drawTitle(ctx: Canvas, area: Area, style: MotionStyle, progress: number) {
  const size = Math.min(area.width, area.height) * 0.44;
  const x = area.x + area.width / 2;
  const y = area.y + area.height / 2;
  for (let layer = 2; layer >= 0; layer--) {
    ctx.save();
    ctx.translate(x + layer * size * 0.26, y + layer * size * 0.09);
    ctx.rotate(0.34 + layer * 0.16 + progress * 0.32);
    fillRound(ctx, -size / 2, -size / 2, size, size, size * 0.18,
      [style.accent, style.secondary + 'A8', style.foreground + '30'][layer]);
    ctx.restore();
  }
  circle(ctx, x - size * 0.48, y + size * 0.39, size * 0.13, style.foreground);
}

function drawDiagram(ctx: Canvas, area: Area, style: MotionStyle, labels: string[]) {
  const count = labels.length || 3;
  const vertical = area.height > area.width * 0.8;
  const span = vertical ? area.height : area.width;
  const step = span / count;
  const size = Math.min(area.width, area.height, step) * 0.46;
  const x = area.x + area.width / 2;
  const y = area.y + area.height / 2;
  for (let i = 0; i < count; i++) {
    const along = (i + 0.5) * step - span / 2;
    const nodeX = vertical ? x : x + along;
    const nodeY = vertical ? y + along : y;
    const color = i % 2 ? style.secondary : style.accent;
    if (i < count - 1) {
      line(ctx, nodeX, nodeY, vertical ? nodeX : nodeX + step, vertical ? nodeY + step : nodeY,
        style.foreground + '50', Math.max(1, size * 0.04));
    }
    fillRound(ctx, nodeX - size / 2, nodeY - size / 2, size, size, size * 0.22, color);
    circle(ctx, nodeX, nodeY, size * 0.12, style.background);
  }
}

function drawBands(ctx: Canvas, area: Area, style: MotionStyle, count: number, progress: number) {
  const rows = count || 3;
  const gap = area.height / (rows + 1);
  const width = Math.min(area.width * 0.79, area.height * 2.3);
  const thickness = Math.min(gap * 0.49, width * 0.13);
  const x = area.x + (area.width - width) / 2;
  for (let i = 0; i < rows; i++) {
    const y = area.y + gap * (i + 1) - thickness / 2;
    const reveal = Math.min(1, 0.55 + progress * 2.5 - i * 0.06);
    const color = i % 2 ? style.secondary : style.accent;
    fillRound(ctx, x, y, width, thickness, thickness * 0.45, style.foreground + '18');
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width * reveal, thickness);
    ctx.clip();
    fillRound(ctx, x, y, width, thickness, thickness * 0.45, color);
    ctx.restore();
  }
}

function drawCards(ctx: Canvas, area: Area, style: MotionStyle, count: number) {
  const cards = count || 3;
  const column = area.width / cards;
  const width = Math.min(column * 0.83, area.height * 0.86);
  const height = Math.min(area.height * 0.7, width * 1.28);
  for (let i = 0; i < cards; i++) {
    const x = area.x + column * (i + 0.5) - width / 2;
    const y = area.y + (area.height - height) / 2 + (i % 2 ? height * 0.16 : 0);
    const color = i % 2 ? style.secondary : style.accent;
    fillRound(ctx, x, y, width, height, width * 0.14, style.foreground + '1D');
    fillRound(ctx, x + width * 0.16, y + height * 0.2, width * 0.68, height * 0.37, width * 0.08, color);
    fillRound(ctx, x + width * 0.16, y + height * 0.72, width * 0.46, height * 0.06, height * 0.025, style.foreground + '55');
    fillRound(ctx, x + width * 0.16, y + height * 0.84, width * 0.28, height * 0.06, height * 0.025, style.foreground + '33');
  }
}

function drawOrbit(ctx: Canvas, area: Area, style: MotionStyle, progress: number) {
  const radius = Math.min(area.width * 0.35, area.height * 0.52);
  const x = area.x + area.width / 2;
  const y = area.y + area.height / 2;
  const angle = (progress * 0.78 - 0.3) * Math.PI;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.24);
  for (const scale of [0.7, 1]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * scale, radius * scale * 0.51, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = style.foreground + '55';
    ctx.lineWidth = Math.max(1, radius * 0.014);
    ctx.stroke();
  }
  circle(ctx, 0, 0, radius * 0.33, style.accent);
  circle(ctx, Math.cos(angle) * radius, Math.sin(angle) * radius * 0.51, radius * 0.11, style.secondary);
  circle(ctx, Math.cos(angle + 2.1) * radius * 0.7, Math.sin(angle + 2.1) * radius * 0.36, radius * 0.06, style.foreground);
  ctx.restore();
}

function drawIllustration(ctx: Canvas, area: Area, style: MotionStyle, progress: number) {
  const width = Math.min(area.width * 0.84, area.height * 1.76);
  const height = Math.min(area.height * 0.83, width * 0.74);
  const x = area.x + (area.width - width) / 2;
  const y = area.y + (area.height - height) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, width * 0.09);
  ctx.clip();
  ctx.fillStyle = style.foreground + '16';
  ctx.fillRect(x, y, width, height);
  circle(ctx, x + width * 0.66, y + height * (0.34 - progress * 0.07), height * 0.16, style.accent);
  [style.secondary, style.accent].forEach((color, layer) => {
    ctx.beginPath();
    ctx.moveTo(x, y + height * 0.84);
    ctx.bezierCurveTo(x + width * 0.33, y + height * (0.05 + layer * 0.43),
      x + width * 0.66, y + height * (0.83 - layer * 0.39), x + width, y + height * (0.42 + layer * 0.27));
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.fillStyle = color;
    ctx.fill();
  });
  ctx.restore();
}

export function drawMotionFrame(ctx: Canvas, style: MotionStyle, beat: MotionBeat, progress: number): void {
  const { width, height } = ctx.canvas;
  if (!width || !height) return;
  const unit = Math.min(width, height);
  const inset = unit * 0.084;
  const innerWidth = width - inset * 2;
  const t = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const entry = 1 - (1 - Math.min(1, t / 0.27)) ** 3;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = style.background;
  ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width * 0.72, height * 0.36, 0, width * 0.72, height * 0.36, unit * 0.69);
  glow.addColorStop(0, style.accent + '24');
  glow.addColorStop(1, style.accent + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 7; i++) {
    circle(ctx, width - inset - i * unit * 0.017, inset + unit * 0.025, unit * 0.0032,
      i < 2 ? style.accent : style.foreground + '40');
  }

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  paintLabel(ctx, style.name, inset, inset + unit * 0.01, innerWidth * 0.77, unit * 0.023, style.foreground);

  ctx.globalAlpha = 0.55 + 0.45 * entry;
  switch (style.transition) {
    case 'rise': ctx.translate(0, (1 - entry) * unit * 0.035); break;
    case 'slide': ctx.translate((1 - entry) * unit * 0.045, 0); break;
    case 'scale': {
      const scale = 0.95 + 0.05 * entry;
      ctx.translate(width * (1 - scale) / 2, height * (1 - scale) / 2);
      ctx.scale(scale, scale);
      break;
    }
  }
  ctx.textAlign = 'center';

  const heading = layoutText(ctx, beat.headline, innerWidth, height > width ? 3 : 2, unit * 0.086, 800);
  const caption = layoutText(ctx, beat.caption, innerWidth * 0.95, height > width ? 4 : 3, unit * 0.039, 500);
  const top = inset + unit * 0.076;
  const bottom = height - inset - caption.lines.length * caption.lineHeight;
  const labels = beat.labels.filter(Boolean).slice(0, 3);
  const labelSize = unit * 0.028;
  const graphicTop = top + heading.lines.length * heading.lineHeight + unit * 0.025;
  const labelY = bottom - unit * 0.092;
  const graphicBottom = labels.length ? labelY - unit * 0.022 : bottom - unit * 0.045;
  const area = { x: inset, y: graphicTop, width: innerWidth, height: Math.max(0, graphicBottom - graphicTop) };
  if (area.height > unit * 0.09) {
    switch (style.layout) {
      case 'title': drawTitle(ctx, area, style, t); break;
      case 'diagram': drawDiagram(ctx, area, style, labels); break;
      case 'bars': drawBands(ctx, area, style, labels.length, t); break;
      case 'cards': drawCards(ctx, area, style, labels.length); break;
      case 'orbit': drawOrbit(ctx, area, style, t); break;
      case 'illustration': drawIllustration(ctx, area, style, t); break;
    }
  }

  ctx.globalAlpha = 0.85 + 0.15 * entry;
  const labelWidth = innerWidth / Math.max(1, labels.length);
  labels.forEach((label, i) => {
    const x = inset + labelWidth * (i + 0.5);
    fillRound(ctx, x - labelWidth * 0.45, labelY - unit * 0.01, labelWidth * 0.9, unit * 0.054,
      unit * 0.021, style.foreground + '1C');
    paintLabel(ctx, label, x, labelY, labelWidth * 0.81, labelSize, style.foreground);
  });
  paintText(ctx, heading, width / 2, top, style.foreground);
  paintText(ctx, caption, width / 2, bottom, style.foreground);
  ctx.restore();
}
