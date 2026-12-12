import React, { useState, useEffect, useMemo } from "react";
import styled from "styled-components";
import Modal from "@/component/Modal";
import useStore from "@/store/store";
import { useQueryClient } from "@tanstack/react-query";
import genderFemale from "@/assets/genderFemale.png";
import genderMale from "@/assets/genderMale.png";
import { Skeleton } from "@radix-ui/themes";
import useApiClient from "@/api/ApiContainer";
import dcmjs from "dcmjs";
const { DicomMetaDictionary } = dcmjs.data;
import trash from "@/assets/trash.png";
import download from "@/assets/download.png";
import headCircuit from "@/assets/headCircuit.png";

import { api } from "dicomweb-client";
import JSZip from "jszip";
import { useAuth } from "react-oidc-context";
import { useRendered, useSeries } from "@/react-query-hook";
import { useMetaData } from "@/react-query-hook/useMetaData";
import WorklistService from "@/features/Worklist/services/WorklistService";
import { Checkbox } from "antd";
import { SyncOutlined } from "@ant-design/icons";
import streamSaver from "streamsaver";
import BulkTransactionModal from "./BulkTransactionModal";

const sanitizeFileName = (fileName: string): string => {
  return fileName
    .replace(/[?¿]/g, "") // 물음표 관련 문자
    .replace(/[<>:"/\\|*]/g, "") // 윈도우 파일시스템 금지 문자
    .replace(/[!@#$%^&()+={}]/g, "") // 추가 특수문자 (대괄호 [] 제외)
    .replace(/\s+/g, "_") // 공백을 언더스코어로
    .replace(/[^\x20-\x7E]/g, "") // 비 ASCII 문자
    .replace(/^\.+/, "") // 시작 부분의 점(.)
    .replace(/_{2,}/g, "_") // 중복된 언더스코어를 하나로
    .trim();
};

const DownloadIcon = () => (
  <img
    src={download}
    alt="Download"
    style={{ width: "16px", height: "16px" }}
  />
);

const TrashIcon = () => (
  <img src={trash} alt="Delete" style={{ width: "16px", height: "16px" }} />
);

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

const BulkHandlerModal = ({ handleClose }) => {
  const queryClient = useQueryClient();
  const auth = useAuth();
  const {
    studyTableList,
    messageAPI,
    dataSourceId,
    isDemo,
    accessToken,
    seriesThumbnailInstanceUIDs,
    setSeriesThumbnailInstanceUIDs,
    solutionConfigs,
  } = useStore();
  const [isDownloading, setIsDownloading] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [selectedAiSolution, setSelectedAiSolution] = useState(null);
  const worklistService = useMemo(() => new WorklistService(), []);
  const apiClient = useApiClient();
  const { data: series, isLoading: isSeriesLoading } = useSeries();
  const seriesTableDict = useMemo(() => {
    const _series = series.map(DicomMetaDictionary.naturalizeDataset);
    const _seriesTableDict = _series.reduce((acc, curr) => {
      if (!acc[curr.StudyInstanceUID]) {
        acc[curr.StudyInstanceUID] = [];
      }
      acc[curr.StudyInstanceUID].push(curr);
      return acc;
    }, {});
    Object.values(_seriesTableDict).forEach((seriesList) => {
      seriesList.sort((a, b) => a.SeriesNumber - b.SeriesNumber);
    });
    return _seriesTableDict;
  }, [series]);

  const [checkedSeriesUIDs, setCheckedSeriesUIDs] = useState({});
  const [selectedStudyUID, setSelectedStudyUID] = useState<string | null>(null);
  const checkedStudyUIDs = useMemo(() => {
    return Object.entries(seriesTableDict).reduce(
      (acc, [studyUID, seriesList]) => {
        if (
          seriesList.every(
            (series) => checkedSeriesUIDs[series.SeriesInstanceUID]
          )
        )
          acc[studyUID] = true;
        return acc;
      },
      {}
    );
  }, [checkedSeriesUIDs, seriesTableDict]);

  const halfCheckedStudyUIDs = useMemo(() => {
    return Object.entries(seriesTableDict).reduce(
      (acc, [studyUID, seriesList]) => {
        if (
          !seriesList.every(
            (series) => checkedSeriesUIDs[series.SeriesInstanceUID]
          ) &&
          seriesList.some(
            (series) => checkedSeriesUIDs[series.SeriesInstanceUID]
          )
        )
          acc[studyUID] = true;
        return acc;
      },
      {}
    );
  }, [checkedSeriesUIDs, seriesTableDict]);

  const handleStudyCheck = (study) => {
    if (checkedStudyUIDs[study.StudyInstanceUID]) {
      setCheckedSeriesUIDs((s) => {
        seriesTableDict[study.StudyInstanceUID].forEach((series) => {
          if (s[series.SeriesInstanceUID]) delete s[series.SeriesInstanceUID];
        });
        return { ...s };
      });
    } else {
      setCheckedSeriesUIDs((s) => {
        seriesTableDict[study.StudyInstanceUID].forEach((series) => {
          if (!s[series.SeriesInstanceUID]) s[series.SeriesInstanceUID] = true;
        });
        return { ...s };
      });
    }
  };

  const handleStudyClick = (study) => {
    setSelectedStudyUID(study.StudyInstanceUID);
  };

  const handleCheckAll = () => {
    if (Object.keys(checkedStudyUIDs).length === studyTableList.length) {
      setCheckedSeriesUIDs({});
    } else {
      setCheckedSeriesUIDs(
        Object.values(seriesTableDict).reduce((acc, seriesList) => {
          seriesList.forEach((series) => {
            acc[series.SeriesInstanceUID] = true;
          });
          return acc;
        }, {})
      );
    }
  };

  const handleSeriesClick = (series) => {
    let _checkedSeriesUIDs = { ...checkedSeriesUIDs };
    if (_checkedSeriesUIDs[series.SeriesInstanceUID]) {
      delete _checkedSeriesUIDs[series.SeriesInstanceUID];
    } else {
      _checkedSeriesUIDs[series.SeriesInstanceUID] = true;
    }
    setCheckedSeriesUIDs(_checkedSeriesUIDs);
  };

  const handleDownload = async () => {
    if (isDemo) return alert("Not allowed in demo mode.");

    if (Object.keys(checkedSeriesUIDs).length === 0) {
      console.log("No series to download");
      return;
    }

    setIsDownloading(true);

    try {
      const client = new api.DICOMwebClient({
        url: `${import.meta.env.VITE_API_BASE_URL}/dicomWeb/${dataSourceId}`,
        singlepart: true,
        headers: {
          Authorization: `Bearer ${
            accessToken ? accessToken : auth.user?.access_token
          }`,
        },
      });

      const targetStudyUIDs = Object.keys({
        ...checkedStudyUIDs,
        ...halfCheckedStudyUIDs,
      });

      // Study별로 처리
      for (const targetStudyUID of targetStudyUIDs) {
        const targetSeries = seriesTableDict[targetStudyUID].filter(
          (series) => checkedSeriesUIDs[series.SeriesInstanceUID]
        );

        if (targetSeries.length === 0) continue;

        // 각 Study별로 새로운 ZIP 생성
        const masterZip = new JSZip();
        const folderNameTracker = new Map<string, number>();

        // 파일명 정리
        const studyDescription =
          targetSeries[0].StudyDescription || "Unknown_Study";

        // StreamSaver 설정
        const filename = `${studyDescription}.zip`;
        const fileStream = streamSaver.createWriteStream(filename);
        const writer = fileStream.getWriter();

        // 진행 상황 추적을 위한 변수
        let totalFiles = 0;
        let processedFiles = 0;

        // Study 내의 Series 처리
        for (const series of targetSeries) {
          const {
            SeriesDescription,
            SeriesNumber,
            StudyInstanceUID,
            SeriesInstanceUID,
          } = series;

          // 기본 폴더명 생성
          const baseSeriesFolderName = `${SeriesNumber}_${SeriesDescription}`;

          // 폴더명 중복 체크 및 새 이름 생성
          if (!folderNameTracker.has(baseSeriesFolderName)) {
            folderNameTracker.set(baseSeriesFolderName, 0);
          } else {
            const count = folderNameTracker.get(baseSeriesFolderName)! + 1;
            folderNameTracker.set(baseSeriesFolderName, count);
          }

          // 최종 폴더명 결정
          const seriesFolderName =
            folderNameTracker.get(baseSeriesFolderName) === 0
              ? baseSeriesFolderName
              : `${baseSeriesFolderName}_${folderNameTracker.get(
                  baseSeriesFolderName
                )}`;

          const seriesFolder = masterZip.folder(seriesFolderName);

          try {
            const dicomList = await client.retrieveSeries({
              studyInstanceUID: StudyInstanceUID,
              seriesInstanceUID: SeriesInstanceUID,
              progressCallback: null,
            });

            for (const dicom of dicomList) {
              let dataset = dcmjs.data.DicomMessage.readFile(dicom);
              dataset = DicomMetaDictionary.naturalizeDataset(dataset.dict);
              seriesFolder.file(`${dataset.SOPInstanceUID}.dcm`, dicom);
              processedFiles++;
            }
          } catch (error) {
            console.error(
              `Error retrieving DICOM files for series ${SeriesInstanceUID}:`,
              error
            );
          }
        }

        const zipBlob = await masterZip.generateAsync({
          type: "blob",
          compression: "DEFLATE",
          streamFiles: true,
        });

        const readableStream = zipBlob.stream();
        const reader = readableStream.getReader();

        // 스트림 처리
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              writer.close();
              break;
            }
            await writer.write(value);
          }
        } catch (error) {
          console.error(
            `Error processing stream for study ${studyDescription}:`,
            error
          );
          throw error;
        }
      }

      messageAPI.open({
        type: "success",
        content: "Downloads completed successfully.",
        duration: 10,
      });

      handleClose();
    } catch (error) {
      console.error("Error occurred during the download process:", error);
      messageAPI.open({
        type: "error",
        content: "Download request have failed.",
        duration: 10,
      });
      handleClose();
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDeleteSelectedStudies = async () => {
    if (isDemo) return alert("Not allowed in demo mode.");

    try {
      const targetSeriesList = Object.keys(checkedSeriesUIDs).reduce(
        (acc, seriesUID) => {
          Object.values(seriesTableDict).forEach((seriesList) => {
            const series = seriesList.find(
              (series) => series.SeriesInstanceUID === seriesUID
            );
            if (series) {
              acc.push(series);
              return acc;
            }
          });
          return acc;
        },
        []
      );

      const deletePromises = targetSeriesList.map((series) => {
        return apiClient.delete(
          `/dicomWeb/${dataSourceId}/studies/${series.StudyInstanceUID}/series/${series.SeriesInstanceUID}`
        );
      });

      await Promise.all(deletePromises);

      targetSeriesList.forEach((series) => {
        queryClient.invalidateQueries({
          queryKey: ["metaData", series.StudyInstanceUID, dataSourceId],
        });
        queryClient.invalidateQueries({
          queryKey: ["series", dataSourceId],
        });
        queryClient.invalidateQueries({
          queryKey: ["studies", dataSourceId],
        });
      });

      messageAPI.open({
        type: "success",
        content: "Deletion requested successfully.",
        duration: 10,
      });
      handleClose();
    } catch (error) {
      console.error("Error occurred during deletion:", error);
      messageAPI.open({
        type: "error",
        content: "Deletion request has failed.",
        duration: 10,
      });
      handleClose();
    }
  };

  const handleSeriesCheckAll = (studyInstanceUID) => {
    let _checkedSeriesUIDs = { ...checkedSeriesUIDs };
    if (checkedStudyUIDs[studyInstanceUID]) {
      seriesTableDict[studyInstanceUID].forEach((series) => {
        if (_checkedSeriesUIDs[series.SeriesInstanceUID]) {
          delete _checkedSeriesUIDs[series.SeriesInstanceUID];
        } else {
          _checkedSeriesUIDs[series.SeriesInstanceUID] = true;
        }
      });
    } else {
      seriesTableDict[studyInstanceUID].forEach((series) => {
        _checkedSeriesUIDs[series.SeriesInstanceUID] = true;
      });
    }
    setCheckedSeriesUIDs(_checkedSeriesUIDs);
  };

  const handleTransactionClick = () => {
    setShowTransactionModal(true);
  };

  const handleCloseTransactionModal = () => {
    setShowTransactionModal(false);
    setSelectedAiSolution(null);
  };

  const handleAiSolutionChange = (solution) => {
    if (selectedAiSolution?.id === solution.id) {
      setSelectedAiSolution(null);
    } else {
      setSelectedAiSolution(solution);
    }
  };

  const SeriesList = ({
    studyInstanceUID,
    seriesThumbnailInstanceUIDs,
    setSeriesThumbnailInstanceUIDs,
  }) => {
    const { data: metaData } = useMetaData(studyInstanceUID);

    useEffect(() => {
      if (!metaData) return;
      const df = worklistService.jsonToDataFrame(metaData.data);
      const groupBySeries = df.groupby(["SeriesInstanceUID"]);
      let seriesUIDs = Object.keys(groupBySeries.colDict);
      const _seriesThumbnailInstanceUIDs = {};
      seriesUIDs.forEach((uid) => {
        const thisSeries = groupBySeries.getGroup([uid]);
        const sample =
          thisSeries.$data[Math.floor(thisSeries.$data.length / 2)][3];
        if (seriesThumbnailInstanceUIDs[sample.SeriesInstanceUID]) return;
        _seriesThumbnailInstanceUIDs[sample.SeriesInstanceUID] =
          sample.SOPInstanceUID;
      });
      if (Object.keys(_seriesThumbnailInstanceUIDs).length > 0) {
        setSeriesThumbnailInstanceUIDs((prev) => ({
          ...prev,
          ..._seriesThumbnailInstanceUIDs,
        }));
      }
    }, [metaData]);

    return (
      <>
        {seriesTableDict[studyInstanceUID]?.map((series) => (
          <SeriesListItem
            key={series.SeriesInstanceUID}
            onClick={() => handleSeriesClick(series)}
          >
            <ContentWrapper>
              <CheckboxContainer>
                <input
                  type="checkbox"
                  readOnly={true}
                  checked={checkedSeriesUIDs[series.SeriesInstanceUID]}
                />
              </CheckboxContainer>
              <ThumbnailImage
                studyUID={series.StudyInstanceUID}
                seriesUID={series.SeriesInstanceUID}
                instanceUID={
                  seriesThumbnailInstanceUIDs[series.SeriesInstanceUID]
                }
                instance={series}
              />
              <SeriesInfo>
                <SeriesDescription>
                  {series.SeriesDescription}
                </SeriesDescription>
                <InfoText>
                  Series: {series.SeriesNumber} • UID:{" "}
                  {series.SeriesInstanceUID}
                </InfoText>
              </SeriesInfo>
            </ContentWrapper>
          </SeriesListItem>
        ))}
      </>
    );
  };

  const ThumbnailImage = ({ studyUID, seriesUID, instanceUID, instance }) => {
    const { data: rendered } = useRendered(
      studyUID,
      seriesUID,
      instanceUID,
      instance
    );

    if (!["CT", "PT", "MR", "CR", "DX", "MG"].includes(instance.Modality)) {
      return <EmptyThumbnail />;
    }

    if (!rendered)
      return (
        <PreviewContainer>
          <SkeletonThumbnail />
        </PreviewContainer>
      );
    return (
      <PreviewContainer>
        <SeriesImg src={rendered} alt={seriesUID} />
      </PreviewContainer>
    );
  };

  return (
    <Modal
      title="Data Manager"
      headerRight={
        <>
          <TransactionButton onClick={handleTransactionClick}>
            <img src={headCircuit} alt="headCircuit" />
            AI
          </TransactionButton>
          <DownloadButton onClick={handleDownload} disabled={isDownloading}>
            {isDownloading ? <SyncOutlined spin /> : <DownloadIcon />}
            Download
          </DownloadButton>
          <DeleteButton onClick={handleDeleteSelectedStudies}>
            <TrashIcon />
            Delete
          </DeleteButton>
        </>
      }
      handleClose={handleClose}
    >
      {isSeriesLoading && (
        <LoadingOverlay>
          <LoadingSpinner />
        </LoadingOverlay>
      )}
      <WorkListManagerContent>
        <Content>
          <FilterContainer>{/* <DownloadSearchFilter /> */}</FilterContainer>
          <GridContainer>
            <GridItem>
              <GridTitleContainer>
                <GridTitle>
                  Study List
                  <SelectedCount>
                    {Object.keys(checkedStudyUIDs).length +
                      Object.keys(halfCheckedStudyUIDs).length}
                    {" / "}
                    {studyTableList.length} studies
                  </SelectedCount>
                </GridTitle>
                <TitleRightSection>
                  <CheckboxLabel>
                    <input
                      type="checkbox"
                      checked={
                        Object.keys(checkedStudyUIDs).length ===
                        studyTableList.length
                      } // 두 가지 상태를 동시에 사용
                      onChange={handleCheckAll}
                    />
                    All
                  </CheckboxLabel>
                </TitleRightSection>
              </GridTitleContainer>
              <GridContent>
                {studyTableList.map((study) => {
                  const isChecked = checkedStudyUIDs[study.StudyInstanceUID];
                  const isHalfChecked =
                    halfCheckedStudyUIDs[study.StudyInstanceUID];
                  const isClicked = selectedStudyUID === study.StudyInstanceUID; // 클릭한 스터디인지 확인

                  return (
                    <StudyListItem
                      key={study.StudyInstanceUID}
                      $isActive={isChecked}
                      $isClicked={isClicked} // 클릭한 스터디 상태 전달
                      onClick={() => handleStudyClick(study)}
                    >
                      <ContentWrapper>
                        <CheckboxContainer>
                          {/* <input
                            type="checkbox"
                            checked={isActive}
                            onChange={() => handleStudyCheck(study)}
                          /> */}
                          <Checkbox
                            indeterminate={isHalfChecked}
                            checked={isChecked}
                            onChange={() => handleStudyCheck(study)}
                          />
                        </CheckboxContainer>
                        <SeriesInfo>
                          <SeriesCell>
                            <SeriesDescription>
                              {study.StudyDescription}
                            </SeriesDescription>
                            <InfoText>
                              <div className="patientInfo">
                                {study.PatientName} • {study.PatientID} •{" "}
                                {renderGenderIcon(study.PatientSex)}
                              </div>
                              <div className="studyInfo">
                                {study.AccessionNumber || "Unknown"} •{" "}
                                {study.StudyDate}
                              </div>
                            </InfoText>
                          </SeriesCell>
                        </SeriesInfo>
                      </ContentWrapper>
                    </StudyListItem>
                  );
                })}
              </GridContent>
            </GridItem>
            <GridItem>
              <GridTitleContainer>
                <GridTitle>
                  Series List
                  <SelectedCount>
                    {
                      seriesTableDict[selectedStudyUID]?.filter(
                        (series) => checkedSeriesUIDs[series.SeriesInstanceUID]
                      ).length
                    }
                    {" / "}
                    {seriesTableDict[selectedStudyUID]?.length} series
                  </SelectedCount>
                </GridTitle>
                <TitleRightSection>
                  <CheckboxLabel>
                    <input
                      type="checkbox"
                      checked={checkedStudyUIDs[selectedStudyUID]}
                      onChange={() => handleSeriesCheckAll(selectedStudyUID)}
                    />
                    All
                  </CheckboxLabel>
                </TitleRightSection>
              </GridTitleContainer>
              <GridContent>
                <SeriesList
                  key={selectedStudyUID}
                  studyInstanceUID={selectedStudyUID}
                  seriesThumbnailInstanceUIDs={seriesThumbnailInstanceUIDs}
                  setSeriesThumbnailInstanceUIDs={
                    setSeriesThumbnailInstanceUIDs
                  }
                />
              </GridContent>
            </GridItem>
          </GridContainer>
        </Content>
      </WorkListManagerContent>

      {showTransactionModal && (
        <BulkTransactionModal
          selectedAiSolution={selectedAiSolution}
          handleAiSolutionChange={handleAiSolutionChange}
          handleClose={handleCloseTransactionModal}
          checkedSeriesUIDs={checkedSeriesUIDs}
          seriesTableDict={seriesTableDict}
          solutionConfigs={solutionConfigs}
          dataSourceId={dataSourceId}
          isDemo={isDemo}
          messageAPI={messageAPI}
          apiClient={apiClient}
          queryClient={queryClient}
        />
      )}
    </Modal>
  );
};

const WorkListManagerContent = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background-color: #1a2535;
  overflow: hidden;
`;

const Content = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #2c3340;
  overflow: hidden;
`;

const FilterContainer = styled.div`
  display: flex;
  gap: 12px;
  padding: 8px;
  background-color: #2c3340;
  border-radius: 8px;
  margin: 8px 16px;
  flex-shrink: 0;

  > div {
    height: 30px;
    display: flex;
    align-items: center;
  }
`;

const GridContainer = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  padding: 0 16px 12px;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  height: calc(100% - 62px);
`;

const GridItem = styled.div`
  background-color: #2c3340;
  border-radius: 8px;
  padding: 5px 10px;
  padding-right: 10px;
  overflow: hidden;
  border: 1px solid #404040;
  display: flex;
  flex-direction: column;
  height: calc(100% - 2px);

  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-track {
    background: #1a1a1a;
    border-radius: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: #4a4a4a;
    border-radius: 4px;

    &:hover {
      background: #555555;
    }
  }
`;

const GridTitleContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
  padding-bottom: 4px;
  border-bottom: 1px solid #404040;
`;

const GridTitle = styled.div`
  color: #ffffff;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const SelectedCount = styled.span`
  color: #acafb8;
  font-size: 12px;
  font-weight: normal;
`;

const GridContent = styled.div`
  flex: 1;
  overflow-y: auto;
  min-height: 0;
  scroll-behavior: smooth;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  padding-bottom: 2px;
  margin-right: 2px;
  height: calc(100% - 32px);

  @media (hover: hover) and (pointer: fine) {
    &::-webkit-scrollbar {
      width: 8px;
    }

    &::-webkit-scrollbar-track {
      background: #1a1a1a;
      border-radius: 4px;
      margin: 4px 0;
    }

    &::-webkit-scrollbar-thumb {
      background: #4a4a4a;
      border-radius: 4px;
      border: 2px solid transparent;
      background-clip: padding-box;
      transition: background-color 0.2s;

      &:hover {
        background: #555555;
        border: 2px solid transparent;
        background-clip: padding-box;
      }
    }
  }

  scrollbar-width: thin;
  scrollbar-color: #4a4a4a #1a1a1a;

  will-change: scroll-position;
  -webkit-overflow-scrolling: touch;

  transform: translateZ(0);
  backface-visibility: hidden;
  perspective: 1000px;
`;

const StudyListItem = styled.div<{ $isActive?: boolean; $isClicked?: boolean }>`
  padding: 5px 10px;
  margin-bottom: 3px;
  background-color: ${({ $isActive, $isClicked }) =>
    $isClicked
      ? "#171d25" // 클릭한 스터디 색상 (기존 테이블 컨셉에 맞는 색상으로 변경)
      : $isActive
      ? "#00384c"
      : "#4d5769"};
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  color: ${({ $isActive }) =>
    $isActive ? "#ffffff" : "#ffffff"}; // 텍스트 색상
  cursor: pointer;
  transition: background-color 0.2s;

  &:last-child {
    margin-bottom: 0;
  }

  &:hover {
    background-color: ${({ $isActive, $isClicked }) =>
      $isClicked
        ? "#171d25" // 클릭한 스터디 hover 색상 (기존 테이블 컨셉에 맞는 색상으로 변경)
        : $isActive
        ? "#00384c"
        : "#1a2535"};
  }
`;

const SeriesListItem = styled.div`
  padding: 5px 10px;
  margin-bottom: 3px;
  background-color: #4d5769;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  color: #ffffff;
  cursor: pointer;
  transition: background-color 0.2s;

  &:last-child {
    margin-bottom: 0;
  }

  &:hover {
    background-color: #404040;
  }
`;

const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #ffffff;
  font-size: 12px;
  cursor: pointer;

  input {
    cursor: pointer;
  }
`;

const CheckboxContainer = styled.div`
  display: flex;
  align-items: center;
  padding: 4px;

  input {
    cursor: pointer;
  }
`;

const SubmitButtonBox = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  background-color: #2a2a2a;
  margin: 16px;
  gap: 20px;
  padding: 16px;
  border-radius: 4px;
`;

const Button = styled.button`
  height: 32px;
  padding: 0 16px;
  color: #ffffff;
  font-size: 13px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: background-color 0.2s;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const CancelButton = styled(Button)`
  background-color: #2c2c2c;

  &:hover:not(:disabled) {
    background-color: #3a3a3a;
  }
`;

const ConfirmButton = styled(Button)`
  background-color: #005f8c;

  &:hover:not(:disabled) {
    background-color: #171d25;
  }
`;

const TitleRightSection = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding-right: 16px;
`;

// const DownloadButton = styled.button`
//   display: flex;
//   align-items: center;
//   justify-content: center;
//   width: 28px;
//   height: 28px;
//   border: none;
//   border-radius: 4px;
//   background-color: transparent;
//   color: #0071a8;
//   cursor: pointer;
//   transition: background-color 0.2s;

//   &:hover {
//     background-color: rgba(0, 113, 168, 0.1);
//   }

//   &:active {
//     background-color: rgba(0, 113, 168, 0.2);
//   }

//   img {
//     width: 16px;
//     height: 16px;
//   }
// `;

const ContentWrapper = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
  min-width: 0;
  padding: 4px 0;
`;

const PreviewContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const NoImagePlaceholder = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 4px;
  background: #1a2535;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #acafb8;
  font-size: 11px;
  border: solid 1px rgba(255, 255, 255, 0.1);
`;

const SeriesInfo = styled.div`
  flex: 1;
  min-width: 0;
  padding: 0 12px;
  overflow: hidden;
`;

const SeriesDescription = styled.div`
  font-family: Pretendard;
  font-size: 12px;
  font-weight: 500;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 2px;
`;

const SeriesCell = styled.div`
  flex: 1;
  min-width: 0;
  overflow: hidden;
`;

const InfoText = styled.div`
  color: #acafb8;
  font-size: 10px;

  .patientInfo,
  .studyInfo {
    display: flex;
    align-items: center;
    gap: 5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .patientSex {
    width: 12px;
    height: 12px;
  }
`;

const SeriesImg = styled.img`
  width: 50px;
  height: 50px;
  border-radius: 4px;
  background-color: #000000;
  border: solid 1px rgba(255, 255, 255, 0.5);
  object-fit: cover;
`;

const LoadingOverlay = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  position: absolute;
  top: 0;
  left: 0;
  z-index: 10;
`;

const LoadingSpinner = styled.div`
  border: 4px solid #f3f3f3;
  border-top: 4px solid #555555;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;

  @keyframes spin {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
`;

const SkeletonThumbnail = styled(Skeleton)`
  width: 50px;
  height: 50px;
  border-radius: 4px;
  background: linear-gradient(90deg, #2c2c2c 25%, #3a3a3a 50%, #2c2c2c 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;

  @keyframes shimmer {
    0% {
      background-position: 200% 0;
    }
    100% {
      background-position: -200% 0;
    }
  }
`;

const EmptyThumbnail = styled.div`
  width: 50px;
  height: 50px;
  background-color: #2c2c2c;
  border-radius: 4px;
`;

const DownloadButton = styled.button`
  background-color: #0081af;
  color: white;
  border: none;
  border-radius: 2px;
  padding: 6px 10px; // 버튼 크기를 줄였습니다.
  font-size: 12px; // 폰트 크기를 줄였습니다.
  cursor: pointer;
  transition: background-color 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;

  &:hover {
    opacity: 0.7;
  }
`;

const DeleteButton = styled.button`
  background-color: #3f4859;
  color: white;
  border: none;
  border-radius: 2px;
  padding: 6px 10px; // 버튼 크기를 줄였습니다.
  font-size: 12px; // 폰트 크기를 줄였습니다.
  cursor: pointer;
  transition: background-color 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;

  &:hover {
    opacity: 0.7;
  }
`;

const TransactionButton = styled.button`
  background-color: #0081af;
  color: white;
  border: none;
  border-radius: 2px;
  padding: 6px 10px; // 버튼 크기를 줄였습니다.
  font-size: 12px; // 폰트 크기를 줄였습니다.
  cursor: pointer;
  transition: background-color 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;

  &:hover {
    opacity: 0.7;
  }
`;

export default BulkHandlerModal;
