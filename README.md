# 🎬 AI Video Pipeline Studio

> **다양한 분야(제품, 서비스, IT·테크, 지식·교양, 건축·공학)의 원천 자료를 입력받아 1~5분 분량의 쇼츠(9:16) 및 롱폼(16:9) 영상 제작 전 과정을 자동화하는 차세대 로컬 기반 AI 영상 스튜디오**

---

## 📌 목차
1. [프로젝트 개요](#-프로젝트-개요)
2. [실행 환경 및 구동 가이드 (Localhost)](#-실행-환경-및-구동-가이드-localhost)
3. [현재까지 개발 완료된 핵심 기능 (Phase 1 ~ Phase 5)](#-현재까지-개발-완료된-핵심-기능-phase-1--phase-5)
4. [시스템 아키텍처 및 파이프라인](#-시스템-아키텍처-및-파이프라인)
5. [기술 스택](#-기술-스택)
6. [프로젝트 디렉토리 구조](#-프로젝트-디렉토리-구조)
7. [실전 제작 워크플로우 (SOP 요약)](#-실전-제작-워크플로우-sop-요약)

---

## 💡 프로젝트 개요

**AI Video Pipeline Studio**는 복잡하고 시간이 많이 소요되던 기존 영상 기획 및 AI 비디오 렌더링 과정을 **5단계 인터랙티브 파이프라인(5-Step Pipeline)**으로 자동화한 올인원 스튜디오 솔루션입니다.

- **원천 자료 하나로 끝나는 기획**: 제품 스펙, 기술 문서, 블로그 글 등을 투입하면 5단계 서사 구조(훅 - 문제 - 오해 - 반전/기술 - 결론)의 대본과 후속 시리즈 기획안을 자동 생성합니다.
- **음성 기반 정밀 타임코드 분할**: Gemini 3.8 TTS로 실측된 오디오 재생 시간(초)에 맞춰 최적의 영상 장면(Scene)을 균등 분할($N = \lceil T / 3.5 \rceil$)합니다.
- **Google Flow 최적화 3단계 프롬프트**: Nano Banana 2(베이스 및 3D 인포그래픽) 및 Omni 1.1 Flash(모션 비디오) 전용 프롬프트를 일괄 생성하고, 마스터 매뉴얼(`생성할_Video.md`)을 원클릭으로 내보냅니다.
- **로컬 비디오 일괄 정렬 & 편집기 연동**: Google Flow에서 다운로드한 무작위 파일명의 영상 클립들을 `01_`, `02_`, `03_` 순서로 일괄 리네이밍하고 나레이션 오디오(`00_narration.wav`)와 함께 동기화하여 CapCut / Vrew에 바로 드래그앤드롭할 수 있도록 지원합니다.

---

## 🖥 실행 환경 및 구동 가이드 (Localhost)

본 애플리케이션은 **사용자의 로컬 PC(Localhost)** 환경에서 동작하는 풀스택 웹 애플리케이션입니다.

### 1. 왜 로컬 호스트(Localhost) 환경인가요?
1. **로컬 파일시스템 직접 제어 (Step 5 비디오 정렬)**:
   - Google Flow에서 렌더링되어 PC의 다운로드 폴더에 저장된 `.mp4` 클립들을 브라우저와 연동된 로컬 백엔드 API가 직접 스캔하고 안전하게 일괄 리네이밍(`01_`, `02_`...)합니다.
2. **로컬 오디오 에셋 자동 생성 및 즉각 서빙**:
   - 합성된 나레이션 WAV 파일(`public/projects/[id]/narration.wav`)을 로컬 디렉터리에 저장하고, 브라우저에서 네트워크 대기시간 없이 즉시 재생 및 분석할 수 있습니다.
3. **데이터 보안 및 API Key 안전성**:
   - 사용자의 Gemini API Key와 프로젝트 기획 자료가 외부 제3자 호스팅 서버로 전송되지 않고, 오직 사용자의 로컬 환경과 Google 공식 API 간에만 직접 통신합니다.
4. **오프라인/무료 로컬 룰 기반 엔진 (Fallback) 내장**:
   - Gemini API Key가 없는 상태에서도 애플리케이션의 모든 5개 단계와 UI가 100% 정상 작동하도록 자체 룰 기반 대본/프롬프트 생성 및 Synthetic WAV 생성 엔진이 로컬에 탑재되어 있습니다.

---

### 2. 실행 환경 요구사양 (Prerequisites)
- **Node.js**: `v18.17.0` 이상 (권장: `Node.js 20.x LTS` 이상)
- **패키지 매니저**: `npm` (또는 `yarn`, `pnpm`)
- **지원 운영체제**: Windows, macOS, Linux
- **실행 포트**: 기본 `3000` (`http://localhost:3000`)
- **웹 브라우저**: Google Chrome, Microsoft Edge, Safari 등 최신 모던 브라우저
- **선택 사항**: Google Gemini API Key (Gemini 3.8 모델 활용 시 필요)

---

### 3. 설치 및 실행 절차 (Quick Start)

#### ① 저장소 클론 및 프로젝트 디렉터리 이동
```bash
git clone <repository-url>
cd video_generator
```

#### ② 의존성 패키지 설치
```bash
npm install
```

#### ③ 환경 변수 설정 (선택 사항)
프로젝트 루트 디렉터리에 `.env.local` 파일을 생성하고 Gemini API 키를 입력합니다:
```bash
# .env.local
GEMINI_API_KEY=AIzaSy...당신의_구글_제미나이_API키
```
> 💡 **참고**: API 키를 `.env.local`에 설정하지 않더라도, **웹 UI 좌측 사이드바 하단**에서 언제든지 직접 입력하여 즉시 연결할 수 있습니다. 키가 없어도 내장 룰 엔진으로 모든 기능을 테스트할 수 있습니다.

#### ④ 로컬 개발 서버 실행
```bash
npm run dev
```

터미널에 다음과 같은 메시지가 출력되면 정상 실행된 것입니다:
```text
  ▲ Next.js 14.2.24
  - Local:        http://localhost:3000
  - Network:      http://<your-ip>:3000

 ✓ Ready in 1500ms
```

#### ⑤ 웹 브라우저 접속
웹 브라우저를 열고 다음 주소로 접속합니다:
👉 **[http://localhost:3000](http://localhost:3000)**

#### ⑥ 프로덕션 빌드 및 실행 (선택 사항)
```bash
npm run build
npm start
```

#### ⑦ Windows 더블클릭 실행 & 바탕화면 바로가기 설치 (권장)
PowerShell 명령을 직접 입력하지 않고 프로젝트 폴더의 `.bat` 파일을 더블클릭해 바로 사용할 수 있습니다:
- **`Install-Desktop-Shortcuts.bat`**: 의존성 자동 설치 후 바탕화면에 `AI Video Studio`(실행) 및 `AI Video Studio - Stop`(종료) 바로가기 생성
- **`Start-AI-Video-Studio.bat`**: 프로젝트 폴더에서 로컬 서버를 바로 실행하고 브라우저 열기
- **`Stop-AI-Video-Studio.bat`**: 실행 중인 로컬 서버 종료

---

## 🚀 현재까지 개발 완료된 핵심 기능 (Phase 1 ~ Phase 5)

모든 단계의 기획 및 구현이 완료되어 있으며, 각 기능은 상호 유기적으로 연동됩니다.

### 📍 [Phase 1] 프로젝트 스캐폴딩 & 워크스페이스 레이아웃
- **모던 스튜디오 다크 테마**: Tailwind CSS 기반 글래스모피즘(Glassmorphism)과 마이크로 인터랙션 적용.
- **사이드바 프로젝트 관리**:
  - 신규 프로젝트 원클릭 생성, 프로젝트 복제(`사본`), 삭제 기능.
  - 전체 프로젝트 JSON 내보내기/가져오기(백업 및 복원) 지원.
  - API Key 실시간 등록 및 연결 상태 배지(`Connected` / `Local Mode`).
- **5단계 스텝 위저드(Step Wizard)**: 상단 진행 상태 헤더를 통한 1~5단계 원활한 탭 전환 및 데이터 유지.
- **로컬 스토리지(`localStorage`) 실시간 자동 저장**: 페이지 새로고침 시에도 모든 기획 내용과 씬 데이터 보존.

---

### 📍 [Phase 2] 원천 자료 입력, 5단계 서사 대본 & 주제 확장 엔진
- **Tab 1: 원천 자료 입력 & 기획 설정 (`Step1Planning`)**:
  - 원천 텍스트, 제품 스펙, 기술 자료 직접 입력.
  - 3가지 원클릭 샘플 템플릿 제공:
    1. *초경량 접이식 전기 자전거* (제품 홍보 9:16 쇼츠)
    2. *스마트 노션 CRM 자동화 솔루션* (서비스 소개 9:16 쇼츠)
    3. *차세대 양자 컴퓨터 큐비트 냉각 기술* (IT/테크 16:9 롱폼)
  - 6종 카테고리 지원: `제품`, `서비스`, `IT·테크`, `지식·교양`, `건축·공학`, `범용`.
  - 포맷 선택: 모바일 쇼츠(`9:16`) vs 롱폼(`16:9`).
  - 목표 영상 길이 조절: `60초 ~ 300초` 슬라이더.
  - 핵심 강조 포인트 및 수치 입력 필드.
- **Tab 2: 5단계 서사 대본 에디터 & 주제 확장 (`Step2Script`)**:
  - **Gemini 3.8 Flash 대본 생성 API (`/api/generate-script`)**: 최신 `@google/genai` SDK의 Structured JSON 스키마 적용.
  - **엄격한 5단계 서사 구조 보장**:
    1. `0~3초 오프닝 훅 (Hook)`: 시청자 이탈을 방지하는 파격적 질문/수치
    2. `문제 발생 (Problem)`: 일상적 고통 및 페인포인트 제기
    3. `원인 오해 (Misconception)`: 기존 통념 및 이전 방식의 기술적 한계
    4. `반전 / 핵심 기술 해결 (Solution)`: 과학적 원리 및 핵심 스펙 제시
    5. `결론 및 CTA (Conclusion)`: 가치 요약 및 행동 유도
  - **수치 팩트체크 레이블(`metricLabel`)**: 원천 자료의 핵심 수치를 왜곡 없이 자동 추출하여 시각 배지로 표시.
  - **발화 톤(`speechStyle`) 프리셋**: `호기심/에너지`, `차분하고 신뢰감`, `전문가 해설`, `유머러스` 등 원클릭 변경.
  - **호흡 조절 태그 삽입**: `<short pause>`, `<breath>` 등 음성 연출 태그 원클릭 삽입.
  - **후속 시리즈 기획안(Topic Expansion) 3~5선 도출**: 입력된 자료 1건에서 파생된 연관 주제 목록 제공 및 '이 주제로 새 프로젝트 시작' 버튼 연동.

---

### 📍 [Phase 3] Gemini 3.8 Flash TTS & 실측 시간 기반 장면 자동 계산기
- **Tab 3: TTS 음성 합성 및 타임라인 에디터 (`Step3TTS`)**:
  - **Gemini 3.8 Flash TTS API (`/api/generate-tts`)**:
    - 모델: `gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts`.
    - 최신 규격 준수: 본문 텍스트와 음성 연출 메타데이터(`speech_metadata`) 분리 전달.
    - 화자 선택: `Kore`, `Aoede`, `Fenrir`, `Puck`, `Charon` 등 지원.
  - **표준 WAV 생성 및 정밀 길이 측정 (`audio-analyzer.ts`)**:
    - 바이너리 WAV 헤더 파싱을 통해 실측 재생 시간($T$초, 소수점 1자리) 정밀 산출.
    - `/public/projects/[projectId]/narration.wav`에 자동 저장 및 브라우저 즉시 재생.
  - **외부 오디오 파일 업로드 지원 (`/api/upload-audio`)**:
    - 외부에서 제작한 `.mp3`, `.wav` 파일을 드래그앤드롭하여 업로드 시 자동으로 재생 시간을 추출하고 씬을 분할.
  - **장면(Scene) 자동 분할 알고리즘**:
    - 공식: $N = \lceil T / 3.5 \rceil$ (장면당 기준 시간 3.0~5.0초 조절 가능).
    - 전체 대본을 균등 분할하고 각 장면에 타임코드(예: `00:00 ~ 00:03.5`, `00:03.5 ~ 00:07.0`) 1:1 자동 할당.
  - **인터랙티브 타임라인 조작**: 장면 분할(Split), 이전 장면과 병합(Merge), 씬 추가/삭제 기능 지원.

---

### 📍 [Phase 4] Google Flow 3단계 프롬프트 일괄 생성 & 마스터 MD 내보내기
- **Tab 4: 3단계 프롬프트 복사 & MD 뷰어 (`Step4Prompts`)**:
  - **3단계 프롬프트 일괄 생성 API (`/api/generate-flow-prompts`)**:
    - **1차 (Base Visual - Nano Banana 2)**: 텍스트나 화살표가 배제된 순수 고화질 3D/시네마틱 배경 및 오브젝트 이미지 프롬프트.
    - **2차 (Infographic Overlay - Nano Banana 2)**: 1차 이미지 위에 3D 입체 화살표, 계측선, `metricLabel`, 한글 스펙 배지를 입체적으로 배치하는 프롬프트.
    - **3차 (Motion Video - Omni 1.1 Flash)**: 1차와 2차 이미지를 키프레임 결합하여 역동적인 카메라 워크(Push-in, Pan)와 작동 모션을 부여하는 비디오 프롬프트.
  - **크레딧 절약 전용 복사 버튼**:
    - `[초반 3개 장면 테스트 복사]`: 1~3번 씬의 화풍과 무드를 먼저 검증하여 불필요한 AI 크레딧 소모 원천 차단.
    - `[Step 1 베이스 이미지 일괄 복사]`, `[Step 2 인포그래픽 일괄 복사]`, `[Step 3 동영상 모션 일괄 복사]`.
  - **마스터 매뉴얼 컴파일러 (`lib/markdown-generator.ts`)**:
    - 프로젝트 메타데이터, 타임코드 매핑표, 1~3차 전체 프롬프트, 후속 시리즈 기획안이 집약된 `[프로젝트명]_Video.md` 자동 생성.
    - 웹 UI 실시간 마크다운 미리보기 및 원클릭 `.md` 파일 다운로드 지원.

---

### 📍 [Phase 5] 다운로드 비디오 자동 정렬기 & 편집기(CapCut / Vrew) 연동
- **Tab 5: 비디오 정렬 보드 & 편집 SOP (`Step5Renamer`)**:
  - **로컬 폴더 비디오 자동 정렬 API (`/api/rename-videos`)**:
    - Google Flow에서 무작위 파일명(예: `flow_clip_9x8f2a.mp4`)으로 다운로드된 로컬 폴더 경로 입력 시 파일 목록 자동 스캔.
    - 대본 장면 순서에 맞춰 `01_Scene01_오프닝훅.mp4`, `02_Scene02_문제발생.mp4` 등으로 원클릭 일괄 리네이밍.
    - 해당 폴더로 나레이션 오디오(`00_narration.wav`)와 마스터 매뉴얼(`생성할_Video.md`) 자동 복사 및 동기화.
  - **테스트 편의 기능**: 로컬에 비디오 파일이 없을 때 즉시 실습해볼 수 있는 '샘플 테스트 클립 생성' 기능 내장.
  - **편집기 원클릭 조립 SOP 가이드**:
    - 리네이밍 완료된 폴더를 CapCut이나 Vrew에 전체 드래그앤드롭하여 이름순(A-Z)으로 정렬하면 10초 만에 1차 컷편집이 완성되는 실전 가이드 제공.

---

### 📍 [Phase 6] 세로형 쇼핑몰 상세페이지 자동화 모듈
- **Tab 6: 상세페이지 제작 스튜디오 (`Step6DetailPage`)**:
  - **원천 자료 기반 자동 기획 API (`/api/generate-detail-page`)**:
    - Step 1의 원천 자료와 핵심 강조 포인트를 분석해 5~10개 세로형 쇼핑몰 섹션(히어로 → 문제 공감 → 핵심 기술 → 스펙 하이라이트 → 비교표 → 추천/활용 → FAQ → 혜택 CTA)을 자동 생성합니다.
    - Gemini API 키가 없어도 원천 자료의 스펙·수치·가격을 추출하는 로컬 룰 기반 폴백 엔진으로 즉시 사용할 수 있습니다.
  - **섹션별 카피 & 이미지 프롬프트 편집기**:
    - 섹션 추가·삭제·순서 이동, 레이아웃/카피/불릿/수치 배지 수정, 1차 베이스 이미지 프롬프트 및 2차 인포그래픽 프롬프트 개별·일괄 복사, 생성 이미지 직접 첨부를 지원합니다.
  - **실시간 860px 미리보기 & 다중 내보내기 (`lib/detail-page-export.ts`)**:
    - 4종 커머스 테마(`클린 커머스`, `프리미엄 느와르`, `라이프스타일 웜`, `테크 스펙`), 강조색, 폭(`780px`/`860px`/`1000px`) 실시간 프리뷰.
    - **HTML 파일 저장 / 쇼핑몰 에디터용 HTML 코드 복사**, **전체 통이미지 PNG 및 섹션별 분할 PNG 내보내기**, **상세페이지 기획서 Markdown 다운로드**를 지원합니다.

---

## 🏗 시스템 아키텍처 및 파이프라인

```mermaid
flowchart TD
    subgraph S1 [Tab 1: Input & Planning]
        A[원천 자료 입력\n텍스트 / 제품스펙 / 샘플템플릿] --> B[카테고리 & 포맷 설정\n9:16 쇼츠 vs 16:9 롱폼 / 1~5분]
    end

    subgraph S2 [Tab 2: Script & Expansion]
        B --> C[Gemini 3.8 Flash 대본 생성\nStructured Outputs JSON]
        C --> D[5단계 서사 구조 대본\n훅 - 문제 - 오해 - 반전/기술 - 결론/CTA]
        C --> E[수치/팩트체크 레이블 추출\nmetricLabel]
        C --> F[후속 시리즈 확장 주제 3~5선]
    end

    subgraph S3 [Tab 3: TTS & Scene Calculation]
        D --> G[Gemini 3.8 Flash TTS 호출\nspeech_metadata 분리]
        G --> H[표준 WAV 오디오 생성 & 로컬 저장]
        H --> I[실측 재생 시간 T초 정밀 산출]
        I --> J[장면 N개 자동 분할\nN = ceil T / 3.5]
        J --> K[타임코드 1:1 매핑]
    end

    subgraph S4 [Tab 4: Google Flow Prompts & Master MD]
        J --> L[Google Flow 3단계 프롬프트 일괄 생성]
        L --> M1[1차: 베이스 비주얼 이미지\nNano Banana 2]
        L --> M2[2차: 3D 인포그래픽 & 스펙 오버레이\nNano Banana 2]
        L --> M3[3차: 키프레임 연동 모션 비디오\nOmni 1.1 Flash]
        L --> N[생성할_Video.md 자동 컴파일 & 다운로드]
    end

    subgraph S5 [Tab 5: Auto-Renamer & Post-Edit]
        O[Google Flow 다운로드 클립 폴더] --> P[로컬 폴더 비디오 자동 정렬 API]
        P --> Q[01_, 02_, 03_ 일괄 리네이밍\n+ 00_narration.wav 동기화]
        Q --> R[CapCut / Vrew 타임라인 원클릭 조립]
    end

    S1 --> S2 --> S3 --> S4 --> S5
```

---

## 🛠 기술 스택 (Tech Stack)

| 구분 | 기술 / 라이브러리 | 적용 목적 및 특징 |
| :--- | :--- | :--- |
| **Frontend Framework** | **Next.js 14.2 (App Router)** | 반응형 웹 애플리케이션 및 모던 SSR/클라이언트 렌더링 |
| **UI Library & Style** | **React 18, Tailwind CSS** | 글래스모피즘 기반 다크 테마 디자인 및 모던 UI 컴포넌트 |
| **Icons** | **Lucide React** | 직관적이고 미려한 파이프라인/편집기 인터페이스 아이콘 |
| **AI SDK** | **@google/genai (v2.24+)** | Google 공식 최신 SDK, Gemini 3.8 Flash & TTS 연동 |
| **AI Models** | **Gemini 3.8 Flash** | 5단계 서사 대본 작성, 팩트체크, 프롬프트 생성 |
| | **Gemini 3.8 Flash TTS** | 초고음질 음성 합성 및 발화 스타일링 |
| | **Nano Banana 2** | 베이스 비주얼 이미지 및 3D 인포그래픽 오버레이 |
| | **Omni 1.1 Flash** | 키프레임 기반 카메라 워크 및 모션 비디오 클립 렌더링 |
| **Backend & Runtime** | **Next.js Route Handlers (Node.js)** | 파일시스템(fs) 기반 로컬 파일 리네이밍 및 WAV 에셋 서빙 |
| **Audio Processing** | **Custom WAV Parser & Synthesizer** | 실측 오디오 재생 시간 계산 및 무음/합성 WAV 지원 |
| **State Management** | **localStorage + Project Store** | 브라우저 로컬 저장소 기반 프로젝트 자동 영속성 유지 |

---

## 📁 프로젝트 디렉토리 구조

```text
video_generator/
├── README.md                      # 프로젝트 소개 및 실행 가이드 (본 문서)
├── DEVELOPMENT_PLAN.md            # 상세 개발 계획서 및 설계 명세
├── SOP_WORKFLOW.md                # 실전 운영 매뉴얼 및 크레딧 절약 가이드
├── project_video.md               # 생성할_Video.md 마스터 마크다운 표준 규격
├── package.json                   # 의존성 패키지 및 스크립트 정의
├── tsconfig.json                  # TypeScript 설정
├── tailwind.config.js             # Tailwind CSS 디자인 시스템 설정
├── .env.example                   # 환경 변수 템플릿
├── .env.local                     # 로컬 API 키 (Git 제외)
├── app/
│   ├── layout.tsx                 # 루트 레이아웃 & 테마 공급자
│   ├── page.tsx                   # 메인 스튜디오 대시보드 (5-Step 통합 컨트롤러)
│   ├── globals.css                # 글래스모피즘 및 다크 UI 전역 스타일
│   └── api/
│       ├── generate-script/       # [Phase 2] 대본 & 팩트체크 & 주제 확장 API
│       ├── generate-tts/          # [Phase 3] Gemini 3.8 TTS & 재생시간 분석 API
│       ├── upload-audio/          # [Phase 3] 외부 오디오 파일 업로드 & 길이 측정 API
│       ├── generate-flow-prompts/ # [Phase 4] Google Flow 3단계 프롬프트 일괄 생성 API
│       └── rename-videos/         # [Phase 5] 로컬 비디오 일괄 넘버링 & 파일 동기화 API
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx            # 프로젝트 목록 관리 & API 키 설정 바
│   │   └── StepHeader.tsx         # 5단계 파이프라인 진행 상태 헤더 바
│   └── steps/
│       ├── Step1Planning.tsx      # Tab 1: 원천 자료 입력 & 기획 설정
│       ├── Step2Script.tsx        # Tab 2: 5단계 서사 대본 에디터 & 주제 확장
│       ├── Step3TTS.tsx           # Tab 3: TTS 오디오 플레이어 & 씬 타임라인
│       ├── Step4Prompts.tsx       # Tab 4: 3단계 프롬프트 복사 & MD 뷰어
│       └── Step5Renamer.tsx       # Tab 5: 비디오 순서 정렬 & CapCut 연동 매칭 보드
├── lib/
│   ├── audio-analyzer.ts          # WAV 헤더 파서 & 재생 시간 측정 엔진
│   ├── markdown-generator.ts      # [프로젝트명]_Video.md 마크다운 컴파일러
│   ├── project-store.ts           # 로컬 스토리지 기반 프로젝트 상태 관리
│   └── utils.ts                   # Tailwind 클래스 병합 유틸리티
├── types/
│   └── video-project.ts           # 전역 데이터 모델 (Project, Scene, Stage 등)
└── public/
    └── projects/                  # 로컬 프로젝트별 생성된 narration.wav 저장소
```

---

## ⏱ 실전 제작 워크플로우 (SOP 요약)

| 단계 | 소요 시간 | 위치 | 주요 작업 내용 |
| :---: | :---: | :---: | :--- |
| **Step 1** | 2분 | 웹앱 (Tab 1) | 원천 자료 붙여넣기 ➔ 카테고리(제품/서비스/테크 등) 및 포맷(9:16 쇼츠 / 16:9 롱폼), 목표 길이 선택 |
| **Step 2** | 3분 | 웹앱 (Tab 2) | 5단계 서사 대본 및 `metricLabel`(핵심 수치) 검토 ➔ 필요 시 호흡 태그 및 톤 수정 |
| **Step 3** | 1분 | 웹앱 (Tab 3) | Gemini 3.8 TTS 음성 생성(`narration.wav`) ➔ 실측 시간에 맞춰 장면(Scene) 자동 분할 확인 |
| **Step 4** | 10분 | Google Flow | `생성할_Video.md` 다운로드 ➔ `[초반 3개 테스트 복사]`로 화풍 확인 후 3단계 프롬프트 순차 실행 |
| **Step 5** | 2분 | 웹앱 + 캡컷/브루 | 다운로드 폴더 자동 리네이밍(`01_`, `02_`...) ➔ 편집기로 전체 드래그앤드롭하여 원클릭 컷편집 완성 |

> 💰 **크레딧 절약 팁**: Google Flow에서 전체 장면을 한 번에 생성하기 전, Tab 4의 **`[초반 3개 장면 테스트 복사]`** 버튼을 사용하여 1~3번 씬의 스타일을 먼저 점검하세요!