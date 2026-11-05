import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { VideoScene } from '@/types/video-project';

interface RenameFileItem {
  id: string;
  originalName: string;
  newName: string;
  sceneNumber: number;
  size: string;
  isRealFile?: boolean;
}

const MEDIA_EXTENSIONS = new Set(['.mp4', '.mov', '.webm', '.mkv', '.avi', '.png', '.jpg', '.jpeg']);

function isMediaFileName(name: unknown): name is string {
  return typeof name === 'string'
    && !/[<>:"/\\|?*\x00-\x1f]/.test(name)
    && !/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:[. ]|$)/i.test(name)
    && MEDIA_EXTENSIONS.has(path.extname(name).toLowerCase());
}

function saveWithAvailableName(folderPath: string, name: string, save: (destination: string) => void): string {
  const { name: stem, ext } = path.parse(name);
  for (let suffix = 1; suffix <= 10000; suffix++) {
    const candidate = suffix === 1 ? name : `${stem}_${suffix}${ext}`;
    const destination = path.join(folderPath, candidate);
    try {
      save(destination);
      return candidate;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'EEXIST') continue;
      // Windows copyFile reports EPERM when the destination is an existing directory.
      if ((code === 'EPERM' || code === 'EISDIR')
        && fs.lstatSync(destination, { throwIfNoEntry: false })?.isDirectory()) continue;
      throw error;
    }
  }
  throw new Error('사용 가능한 파일 이름을 찾을 수 없습니다.');
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function sanitizePath(rawPath: string): string {
  return rawPath.trim().replace(/^["']|["']$/g, '');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      action = 'scan',
      folderPath: rawFolderPath = '',
      scenes = [],
      files = [],
      projectId = '',
      projectTitle = 'Video_Project',
      markdownContent = '',
      audioUrl = '',
    } = body || {};

    const folderPath = sanitizePath(rawFolderPath);

    // 1. 샘플 더미 비디오 클립 생성 (테스트 편의 기능)
    if (action === 'create-sample-folder') {
      const targetDir = folderPath || path.join(process.cwd(), 'public', 'sample-flow-clips');
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const sceneCount = Math.max(1, scenes.length || 5);
      const createdFiles: RenameFileItem[] = [];

      for (let i = 0; i < sceneCount; i++) {
        const sc = scenes[i];
        const hash = Math.random().toString(36).substring(2, 8);
        // 더미 mp4 데이터 작성 (약 150KB)
        const dummyBuffer = Buffer.alloc(150 * 1024, 0x20);
        const fileName = saveWithAvailableName(targetDir, `flow_clip_${hash}_sc${i + 1}.mp4`, (destination) => {
          fs.writeFileSync(destination, dummyBuffer, { flag: 'wx' });
        });

        const cleanLabel = (sc?.metricLabel || sc?.stage || 'clip').replace(/[^a-zA-Z0-9가-힣_]/g, '');
        const newName = `${String(i + 1).padStart(2, '0')}_Scene${String(i + 1).padStart(2, '0')}_${cleanLabel || 'video'}.mp4`;

        createdFiles.push({
          id: `file-sample-${i + 1}`,
          originalName: fileName,
          newName,
          sceneNumber: i + 1,
          size: '0.2 MB',
          isRealFile: true,
        });
      }

      return NextResponse.json({
        success: true,
        folderPath: targetDir,
        files: createdFiles,
        message: `${createdFiles.length}개의 테스트용 비디오 클립이 생성되었습니다: ${targetDir}`,
      });
    }

    // 2. 로컬 폴더 스캔 (Scan)
    if (action === 'scan') {
      if (!folderPath) {
        return NextResponse.json({
          exists: false,
          files: [],
          message: '스캔할 폴더 경로를 입력해주세요.',
        });
      }

      if (!fs.existsSync(folderPath)) {
        // 폴더가 로컬에 없을 경우, 가상 시뮬레이션 데이터 제공
        const simFiles: RenameFileItem[] = scenes.map((scene: VideoScene, idx: number) => {
          const cleanLabel = (scene?.metricLabel || scene?.stage || 'clip').replace(/[^a-zA-Z0-9가-힣_]/g, '');
          return {
            id: `sim-file-${idx + 1}`,
            originalName: `flow_omni_${Math.random().toString(36).substring(2, 7)}_render.mp4`,
            newName: `${String(idx + 1).padStart(2, '0')}_Scene${String(idx + 1).padStart(2, '0')}_${cleanLabel || 'clip'}.mp4`,
            sceneNumber: idx + 1,
            size: `${(Math.random() * 3 + 7).toFixed(1)} MB`,
            isRealFile: false,
          };
        });

        return NextResponse.json({
          exists: false,
          isReal: false,
          files: simFiles,
          message: `지정한 폴더(${folderPath})를 찾을 수 없어 가상 시뮬레이션 모드로 표시됩니다. 실제 경로를 입력하시면 로컬 파일이 직접 리네이밍됩니다.`,
        });
      }

      // 실제 존재하는 폴더 스캔
      const dirEntries = fs.readdirSync(folderPath, { withFileTypes: true });
      const mediaFilesWithStats: { name: string; mtimeMs: number; size: number }[] = [];

      for (const entry of dirEntries) {
        if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (MEDIA_EXTENSIONS.has(ext)) {
            try {
              const fullPath = path.join(folderPath, entry.name);
              const stats = fs.statSync(fullPath);
              mediaFilesWithStats.push({
                name: entry.name,
                mtimeMs: stats.mtimeMs,
                size: stats.size,
              });
            } catch {
              // skip unreadable file
            }
          }
        }
      }

      // 시간순(오래된 순 = 다운로드/생성 순서)으로 정렬
      mediaFilesWithStats.sort((a, b) => a.mtimeMs - b.mtimeMs);

      // 장면(Scene)과 1:1 매칭
      const matchedFiles: RenameFileItem[] = mediaFilesWithStats.map((item, idx) => {
        const sc = scenes[idx];
        const sceneNum = idx + 1;
        const cleanLabel = (sc?.metricLabel || sc?.stage || 'clip').replace(/[^a-zA-Z0-9가-힣_]/g, '');
        const ext = path.extname(item.name);
        const newName = `${String(sceneNum).padStart(2, '0')}_Scene${String(sceneNum).padStart(2, '0')}_${cleanLabel || 'video'}${ext}`;

        return {
          id: `real-file-${sceneNum}`,
          originalName: item.name,
          newName,
          sceneNumber: sceneNum,
          size: formatFileSize(item.size),
          isRealFile: true,
        };
      });

      return NextResponse.json({
        exists: true,
        isReal: true,
        files: matchedFiles,
        message: `${matchedFiles.length}개의 실제 미디어 파일을 감지하여 대본 순서대로 매칭했습니다.`,
      });
    }

    // 3. 일괄 리네이밍 실행 (Rename)
    if (action === 'rename') {
      if (!folderPath || !fs.existsSync(folderPath)) {
        // 폴더 미존재 시 시뮬레이션 완료 응답
        return NextResponse.json({
          success: true,
          simulated: true,
          message: '시뮬레이션 모드에서 클립 번호가 성공적으로 부여되었습니다. (실제 폴더 경로 연결 시 디스크에 즉시 반영됩니다)',
          files,
        });
      }

      if (!Array.isArray(files) || files.some((item) =>
        !isMediaFileName(item?.originalName) || !isMediaFileName(item?.newName)
        || path.extname(item.originalName).toLowerCase() !== path.extname(item.newName).toLowerCase()
      )) {
        return NextResponse.json({ error: '클립 이름에는 폴더 경로 없이 지원하는 미디어 파일명만 입력해주세요.' }, { status: 400 });
      }

      let renamedCount = 0;
      let collisionCount = 0;
      const warnings: string[] = [];
      const sources = new Set<string>();
      const updatedFiles = (files as RenameFileItem[]).map((item) => {
        const source = path.join(folderPath, item.originalName);
        const sourceKey = process.platform === 'win32' ? source.toLowerCase() : source;
        try {
          if (sources.has(sourceKey) || !fs.lstatSync(source, { throwIfNoEntry: false })?.isFile()) {
            warnings.push(`클립이 없거나 중복되었습니다: ${item.originalName}`);
            return item;
          }
          sources.add(sourceKey);
          if (item.originalName === item.newName) return item;

          // 복사를 독점적으로 완료한 뒤에만 원본 이름을 제거한다.
          const savedName = saveWithAvailableName(folderPath, item.newName, (destination) => {
            fs.copyFileSync(source, destination, fs.constants.COPYFILE_EXCL);
          });
          const savedPath = path.join(folderPath, savedName);
          sources.add(process.platform === 'win32' ? savedPath.toLowerCase() : savedPath);
          try {
            fs.unlinkSync(source);
          } catch {
            warnings.push(`원본을 제거하지 못해 두 파일을 보존했습니다: ${item.originalName}, ${savedName}`);
            return item;
          }
          renamedCount++;
          if (savedName !== item.newName) collisionCount++;
          return { ...item, originalName: savedName, newName: savedName };
        } catch {
          warnings.push(`클립 이름을 변경하지 못했습니다: ${item.originalName}`);
          return item;
        }
      });

      let narrationFileName: string | null = null;
      const projectAudio = typeof audioUrl === 'string' && audioUrl
        ? /^\/projects\/([a-zA-Z0-9_-]+)\/(narration\.(?:wav|mp3|m4a))(?=[?#]|$)/i.exec(audioUrl)
        : null;
      const sourceAudioName = !audioUrl ? 'narration.wav' : projectAudio && projectAudio[1] === projectId ? projectAudio[2] : null;
      let audioCopyFailed = false;
      if (sourceAudioName && typeof projectId === 'string' && /^[a-zA-Z0-9_-]+$/.test(projectId)) {
        const projectDir = path.join(process.cwd(), 'public', 'projects', projectId);
        const source = path.join(projectDir, sourceAudioName);
        try {
          if (fs.lstatSync(projectDir, { throwIfNoEntry: false })?.isDirectory()
            && fs.lstatSync(source, { throwIfNoEntry: false })?.isFile()) {
            const desiredName = `00_narration${path.extname(sourceAudioName)}`;
            narrationFileName = saveWithAvailableName(folderPath, desiredName, (destination) => {
              fs.copyFileSync(source, destination, fs.constants.COPYFILE_EXCL);
            });
            if (narrationFileName !== desiredName) collisionCount++;
          }
        } catch {
          audioCopyFailed = true;
          warnings.push('나레이션을 복사하지 못했습니다.');
        }
      }
      if (audioUrl && !narrationFileName && !audioCopyFailed) {
        warnings.push('현재 나레이션 파일을 찾을 수 없습니다. 3단계에서 오디오를 다시 불러와 주세요.');
      }

      let markdownFileName: string | null = null;
      if (typeof markdownContent === 'string' && markdownContent) {
        const cleanTitle = (typeof projectTitle === 'string' && projectTitle || 'Video_Project').replace(/[^a-zA-Z0-9가-힣_]/g, '_');
        const desiredName = `${cleanTitle}_Video.md`;
        try {
          markdownFileName = saveWithAvailableName(folderPath, desiredName, (destination) => {
            fs.writeFileSync(destination, markdownContent, { encoding: 'utf-8', flag: 'wx' });
          });
          if (markdownFileName !== desiredName) collisionCount++;
        } catch {
          warnings.push('프로젝트 마크다운을 저장하지 못했습니다.');
        }
      }

      return NextResponse.json({
        success: true,
        isReal: true,
        renamedCount,
        narrationCopied: !!narrationFileName,
        mdSaved: !!markdownFileName,
        narrationFileName,
        markdownFileName,
        warnings,
        files: updatedFiles,
        message: [
          `${renamedCount}개 클립의 이름을 변경했습니다.`,
          collisionCount > 0 ? `이름이 겹친 ${collisionCount}개 파일에 번호를 붙였습니다.` : '',
          warnings.length > 0 ? `확인이 필요한 항목이 ${warnings.length}개 있습니다.` : '',
        ].filter(Boolean).join(' '),
      });
    }

    return NextResponse.json({ error: '알 수 없는 액션입니다.' }, { status: 400 });
  } catch (error: any) {
    console.error('API /api/rename-videos error:', error);
    return NextResponse.json(
      { error: error?.message || '비디오 리네이밍 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
