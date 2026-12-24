# 세로형 쇼핑몰 상세페이지 자동화 모듈 개발기획서

- **문서 상태**: 승인 완료 (Phase 6 기준)
- **대상 저장소**: `jwmaxum/video_generator` (`AI Video Pipeline Studio`)
- **관련 모듈**: Step 6 (`Step6DetailPage`), `/api/generate-detail-page`, `lib/detail-page.ts`, `lib/detail-page-export.ts`

---

## 1. 기획 배경 및 목표

`AI Video Pipeline Studio`는 Step 1에서 입력한 원천 자료(제품 스펙, 핵심 수치, 가격/혜택 등)를 바탕으로 1~5분 영상 제작 파이프라인(Step 2~5)을 자동화합니다.
여기에 **Step 6: 세로형 쇼핑몰 상세페이지 자동화 모듈**을 추가하여, 동일한 원천 자료로 **영상 콘텐츠와 커머스 상세페이지를 동시에 제작하는 원소스 멀티유즈(OSMU)** 워크플로우를 제공합니다.

### 핵심 목표
1. **원천 자료 재활용**: Step 1의 `sourceContent`, `keyHighlights`, `category`, `title`을 그대로 연동하고 Step 1 → Step 6 바로 이동을 지원합니다.
2. **한국 커머스 전환 구조 자동 설계**: 스마트스토어·쿠팡·와디즈 표준 폭(`860px`) 기준의 8단계 세로형 섹션 기획 및 카피를 자동 생성합니다.
3. **비주얼 제작 연결**: 섹션별 1차 베이스 이미지 프롬프트(Nano Banana 2 / Gemini Image) 및 2차 인포그래픽 오버레이 프롬프트를 생성하고, 실제 생성 이미지를 섹션별로 첨부할 수 있습니다.
4. **즉시 업로드 가능한 다중 내보내기**: 독립 HTML 파일 및 쇼핑몰 에디터 코드 복사, 전체 통이미지 PNG, 섹션별 분할 PNG, Markdown 기획서를 지원합니다.
5. **오프라인/무료 폴백 보장**: `GEMINI_API_KEY`가 없어도 원천 자료 파싱 기반의 로컬 룰 엔진으로 100% 동작합니다.

---

## 2. 사용자 흐름 (User Flow)

```mermaid
flowchart TD
    A["Step 1: 원천 자료 & 핵심 수치 입력"] --> B["Step 6: 상세페이지 스튜디오 진입"]
    B --> C["생성 옵션 설정 (카피 톤 / 타깃 / 섹션 수 / 테마 / 폭)"]
    C --> D{"Gemini API 키 유무"}
    D -->|있음| E["/api/generate-detail-page (Gemini 3.8 Flash 구조화 출력)"]
    D -->|없음 또는 오류| F["로컬 룰 기반 파싱 엔진 (Fallback)"]
    E --> G["좌측 편집기 · 우측 860px 실시간 세로 미리보기"]
    F --> G
    G --> H["섹션 순서 변경 · 카피/불릿 수정 · 이미지 프롬프트 복사"]
    H --> I["(선택) 생성된 제품 이미지 섹션별 첨부"]
    I --> J["다중 내보내기"]
    J --> K1["HTML 파일 / 쇼핑몰 에디터 코드 복사"]
    J --> K2["전체 통이미지 PNG / 섹션별 분할 PNG"]
    J --> K3["기획서 & 프롬프트 Markdown (.md)"]
```

---

## 3. 기능 명세 (Functional Specification)

### 3.1 8단계 세로형 커머스 섹션 구조

| 순서 | 섹션 유형 (`type`) | 목적 | 기본 레이아웃 (`visualLayout`) |
| :---: | :---: | :--- | :--- |
| 01 | `hero` | 시선 집중 메인 배너, 핵심 가치 & 대표 수치 배지 | `hero-banner` |
| 02 | `pain` | 기존 제품/방식의 불편함 공감 및 문제 제기 | `split-card` |
| 03 | `solution` | 핵심 기술·소재·설계 원리 제시 | `split-card` |
| 04 | `specs` | 원천 자료 기반 핵심 스펙·수치 하이라이트 | `metric-grid` |
| 05 | `comparison` | 기존 일반 제품 vs 본 제품 항목별 비교 | `comparison-table` |
| 06 | `usecase` | 추천 대상 및 실사용 시나리오 제시 | `checklist` |
| 07 | `faq` | 구매 전 자주 묻는 질문, 관리법, 구성품 신뢰 보증 | `checklist` |
| 08 | `cta` | 가격·증정·한정 혜택 요약 및 구매 행동 유도 | `cta-box` |

- 섹션 수는 **5~10개** 범위에서 생성 가능하며, 생성 후에도 섹션 추가·삭제·위/아래 순서 변경을 지원합니다.

### 3.2 디자인 테마 & 캔버스 규격
- **테마 프리셋 4종**:
  - `smartstore-clean` (클린 커머스: 화이트 & 인디고, 스마트스토어/쿠팡 정석)
  - `editorial-noir` (프리미엄 느와르: 딥 다크 & 골드, 테크/하이엔드 가전)
  - `warm-living` (라이프스타일 웜: 아이보리 & 테라코타, 리빙/뷰티/푸드)
  - `tech-cyber` (테크 스펙: 화이트/네이비 & 시안, IT/SaaS/공학)
- **강조 색상(Accent Color)**: 컬러 피커로 브랜드 컬러를 실시간 변경합니다.
- **캔버스 폭**: `860px` (스마트스토어·쿠팡 표준, 기본값) / `780px` (모바일 최적화) / `1000px` (와이드 랜딩).

### 3.3 카피 & 이미지 프롬프트 스튜디오
- **카피 톤 4종**: 구매 전환형(`persuasive`), 프리미엄 감성(`premium`), 친근한 공감형(`friendly`), 스펙·데이터형(`technical`).
- **팩트체크 원칙**: 원천 자료에 없는 수치·인증·할인율·리뷰 수를 지어내지 않도록 시스템 프롬프트에 명시하고, 폴백 엔진도 원천 텍스트에서 직접 추출합니다.
- **섹션별 편집 항목**: 섹션 관리명, 유형, 레이아웃, 상단 라벨(`eyebrow`), 강조 수치 배지(`metricBadge`), 메인 헤드라인, 서브 헤드라인, 본문, 핵심 포인트 리스트(`bullets`), CTA 버튼 문구.
- **이미지 프롬프트 & 실사 첨부**:
  - **1차 베이스 이미지 프롬프트**: 세로형(`4:5`) 커머스 스튜디오 컷 영문 프롬프트.
  - **2차 인포그래픽 프롬프트**: 치수선·한국어 수치 배지·비교표 오버레이용 프롬프트.
  - 섹션별 개별 복사 및 전체 섹션 프롬프트 일괄 복사, 섹션당 최대 4MB 이미지 파일 첨부(PNG/JPG/WebP/GIF)를 지원합니다.

### 3.4 다중 내보내기 (Export)
1. **HTML 내보내기**:
   - 독립 `.html` 파일 다운로드 및 스마트스토어/쿠팡 HTML 에디터용 스니펫(`<style> + <div class="dp-root">`) 원클릭 복사.
   - 미첨부 이미지 슬롯에 프롬프트 가이드 표시 여부 토글 지원.
   - 모든 텍스트 엄격한 HTML 이스케이프 처리 및 데이터 URL 검증으로 XSS 방지.
2. **PNG 이미지 내보내기** (브라우저 HTML5 Canvas 2D 렌더링):
   - **전체 통이미지 PNG**: 2x Retina 해상도(브라우저 캔버스 최대 높이 초과 시 1x 자동 조정)로 전체 섹션을 세로 병합해 다운로드.
   - **섹션별 분할 PNG**: 개별 섹션 저장 및 전체 섹션 순차 분할 저장(`01_...png`, `02_...png`...) 지원.
3. **Markdown 기획서 내보내기**:
   - 프로젝트 메타데이터, 섹션 목차표, 섹션별 카피 및 이미지 프롬프트가 정리된 `.md` 파일 다운로드.

---

## 4. 기술 아키텍처 & 구현 파일 맵

### 4.1 데이터 모델 (`VideoProject.detailPage`)
기존 `localStorage` 영속성 및 JSON 백업/복원과 자동 호환되도록 `VideoProject`에 선택 필드(`detailPage?: DetailPagePlan`)로 저장합니다.

### 4.2 구현 파일 구성
| 경로 | 역할 |
| :--- | :--- |
| `lib/detail-page.ts` | 타입 정의, 4종 테마/톤/섹션 메타데이터, 입력 검증, 로컬 룰 기반 폴백 생성기 |
| `lib/detail-page-export.ts` | HTML(문서/스니펫), Canvas 2D PNG(전체/분할), Markdown 및 프롬프트 묶음 내보내기 |
| `app/api/generate-detail-page/route.ts` | `gemini-3.8-flash` 구조화 JSON 생성 API + 안전한 폴백 처리 |
| `components/steps/Step6DetailPage.tsx` | 좌측 에디터 · 우측 실시간 세로 미리보기 스튜디오 UI |
| `components/layout/StepHeader.tsx`, `app/page.tsx`, `components/steps/Step1Planning.tsx` | Step 6 탭 추가 및 Step 1 → Step 6 바로가기 연결 |

---

## 5. 추후 고도화 로드맵 (Phase 6-B 후보)

1. **AI 이미지 직접 생성 연동**: 앱 내부에서 Gemini 이미지 생성 API(Nano Banana)를 호출해 섹션 이미지를 자동 생성·배치.
2. **분할 PNG 묶음 다운로드(ZIP)**: 섹션별 분할 PNG와 HTML/MD를 단일 `.zip` 패키지로 일괄 다운로드.
3. **쇼핑몰 플랫폼별 특화 프리셋**: 네이버 스마트스토어 / 쿠팡 로켓그로스 / 와디즈 펀딩별 권장 섹션 템플릿 및 상품정보제공고시 블록 추가.
4. **Step 2 대본 데이터 교차 연동**: Step 2에서 편집한 5단계 서사 카피와 `metricLabel`을 상세페이지 초안에 선택 반영.
