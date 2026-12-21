# Upload 파일 가져오기 비교

[개선 전 화면](http://127.0.0.1:4399/)과 [개선 후 화면](http://127.0.0.1:4499/)에서 같은 수의 합성 파일을 선택하고 **가져오기 시작**을 누릅니다. 파일 수는 100개, 1,000개, 5,000개 중 선택합니다. 두 버전을 한 번에 하나씩 실행하고 측정이 끝날 때까지 탭을 유지하세요. **초기화**를 누르면 파일과 이전 측정값이 사라집니다.

## 실행

프로젝트 루트에서 목적에 맞는 명령 하나를 실행합니다. 두 명령은 같은 포트를 사용하므로 전환할 때는 실행 중인 명령을 Ctrl+C로 종료합니다.

| 명령 | 용도 |
| --- | --- |
| `npm run upload:compare` | 개발 서버에서 소스를 바로 확인하고 수정 |
| `npm run upload:measure` | 프로덕션 빌드로 두 버전의 시간 측정 |

## 코드 비교

`870bd26`에서 가져온 실제 파일 9개를 [before](before/)에 보관합니다. 최적화 커밋은 `062c40f`입니다. 개선 후 화면은 현재 작업 폴더의 `src`를 사용합니다. 비교 서버는 [목록](../scripts/upload-compare/before.json)에 있는 파일만 개선 전 화면에서 교체합니다. React 등 의존성과 나머지 코드는 양쪽이 공유합니다.

| 확인할 내용 | 개선 전 | 개선 후 |
| --- | --- | --- |
| 파일마다 전역 상태를 갱신하던 콜백 | [Upload.tsx](before/Upload.tsx) | [Upload.tsx](../src/pages/Upload.tsx) |
| 전역 진행률과 새 진행률 스토어 | [store.ts](before/store.ts) | [useImportProgress.ts](../src/features/Upload/useImportProgress.ts) |
| 파싱, 픽셀 데이터 보관, 시리즈 병합 | [UploadService.tsx](before/UploadService.tsx) | [UploadService.tsx](../src/features/Upload/services/UploadService.tsx) |
| 진행률 구독 및 표시 | [FileUploadOption.tsx](before/FileUploadOption.tsx) | [FileUploadOption.tsx](../src/features/Upload/components/FileUploadOption.tsx) |
| 목록과 썸네일 | [FileUploadListTable.tsx](before/FileUploadListTable.tsx) | [FileUploadListTable.tsx](../src/features/Upload/components/FileUploadListTable.tsx) |
| 이미지 미리보기 | [UploadSidePanelImage.tsx](before/UploadSidePanelImage.tsx) | [UploadSidePanelImage.tsx](../src/features/Upload/components/UploadSidePanelImage.tsx) |
| 태그 표시 | [UploadSidePanelDicomTag.tsx](before/UploadSidePanelDicomTag.tsx) | [UploadSidePanelDicomTag.tsx](../src/features/Upload/components/UploadSidePanelDicomTag.tsx) |
| 전송 처리 | [FileUploadHandler.tsx](before/FileUploadHandler.tsx) | [FileUploadHandler.tsx](../src/features/Upload/components/FileUploadHandler.tsx) |
| 비식별화 처리 | [App.tsx](before/App.tsx) | [App.tsx](../src/App.tsx) |

개선 전에는 `handleInputChange`가 파일마다 `setUploadValidFiles` 또는 `setUploadInvalidFiles`를 호출합니다. 개선 후에는 `beginImport`가 성공·실패 수를 모으고, 마지막 반영 후 100ms 이상 지난 시점에 다음 파일이 처리되면 합계를 반영합니다. 마지막에 남은 수는 `flush`로 처리합니다. [releaseLocalImage.ts](../src/features/Upload/services/releaseLocalImage.ts)는 개선 후 추가된 이미지 캐시 정리 함수입니다.

## 시간 측정

테스트 버튼은 매번 같은 64 × 64 픽셀의 16비트 비압축 DICOM을 메모리에 생성해 실제 파일 선택 입력에 전달합니다. 100개씩 한 시리즈로 구성하며, 파일 생성·비식별화·서버 전송은 측정에서 제외합니다. Chrome 개발자 도구의 **성능** 탭에서 녹화를 시작한 뒤 버튼을 누르면 **타이밍** 트랙에 아래 두 구간이 기록됩니다.

- `Upload · FileHandler`는 두 버전의 `filesToSeriesObject`에서 기존 콘솔 타이머가 실행되는 구간입니다. 파일 읽기, 파싱, 시리즈 분류와 진행률 콜백을 포함합니다.
- `Upload · 목록 생성`은 파일 입력 이벤트 직전부터 모든 시리즈 행이 DOM에 추가된 시점까지입니다. 이후 미리보기 이미지 표시 완료와는 시점이 다릅니다.
- 최대 프레임 간격은 실행 중 연속한 애니메이션 프레임 콜백의 시간 차 중 최댓값입니다.
- 진행 표시 변경 횟수는 화면의 유효 파일 수 텍스트가 바뀐 횟수입니다. React 렌더 횟수와 콜백 CPU 점유율은 따로 프로파일링해야 합니다.

## 검증 결과

Chrome 프로덕션 빌드, CPU 감속 없음, 합성 파일 5,000개, 50개 시리즈, 버전별 3회 중앙값입니다. 매번 새 브라우저 컨텍스트에서 실행 순서를 바꿨습니다. [회차별 측정값](measurements.csv)에서 확인할 수 있습니다.

| 항목 | 개선 전 | 개선 후 |
| --- | ---: | ---: |
| 파일 읽기·파싱 | 3,514.5ms | 334.6ms |
| 목록 생성까지 | 3,576.4ms | 394.4ms |
| 진행 표시 변경 횟수 | 5,000회 | 4회 |
| 최대 프레임 간격 | 65ms | 62ms |

이전 측정에 사용한 원본 파일과 프로파일 기록은 이번 비교에 사용하지 않았습니다. 파일 용량, 시리즈 구성, 디스크 읽기 여부, 개발 모드에 따라 결과가 달라집니다.
