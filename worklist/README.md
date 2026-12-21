# Worklist 코드 비교

[개선 전 Worklist.tsx](before/Worklist.tsx)와 [개선 후 Worklist.tsx](../src/pages/Worklist.tsx)부터 열어 보세요. VS Code에서 첫 파일을 우클릭해 **비교할 항목 선택**을 누른 뒤, 두 번째 파일을 우클릭해 **선택한 항목과 비교**를 누르면 변경점이 나란히 표시됩니다.

| 확인할 내용 | 개선 전 | 개선 후 |
| --- | --- | --- |
| 목록 가공과 갱신 | [Worklist.tsx](before/Worklist.tsx) | [Worklist.tsx](../src/pages/Worklist.tsx) |
| 데이터 수신 | [useSeries.tsx](before/useSeries.tsx) | [useSeries.tsx](../src/react-query-hook/useSeries.tsx) |
| 목록 클릭과 펼침 | [WorklistTable.tsx](before/WorklistTable.tsx) | [WorklistTable.tsx](../src/features/Worklist/components/WorklistTable.tsx) |
| 상세 행과 썸네일 | [SeriesListTable.tsx](before/SeriesListTable.tsx) | [SeriesListTable.tsx](../src/features/Worklist/components/SeriesListTable.tsx) |
| 상세 데이터 가공 | [WorklistService.tsx](before/WorklistService.tsx) | [studyMetadata.ts](../src/features/Worklist/services/studyMetadata.ts) |
| 이미지 이동 | [SeriesThumbnailPreview.tsx](before/SeriesThumbnailPreview.tsx) | [SeriesThumbnailPreview.tsx](../src/features/Worklist/components/SeriesThumbnailPreview.tsx) |

추가한 [워커](../src/react-query-hook/dicomRows.worker.ts)에서 응답을 파싱하고, [목록 갱신 함수](../src/features/Worklist/services/runWorklistUpdate.ts)에서 계산 중간에 브라우저가 입력을 처리할 시간을 줍니다.

**before에는 개선 전 파일이 실제로 저장됩니다.** 최초 기준은 `17f8fb6`입니다. 이 폴더를 편집하면 개선 전 화면도 바뀝니다. 다시 실행해도 원래 커밋으로 덮어쓰지 않습니다.

개선 후 소스는 [src/pages/Worklist.tsx](../src/pages/Worklist.tsx)에 있습니다.

[파일 목록](../scripts/worklist-compare/before.json)에 등록된 파일은 개선 전 화면에서만 같은 이름의 before 파일로 교체됩니다. 그 외 파일은 두 화면이 공유합니다. 기존 상대 경로 import는 원래 src 위치를 기준으로 해석됩니다.

`npm run dev`로 Upload와 Worklist의 개선 전후 네 화면을 열 수 있습니다. 성능 측정용 빌드가 필요할 때는 개발 서버를 종료하고 `npm run worklist:measure`를 실행하세요.
