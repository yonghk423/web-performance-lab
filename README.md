# ClariPlatfom Web Portal

타입스크립트 포함 빌드 적용
"build": "tsc -b && vite build",

타입스크립트 미포함 빌드 적용
"build": "vite build",

배포 방법
gcloud storage rm gs://kcr-webportal/\*_
gcloud storage cp -r dist/_ gs://kcr-webportal

## 워크리스트 로컬 테스트

```bash
npm run dev:worklist
```

[로컬 워크리스트](http://127.0.0.1:1212/worklist)를 열면 최근 약 90일간의 가상 검사 300건이 표시됩니다. 이 명령은 포털의 기본 포트에서 Vite와 Node.js 테스트 API를 함께 실행합니다. `npm run dev`가 실행 중이면 해당 터미널에서 `Ctrl+C`로 종료한 뒤 테스트 명령을 실행하세요. 테스트 서버는 로컬 컴퓨터에서만 접속할 수 있습니다.

테스트 데이터는 [`scripts/worklist-fixtures.mjs`](scripts/worklist-fixtures.mjs)에서 바꾸고 명령을 다시 실행하면 됩니다. CT·MR·DX·MG·PET 검사마다 펼친 목록에 Series가 10개 이상 표시됩니다. 동일 환자의 여러 검사, 촬영 방향과 재구성별 다중 슬라이스, AI 처리 상태와 결과를 포함합니다. 로컬 API는 조회용이며, 영상 미리보기에는 자리표시자 이미지를 사용합니다.

## Cypress E2E 테스트 실행 방법

### 사전 준비

테스트 실행 전에 개발 서버를 먼저 실행해야 합니다:

```bash
npm run dev
# 또는
yarn dev
```

### npx를 이용한 직접 실행 방법

```bash
npx cypress open
```

#### 헤드리스 모드 (백그라운드에서 자동 실행, 빠른 속도)

```bash
npx cypress run
```

### 특정 테스트 파일만 실행

```bash
# 특정 파일 실행 (GUI 모드)
npx cypress open --spec "cypress/e2e/Upload.cy.js"

# 특정 파일 실행 (헤드리스 모드)
npx cypress run --spec "cypress/e2e/Upload.cy.js"
```

### 테스트 파일 위치

- E2E 테스트: `cypress/e2e/` 폴더
- 테스트 결과 리포트: `cypress/reports/` 폴더
- 스크린샷: `cypress/screenshots/` 폴더
