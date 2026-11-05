# Cloudflare 웹앱 배포 설정과 절차

확인 기준일은 **2026년 11월 4일 KST**다. 현재 프로젝트는 Next.js 14.2.35 기반 로컬 영상 제작 보조 앱이다. Cloudflare에서 UI와 생성 API를 서비스할 수 있지만, 배포 전 **프레임워크 호환성, 음원 저장, 로컬 파일 정리, 인증과 사용량 제한**을 변경해야 한다. 환경변수 설정만으로 현재의 5단계 전체가 클라우드에서 완성되지는 않는다.

이 문서는 실제 배포를 준비할 때 사용할 설정과 실행 순서다. 현재 기능과 개발 우선순위는 [서비스 개발 로드맵](DEVELOPMENT_ROADMAP.md), 세부 구현은 [구현 현황](IMPLEMENTATION_STATUS.md)에 정리했다. 아래 설정 파일, 스크립트, 저장소 바인딩과 신규 변수는 **추가 구현할 설계 예시**이며 현재 저장소에는 적용하지 않았다.

## 배포 경로 선택

| 경로 | 용도 | 현재 프로젝트에 대한 판단 |
| --- | --- | --- |
| Cloudflare Workers와 OpenNext | 기존 Next.js 앱을 어댑터로 빌드해 Workers에서 실행 | 기존 구조를 유지할 첫 검토 경로. 지원 Next.js 버전으로 올리고 파일 저장을 변경해야 함 |
| Cloudflare Workers와 vinext | Cloudflare가 현재 신규 Next.js 앱에 안내하는 Vite 기반 경로 | 별도 프레임워크 전환 후보. 기존 앱은 기능 호환성과 회귀 검사 후 선택 |
| Cloudflare Pages 정적 배포 | 정적으로 내보낼 수 있는 UI 제공 | 현재 POST Route Handler 5개를 함께 실행하는 구조에 맞지 않음. API를 별도 Workers로 분리할 때 검토 |
| Cloudflare를 앞단에 둔 별도 Node.js 서버 | 기존 서버 실행을 유지하며 CDN과 접근 제어 적용 | 서버 디스크 접근은 서버 자신에게만 가능. 원격 서버도 사용자 PC 다운로드 폴더를 직접 정리할 수 없음 |

현재 Cloudflare 문서는 신규 프로젝트에서 beta 상태인 vinext를 안내하고, 기존 OpenNext 앱에는 수동 어댑터 구성을 제공한다. 자동 감지 배포와 수동 OpenNext 절차를 혼합하지 않는다. 이 문서의 실행 예시는 **기존 Next.js를 유지하는 수동 OpenNext 경로**다. [Cloudflare Next.js 가이드](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/), [수동 OpenNext 가이드](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/)

### 프레임워크 호환성

현재 잠금 파일은 Next.js `14.2.35`, React `18.3.1`이다. 조사 시점 npm에 배포된 `@opennextjs/cloudflare@1.20.16`은 Next.js에 `>=15.5.29 <16 || >=16.4.5`, Wrangler에 `^4.148.0`을 요구한다. 현재 Next.js 14는 이 범위 밖이다. 예전 개요 문서의 Next.js 14 지원 문구보다 **설치할 패키지의 실제 peerDependencies**를 기준으로 판단한다. [공식 npm 메타데이터](https://registry.npmjs.org/@opennextjs%2Fcloudflare/latest)

전환 작업 시작 시 다음 명령으로 당시 배포된 버전과 엔진을 확인하고, 지원되는 Next.js와 React 조합을 선택해 잠금 파일에 고정한다. peer 충돌을 강제로 무시하거나 `dangerouslyUseUnsupportedNextVersion`으로 운영 배포를 진행하지 않는다.

```powershell
npm view @opennextjs/cloudflare version peerDependencies engines --json
npm view next version peerDependencies engines --json
npm view wrangler version engines --json
```

Next.js 업그레이드에는 `experimental.serverComponentsExternalPackages` 등 버전별 설정 변경, React 호환성, ESLint 실행 방식, SDK 번들링 확인을 포함한다. `next build` 통과와 Workers 실행 성공은 별도로 검증한다.

이번 조사에서 게시 여부와 패키지 호환 범위를 확인한 기준 조합은 **Next.js 16.4.5, OpenNext 1.20.16, Wrangler 4.157.0**이다. Next.js의 Node 요구는 20.9 이상, Wrangler의 요구는 22 이상이므로 현재 Node.js 24.22.1은 이 조건을 충족한다. React 18.3.1은 패키지 peer 범위에 포함되지만 App Router의 실제 동작과 선택한 React 버전의 회귀 검증은 별도로 수행한다. 이 조합의 프로젝트 실행을 이번 문서화에서 시험한 것은 아니다. [Next npm 메타데이터](https://registry.npmjs.org/next/latest), [Wrangler npm 메타데이터](https://registry.npmjs.org/wrangler/latest)

## 현재 기능의 배포 영향

| 기능과 소스 | 현재 방식 | Cloudflare 전환 방법 |
| --- | --- | --- |
| 기획, 대본 편집, Markdown 생성 | 브라우저 상태와 문자열 처리 | 기존 UI를 활용하고 도메인 변경 시 JSON 백업과 가져오기 제공 |
| [대본 생성](../app/api/generate-script/route.ts), [프롬프트 생성](../app/api/generate-flow-prompts/route.ts) | Gemini HTTP 요청과 규칙 기반 폴백 | Workers에서 SDK와 요청 계약 검증, 인증·호출 한도·명시적 실패 정책 추가 |
| [음성 생성](../app/api/generate-tts/route.ts) | `public/projects/{id}/narration.wav`에 fs 쓰기 | R2에 저장하고 객체 키 또는 인증된 미디어 URL 반환 |
| [오디오 업로드](../app/api/upload-audio/route.ts) | 서버 public 폴더에 원본 파일 쓰기 | 검증 후 R2 저장, 실제 포맷과 메타데이터 보존 |
| [파일 정리](../app/api/rename-videos/route.ts) | 서버 폴더 스캔과 `renameSync`, 음원 복사 | 사용자 파일 업로드와 순서 매핑, 다운로드 파일명 및 manifest 생성으로 전환 |
| 프로젝트 저장 | 브라우저 localStorage | 개인 체험은 유지 가능. 계정 간·기기 간 동기화는 D1 등의 영속 저장 필요 |
| 최종 영상 제작 | 외부 Flow 및 CapCut 또는 Vrew에서 수동 실행 | 후속 단계에서 렌더러와 비동기 작업 시스템 연결 |

Workers의 `node:fs`는 가상 파일시스템이다. `/bundle`은 읽기 전용이고 `/tmp`는 요청별 임시 저장이다. `nodejs_compat`가 있어도 현재 public 폴더를 영속 저장소로 만들거나 사용자 Windows 폴더에 접근할 수는 없다. **음원은 R2, 프로젝트와 작업 메타데이터는 D1**처럼 역할을 분리한다. [Workers fs 문서](https://developers.cloudflare.com/workers/runtime-apis/nodejs/fs/)

## 권장 서비스 구성

```mermaid
flowchart LR
    Browser[브라우저 UI] --> Access[접근 제어와 로그인]
    Access --> App[Workers의 Next.js UI 및 API]
    App --> Gemini[Google Gemini API]
    App --> R2[비공개 R2 미디어]
    App --> D1[D1 프로젝트와 작업 메타데이터]
    App --> Jobs[후속 비동기 작업]
    Jobs --> Renderer[별도 미디어 렌더러]
    Renderer --> R2
```

첫 공개 범위는 보호된 내부 스테이징으로 잡는다. 대본과 음원, 프롬프트와 다운로드 묶음을 검증한 뒤 사용자별 프로젝트 동기화와 최종 렌더링을 확장한다. D1과 비동기 큐는 기능에 맞춰 도입하며, 단순 UI 체험에 모든 구성 요소가 필수인 것은 아니다.

Step 5에서는 R2 객체를 장면 번호에 따라 매핑하고 다운로드 시 `Content-Disposition` 파일명을 부여할 수 있다. 서버가 PC의 파일명을 바꾸는 기능은 클라우드 UI의 업로드·정렬·다운로드 기능으로 바꾼다. 로컬 폴더를 계속 직접 정리하려면 별도 로컬 실행 요소를 설계해야 한다.

기존 `public/projects`의 사용자 음원이 정적 배포 자산에 포함되지 않도록 **빌드 전에 분리**한다. 저장 API만 바꾸고 기존 파일을 public 폴더에 남기면 `.open-next/assets`에 사용자 미디어가 들어갈 수 있다. localStorage의 JSON과 디스크의 음원은 각각 이전해야 한다.

## 환경변수와 바인딩

### 현재 코드에서 사용하는 값

| 이름 | 종류 | 설정 위치 | 현재 동작 |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | 서버 Secret | 로컬 Next.js는 `.env.local`; 배포 Worker는 런타임 Secret | 3개 생성 API가 `process.env.GEMINI_API_KEY`를 읽음 |
| `GEMINI_API_KEY` localStorage 값 | 브라우저에 저장한 사용자 키 | 사이드바 입력 | Step 2와 Step 3은 요청 본문에 전달하지만 Step 4는 전달하지 않음 |

운영의 첫 버전은 서버 관리 키를 사용하고, API 본문으로 받는 임의 키와 브라우저 지속 저장 정책을 정리하는 방식을 권장한다. `NEXT_PUBLIC_GEMINI_API_KEY` 같은 공개 빌드 변수에 키를 넣지 않는다. 현재 생성 코드는 요청 시 실행되므로 **실제 Gemini 키를 빌드에 제공할 필요가 없다.**

### 전환할 때 추가할 값

아래 변수 이름과 기본값은 프로젝트 설계안이다. 이를 읽는 코드와 검증 로직을 함께 구현해야 한다. 숫자는 Cloudflare 상품 한도가 아니라 이 앱을 위한 초기 정책 예시다.

| 이름 | 종류 | 예시 또는 역할 | 적용할 코드 |
| --- | --- | --- | --- |
| `APP_ENV` | 일반 변수 | `staging`, `production` | 환경 표시와 운영 정책 |
| `APP_ORIGIN` | 일반 변수 | `https://staging.example.com` | 허용 출처, 링크와 콜백 검증 |
| `GEMINI_TEXT_MODEL` | 일반 변수 | `gemini-3.8-flash` | 대본과 프롬프트의 모델 하드코딩 대체 |
| `GEMINI_TTS_MODEL` | 일반 변수 | `gemini-3.8-flash-tts` | TTS 모델 설정 |
| `AI_FALLBACK_MODE` | 일반 변수 | 운영은 `disabled` | 키 누락과 외부 오류를 테스트 톤 성공으로 숨기지 않도록 제어 |
| `MAX_UPLOAD_BYTES` | 일반 변수 | `20971520`, 20MiB | 업로드 사전 검사와 본문 읽기 제한 |
| `MAX_AUDIO_SECONDS` | 일반 변수 | `300` | 음원 길이 제한 |
| `MAX_SCENES` | 일반 변수 | `120` | 장면 수와 반복 작업 상한 |
| `AI_TIMEOUT_MS` | 일반 변수 | `60000` | 외부 요청 기한과 취소 처리 |
| `MEDIA` | R2 바인딩 | 환경별 미디어 버킷 | 음원과 클립 저장·조회·삭제 |
| `DB` | D1 바인딩 | 환경별 프로젝트 DB | 사용자 소유권, 프로젝트와 작업 상태 |
| `JOBS` | Queues 바인딩, 후속 선택 | 렌더링 작업 큐 | 비동기 생산자와 소비자 구현 시 추가 |
| 인증 공급자의 설정 | 방식별 변수와 Secret | 선택한 Access 또는 OIDC 구성에 따라 결정 | 로그인과 사용자 식별을 구현하면서 확정 |

R2와 D1은 문자열 환경변수가 아니라 **Workers 바인딩 객체**다. `process.env.MEDIA`나 버킷 이름 문자열만으로 저장 기능이 생기지 않는다. OpenNext의 `getCloudflareContext()`에서 `env.MEDIA`, `env.DB`를 얻어 사용하는 저장 계층을 구현한다. `ASSETS`와 `WORKER_SELF_REFERENCE`는 어댑터 구성용 바인딩이며 미디어 버킷과 별개다. [OpenNext 바인딩 접근](https://opennext.js.org/cloudflare/bindings)

### 배포와 빌드에만 사용하는 값

| 이름 | 위치와 목적 | 사용자 웹앱으로 전달 여부 |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | 외부 CI의 Secret. 지정 계정과 리소스에 배포할 권한 | 전달하지 않음 |
| `CLOUDFLARE_ACCOUNT_ID` | 외부 CI의 계정 선택 값 | 앱 실행에는 보통 불필요 |
| 빌드용 Node 버전 설정 | 선택한 빌드 이미지와 패키지 engines에 맞춤 | 앱의 환경변수와 구분 |
| `NEXT_PUBLIC_*` | 브라우저에 넣을 공개 값, 필요한 경우만 | 빌드 결과에 노출되므로 비밀 금지 |

Worker 런타임 Secret과 Workers Builds의 빌드 변수는 따로 설정한다. 빌드 화면에 Gemini 키를 넣었다고 API 런타임에 자동 전달되는 것은 아니다. 외부 CI 토큰에는 Workers 배포와 실제 사용하는 D1·R2·도메인 작업에 필요한 권한만 부여한다. [Workers Builds 구성](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)

## 로컬 변수 파일 관리

Next.js 개발 모드의 `.env.local`과 Workers 미리보기의 `.dev.vars` 로딩은 구분한다. 기존 파일의 실제 키를 문서나 Git으로 복사하지 않는다.

```dotenv
# .dev.vars 예시. 실제 값은 개발자 PC에서만 입력
GEMINI_API_KEY=replace-with-your-gemini-key
```

Wrangler 구성 파일이 있는 폴더에 두며, 일반 변수는 아래 `vars`에 둔다. `.dev.vars`가 있으면 Wrangler의 `.env` 계열 자동 로딩과 함께 병합되지 않는다. 환경별 `.dev.vars.<이름>`을 쓰면 해당 파일에 필요한 값을 모두 정의한다. [로컬 변수와 Secret](https://developers.cloudflare.com/workers/local-development/environment-variables/)

이 문서처럼 설정 파일을 둘로 나누는 경우 `--config wrangler.staging.jsonc`만으로 `.dev.vars.staging`가 선택되지는 않는다. 이름이 있는 환경의 파일 선택은 `--env staging` 규칙을 따른다. 여기서는 로컬 Workers 미리보기에 테스트용 `.dev.vars` 하나를 사용하고, 원격 Secret은 각 Worker 이름으로 분리한다. OpenNext의 `.env` 계열과 `NEXTJS_ENV=development`를 이용하는 개발 흐름도 따로 있으므로 도입한 흐름 하나로 통일하고 CI 빌드 디렉터리에 실제 키를 담은 `.env.local`을 가져오지 않는다. [OpenNext 환경변수 처리](https://opennext.js.org/cloudflare/howtos/env-vars), [Wrangler 환경](https://developers.cloudflare.com/workers/wrangler/environments/)

실제 전환 PR에서 `.gitignore`에는 다음 항목을 추가한다. 예제 파일은 비밀값 없이 별도 관리한다.

```gitignore
.dev.vars
.dev.vars.*
!.dev.vars.example
.wrangler/
.open-next/
```

현재 `.gitignore`는 `.env`, `.env*.local`을 제외하지만 `.dev.vars`와 OpenNext 산출물에 대한 항목은 아직 없다.

## OpenNext 설정 예시

지원 버전으로의 업그레이드와 R2 및 인증 API 구현을 마친 후 적용할 예시다. 여기서는 스테이징과 운영을 **서로 다른 Worker 및 설정 파일**로 나눈다. 이름이 있는 Wrangler 환경을 선택하는 경우와 혼합하지 않으며, 빌드·미리보기·Secret·배포에서 같은 설정 파일을 사용한다.

### 어댑터 구성

```typescript
// open-next.config.ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig();
```

`next dev`에서도 바인딩에 접근하려면 Next.js 개발 초기화에 `initOpenNextCloudflareForDev`를 연결하는 추가 구성이 필요하다. Workers 최종 검증은 어댑터 미리보기에서 수행한다. [기존 앱 시작 방법](https://opennext.js.org/cloudflare/get-started)

### 스테이징 설정

```jsonc
// wrangler.staging.jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "video-pipeline-staging",
  "main": ".open-next/worker.js",
  "compatibility_date": "2026-11-04",
  "compatibility_flags": ["nodejs_compat", "global_fetch_strictly_public"],
  "assets": {
    "directory": ".open-next/assets",
    "binding": "ASSETS"
  },
  "services": [
    { "binding": "WORKER_SELF_REFERENCE", "service": "video-pipeline-staging" }
  ],
  "r2_buckets": [
    { "binding": "MEDIA", "bucket_name": "video-pipeline-media-staging" }
  ],
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "video-pipeline-staging",
      "database_id": "REPLACE_WITH_STAGING_DATABASE_ID",
      "migrations_dir": "migrations"
    }
  ],
  "vars": {
    "APP_ENV": "staging",
    "APP_ORIGIN": "https://staging.example.com",
    "GEMINI_TEXT_MODEL": "gemini-3.8-flash",
    "GEMINI_TTS_MODEL": "gemini-3.8-flash-tts",
    "AI_FALLBACK_MODE": "disabled",
    "MAX_UPLOAD_BYTES": "20971520",
    "MAX_AUDIO_SECONDS": "300",
    "MAX_SCENES": "120",
    "AI_TIMEOUT_MS": "60000"
  },
  "observability": { "enabled": true },
  "workers_dev": true,
  "preview_urls": false
}
```

진입점 `main`, 정적 파일 `assets`, 자기 참조 `services`는 공식 템플릿을 따른다. `nodejs_compat`는 이 호환성 날짜에서는 기본으로 활성화되지만 구성 의도를 표시하기 위해 남겼다. 실제 동작은 호환성 날짜와 도구 버전으로 확인한다. 관찰 로그를 활성화하기 전에 현재 API의 예외 원문 출력에서 비밀과 요청 정보가 노출되지 않도록 수정한다. [OpenNext 공식 템플릿](https://github.com/opennextjs/opennextjs-cloudflare/blob/main/packages/cloudflare/templates/wrangler.jsonc)

### 운영 설정

`wrangler.staging.jsonc`와 같은 구조로 `wrangler.production.jsonc`를 만들고 아래 필드를 모두 운영용으로 바꾼다. `MEDIA`와 `DB`라는 바인딩 이름은 앱 코드에서 공통으로 사용하되 실제 리소스는 분리한다.

| 필드 | 스테이징 | 운영 |
| --- | --- | --- |
| `name` | `video-pipeline-staging` | `video-pipeline-production` |
| `services[0].service` | 스테이징 Worker 이름 | 운영 Worker 이름 |
| `r2_buckets[0].bucket_name` | `video-pipeline-media-staging` | `video-pipeline-media-production` |
| `d1_databases[0].database_name` | `video-pipeline-staging` | `video-pipeline-production` |
| `d1_databases[0].database_id` | 생성한 스테이징 DB ID | 생성한 운영 DB ID |
| `vars.APP_ENV` | `staging` | `production` |
| `vars.APP_ORIGIN` | 실제 스테이징 주소 | 실제 운영 주소 |
| 런타임 Secret | 테스트용 Gemini 키와 한도 | 운영용 Gemini 키와 한도 |

ISR 및 Next.js 증분 캐시를 도입하면 어댑터의 캐시 구성과 별도 바인딩을 추가한다. 앱 음원용 `MEDIA`와 `NEXT_INC_CACHE_R2_BUCKET` 같은 어댑터 캐시 바인딩을 혼용하지 않는다. 현재 설정 예시에 캐시 버킷은 포함하지 않았다.

## 배포 준비와 실행 순서

### 개발 환경과 호환 버전 확정

Windows 작업 환경에서는 어댑터의 지원 조건을 확인하고 WSL2의 Linux 환경 또는 Linux CI를 배포 검증 기준으로 잡는다. 운영체제별 네이티브 모듈이 섞이지 않도록 해당 환경에서 `npm ci`를 실행한다. 아직 어댑터가 없는 현재 저장소에서는 아래 Cloudflare 명령을 먼저 실행하지 말고, 로드맵의 호환성 및 저장소 전환을 완료한다. [OpenNext Windows 안내](https://opennext.js.org/cloudflare#Windows-support)

조사한 어댑터 버전을 재현할 때의 설치 예시는 다음과 같다. Next.js와 React 버전은 위 peerDependencies 점검과 업그레이드 검증을 선행해 확정한다.

```powershell
npm install --save-exact next@16.4.5
npm install --save-dev --save-exact @opennextjs/cloudflare@1.20.16 wrangler@4.157.0
```

### Worker와 접근 제어 준비

Cloudflare 대시보드에서 스테이징과 운영 이름에 맞는 빈 Worker 또는 자리표시자 Worker를 먼저 만든다. 실제 앱 코드나 Gemini 키를 넣기 전에 각 Worker의 **Access → Protect this Worker behind Access → All traffic**에 팀 허용 정책을 적용한다.

현재 Worker 단위 Access는 해당 Worker의 라우트, Custom Domain, `workers.dev`와 Preview를 함께 보호한다. 호스트 이름만 보호하는 구성은 그 호스트 범위만 적용되므로 다른 접근 주소도 검증한다. 공개 서비스 전환 시에는 별도 로그인과 사용자별 소유권 검사를 갖춘 뒤 공개 범위를 바꾼다. [Worker 접근 제어](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)

### 계정 로그인과 리소스 생성

다음 명령은 전환 작업에서 실제 리소스를 생성할 때 사용한다. 이번 문서화 작업에서는 실행하지 않았다.

```powershell
npx wrangler login
npx wrangler whoami

npx wrangler r2 bucket create video-pipeline-media-staging
npx wrangler r2 bucket create video-pipeline-media-production

npx wrangler d1 create video-pipeline-staging
npx wrangler d1 create video-pipeline-production
```

R2는 비공개 상태를 유지하고, D1 생성 결과의 ID를 각 설정 파일에 반영한다. 버킷 이름과 DB ID는 자격증명이 아니며, 실제 접근 권한은 계정 권한과 Worker 바인딩으로 관리한다. Wrangler 바인딩으로 R2를 사용할 때 별도 S3 액세스 키는 필요하지 않다. 브라우저 직접 업로드를 위한 S3 서명 URL을 도입할 때만 그 별도 자격증명 설계를 추가한다. [R2 Worker 바인딩](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/), [D1 시작 방법](https://developers.cloudflare.com/d1/get-started/)

### 서버 Secret 설정

기존 Worker가 준비된 후 환경별로 키를 입력한다. 명령 인자에 실제 키를 붙여 셸 기록에 남기지 않고 대화형 입력을 사용한다.

```powershell
npx wrangler secret put GEMINI_API_KEY --config wrangler.staging.jsonc
npx wrangler secret put GEMINI_API_KEY --config wrangler.production.jsonc
```

대시보드의 각 Worker에서 Settings → Variables and Secrets에 Secret으로 등록할 수도 있다. `secret put`은 기존 Worker의 라이브 버전을 변경하는 작업이므로 운영 키 교체에도 적용 범위를 확인한다. 일반 변수 `vars`에 키를 넣지 않는다. [Workers Secret 관리](https://developers.cloudflare.com/workers/configuration/secrets/)

### 타입 생성과 DB 마이그레이션

아래 DB 명령은 `migrations/`에 검토한 스키마가 추가된 이후에 실행한다. 현재 프로젝트에는 이 스키마와 마이그레이션이 없다.

```powershell
npx wrangler types --config wrangler.staging.jsonc --env-interface CloudflareEnv cloudflare-env.d.ts
npx wrangler d1 migrations apply DB --local --config wrangler.staging.jsonc
npx wrangler d1 migrations apply DB --remote --config wrangler.staging.jsonc
```

생성한 타입을 프로젝트 타입 검사에 포함하고, 로컬 DB와 원격 스테이징 DB를 구분한다. 운영 DB 마이그레이션은 스테이징 검증과 백업 및 복구 검토 이후에 별도로 실행한다.

### 빌드와 Workers 미리보기

기존 `package.json`의 `build`는 `next build`로 유지한다. 어댑터 `build`가 이 명령을 호출할 수 있으므로 `build`를 다시 어댑터 빌드로 바꿔 재귀 호출을 만들지 않는다.

```powershell
npm run build
npx opennextjs-cloudflare build --config wrangler.staging.jsonc
npx opennextjs-cloudflare preview --config wrangler.staging.jsonc
```

미리보기 주소는 실행 결과에 표시된 값을 사용한다. `next dev`에서 정상인 기능도 Workers 런타임에서 다시 확인한다. `.open-next/worker.js`와 `.open-next/assets` 산출물, R2 저장, DB 접근과 인증을 검사한다. [OpenNext CLI](https://opennext.js.org/cloudflare/cli)

### 스테이징 배포와 운영 승격

```powershell
npx opennextjs-cloudflare deploy --config wrangler.staging.jsonc
npx wrangler tail --config wrangler.staging.jsonc
```

스테이징의 실제 도메인에서 아래 합격 기준을 충족한 다음 운영 설정으로 다시 빌드한다. 같은 `.open-next` 출력 폴더를 사용하므로 두 환경 빌드를 동시에 실행하거나 스테이징 산출물을 검토 없이 운영에 재사용하지 않는다.

```powershell
npx wrangler d1 migrations apply DB --remote --config wrangler.production.jsonc
npx opennextjs-cloudflare build --config wrangler.production.jsonc
npx opennextjs-cloudflare deploy --config wrangler.production.jsonc
npx wrangler tail --config wrangler.production.jsonc
```

운영용 Custom Domain은 Worker에 연결하고, 발급된 HTTPS 인증서와 실제 주소를 확인한 뒤 `APP_ORIGIN`을 일치시킨다. DNS 및 도메인 변경과 실제 배포는 검토된 전환 작업에서 실행한다.

## Git 연동과 반복 배포

Workers Builds를 이용할 경우 Workers & Pages에서 해당 Worker의 Git 저장소와 브랜치를 연결한다. 스테이징은 테스트 브랜치, 운영은 승인된 운영 브랜치로 나누고 저장소 루트 및 작업 디렉터리가 `video_generator` 앱 루트를 가리키도록 한다.

| 환경 | 설치 | 빌드 명령 | 배포 명령 |
| --- | --- | --- | --- |
| 스테이징 | 잠금 파일에 따른 설치 | `npx opennextjs-cloudflare build --config wrangler.staging.jsonc` | `npx opennextjs-cloudflare deploy --config wrangler.staging.jsonc` |
| 운영 | 잠금 파일에 따른 설치 | `npx opennextjs-cloudflare build --config wrangler.production.jsonc` | `npx opennextjs-cloudflare deploy --config wrangler.production.jsonc` |

외부 CI라면 배포 전에 `npm ci`와 검증 단계를 실행하고 CI Secret에 Cloudflare 배포 토큰을 등록한다. 어느 방식이든 원격 Gemini 키는 **각 Worker의 런타임 Secret**으로 설정한다. 브랜치 Preview를 켜는 경우 리소스와 비밀의 격리 규칙을 별도로 검토하고, 운영 DB와 버킷에 연결하지 않는다.

## 배포 합격 기준

| 영역 | 합격 기준 |
| --- | --- |
| 호환성 | 지원 Next.js 및 React 조합, 어댑터 빌드, Workers 미리보기 통과 |
| 접근 제어 | 비로그인 요청 차단. 기본 URL, 도메인, Preview 우회 경로 검사 |
| API 키 | 브라우저 번들, 네트워크 응답과 로그에 서버 키 노출 없음. 키 누락 시 명시적 실패 |
| 생성 | 실제 대본·음원·프롬프트 성공과 실패를 구분. 테스트 톤을 실제 나레이션으로 표시하지 않음 |
| 미디어 | 음원 업로드와 생성 후 다른 요청 및 재배포 뒤에도 R2에서 재생 가능 |
| 소유권 | 타 사용자 프로젝트와 객체 키를 입력해도 조회·수정·삭제 거절 |
| 장면과 대본 | 재계산 후 전체 대본 보존, 마지막 장면 종료와 실제 음원 길이 일치 |
| 파일 정리 | 업로드 순서 수정, 확장자와 콘텐츠 타입 보존, 다운로드 파일명 일치 |
| 사용량 | 크기와 시간 및 장면 상한, 인증별 생성 한도, 취소와 재시도 검증 |
| 환경 분리 | 스테이징 생성·삭제가 운영 DB 및 버킷에 영향 없음 |
| 운영 | 오류와 비용 급증 관찰, 데이터 보관 및 삭제, 백업과 복구 절차 확인 |

기존 로컬 빌드와 타입 검사 성공은 Cloudflare 실행 검증을 대신하지 않는다. 현재 저장소는 OpenNext 빌드, Workers 미리보기와 실제 Cloudflare 배포 검증을 아직 수행하지 않은 상태다.

## 자주 발생할 문제

| 증상 | 먼저 확인할 사항 |
| --- | --- |
| Next.js와 어댑터 peer 오류 | Next.js 14를 유지한 채 최신 어댑터를 설치했는지, 실제 peerDependencies와 잠금 파일 확인 |
| 키를 넣었는데 폴백만 표시 | 빌드 변수가 아닌 Worker 런타임 Secret인지, 현재 호출이 어느 환경인지, 실제 모델 계약 확인 |
| `fs` 저장 실패 또는 오디오 404 | public 쓰기가 남아 있는지, R2 저장과 인증된 미디어 조회를 구현했는지 확인 |
| Step 5에 `C:\...` 폴더를 입력해도 동작하지 않음 | 서버가 사용자 PC에 접근하는 로컬 가정을 제거하고 업로드 방식으로 전환했는지 확인 |
| 배포 후 기존 프로젝트가 사라져 보임 | localhost와 새 도메인의 localStorage가 분리됨. 기존 JSON 백업 가져오기와 음원 재업로드 필요 |
| staging이 운영 파일을 수정 | DB ID, 버킷 이름, 사용한 설정 파일과 바인딩을 모두 확인 |
| CPU·메모리·본문 크기 제한 | 전체 오디오 및 Base64 중복 버퍼와 ZIP 또는 인코딩 작업을 점검. 큰 미디어 업로드 및 렌더링 경로 분리 |
| 배포 롤백 후 데이터가 원래대로 돌아오지 않음 | 코드 롤백과 D1·R2 데이터 복구는 별도임. 마이그레이션 및 삭제의 복구 계획 확인 |

영상 렌더링을 Workers 요청 안의 장시간 CPU 작업으로 설계하지 않는다. 현재 공식 실행 한도와 입력 크기를 확인하고, 큰 파일은 직접 업로드 또는 스트리밍, 합성과 인코딩은 별도 비동기 렌더러로 분리한다. [Workers 실행 한도](https://developers.cloudflare.com/workers/platform/limits/)

다음 구현은 **지원 버전 전환 실험과 R2 저장 계층 및 보호된 스테이징**을 첫 배포 단위로 잡는 것이 적절하다. 이후 실제 TTS, 장면 정합성, 프로젝트 동기화와 최종 영상 출력 순으로 확장한다.
