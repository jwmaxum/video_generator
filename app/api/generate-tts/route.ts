import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseWavHeader } from '@/lib/audio-analyzer';
import { NarrativeStage, VideoScene } from '@/types/video-project';

const TTS_MODELS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
const GEMINI_ERRORS: Partial<Record<number, string>> = {
  400: 'Gemini가 TTS 요청을 거절했습니다. API 키와 음성 설정을 확인해주세요.',
  401: 'Gemini API 키를 확인해주세요.',
  402: 'Gemini가 결제 필요(402)를 반환했습니다. API 키가 연결된 프로젝트의 결제 설정을 확인해주세요.',
  403: 'Gemini API 키에 TTS 사용 권한이 있는지 확인해주세요.',
  404: '현재 API 키로 Gemini TTS 모델을 사용할 수 없습니다.',
  429: 'Gemini TTS 요청 한도를 초과했습니다. 사용량을 확인하고 잠시 후 다시 시도해주세요.',
};

export async function POST(req: NextRequest) {
  try {
    const {
      projectId = 'project-default',
      text = '',
      scenes = [],
      voice = 'Kore',
      speechStyle = 'calm and authoritative',
      secondsPerScene = 3.5,
      apiKey: clientApiKey,
    } = await req.json() || {};

    if (typeof projectId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(projectId)
      || typeof text !== 'string' || !Array.isArray(scenes)
      || !Number.isFinite(secondsPerScene) || secondsPerScene < 0.1
      || typeof voice !== 'string' || typeof speechStyle !== 'string') {
      return NextResponse.json({ error: 'TTS 요청의 프로젝트, 대본 또는 음성 설정을 확인해주세요.' }, { status: 400 });
    }

    const transcript = text.trim() || scenes.map((scene) => scene?.script).filter(Boolean).join(' ').trim();
    if (!transcript) {
      return NextResponse.json({ error: '나레이션 대본을 먼저 작성해주세요.' }, { status: 400 });
    }

    const apiKey = (typeof clientApiKey === 'string' ? clientApiKey.trim() : '') || process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({ error: '설정 또는 .env.local에 Gemini API 키를 등록해주세요.' }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey });
    let upstreamStatus = 0;
    for (const model of TTS_MODELS) {
      let audioBuffer: Buffer;
      try {
        const response = await ai.interactions.create({
          model,
          store: false,
          input: [{
            type: 'user_input',
            content: [{
              type: 'text',
              text: transcript,
              annotations: [{ type: 'speech_metadata', style: speechStyle }],
            }],
          }],
          response_format: { type: 'audio', mime_type: 'audio/wav' },
          generation_config: { speech_config: [{ voice }] },
        });
        audioBuffer = Buffer.from(response.output_audio?.data || '', 'base64');
      } catch (error) {
        const status = (error as { status?: unknown })?.status;
        upstreamStatus = typeof status === 'number' ? status : 0;
        console.warn('Gemini TTS request failed', { model, status: upstreamStatus });
        if ([404, 429, 503].includes(upstreamStatus)) continue;
        break;
      }

      const wav = parseWavHeader(audioBuffer);
      if (!wav) {
        return NextResponse.json({ error: 'Gemini가 재생 가능한 WAV 음성을 반환하지 않았습니다.' }, { status: 502 });
      }
      const calculatedScenes = calculateScenesFromDuration(wav.durationSeconds, secondsPerScene, scenes);
      const publicDir = path.join(process.cwd(), 'public', 'projects', projectId);
      await fs.mkdir(publicDir, { recursive: true });
      if (!(await fs.lstat(publicDir)).isDirectory()) {
        return NextResponse.json({ error: '프로젝트 음성 저장 폴더를 확인해주세요.' }, { status: 500 });
      }
      const temporaryFile = path.join(publicDir, `.narration-${randomUUID()}.tmp`);
      const fileName = 'narration.wav';
      try {
        await fs.writeFile(temporaryFile, audioBuffer, { flag: 'wx' });
        await fs.rename(temporaryFile, path.join(publicDir, fileName));
      } finally {
        await fs.rm(temporaryFile, { force: true });
      }

      return NextResponse.json({
        audioUrl: `/projects/${projectId}/${fileName}?t=${Date.now()}`,
        audioFileName: fileName,
        durationSeconds: wav.durationSeconds,
        totalScenes: calculatedScenes.length,
        scenes: calculatedScenes,
        isAiGenerated: true,
        model,
      });
    }

    return NextResponse.json(
      { error: GEMINI_ERRORS[upstreamStatus] || 'Gemini TTS에 연결하지 못했습니다. 잠시 후 다시 시도해주세요.' },
      { status: upstreamStatus === 402 || upstreamStatus === 429 ? upstreamStatus : 502 }
    );
  } catch {
    return NextResponse.json({ error: 'TTS 음성 생성 또는 저장 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

// 음성 총 재생시간(T초)을 기반으로 장면(Scene 01 ~ Scene N) 자동 분할 및 타임코드 1:1 매핑
function calculateScenesFromDuration(
  totalDurationSeconds: number,
  secPerScene: number,
  existingScenes: VideoScene[] = []
): VideoScene[] {
  const totalScenesCount = Math.max(1, Math.ceil(totalDurationSeconds / secPerScene));
  const newScenes: VideoScene[] = [];

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const rem = (s % 60).toFixed(1);
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(4, '0')}`;
  };

  const defaultStages: NarrativeStage[] = ['hook', 'problem', 'misconception', 'solution', 'conclusion'];

  for (let i = 0; i < totalScenesCount; i++) {
    const startSec = Number((i * secPerScene).toFixed(1));
    const endSec = Number(Math.min(totalDurationSeconds, (i + 1) * secPerScene).toFixed(1));

    const existing = existingScenes[i];
    const stage = existing?.stage || (i === 0 ? 'hook' : i === totalScenesCount - 1 ? 'conclusion' : defaultStages[Math.min(i, 4)]);

    newScenes.push({
      id: existing?.id || `sc-tts-${i + 1}`,
      sceneNumber: i + 1,
      timecode: `${formatTime(startSec)} ~ ${formatTime(endSec)}`,
      startSeconds: startSec,
      endSeconds: endSec,
      stage,
      script: existing?.script || `Scene ${i + 1} 대본`,
      speechStyle: existing?.speechStyle || 'calm and authoritative',
      metricLabel: existing?.metricLabel || `지표 #${i + 1}`,
      basePrompt: existing?.basePrompt || '',
      infographicPrompt: existing?.infographicPrompt || '',
      motionPrompt: existing?.motionPrompt || '',
    });
  }

  return newScenes;
}
