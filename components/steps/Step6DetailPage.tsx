'use client';

import React, { useState, useRef } from 'react';
import { VideoProject } from '@/types/video-project';
import {
  buildFallbackDetailPage,
  createBlankDetailSection,
  DETAIL_PAGE_THEMES,
  DETAIL_PAGE_TONES,
  getDetailPageTheme,
  isSafeImageDataUrl,
  isValidHexColor,
  SECTION_TYPE_META,
  VALID_SECTION_TYPES,
  VALID_VISUAL_LAYOUTS,
} from '@/lib/detail-page';
import type {
  DetailPagePlan,
  DetailPageSection,
  DetailPageSectionType,
  DetailPageThemeId,
  DetailPageTone,
  DetailPageVisualLayout,
} from '@/lib/detail-page';
import {
  buildAllImagePromptsText,
  buildDetailPageHtml,
  buildDetailPageMarkdown,
  renderDetailPageToPng,
  renderSectionToPng,
  triggerBlobDownload,
} from '@/lib/detail-page-export';
import {
  Sparkles,
  Copy,
  Check,
  Download,
  FileCode2,
  Image as ImageIcon,
  FileText,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  X,
  RefreshCw,
  AlertCircle,
  Layers,
  Eye,
  Wand2,
  Palette,
} from 'lucide-react';

interface Step6DetailPageProps {
  project: VideoProject;
  onUpdateProject: (updates: Partial<VideoProject>) => void;
  onGoToStep1: () => void;
}

const LAYOUT_LABELS: Record<DetailPageVisualLayout, string> = {
  'hero-banner': '히어로 배너',
  'split-card': '스토리 카드',
  'metric-grid': '2열 스펙 그리드',
  'comparison-table': '비교표',
  checklist: '체크리스트 / FAQ',
  'cta-box': '강조 CTA 박스',
};

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

function sanitizeFilename(input: string): string {
  const cleaned = input.replace(/[\\/:*?"<>|]+/g, '_').trim();
  return cleaned || 'detail_page';
}

export function Step6DetailPage({
  project,
  onUpdateProject,
  onGoToStep1,
}: Step6DetailPageProps) {
  const [tone, setTone] = useState<DetailPageTone>(project.detailPage?.tone || 'persuasive');
  const [targetAudience, setTargetAudience] = useState<string>(
    project.detailPage?.targetAudience || '실사용 성능과 가성비를 꼼꼼히 비교하는 온라인 구매 고객'
  );
  const [sectionCount, setSectionCount] = useState<number>(
    project.detailPage?.sections?.length || 8
  );
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    project.detailPage?.sections?.[0]?.id || ''
  );
  const [includePromptSlotsInHtml, setIncludePromptSlotsInHtml] = useState<boolean>(false);
  const [previewMode, setPreviewMode] = useState<'standard' | 'mobile'>('standard');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);
  const [exportingSectionIdx, setExportingSectionIdx] = useState<number | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState<string>('');
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const plan = project.detailPage;
  const theme = getDetailPageTheme(plan?.themeId);
  const accent =
    plan && isValidHexColor(plan.accentColor) ? plan.accentColor : theme.accentDefault;

  const activeSection =
    plan?.sections.find((s) => s.id === selectedSectionId) || plan?.sections[0] || null;
  const activeIndex = activeSection && plan
    ? plan.sections.findIndex((s) => s.id === activeSection.id)
    : -1;

  const announce = (key: string, message: string) => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    setCopiedKey(key);
    setStatusAnnouncement((prev) => (prev === message ? `${message}\u00A0` : message));
    copyTimerRef.current = setTimeout(() => {
      setCopiedKey(null);
      setStatusAnnouncement('');
    }, 2200);
  };

  const copyText = async (text: string, key: string, label: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      announce(key, `${label} 복사 완료`);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
      document.body.append(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        announce(key, `${label} 복사 완료`);
      } catch {
        announce(key, `${label} 복사 실패`);
      } finally {
        textarea.remove();
      }
    }
  };

  const updatePlan = (updates: Partial<DetailPagePlan>) => {
    if (!plan) return;
    onUpdateProject({
      detailPage: {
        ...plan,
        ...updates,
        updatedAt: new Date().toISOString(),
      },
    });
  };

  const updateSection = (sectionId: string, patch: Partial<DetailPageSection>) => {
    if (!plan) return;
    const nextSections = plan.sections.map((sec) =>
      sec.id === sectionId ? { ...sec, ...patch } : sec
    );
    updatePlan({ sections: nextSections });
  };

  const handleGenerate = async (mode: 'api' | 'local') => {
    setErrorMessage(null);
    setWarningMessage(null);

    if (!project.sourceContent?.trim() && !project.keyHighlights?.trim()) {
      setErrorMessage('Step 1 원천 자료 또는 핵심 강조 포인트가 비어 있습니다. 먼저 1단계에서 자료를 입력해주세요.');
      return;
    }

    if (mode === 'local') {
      const generated = buildFallbackDetailPage({
        title: project.title,
        sourceContent: project.sourceContent,
        keyHighlights: project.keyHighlights,
        category: project.category,
        tone,
        targetAudience,
        themeId: plan?.themeId,
        canvasWidth: plan?.canvasWidth || 860,
      });
      onUpdateProject({ detailPage: generated });
      setSelectedSectionId(generated.sections[0]?.id || '');
      setWarningMessage('Step 1 원천 자료를 분석해 로컬 룰 기반으로 상세페이지 기획안을 즉시 생성했습니다.');
      return;
    }

    setIsGenerating(true);
    try {
      const savedApiKey =
        typeof window !== 'undefined' ? localStorage.getItem('GEMINI_API_KEY') || '' : '';
      const response = await fetch('/api/generate-detail-page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: project.title,
          sourceContent: project.sourceContent,
          keyHighlights: project.keyHighlights || '',
          category: project.category,
          tone,
          targetAudience,
          themeId: plan?.themeId || (project.category === 'tech' ? 'tech-cyber' : 'smartstore-clean'),
          canvasWidth: plan?.canvasWidth || 860,
          sectionCount,
          apiKey: savedApiKey,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.detailPage) {
        setErrorMessage(data.error || '상세페이지 기획 생성에 실패했습니다.');
        return;
      }

      const nextPlan: DetailPagePlan = data.detailPage;
      onUpdateProject({ detailPage: nextPlan });
      setSelectedSectionId(nextPlan.sections[0]?.id || '');
      if (data.warning) {
        setWarningMessage(data.warning);
      }
    } catch {
      setErrorMessage('네트워크 오류로 상세페이지 기획을 생성하지 못했습니다.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleMoveSection = (index: number, direction: -1 | 1) => {
    if (!plan) return;
    const target = index + direction;
    if (target < 0 || target >= plan.sections.length) return;
    const copy = [...plan.sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const reordered = copy.map((sec, idx) => ({ ...sec, order: idx + 1 }));
    updatePlan({ sections: reordered });
  };

  const handleAddSection = (type: DetailPageSectionType = 'solution') => {
    if (!plan) return;
    const nextOrder = plan.sections.length + 1;
    const created = createBlankDetailSection(nextOrder, type);
    updatePlan({ sections: [...plan.sections, created] });
    setSelectedSectionId(created.id);
  };

  const handleDeleteSection = (sectionId: string) => {
    if (!plan || plan.sections.length <= 1) return;
    const filtered = plan.sections
      .filter((s) => s.id !== sectionId)
      .map((s, idx) => ({ ...s, order: idx + 1 }));
    updatePlan({ sections: filtered });
    if (selectedSectionId === sectionId) {
      setSelectedSectionId(filtered[0]?.id || '');
    }
  };

  const handleUploadSectionImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !activeSection) return;
    if (!/^image\/(?:png|jpeg|webp|gif)$/i.test(file.type)) {
      setErrorMessage('PNG, JPG, WebP, GIF 형식의 이미지 파일만 첨부할 수 있습니다.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMessage('이미지 크기는 섹션당 4MB 이하로 첨부해주세요.');
      return;
    }
    setErrorMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (isSafeImageDataUrl(result)) {
        updateSection(activeSection.id, { uploadedImageDataUrl: result });
        announce('img-upload', '섹션 이미지 첨부 완료');
      } else {
        setErrorMessage('지원하지 않는 이미지 데이터 형식입니다.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadHtml = () => {
    if (!plan) return;
    const html = buildDetailPageHtml(plan, {
      includePromptNotes: includePromptSlotsInHtml,
      fragmentOnly: false,
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    triggerBlobDownload(blob, `${sanitizeFilename(plan.productName || project.title)}_상세페이지.html`);
    announce('dl-html', 'HTML 파일 다운로드 완료');
  };

  const handleCopyHtmlFragment = () => {
    if (!plan) return;
    const fragment = buildDetailPageHtml(plan, {
      includePromptNotes: includePromptSlotsInHtml,
      fragmentOnly: true,
    });
    copyText(fragment, 'copy-html', '쇼핑몰 HTML 코드');
  };

  const handleDownloadMarkdown = () => {
    if (!plan) return;
    const md = buildDetailPageMarkdown(plan, project.title);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    triggerBlobDownload(blob, `${sanitizeFilename(plan.productName || project.title)}_상세페이지_기획서.md`);
    announce('dl-md', '기획서 Markdown 다운로드 완료');
  };

  const handleDownloadFullPng = async () => {
    if (!plan) return;
    setIsExportingPng(true);
    setErrorMessage(null);
    try {
      const blob = await renderDetailPageToPng(plan);
      triggerBlobDownload(blob, `${sanitizeFilename(plan.productName || project.title)}_상세페이지_전체.png`);
      announce('dl-png', '전체 통이미지 PNG 다운로드 완료');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'PNG 생성 중 오류가 발생했습니다.');
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleDownloadSectionPng = async (index: number) => {
    if (!plan || !plan.sections[index]) return;
    setExportingSectionIdx(index);
    setErrorMessage(null);
    try {
      const blob = await renderSectionToPng(plan, index);
      const sec = plan.sections[index];
      const num = String(index + 1).padStart(2, '0');
      triggerBlobDownload(
        blob,
        `${num}_${sanitizeFilename(sec.sectionTitle)}.png`
      );
      announce(`dl-sec-${index}`, `섹션 ${num} PNG 저장 완료`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '섹션 PNG 저장에 실패했습니다.');
    } finally {
      setExportingSectionIdx(null);
    }
  };

  const handleDownloadAllSlicesPng = async () => {
    if (!plan) return;
    setIsExportingPng(true);
    setErrorMessage(null);
    try {
      for (let i = 0; i < plan.sections.length; i++) {
        const blob = await renderSectionToPng(plan, i);
        const sec = plan.sections[i];
        const num = String(i + 1).padStart(2, '0');
        triggerBlobDownload(blob, `${num}_${sanitizeFilename(sec.sectionTitle)}.png`);
        await new Promise((resolve) => setTimeout(resolve, 180));
      }
      announce('dl-slices', `섹션별 PNG ${plan.sections.length}장 다운로드 완료`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '분할 PNG 저장 중 오류가 발생했습니다.');
    } finally {
      setIsExportingPng(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-12">
      {/* Live status announcer for copy/export actions */}
      <div className="sr-only" role="status" aria-live="polite">
        {statusAnnouncement}
      </div>

      {/* Top Header & Generator Control Card */}
      <section className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">
                STEP 6 · 커머스 확장 모듈
              </span>
              {plan && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    plan.generatedBy === 'gemini'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {plan.generatedBy === 'gemini'
                    ? `Gemini AI (${plan.model || 'gemini-3.8-flash'})`
                    : '로컬 룰 기반 생성'}
                </span>
              )}
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">
              세로형 쇼핑몰 상세페이지 자동화 스튜디오
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Step 1 원천 자료와 핵심 강조 포인트를 기반으로 스마트스토어·쿠팡·와디즈용 세로형 상세페이지 섹션 기획, 카피, 이미지 프롬프트를 생성하고 HTML/PNG로 바로 내보냅니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleGenerate('local')}
              disabled={isGenerating}
              className="btn-secondary flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold disabled:opacity-50"
            >
              <Wand2 className="w-3.5 h-3.5 text-indigo-600" />
              룰 기반 즉시 생성 (무료)
            </button>
            <button
              type="button"
              onClick={() => handleGenerate('api')}
              disabled={isGenerating}
              className="btn-primary flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-50"
            >
              {isGenerating ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {isGenerating ? '상세페이지 기획 생성 중...' : 'AI 상세페이지 자동 생성'}
            </button>
          </div>
        </div>

        {/* Source material summary & Generation parameters */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-slate-200/80">
          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-700">
                연동된 Step 1 원천 자료 ({project.sourceContent?.length || 0}자)
              </span>
              <button
                type="button"
                onClick={onGoToStep1}
                className="text-[11px] font-semibold text-indigo-600 hover:underline"
              >
                1단계 수정 →
              </button>
            </div>
            <p className="text-xs text-slate-600 line-clamp-2 whitespace-pre-line">
              {project.sourceContent?.trim() || '원천 자료가 아직 입력되지 않았습니다.'}
            </p>
            {project.keyHighlights && (
              <p className="text-[11px] text-indigo-700 font-medium mt-1.5 truncate">
                핵심 포인트: {project.keyHighlights}
              </p>
            )}
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">카피 톤앤매너</label>
            <select
              value={tone}
              onChange={(e) => {
                const nextTone = e.target.value as DetailPageTone;
                setTone(nextTone);
                if (plan) updatePlan({ tone: nextTone });
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-400 focus:outline-none"
            >
              {DETAIL_PAGE_TONES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} — {item.desc}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">타깃 고객</label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => {
                setTargetAudience(e.target.value);
                if (plan) updatePlan({ targetAudience: e.target.value });
              }}
              placeholder="예: 출퇴근 직장인, 1인 가구, 미니멀리스트"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-1">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">섹션 수</label>
            <select
              value={sectionCount}
              onChange={(e) => setSectionCount(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-400 focus:outline-none"
            >
              {[5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>
                  {n}개
                </option>
              ))}
            </select>
          </div>
        </div>

        {errorMessage && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}
        {warningMessage && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{warningMessage}</span>
          </div>
        )}
      </section>

      {/* Empty State before first generation */}
      {!plan ? (
        <section className="glass-panel rounded-2xl p-10 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
            <Layers className="w-7 h-7" />
          </div>
          <div className="max-w-lg mx-auto space-y-1.5">
            <h2 className="text-base font-extrabold text-slate-900">
              원천 자료로 세로형 상세페이지 초안을 10초 만에 생성하세요
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              히어로 배너 → 문제 공감 → 핵심 기술 → 스펙 하이라이트 → 비교표 → 활용 추천 → FAQ → 구매 CTA까지
              쇼핑몰 전환 구조에 맞춰 섹션별 카피와 이미지 프롬프트를 한 번에 구성합니다.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => handleGenerate('api')}
              disabled={isGenerating}
              className="btn-primary flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold"
            >
              <Sparkles className="w-4 h-4" />
              AI 상세페이지 자동 생성 시작
            </button>
            <button
              type="button"
              onClick={() => handleGenerate('local')}
              disabled={isGenerating}
              className="btn-secondary flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold"
            >
              <Wand2 className="w-4 h-4 text-indigo-600" />
              API 키 없이 로컬 룰 엔진으로 바로 시작
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Design Theme + Export Toolbar */}
          <section className="glass-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Theme & Width Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 text-xs font-bold text-slate-700 mr-1">
                  <Palette className="w-3.5 h-3.5 text-indigo-600" />
                  테마:
                </span>
                {(Object.keys(DETAIL_PAGE_THEMES) as DetailPageThemeId[]).map((tid) => {
                  const t = DETAIL_PAGE_THEMES[tid];
                  const active = plan.themeId === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() =>
                        updatePlan({ themeId: tid, accentColor: t.accentDefault })
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {t.name}
                    </button>
                  );
                })}

                <label className="flex items-center gap-1.5 ml-2 text-xs font-semibold text-slate-600">
                  강조색
                  <input
                    type="color"
                    value={accent}
                    onChange={(e) => updatePlan({ accentColor: e.target.value })}
                    className="w-7 h-7 rounded cursor-pointer border border-slate-200 bg-white p-0.5"
                    aria-label="상세페이지 강조 색상 선택"
                  />
                </label>

                <select
                  value={plan.canvasWidth}
                  onChange={(e) =>
                    updatePlan({ canvasWidth: Number(e.target.value) as 780 | 860 | 1000 })
                  }
                  aria-label="상세페이지 표준 폭"
                  className="ml-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <option value={860}>860px (스마트스토어/쿠팡 표준)</option>
                  <option value={780}>780px (모바일 최적화)</option>
                  <option value={1000}>1000px (와이드 랜딩)</option>
                </select>
              </div>

              {/* Export Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    copyText(buildAllImagePromptsText(plan), 'all-prompts', '전체 이미지 프롬프트')
                  }
                  className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold"
                >
                  {copiedKey === 'all-prompts' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-indigo-600" />
                  )}
                  전체 프롬프트 복사
                </button>
                <button
                  type="button"
                  onClick={handleCopyHtmlFragment}
                  className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold"
                >
                  {copiedKey === 'copy-html' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <FileCode2 className="w-3.5 h-3.5 text-sky-600" />
                  )}
                  HTML 코드 복사
                </button>
                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5 text-sky-600" />
                  HTML 저장
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-600" />
                  기획서 MD
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAllSlicesPng}
                  disabled={isExportingPng}
                  className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-violet-600" />
                  섹션별 분할 PNG
                </button>
                <button
                  type="button"
                  onClick={handleDownloadFullPng}
                  disabled={isExportingPng}
                  className="btn-primary flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50"
                >
                  {isExportingPng ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImageIcon className="w-3.5 h-3.5" />
                  )}
                  전체 통이미지 PNG
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-[11px] text-slate-500">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={includePromptSlotsInHtml}
                  onChange={(e) => setIncludePromptSlotsInHtml(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                HTML 내보내기에 미첨부 이미지용 프롬프트 가이드 슬롯 포함
              </label>
              {statusAnnouncement && (
                <span className="text-emerald-700 font-bold">{statusAnnouncement}</span>
              )}
            </div>
          </section>

          {/* Main Split Workspace: Left Editor / Right Live Vertical Preview */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* LEFT PANE: Section List + Copy & Image Prompt Editor */}
            <div className="xl:col-span-6 space-y-4">
              {/* Section Strip */}
              <div className="glass-panel rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900">
                    섹션 구성 ({plan.sections.length}개)
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleAddSection('solution')}
                    className="btn-secondary flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5 text-indigo-600" />
                    섹션 추가
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {plan.sections.map((sec, idx) => {
                    const isSelected = activeSection?.id === sec.id;
                    const meta = SECTION_TYPE_META[sec.type];
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setSelectedSectionId(sec.id)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <span className="font-mono opacity-80">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="truncate max-w-[130px]">{meta.label}</span>
                        {sec.uploadedImageDataUrl && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected ? 'bg-emerald-300' : 'bg-emerald-500'
                            }`}
                            title="이미지 첨부됨"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Section Editor */}
              {activeSection && (
                <div className="glass-panel rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                          SECTION_TYPE_META[activeSection.type].color
                        }`}
                      >
                        {SECTION_TYPE_META[activeSection.type].label}
                      </span>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {activeSection.sectionTitle}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveSection(activeIndex, -1)}
                        disabled={activeIndex <= 0}
                        aria-label="섹션 위로 이동"
                        className="btn-secondary p-1.5 rounded-lg disabled:opacity-40"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveSection(activeIndex, 1)}
                        disabled={activeIndex >= plan.sections.length - 1}
                        aria-label="섹션 아래로 이동"
                        className="btn-secondary p-1.5 rounded-lg disabled:opacity-40"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadSectionPng(activeIndex)}
                        disabled={exportingSectionIdx === activeIndex}
                        className="btn-secondary flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-violet-600" />
                        이 섹션 PNG
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSection(activeSection.id)}
                        disabled={plan.sections.length <= 1}
                        aria-label="섹션 삭제"
                        className="btn-secondary p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Section Meta Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        섹션 관리명
                      </label>
                      <input
                        type="text"
                        value={activeSection.sectionTitle}
                        onChange={(e) =>
                          updateSection(activeSection.id, { sectionTitle: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        섹션 유형
                      </label>
                      <select
                        value={activeSection.type}
                        onChange={(e) => {
                          const nextType = e.target.value as DetailPageSectionType;
                          updateSection(activeSection.id, {
                            type: nextType,
                            visualLayout: SECTION_TYPE_META[nextType].defaultLayout,
                          });
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-400 focus:outline-none"
                      >
                        {VALID_SECTION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {SECTION_TYPE_META[t].label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        시각 레이아웃
                      </label>
                      <select
                        value={activeSection.visualLayout}
                        onChange={(e) =>
                          updateSection(activeSection.id, {
                            visualLayout: e.target.value as DetailPageVisualLayout,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-400 focus:outline-none"
                      >
                        {VALID_VISUAL_LAYOUTS.map((l) => (
                          <option key={l} value={l}>
                            {LAYOUT_LABELS[l]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Copy Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        상단 라벨 (Eyebrow)
                      </label>
                      <input
                        type="text"
                        value={activeSection.eyebrow}
                        onChange={(e) =>
                          updateSection(activeSection.id, { eyebrow: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        핵심 수치 / 강조 배지
                      </label>
                      <input
                        type="text"
                        value={activeSection.metricBadge}
                        onChange={(e) =>
                          updateSection(activeSection.id, { metricBadge: e.target.value })
                        }
                        placeholder="예: 185g 초경량 · 24시간 보냉"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      메인 헤드라인
                    </label>
                    <input
                      type="text"
                      value={activeSection.headline}
                      onChange={(e) =>
                        updateSection(activeSection.id, { headline: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      서브 헤드라인
                    </label>
                    <input
                      type="text"
                      value={activeSection.subheadline}
                      onChange={(e) =>
                        updateSection(activeSection.id, { subheadline: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      본문 카피
                    </label>
                    <textarea
                      rows={3}
                      value={activeSection.body}
                      onChange={(e) =>
                        updateSection(activeSection.id, { body: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 leading-relaxed focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  {/* Bullets Editor */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-slate-600">
                        핵심 포인트 / 스펙 / 비교 항목 ({activeSection.bullets.length}개)
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(activeSection.id, {
                            bullets: [...activeSection.bullets, '새 핵심 포인트 입력'],
                          })
                        }
                        className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" /> 항목 추가
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {activeSection.bullets.map((bullet, bIdx) => (
                        <div key={bIdx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={bullet}
                            onChange={(e) => {
                              const nextBullets = activeSection.bullets.map((b, i) =>
                                i === bIdx ? e.target.value : b
                              );
                              updateSection(activeSection.id, { bullets: nextBullets });
                            }}
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nextBullets = activeSection.bullets.filter((_, i) => i !== bIdx);
                              updateSection(activeSection.id, { bullets: nextBullets });
                            }}
                            aria-label={`항목 ${bIdx + 1} 삭제`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      CTA 버튼 문구 (선택)
                    </label>
                    <input
                      type="text"
                      value={activeSection.ctaText}
                      onChange={(e) =>
                        updateSection(activeSection.id, { ctaText: e.target.value })
                      }
                      placeholder="예: 지금 한정 특가로 구매하기"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  {/* Image Prompts & Uploaded Section Image */}
                  <div className="pt-3 border-t border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-indigo-600" />
                        섹션 이미지 프롬프트 & 실사 첨부
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          ref={imageInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handleUploadSectionImage}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => imageInputRef.current?.click()}
                          className="btn-secondary flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold"
                        >
                          <Upload className="w-3 h-3 text-indigo-600" />
                          {activeSection.uploadedImageDataUrl ? '이미지 교체' : '생성 이미지 첨부'}
                        </button>
                        {activeSection.uploadedImageDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              updateSection(activeSection.id, { uploadedImageDataUrl: undefined })
                            }
                            className="btn-secondary flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-rose-600"
                          >
                            <X className="w-3 h-3" /> 제거
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Base Image Prompt */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-600">
                          1차 베이스 이미지 프롬프트 (Nano Banana 2 / Gemini Image)
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              activeSection.imagePrompt,
                              `img-prompt-${activeSection.id}`,
                              '베이스 이미지 프롬프트'
                            )
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
                        >
                          {copiedKey === `img-prompt-${activeSection.id}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          복사
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        value={activeSection.imagePrompt}
                        onChange={(e) =>
                          updateSection(activeSection.id, { imagePrompt: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-mono text-slate-700 leading-relaxed focus:bg-white focus:border-indigo-400 focus:outline-none"
                      />
                    </div>

                    {/* Infographic Overlay Prompt */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-600">
                          2차 인포그래픽 / 텍스트 오버레이 프롬프트
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              activeSection.infographicPrompt,
                              `info-prompt-${activeSection.id}`,
                              '인포그래픽 프롬프트'
                            )
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
                        >
                          {copiedKey === `info-prompt-${activeSection.id}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          복사
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={activeSection.infographicPrompt}
                        onChange={(e) =>
                          updateSection(activeSection.id, { infographicPrompt: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-mono text-slate-700 leading-relaxed focus:bg-white focus:border-indigo-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT PANE: Live Vertical E-Commerce Preview */}
            <div className="xl:col-span-6 space-y-3">
              <div className="glass-panel rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-indigo-600" />
                    <h2 className="text-sm font-extrabold text-slate-900">
                      실시간 세로형 상세페이지 미리보기
                    </h2>
                    <span className="text-[11px] font-mono text-slate-500">
                      ({plan.canvasWidth}px 기준 · 클릭하여 섹션 편집)
                    </span>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('standard')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        previewMode === 'standard'
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      표준
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('mobile')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        previewMode === 'mobile'
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      모바일 폭
                    </button>
                  </div>
                </div>

                {/* Scrollable Vertical Detail Page Canvas */}
                <div className="bg-slate-200/80 rounded-xl p-4 max-h-[780px] overflow-y-auto border border-slate-300/70">
                  <div
                    className={`mx-auto rounded-2xl overflow-hidden shadow-lg transition-all ${
                      previewMode === 'mobile' ? 'max-w-[390px]' : 'max-w-[640px]'
                    }`}
                    style={{ backgroundColor: theme.pageBg, color: theme.textPrimary }}
                  >
                    {plan.sections.map((sec, idx) => {
                      const isSelected = activeSection?.id === sec.id;
                      const isHero = sec.type === 'hero' || sec.visualLayout === 'hero-banner';
                      const isCta = sec.type === 'cta' || sec.visualLayout === 'cta-box';
                      const bgStyle = isHero
                        ? `linear-gradient(160deg, ${theme.heroBgStart} 0%, ${theme.heroBgEnd} 100%)`
                        : isCta
                        ? `linear-gradient(155deg, ${theme.heroBgStart} 0%, ${accent} 100%)`
                        : idx % 2 === 1
                        ? theme.altSurfaceBg
                        : theme.surfaceBg;
                      const headingColor = isHero || isCta ? theme.heroText : theme.textPrimary;
                      const bodyColor = isHero || isCta ? theme.heroSubtext : theme.textSecondary;

                      return (
                        <div
                          key={sec.id}
                          onClick={() => setSelectedSectionId(sec.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedSectionId(sec.id);
                            }
                          }}
                          className={`relative px-7 py-10 text-center cursor-pointer transition-all ${
                            isSelected ? 'ring-2 ring-inset ring-indigo-500' : 'hover:opacity-95'
                          }`}
                          style={{
                            background: bgStyle,
                            borderBottom: isCta ? 'none' : `1px solid ${theme.borderColor}`,
                            wordBreak: 'keep-all',
                          }}
                        >
                          {/* Section Number Pill */}
                          <span className="absolute top-2.5 left-3 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-black/25 text-white backdrop-blur-xs">
                            {String(idx + 1).padStart(2, '0')} · {SECTION_TYPE_META[sec.type].label}
                          </span>

                          {sec.eyebrow && (
                            <div
                              className="text-[11px] font-extrabold tracking-[0.14em] uppercase mb-2.5 mt-3"
                              style={{ color: isHero || isCta ? theme.heroSubtext : accent }}
                            >
                              {sec.eyebrow}
                            </div>
                          )}

                          {sec.metricBadge && (
                            <div
                              className="inline-block px-3.5 py-1 rounded-full text-xs font-bold mb-3.5"
                              style={{
                                backgroundColor:
                                  isHero || isCta ? 'rgba(255,255,255,0.16)' : theme.badgeBg,
                                color: isHero || isCta ? '#ffffff' : accent,
                              }}
                            >
                              {sec.metricBadge}
                            </div>
                          )}

                          <h3
                            className={`font-extrabold leading-snug tracking-tight mb-3 ${
                              isHero ? 'text-2xl sm:text-[28px]' : 'text-xl sm:text-2xl'
                            }`}
                            style={{ color: headingColor, textWrap: 'balance' }}
                          >
                            {sec.headline}
                          </h3>

                          {sec.subheadline && (
                            <p
                              className="text-xs sm:text-sm font-medium leading-relaxed max-w-md mx-auto mb-5"
                              style={{ color: bodyColor, textWrap: 'pretty' }}
                            >
                              {sec.subheadline}
                            </p>
                          )}

                          {/* Attached Image or Visual Prompt Slot */}
                          {isSafeImageDataUrl(sec.uploadedImageDataUrl) ? (
                            <div className="my-5 rounded-xl overflow-hidden border border-slate-400/25">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={sec.uploadedImageDataUrl}
                                alt={sec.imageAlt || sec.headline}
                                className="w-full h-auto block"
                              />
                            </div>
                          ) : (
                            <div
                              className="my-5 rounded-xl px-4 py-5 border border-dashed text-center"
                              style={{
                                borderColor: isHero || isCta ? 'rgba(255,255,255,0.28)' : theme.borderColor,
                                backgroundColor:
                                  isHero || isCta
                                    ? 'rgba(255,255,255,0.06)'
                                    : theme.isDark
                                    ? 'rgba(255,255,255,0.04)'
                                    : 'rgba(15,23,42,0.025)',
                              }}
                            >
                              <div className="text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">
                                이미지 슬롯 (좌측에서 생성 이미지 첨부 가능)
                              </div>
                              <p
                                className="text-[11px] font-mono opacity-75 line-clamp-2"
                                style={{ color: bodyColor }}
                              >
                                {sec.imagePrompt}
                              </p>
                            </div>
                          )}

                          {sec.body && (
                            <p
                              className="text-xs sm:text-[13px] leading-relaxed max-w-md mx-auto mt-4"
                              style={{ color: bodyColor, textWrap: 'pretty' }}
                            >
                              {sec.body}
                            </p>
                          )}

                          {/* Bullets / Grid / Comparison */}
                          {sec.bullets.length > 0 && (
                            <div className="mt-5 text-left">
                              {sec.visualLayout === 'metric-grid' ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  {sec.bullets.map((bullet, bIdx) => (
                                    <div
                                      key={bIdx}
                                      className="rounded-xl p-3.5 border"
                                      style={{
                                        backgroundColor:
                                          isHero || isCta ? 'rgba(255,255,255,0.1)' : theme.cardBg,
                                        borderColor:
                                          isHero || isCta ? 'rgba(255,255,255,0.2)' : theme.borderColor,
                                      }}
                                    >
                                      <div
                                        className="text-[10px] font-extrabold mb-1"
                                        style={{ color: isHero || isCta ? '#ffffff' : accent }}
                                      >
                                        0{bIdx + 1}
                                      </div>
                                      <p
                                        className="text-xs font-semibold leading-snug"
                                        style={{ color: headingColor, textWrap: 'pretty' }}
                                      >
                                        {bullet}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              ) : sec.visualLayout === 'comparison-table' ? (
                                <div
                                  className="rounded-xl overflow-hidden border"
                                  style={{ borderColor: theme.borderColor }}
                                >
                                  {sec.bullets.map((bullet, bIdx) => {
                                    const [left, right] = bullet.includes('|')
                                      ? bullet.split('|', 2)
                                      : [`기준 ${bIdx + 1}`, bullet];
                                    return (
                                      <div
                                        key={bIdx}
                                        className="grid grid-cols-3 text-xs border-b last:border-b-0"
                                        style={{ borderColor: theme.borderColor }}
                                      >
                                        <div
                                          className="p-2.5 font-extrabold"
                                          style={{
                                            backgroundColor: theme.cardBg,
                                            color: theme.textPrimary,
                                          }}
                                        >
                                          {left.trim()}
                                        </div>
                                        <div
                                          className="col-span-2 p-2.5 font-medium"
                                          style={{
                                            backgroundColor: theme.surfaceBg,
                                            color: theme.textPrimary,
                                          }}
                                        >
                                          {(right || bullet).trim()}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <ul className="space-y-2 max-w-md mx-auto">
                                  {sec.bullets.map((bullet, bIdx) => (
                                    <li
                                      key={bIdx}
                                      className="flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 border text-xs font-semibold"
                                      style={{
                                        backgroundColor:
                                          isHero || isCta ? 'rgba(255,255,255,0.12)' : theme.cardBg,
                                        borderColor:
                                          isHero || isCta ? 'rgba(255,255,255,0.22)' : theme.borderColor,
                                        color: headingColor,
                                        textWrap: 'pretty',
                                      }}
                                    >
                                      <span
                                        className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 mt-0.5"
                                        style={{
                                          backgroundColor: isCta ? '#ffffff' : accent,
                                          color: isCta ? theme.heroBgStart : '#ffffff',
                                        }}
                                      >
                                        ✓
                                      </span>
                                      <span>{bullet}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}

                          {sec.ctaText && (
                            <div className="mt-6">
                              <span
                                className="inline-block px-6 py-2.5 rounded-full text-xs font-extrabold shadow-sm"
                                style={{
                                  backgroundColor: isCta ? '#ffffff' : accent,
                                  color: isCta ? theme.heroBgStart : '#ffffff',
                                }}
                              >
                                {sec.ctaText}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
