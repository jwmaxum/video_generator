# 영상 제작 프로젝트 진행을 위한 스킬 추천

조사 기준일은 **2026년 11월 4일 KST**다. 현재 프로젝트의 Next.js 14, React 18, TypeScript, Gemini 대본 및 TTS, 로컬 파일 처리 구조에 맞춰 Agent Skills를 비교했다. 프로젝트 구현과 우선 과제는 [구현 현황](IMPLEMENTATION_STATUS.md)에 기록했다.

조사 후보 중 **누적 인기와 최근 저장소 활동을 함께 확인한 상위 후보는 Superpowers와 ECC**다. 실제 기능 개선에는 `gemini-api-dev`, 회귀 검증에는 Playwright 및 ECC의 `e2e-testing`, 최종 영상 출력에는 Remotion 스킬이 특히 잘 맞는다.

## 스타 수와 최신성의 해석

아래 숫자는 **저장소 전체 누적 스타**이며 개별 스킬의 스타나 설치 수가 아니다. 정확한 숫자는 GitHub API 응답, ‘약’ 표시는 GitHub 저장소 화면의 반올림 값이다. `pushed_at`은 저장소에 마지막 push가 있었던 시점으로, 특정 스킬 수정일이나 릴리스일을 뜻하지 않는다.

최근 7일 또는 30일 스타 증가량과 유효한 현재 Trending 순위는 확보하지 못했다. 따라서 이 표는 조사 후보 내 누적 인기 비교이며 **‘최근 가장 빠르게 스타가 늘어난 스킬’의 확정 순위는 아니다.** 현재 스타와 최근 push 및 릴리스를 함께 보고 주목할 후보를 추렸다.

| 누적 스타 순서 | 저장소 | 확인한 스타 수 | 최근 활동 근거 | 프로젝트 관련 역할 |
| --- | --- | ---: | --- | --- |
| 1 | [obra/superpowers](https://github.com/obra/superpowers) | **311,795** | API `pushed_at` 2026-11-03 UTC | 체계적 디버깅, 기능 개발과 검증 방법 |
| 2 | [affaan-m/ECC](https://github.com/affaan-m/ECC) | **296,579** | API `pushed_at` 2026-11-02 UTC | API 설계, E2E, 보안과 검증 흐름 |
| 3 | [anthropics/skills](https://github.com/anthropics/skills) | **약 187,100** | 조사일 GitHub 화면 및 실제 스킬 확인. 정확한 최신 push는 미확보 | UI 디자인과 웹앱 테스트 |
| 4 | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | **33,491** | API `pushed_at` 2026-10-28 UTC | React 성능과 UI 접근성 |
| 5 | [openai/skills](https://github.com/openai/skills) | **28,496** | API `pushed_at` 2026-10-28 UTC | Codex용 Playwright 등 작업 스킬 |
| 6 | [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli) | **약 14,900** | v0.1.23 릴리스 2026-10-31 | 브라우저 조작과 재현 및 회귀 확인 |
| 7 | [remotion-dev/skills](https://github.com/remotion-dev/skills) | **약 6,300** | 현재 스킬 버전 4.0.540. 정확한 최신 push는 미확보 | 미디어 분석, 자막 및 영상 합성 |
| 8 | [google-gemini/gemini-skills](https://github.com/google-gemini/gemini-skills) | **약 4,400** | 조사일 스킬의 Gemini 3.8 및 현재 API 안내 확인. 정확한 최신 push는 미확보 | Gemini API와 TTS 계약 점검 |

정확한 수치와 push 근거는 [Superpowers API](https://api.github.com/repos/obra/superpowers), [ECC API](https://api.github.com/repos/affaan-m/everything-claude-code), [Vercel API](https://api.github.com/repos/vercel-labs/agent-skills), [OpenAI API](https://api.github.com/repos/openai/skills)에서 확인했다. Playwright 활동 근거는 [공식 릴리스](https://github.com/microsoft/playwright-cli/releases)다. 반올림 값은 각 행에 연결한 GitHub 저장소 화면 기준이다.

## 현재 프로젝트에 적용할 우선순위

인기순과 적용 우선순위는 다르다. 현재는 실제 TTS 요청과 결과 처리, 대본 보존, 파일 경계, 자동 검증의 공백을 먼저 해결해야 한다.

| 적용 순서 | 스킬 | 적용할 구체적 작업 | 도입 판단 |
| --- | --- | --- | --- |
| 1 | `gemini-api-dev` | Gemini 3.8 TTS 요청, speech metadata, 응답 오디오, 구조화 출력 검토 | 기능 정확성에 가장 직접적 |
| 2 | `systematic-debugging` | TTS 실패, 음원 길이 불일치, 파일 복사 실패의 재현과 원인 확인 | 높은 인기와 최근 활동을 갖춘 범용 보완 |
| 3 | ECC `backend-patterns`, `e2e-testing` | API 계약 및 처리 구조 정리, 핵심 흐름과 실패 경로 회귀 검사 | 현재 설치된 공통 스킬과 연결 |
| 4 | `playwright-cli` | 브라우저에서 5단계, 백업과 가져오기, 오디오 업로드 동작 재현 | 현 Node와 PowerShell 환경에 적합 |
| 5 | `vercel-react-best-practices`, `web-design-guidelines` | 프로젝트 전환 상태, 재렌더링, 입력 접근성, 키보드 조작 | UI 개선 시 적용 |
| 6 | Remotion 스킬 묶음 | 오디오 및 영상 길이 측정, 자막, 클립 합성, MP4 출력 | 최종 영상 렌더링 기능을 시작할 때 도입 |

### Gemini API Dev

- 원문: [skills/gemini-api-dev/SKILL.md](https://github.com/google-gemini/gemini-skills/blob/main/skills/gemini-api-dev/SKILL.md)
- 소유 저장소: `google-gemini/gemini-skills`, Apache-2.0, README에 Codex 지원 안내.
- 활용: 현재 서버의 `generateContent` 요청을 최신 API 계약과 대조하고, TTS 스타일 및 화자 정보와 오디오 응답 처리를 일관되게 정리한다.
- 현재 스킬은 Interactions API 중심이다. 기존 코드에 예제를 부분 복사하기보다 텍스트 생성과 TTS의 변경 범위를 정해 적용한다.
- Google 조직 소유 저장소지만 공식 지원 Google 제품이 아니라는 저장소 고지가 있다.

추천 작업 예시는 “현재 TTS Route Handler와 공식 Gemini 3.8 TTS 계약을 비교하고 실제 음원 생성, 폴백 구분, 화자 및 연출 스타일을 검증하라”다. 키 없는 테스트 톤의 재생 성공과 실제 TTS 음성 생성 성공을 분리해야 한다.

### Superpowers Systematic Debugging

- 원문: [skills/systematic-debugging/SKILL.md](https://github.com/obra/superpowers/blob/main/skills/systematic-debugging/SKILL.md)
- 소유 저장소: `obra/superpowers`, MIT, Codex 지원 문서 제공.
- 활용: 업로드 음원이 Step 5에 복사되지 않는 문제, 파일 이름 변경 중 일부만 성공하는 문제, 실제 TTS가 폴백으로 바뀌는 조건을 재현하고 근본 원인을 찾는다.
- 함께 검토할 스킬: [test-driven-development](https://github.com/obra/superpowers/blob/main/skills/test-driven-development/SKILL.md). 테스트 도입 범위는 프로젝트의 기존 검증 제한과 실제 위험도에 맞춘다.

프로젝트에는 이미 `search-first → 구현 → security-review → verification-loop` 흐름이 있다. 전체 팩의 전역 지침을 덮어쓰기보다 디버깅 등 필요한 역할을 선별해 보완하는 편이 적절하다.

### ECC API 설계와 E2E

- 원문: [backend-patterns](https://github.com/affaan-m/ECC/blob/main/skills/backend-patterns/SKILL.md), [e2e-testing](https://github.com/affaan-m/ECC/blob/main/skills/e2e-testing/SKILL.md)
- 소유 저장소: `affaan-m/ECC`, MIT, Codex 지원 문서 제공.
- 기존 저장소 이름 `affaan-m/everything-claude-code`는 현재 `affaan-m/ECC`로 이동한다.
- 활용: Next API 처리 구조와 오류 계약 정리, 파일 및 사용자 입력 경계 설계, Playwright 회귀 테스트와 CI 및 실패 증거 관리.

로컬 `search-first`, `security-review`, `verification-loop`는 메타데이터에 `origin: ECC`가 있다. 이 세 스킬을 중복 설치하기보다 `e2e-testing` 등 없는 역할부터 검토한다. 전역 훅이나 전체 설정 동기화를 이번 프로젝트의 스킬 추가와 함께 수행할 필요는 없다.

첫 E2E 범위는 프로젝트 생성 및 저장 복원, 직접 대본 가져오기, 폴백 표시, 음원 업로드, Markdown 다운로드, **임시 테스트 폴더**의 파일명 변경이다. API 검증에는 잘못된 경로와 과도한 크기 및 잘못된 숫자 입력을 포함한다.

### Microsoft Playwright CLI

- 원문: [skills/playwright-cli/SKILL.md](https://github.com/microsoft/playwright-cli/blob/main/skills/playwright-cli/SKILL.md)
- 소유 저장소: `microsoft/playwright-cli`, Apache-2.0.
- 최근 근거: [v0.1.23을 포함한 공식 릴리스 목록](https://github.com/microsoft/playwright-cli/releases).
- 활용: UI 상태 관찰, 브라우저 조작, 단계별 동작과 오류 재현, 화면 및 실행 증거 수집.

이 저장소는 CLI와 스킬을 함께 제공한다. 스킬 파일을 갖추는 것과 실행 가능한 CLI 및 브라우저를 준비하는 것은 별도 단계다. 영구적인 회귀 테스트와 CI 기준은 ECC `e2e-testing` 등으로 설계한다.

대안은 [OpenAI playwright](https://github.com/openai/skills/blob/main/skills/.curated/playwright/SKILL.md)와 [Anthropic webapp-testing](https://github.com/anthropics/skills/blob/main/skills/webapp-testing/SKILL.md)다. 전자는 기본 wrapper가 Bash 기반이고 후자는 Python Playwright 및 서버 관리 helper를 사용한다. 현재 PowerShell 및 Node 중심 환경에서는 Microsoft 후보를 먼저 검토한다. 브라우저 도구 3종을 동시에 추가할 필요는 없다.

### Vercel React 및 Web Design

- React 원문: [skills/react-best-practices/SKILL.md](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-best-practices/SKILL.md)
- 실제 스킬 이름: `vercel-react-best-practices`. 디렉터리명 `react-best-practices`와 구분한다.
- UI 검토 원문: [skills/web-design-guidelines/SKILL.md](https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md)
- 활용: React 렌더링, 번들 및 비동기 처리, 접근성, 폼과 키보드 조작, 오류와 상태 안내 검토.

프로젝트의 React 18 및 Next.js 14를 기준으로 적용 가능한 규칙을 골라야 한다. React 19 및 최신 Next.js 전용 API를 자동 도입해서는 안 된다. Web Design Guidelines는 실행 시 원격 규칙을 가져오는 구조이므로 재현 가능한 리뷰에는 검토한 규칙의 버전을 기록하는 것이 좋다.

디자인 변경이 중심인 단계에서는 [Anthropic frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md)도 후보가 된다. 해당 스킬의 [개별 라이선스](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/LICENSE.txt)는 Apache-2.0이다. 현재 시점에는 기능 검증과 입력 및 파일 경계 개선보다 우선할 필요는 없다.

### Remotion 영상 완성 단계

- 진입점: [remotion-best-practices](https://github.com/remotion-dev/skills/blob/main/skills/remotion-best-practices/SKILL.md)
- 미디어 처리: [remotion-multimedia](https://github.com/remotion-dev/skills/blob/main/skills/remotion-multimedia/SKILL.md)
- 소유 저장소: `remotion-dev/skills`, README에 Codex 지원 안내.
- 활용: Mediabunny를 이용한 오디오 및 영상 메타데이터 분석, 자막, 클립과 나레이션 결합, 최종 MP4 렌더링 설계.

현재 `remotion-best-practices`는 다른 스킬을 참조하는 라우터다. 파일 하나만 복사하면 형제 스킬 참조가 빠질 수 있으므로 저장소가 안내하는 묶음 설치 방식이 적합하다. 렌더링과 자막, 서비스 구성은 `remotion-render`, `remotion-captions`, `remotion-saas` 등으로 나뉜다.

현재 앱에 Remotion 런타임과 렌더링 코드는 없다. 도입 시 `VideoScene`의 초 단위 시간을 프레임으로 변환하고, 클립의 길이 및 비율과 오디오를 맞추는 계층을 새로 구현해야 한다. 스킬 설치만으로 최종 영상 생성이 추가되지는 않는다. 스킬 묶음의 라이선스와 Remotion 런타임 이용 조건은 도입할 버전의 원문에서 별도로 확인한다.

## 최신 조사에서 반영한 변경점

### Next.js 스킬 이동

[vercel-labs/next-skills README](https://github.com/vercel-labs/next-skills/blob/main/README.md)는 스킬이 [Next.js 본 저장소](https://github.com/vercel/next.js/tree/canary/skills)로 이동했다고 안내한다. 기존 `next-best-practices`, `next-upgrade`는 현재 독립 스킬 형태로 추천하지 않는다. Next.js 16.3 이상을 위한 번들 문서 및 규칙 안내를 현재 Next.js 14 코드에 그대로 적용하지 않아야 한다.

### 스킬과 설치 도구 구분

[vercel-labs/skills](https://github.com/vercel-labs/skills)는 **37,936 stars**, 2026-11-03 UTC push를 확인했으나 개별 개발 스킬이 아니라 검색 및 설치 CLI다. [README](https://github.com/vercel-labs/skills/blob/main/README.md)는 Node.js 22.20 이상을 요구한다. 이번 프로젝트의 확인 환경인 Node.js 24.22.1은 이 요구를 충족하지만, 다른 개발자의 Node.js 18 또는 20 환경에서는 별도 확인이 필요하다.

MCP 서버와 npm 패키지는 실행 기능을 제공하고, Agent Skill은 에이전트가 작업하는 절차와 참고 지식을 제공한다. 이 문서의 스타 표에는 스킬을 포함한 저장소를 올렸으며 일반 라이브러리의 스타를 스킬 인기도로 바꾸어 제시하지 않았다.

## 도입 방법

이번 작업은 **검색과 추천 및 문서화**까지 수행했으며 외부 스킬, CLI, 패키지를 설치하거나 전역 설정을 변경하지 않았다.

현 프로젝트에는 `C:/Users/Microsoft/.agents/skills`를 공통 스킬 경로로 사용하는 지침이 있다. 실제 설치 전에는 `.agents/skills`와 `.codex/skills`의 동일 이름 스킬을 확인하고, 참조 파일을 포함하는 패키지 단위와 정확한 설치 경로를 정한다. 제시한 원문은 변경 가능한 main 브랜치이므로 도입 시 검토한 commit도 함께 기록한다.

제공자 문서의 명령 예시는 다음과 같다. 설치 실행은 별도 작업이다.

```powershell
# Gemini API 개발 스킬 선택
npx skills add google-gemini/gemini-skills --skill gemini-api-dev

# 형제 스킬 참조를 포함한 Remotion 묶음
npx skills add remotion-dev/skills
```

로컬에 있는 `skill-installer`의 `install-skill-from-github.py`로 정확한 저장소와 하위 경로를 지정하는 방법도 있다. 예를 들어 Gemini 스킬의 대상은 `--repo google-gemini/gemini-skills --path skills/gemini-api-dev`다. 기존 디렉터리 덮어쓰기와 전체 환경 갱신을 스킬 선택에 함께 묶지 않는다.

## 다음 개발과 스킬 연결

| 개발 단계 | 우선 사용할 스킬 | 완료 기준 |
| --- | --- | --- |
| 경로 및 업로드 검증 | 기존 `security-review`, ECC `backend-patterns` | 허용 경로 밖 접근 차단, 크기와 포맷 및 숫자 검증, 실패 시 파일 보존 |
| 실제 TTS 계약 수정 | `gemini-api-dev`, `systematic-debugging` | 실제 음성 생성과 재생, 스타일 전달, 폴백 구분 |
| 대본 및 오디오 정합성 | `systematic-debugging`, 필요 시 `remotion-multimedia` | 재계산 시 대본 보존, 오디오 길이와 장면 종료 시간 일치 |
| 회귀 검사와 CI | ECC `e2e-testing`, `playwright-cli`, 기존 `verification-loop` | 핵심 정상 및 실패 흐름 자동 검증, 린트 초기 설정 해결 |
| UI 개선 | Vercel React 및 Web Design | 단계별 상태 안내, 접근성, 프로젝트 전환 동작 확인 |
| 최종 영상 렌더링 | Remotion 묶음 | 클립, 자막, 나레이션을 합성한 MP4 다운로드 |

최초 도입은 **Gemini API Dev와 Systematic Debugging을 기능 점검에 사용하고, ECC E2E 및 Playwright 중 필요한 실행 환경을 연결하는 범위**가 적절하다. 서비스로 확장하기 위한 기반을 확보한 뒤 Remotion을 최종 영상 출력 단계에 추가한다.
