import React, { useState, useCallback, useEffect, useRef } from "react";
import styled from "styled-components";
import checkError from "@/assets/checkError.png";
import checkComplete from "@/assets/checkComplete.png";
import wait from "@/assets/wait.png";
import processing from "@/assets/processing.png";
import genderMale from "@/assets/genderMale.png";
import genderFemale from "@/assets/genderFemale.png";
import cancel from "@/assets/cancel.png";
// 목업 데이터
import cornerstone, { colors } from "cornerstone-core";
import cornerstoneWADOImageLoader from "cornerstone-wado-image-loader";
import dicomParser from "dicom-parser";
import TransactionSolutionModal from "./TransactionSolutionModal";
import UploadService from "../services/UploadService";
import { Progress } from "antd";
import NoData from "@/component/NoData";
import { useSeries } from "@/react-query-hook/useSeries";
import useStore from "@/store/store";
cornerstoneWADOImageLoader.external.dicomParser = dicomParser;
cornerstoneWADOImageLoader.external.cornerstone = cornerstone;
// const element = viewerRef.current;

cornerstone.imageCache.setMaximumSizeBytes(1024 * 1024 * 200); // 최대 200MB

const seriesThumbnailImageObjects = {};
let lastStudyUID = "";

// 테이블 컴포넌트
const FileUploadListTable = ({
  selectedRowData,
  setSelectedRowData,
  solutionOpen,
  setSolutionOpen,
  seriesList,
  setSeriesList,
  progress,
  setProgress,
  aiSolution,
  setAISolution,
  seriesAISolution,
  setSeriesAISolution,
  seriesAISolutionModalOpen,
  setSeriesAISolutionModalOpen,
}) => {
  const { data: series } = useSeries();
  const viewerRefs = useRef<HTMLDivElement[] | null | undefined | Array<any>>(
    []
  );
  const { uploadWarnings, setUploadWarnings } = useStore();

  const uploadService = new UploadService();

  const renderGenderIcon = (sex) => {
    switch (sex) {
      case "M":
        return <img src={genderMale} alt="Male" className="patientSex" />;
      case "F":
        return <img src={genderFemale} alt="Female" className="patientSex" />;
      default:
        return <div className="patientSex">{sex || "Unknown"}</div>;
    }
  };

  useEffect(() => {
    seriesList.map(async (el, index) => {
      const element = viewerRefs.current[index];
      if (element) {
        if (
          !cornerstone.getEnabledElements().some((e) => e.element === element)
        ) {
          cornerstone.enable(element);
        }
        try {
          // 이미지 로드 및 캐시
          let imageLoadObject;
          if (el.SeriesInstanceUID in seriesThumbnailImageObjects) {
            imageLoadObject = seriesThumbnailImageObjects[el.SeriesInstanceUID];
          } else {
            const imageId = cornerstoneWADOImageLoader.wadouri.fileManager.add(
              el.file
            );
            imageLoadObject = await cornerstone.loadAndCacheImage(imageId);
            // 이미지가 이미 캐시되어 있는지 확인 후 추가
            // if (!cornerstone.imageCache.imageCache.hasOwnProperty(imageId)) {
            //   cornerstone.imageCache.putImageLoadObject(imageId, imageLoadObject);
            // }
          }

          // 이미지 화면에 표시
          cornerstone.displayImage(element, imageLoadObject);
          
          // DICOM 이미지의 기본 window level 설정
          const viewport = cornerstone.getViewport(element);
          if (viewport) {
            // Modality 확인 (PET 이미지 감지)
            const modality = imageLoadObject.data?.string('x00080060') || '';
            const isPET = modality === 'PT';
            
            if (isPET) {
              // PET 이미지의 경우 SUV 기준 퍼센트 윈도우 레벨 적용
              const imageData = imageLoadObject.getPixelData();
              if (imageData && imageData.length > 0) {
                // PET 이미지의 SUV 변환을 위한 DICOM 태그 확인
                const rescaleSlope = parseFloat(imageLoadObject.data?.string('x00281053') || '1.0');
                const rescaleIntercept = parseFloat(imageLoadObject.data?.string('x00281052') || '0.0');
                const units = imageLoadObject.data?.string('x00541001') || '';
                
                // SUV 값들을 배열로 변환하고 실제 SUV 값으로 변환
                const rawValues = Array.from(imageData);
                
                // 대용량 배열 처리를 위한 안전한 최대/최소값 계산 (샘플링 사용)
                let maxSUV = -Infinity;
                let minSUV = Infinity;
                
                // 성능을 위해 샘플링 사용 (매 10번째 픽셀만 계산)
                const sampleRate = Math.max(1, Math.floor(rawValues.length / 10000)); // 최대 10,000개 샘플
                
                for (let i = 0; i < rawValues.length; i += sampleRate) {
                  const value = rawValues[i];
                  // Rescale slope와 intercept를 적용하여 실제 SUV 값으로 변환
                  const suvValue = Math.max(0, (value * rescaleSlope) + rescaleIntercept);
                  
                  if (suvValue > maxSUV) maxSUV = suvValue;
                  if (suvValue < minSUV) minSUV = suvValue;
                }
                
                // PET 이미지의 일반적인 SUV 기준 윈도우 설정
                // SUV 0-5 범위에서 0-100%로 매핑 (일반적인 PET 표시 범위)
                const suvMax = Math.min(maxSUV, 5.0); // SUV 5.0을 최대값으로 제한
                const suvMin = Math.max(minSUV, 0.0); // SUV 0.0을 최소값으로 제한
                
                // 퍼센트 기준 윈도우 설정
                // SUV 0-2.5 범위로 고정 설정
                const windowCenter = 2.5; // SUV 0을 중심으로
                const windowWidth = 5.0; // SUV 0-2.5 범위
                
                // viewport 설정 업데이트
                viewport.voi.windowCenter = windowCenter;
                viewport.voi.windowWidth = windowWidth;
              } else {
                // 이미지 데이터가 없는 경우 기본 PET 윈도우 설정
                viewport.voi.windowCenter = 2.5; // SUV 0을 중심으로
                viewport.voi.windowWidth = 5.0;  // SUV 0-2.5 범위
              }
            } else {
              // CT/MR 이미지의 경우 기존 로직 사용
              const windowCenter = imageLoadObject.data?.string('x00281050') || 0;
              const windowWidth = imageLoadObject.data?.string('x00281051') || 0;
              
              // 기본값이 없거나 0인 경우 일반적인 CT/MR 기본값 사용
              const defaultWindowCenter = windowCenter && windowCenter !== '0' ? parseFloat(windowCenter) : 40;
              const defaultWindowWidth = windowWidth && windowWidth !== '0' ? parseFloat(windowWidth) : 400;
              
              // viewport 설정 업데이트
              viewport.voi.windowCenter = defaultWindowCenter;
              viewport.voi.windowWidth = defaultWindowWidth;
            }
            
            // viewport 적용
            cornerstone.setViewport(element, viewport);
          }
        } catch (error) {
          console.error("이미지 로드 실패", error);
        }
      }
      const seriesOnServer =
        series?.filter(
          (s) => s["0020000E"]?.Value?.[0] === el.SeriesInstanceUID
        ) || [];
      if (seriesOnServer.length > 0) {
        setUploadWarnings((s) => {
          return {
            ...s,
            [el.SeriesInstanceUID]: [
              "This data already exsists on the server.",
            ],
          };
        });
      }
    });
  }, [seriesList]);

  const handleRowDelete = (row) => {
    if ([undefined, 0, 100].includes(progress[row.SeriesInstanceUID])) {
      setSelectedRowData(null);

      setTimeout(() => {
        const seriesDF = uploadService.getSeriesDataFrame(
          row.SeriesInstanceUID
        );
        let filesCount = 0;

        if (seriesDF) {
          const colIndex = seriesDF.$columns.reduce(
            (a, v, i) => ({ ...a, [v]: i }),
            {}
          );
          filesCount = (seriesDF.$dataIncolumnFormat[colIndex["file"]] || [])
            .length;
        }

        uploadService.deleteSeriesFromDataFrame(row.SeriesInstanceUID);
        const _seriesList = uploadService.dataFrameToSeriesList();
        setSeriesList(_seriesList);

        setSeriesAISolution((s) => {
          delete s[row.SeriesInstanceUID];
          return { ...s };
        });

        setProgress((s) => {
          delete s[row.SeriesInstanceUID];
          return { ...s };
        });

        const {
          setUploadTotalFiles,
          setUploadValidFiles,
          setUploadInvalidFiles,
          setUploadDicomHeaders,
          setUploadDeidDicomHeaders,
        } = useStore.getState();

        if (_seriesList.length === 0) {
          setUploadTotalFiles(0);
          setUploadValidFiles(0);
          setUploadInvalidFiles(0);
          setUploadDicomHeaders([]);
          setUploadDeidDicomHeaders([]);
        } else {
          setUploadTotalFiles((prev) => Math.max(0, prev - filesCount));
          setUploadValidFiles((prev) => Math.max(0, prev - filesCount));
        }
      }, 10);
    }
  };

  const handleDeleteAll = () => {
    if (seriesList.length === 0) return;

    setSelectedRowData(null);

    seriesList.forEach((series) => {
      uploadService.deleteSeriesFromDataFrame(series.SeriesInstanceUID);
    });

    setSeriesList([]);
    setSeriesAISolution({});
    setProgress({});

    const {
      setUploadTotalFiles,
      setUploadValidFiles,
      setUploadInvalidFiles,
      setUploadDicomHeaders,
      setUploadDeidDicomHeaders,
    } = useStore.getState();

    setUploadTotalFiles(0);
    setUploadValidFiles(0);
    setUploadInvalidFiles(0);
    setUploadDicomHeaders([]);
    setUploadDeidDicomHeaders([]);
  };

  return (
    <>
      <RootContainer>
        <TableContainer>
          <TableHead>
            <TitleTableRow>
              <ImageHeader>Image</ImageHeader>
              <PatientHeader>Patient</PatientHeader>
              <StudyHeader>Study</StudyHeader>
              <SeriesHeader>Series</SeriesHeader>
              <AIHeader>AI Service</AIHeader>
              <StatusHeader>Upload Status</StatusHeader>
              <CancelHeader>
                <button
                  style={{ display: "contents" }}
                  onClick={handleDeleteAll}
                >
                  <img src={cancel} alt="" />
                </button>
              </CancelHeader>
            </TitleTableRow>
          </TableHead>
          <TableBody>
            {seriesList?.map((el, index) => {
              const isNewStudy = index && el.StudyInstanceUID != lastStudyUID;
              lastStudyUID = el.StudyInstanceUID;
              return (
                <React.Fragment key={el.SeriesInstanceUID}>
                  <TableRow
                    onClick={() => setSelectedRowData(el)}
                    $isNewStudy={isNewStudy}
                  >
                    <ImgTableCell
                      rowSpan={
                        uploadWarnings[el.SeriesInstanceUID]?.length > 0 ? 2 : 1
                      }
                    >
                      <SeriesImg
                        ref={(el) => (viewerRefs.current[index] = el)}
                      />
                    </ImgTableCell>
                    <SeriesTableCell>
                      <RowPrimaryText
                        $isSelected={
                          el.SeriesInstanceUID ===
                          selectedRowData?.SeriesInstanceUID
                        }
                      >
                        {el?.dataset?.PatientName[0]?.Alphabetic == null
                          ? "unknown"
                          : el?.dataset?.PatientName[0]["Alphabetic"]}
                      </RowPrimaryText>
                      <SeriesData>
                        <div style={{ color: "#acafb8" }}>
                          {el?.dataset?.PatientID}
                        </div>
                        <div style={{ color: "#acafb8" }}>&nbsp;|&nbsp;</div>
                        <div style={{ color: "#acafb8" }}>
                          {el.dataset?.PatientAge}
                        </div>
                        <div>{renderGenderIcon(el?.dataset?.PatientSex)}</div>
                      </SeriesData>
                    </SeriesTableCell>
                    <SeriesTableCell>
                      <RowPrimaryText
                        $isSelected={
                          el.SeriesInstanceUID ===
                          selectedRowData?.SeriesInstanceUID
                        }
                      >
                        {el?.dataset?.StudyDescription}
                      </RowPrimaryText>
                      <SeriesData>
                        <div style={{ color: "#acafb8" }}>
                          {el?.dataset?.AccessionNumber}
                        </div>
                        <div style={{ color: "#acafb8" }}>&nbsp;|&nbsp;</div>
                        <div style={{ color: "#acafb8" }}>
                          {el?.dataset?.StudyDate}
                        </div>
                      </SeriesData>
                    </SeriesTableCell>
                    <SeriesTableCell>
                      <RowPrimaryText
                        $isSelected={
                          el.SeriesInstanceUID ===
                          selectedRowData?.SeriesInstanceUID
                        }
                      >
                        {el?.dataset?.SeriesDescription}
                      </RowPrimaryText>
                      <SeriesData>
                        <div style={{ color: "#acafb8" }}>
                          {el?.dataset?.SeriesNumber}
                        </div>
                        <div style={{ color: "#acafb8" }}>&nbsp;|&nbsp;</div>
                        <div style={{ color: "#acafb8" }}>
                          {el?.dataset?.Modality}
                        </div>
                      </SeriesData>
                    </SeriesTableCell>

                    <StatusTableCell>
                      <AIButton
                        onClick={() => {
                          setSelectedRowData(el);
                          setSeriesAISolutionModalOpen(true);
                        }}
                        $isSelected={
                          seriesAISolution[el.SeriesInstanceUID]?.app_name
                        }
                        className={
                          seriesAISolution[el.SeriesInstanceUID]?.app_name
                            ? ""
                            : "blink"
                        }
                      >
                        {seriesAISolution[el.SeriesInstanceUID]
                          ? seriesAISolution[el.SeriesInstanceUID].app_name
                          : "+ AI"}
                      </AIButton>
                    </StatusTableCell>
                    <StatusTableCell>
                      <Progress
                        trailColor="#2c3340"
                        style={{ color: "#2c3340" }}
                        size={"small"}
                        percent={progress[el.SeriesInstanceUID] || 0}
                      />
                    </StatusTableCell>
                    <CancelTableCell>
                      <button
                        style={{ display: "contents" }}
                        onClick={() => handleRowDelete(el)}
                      >
                        <img src={cancel} alt="" />
                      </button>
                    </CancelTableCell>
                  </TableRow>
                  {uploadWarnings[el.SeriesInstanceUID] &&
                    uploadWarnings[el.SeriesInstanceUID].length > 0 && (
                      <MessageRow>
                        <td colSpan={6}>
                          {uploadWarnings[el.SeriesInstanceUID]}
                        </td>
                      </MessageRow>
                    )}
                </React.Fragment>
              );
            })}
          </TableBody>
        </TableContainer>
        {seriesList.length == 0 && <NoData />}
        {/* 모달 */}
        {solutionOpen && (
          <TransactionSolutionModal
            handleModalClose={() => setSolutionOpen(false)}
            onSolutionSelect={(solution) => {
              setAISolution(solution);
              setSolutionOpen(false);
            }}
            selectedSolution={aiSolution}
          />
        )}
        {seriesAISolutionModalOpen && (
          <TransactionSolutionModal
            handleModalClose={() => setSeriesAISolutionModalOpen(false)}
            onSolutionSelect={(solution) => {
              setSeriesAISolution((s) => {
                return { ...s, [selectedRowData.SeriesInstanceUID]: solution };
              });
              setSeriesAISolutionModalOpen(false);
            }}
            selectedSolution={
              seriesAISolution[selectedRowData.SeriesInstanceUID]
            }
            seriesUID={selectedRowData.SeriesInstanceUID}
          />
        )}
      </RootContainer>
    </>
  );
};

export default FileUploadListTable;

// 스타일 정의
const RootContainer = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  flex: 1; /* 나머지 공간을 차지 */
  overflow: auto; /* 테이블이 공간을 차지하되 스크롤 가능하도록 */
`;

const TableContainer = styled.table`
  width: 100%;
  table-layout: fixed;
  overflow: hidden;
  border-spacing: 0;
  border-collapse: collapse;
  border-radius: 5px;
`;

const TableHead = styled.thead``;

const TitleTableRow = styled.tr`
  height: 30px;
  background-color: #2c3340;
`;

const TableRow = styled.tr<{ $isNewStudy: boolean }>`
  height: 60px;
  background-color: #141b26;
  cursor: pointer;
  border-top: ${({ $isNewStudy }) =>
    $isNewStudy ? "solid 3px #1e2530" : "none"};
  &:hover {
    opacity: 0.8;
  }
`;

const MessageRow = styled.tr`
  color: orange;
  background-color: #141b26;
  font-size: 12px;

  td {
    padding-bottom: 5px;
  }
`;

const TableHeader = styled.th`
  height: 18px;
  font-family: Pretendard;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  color: #d0d0d0;
`;

const ImageHeader = styled(TableHeader)`
  width: 100px;
  padding-left: 10px;
`;
const PatientHeader = styled(TableHeader)`
  // width: 200px;
`;

const StudyHeader = styled(TableHeader)``;
const SeriesHeader = styled(TableHeader)``;
const AIHeader = styled(TableHeader)`
  .aiBox {
    cursor: pointer;
    display: flex;
    gap: 5px;
    .aiBatch {
      display: flex;
      justify-content: center;
      align-items: center;
      text-align: center;
      font-size: 10px;
      width: 70px;
      height: 20px;
      border-radius: 2px;
      border: solid 1px #00aae7;
    }
  }
  width: 120px;
`;
const StatusHeader = styled(TableHeader)`
  width: 100px;
`;
const CancelHeader = styled(TableHeader)<{ $highlighted: boolean }>`
  width: 50px;
  text-align: center;
`;

const TableBody = styled.tbody`
  height: 100%;
`;

const ImgTableCell = styled.td`
  padding: 10px;
  border-bottom: solid 1px #171d25;
  width: 200px;
`;

// const SeriesImg = styled.img`
//   width: 50px;
//   height: 50px;
//   border-radius: 5px;
//   background-color: #000000;
//   background-size: cover;
//   background-position: center;
//   border: solid 1px rgba(255, 255, 255, 0.5);
// `;

const SeriesImg = styled.div`
  width: 50px;
  height: 50px;
  border-radius: 5px;
  background-color: #000000;
  background-size: cover;
  background-position: center;
  border: solid 1px rgba(255, 255, 255, 0.5);
  object-fit: cover;
`;

const SeriesTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  width: 400px;
`;

// const SeriesDescription = styled.div`
//   font-family: Pretendard;
//   font-size: 14px;
//   font-weight: 500;
//   color: #d0d0d0;
// `;

const RowPrimaryText = styled.div<{ $isSelected: boolean }>`
  color: ${({ $isSelected }) => ($isSelected ? "#00aae7" : "#d0d0d0")};
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap; /* 줄 바꿈 방지 */
  overflow: hidden; /* 오버플로우된 부분 숨기기 */
  text-overflow: ellipsis; /* 줄임표 표시 */
  max-width: 90%; /* 최대 너비 설정 */
`;

// const SeriesData = styled.div`
//   display: flex;
//   gap: 5px;
//   font-family: Pretendard;
//   font-size: 10px;
//   font-weight: 500;
//   color: #d0d0d0;
// `;

const SeriesData = styled.div`
  display: flex;
  gap: 5px;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #d0d0d0;
  white-space: nowrap; /* 줄 바꿈 방지 */
  overflow: hidden; /* 오버플로우된 부분 숨기기 */
  text-overflow: ellipsis; /* 줄임표 표시 */
  max-width: 90%; /* 최대 너비 설정 */
`;

const StatusTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #d0d0d0;
  .statusWrapper {
    display: flex;
    padding: 4px 8px;
    display: inline-flex;
    border-radius: 3px;
    margin: 5px;
    /* background-color: #3f4859; */

    .solution {
      width: 80px;
      height: 25px;
      flex-grow: 0;
      display: flex;
      flex-direction: row;
      justify-content: center;
      align-items: center;
      gap: 5px;
      background-color: #3f4859;
    }

    gap: 5px;

    .addSolution {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 80px;
      height: 25px;
      border-radius: 2px;
      border: solid 1px #3f4859;
      color: #ffffff;
    }
    .statusBox {
      display: flex;
      gap: 5px;
      align-items: center;
    }
  }

  span {
    color: white !important;
  }
`;

const CancelTableCell = styled.td`
  opacity: 0.5;
  text-align: center;
  &:hover {
    // background: rgba(0, 0, 0, 0.2);
    opacity: 1;
  }
`;

const ModalOverlay = styled.div`
  position: fixed;
  top: 88px;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  z-index: 1000;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
`;

const AIButton = styled.button<{ $isSelected: boolean }>`
  background-color: ${({ $isSelected }) =>
    $isSelected ? "#3f4859" : "#0081AF"};
  color: #ffffff;
  border: none;
  border-radius: 2px;
  width: 80px;
  height: 25px;
  font-size: 10px;
`;
