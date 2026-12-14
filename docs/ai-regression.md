# AI 처리 요청 회귀 검사

## 1. 문제 제기

긴급 변경 중 잘못된 AI 처리 설정이 PR에 포함됐다. 화면이 정상이고 서버가 요청을 수락해도 사용자가 선택한 처리 순서나 강도가 달라질 수 있다. 브랜치를 push하기 전에 이 차이를 검출하는 것이 목표다.

## 2. 원인 분석

일반 Worklist, 일괄 처리, 업로드가 각각 요청 본문을 만들었다. 수정 전 코드에 대해 아래 두 실패를 재현했다. 최초 PR의 오류와 동일한 사례인지는 확인되지 않았다.

- 여러 시리즈에 ClariACE의 Denoise OFF를 공통 적용하면 첫 요청에서 공유 설정의 `denoise_processing`을 삭제했다. 두 번째 요청에 ClariCT.AI가 다시 포함됐다.
- ClariMetabo에서 체위 보정을 켜고 저장한 뒤 다시 열어 Apply를 누르면 이전 값이 복원되지 않아 꺼졌다.

## 3. 접근법 비교

체크리스트와 코드 리뷰는 제품 정책을 판단하는 데 유용하다. 실행 결과는 입력과 기대 출력을 독립적으로 정의한 자동 테스트로 비교한다. 브라우저 테스트는 설정 선택부터 제출까지의 연결을 확인하고, 빠른 조합 검사는 Jest로 실행한다.

## 4. 채택한 방식

[요청 생성 함수](../src/features/Transaction/services/buildTransactionPayload.ts)가 세 경로의 처리 순서와 플래그를 결정한다. 입력 설정에서 내부 플래그를 분리해 저장된 원본을 보존한다. 처리 단위와 업로드의 시리즈별 설정 선택은 각 호출부가 담당한다.

| 단계 | 실행 내용 | 실패 시 |
| --- | --- | --- |
| 커밋 전 | 설정 화면, 공통 서비스, 테스트 변경 시 작업 폴더의 AI ESLint 실행 | 커밋 중단 |
| 브랜치 push 전 | 각 대상 커밋을 임시 폴더에 풀고 로컬 의존성으로 `npm run check:types`와 `npm run check:ai` 실행 | push 중단 |
| GitHub Actions | 모든 PR 및 지정 브랜치 push에 대해 새로 설치한 의존성으로 AI 검사, Cypress, 빌드 실행 | `AI regression` 검사 실패 표시 |

훅은 복제본마다 `npm run hooks:install`로 활성화한다. 기존 훅 경로를 대체하므로 먼저 `git config --get core.hooksPath`를 확인한다. 로컬 설정이 없었던 복제본에서는 `git config --local --unset core.hooksPath`로 해제할 수 있다. 의존성이 변경되면 `npm ci`로 동기화한다.

로컬 훅은 우회할 수 있다. [워크플로](../.github/workflows/ai-regression.yml)가 원격에 반영된 뒤 브랜치 보호 설정에서 `AI regression`을 필수 검사로 지정해야 병합을 강제 차단할 수 있다. 2026-12-14 기준 연결된 비공개 저장소에서는 GitHub가 보호 규칙과 rulesets 조회에 요금제 제한으로 403을 반환했다.

## 5. 구현 요구사항과 검증 기준

| 영역 | 기대 결과 |
| --- | --- |
| ClariCT.AI | 기본값이면 설정 생략. Denoise 0~10은 정의된 비선형 숫자 표를 사용하고 Edge는 문자열로 전송 |
| ClariACE | Denoise가 켜지면 CT.AI 다음 ACE를 실행. 꺼지면 ACE만 실행하고 Denoise 강도 제외. Edge와 Boost는 유지 |
| ClariPulmo | 기본 Threshold는 생략. 직접 설정하면 LAA, HAA1, HAA2의 범위는 숫자로 변환하고 이름과 RGB 유지 |
| ClariMetabo | Denoise와 체위 보정 네 조합, 설정 재진입과 취소 시 저장값 보존 |
| 일반 처리 | 선택한 시리즈만 포함. 라이선스에 따라 제품 노출. 같은 설정으로 두 번 제출해도 요청 동일 |
| 일괄 처리 | 제한 UID는 제외하고 시리즈마다 요청 한 건. 기존 정책대로 `intermediate_flag` 생략 |
| 업로드 | 시리즈별 설정을 공통 설정보다 우선. 한 시리즈 처리 후에도 공통 설정 유지 |
| 공통 | `denoise_processing`은 요청 본문에서 제외. 일반 처리와 업로드에서 CT.AI와 ACE에만 `intermediate_flag: true` 추가 |

ClariACE의 사용자 설정을 마지막 단계에 넣는 정책, 강도의 문자열 형식, 일괄 처리의 플래그 생략은 기존 프론트엔드 동작을 기준으로 했다. API 명세가 변경되면 제품 요구사항과 기대값을 함께 검토한다.

- [처리 규칙](../tests/ai/payload.test.js), [설정 화면](../tests/ai/config.test.jsx), [요청 본문](../tests/ai/requests.test.jsx)은 `npm run test:regression`으로 실행한다.
- `npm run check:ai`는 공통 서비스와 4개 설정 화면의 타입을 검사하고, 서비스와 화면 그룹 각각에 줄 및 분기 커버리지 90%를 요구한다. 기존 전역 ESLint 설정은 이 검사 범위 밖이다.
- `npm run check:types`는 전체 src에서 tsconfig.app.json 기준으로 신규 타입 오류를 차단한다. 기존 진단 1,612건은 파일, 소스 줄, 진단 코드와 메시지, 발생 횟수로 구분한다. 기존 오류를 해결한 뒤 `npm run check:types -- --update`로 기준을 줄인다. 새 오류가 있으면 갱신이 거부된다.
- [브라우저 테스트](../tests/ai/worklist.cy.js)는 `npm run test:ai:e2e`로 실행한다. 가상 검사와 로컬 API를 사용하며 테스트 전용 로컬 서버가 POST를 검증하고 메모리에 저장한다. Cypress가 다시 조회해 저장값을 비교한다. 실제 영상 추론은 수행하지 않는다. 실제 환자 데이터, 계정, AI 서버는 필요하지 않다.
- 새 버그는 재현 테스트가 실패하는 것을 확인한 후 수정한다. 실패 시 요청의 `input`, `process`, `config`, 플래그 차이를 검토하고 수정 내용을 커밋한 뒤 다시 push한다.

## 6. 측정 결과

2026-12-14 로컬 macOS 환경에서 측정했다. 원격 Actions 실행 시간이나 운영 장애 감소율은 아직 측정하지 않았다.

| 항목 | 결과 |
| --- | --- |
| Jest | 27건 통과 |
| Cypress | Worklist 연속 제출 및 잘못된 검사·시리즈 조합 거부 2건 |
| 4개 설정 화면과 공통 서비스 | 분기 95.45%, 줄 97.97% |
| 공통 서비스만 | 분기와 줄 모두 100% |
| 정상 브랜치 push | 전체 타입 검사 추가 전 임시 Git 저장소에서 약 5.5초, 1회 측정 |
| 오류 커밋 push | Denoise 조건 반전 시 14건 실패, 대상 브랜치 변경 없음 |
| 새 설치 검증 | 임시 복사본에서 npm ci, AI 검사, 프로덕션 빌드 통과 |

격리된 복사본에서 Denoise 조건 반전, 강도 표 변경, Boost 누락, Pulmo 기본 범위 변경, 체위 보정 무시, 처리 순서 역전, 시리즈별 설정 무시, 데이터 소스 ID 누락을 한 번에 하나씩 적용했다. 8가지 모두 관련 Jest 테스트에서 실패했다. 이 결과는 선정한 사례에 한정되며 전체 코드의 변이 점수를 뜻하지 않는다.
