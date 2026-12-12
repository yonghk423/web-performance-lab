import React, { useState, useEffect, useRef, useCallback } from "react";
import styled from "styled-components";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import CurrentViewHeader from "@/component/CurrentViewHeader";
import UploadSidePanel from "@/features/Upload/components/UploadSidePanel";
import FileUploadOption from "@/features/Upload/components/FileUploadOption";
import FileUploadListTable from "@/features/Upload/components/FileUploadListTable";
//--------------------- File Upload ---------------------
import cornerstone from "cornerstone-core";
import cornerstoneWADOImageLoader from "cornerstone-wado-image-loader";
import dicomParser from "dicom-parser";
import UploadService, { df } from "@/features/Upload/services/UploadService";
import { Alert } from "antd";
import { useUserInfo } from "@/react-query-hook";
import { useNavigate } from "react-router-dom";
import useStore from "@/store/store";
import aiSolutions from "@/assets/aiSolutions.json";
import TransactionConfigModal from "@/features/Transaction/components/TransactionConfigModal";
import dcmjs from "dcmjs";

const cornerstoneInit = () => {
  cornerstoneWADOImageLoader.external.cornerstone = cornerstone;
  cornerstoneWADOImageLoader.external.dicomParser = dicomParser;
  // cornerstoneWADOImageLoader.webWorkerManager.initialize({
  //   webWorkerTaskPaths: [
  //     "https://unpkg.com/cornerstone-wado-image-loader@4.1.3/dist/610.bundle.min.worker.js",
  //     "https://unpkg.com/cornerstone-wado-image-loader@4.1.3/dist/888.bundle.min.worker.js",
  //   ],
  //   maxWebWorkers: 5,
  //   startWebWorkersOnDemand: true,
  //   taskConfiguration: {
  //     decodeTask: {
  //       initializeCodecsOnStartup: false,
  //       usePDFJS: false,
  //       strict: false,
  //     },
  //   },
  // });
  cornerstone.imageCache.setMaximumSizeBytes(1024 * 1024 * 200); // 최대 200MB
  window.cornerstone = cornerstone;
};

const Upload = () => {
  const { data: userInfo } = useUserInfo();
  const navigate = useNavigate();
  const {
    uploadSeriesList,
    setUploadSeriesList,
    uploadImageObjects,
    setUploadImageObjects,
    uploadDeidImageObjects,
    setUploadDeidImageObjects,
    uploadDicomHeaders,
    setUploadDicomHeaders,
    uploadDeidDicomHeaders,
    setUploadDeidDicomHeaders,
    uploadSelectedRowData,
    setUploadSelectedRowData,
    uploadCurrentFileIndex,
    setUploadCurrentFileIndex,
    uploadProgress,
    setUploadProgress,
    uploadAISolution,
    setUploadAISolution,
    uploadSeriesAISolution,
    setUploadSeriesAISolution,
    uploadActiveIndex,
    setUploadActiveIndex,
    uploadSolutionOpen,
    setUploadSolutionOpen,
    uploadSeriesAISolutionModalOpen,
    setUploadSeriesAISolutionModalOpen,
    uploadTotalFiles,
    setUploadTotalFiles,
    uploadValidFiles,
    setUploadValidFiles,
    uploadInvalidFiles,
    setUploadInvalidFiles,
    uploadImageIds,
    setUploadImageIds,
    uploadDeidImageIds,
    setUploadDeidImageIds,
    deidentifyOptions,
    isDeidentify,
    deidentifiedFiles,
    setIsDeidentifying,
    setDeidentifiedFiles,
    uploadWarnings,
    setUploadWarnings,
    configModal,
    dataSources,
    uploadError,
  } = useStore();

  const uploadService = new UploadService();

  const isMountedRef = useRef<boolean>();

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    cornerstoneInit();
  }, []);

  useEffect(() => {
    if (
      (uploadSeriesList.length &&
        (!Object.values(uploadProgress).length ||
          Object.values(uploadProgress).some((p) => false))) ||
      uploadTotalFiles !== uploadValidFiles + uploadInvalidFiles
    ) {
      window.onbeforeunload = function () {
        return false;
      };
    } else {
      window.onbeforeunload = null;
    }
  }, [
    uploadTotalFiles,
    uploadValidFiles,
    uploadInvalidFiles,
    uploadProgress,
    uploadSeriesList,
  ]);

  // 모든 시리즈에 대한 AI 솔루션 설정
  useEffect(() => {
    if (!uploadAISolution) return;
    const _seriesAISolution = {};
    uploadSeriesList.forEach((series) => {
      _seriesAISolution[series.SeriesInstanceUID] = uploadAISolution;
    });
    setUploadSeriesAISolution(_seriesAISolution);
  }, [uploadAISolution]);

  // 시리즈별 AI 솔루션 검증
  useEffect(() => {
    if (!uploadSeriesList.length) return;
    Object.keys(uploadSeriesAISolution).forEach((series) => {
      const result = uploadService.validateJSONLogic(
        uploadSeriesList.find((s) => s.SeriesInstanceUID === series).dataset,
        uploadSeriesAISolution[series].app_name
      );
      if (result) {
        setUploadWarnings((prev) => ({
          ...prev,
          [series]: prev[series]?.filter(
            (p) => !p.startsWith("Please make sure")
          ),
        }));
      } else {
        setUploadWarnings((prev) => ({
          ...prev,
          [series]: [
            `Please make sure if this data is valid input for ${uploadSeriesAISolution[series].app_name}.`,
          ],
        }));
      }
    });
  }, [uploadSeriesAISolution]);

  // Drop handler function to get all files
  async function getAllFileEntries (dataTransferItemList) {
    let fileEntries = [];
    // Use BFS to traverse entire directory/file structure
    let queue = [];
    // Unfortunately dataTransferItemList is not iterable i.e. no forEach
    for (let i = 0; i < dataTransferItemList.length; i++) {
      // Note webkitGetAsEntry a non-standard feature and may change
      // Usage is necessary for handling directories
      const entry = dataTransferItemList[i].webkitGetAsEntry();
      if (entry) queue.push(entry);
    }
    while (queue.length > 0) {
      let entry = queue.shift();
      if (!entry) continue;
      if (entry.isFile) {
        fileEntries.push(entry);
      } else if (entry.isDirectory) {
        let reader = entry.createReader();
        queue.push(...(await readAllDirectoryEntries(reader)));
      }
    }
    return fileEntries;
  }

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    let files = await getAllFileEntries(event.dataTransfer.items);
    files = await Promise.all(files.map((f) => getFile(f)));
    handleInputChange({ target: { files: files } });
  };

  async function getFile (fileEntry) {
    try {
      return new Promise((resolve, reject) => fileEntry.file(resolve, reject));
    } catch (err) {
      console.log(err);
    }
  }

  // Get all the entries (files or sub-directories) in a directory by calling readEntries until it returns empty array
  async function readAllDirectoryEntries (directoryReader) {
    let entries = [];
    let readEntries = await readEntriesPromise(directoryReader);
    while (readEntries.length > 0) {
      entries.push(...readEntries);
      readEntries = await readEntriesPromise(directoryReader);
    }
    return entries;
  }

  // Wrap readEntries in a promise to make working with readEntries easier
  async function readEntriesPromise (directoryReader) {
    try {
      return await new Promise((resolve, reject) => {
        directoryReader.readEntries(resolve, reject);
      });
    } catch (err) {
      console.log(err);
    }
  }

  const handleInputChange = async (event) => {
    let allFiles = event.target.files ? Array.from(event.target.files) : [];

    // 빠른 중복 체크 (파일 이름 + 크기만)
    const existingFiles = uploadSeriesList.flatMap((series) => {
      const seriesDF = uploadService.getSeriesDataFrame(
        series.SeriesInstanceUID
      );
      if (!seriesDF) return [];
      const colIndex = seriesDF.$columns.reduce(
        (a, v, i) => ({ ...a, [v]: i }),
        {}
      );
      return seriesDF.$dataIncolumnFormat[colIndex["file"]] || [];
    });

    // 중복 파일 필터링 (DICOM 파싱 없이 빠르게)
    const files = allFiles.filter((file) => {
      return !existingFiles.some(
        (existingFile) =>
          existingFile.name === file.name && existingFile.size === file.size
      );
    });

    const duplicateCount = allFiles.length - files.length;
    if (duplicateCount > 0) {
      console.log(`${duplicateCount}개의 중복 파일이 제외되었습니다.`);
    }

    setUploadTotalFiles((prev) => prev + files.length); // 기존 + 새로운 파일
    // setUploadValidFiles와 setUploadInvalidFiles는 기존 값 유지
    // (filesToSeriesObject에서 콜백으로 증가)

    let series = await uploadService.filesToSeriesObject(
      files,
      () => setUploadValidFiles((s) => s + 1),
      () => setUploadInvalidFiles((s) => s + 1)
    );

    uploadService.mergeSeriesListToDataFrame(Object.values(series));

    const seriesList = uploadService.dataFrameToSeriesList();

    setUploadSeriesList(seriesList);
    setUploadSelectedRowData(seriesList[0]);
  };

  // cornerstone내 cache 된 image 를 모두 삭제하고 선택된 series 의 image 를 로드
  useEffect(() => {
    if (uploadSelectedRowData == null) return;
    if (
      !uploadSeriesList.find(
        (s) => s.SeriesInstanceUID === uploadSelectedRowData.SeriesInstanceUID
      )
    ) {
      setIsDeidentifying(false);
      return;
    }

    const thisSeries = uploadService.getSeriesDataFrame(
      uploadSelectedRowData.SeriesInstanceUID
    );
    if (!thisSeries) return;
    const colIndex = thisSeries.$columns.reduce(
      (a, v, i) => ({ ...a, [v]: i }),
      {}
    );

    // 새로운 시리즈 선택시 즉시 기존 이미지 제거 및 로딩 상태 표시
    setUploadImageObjects([]);
    setUploadDeidImageObjects([]);

    // 기존 이미지 캐시 정리
    uploadImageIds.forEach((imageId) => {
      try {
        if (cornerstone.imageCache.imageCache.hasOwnProperty(imageId))
          cornerstone.imageCache.removeImageLoadObject(imageId);
        cornerstoneWADOImageLoader.wadouri.fileManager.remove(
          Number(imageId.substr(10))
        );
      } catch (e) {
        console.log(e);
      }
    });

    // InstanceNumber 기준으로 정렬된 파일과 이미지 ID 생성
    const files = thisSeries.$dataIncolumnFormat[colIndex["file"]];
    const datasets = thisSeries.$dataIncolumnFormat[colIndex["dataset"]];
    
    // InstanceNumber 기준으로 정렬
    const sortedIndices = files.map((_, index) => index).sort((a, b) => {
      const instanceNumberA = parseInt(datasets[a].InstanceNumber) || 0;
      const instanceNumberB = parseInt(datasets[b].InstanceNumber) || 0;
      return instanceNumberA - instanceNumberB;
    });
    
    const sortedFiles = sortedIndices.map(index => files[index]);
    const _imageIds = sortedFiles.map(
      (f) => cornerstoneWADOImageLoader.wadouri.fileManager.add(f)
    );
    setUploadImageIds(_imageIds);

    // 이미지 로딩을 먼저 시작 (deidentify와 병행)
    (async () => {
      // 전체 이미지 객체 배열을 미리 생성하여 장수 확정
      const totalImageCount = _imageIds.length;
      const initialImageObjects = new Array(totalImageCount).fill(null);
      setUploadImageObjects(initialImageObjects);
      
      // 첫 번째 이미지(InstanceNumber가 가장 작은 이미지)를 우선적으로 로드하여 빠른 표시
      const firstImageId = _imageIds[0];
      const firstImageObject = await cornerstone.loadAndCacheImage(firstImageId);
      
      // 첫 번째 이미지만 먼저 설정하여 즉시 표시
      const updatedImageObjects = [...initialImageObjects];
      updatedImageObjects[0] = firstImageObject;
      setUploadImageObjects(updatedImageObjects);
      
      // 나머지 이미지들을 작은 배치로 나누어 백그라운드에서 로드
      const remainingImageIds = _imageIds.slice(1);
      const BATCH_SIZE = 5; // 작은 배치 크기로 설정
      
      for (let i = 0; i < remainingImageIds.length; i += BATCH_SIZE) {
        const batch = remainingImageIds.slice(i, i + BATCH_SIZE);
        const batchObjects = await Promise.all(
          batch.map((imageId) => cornerstone.loadAndCacheImage(imageId))
        );
        
        // 현재까지 로드된 이미지들을 업데이트 (인덱스 기반으로)
        setUploadImageObjects(prev => {
          const newObjects = [...prev];
          batch.forEach((imageId, batchIndex) => {
            const globalIndex = i + batchIndex + 1; // +1 because we skip first image
            newObjects[globalIndex] = batchObjects[batchIndex];
          });
          return newObjects;
        });
        
        // 다음 배치를 위해 잠시 대기 (UI 블로킹 방지)
        if (i + BATCH_SIZE < remainingImageIds.length) {
          await new Promise(resolve => setTimeout(resolve, 10));
        }
      }
    })();

    // deidentify가 필요한 경우 별도로 처리
    if (isDeidentify && Object.values(deidentifiedFiles).length) {
      (async () => {
        uploadDeidImageIds.forEach((imageId) => {
          try {
            if (cornerstone.imageCache.imageCache.hasOwnProperty(imageId))
              cornerstone.imageCache.removeImageLoadObject(imageId);
            cornerstoneWADOImageLoader.wadouri.fileManager.remove(
              Number(imageId.substr(10))
            );
          } catch (e) {
            console.log(e);
          }
        });

        // InstanceNumber 기준으로 정렬된 deidentified 이미지 ID 생성
        const sopInstanceUIDs = thisSeries.$dataIncolumnFormat[colIndex["SOPInstanceUID"]];
        const deidDatasets = thisSeries.$dataIncolumnFormat[colIndex["dataset"]];
        
        // InstanceNumber 기준으로 정렬 (원본 파일과 동일한 순서)
        const sortedDeidIndices = sopInstanceUIDs.map((_, index) => index).sort((a, b) => {
          const instanceNumberA = parseInt(deidDatasets[a].InstanceNumber) || 0;
          const instanceNumberB = parseInt(deidDatasets[b].InstanceNumber) || 0;
          return instanceNumberA - instanceNumberB;
        });
        
        const sortedDeidUIDs = sortedDeidIndices.map(index => sopInstanceUIDs[index]);
        const _deidImageIds = sortedDeidUIDs.map((uid) =>
          cornerstoneWADOImageLoader.wadouri.fileManager.add(
            deidentifiedFiles[uid]
          )
        );
        setUploadDeidImageIds(_deidImageIds);
        
        // 전체 deidentified 이미지 객체 배열을 미리 생성하여 장수 확정
        const totalDeidImageCount = _deidImageIds.length;
        const initialDeidImageObjects = new Array(totalDeidImageCount).fill(null);
        setUploadDeidImageObjects(initialDeidImageObjects);
        
        // 첫 번째 deidentified 이미지(InstanceNumber가 가장 작은 이미지)를 우선적으로 로드
        const firstDeidImageId = _deidImageIds[0];
        const firstDeidImageObject = await cornerstone.loadAndCacheImage(firstDeidImageId);
        
        // 첫 번째 deidentified 이미지만 먼저 설정
        const updatedDeidImageObjects = [...initialDeidImageObjects];
        updatedDeidImageObjects[0] = firstDeidImageObject;
        setUploadDeidImageObjects(updatedDeidImageObjects);
        
        // 나머지 deidentified 이미지들을 작은 배치로 나누어 백그라운드에서 로드
        const remainingDeidImageIds = _deidImageIds.slice(1);
        const BATCH_SIZE = 5; // 작은 배치 크기로 설정
        
        for (let i = 0; i < remainingDeidImageIds.length; i += BATCH_SIZE) {
          const batch = remainingDeidImageIds.slice(i, i + BATCH_SIZE);
          const batchObjects = await Promise.all(
            batch.map((imageId) => cornerstone.loadAndCacheImage(imageId))
          );
          
          // 현재까지 로드된 deidentified 이미지들을 업데이트 (인덱스 기반으로)
          setUploadDeidImageObjects(prev => {
            const newObjects = [...prev];
            batch.forEach((imageId, batchIndex) => {
              const globalIndex = i + batchIndex + 1; // +1 because we skip first image
              newObjects[globalIndex] = batchObjects[batchIndex];
            });
            return newObjects;
          });
          
          // 다음 배치를 위해 잠시 대기 (UI 블로킹 방지)
          if (i + BATCH_SIZE < remainingDeidImageIds.length) {
            await new Promise(resolve => setTimeout(resolve, 10));
          }
        }
        setIsDeidentifying(false);
      })();
    } else if (!isDeidentify) {
      setIsDeidentifying(false);
    }
  }, [uploadSelectedRowData, deidentifiedFiles, isDeidentify]);

  const onAIBatchClick = () => {
    setUploadSolutionOpen(true);
  };

  useEffect(() => {
    if (!uploadSeriesList.length) setUploadSelectedRowData(null);
  }, [uploadSeriesList]);

  useEffect(() => {
    return () => {
      cornerstone.imageCache.purgeCache();
    };
  }, []);

  const AISolutionRequirements = ({ aiSolution }) => {
    if (!aiSolution?.app_name) return null;
    const matchedAISolution = aiSolutions.find(
      (s) => s.app_name == aiSolution.app_name
    );
    if (!matchedAISolution || !matchedAISolution.requirements) return null;
    return (
      <div>
        <Alert
          message={
            <span>
              {`${matchedAISolution.app_name} requirements: `}
              <span style={{ color: "slategray", paddingLeft: "10px" }}>
                {matchedAISolution.requirements}
              </span>
            </span>
          }
          banner
          type="info"
          // closable
        />
      </div>
    );
  };

  return (
    <Container>
      {userInfo?.is_active === false && (
        <>
          <Alert
            message={
              <span>
                Your account is currently in demo mode. Please checkout{" "}
                <span
                  style={{
                    color: "#0081af",
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                  onClick={() => navigate("/demo")}
                >
                  demo page
                </span>{" "}
                while waiting for the admin to approve your account.
              </span>
            }
            banner
            type="warning"
          />
          <div>
            <ModalOverlay />
          </div>
        </>
      )}
      {userInfo?.is_active && dataSources.length === 0 && (
        <>
          <Alert
            message={
              <span>
                No data sources are available. Please check with the
                administrator.
              </span>
            }
            banner
            type="warning"
          />
          <div>
            <ModalOverlay />
          </div>
        </>
      )}
      {uploadError && (
        <>
          <Alert
            message={
              <span>Upload failed. Please check with the administrator.</span>
            }
            banner
            type="error"
          />
        </>
      )}
      <Wrapper>
        <PanelGroup direction="horizontal">
          <WorkListContainer
            onDragEnter={handleDragOver}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            $isActive={
              !userInfo ||
              (userInfo.is_active !== false && dataSources.length > 0)
            }
          >
            <Panel defaultSizePercentage={65}>
              <div className="workListContent">
                {!uploadError &&
                  !!Object.values(uploadProgress).length &&
                  Object.values(uploadProgress).every((p) => p == 100) && (
                    <div>
                      <Alert
                        message="Upload completed. Please check your data from the worklist page."
                        banner
                        type="success"
                        // closable
                      />
                      <hr />
                    </div>
                  )}
                <CurrentViewHeader
                  onAIBatchClick={onAIBatchClick}
                  seriesList={uploadSeriesList}
                  progress={uploadProgress}
                  setProgress={setUploadProgress}
                  aiSolution={uploadAISolution}
                  seriesAISolution={uploadSeriesAISolution}
                />
                <FileUploadOption
                  handleInputChange={handleInputChange}
                  activeIndex={uploadActiveIndex}
                  setActiveIndex={setUploadActiveIndex}
                  totalFiles={uploadTotalFiles}
                  validFiles={uploadValidFiles}
                  invalidFiles={uploadInvalidFiles}
                  seriesList={uploadSeriesList}
                />
                {[...new Set(Object.values(uploadSeriesAISolution))]
                  .sort((a, b) => a.id - b.id)
                  .map((s, index) => (
                    <div key={index}>
                      {!!index && <hr />}
                      <AISolutionRequirements aiSolution={s} />
                    </div>
                  ))}
                <FileUploadListTable
                  selectedRowData={uploadSelectedRowData}
                  setSelectedRowData={setUploadSelectedRowData}
                  solutionOpen={uploadSolutionOpen}
                  setSolutionOpen={setUploadSolutionOpen}
                  seriesList={uploadSeriesList}
                  setSeriesList={setUploadSeriesList}
                  setProgress={setUploadProgress}
                  progress={uploadProgress}
                  aiSolution={uploadAISolution}
                  setAISolution={setUploadAISolution}
                  seriesAISolution={uploadSeriesAISolution}
                  setSeriesAISolution={setUploadSeriesAISolution}
                  seriesAISolutionModalOpen={uploadSeriesAISolutionModalOpen}
                  setSeriesAISolutionModalOpen={
                    setUploadSeriesAISolutionModalOpen
                  }
                />
              </div>
            </Panel>
            <PanelResizeHandle className="panel-resize-horizontalHandle" />
            <Panel defaultSizePercentage={35}>
              <UploadSidePanel
                setDicomHeaders={setUploadDicomHeaders}
                dicomHeaders={uploadDicomHeaders}
                selectedRowData={uploadSelectedRowData}
                currentFileIndex={uploadCurrentFileIndex}
                setCurrentFileIndex={setUploadCurrentFileIndex}
                imageObjects={uploadImageObjects}
                deidImageObjects={uploadDeidImageObjects}
                deidDicomHeaders={uploadDeidDicomHeaders}
                setDeidDicomHeaders={setUploadDeidDicomHeaders}
              />
            </Panel>
          </WorkListContainer>
        </PanelGroup>
        {configModal.isOpen && <TransactionConfigModal />}
      </Wrapper>
    </Container>
  );
};

export default Upload;

const Container = styled.div`
  height: -webkit-fill-available;
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
`;

const Wrapper = styled.div`
  height: -webkit-fill-available;
  display: flex;
  flex: 1;
  overflow: hidden;
`;

const WorkListContainer = styled.div<{ $isActive: boolean }>`
  pointer-events: ${({ $isActive }) => !$isActive && "none"};

  display: flex;
  flex: 1;
  width: 100%;

  .workListContent {
    display: flex;
    flex: 1;
    flex-direction: column; /* 세로 정렬 */
    width: 100%; /* 부모의 전체 너비를 차지 */
    height: 100%; /* 부모의 전체 높이를 차지 */
    overflow: hidden; /* 넘치는 컨텐츠는 숨김 */
  }

  .footer {
    flex-shrink: 0; /* Footer는 크기가 줄어들지 않음 */
  }

  .workListDetailInfoContent {
    display: flex;
    flex: 1;
    flex-direction: column;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background-color: #6fc039;
  }

  .workListDetailInfo {
    display: flex;
    flex: 1; /* 나머지 공간을 차지 */
    flex-direction: column; /* 세로 정렬 */
    overflow: hidden; /* 넘치는 컨텐츠는 숨김 */

    .detailInfoWorkspace {
      width: 100%;
      // height: 60%;
      background-color: #0011ff;
    }

    .detailInfoHeaderTable {
      display: flex;
      flex: 1; /* 나머지 공간을 차지 */
      overflow: auto; /* 테이블이 공간을 차지하되 스크롤 가능하도록 */
      width: 100%;
      // height: 40%;
      background-color: #1e2530;
    }
  }

  .panel-resize-horizontalHandle {
    background-color: #141b26;
    width: 6px;
    cursor: ew-resize;
    position: relative;
    transition: background 0.3s ease-in-out;
  }

  .panel-resize-horizontalHandle::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 5px;
    height: 20px;
    background-color: #acafb8;
    border-radius: 2px;
    opacity: 1; /* 항상 보이도록 변경 */
  }

  .panel-resize-horizontalHandle:hover {
    background-color: #293850;
  }
`;

const ModalOverlay = styled.div`
  position: absolute;
  width: 100%;
  height: -webkit-fill-available;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  pointer-events: none;
`;
