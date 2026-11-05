'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { VideoProject } from '@/types/video-project';
import { MAX_MOTION_SCENES, parseMotionBeats, type MotionBeat } from '@/lib/motion-plan';
import { drawMotionFrame } from '@/lib/motion-renderer';
import { getMotionStyle, MOTION_STYLES, MOTION_STYLE_REFERENCE, MOTION_TUTORIAL_REFERENCE } from '@/lib/motion-styles';
import { createMotionTimeline, motionSubtitles, recordMotionVideo } from '@/lib/motion-video';

const categories = Array.from(new Set(MOTION_STYLES.map((style) => style.category)));
const buttonClass = 'btn-secondary rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold disabled:opacity-50';
const fieldClass = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800';

function inputSignature(value: unknown): string {
  const input = JSON.stringify(value);
  let hash = 2166136261;
  for (let index = 0; index < input.length; index++) hash = Math.imul(hash ^ input.charCodeAt(index), 16777619);
  return (hash >>> 0).toString(36);
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function compact(text: string, limit: number): string {
  const normalized = text.replace(/<[^<>]*>/g, '').replace(/\s+/g, ' ').trim();
  const letters = Array.from(normalized);
  return letters.length <= limit ? normalized : letters.slice(0, limit - 1).join('') + '…';
}

export function MotionStudio({ project, onUpdateProject }: {
  project: VideoProject;
  onUpdateProject: (updates: Partial<VideoProject>) => void;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [includeAudio, setIncludeAudio] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [position, setPosition] = useState(0);
  const [notice, setNotice] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const animationRef = useRef(0);
  const playbackRun = useRef(0);
  const generationRequest = useRef<AbortController>();
  const exportRequest = useRef<AbortController>();
  const updateProject = useRef(onUpdateProject);

  useEffect(() => { updateProject.current = onUpdateProject; }, [onUpdateProject]);

  const style = getMotionStyle(project.motionStyleId ?? '') ?? MOTION_STYLES[0];
  const notes = typeof project.motionStyleNotes === 'string' ? project.motionStyleNotes.slice(0, 600) : '';
  const accent = /^#[0-9a-f]{6}$/i.test(project.motionAccent ?? '') ? project.motionAccent : undefined;
  const renderStyle = useMemo(() => accent ? { ...style, accent } : style, [style, accent]);
  const timeline = useMemo(
    () => createMotionTimeline(project.scenes, project.secondsPerScene),
    [project.scenes, project.secondsPerScene],
  );
  const duration = timeline[timeline.length - 1]?.endSeconds ?? 0;
  const signature = useMemo(
    () => inputSignature([style.id, notes.trim(), project.aspectRatio, timeline]),
    [style.id, notes, project.aspectRatio, timeline],
  );
  const plan = project.motionGraphicPlan;
  const generatedBeats = useMemo(
    () => plan?.signature === signature ? parseMotionBeats(plan.beats, timeline.length) : null,
    [plan, signature, timeline.length],
  );
  const beats = useMemo<MotionBeat[]>(() => generatedBeats ?? timeline.map(({ script, metricLabel }, index) => {
    const headline = compact(metricLabel || script, 36);
    const caption = compact(script, 120);
    return { headline: headline || `장면 ${index + 1}`, caption: caption === headline ? '' : caption, labels: [] };
  }), [generatedBeats, timeline]);
  const subtitles = useMemo(() => motionSubtitles(timeline), [timeline]);
  const query = search.trim().toLocaleLowerCase();
  const visibleStyles = MOTION_STYLES.filter((preset) =>
    (!category || preset.category === category)
    && [preset.name, preset.category, preset.description, ...preset.keywords].join(' ').toLocaleLowerCase().includes(query),
  );
  const vertical = project.aspectRatio === '9:16';
  const fileName = (project.title || 'motion').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 80);
  const projectAudio = typeof project.audioUrl === 'string' ? project.audioUrl : '';
  const audioUrl = projectAudio.startsWith('blob:')
    || /^\/projects\/[a-zA-Z0-9_-]+\/narration\.(?:wav|mp3|m4a)(?:[?#]|$)/i.test(projectAudio)
    ? projectAudio : undefined;

  const drawAt = useCallback((seconds: number, still = false) => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    if (!timeline.length) {
      context.fillStyle = renderStyle.background;
      context.fillRect(0, 0, context.canvas.width, context.canvas.height);
      return;
    }
    const next = timeline.findIndex((scene) => scene.endSeconds > seconds);
    const index = next === -1 ? timeline.length - 1 : next;
    const { startSeconds, endSeconds } = timeline[index];
    const progress = still && seconds === 0 ? 0.55 : (seconds - startSeconds) / (endSeconds - startSeconds);
    drawMotionFrame(context, renderStyle, beats[index], Math.max(0, Math.min(1, progress)));
  }, [beats, renderStyle, timeline]);

  useEffect(() => {
    const audio = audioRef.current;
    setPlaying(false);
    setPosition(0);
    drawAt(0, true);
    return () => {
      playbackRun.current++;
      cancelAnimationFrame(animationRef.current);
      audio?.pause();
    };
  }, [drawAt, project.aspectRatio]);

  useEffect(() => () => {
    generationRequest.current?.abort();
    exportRequest.current?.abort();
  }, []);

  const stopPreview = () => {
    playbackRun.current++;
    cancelAnimationFrame(animationRef.current);
    audioRef.current?.pause();
    setPlaying(false);
  };

  const togglePreview = async () => {
    if (playing) {
      stopPreview();
      return;
    }
    const run = ++playbackRun.current;
    const start = position >= duration ? 0 : position;
    const audio = includeAudio ? audioRef.current : null;
    const willPlayAudio = audio && (!Number.isFinite(audio.duration) || start < audio.duration);
    setPlaying(true);
    setNotice('');
    try {
      if (willPlayAudio && audio) {
        audio.currentTime = start;
        await audio.play();
      }
      if (run !== playbackRun.current) return;
      const epoch = performance.now() - start * 1000;
      const tick = (now: number) => {
        if (run !== playbackRun.current) return;
        const seconds = Math.min(duration, willPlayAudio && audio && !audio.ended
          ? audio.currentTime : (now - epoch) / 1000);
        drawAt(seconds);
        setPosition(seconds >= duration ? duration : Math.floor(seconds * 10) / 10);
        if (seconds >= duration) stopPreview();
        else animationRef.current = requestAnimationFrame(tick);
      };
      animationRef.current = requestAnimationFrame(tick);
    } catch {
      if (run !== playbackRun.current) return;
      stopPreview();
      setNotice('나레이션을 재생할 수 없습니다. 3단계에서 확인하거나 나레이션 포함을 해제해주세요.');
    }
  };

  const generatePlan = async () => {
    const controller = new AbortController();
    generationRequest.current = controller;
    setGenerating(true);
    setNotice('');
    try {
      const res = await fetch('/api/generate-motion-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenes: timeline,
          styleId: style.id,
          customStyle: notes.trim(),
          aspectRatio: project.aspectRatio,
          apiKey: localStorage.getItem('GEMINI_API_KEY') || undefined,
        }),
        signal: controller.signal,
      });
      const data = await res.json();
      const newBeats = res.ok ? parseMotionBeats(data.beats, timeline.length) : null;
      if (!newBeats || typeof data.model !== 'string') throw new Error(data.error || 'Gemini 장면표를 받지 못했습니다.');
      if (controller.signal.aborted) return;
      updateProject.current({ motionGraphicPlan: { beats: newBeats, signature, model: data.model } });
      setNotice('Gemini 장면표를 저장했습니다. 미리보기에서 재생할 수 있습니다.');
    } catch (error) {
      if (!controller.signal.aborted) setNotice(error instanceof Error ? error.message : '장면표 생성 중 오류가 발생했습니다.');
    } finally {
      if (!controller.signal.aborted) setGenerating(false);
      generationRequest.current = undefined;
    }
  };

  const exportVideo = async () => {
    if (!canvasRef.current) return;
    stopPreview();
    const controller = new AbortController();
    exportRequest.current = controller;
    setExporting(true);
    setNotice('');
    try {
      const video = await recordMotionVideo(canvasRef.current, drawAt, duration, includeAudio ? audioUrl : undefined,
        controller.signal, (seconds) => setPosition(Math.floor(seconds * 10) / 10));
      if (controller.signal.aborted) return;
      download(video, `${fileName}_motion.webm`);
      setNotice('모션그래픽 WebM을 다운로드했습니다.');
    } catch (error) {
      if (!controller.signal.aborted) setNotice(error instanceof Error ? error.message : '영상 저장 중 오류가 발생했습니다.');
    } finally {
      if (exportRequest.current === controller) {
        exportRequest.current = undefined;
        setExporting(false);
        setPosition(0);
        drawAt(0, true);
      }
    }
  };

  const busy = generating || exporting || playing;
  const canGenerate = timeline.length > 0 && timeline.length <= MAX_MOTION_SCENES
    && timeline.some((scene) => scene.script.trim() || scene.metricLabel.trim());

  return (
    <section className="space-y-5">
      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold text-slate-900">Gemini 모션그래픽</h2>
        <p className="text-sm text-slate-600">프로젝트 대본과 장면 시간표를 사용합니다. 스타일을 고르고 기본 장면표로 재생하거나 Gemini로 장면별 화면 문구를 생성하세요.</p>
        <div className="flex flex-wrap gap-4 text-xs">
          <a href={MOTION_TUTORIAL_REFERENCE} target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 underline">오빠두엑셀 제작 강의</a>
          <a href={MOTION_STYLE_REFERENCE} target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 underline">오빠두엑셀 스타일 자료실</a>
        </div>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold">스타일 선택</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-semibold">스타일 검색
              <input className={fieldClass} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="예: 교육, 포스터, 데이터" />
            </label>
            <label className="grid gap-1 text-xs font-semibold">카테고리
              <select className={fieldClass} value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">전체</option>
                {categories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <p className="text-xs text-slate-600">선택한 스타일 · <strong>{style.name}</strong></p>
          <div className="grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2" aria-label="스타일 프리셋">
            {visibleStyles.map((preset) => (
              <button key={preset.id} type="button" aria-pressed={style.id === preset.id} disabled={busy}
                className={`rounded-lg border p-3 text-left text-xs focus-visible:outline-indigo-700 ${style.id === preset.id ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white'}`}
                onClick={() => onUpdateProject({ motionStyleId: preset.id, motionAccent: undefined })}>
                <span className="mb-1 flex items-center gap-2 font-bold">
                  <span className="size-3 shrink-0 rounded-full border border-slate-300" style={{ background: preset.accent }} aria-hidden="true" />
                  {preset.name}
                </span>
                <span className="text-slate-600">{preset.description}</span>
              </button>
            ))}
          </div>
          {visibleStyles.length === 0 && <p className="text-xs text-slate-600">조건에 맞는 스타일이 없습니다.</p>}
          <label className="flex items-center gap-2 text-xs font-semibold">강조 색상
            <input type="color" value={renderStyle.accent} disabled={busy} onChange={(event) => onUpdateProject({ motionAccent: event.target.value })} />
          </label>
          <label className="grid gap-1 text-xs font-semibold">Gemini 장면표에 추가할 연출 메모
            <textarea className={fieldClass} rows={2} maxLength={600} disabled={busy} value={notes}
              onChange={(event) => onUpdateProject({ motionStyleNotes: event.target.value })}
              placeholder="예: 초등학생이 이해할 수 있도록 짧은 화면 문구 위주" />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn-primary rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50"
              onClick={generatePlan} disabled={!canGenerate || busy}>
              {generating ? 'Gemini 장면표 생성 중…' : 'Gemini 장면표 생성'}
            </button>
            <span className="text-xs text-slate-600">{generatedBeats ? 'Gemini 장면표 적용 중' : '기본 장면표 적용 중'}</span>
          </div>
          {!duration && <p className="text-xs text-slate-600">2단계에서 대본 장면을 추가해주세요.</p>}
          {timeline.length > MAX_MOTION_SCENES && <p className="text-xs text-slate-600">Gemini는 프로젝트당 {MAX_MOTION_SCENES}개 장면까지 처리합니다.</p>}
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold">모션그래픽 미리보기</h3>
          <canvas ref={canvasRef} width={vertical ? 720 : 1280} height={vertical ? 1280 : 720}
            className="mx-auto block h-auto max-h-[52vh] max-w-full rounded-xl border border-slate-200 object-contain"
            role="img" aria-label={`${style.name} 스타일 애니메이션`} />
          {audioUrl && <audio ref={audioRef} src={audioUrl} preload="metadata" />}
          <label className="grid gap-1 text-xs font-medium">재생 위치 {position.toFixed(1)} / {duration.toFixed(1)}초
            <input type="range" min={0} max={duration || 1} step={0.01} value={position} disabled={!duration || playing || exporting}
              onChange={(event) => { const seconds = Number(event.target.value); setPosition(seconds); drawAt(seconds, true); }} />
          </label>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={!!audioUrl && includeAudio} disabled={!audioUrl || playing || exporting}
              onChange={(event) => setIncludeAudio(event.target.checked)} />
            {audioUrl ? '나레이션 포함' : '3단계에서 나레이션을 추가할 수 있습니다'}
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} onClick={togglePreview} disabled={!duration || exporting || generating}>
              {playing ? '일시정지' : '미리보기 재생'}
            </button>
            {exporting ? (
              <button type="button" className={buttonClass} onClick={() => { exportRequest.current?.abort(); setNotice('영상 저장을 취소했습니다.'); }}>
                영상 저장 취소
              </button>
            ) : (
              <button type="button" className={buttonClass} onClick={exportVideo} disabled={!duration || generating || duration > 300}>WebM 다운로드</button>
            )}
            <button type="button" className={buttonClass} disabled={!subtitles}
              onClick={() => download(new Blob([subtitles], { type: 'application/x-subrip;charset=utf-8' }), `${fileName}_scenes.srt`)}>
              장면 시간표 SRT
            </button>
          </div>
          <p className="text-xs text-slate-600">
            {exporting ? '영상 길이만큼 녹화합니다. 저장이 끝날 때까지 이 탭을 열어두세요.'
              : duration > 300 ? 'WebM은 5분까지 저장할 수 있습니다.'
              : 'SRT는 프로젝트 장면 구간을 사용합니다. 실제 발화 시작 시각과 차이가 있을 수 있습니다.'}
          </p>
          {notice && <p role="status" className="rounded-lg bg-indigo-50 p-2 text-xs text-indigo-900">{notice}</p>}
        </div>
      </div>
      {beats.length > 0 && (
        <details className="rounded-xl border border-slate-200 bg-white p-5 text-sm">
          <summary className="cursor-pointer font-bold">장면표 {beats.length}개 보기</summary>
          <ol className="mt-3 space-y-2">
            {beats.map((beat, index) => (
              <li key={index} className="rounded-lg bg-slate-50 p-2">
                <p className="font-semibold">{index + 1}. {beat.headline || `장면 ${index + 1}`}</p>
                <p className="text-xs text-slate-600">{timeline[index].startSeconds.toFixed(1)}–{timeline[index].endSeconds.toFixed(1)}초 · {beat.caption}</p>
                {beat.labels.length > 0 && <p className="text-xs text-slate-600">{beat.labels.join(' · ')}</p>}
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
