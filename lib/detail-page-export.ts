import {
  getDetailPageTheme,
  isSafeImageDataUrl,
  isValidHexColor,
  SECTION_TYPE_META,
} from './detail-page';
import type { DetailPagePlan, DetailPageSection, DetailPageTheme } from './detail-page';

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveAccent(plan: DetailPagePlan, theme: DetailPageTheme): string {
  return isValidHexColor(plan.accentColor) ? plan.accentColor : theme.accentDefault;
}

export function buildAllImagePromptsText(plan: DetailPagePlan): string {
  return plan.sections
    .map((sec, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      return [
        `[${num}] ${sec.sectionTitle} (${SECTION_TYPE_META[sec.type].label})`,
        `- Base Image Prompt: ${sec.imagePrompt || '(없음)'}`,
        `- Infographic Overlay Prompt: ${sec.infographicPrompt || '(없음)'}`,
      ].join('\n');
    })
    .join('\n\n');
}

export function buildDetailPageMarkdown(plan: DetailPagePlan, projectTitle: string): string {
  const theme = getDetailPageTheme(plan.themeId);
  const lines: string[] = [
    `# 🛍️ 세로형 상세페이지 기획서 — ${plan.productName || projectTitle}`,
    '',
    '## 1. 프로젝트 개요',
    `- **프로젝트명**: ${projectTitle}`,
    `- **상품/서비스명**: ${plan.productName}`,
    `- **타깃 고객**: ${plan.targetAudience}`,
    `- **가격/혜택**: ${plan.priceInfo}`,
    `- **권장 폭 / 테마**: ${plan.canvasWidth}px / ${theme.name} (\`${plan.accentColor}\`)`,
    `- **생성 방식**: ${plan.generatedBy === 'gemini' ? `Gemini AI (${plan.model || 'gemini-3.8-flash'})` : plan.generatedBy === 'fallback' ? '로컬 룰 기반 엔진' : '수동 편집'}`,
    `- **총 섹션 수**: ${plan.sections.length}개`,
    '',
    '## 2. 섹션 목차',
    '| 번호 | 유형 | 섹션명 | 핵심 헤드라인 | 강조 수치 |',
    '| :---: | :---: | :--- | :--- | :--- |',
    ...plan.sections.map((sec, idx) => {
      const clean = (v: string) => v.replace(/\|/g, '/').replace(/\r?\n/g, ' ');
      return `| ${String(idx + 1).padStart(2, '0')} | ${SECTION_TYPE_META[sec.type].label} | ${clean(sec.sectionTitle)} | ${clean(sec.headline)} | ${clean(sec.metricBadge || '-')} |`;
    }),
    '',
    '---',
    '',
    '## 3. 섹션별 카피 및 이미지 프롬프트',
    '',
  ];

  plan.sections.forEach((sec, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    lines.push(`### Section ${num}. ${sec.sectionTitle} (\`${sec.type}\` · \`${sec.visualLayout}\`)`);
    if (sec.eyebrow) lines.push(`- **상단 라벨 (Eyebrow)**: ${sec.eyebrow}`);
    lines.push(`- **헤드라인**: ${sec.headline}`);
    if (sec.subheadline) lines.push(`- **서브헤드라인**: ${sec.subheadline}`);
    if (sec.metricBadge) lines.push(`- **핵심 수치 배지**: \`${sec.metricBadge}\``);
    if (sec.body) {
      lines.push('', '**본문 카피:**', `> ${sec.body.replace(/\r?\n/g, '\n> ')}`);
    }
    if (sec.bullets.length > 0) {
      lines.push('', '**핵심 포인트:**');
      sec.bullets.forEach((b) => lines.push(`- ${b}`));
    }
    if (sec.ctaText) lines.push('', `- **CTA 버튼 문구**: **${sec.ctaText}**`);
    lines.push(
      '',
      '**1차 베이스 이미지 프롬프트 (Nano Banana 2 / Gemini Image):**',
      '```text',
      sec.imagePrompt || '',
      '```',
      '',
      '**2차 인포그래픽 오버레이 프롬프트:**',
      '```text',
      sec.infographicPrompt || '',
      '```',
      ''
    );
  });

  return lines.join('\n');
}

function renderHtmlSection(
  sec: DetailPageSection,
  index: number,
  theme: DetailPageTheme,
  accent: string,
  includePromptNotes: boolean
): string {
  const isHero = sec.type === 'hero' || sec.visualLayout === 'hero-banner';
  const isCta = sec.type === 'cta' || sec.visualLayout === 'cta-box';
  const sectionBg = isHero
    ? `linear-gradient(160deg, ${theme.heroBgStart} 0%, ${theme.heroBgEnd} 100%)`
    : isCta
    ? `linear-gradient(155deg, ${theme.heroBgStart} 0%, ${accent} 100%)`
    : index % 2 === 1
    ? theme.altSurfaceBg
    : theme.surfaceBg;

  const titleColor = isHero || isCta ? theme.heroText : theme.textPrimary;
  const subColor = isHero || isCta ? theme.heroSubtext : theme.textSecondary;
  const badgeBg = isHero || isCta ? 'rgba(255,255,255,0.16)' : theme.badgeBg;
  const badgeColor = isHero || isCta ? '#ffffff' : accent;

  const imageHtml = isSafeImageDataUrl(sec.uploadedImageDataUrl)
    ? `<div class="dp-media"><img src="${sec.uploadedImageDataUrl}" alt="${escapeHtml(sec.imageAlt || sec.headline)}" loading="lazy" /></div>`
    : includePromptNotes && sec.imagePrompt
    ? `<div class="dp-media-placeholder">
        <div class="dp-media-tag">VISUAL SLOT · ${escapeHtml(SECTION_TYPE_META[sec.type].label)}</div>
        <div class="dp-media-metric">${escapeHtml(sec.metricBadge || sec.imageAlt || sec.sectionTitle)}</div>
        <p class="dp-media-prompt">${escapeHtml(sec.imagePrompt)}</p>
      </div>`
    : '';

  let bulletsHtml = '';
  if (sec.bullets.length > 0) {
    if (sec.visualLayout === 'metric-grid') {
      bulletsHtml = `<div class="dp-grid">${sec.bullets
        .map(
          (b, i) => `<div class="dp-card">
            <span class="dp-card-num">0${i + 1}</span>
            <p class="dp-card-text">${escapeHtml(b)}</p>
          </div>`
        )
        .join('')}</div>`;
    } else if (sec.visualLayout === 'comparison-table') {
      bulletsHtml = `<div class="dp-compare">${sec.bullets
        .map((b) => {
          const [left, right] = b.includes('|') ? b.split('|', 2) : ['비교 항목', b];
          return `<div class="dp-compare-row">
            <div class="dp-compare-key">${escapeHtml(left.trim())}</div>
            <div class="dp-compare-val">${escapeHtml((right || b).trim())}</div>
          </div>`;
        })
        .join('')}</div>`;
    } else {
      bulletsHtml = `<ul class="dp-list">${sec.bullets
        .map((b) => `<li class="dp-list-item"><span class="dp-check">✓</span><span>${escapeHtml(b)}</span></li>`)
        .join('')}</ul>`;
    }
  }

  const ctaHtml = sec.ctaText
    ? `<div class="dp-cta-wrap"><span class="dp-cta-btn">${escapeHtml(sec.ctaText)}</span></div>`
    : '';

  return `<section class="dp-section ${isHero ? 'dp-hero' : ''} ${isCta ? 'dp-cta-section' : ''}" style="background:${sectionBg};color:${titleColor};">
    ${sec.eyebrow ? `<div class="dp-eyebrow" style="color:${isHero || isCta ? theme.heroSubtext : accent};">${escapeHtml(sec.eyebrow)}</div>` : ''}
    ${sec.metricBadge ? `<div class="dp-badge" style="background:${badgeBg};color:${badgeColor};">${escapeHtml(sec.metricBadge)}</div>` : ''}
    <h2 class="dp-headline" style="color:${titleColor};">${escapeHtml(sec.headline)}</h2>
    ${sec.subheadline ? `<p class="dp-subheadline" style="color:${subColor};">${escapeHtml(sec.subheadline)}</p>` : ''}
    ${imageHtml}
    ${sec.body ? `<p class="dp-body" style="color:${subColor};">${escapeHtml(sec.body)}</p>` : ''}
    ${bulletsHtml}
    ${ctaHtml}
  </section>`;
}

export function buildDetailPageHtml(
  plan: DetailPagePlan,
  options?: { includePromptNotes?: boolean; fragmentOnly?: boolean }
): string {
  const includePromptNotes = options?.includePromptNotes ?? false;
  const fragmentOnly = options?.fragmentOnly ?? false;
  const theme = getDetailPageTheme(plan.themeId);
  const accent = resolveAccent(plan, theme);
  const width = plan.canvasWidth || 860;

  const css = `
.dp-root {
  max-width: ${width}px;
  margin: 0 auto;
  background: ${theme.pageBg};
  color: ${theme.textPrimary};
  font-family: "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif;
  line-height: 1.65;
  word-break: keep-all;
  box-shadow: 0 12px 40px rgba(15, 23, 42, 0.08);
}
.dp-root *, .dp-root *::before, .dp-root *::after { box-sizing: border-box; }
.dp-section {
  padding: 64px 48px;
  text-align: center;
  border-bottom: 1px solid ${theme.borderColor};
}
.dp-hero { padding: 84px 48px 72px; }
.dp-cta-section { padding: 76px 48px; border-bottom: none; }
.dp-eyebrow {
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  margin-bottom: 14px;
}
.dp-badge {
  display: inline-block;
  padding: 7px 18px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 18px;
}
.dp-headline {
  margin: 0 auto 16px;
  max-width: 720px;
  font-size: 36px;
  font-weight: 800;
  line-height: 1.28;
  letter-spacing: -0.02em;
  text-wrap: balance;
}
.dp-hero .dp-headline { font-size: 42px; }
.dp-subheadline {
  margin: 0 auto 28px;
  max-width: 680px;
  font-size: 18px;
  font-weight: 500;
  line-height: 1.55;
  text-wrap: pretty;
}
.dp-body {
  margin: 24px auto 0;
  max-width: 680px;
  font-size: 16px;
  line-height: 1.75;
  text-wrap: pretty;
}
.dp-media {
  margin: 28px auto 8px;
  border-radius: 20px;
  overflow: hidden;
  border: 1px solid rgba(148, 163, 184, 0.25);
}
.dp-media img {
  display: block;
  width: 100%;
  height: auto;
}
.dp-media-placeholder {
  margin: 28px auto 8px;
  padding: 36px 28px;
  border-radius: 20px;
  border: 1.5px dashed ${theme.borderColor};
  background: ${theme.isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.03)'};
}
.dp-media-tag {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  opacity: 0.7;
  margin-bottom: 10px;
}
.dp-media-metric {
  font-size: 22px;
  font-weight: 800;
  margin-bottom: 12px;
}
.dp-media-prompt {
  margin: 0 auto;
  max-width: 620px;
  font-size: 12px;
  opacity: 0.72;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.dp-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-top: 32px;
  text-align: left;
}
.dp-card {
  background: ${theme.cardBg};
  border: 1px solid ${theme.borderColor};
  border-radius: 16px;
  padding: 22px 24px;
}
.dp-hero .dp-card, .dp-cta-section .dp-card {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.18);
}
.dp-card-num {
  display: inline-block;
  font-size: 12px;
  font-weight: 800;
  color: ${accent};
  margin-bottom: 8px;
}
.dp-card-text {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.55;
  text-wrap: pretty;
}
.dp-compare {
  margin-top: 30px;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid ${theme.borderColor};
  text-align: left;
}
.dp-compare-row {
  display: grid;
  grid-template-columns: 180px 1fr;
  border-bottom: 1px solid ${theme.borderColor};
}
.dp-compare-row:last-child { border-bottom: none; }
.dp-compare-key {
  padding: 16px 20px;
  font-size: 14px;
  font-weight: 800;
  background: ${theme.cardBg};
}
.dp-compare-val {
  padding: 16px 20px;
  font-size: 15px;
  font-weight: 500;
  background: ${theme.surfaceBg};
  color: ${theme.textPrimary};
}
.dp-list {
  list-style: none;
  padding: 0;
  margin: 28px auto 0;
  max-width: 680px;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.dp-list-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 15px 18px;
  border-radius: 14px;
  background: ${theme.cardBg};
  border: 1px solid ${theme.borderColor};
  font-size: 15px;
  font-weight: 600;
  line-height: 1.55;
  text-wrap: pretty;
}
.dp-hero .dp-list-item, .dp-cta-section .dp-list-item {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}
.dp-check {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: ${accent};
  color: #ffffff;
  font-size: 12px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-top: 2px;
}
.dp-cta-wrap { margin-top: 32px; }
.dp-cta-btn {
  display: inline-block;
  padding: 16px 36px;
  border-radius: 999px;
  background: ${accent};
  color: #ffffff;
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.01em;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.22);
}
.dp-cta-section .dp-cta-btn {
  background: #ffffff;
  color: ${theme.heroBgStart};
}
@media (max-width: 640px) {
  .dp-section { padding: 44px 22px; }
  .dp-headline, .dp-hero .dp-headline { font-size: 26px; }
  .dp-subheadline { font-size: 15px; }
  .dp-grid { grid-template-columns: 1fr; }
  .dp-compare-row { grid-template-columns: 1fr; }
}
`.trim();

  const sectionsHtml = plan.sections
    .map((sec, idx) => renderHtmlSection(sec, idx, theme, accent, includePromptNotes))
    .join('\n');

  const fragment = `<style>\n${css}\n</style>\n<div class="dp-root">\n${sectionsHtml}\n</div>`;
  if (fragmentOnly) {
    return fragment;
  }

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(plan.productName || '상세페이지')}</title>
  <style>
    body { margin: 0; padding: 24px 0; background: #e2e8f0; }
    ${css}
  </style>
</head>
<body>
  <main class="dp-root">
    ${sectionsHtml}
  </main>
</body>
</html>`;
}

// ============================================================================
// Pure HTML5 Canvas 2D PNG Exporter (Full Vertical Sheet & Individual Section)
// ============================================================================

const CANVAS_FONT =
  '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif';

function loadImage(dataUrl: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  const paragraphs = text.split(/\r?\n/);

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }

    const words = trimmed.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
        continue;
      }

      if (current) {
        lines.push(current);
        current = '';
      }

      // Break long Korean/URL tokens cleanly by character if wider than maxWidth
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of Array.from(word)) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }

    if (current) lines.push(current);
  }

  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

interface MeasuredSection {
  section: DetailPageSection;
  index: number;
  height: number;
  image: HTMLImageElement | null;
  imageRenderHeight: number;
  headlineLines: string[];
  subLines: string[];
  bodyLines: string[];
  bulletWrapped: string[][];
}

function measureSection(
  ctx: CanvasRenderingContext2D,
  sec: DetailPageSection,
  index: number,
  width: number,
  image: HTMLImageElement | null
): MeasuredSection {
  const padX = 56;
  const contentW = width - padX * 2;
  const isHero = sec.type === 'hero' || sec.visualLayout === 'hero-banner';
  let h = isHero ? 84 : 68;

  if (sec.eyebrow) h += 28;
  if (sec.metricBadge) h += 52;

  ctx.font = `800 ${isHero ? 42 : 35}px ${CANVAS_FONT}`;
  const headlineLines = wrapCanvasText(ctx, sec.headline || '', contentW);
  h += headlineLines.length * (isHero ? 54 : 46) + 14;

  ctx.font = `500 19px ${CANVAS_FONT}`;
  const subLines = sec.subheadline ? wrapCanvasText(ctx, sec.subheadline, contentW - 24) : [];
  if (subLines.length > 0) h += subLines.length * 30 + 18;

  let imageRenderHeight = 0;
  if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
    const ratio = image.naturalHeight / image.naturalWidth;
    imageRenderHeight = Math.min(Math.round(contentW * ratio), Math.round(contentW * 1.25));
    h += imageRenderHeight + 30;
  }

  ctx.font = `400 17px ${CANVAS_FONT}`;
  const bodyLines = sec.body ? wrapCanvasText(ctx, sec.body, contentW - 24) : [];
  if (bodyLines.length > 0) h += bodyLines.length * 29 + 24;

  const bulletWrapped: string[][] = [];
  if (sec.bullets.length > 0) {
    if (sec.visualLayout === 'metric-grid') {
      const colW = (contentW - 18) / 2 - 44;
      ctx.font = `600 16px ${CANVAS_FONT}`;
      sec.bullets.forEach((b) => bulletWrapped.push(wrapCanvasText(ctx, b, colW)));
      for (let i = 0; i < bulletWrapped.length; i += 2) {
        const leftLines = bulletWrapped[i]?.length || 1;
        const rightLines = bulletWrapped[i + 1]?.length || 0;
        const rowLines = Math.max(leftLines, rightLines);
        h += rowLines * 24 + 62 + 16;
      }
      h += 12;
    } else {
      ctx.font = `600 16px ${CANVAS_FONT}`;
      sec.bullets.forEach((b) => bulletWrapped.push(wrapCanvasText(ctx, b, contentW - 76)));
      bulletWrapped.forEach((lines) => {
        h += lines.length * 25 + 32 + 12;
      });
      h += 12;
    }
  }

  if (sec.ctaText) {
    h += 76;
  }

  h += isHero ? 74 : 60;

  return {
    section: sec,
    index,
    height: h,
    image,
    imageRenderHeight,
    headlineLines,
    subLines,
    bodyLines,
    bulletWrapped,
  };
}

function drawMeasuredSection(
  ctx: CanvasRenderingContext2D,
  measured: MeasuredSection,
  offsetY: number,
  width: number,
  theme: DetailPageTheme,
  accent: string
) {
  const { section: sec, index, height, image, imageRenderHeight } = measured;
  const padX = 56;
  const contentW = width - padX * 2;
  const centerX = width / 2;
  const isHero = sec.type === 'hero' || sec.visualLayout === 'hero-banner';
  const isCta = sec.type === 'cta' || sec.visualLayout === 'cta-box';

  // Section background
  ctx.save();
  if (isHero || isCta) {
    const grad = ctx.createLinearGradient(0, offsetY, width, offsetY + height);
    grad.addColorStop(0, theme.heroBgStart);
    grad.addColorStop(1, isCta ? accent : theme.heroBgEnd);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = index % 2 === 1 ? theme.altSurfaceBg : theme.surfaceBg;
  }
  ctx.fillRect(0, offsetY, width, height);

  const titleColor = isHero || isCta ? theme.heroText : theme.textPrimary;
  const subColor = isHero || isCta ? theme.heroSubtext : theme.textSecondary;

  let y = offsetY + (isHero ? 84 : 68);

  // Eyebrow
  if (sec.eyebrow) {
    ctx.font = `800 13px ${CANVAS_FONT}`;
    ctx.fillStyle = isHero || isCta ? theme.heroSubtext : accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(sec.eyebrow.toUpperCase(), centerX, y);
    y += 28;
  }

  // Metric Badge pill
  if (sec.metricBadge) {
    ctx.font = `700 15px ${CANVAS_FONT}`;
    const pillTextW = Math.min(ctx.measureText(sec.metricBadge).width, contentW - 40);
    const pillW = pillTextW + 38;
    const pillH = 36;
    drawRoundedRect(ctx, centerX - pillW / 2, y, pillW, pillH, 18);
    ctx.fillStyle = isHero || isCta ? 'rgba(255,255,255,0.16)' : theme.badgeBg;
    ctx.fill();
    ctx.fillStyle = isHero || isCta ? '#ffffff' : accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sec.metricBadge, centerX, y + pillH / 2 + 1, contentW - 40);
    y += 52;
  }

  // Headline
  const headLineH = isHero ? 54 : 46;
  ctx.font = `800 ${isHero ? 42 : 35}px ${CANVAS_FONT}`;
  ctx.fillStyle = titleColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const line of measured.headlineLines) {
    ctx.fillText(line, centerX, y);
    y += headLineH;
  }
  y += 14;

  // Subheadline
  if (measured.subLines.length > 0) {
    ctx.font = `500 19px ${CANVAS_FONT}`;
    ctx.fillStyle = subColor;
    for (const line of measured.subLines) {
      ctx.fillText(line, centerX, y);
      y += 30;
    }
    y += 18;
  }

  // Uploaded Image (if provided)
  if (image && imageRenderHeight > 0) {
    ctx.save();
    drawRoundedRect(ctx, padX, y, contentW, imageRenderHeight, 20);
    ctx.clip();
    ctx.drawImage(image, padX, y, contentW, imageRenderHeight);
    ctx.restore();
    drawRoundedRect(ctx, padX, y, contentW, imageRenderHeight, 20);
    ctx.strokeStyle = isHero || isCta ? 'rgba(255,255,255,0.22)' : theme.borderColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    y += imageRenderHeight + 30;
  }

  // Body
  if (measured.bodyLines.length > 0) {
    ctx.font = `400 17px ${CANVAS_FONT}`;
    ctx.fillStyle = subColor;
    ctx.textAlign = 'center';
    for (const line of measured.bodyLines) {
      ctx.fillText(line, centerX, y);
      y += 29;
    }
    y += 24;
  }

  // Bullets
  if (measured.bulletWrapped.length > 0) {
    if (sec.visualLayout === 'metric-grid') {
      const gap = 18;
      const colW = (contentW - gap) / 2;
      for (let i = 0; i < measured.bulletWrapped.length; i += 2) {
        const leftLines = measured.bulletWrapped[i] || [];
        const rightLines = measured.bulletWrapped[i + 1];
        const rowLines = Math.max(leftLines.length, rightLines ? rightLines.length : 0, 1);
        const cardH = rowLines * 24 + 62;

        [leftLines, rightLines].forEach((lines, colIdx) => {
          if (!lines) return;
          const cardX = padX + colIdx * (colW + gap);
          drawRoundedRect(ctx, cardX, y, colW, cardH, 16);
          ctx.fillStyle = isHero || isCta ? 'rgba(255,255,255,0.12)' : theme.cardBg;
          ctx.fill();
          ctx.strokeStyle = isHero || isCta ? 'rgba(255,255,255,0.2)' : theme.borderColor;
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.font = `800 12px ${CANVAS_FONT}`;
          ctx.fillStyle = isHero || isCta ? '#ffffff' : accent;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(`0${i + colIdx + 1}`, cardX + 22, y + 18);

          ctx.font = `600 16px ${CANVAS_FONT}`;
          ctx.fillStyle = titleColor;
          lines.forEach((line, lIdx) => {
            ctx.fillText(line, cardX + 22, y + 40 + lIdx * 24);
          });
        });
        y += cardH + 16;
      }
      y += 12;
    } else {
      for (const lines of measured.bulletWrapped) {
        const itemH = lines.length * 25 + 32;
        drawRoundedRect(ctx, padX, y, contentW, itemH, 14);
        ctx.fillStyle = isHero || isCta ? 'rgba(255,255,255,0.12)' : theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = isHero || isCta ? 'rgba(255,255,255,0.22)' : theme.borderColor;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Check badge circle
        ctx.beginPath();
        ctx.arc(padX + 28, y + itemH / 2, 11, 0, Math.PI * 2);
        ctx.fillStyle = isCta ? '#ffffff' : accent;
        ctx.fill();
        ctx.font = `800 12px ${CANVAS_FONT}`;
        ctx.fillStyle = isCta ? theme.heroBgStart : '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', padX + 28, y + itemH / 2 + 1);

        ctx.font = `600 16px ${CANVAS_FONT}`;
        ctx.fillStyle = titleColor;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        lines.forEach((line, lIdx) => {
          ctx.fillText(line, padX + 52, y + 16 + lIdx * 25);
        });
        y += itemH + 12;
      }
      y += 12;
    }
  }

  // CTA Button
  if (sec.ctaText) {
    ctx.font = `800 18px ${CANVAS_FONT}`;
    const btnW = Math.min(contentW, Math.max(260, ctx.measureText(sec.ctaText).width + 76));
    const btnH = 56;
    drawRoundedRect(ctx, centerX - btnW / 2, y + 8, btnW, btnH, 28);
    ctx.fillStyle = isCta ? '#ffffff' : accent;
    ctx.fill();
    ctx.fillStyle = isCta ? theme.heroBgStart : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sec.ctaText, centerX, y + 8 + btnH / 2 + 1, btnW - 32);
  }

  // Bottom hairline divider
  if (!isCta) {
    ctx.fillStyle = theme.borderColor;
    ctx.fillRect(0, offsetY + height - 1, width, 1);
  }

  ctx.restore();
}

async function renderSectionsToPngBlob(
  plan: DetailPagePlan,
  sections: { section: DetailPageSection; index: number }[]
): Promise<Blob> {
  const theme = getDetailPageTheme(plan.themeId);
  const accent = resolveAccent(plan, theme);
  const width = plan.canvasWidth || 860;

  // Preload uploaded images
  const images = await Promise.all(
    sections.map(({ section }) =>
      isSafeImageDataUrl(section.uploadedImageDataUrl)
        ? loadImage(section.uploadedImageDataUrl!)
        : Promise.resolve(null)
    )
  );

  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) {
    throw new Error('브라우저 Canvas 2D 컨텍스트를 초기화할 수 없습니다.');
  }

  const measuredList = sections.map((entry, idx) =>
    measureSection(measureCtx, entry.section, entry.index, width, images[idx])
  );

  const totalHeight = measuredList.reduce((sum, item) => sum + item.height, 0);
  const scale = totalHeight * 2 <= 16000 ? 2 : 1;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(totalHeight * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('PNG 렌더링용 Canvas를 생성할 수 없습니다.');
  }

  ctx.scale(scale, scale);
  ctx.fillStyle = theme.pageBg;
  ctx.fillRect(0, 0, width, totalHeight);

  let cursorY = 0;
  for (const measured of measuredList) {
    drawMeasuredSection(ctx, measured, cursorY, width, theme, accent);
    cursorY += measured.height;
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG 이미지 인코딩에 실패했습니다.'));
    }, 'image/png');
  });
}

export function renderDetailPageToPng(plan: DetailPagePlan): Promise<Blob> {
  return renderSectionsToPngBlob(
    plan,
    plan.sections.map((section, index) => ({ section, index }))
  );
}

export function renderSectionToPng(plan: DetailPagePlan, sectionIndex: number): Promise<Blob> {
  const section = plan.sections[sectionIndex];
  if (!section) {
    return Promise.reject(new Error('해당 섹션을 찾을 수 없습니다.'));
  }
  return renderSectionsToPngBlob(plan, [{ section, index: sectionIndex }]);
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
