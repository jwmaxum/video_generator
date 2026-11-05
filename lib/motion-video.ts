import type { MotionPlanScene } from './motion-plan';
import type { VideoScene } from '@/types/video-project';

export function createMotionTimeline(scenes: VideoScene[], secondsPerScene: number): MotionPlanScene[] {
  const fallbackDuration = Number.isFinite(secondsPerScene) && secondsPerScene > 0 ? secondsPerScene : 3.5;
  let previousEnd = 0;
  return scenes.map((scene) => {
    const startSeconds = Number.isFinite(scene.startSeconds) ? Math.max(previousEnd, scene.startSeconds) : previousEnd;
    const endSeconds = Number.isFinite(scene.endSeconds) && scene.endSeconds > startSeconds
      ? scene.endSeconds
      : startSeconds + fallbackDuration;
    previousEnd = endSeconds;
    return {
      startSeconds,
      endSeconds,
      script: typeof scene.script === 'string' ? scene.script : '',
      metricLabel: typeof scene.metricLabel === 'string' ? scene.metricLabel : '',
    };
  });
}

export function motionSubtitles(scenes: MotionPlanScene[]): string {
  const timestamp = (seconds: number) => {
    const ms = Math.round(seconds * 1000);
    const units = [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60];
    return units.map((unit) => String(unit).padStart(2, '0')).join(':') + ',' + String(ms % 1000).padStart(3, '0');
  };
  return scenes.flatMap(({ startSeconds, endSeconds, script }) => {
    const text = script.replace(/<[^<>]*>/g, '').replace(/\s+/g, ' ').trim();
    return text ? [{ startSeconds, endSeconds, text }] : [];
  }).map(({ startSeconds, endSeconds, text }, index) =>
    `${index + 1}\n${timestamp(startSeconds)} --> ${timestamp(endSeconds)}\n${text}\n`
  ).join('\n');
}

export async function recordMotionVideo(
  canvas: HTMLCanvasElement,
  drawFrame: (seconds: number) => void,
  duration: number,
  audioUrl: string | undefined,
  signal: AbortSignal,
  reportProgress: (seconds: number) => void,
): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
    throw new Error('이 브라우저는 영상 녹화를 지원하지 않습니다. Chrome 또는 Edge에서 실행해주세요.');
  }
  if (!Number.isFinite(duration) || duration <= 0 || duration > 300) {
    throw new Error('WebM으로 내보낼 수 있는 길이는 5분까지입니다.');
  }

  const mimeType = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    .find((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType) throw new Error('이 브라우저에서는 WebM으로 녹화할 수 없습니다.');

  let stream: MediaStream | undefined;
  let audio: HTMLAudioElement | undefined;
  let context: AudioContext | undefined;
  let recorder: MediaRecorder | undefined;
  let animation = 0;
  let clearRecordingListeners = () => {};

  try {
    signal.throwIfAborted();
    drawFrame(0);
    stream = canvas.captureStream(30);
    if (audioUrl) {
      audio = new Audio(audioUrl);
      audio.preload = 'auto';
      context = new AudioContext();
      const destination = context.createMediaStreamDestination();
      context.createMediaElementSource(audio).connect(destination);
      for (const track of destination.stream.getAudioTracks()) stream.addTrack(track);
      await context.resume();
    }
    signal.throwIfAborted();

    const activeRecorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
    recorder = activeRecorder;
    const chunks: Blob[] = [];
    return await new Promise<Blob>((resolve, reject) => {
      const cancel = () => reject(new DOMException('녹화를 취소했습니다.', 'AbortError'));
      const checkVisibility = () => {
        if (document.hidden) reject(new Error('영상 저장 중에는 이 탭을 열어두세요.'));
      };
      signal.addEventListener('abort', cancel, { once: true });
      document.addEventListener('visibilitychange', checkVisibility);
      clearRecordingListeners = () => {
        signal.removeEventListener('abort', cancel);
        document.removeEventListener('visibilitychange', checkVisibility);
      };
      activeRecorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      activeRecorder.onerror = () => reject(new Error('WebM을 녹화하지 못했습니다.'));
      activeRecorder.onstop = () => {
        if (chunks.length) resolve(new Blob(chunks, { type: mimeType }));
        else reject(new Error('저장할 영상 데이터가 없습니다.'));
      };

      const startRecording = () => {
        if (signal.aborted) return;
        const start = performance.now();
        activeRecorder.start(1000);
        const tick = (now: number) => {
          try {
            const seconds = Math.min(duration, (now - start) / 1000);
            drawFrame(seconds);
            reportProgress(seconds);
            if (seconds >= duration) activeRecorder.stop();
            else animation = requestAnimationFrame(tick);
          } catch {
            reject(new Error('모션그래픽 프레임을 녹화하지 못했습니다.'));
          }
        };
        animation = requestAnimationFrame(tick);
      };
      if (audio) {
        audio.play().then(startRecording).catch(() => reject(new Error('나레이션을 불러올 수 없습니다. 3단계에서 재생을 확인해주세요.')));
      } else {
        startRecording();
      }
    });
  } finally {
    clearRecordingListeners();
    cancelAnimationFrame(animation);
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    audio?.pause();
    stream?.getTracks().forEach((track) => track.stop());
    if (context) await context.close();
  }
}
