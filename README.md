# AI 처리 요청 회귀 검사

새로 복제한 저장소에서는 `npm ci` 후 `npm run hooks:install`을 한 번 실행합니다. 이 명령은 현재 저장소의 Git 훅 경로를 `.githooks`로 설정합니다. 다른 훅을 사용 중이면 기존 설정과 함께 실행할 수 있도록 먼저 조정하세요.

- `npm run check:ai`로 AI 설정 관련 ESLint, 타입 검사, Jest 테스트와 커버리지를 확인합니다.
- `npm run test:ai:e2e`로 로컬 가상 Worklist에서 Cypress를 실행합니다. 1213 포트를 사용하며 로그인이나 별도 서버 실행은 필요하지 않습니다.

브랜치 push 전에는 전송할 커밋을 검사합니다. 작업 폴더에서 고친 내용도 커밋해야 검사에 반영됩니다. [검증 기준과 측정 결과](docs/ai-regression.md)를 참고하세요.
