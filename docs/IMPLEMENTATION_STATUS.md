# AI Video Pipeline Studio 구현 현황

기록 기준일은 2026년 11월 4일 KST이며, 기준 커밋은 `5e0b9483361c05b32b00cc155b2a3e79fe6b15ff` (`main`)이다. 현재 구현은 기획, 대본, 오디오, 이미지 및 영상용 프롬프트, 다운로드 파일 정리를 연결하는 **로컬 실행용 영상 제작 보조 애플리케이션**이다. 이미지와 영상의 실제 생성, 최종 영상 합성, CapCut 및 Vrew 편집은 외부에서 수행한다.

이 기록은 현재 소스의 동작을 기준으로 한다. 기존 `README.md`, `DEVELOPMENT_PLAN.md`에 기술된 목표와 현재 동작의 차이는 아래에 명시했다. 기록 시점의 README와 `gemini.md` 미커밋 변경은 보존했다. 스킬 조사 결과는 [프로젝트 진행을 위한 스킬 추천](SKILL_RECOMMENDATIONS.md)에 정리했다.

## 전체 구현 범위

| 영역 | 현재 구현 | 남아 있는 범위 |
| --- | --- | --- |
| 프로젝트 관리 | 생성, 선택, 복제, 삭제, 제목 편집, JSON 백업 및 가져오기 | 서버 DB, 사용자별 격리, 버전 관리, 오디오 포함 백업 |
| 기획 | 6개 카테고리, 화면 비율, 목표 시간, 원천 텍스트 및 파일 입력 | PDF 파싱, 자료 출처와 검증 이력 |
| 대본 | Gemini 요청, 규칙 기반 폴백, 직접 입력, 장면별 편집, 후속 주제 | 결과 런타임 검증, 수치 근거 확인, 생성 이력 |
| 오디오 | Gemini TTS 요청, 외부 오디오 업로드, WAV 길이 파싱, 테스트 톤 생성 | 현재 TTS API 규격 정합성, 화자별 연출, 정확한 대본 정렬 |
| 프롬프트 | 베이스 이미지, 인포그래픽, 모션 프롬프트 편집과 복사 | 이미지 및 동영상 생성 API 실행, 작업 상태 추적 |
| 내보내기 | 타임코드와 프롬프트를 포함하는 Markdown 다운로드 | 프로젝트 전체 미디어 패키지, 자막, 렌더링 결과 |
| 파일 정리 | 폴더 스캔, 시간순 매칭, 위아래 재정렬, 파일명 변경, 자료 복사 | 경로 경계 검증, 충돌 방지, 변경 취소, 원자적 처리 |
| 서비스 운영 | Next.js 개발 및 프로덕션 실행 명령 | 인증, 권한, 사용량 제한, 작업 큐, 배포 및 운영 구성 |

## 커밋별 구현 이력

아래는 저장소에 기록된 최근 구현 이력이다. 커밋 메시지의 단계 완료 표시는 당시 개발 범위를 나타내며 현재 외부 연동의 실행 검증 결과는 별도의 검증 표를 따른다.

| 커밋 | 기록 시각 KST | 구현 범위 |
| --- | --- | --- |
| `f519bdf` | 2026-10-27 12:10:42 | Phase 1 초기 스튜디오와 하이브리드 입력 모드 |
| `15f22cf` | 2026-10-27 12:25:09 | Phase 2 대본 생성 API와 편집기 |
| `c55670c` | 2026-10-27 12:37:31 | Phase 3 TTS 요청, 오디오 분석, 장면 시간 계산 |
| `7bc842d` | 2026-10-27 12:50:45 | Phase 4 Google Flow용 프롬프트와 라이트 UI |
| `5e0b948` | 2026-10-27 13:00:27 | Phase 5 폴더 스캔, 파일명 변경, 오디오 및 Markdown 복사 |

## 기술 스택과 실행 구성

| 구성 | package.json 지정 범위 | package-lock.json 확정 버전 |
| --- | --- | --- |
| Next.js | `^14.2.24` | `14.2.35` |
| React 및 React DOM | `^18.3.1` | `18.3.1` |
| Google GenAI SDK | `^2.24.0` | `2.31.0` |
| TypeScript | `^5.7.3` | `5.9.3` |
| Tailwind CSS | `^3.4.17` | `3.4.19` |
| PostCSS | `^8.5.2` | `8.5.32` |

Lucide React가 아이콘을 제공하고, `clsx`와 `tailwind-merge`를 조합한 `cn` 함수가 CSS 클래스 결합을 지원한다. UI는 현재 **라이트 테마**다. Tailwind에 과거 다크 팔레트가 남아 있지만 루트 레이아웃과 주요 컴포넌트는 흰색 및 slate 계열을 사용한다.

`next.config.js`는 React Strict Mode를 활성화하고 `@google/genai`를 서버 컴포넌트 외부 패키지로 지정한다. TypeScript는 strict 모드, `@/*` 경로 별칭, bundler 방식의 모듈 해석을 사용한다.

| 명령 | 역할 |
| --- | --- |
| `npm ci` | 잠금 파일에 따라 의존성 재현 설치 |
| `npm run dev` | Next.js 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm start` | 빌드된 앱 실행 |
| `npm run lint` | Next.js ESLint 검사 진입점. 현재 초기 설정 필요 |

이번 확인 환경은 Node.js `24.22.1`, npm `11.19.1`이다. `.env.local`의 `GEMINI_API_KEY`는 서버에서 사용하고, UI 입력 키는 브라우저 localStorage에서 사용한다. 비밀값 원문은 이 기록에 포함하지 않는다.

파일 생성과 이름 변경은 **Next.js 서버가 실행되는 컴퓨터의 디스크**에서 일어난다. 원격 호스팅을 하면 사용자 PC의 다운로드 폴더를 같은 방식으로 조작할 수 없으므로 배포 구조를 별도로 설계해야 한다.

## 구조와 데이터 흐름

```mermaid
flowchart TD
    User[기획 자료와 외부 오디오] --> UI[StudioPage와 5단계 컴포넌트]
    UI <--> Storage[브라우저 localStorage]
    UI --> Script[generate-script]
    UI --> Audio[generate-tts 및 upload-audio]
    UI --> Prompts[generate-flow-prompts]
    Script --> Gemini[Google Gemini API]
    Audio --> Gemini
    Prompts --> Gemini
    Audio --> Disk[서버 public/projects 디렉터리]
    UI --> Markdown[프로젝트 Markdown 생성과 다운로드]
    UI --> Rename[rename-videos]
    Rename --> Folder[서버의 지정 미디어 폴더]
    Markdown --> Flow[사용자가 외부에서 이미지와 영상 생성]
    Flow --> Folder
    Folder --> Editor[사용자가 CapCut 또는 Vrew에서 편집]
```

| 소스 | 책임 |
| --- | --- |
| [app/page.tsx](../app/page.tsx) | 프로젝트 목록과 선택 상태, CRUD, 주제에서 신규 프로젝트 생성, 단계별 화면 연결 |
| [Sidebar.tsx](../components/layout/Sidebar.tsx) | 프로젝트 목록, JSON 백업과 복원, API 키 입력 |
| [StepHeader.tsx](../components/layout/StepHeader.tsx) | 프로젝트 제목, 장면 수, 오디오 길이, 단계 이동 |
| [types/video-project.ts](../types/video-project.ts) | 프로젝트, 장면, 서사 단계, 입력 모드 타입 |
| [lib/project-store.ts](../lib/project-store.ts) | localStorage 접근, 기본 프로젝트와 신규 프로젝트 초기값 |
| [lib/audio-analyzer.ts](../lib/audio-analyzer.ts) | RIFF/WAVE 헤더 해석 및 PCM 테스트 WAV 생성 |
| [lib/markdown-generator.ts](../lib/markdown-generator.ts) | 프로젝트 마스터 매뉴얼 문자열 생성 |

### 상태 저장과 프로젝트 관리

`StudioPage`는 React `useState`로 프로젝트 배열과 활성 프로젝트 ID를 관리한다. 최초 마운트에서 저장된 목록과 선택값을 읽고, `updateActiveProject`가 부분 변경을 병합하면서 `updatedAt`을 갱신한 뒤 목록 전체를 저장한다.

| 저장 키 | 내용 |
| --- | --- |
| `ai_video_pipeline_studio_projects` | `VideoProject[]` JSON |
| `ai_video_pipeline_active_id` | 마지막 선택 프로젝트 ID |
| `GEMINI_API_KEY` | 사용자가 UI에 입력한 API 키 |

목록이 없거나 JSON을 읽지 못하면 샘플 프로젝트를 사용한다. 신규 프로젝트 ID는 `proj-`와 `Date.now()`로 생성한다. 복제는 기존 필드를 복사하고 ID와 제목, 생성 시각을 바꾼다. 삭제는 마지막 프로젝트 하나를 남기며, 서버에 저장된 오디오 파일을 지우지는 않는다.

백업은 프로젝트 JSON만 내보낸다. 음원 바이트는 포함하지 않으며, 복제 프로젝트도 기존 `audioUrl`을 그대로 참조할 수 있다. 가져오기는 비어 있지 않은 배열인지 확인한 뒤 기존 목록 앞에 병합한다. 내부 필드 검증과 ID 중복 해소, 스키마 버전별 마이그레이션은 구현되어 있지 않다.

단계 완료 표시는 현재 단계보다 앞선 탭에 부여하는 UI 표시다. 각 단계의 산출물 유효성을 검사해 완료 여부를 판정하지는 않는다.

### 주요 데이터 모델

| 모델 | 필드와 의미 |
| --- | --- |
| `VideoProject` 기획 | `id`, `title`, `category`, `aspectRatio`, `targetDurationSeconds`, `sourceContent`, `keyHighlights` |
| `VideoProject` 입력 모드 | `scriptInputMode`: `gemini-api` 또는 `manual-input`; `ttsInputMode`: `gemini-tts` 또는 `audio-upload` |
| `VideoProject` 산출물 | `scenes`, `topicExpansions`, `audioUrl`, `audioFileName`, `actualAudioDurationSeconds` |
| `VideoProject` 제작 설정 | `ttsVoice`, `secondsPerScene`, `totalScenes`, `globalVisualStyle`, `videoClipDuration` |
| `VideoProject` 상태 | `currentStep`, `createdAt`, `updatedAt`; `generatedMarkdown` 필드는 선언되어 있으나 Step 4 다운로드는 매번 재생성 |
| `VideoScene` | ID와 번호, 시작 및 종료 초, 표시 타임코드, 서사 단계, 대본, `speechStyle`, `metricLabel`, 3종 프롬프트 |
| `TopicExpansion` | ID, 제목, 요약, 추천 길이 문자열 |

서사 단계는 `hook`, `problem`, `misconception`, `solution`, `conclusion`이다. 카테고리는 `product`, `service`, `tech`, `knowledge`, `architecture`, `general`이며 화면 비율은 `9:16`, `16:9`다. TypeScript 타입은 개발 시점의 계약이며 외부 요청과 가져온 JSON의 런타임 검증을 대신하지 않는다.

## 단계별 구현

### 기획과 원천 자료

[Step1Planning.tsx](../components/steps/Step1Planning.tsx)는 카테고리, 화면 비율, 목표 시간, 원천 자료, 핵심 강조점을 편집한다. 실제 시간 슬라이더는 **30초부터 300초**까지다. 비율 선택 시 세로형은 60초, 가로형은 180초로 목표 시간이 바뀐다.

파일 선택은 `.txt`, `.md`, `.json`을 허용하고 `FileReader.readAsText`로 내용을 읽는다. JSON 파일도 원문 텍스트로 넣으며, PDF 문서 해석이나 파일 서버 저장은 하지 않는다. AI 자동 모드와 직접 및 외부 LLM 모드를 선택할 수 있다.

### 대본 생성과 편집

[Step2Script.tsx](../components/steps/Step2Script.tsx)는 장면 추가와 삭제, 대본과 서사 단계 편집, 발화 스타일과 핵심 레이블 편집, 호흡 태그 삽입, 전체 대본 복사를 제공한다. 직접 가져오기는 JSON 배열 또는 줄 단위 텍스트를 받는다. JSON 배열의 장면 내부 구조는 검증하지 않는다.

[generate-script](../app/api/generate-script/route.ts)는 다음 순서로 처리한다.

1. 원천 자료나 핵심 강조점이 있는지 확인한다.
2. 장면당 3.5초를 기준으로 `max(5, ceil(targetDurationSeconds / 3.5))`개 장면을 목표로 삼는다.
3. 카테고리별 지침, 5단계 서사 구조, 한국어 대본 길이, 수치 보존 지시를 구성한다.
4. `gemini-3.8-flash`, `gemini-3.8-flash-lite` 순서로 `models.generateContent`를 시도한다.
5. JSON 스키마 응답을 파싱하고 ID, 장면 번호, 타임코드와 누락 필드 기본값을 붙인다.
6. 키가 없거나 호출 및 파싱에 실패하면 규칙 기반 대본과 고정 후속 주제 3개를 반환한다.

장면 개수와 5단계 구조는 프롬프트로 요청하지만 반환 배열의 개수, 단계 enum, 원천 수치 일치 여부를 서버에서 엄격하게 검사하지 않는다. 별도 검색 및 근거 대조 기능도 없으므로 UI의 ‘팩트체크’ 문구를 독립 검증 완료로 해석해서는 안 된다. 폴백에는 `도입 효과 3배↑`, 고정 CTA 등 원천 자료에서 입증하지 않은 예시 표현이 들어갈 수 있다.

대본 삭제는 남은 장면을 현재 기준 시간으로 다시 번호 매기고 타임코드를 재작성한다. 주제 확장 카드에서 새 프로젝트를 만들면 주제 제목과 요약, 추천 포맷 문자열을 원천 자료로 넣고 현재 카테고리와 화면 비율을 이어받는다.

### 오디오 생성과 장면 계산

[Step3TTS.tsx](../components/steps/Step3TTS.tsx)는 음원 생성, `.mp3`, `.wav`, `.m4a` 파일 선택, 재생과 탐색, 장면 시간 조절, 장면 분할과 다음 장면 병합을 제공한다. 기본 시간은 3.5초이며 실제 슬라이더 범위는 **2.5초부터 5.0초**다.

[generate-tts](../app/api/generate-tts/route.ts)는 대본을 모아 `gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts` 순서로 요청한다. 현재 요청은 `models.generateContent`, `responseModalities`, `speechConfig.voiceConfig`를 사용하며 응답 `candidates[].content.parts[].inlineData`에서 오디오를 찾는다.

2026년 11월 4일 확인한 Google 공식 TTS 예제는 `interactions.create`, `input`, `speech_metadata`, `generation_config.speech_config`, `output_audio`를 사용한다. 현재 코드는 `speechStyle`을 읽어도 요청에 반영하지 않으며, 장면별 연출 메타데이터를 전달하지 않는다. 2인 Q&A 버튼도 로컬 UI 상태만 바꾸고 다중 화자 요청을 구성하지 않는다. **현재 규격과의 호환성 점검과 실제 음성 생성 검증이 필요하다.** [Google TTS 문서](https://aistudio.google.com/docs/speech-generation)

API 오디오를 받으면 `public/projects/{projectId}/narration.wav`에 저장한다. WAV 파싱에 성공하면 헤더 기반 길이를 쓰고, 실패하면 대본 길이에서 추정한다. 응답 MIME을 확인해 저장 확장자를 정하거나 원시 PCM을 변환하는 분기는 없다. 공식 Gemini 3.8 TTS 문서의 Unary 기본 출력은 RIFF 헤더가 있는 WAV다. [출력 형식](https://aistudio.google.com/docs/speech-generation#audio-output-formats)

키가 없거나 생성에 실패한 경우의 폴백은 다음과 같다.

- 태그와 공백을 제외한 글자 수를 초당 4글자로 환산한다.
- `<short pause>`와 `<breath>` 하나당 0.5초를 더하고 최소 10초를 보장한다.
- 24kHz, 모노, 16bit PCM으로 **432Hz 테스트 톤** WAV를 만든다. 대본을 읽는 음성 합성이 아니다.
- 이 예상 길이에 맞춰 장면 수와 타임코드를 계산한다.

[upload-audio](../app/api/upload-audio/route.ts)는 Multipart 파일을 같은 프로젝트 폴더에 `narration{원본 확장자}`로 저장한다. 브라우저 Audio 메타데이터의 길이를 전달받고 WAV는 서버 헤더 분석을 우선한다. 유효한 길이가 없으면 바이트 수를 128kbps 수준으로 환산한 추정치를 사용한다. MP3 및 M4A 디코딩이나 WAV 변환은 하지 않는다.

장면 수는 `max(1, ceil(T / secondsPerScene))`로 구한다. 각 장면에는 고정 간격의 시작과 종료 시간을 붙이고 마지막 종료를 전체 길이로 제한한다. **대본은 인덱스가 같은 기존 장면에서 가져온다.** 장면 수가 줄면 뒤쪽 대본이 사라질 수 있고 늘면 `Scene N 대본` 자리표시자가 생긴다. 발화 구간 검출이나 단어별 정렬, 전체 대본의 문맥 재분할은 없다.

수동 Split은 시간의 중간과 문자열 길이의 중간에서 나누고, Merge는 현재 장면과 다음 장면의 대본을 이어 붙인다. 타임라인은 오디오와 대본의 정밀 동기화를 보장하지 않는다.

WAV 파서는 `RIFF`, `WAVE`, `fmt `, `data` 청크를 읽고 `dataSize / byteRate`를 소수점 한 자리로 계산하며 최소 1초를 반환한다. 홀수 크기 청크 패딩, 손상된 데이터 길이, 지원 코덱 등 일반 WAV 변형에 대한 검증을 보강해야 한다.

### Google Flow 프롬프트와 Markdown

[Step4Prompts.tsx](../components/steps/Step4Prompts.tsx)는 3D 시네마틱, 실사 광고, Vox 스타일, 테크 와이어프레임 프리셋과 클립 길이 설정을 제공한다. 초반 3개 장면 테스트, 베이스 이미지, 인포그래픽, 모션 프롬프트를 각각 복사하고 장면별 편집을 지원한다.

[generate-flow-prompts](../app/api/generate-flow-prompts/route.ts)는 장면별 대본과 핵심 수치를 입력으로 받아 `gemini-3.8-flash`에 3종 프롬프트를 요청한다. 반환 결과는 장면 번호로 매칭해 병합한다. 키가 없거나 실패하면 규칙 기반 프롬프트를 만들며 기존 프롬프트가 있으면 그대로 유지한다.

Step 2와 Step 3은 UI에 저장한 키를 API 본문에 넣지만 **Step 4 요청에는 키 전달이 없다.** 서버 환경변수가 없고 사이드바에만 키를 등록한 경우 Step 4는 규칙 기반 경로를 사용한다.

이 단계는 Google Flow에 넣을 텍스트를 만든다. 코드 안의 `Nano Banana 2`, `Omni 1.1 Flash`는 프롬프트 및 안내 문구이며, 해당 제품에 접속해 이미지를 만들거나 영상을 다운로드하는 연동은 구현되어 있지 않다. 이 명칭들의 외부 제품 호환성을 이번 기록에서 인증하지 않는다.

`generateProjectMarkdown`은 메타데이터, 장면별 타임코드 및 대본 표, 3종 프롬프트 코드 블록, 후속 주제를 결합한다. Step 4는 Blob으로 `{프로젝트명}_Video.md`를 다운로드한다. `project_video.md` 파일을 실행 중 읽어 템플릿으로 쓰지 않으며 출력 형식은 함수에 직접 구현되어 있다. 서버 폴더 저장은 Step 5의 실제 이름 변경 작업에서 전달된 Markdown을 쓸 때 수행한다.

### 다운로드 미디어 정리

[Step5Renamer.tsx](../components/steps/Step5Renamer.tsx)와 [rename-videos](../app/api/rename-videos/route.ts)는 하나의 POST 엔드포인트에서 `scan`, `rename`, `create-sample-folder` 액션을 처리한다.

| 액션 | 동작 |
| --- | --- |
| `scan` | 폴더의 `.mp4`, `.mov`, `.webm`, `.mkv`, `.avi`, `.png`, `.jpg`, `.jpeg`를 탐색하고 수정 시간 `mtimeMs` 오름차순으로 장면과 매칭 |
| `rename` | 받은 목록을 `01_Scene01_레이블.ext` 형태로 실제 이름 변경하고 나레이션 및 Markdown 복사 시도 |
| `create-sample-folder` | 장면 수만큼 약 150KiB의 더미 `.mp4` 파일 생성. 정상 재생 가능한 영상은 아님 |

폴더가 없으면 scan은 가상 목록을, rename은 `simulated: true`와 성공 응답을 반환한다. 이를 디스크 작업 완료와 구분해야 한다. 매칭은 내용 인식이 아니라 **파일 수정 시간과 배열 순서**에 의존하며, 사용자는 위아래 버튼으로 순서를 바꿀 수 있다. 드래그 정렬과 의미 기반 장면 매칭은 구현되어 있지 않다.

UI 기본 경로와 샘플 생성 경로에 특정 Windows 사용자의 Downloads 경로가 들어 있다. 서버는 다른 경로 입력도 받지만, 샘플 버튼의 기본 동작은 이 경로에 종속된다. 위아래 재정렬 시 확장자를 `.mp4`로 만드는 코드가 있어 다른 형식은 확장자가 잘못 바뀔 수 있다.

나레이션 복사는 프로젝트 폴더의 `narration.wav`를 먼저 찾고 그다음 `audioUrl` 경로를 시도한다. `?t=...` 쿼리를 제거하지 않으므로 업로드 음원 경로 탐색이 실패할 수 있고, MP3를 찾더라도 복사 대상명은 `00_narration.wav`라 확장자와 내용이 달라질 수 있다. 응답에는 `narrationCopied`, `mdSaved`가 있지만 UI의 완료 안내는 개별 성공 여부를 충분히 반영하지 않는다.

파일명 충돌 사전 검사, 임시 이름을 통한 2단계 변경, 트랜잭션, 실패 시 롤백은 없다. 대상을 순차 처리하므로 중간 실패 시 일부 파일만 변경된 상태가 남을 수 있다.

## API 계약

모든 엔드포인트는 `POST`이며 Node.js 파일시스템 또는 Google SDK를 사용한다. 아래 필드는 현재 코드의 요청 및 응답 계약이다. 입력 스키마 검증이 충분하다는 뜻은 아니다.

| API | 주요 요청 | 주요 응답 |
| --- | --- | --- |
| `/api/generate-script` | JSON: `sourceContent`, `category`, `aspectRatio`, `targetDurationSeconds`, `keyHighlights`, 선택 `apiKey` | `summary`, `scenes`, `topicExpansions`, `totalScenes`, 선택 `warning` |
| `/api/generate-tts` | JSON: `projectId`, `text`, `scenes`, `voice`, `secondsPerScene`, 선택 `apiKey`; `speechStyle`을 읽지만 활용하지 않음 | `audioUrl`, `audioFileName`, `durationSeconds`, `totalScenes`, `scenes`, `isAiGenerated`, 선택 `warning` |
| `/api/upload-audio` | Multipart: `audio`, `projectId`, `secondsPerScene`, `duration`, `scenes` JSON 문자열 | `audioUrl`, `audioFileName`, `durationSeconds`, `totalScenes`, `scenes` |
| `/api/generate-flow-prompts` | JSON: `scenes`, `category`, `aspectRatio`, `globalVisualStyle`, `videoClipDuration`, 선택 `apiKey` | `scenes`, `isAiGenerated`, 선택 `warning` |
| `/api/rename-videos` | JSON: `action`, `folderPath`, `scenes` 또는 `files`, `projectId`, `projectTitle`, `markdownContent`, `audioUrl` | 액션별 `files`, `exists`, `isReal`, `simulated`, `renamedCount`, `narrationCopied`, `mdSaved`, `message` |

필수 원천 자료 누락, 빈 대본, 파일 미첨부, 빈 프롬프트 장면 등 일부 요청은 400을 반환한다. 생성 API는 외부 호출 실패를 폴백 성공 응답으로 바꿀 수 있으므로 HTTP 200만으로 실제 AI 생성 성공을 판별하면 안 된다. 서버 오류는 여러 경로에서 `error.message`를 그대로 응답한다.

## 보안과 서비스 준비 과제

현재 소스의 5개 Route Handler와 파일 및 키 처리 경로를 대상으로 확인한 결과다. 공개 서비스로 전환하기 전에 아래 항목을 해결해야 한다.

| 우선순위 | 현재 상태와 영향 | 필요한 변경 |
| --- | --- | --- |
| P0 | `projectId`, `folderPath`, `originalName`, `newName`, `audioUrl`을 경로에 사용하며 허용 루트 경계를 검증하지 않음 | `realpath` 및 `relative` 기반 경계 검사, ID 및 파일명 허용 목록, 심볼릭 링크 경계 검사 |
| P0 | 파일 읽기와 쓰기 및 생성 API에 인증, 사용자 권한, 요청별 한도 검사가 없음 | 로컬 도구의 접근 경계 확립; 서비스 전환 시 인증, 소유권 확인, 요청 출처 및 비용 제한 |
| P0 | 업로드 크기와 MIME 및 실제 포맷, 입력 길이와 장면 수, 시간 숫자의 유효 범위를 서버에서 제한하지 않음 | 런타임 스키마, 유한한 양수 검사, 자원 상한, 업로드 포맷 검사 |
| P1 | UI 키가 localStorage에 지속 저장되며 배지는 실제 연결 테스트가 아닌 저장값 존재 여부로 표시 | 키 저장 정책과 삭제 동작 정리, 연결 확인 분리, 서버 키와 사용자 키 정책 일관화 |
| P1 | 생성 및 업로드 음원이 `public/projects` URL로 제공됨 | 서비스 배포 시 비공개 저장소, 인증된 다운로드, 사용자별 보관과 삭제 |
| P1 | 예외 원문과 외부 API 오류를 로그 및 사용자 경고에 포함 | 비밀 및 요청 정보 마스킹, 오류 코드와 사용자 메시지 분리 |
| P1 | 파일명 변경에 충돌 예방 및 롤백이 없음 | 미리보기 검증, 안전한 임시 이름, 실패 복구 기록 |
| P1 | 사용자 파일 처리에 동기식 fs와 큰 Buffer 할당 사용 | 작업량 제한, 비동기 I/O, 긴 작업의 큐 및 취소 처리 |

`.gitignore`는 `.env`, `.env*.local`, `*.pem`을 제외한다. 검사한 앱, 컴포넌트, 라이브러리, 타입 및 주요 문서에서는 일반적인 API 키와 개인키 패턴이 발견되지 않았다. 이 결과의 범위는 해당 파일의 패턴 검사다. Git 이력 전체와 실제 환경변수 값은 검사하지 않았으며 의존성 취약점 진단도 별도로 필요하다.

## 검증 결과

`verification-loop`의 빌드, 타입, 린트, 테스트, 보안, diff 항목을 현재 저장소에 맞춰 확인했다.

| 항목 | 명령 또는 확인 방법 | 결과 |
| --- | --- | --- |
| 타입 | `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` | PASS, 종료 코드 0 |
| 빌드 | `npm run build` | PASS, 재실행 종료 코드 0. 초기 샌드박스 실행은 `.next/static/chunks` 생성 EPERM으로 종료 코드 1; 권한 범위 확장 후 빌드 성공 |
| 린트 | `CI=1` 환경에서 `npm run lint -- --no-cache` | FAIL, 종료 코드 1. ESLint 설정 선택 화면이 나타나 자동 검사가 성립하지 않음 |
| 자동 테스트와 커버리지 | package.json 및 추적 파일 확인 | 미구성. `test` 스크립트와 테스트 파일을 확인하지 못했으며 테스트 통과율 및 커버리지 수치 없음 |
| 보안 | 5개 API의 키, 입력, 업로드 및 경로 처리 검토와 비밀 패턴 파일명 검사 | 비밀 패턴 탐지 없음. 위 P0 및 P1 설계 문제는 미해결 |
| 변경 검토 | 신규 문서, git diff와 상태, 기존 수정 파일 해시 확인 | PASS. 문서 2개만 추가; README.md와 gemini.md의 기존 수정 내용은 SHA-256 비교로 불변 확인 |
| 문서 | 로컬 링크와 공백 검사, 내용 검토 | PASS. 두 문서의 로컬 링크가 모두 존재하며 줄 끝 불필요 공백 없음 |

실제 API 키를 이용한 Gemini 생성, 브라우저 조작, 사용자 다운로드 폴더 이름 변경은 이번 문서화 작업에서 실행하지 않았다. 빌드와 타입 성공만으로 이 외부 연동 및 파일 작업의 정상 동작을 보장하지 않는다.

**서비스 배포 준비는 미완료**다. 빌드 및 타입 검증은 통과했지만 린트 초기 설정, 자동 테스트, P0 보안 과제와 실제 외부 연동 검증이 남아 있다.

## 기존 문서와 현재 구현의 주요 차이

| 기존 설명 | 현재 소스에서 확인한 상태 |
| --- | --- |
| 다크 테마 | 라이트 테마 적용 |
| 목표 시간 60초부터 300초 | UI는 30초부터 300초 |
| 장면당 3초부터 5초 | UI는 2.5초부터 5초 |
| 원클릭 기획 샘플 3종 | 기본 샘플 프로젝트는 있으나 Step 1의 해당 템플릿 버튼은 없음 |
| PDF 입력 | 텍스트, Markdown, JSON 파일을 텍스트로 읽음 |
| 엄격한 팩트체크 및 수치 보존 | 생성 지시와 레이블 편집만 구현, 독립 검증 없음 |
| 키 없이 TTS 음성 생성 | 예상 길이의 테스트 톤 WAV 생성 |
| speech_metadata 분리 및 2인 Q&A | 현재 서버 요청에 연출 메타데이터와 다중 화자 미반영 |
| 음성에 맞는 문맥 단위 장면 분할 | 고정 시간 분할 및 기존 배열 인덱스 재사용 |
| Google Flow 자동 렌더링 | 프롬프트 생성 및 복사, 외부 수동 실행 |
| 영상 내용에 맞춘 자동 매칭 | 파일 수정 시간과 배열 순서로 매칭 |
| 안전한 일괄 파일 변경 | 경로 경계, 충돌 예방, 롤백 보강 필요 |
| 편집기 원클릭 연동 | 파일 묶음과 수동 편집 절차 안내, 편집기 API 및 최종 렌더링 없음 |

## 서비스를 위한 다음 개발 단계

1. **입력 및 파일 처리 경계 확립**: API 스키마, 자원 상한, 허용 폴더, 업로드 포맷, 파일 변경 미리보기와 복구를 구현한다. 검증 기준은 잘못된 요청의 거절과 허용 루트 밖 파일의 불변이다.
2. **Gemini 실제 동작 확립**: 공식 Gemini 3.8 TTS 계약과 음성 스타일을 반영하고, API 실패 및 테스트 톤을 UI에서 명확히 표시한다. Step 4 키 전달 정책도 통일한다. 검증 기준은 실제 WAV 재생과 스타일 및 화자 설정 반영이다.
3. **대본과 음성 정렬 보존**: 장면 수 변경 시 전체 대본이 보존되도록 공통 분할 로직을 만들고, 기존 오디오와 대본 변경의 유효성을 추적한다. 검증 기준은 장면 편집 전후 대본 유실 방지와 타임라인 전체 길이 일치다.
4. **검증 자동화**: ESLint 초기 설정, 의미 있는 장면 계산 및 경로 경계 테스트, Playwright 핵심 흐름 테스트와 CI를 구성한다. 실패·폴백·업로드·파일명 충돌을 포함한다.
5. **프로젝트 및 작업 저장**: 다중 사용자 서비스가 목표라면 DB, 사용자별 미디어 저장소, 작업 상태, 재시도, 사용량 한도와 삭제 정책을 도입한다. 로컬 도구를 유지하면 다운로드 폴더 접근을 담당할 로컬 구성 요소를 명시한다.
6. **최종 영상 출력**: 수동 생성한 클립과 음원, 자막을 Remotion 또는 검증된 미디어 도구로 결합한다. 장면별 클립 길이, 비율, fps 및 음원 길이를 맞춘 뒤 MP4 결과물을 다운로드하게 한다.

다음 구현의 첫 범위로는 **경로 및 업로드 검증과 실제 TTS 계약 수정**을 권장한다. 현재 화면 흐름을 실제 제작과 서비스 운영에 연결하는 데 필요한 선행 조건이다.
