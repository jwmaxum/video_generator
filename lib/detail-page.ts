import type { VideoCategory } from '@/types/video-project';

export type DetailPageSectionType =
  | 'hero'
  | 'pain'
  | 'solution'
  | 'specs'
  | 'comparison'
  | 'usecase'
  | 'faq'
  | 'cta';

export type DetailPageVisualLayout =
  | 'hero-banner'
  | 'split-card'
  | 'metric-grid'
  | 'comparison-table'
  | 'checklist'
  | 'cta-box';

export type DetailPageThemeId =
  | 'smartstore-clean'
  | 'editorial-noir'
  | 'warm-living'
  | 'tech-cyber';

export type DetailPageTone = 'persuasive' | 'premium' | 'friendly' | 'technical';

export interface DetailPageSection {
  id: string;
  order: number;
  type: DetailPageSectionType;
  sectionTitle: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  body: string;
  bullets: string[];
  metricBadge: string;
  ctaText: string;
  visualLayout: DetailPageVisualLayout;
  imagePrompt: string;
  infographicPrompt: string;
  imageAlt: string;
  uploadedImageDataUrl?: string;
}

export interface DetailPagePlan {
  themeId: DetailPageThemeId;
  accentColor: string;
  canvasWidth: 780 | 860 | 1000;
  productName: string;
  targetAudience: string;
  tone: DetailPageTone;
  priceInfo: string;
  sections: DetailPageSection[];
  generatedBy: 'gemini' | 'fallback' | 'manual';
  model?: string;
  updatedAt: string;
}

export interface DetailPageTheme {
  id: DetailPageThemeId;
  name: string;
  subtitle: string;
  pageBg: string;
  surfaceBg: string;
  altSurfaceBg: string;
  cardBg: string;
  borderColor: string;
  textPrimary: string;
  textSecondary: string;
  accentDefault: string;
  heroBgStart: string;
  heroBgEnd: string;
  heroText: string;
  heroSubtext: string;
  badgeBg: string;
  badgeText: string;
  isDark: boolean;
}

export const DETAIL_PAGE_THEMES: Record<DetailPageThemeId, DetailPageTheme> = {
  'smartstore-clean': {
    id: 'smartstore-clean',
    name: '클린 커머스',
    subtitle: '스마트스토어·쿠팡 정석 화이트 톤',
    pageBg: '#ffffff',
    surfaceBg: '#ffffff',
    altSurfaceBg: '#f8fafc',
    cardBg: '#f1f5f9',
    borderColor: '#e2e8f0',
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    accentDefault: '#4f46e5',
    heroBgStart: '#0f172a',
    heroBgEnd: '#1e293b',
    heroText: '#ffffff',
    heroSubtext: '#cbd5e1',
    badgeBg: '#eef2ff',
    badgeText: '#4338ca',
    isDark: false,
  },
  'editorial-noir': {
    id: 'editorial-noir',
    name: '프리미엄 느와르',
    subtitle: '하이엔드 테크·가전 딥 다크 톤',
    pageBg: '#0b1120',
    surfaceBg: '#0f172a',
    altSurfaceBg: '#111c33',
    cardBg: '#1e293b',
    borderColor: '#334155',
    textPrimary: '#f8fafc',
    textSecondary: '#94a3b8',
    accentDefault: '#f59e0b',
    heroBgStart: '#020617',
    heroBgEnd: '#1e1b4b',
    heroText: '#ffffff',
    heroSubtext: '#cbd5e1',
    badgeBg: '#1e293b',
    badgeText: '#fbbf24',
    isDark: true,
  },
  'warm-living': {
    id: 'warm-living',
    name: '라이프스타일 웜',
    subtitle: '리빙·뷰티·푸드 감성 아이보리 톤',
    pageBg: '#fffdf9',
    surfaceBg: '#fffdf9',
    altSurfaceBg: '#faf5ef',
    cardBg: '#f4ebe1',
    borderColor: '#e7d8c9',
    textPrimary: '#292524',
    textSecondary: '#57534e',
    accentDefault: '#c2410c',
    heroBgStart: '#431407',
    heroBgEnd: '#7c2d12',
    heroText: '#fffbeb',
    heroSubtext: '#fed7aa',
    badgeBg: '#ffedd5',
    badgeText: '#9a3412',
    isDark: false,
  },
  'tech-cyber': {
    id: 'tech-cyber',
    name: '테크 스펙',
    subtitle: 'IT·SaaS·공학 인포그래픽 시안 톤',
    pageBg: '#f8fafc',
    surfaceBg: '#ffffff',
    altSurfaceBg: '#f0f9ff',
    cardBg: '#e0f2fe',
    borderColor: '#bae6fd',
    textPrimary: '#0c4a6e',
    textSecondary: '#334155',
    accentDefault: '#0284c7',
    heroBgStart: '#082f49',
    heroBgEnd: '#0369a1',
    heroText: '#f0f9ff',
    heroSubtext: '#bae6fd',
    badgeBg: '#e0f2fe',
    badgeText: '#0369a1',
    isDark: false,
  },
};

export const SECTION_TYPE_META: Record<
  DetailPageSectionType,
  { label: string; defaultTitle: string; defaultLayout: DetailPageVisualLayout; color: string }
> = {
  hero: {
    label: '히어로/훅',
    defaultTitle: '01. 메인 히어로 배너',
    defaultLayout: 'hero-banner',
    color: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  pain: {
    label: '문제 공감',
    defaultTitle: '02. 기존 불편함 공감',
    defaultLayout: 'split-card',
    color: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  solution: {
    label: '핵심 솔루션',
    defaultTitle: '03. 핵심 기술 & 원리',
    defaultLayout: 'split-card',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  specs: {
    label: '스펙/수치',
    defaultTitle: '04. 핵심 스펙 하이라이트',
    defaultLayout: 'metric-grid',
    color: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  comparison: {
    label: '비교 우위',
    defaultTitle: '05. 기존 제품 대비 비교',
    defaultLayout: 'comparison-table',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  usecase: {
    label: '활용/추천',
    defaultTitle: '06. 추천 대상 & 활용 장면',
    defaultLayout: 'checklist',
    color: 'bg-violet-100 text-violet-800 border-violet-200',
  },
  faq: {
    label: 'FAQ/신뢰',
    defaultTitle: '07. 자주 묻는 질문 & 체크',
    defaultLayout: 'checklist',
    color: 'bg-slate-200 text-slate-800 border-slate-300',
  },
  cta: {
    label: '혜택/CTA',
    defaultTitle: '08. 구매 혜택 & 마무리 CTA',
    defaultLayout: 'cta-box',
    color: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
  },
};

export const DETAIL_PAGE_TONES: { id: DetailPageTone; label: string; desc: string }[] = [
  { id: 'persuasive', label: '구매 전환형', desc: '후킹·공감·수치 설득 중심 (스마트스토어/와디즈)' },
  { id: 'premium', label: '프리미엄 감성', desc: '절제된 카피와 브랜드 신뢰감 강조' },
  { id: 'friendly', label: '친근한 공감형', desc: '일상 언어와 쉬운 비유로 부담 없는 설득' },
  { id: 'technical', label: '스펙·데이터형', desc: '정량 수치·구조·원리 중심의 전문 설명' },
];

export const VALID_SECTION_TYPES: DetailPageSectionType[] = [
  'hero',
  'pain',
  'solution',
  'specs',
  'comparison',
  'usecase',
  'faq',
  'cta',
];

export const VALID_VISUAL_LAYOUTS: DetailPageVisualLayout[] = [
  'hero-banner',
  'split-card',
  'metric-grid',
  'comparison-table',
  'checklist',
  'cta-box',
];

export function isValidHexColor(color: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(color);
}

export function isSafeImageDataUrl(value?: string): boolean {
  if (!value) return false;
  return /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value);
}

export function getDetailPageTheme(themeId?: string): DetailPageTheme {
  if (themeId && themeId in DETAIL_PAGE_THEMES) {
    return DETAIL_PAGE_THEMES[themeId as DetailPageThemeId];
  }
  return DETAIL_PAGE_THEMES['smartstore-clean'];
}

export function createBlankDetailSection(
  order: number,
  type: DetailPageSectionType = 'solution'
): DetailPageSection {
  const meta = SECTION_TYPE_META[type];
  const padded = String(order).padStart(2, '0');
  return {
    id: `dp-sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    order,
    type,
    sectionTitle: `${padded}. ${meta.label}`,
    eyebrow: `POINT ${padded}`,
    headline: '핵심 가치를 한 문장으로 강조하세요',
    subheadline: '원천 자료의 핵심 수치와 차별화 포인트를 짧게 요약합니다.',
    body: '고객이 바로 체감할 수 있는 구체적인 장점과 근거를 2~3문장으로 작성하세요.',
    bullets: ['핵심 특장점 1', '핵심 특장점 2', '핵심 특장점 3'],
    metricBadge: '핵심 수치 입력',
    ctaText: type === 'cta' || type === 'hero' ? '지금 바로 혜택 확인하기' : '',
    visualLayout: meta.defaultLayout,
    imagePrompt:
      'Vertical 4:5 Korean e-commerce detail page hero studio photography, clean commercial lighting, sharp product focus, subtle negative space at top for Korean headline typography, ultra-detailed 8k',
    infographicPrompt:
      'Clean Korean e-commerce infographic callout arrows and rounded spec badge highlighting key numbers with minimal sans-serif typography, high readability on mobile',
    imageAlt: `${meta.label} 비주얼 이미지`,
  };
}

export function normalizeDetailPageSections(rawSections: unknown): DetailPageSection[] {
  if (!Array.isArray(rawSections)) return [];

  return rawSections
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 12)
    .map((item, idx) => {
      const order = idx + 1;
      const rawType = typeof item.type === 'string' ? item.type : 'solution';
      const type: DetailPageSectionType = VALID_SECTION_TYPES.includes(
        rawType as DetailPageSectionType
      )
        ? (rawType as DetailPageSectionType)
        : 'solution';
      const rawLayout = typeof item.visualLayout === 'string' ? item.visualLayout : '';
      const visualLayout: DetailPageVisualLayout = VALID_VISUAL_LAYOUTS.includes(
        rawLayout as DetailPageVisualLayout
      )
        ? (rawLayout as DetailPageVisualLayout)
        : SECTION_TYPE_META[type].defaultLayout;

      const bullets = Array.isArray(item.bullets)
        ? item.bullets
            .map((b) => (typeof b === 'string' ? b.trim() : ''))
            .filter(Boolean)
            .slice(0, 6)
        : [];

      const uploadedImageDataUrl =
        typeof item.uploadedImageDataUrl === 'string' && isSafeImageDataUrl(item.uploadedImageDataUrl)
          ? item.uploadedImageDataUrl
          : undefined;

      const trimText = (val: unknown, maxLen: number, fallback = '') =>
        typeof val === 'string' ? val.trim().slice(0, maxLen) : fallback;

      const padded = String(order).padStart(2, '0');
      return {
        id: trimText(item.id, 64, `dp-sec-${order}-${Date.now()}`),
        order,
        type,
        sectionTitle: trimText(item.sectionTitle, 80, `${padded}. ${SECTION_TYPE_META[type].label}`),
        eyebrow: trimText(item.eyebrow, 80, `POINT ${padded}`),
        headline: trimText(item.headline, 140, '핵심 헤드라인을 입력하세요'),
        subheadline: trimText(item.subheadline, 200, ''),
        body: trimText(item.body, 1200, ''),
        bullets,
        metricBadge: trimText(item.metricBadge, 80, ''),
        ctaText: trimText(item.ctaText, 80, ''),
        visualLayout,
        imagePrompt: trimText(item.imagePrompt, 1200, ''),
        infographicPrompt: trimText(item.infographicPrompt, 1000, ''),
        imageAlt: trimText(item.imageAlt, 140, `${SECTION_TYPE_META[type].label} 이미지`),
        uploadedImageDataUrl,
      };
    });
}

function extractProductName(sourceContent: string, title: string): string {
  const bracketMatch = sourceContent.match(/\[(?:제품명|서비스명|상품명|주제)\]\s*[:：]\s*([^\n\r]+)/);
  if (bracketMatch?.[1]) {
    return bracketMatch[1].trim().slice(0, 60);
  }
  const firstLine = sourceContent
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*#\d.)\s]+/, '').trim())
    .find((line) => line.length >= 2 && line.length <= 60);
  return (title?.trim() || firstLine || '프리미엄 상품').slice(0, 60);
}

function extractPriceInfo(sourceContent: string, keyHighlights: string): string {
  const combined = `${sourceContent}\n${keyHighlights}`;
  const priceLine = combined
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => /(?:원|만원|할인|특가|펀딩|증정|무료배송|혜택|가격)/.test(line));
  if (priceLine) {
    return priceLine.replace(/^[\d.)\-*\s]+/, '').replace(/^\[[^\]]+\]\s*[:：]?\s*/, '').trim().slice(0, 90);
  }
  return '지금 구매 시 런칭 특별 혜택 제공';
}

function extractFeatureLines(sourceContent: string, keyHighlights: string): string[] {
  const lines = sourceContent
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 6 && !/^\[(?:제품명|서비스명|상품명|스펙 및 특장점)\]/i.test(line))
    .map((line) => line.replace(/^[\d.)\-*•\s]+/, '').trim())
    .filter(Boolean);

  const highlightItems = keyHighlights
    .split(/[,/\n|]+/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 2);

  const merged = [...lines];
  for (const h of highlightItems) {
    if (!merged.some((line) => line.includes(h))) {
      merged.push(h);
    }
  }
  return merged;
}

function extractMetricBadges(sourceContent: string, keyHighlights: string): string[] {
  const fromHighlights = keyHighlights
    .split(/[,/\n|]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const regexMatches =
    sourceContent.match(/[±~]?\d+(?:[.,]\d+)?\s*(?:%|g|kg|ml|L|시간|초|분|배|원|만원|명|중|단|mm|cm|°C|W|mAh)/gi) || [];

  const unique: string[] = [];
  for (const candidate of [...fromHighlights, ...regexMatches.map((m) => m.trim())]) {
    if (candidate && !unique.includes(candidate)) {
      unique.push(candidate);
    }
  }
  return unique;
}

export function buildFallbackDetailPage(params: {
  title: string;
  sourceContent: string;
  keyHighlights?: string;
  category?: VideoCategory;
  tone?: DetailPageTone;
  targetAudience?: string;
  themeId?: DetailPageThemeId;
  canvasWidth?: 780 | 860 | 1000;
}): DetailPagePlan {
  const {
    title,
    sourceContent,
    keyHighlights = '',
    category = 'product',
    tone = 'persuasive',
    targetAudience = '합리적인 성능과 실사용 만족도를 중시하는 고객',
    themeId = category === 'tech' ? 'tech-cyber' : 'smartstore-clean',
    canvasWidth = 860,
  } = params;

  const productName = extractProductName(sourceContent, title);
  const priceInfo = extractPriceInfo(sourceContent, keyHighlights);
  const features = extractFeatureLines(sourceContent, keyHighlights);
  const metrics = extractMetricBadges(sourceContent, keyHighlights);

  const f1 = features[0] || `${productName}의 핵심 기술과 완성도 높은 설계`;
  const f2 = features[1] || '일상 사용 환경에서 검증된 뛰어난 효율과 내구성';
  const f3 = features[2] || '사용 편의성을 극대화한 스마트 디테일 설계';
  const f4 = features[3] || '안심하고 오래 사용할 수 있는 소재 및 마감 품질';

  const m1 = metrics[0] || '핵심 스펙 검증';
  const m2 = metrics[1] || '체감 성능 업그레이드';
  const m3 = metrics[2] || '정밀 디테일 설계';
  const m4 = metrics[3] || priceInfo.slice(0, 24);

  const styleDescriptorByCategory: Record<VideoCategory, string> = {
    product: 'studio commercial product photography, crisp softbox lighting, subtle shadows, minimalist editorial backdrop',
    service: 'clean SaaS UI mockup showcase, modern isometric interface cards, soft daylight office atmosphere',
    tech: 'precision hardware macro photography, technical cutaway aesthetic, sleek metallic reflections',
    knowledge: 'editorial infographic visual, clean architectural composition, crisp visual storytelling',
    architecture: 'architectural space photography, material texture close-up, natural daylight geometry',
    general: 'modern Korean e-commerce editorial photography, clean studio composition, bright refined lighting',
  };
  const visualStyle = styleDescriptorByCategory[category] || styleDescriptorByCategory.general;
  const theme = getDetailPageTheme(themeId);

  const toneSuffix =
    tone === 'premium'
      ? '타협 없는 완성도로 일상의 기준을 높입니다.'
      : tone === 'technical'
      ? '객관적인 수치와 구조 설계로 성능 차이를 증명합니다.'
      : tone === 'friendly'
      ? '매일 쓰는 순간마다 기분 좋은 차이를 바로 느끼실 수 있어요.'
      : '한 번 비교해 보시면 왜 많은 분들이 선택하는지 바로 확인됩니다.';

  const sections: DetailPageSection[] = [
    {
      id: 'dp-sec-1',
      order: 1,
      type: 'hero',
      sectionTitle: '01. 메인 히어로 배너',
      eyebrow: 'OFFICIAL DETAIL PAGE',
      headline: `${productName}, 이제 기준으로 선택하세요`,
      subheadline: `${m1} · ${m2} — ${toneSuffix}`,
      body: `${f1}. 원천 스펙 그대로 과장 없이 핵심 성능만 담았습니다.`,
      bullets: [m1, m2, m3].filter(Boolean),
      metricBadge: m1,
      ctaText: '핵심 스펙 & 혜택 바로 보기',
      visualLayout: 'hero-banner',
      imagePrompt: `Hero vertical banner (4:5) featuring ${productName}, ${visualStyle}, generous clean space at top for Korean headline overlay, dramatic rim highlight, 8k ultra sharp`,
      infographicPrompt: `Premium Korean e-commerce hero overlay with floating rounded badge "${m1}" and subtle callout indicator pointing to key design detail`,
      imageAlt: `${productName} 메인 히어로 이미지`,
    },
    {
      id: 'dp-sec-2',
      order: 2,
      type: 'pain',
      sectionTitle: '02. 기존 불편함 공감',
      eyebrow: 'CHECK POINT',
      headline: '혹시 이런 불편함 때문에 망설이고 계셨나요?',
      subheadline: '기존 방식에서 반복되던 아쉬움을 정확히 짚었습니다.',
      body: `겉보기엔 비슷해 보여도 실제 사용하다 보면 무게·성능·관리 불편함이 금세 드러납니다. ${targetAudience}라면 반드시 따져봐야 할 핵심 기준부터 점검해 보세요.`,
      bullets: [
        '기대보다 아쉬운 기본 성능과 금방 떨어지는 체감 만족도',
        '매일 쓰기에는 부담스러운 무게·크기 또는 번거로운 사용 과정',
        '스펙만 그럴듯하고 실제 사용 디테일이 부족한 기존 제품',
      ],
      metricBadge: '기존 방식의 3가지 한계',
      ctaText: '',
      visualLayout: 'split-card',
      imagePrompt: `Relatable everyday lifestyle scene illustrating frustration with an ordinary bulky product in daily routine, muted cool desaturated tones, vertical 4:5 e-commerce storytelling photo`,
      infographicPrompt: `Three clean numbered pain-point callout tags in Korean with subtle warning icons and soft shadow cards`,
      imageAlt: '기존 제품 사용 시 겪는 불편함 공감 이미지',
    },
    {
      id: 'dp-sec-3',
      order: 3,
      type: 'solution',
      sectionTitle: '03. 핵심 기술 & 해결 원리',
      eyebrow: 'CORE SOLUTION 01',
      headline: `차이를 만드는 핵심 설계 — ${m1}`,
      subheadline: f1,
      body: `${f1}. ${f2}. 구조 단계부터 불필요한 요소를 덜어내고 본질적인 사용 경험에 집중했습니다.`,
      bullets: [f1, f2],
      metricBadge: m1,
      ctaText: '',
      visualLayout: 'split-card',
      imagePrompt: `Detailed macro close-up and technical cutaway visualization of ${productName} showcasing core engineering structure, ${visualStyle}, vertical 4:5 ratio, ultra crisp texture`,
      infographicPrompt: `Clean Korean technical callout lines pointing to internal structure layers with concise spec badge "${m1}"`,
      imageAlt: `${productName} 핵심 기술 구조 이미지`,
    },
    {
      id: 'dp-sec-4',
      order: 4,
      type: 'specs',
      sectionTitle: '04. 핵심 스펙 하이라이트',
      eyebrow: 'KEY SPECIFICATIONS',
      headline: '숫자와 스펙으로 확인하는 압도적 디테일',
      subheadline: '원천 자료에 명시된 핵심 특장점을 한눈에 정리했습니다.',
      body: `${f3}. ${f4}. 실제 구매 전 꼭 확인해야 할 핵심 사양을 투명하게 공개합니다.`,
      bullets: features.slice(0, 4).length > 0 ? features.slice(0, 4) : [f1, f2, f3, f4],
      metricBadge: `${m1} · ${m2}`,
      ctaText: '',
      visualLayout: 'metric-grid',
      imagePrompt: `Clean modular 2x2 studio flat-lay composition showing four key detail angles of ${productName}, neutral light gray studio backdrop, commercial product sheet aesthetic, vertical 4:5`,
      infographicPrompt: `4-card Korean spec infographic grid displaying "${m1}", "${m2}", "${m3}" with minimal icons and crisp typographic hierarchy`,
      imageAlt: `${productName} 핵심 스펙 인포그래픽`,
    },
    {
      id: 'dp-sec-5',
      order: 5,
      type: 'comparison',
      sectionTitle: '05. 기존 제품 대비 비교',
      eyebrow: 'WHY CHOOSE THIS',
      headline: '일반 제품과 무엇이 다른가요?',
      subheadline: '핵심 기준별로 비교하면 선택이 명확해집니다.',
      body: `${productName}은(는) 단순히 한 가지 수치만 강조하지 않고, 실사용 전 구간에서 균형 잡힌 업그레이드를 제공합니다.`,
      bullets: [
        `핵심 성능 | 일반 제품: 기본 수준 → ${productName}: ${m1}`,
        `지속/효율 | 일반 제품: 짧은 유지력 → ${productName}: ${m2}`,
        `디테일/안전 | 일반 제품: 기본 마감 → ${productName}: ${m3}`,
      ],
      metricBadge: '한눈에 보는 비교표',
      ctaText: '',
      visualLayout: 'comparison-table',
      imagePrompt: `Side-by-side clean studio comparison shot: outdated ordinary item on the left in muted lighting vs sleek ${productName} on the right under crisp studio spotlight, vertical 4:5`,
      infographicPrompt: `Clean two-column Korean comparison table highlighting advantages of ${productName} in accent color with checkmarks`,
      imageAlt: `기존 제품과 ${productName} 비교 이미지`,
    },
    {
      id: 'dp-sec-6',
      order: 6,
      type: 'usecase',
      sectionTitle: '06. 추천 대상 & 활용 장면',
      eyebrow: 'RECOMMENDED FOR',
      headline: '이런 분들께 특히 강력 추천합니다',
      subheadline: `${targetAudience}의 일상에 자연스럽게 스며듭니다.`,
      body: `${f3}. 출근·업무·여가 등 다양한 환경에서 번거로움 없이 바로 체감할 수 있도록 설계했습니다.`,
      bullets: [
        `${m1} 등 실질적인 스펙 차이를 직접 체감하고 싶은 분`,
        '매일 자주 사용하는 만큼 내구성과 관리 편의성을 중시하는 분',
        '불필요한 시행착오 없이 검증된 완성도의 제품을 찾는 분',
      ],
      metricBadge: '실사용 맞춤 추천',
      ctaText: '',
      visualLayout: 'checklist',
      imagePrompt: `Warm natural lifestyle collage photography showing ${productName} used effortlessly in modern desk, daily commute, and home settings, authentic Korean editorial vibe, vertical 4:5`,
      infographicPrompt: `Minimal Korean checklist cards with subtle lifestyle tags and clean checkmark badges`,
      imageAlt: `${productName} 활용 장면 이미지`,
    },
    {
      id: 'dp-sec-7',
      order: 7,
      type: 'faq',
      sectionTitle: '07. 자주 묻는 질문 & 구매 전 체크',
      eyebrow: 'FAQ & TRUST',
      headline: '구매 전 가장 많이 궁금해하시는 내용',
      subheadline: '사용·관리·구성품 관련 핵심 질문을 미리 정리했습니다.',
      body: `${f4}. 추가 문의 사항은 판매 페이지 Q&A를 통해 빠르게 안내해 드립니다.`,
      bullets: [
        `Q. 가장 큰 차별화 포인트는 무엇인가요? / A. ${f1}`,
        `Q. 관리나 세척, 사용 방법은 어렵지 않나요? / A. ${f4}`,
        `Q. 구성품과 혜택은 어떻게 되나요? / A. ${priceInfo}`,
      ],
      metricBadge: '안심 체크리스트',
      ctaText: '',
      visualLayout: 'checklist',
      imagePrompt: `Clean overhead studio shot of ${productName} neatly arranged with full package box and accessories on pure light neutral surface, trustworthy commercial look, vertical 4:5`,
      infographicPrompt: `Clean Korean Q&A accordion-style graphic blocks with calm typography and numbered badges`,
      imageAlt: `${productName} 구성품 및 FAQ 안내 이미지`,
    },
    {
      id: 'dp-sec-8',
      order: 8,
      type: 'cta',
      sectionTitle: '08. 구매 혜택 & 마무리 CTA',
      eyebrow: 'SPECIAL OFFER',
      headline: `${productName}, 지금 가장 좋은 조건으로 만나보세요`,
      subheadline: priceInfo,
      body: `${m1}, ${m2}까지 모두 갖춘 완성도. 준비된 혜택이 마감되기 전에 지금 바로 확인해 보세요.`,
      bullets: [priceInfo, `핵심 강점: ${m1} / ${m2}`, '꼼꼼한 검수 및 안전 포장 출고'],
      metricBadge: m4,
      ctaText: '지금 혜택가로 구매하기',
      visualLayout: 'cta-box',
      imagePrompt: `Aspirational closing hero shot of ${productName} on a refined minimalist pedestal with soft warm rim glow and clean gift-ready presentation, vertical 4:5 commercial poster`,
      infographicPrompt: `High-contrast Korean promotional offer banner displaying "${priceInfo}" with sleek call-to-action button graphic`,
      imageAlt: `${productName} 특별 혜택 마무리 배너`,
    },
  ];

  return {
    themeId: theme.id,
    accentColor: theme.accentDefault,
    canvasWidth,
    productName,
    targetAudience,
    tone,
    priceInfo,
    sections,
    generatedBy: 'fallback',
    updatedAt: new Date().toISOString(),
  };
}
