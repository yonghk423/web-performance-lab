import React, { useState, useEffect } from "react";
import styled from "styled-components";
import Modal from "@/component/Modal";
import DownloadSearchFilter from "./DownloadSearchFilter";
import useStore from "@/store/store";
import { useQueryClient } from "@tanstack/react-query";
import { useDataSourceId } from "@/hooks";
import genderFemale from "@/assets/genderFemale.png";
import genderMale from "@/assets/genderMale.png";
import { Skeleton } from "@radix-ui/themes";
import { useQuery } from "@tanstack/react-query";
import useApiClient from "@/api/ApiContainer";
import dcmjs from "dcmjs";
const { DicomMetaDictionary } = dcmjs.data;
import trash from "@/assets/trash.png";
import download from "@/assets/download.png";

import { api } from "dicomweb-client";
import JSZip from "jszip";
import { useAuth } from "react-oidc-context";

type SeriesType = {
  studyInstanceUID: string;
  seriesInstanceUID: string;
  dataset: {
    SeriesNumber: number;
    SeriesDescription: string;
    SOPInstanceUID: string;
    StudyDescription?: string;
  };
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

const FileManagerModal = ({ handleClose }) => {
  const queryClient = useQueryClient();
  const auth = useAuth();
  const {
    studyList,
    selectedStudyIndex,
    setSelectedStudyIndex,
    isDemo,
    thumbnails,
    addThumbnail,
    accessToken,
    messageAPI,
  } = useStore();

  const [allStudyMetaDataList, setAllStudyMetaDataList] = useState<string[]>(
    []
  );
  const [checkSeriesList, setCheckSeriesList] = useState<{
    [key: string]: SeriesType[];
  }>({});

  const [activeSeriesList, setActiveSeriesList] = useState<SeriesType[]>([]);
  const [isLoading, setIsLoading] = useState(true); // 로딩 상태 추가
  const [isAllChecked, setIsAllChecked] = useState(false); // 모든 체크 상태 관리
  const [clickedStudy, setClickedStudy] = useState<string | null>(null); // 클릭한 스터디 상태 추가

  console.log("checkSeriesList", checkSeriesList);
  console.log("activeSeriesList", activeSeriesList);

  const apiClient = useApiClient();
  let { dataSourceId } = useDataSourceId();
  if (isDemo) dataSourceId = "demo";

  const {
    data: metaData,
    isLoading: isLoadingMetaData,
    error,
  } = useQuery({
    queryKey: ["metaData", dataSourceId],
    queryFn: async () => {
      if (!studyList || studyList.length === 0) return null;
      const metaDataPromises = studyList.map(async (study) => {
        const studyInstanceUID = study.key;
        const res = await apiClient.get(
          `/dicomWeb/${dataSourceId}/studies/${studyInstanceUID}/metadata`
        );
        return res.data;
      });
      return Promise.all(metaDataPromises);
    },
    enabled: !!studyList && studyList.length > 0,
  });

  useEffect(() => {
    if (metaData) {
      const allStudyMetaData = metaData.map((dicomDataArray) => {
        const uniqueKeys = new Set();
        const uniqueDataArray = [];

        dicomDataArray.map((dicomData) => {
          const dataset = DicomMetaDictionary.naturalizeDataset(dicomData);

          const studyInstanceUID = dataset.StudyInstanceUID;
          const studyDescription = dataset.StudyDescription;
          const studyId = dataset.StudyID;
          const seriesInstanceUID = dataset.SeriesInstanceUID;
          const seriesNumber = dataset.SeriesNumber;
          const seriesDescription = dataset.SeriesDescription;
          const sopInstanceUID = dataset.SOPInstanceUID;

          const uniqueKey = `${studyInstanceUID}-${seriesInstanceUID}-${seriesNumber}-${seriesDescription}`;

          if (!uniqueKeys.has(uniqueKey)) {
            uniqueKeys.add(uniqueKey);
            uniqueDataArray.push({
              studyInstanceUID: studyInstanceUID,
              studyDescription: studyDescription,
              studyId: studyId,
              seriesInstanceUID: seriesInstanceUID,
              seriesNumber: seriesNumber,
              seriesDescription: seriesDescription,
              sopInstanceUID: sopInstanceUID,
            });
          }
        });

        return uniqueDataArray;
      });

      setAllStudyMetaDataList(allStudyMetaData);
      setIsLoading(false); // 메타데이터 로딩 완료 시 로딩 상태 변경
    }

    if (error) {
      console.error("Error fetching metadata:", error);
    }
  }, [metaData, error]);

  const fetchThumbnail = async (series) => {
    const uid = series.seriesInstanceUID;
    if (!thumbnails[uid]) {
      const res = await apiClient.get(
        `/dicomWeb/${dataSourceId}/studies/${series.studyInstanceUID}/series/${uid}/instances/${series.sopInstanceUID}/rendered`,
        { responseType: "blob" }
      );
      const myFile = new File([res.data], "imageName");
      const reader = new FileReader();
      reader.onload = (ev) => {
        const previewImage = String(ev.target?.result);
        addThumbnail(uid, previewImage);
      };
      reader.readAsDataURL(myFile);
    }
  };

  useEffect(() => {
    const fetchThumbnails = async () => {
      await Promise.all(activeSeriesList.map(fetchThumbnail));
    };
    fetchThumbnails();
  }, [activeSeriesList]);

  const handleCheckStudyClick = (study) => {
    const studyInstanceUID = study.key;
    const foundSeries = allStudyMetaDataList.flatMap((innerArray) =>
      innerArray.filter((item) => item.studyInstanceUID === studyInstanceUID)
    );

    if (foundSeries.length > 0) {
      setActiveSeriesList(foundSeries);

      setCheckSeriesList((prev) => {
        const studyKey = studyInstanceUID;
        const isSelected = Boolean(prev[studyKey]?.length);

        if (isSelected) {
          const newState = { ...prev };
          delete newState[studyKey];
          return newState;
        } else {
          return {
            ...prev,
            [studyKey]: foundSeries,
          };
        }
      });

      // 전체 선택 상태도 업데이트
      setIsAllChecked(false);
    } else {
      console.log("Series not found in allStudyMetaDataList");
    }
  };

  const handleStudyClick = (study) => {
    const studyInstanceUID = study.key;
    const foundSeries = allStudyMetaDataList.flatMap((innerArray) =>
      innerArray.filter((item) => item.studyInstanceUID === studyInstanceUID)
    );

    setClickedStudy(studyInstanceUID); // 클릭한 스터디 UID 저장

    if (foundSeries.length > 0) {
      setActiveSeriesList(foundSeries); // activeSeriesList만 업데이트
    } else {
      console.log("Series not found in allStudyMetaDataList");
    }
  };

  const handleCheckAll = () => {
    const allChecked = Object.keys(checkSeriesList).length === studyList.length;
    if (allChecked) {
      setCheckSeriesList({}); // 모든 체크 해제
      setIsAllChecked(false); // 모든 체크 해제 시 상태 업데이트
    } else {
      const newCheckSeriesList = {};
      studyList.forEach((study) => {
        const studyInstanceUID = study.key;
        const foundSeries = allStudyMetaDataList.flatMap((innerArray) =>
          innerArray.filter(
            (item) => item.studyInstanceUID === studyInstanceUID
          )
        );
        newCheckSeriesList[studyInstanceUID] = foundSeries;
      });
      setCheckSeriesList(newCheckSeriesList);
      setIsAllChecked(true);
    }
  };

  const handleSeriesClick = (series) => {
    setCheckSeriesList((prev) => {
      const studyKey = series.studyInstanceUID;
      const isSelected = prev[studyKey]?.some(
        (s) => s.seriesInstanceUID === series.seriesInstanceUID
      );

      if (isSelected) {
        const updatedSeries = prev[studyKey].filter(
          (s) => s.seriesInstanceUID !== series.seriesInstanceUID
        );

        if (updatedSeries.length === 0) {
          const { [studyKey]: removed, ...rest } = prev;
          return rest;
        }

        return {
          ...prev,
          [studyKey]: updatedSeries,
        };
      } else {
        return {
          ...prev,
          [studyKey]: [...(prev[studyKey] || []), series],
        };
      }
    });
  };

  const handleDownload = async () => {
    console.time("Total Download Time");

    const groupedSeriesArray = Object.entries(checkSeriesList).reduce(
      (acc, [studyKey, seriesList]) => {
        acc.push(seriesList);
        return acc;
      },
      []
    );

    const client = new api.DICOMwebClient({
      url: `${import.meta.env.VITE_API_BASE_URL}/dicomWeb/${dataSourceId}`,
      singlepart: true,
      headers: {
        Authorization: `Bearer ${
          accessToken ? accessToken : auth.user?.access_token
        }`,
      },
    });

    const zip = new JSZip();
    const folderNameTracker = {};

    if (groupedSeriesArray.length === 0) {
      console.log("No series to download");
      return;
    }

    try {
      for (const studyGroup of groupedSeriesArray) {
        const downloadPromises = studyGroup.map(async (series) => {
          const {
            studyDescription,
            seriesDescription,
            seriesNumber,
            studyInstanceUID,
            seriesInstanceUID,
          } = series;

          const studyFolder = zip.folder(studyDescription);

          const baseFolderName = `${seriesDescription}_${seriesNumber}`;
          let folderName = baseFolderName;

          if (!folderNameTracker[studyDescription]) {
            folderNameTracker[studyDescription] = {};
          }

          const studyTracker = folderNameTracker[studyDescription];

          if (studyTracker[baseFolderName] === undefined) {
            studyTracker[baseFolderName] = 0;
          } else {
            studyTracker[baseFolderName] += 1;
            folderName = `${baseFolderName}_${studyTracker[baseFolderName]}`;
          }

          const seriesFolder = studyFolder.folder(folderName);

          try {
            console.time(`Retrieve Series: ${seriesInstanceUID}`);
            const dicomList = await client.retrieveSeries({
              studyInstanceUID: studyInstanceUID,
              seriesInstanceUID: seriesInstanceUID,
              progressCallback: null,
            });
            console.timeEnd(`Retrieve Series: ${seriesInstanceUID}`);

            console.time(`Process DICOM Files: ${seriesInstanceUID}`);
            await Promise.all(
              dicomList.map(async (dicom, index) => {
                let dataset = dcmjs.data.DicomMessage.readFile(dicom);
                dataset = DicomMetaDictionary.naturalizeDataset(dataset.dict);
                seriesFolder.file(`${dataset.SOPInstanceUID}.dcm`, dicom);
              })
            );
            console.timeEnd(`Process DICOM Files: ${seriesInstanceUID}`);
          } catch (error) {
            console.error(
              `Error retrieving DICOM files for series ${seriesInstanceUID}: ${error.message}`
            );
          }
        });

        await Promise.all(downloadPromises);
      }

      console.time("ZIP Generation");
      const content = await zip.generateAsync({ type: "blob" });
      console.timeEnd("ZIP Generation");

      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = "studyList.zip";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error occurred during the download process:", error);
    }
  };

  const handleDeleteSelectedStudies = async () => {
    if (isDemo) return alert("Not allowed in demo mode.");

    try {
      const deletePromises = Object.keys(checkSeriesList).map(
        async (studyKey) => {
          const seriesListToDelete = checkSeriesList[studyKey];

          const deletePromises = seriesListToDelete.map((series) => {
            return apiClient.delete(
              `/dicomWeb/${dataSourceId}/studies/${series.studyInstanceUID}/series/${series.seriesInstanceUID}`
            );
          });

          await Promise.all(deletePromises);
        }
      );

      await Promise.all(deletePromises);

      await queryClient.invalidateQueries({
        queryKey: ["metaData", dataSourceId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["studies", dataSourceId],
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

  return (
    <Modal title="File Manager" handleClose={handleClose}>
      {isLoading && (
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
                    {Object.keys(checkSeriesList).length || 0}/
                    {studyList.length}
                  </SelectedCount>
                </GridTitle>
                <TitleRightSection>
                  <CheckboxLabel>
                    <input
                      type="checkbox"
                      checked={
                        Object.keys(checkSeriesList).length ===
                          studyList.length || isAllChecked
                      } // 두 가지 상태를 동시에 사용
                      onChange={handleCheckAll}
                    />
                    All
                  </CheckboxLabel>
                  <DownloadButton onClick={handleDownload}>
                    <DownloadIcon />
                  </DownloadButton>
                  <DownloadButton onClick={handleDeleteSelectedStudies}>
                    <TrashIcon />
                  </DownloadButton>
                </TitleRightSection>
              </GridTitleContainer>
              <GridContent>
                {studyList.map((study, index) => {
                  const isActive = checkSeriesList[study.key]?.length > 0;
                  const isClicked = clickedStudy === study.key; // 클릭한 스터디인지 확인

                  return (
                    <StudyListItem
                      key={study.key}
                      $isActive={isActive}
                      $isClicked={isClicked} // 클릭한 스터디 상태 전달
                      onClick={() => handleStudyClick(study)}
                    >
                      <ContentWrapper>
                        <CheckboxContainer>
                          <input
                            type="checkbox"
                            checked={isActive}
                            onChange={() => handleCheckStudyClick(study)}
                          />
                        </CheckboxContainer>
                        <SeriesInfo>
                          <SeriesCell>
                            <SeriesDescription>
                              {study.studyDescription}
                            </SeriesDescription>
                            <InfoText>
                              <div className="patientInfo">
                                {study.patientName} • {study.patientId} •{" "}
                                {renderGenderIcon(study.patientSex)}
                              </div>
                              <div className="studyInfo">
                                {study.accessionNumber || "Unknown"} •{" "}
                                {study.studyDate}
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
                    {checkSeriesList[activeSeriesList[0]?.studyInstanceUID]
                      ?.length || 0}
                    /{activeSeriesList.length}
                  </SelectedCount>
                </GridTitle>
                <TitleRightSection>
                  <CheckboxLabel>
                    <input
                      type="checkbox"
                      checked={
                        activeSeriesList.length > 0 &&
                        activeSeriesList.length ===
                          (checkSeriesList[
                            activeSeriesList[0]?.studyInstanceUID
                          ]?.length || 0)
                      }
                      onChange={() => {
                        const studyKey = activeSeriesList[0]?.studyInstanceUID; // 현재 스터디 UID
                        if (
                          activeSeriesList.length ===
                          (checkSeriesList[studyKey]?.length || 0)
                        ) {
                          setCheckSeriesList((prev) => ({
                            ...prev,
                            [studyKey]: [], // 모든 체크 해제
                          }));
                        } else {
                          setCheckSeriesList((prev) => ({
                            ...prev,
                            [studyKey]: activeSeriesList, // 모든 시리즈 체크
                          }));
                        }
                      }}
                    />
                    All
                  </CheckboxLabel>
                  <DownloadButton onClick={handleDownload}>
                    <DownloadIcon />
                  </DownloadButton>
                  <DownloadButton onClick={handleDeleteSelectedStudies}>
                    <TrashIcon />
                  </DownloadButton>
                </TitleRightSection>
              </GridTitleContainer>
              <GridContent>
                {activeSeriesList.map((series, index) => (
                  <SeriesListItem key={`${series.seriesInstanceUID}-${index}`}>
                    <ContentWrapper>
                      <CheckboxContainer>
                        <input
                          type="checkbox"
                          checked={
                            checkSeriesList[series.studyInstanceUID]?.some(
                              (s) =>
                                s.seriesInstanceUID === series.seriesInstanceUID
                            ) || false
                          }
                          onChange={() => handleSeriesClick(series)}
                        />
                      </CheckboxContainer>
                      <PreviewContainer>
                        {thumbnails[series.seriesInstanceUID] ? (
                          <SeriesImg
                            src={thumbnails[series.seriesInstanceUID]}
                            alt="Series Image"
                          />
                        ) : (
                          <SkeletonThumbnail />
                        )}
                      </PreviewContainer>
                      <SeriesInfo>
                        <SeriesDescription>
                          {series.seriesDescription}
                        </SeriesDescription>
                        <InfoText>
                          Series: {series.seriesNumber} • UID:{" "}
                          {series.seriesInstanceUID}
                        </InfoText>
                      </SeriesInfo>
                    </ContentWrapper>
                  </SeriesListItem>
                ))}
              </GridContent>
            </GridItem>
          </GridContainer>
        </Content>
      </WorkListManagerContent>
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
`;

const DownloadButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 4px;
  background-color: transparent;
  color: #0071a8;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: rgba(0, 113, 168, 0.1);
  }

  &:active {
    background-color: rgba(0, 113, 168, 0.2);
  }

  img {
    width: 16px;
    height: 16px;
  }
`;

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
  width: 40px;
  height: 40px;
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
  width: 40px;
  height: 40px;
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

export default FileManagerModal;
