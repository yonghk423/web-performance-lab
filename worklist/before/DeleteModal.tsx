import useApiClient from "@/api/ApiContainer";
import Modal from "@/component/Modal";
import useStore from "@/store/store";
import processing from "@/assets/processing.png";
import { useEffect, useState, useMemo } from "react";
import { useDataSourceId } from "@/hooks";
import styled from "styled-components";
import { useQueryClient } from "@tanstack/react-query";
import { useRendered, useSeries } from "@/react-query-hook";
import { Skeleton } from "@radix-ui/themes";
import { useMetaData } from "@/react-query-hook/useMetaData";
import WorklistService from "@/features/Worklist/services/WorklistService";
import dcmjs from "dcmjs";
const { DicomMetaDictionary } = dcmjs.data;

const DeleteModal = ({ studyInstanceUID, handleClose }) => {
  const {
    messageAPI,
    isDemo,
    setIsBulkHandlerModalOpen,
    selectedSeriesIndex,
    setSelectedSeriesIndex,
    setSelectedStudyIndex,
    seriesThumbnailInstanceUIDs,
    setSeriesThumbnailInstanceUIDs,
    mergeStudyMetaDataFrame,
  } = useStore();
  const [selectedSeriesList, setSelectedSeriesList] = useState([]);
  const apiClient = useApiClient();
  let { dataSourceId } = useDataSourceId();
  if (isDemo) dataSourceId = "demo";
  const [requestPending, setRequestPending] = useState(false);
  const queryClient = useQueryClient(); // 추가
  const { data: series } = useSeries();
  const { data: metaData, isFetching: isMetaDataFetching } =
    useMetaData(studyInstanceUID);

  // store 의 seriesTableDict 는 output 이 숨겨진 형태이므로
  // 모든 데이터를 담은 버전으로 재생성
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

  const selectedSeriesUID = useMemo(() => {
    return seriesTableDict[studyInstanceUID]?.[selectedSeriesIndex]
      ?.SeriesInstanceUID;
  }, [seriesTableDict, studyInstanceUID, selectedSeriesIndex]);

  const worklistService = useMemo(() => new WorklistService(), []);

  const onSubmitTransaction = async (
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();

    if (isDemo) return alert("Not allowed in demo mode.");

    try {
      setRequestPending(true);

      const deletePromises = selectedSeriesList.map((uid) => {
        const series = seriesTableDict[studyInstanceUID].filter(
          (s) => s.SeriesInstanceUID == uid
        )[0];
        return apiClient.delete(
          `/dicomWeb/${dataSourceId}/studies/${series.StudyInstanceUID}/series/${series.SeriesInstanceUID}`
        );
      });

      await Promise.all(deletePromises);

      await queryClient.invalidateQueries({
        queryKey: ["metaData", studyInstanceUID, dataSourceId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["studies", dataSourceId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["series", dataSourceId],
      });

      messageAPI.open({
        type: "success",
        content: "Deletion requested successfully.",
        duration: 10,
      });
      handleClose();

      // 전부 삭제된 경우 study, series index 초기화
      if (
        seriesTableDict[studyInstanceUID]?.length === selectedSeriesList.length
      ) {
        setSelectedStudyIndex(null);
        setSelectedSeriesIndex(null);
      } else if (selectedSeriesList.find((s) => s === selectedSeriesUID)) {
        // 현재 선택된 series 가 삭제된 경우 첫번째 series 선택
        setSelectedSeriesIndex(0);
      }
    } catch (error) {
      console.error("Error occursed:", error);
      messageAPI.open({
        type: "error",
        content: "Deletion request have failed.",
        duration: 10,
      });
      handleClose();
    } finally {
      setRequestPending(false);
    }
  };

  // const handlCheckAll = (e) => {
  //   if (
  //     seriesTableDict[studyInstanceUID].length &&
  //     seriesTableDict[studyInstanceUID].length == selectedSeriesList.length
  //   ) {
  //     setSelectedSeriesList([]);
  //   } else {
  //     setSelectedSeriesList(
  //       seriesTableDict[studyInstanceUID].map((s) => s.SeriesInstanceUID)
  //     );
  //   }
  // };

  const handlCheckAll = (e) => {
    const currentSeriesList = seriesTableDict[studyInstanceUID];

    if (!currentSeriesList?.length) {
      return; // 데이터가 없으면 아무것도 하지 않음
    }

    if (currentSeriesList.length === selectedSeriesList.length) {
      setSelectedSeriesList([]);
    } else {
      setSelectedSeriesList(currentSeriesList.map((s) => s.SeriesInstanceUID));
    }
  };

  useEffect(() => {
    // if (isMetaDataFetching) return;
    if (isMetaDataFetching || !metaData?.data) return;
    const df = worklistService.jsonToDataFrame(metaData.data);
    mergeStudyMetaDataFrame(studyInstanceUID, df);
    const groupBySeries = df.groupby(["SeriesInstanceUID"]);
    let seriesUIDs = Object.keys(groupBySeries.colDict);
    seriesUIDs.forEach((uid) => {
      const thisSeries = groupBySeries.getGroup([uid]);
      const sortedSeries = [...thisSeries.$data.map((l) => l[3])].sort(
        (a, b) => a.InstanceNumber - b.InstanceNumber
      );
      const sample = sortedSeries[Math.floor(sortedSeries.length / 2)];
      if (seriesThumbnailInstanceUIDs[sample.SeriesInstanceUID]) return;
      setSeriesThumbnailInstanceUIDs((prev) => ({
        ...prev,
        [sample.SeriesInstanceUID]: sample.SOPInstanceUID,
      }));
    });
  }, [metaData, isMetaDataFetching]);

  const handleOpenBulkDownloadClick = () => {
    setIsBulkHandlerModalOpen(true);
    handleClose();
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
        <SkeletonWrapper>
          <SkeletonThumbnail />
        </SkeletonWrapper>
      );
    return <SeriesImg key={instanceUID} src={rendered} alt={seriesUID} />;
  };

  return (
    <Modal
      title="Select series to delete"
      headerRight={
        <WorkListManagerButton onClick={handleOpenBulkDownloadClick}>
          Bulk Delete
        </WorkListManagerButton>
      }
      handleClose={handleClose}
    >
      <SeriesListTableContainer>
        <SelectInputTitle>
          <label style={{ display: "flex", gap: "10px", cursor: "pointer" }}>
            <input
              type="checkbox"
              onChange={handlCheckAll}
              checked={
                selectedSeriesList?.length ==
                  seriesTableDict[studyInstanceUID]?.length &&
                seriesTableDict[studyInstanceUID]?.length
              }
            />{" "}
            All
          </label>
        </SelectInputTitle>
        <TableContainer>
          <TableBody>
            <TableRow>
              <GridCell colSpan={3}>
                <GridContainer>
                  {seriesTableDict[studyInstanceUID]?.map((el, index) => (
                    <GridItem
                      key={el.SeriesInstanceUID}
                      onClick={() =>
                        setSelectedSeriesList((s) => {
                          if (s.includes(el.SeriesInstanceUID)) {
                            return [
                              ...s.filter((e) => e != el.SeriesInstanceUID),
                            ];
                          }
                          return [...s, el.SeriesInstanceUID];
                        })
                      }
                      $isChecked={selectedSeriesList?.includes(
                        el.SeriesInstanceUID
                      )}
                      // $isLoading={isLoading}
                    >
                      <ContentWrapper>
                        <CheckboxContainer>
                          <CheckboxContainer>
                            <input
                              type="checkbox"
                              checked={selectedSeriesList?.includes(
                                el.SeriesInstanceUID
                              )}
                              onChange={() =>
                                setSelectedSeriesList((s) => {
                                  if (s.includes(el.SeriesInstanceUID)) {
                                    return [
                                      ...s.filter(
                                        (e) => e != el.SeriesInstanceUID
                                      ),
                                    ];
                                  }
                                  return [...s, el.SeriesInstanceUID];
                                })
                              }
                              onClick={(e) => e.stopPropagation()}
                            />
                          </CheckboxContainer>
                        </CheckboxContainer>
                        <PreviewContainer>
                          <ThumbnailImage
                            studyUID={studyInstanceUID}
                            seriesUID={el.SeriesInstanceUID}
                            instanceUID={
                              seriesThumbnailInstanceUIDs[el.SeriesInstanceUID]
                            }
                            instance={el}
                          />
                        </PreviewContainer>
                        <SeriesInfo>
                          <SeriesDescription>
                            <SeriesCell>
                              <SeriesDescription>
                                {el.SeriesDescription}
                              </SeriesDescription>
                              <div className="seriesNumberDateBox">
                                <div className="seriesNumber">
                                  {el.SeriesNumber}
                                </div>
                              </div>
                              <div className="seriesNumberDateBox">
                                <div className="seriesNumber">
                                  UID: {el.SeriesInstanceUID}
                                </div>
                              </div>
                            </SeriesCell>
                          </SeriesDescription>
                        </SeriesInfo>
                      </ContentWrapper>
                    </GridItem>
                  ))}
                </GridContainer>
              </GridCell>
            </TableRow>
          </TableBody>
        </TableContainer>
      </SeriesListTableContainer>
      <SubmitButtonBox>
        <CloseButton onClick={handleClose}>Close</CloseButton>
        <SubmitButton
          disabled={
            selectedSeriesList.length === 0 || requestPending ? true : false
          }
          onClick={onSubmitTransaction}
        >
          {requestPending && <img src={processing} alt="In Progress" />}
          Delete
        </SubmitButton>
      </SubmitButtonBox>
    </Modal>
  );
};

export default DeleteModal;

const SeriesListTableContainer = styled.div`
  background-color: green;
  width: 100%;
  flex-grow: 1; /* 남은 공간을 차지하도록 설정 */
  overflow-y: auto; /* 테이블에 스크롤 추가 */
  background-color: #171d25;
  input {
    cursor: pointer;
  }
`;

const SelectInputTitle = styled.div`
  padding: 10px;
  color: #fff;
  font-size: 13px;
  background-color: #2c3340;
  // border-bottom: solid 1px #171d25;
`;

const TableContainer = styled.table`
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
  table-layout: fixed;
  min-width: 0;
`;

const TableRow = styled.tr`
  background-color: transparent;
`;

const TableBody = styled.tbody``;

const GridCell = styled.td`
  padding: 8px 16px;
  background-color: #4d5769;
  width: 100%;
`;

const GridContainer = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  width: 100%;
  min-width: 0;
  min-height: 140px;
`;

const GridItem = styled.div<{ $isChecked?: boolean; $isLoading?: boolean }>`
  background-color: ${({ $isChecked }) => ($isChecked ? "#00384c" : "#2c3340")};
  border: 1px solid #2c3340;
  border-radius: 4px;
  height: 72px;
  display: flex;
  align-items: center;
  min-width: 0;
  background-color: ${({ $isChecked, $isLoading }) =>
    $isLoading ? "#2c3340" : $isChecked ? "#00384c" : "#2c3340"};
  cursor: ${({ $isLoading }) => ($isLoading ? "default" : "pointer")};
  opacity: ${({ $isLoading }) => ($isLoading ? 0.7 : 1)};
  transition: all 0.3s ease;
  &:hover {
    background-color: ${({ $isChecked }) =>
      $isChecked ? "#00384c" : "#1a2535"};
  }
`;

const ContentWrapper = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
  min-width: 0;
  padding: 12px 0;
`;

const CheckboxContainer = styled.div`
  width: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  flex-shrink: 0;
  opacity: 0; // 초기 상태는 투명
  animation: fadeIn 0.3s ease forwards; // 페이드인 애니메이션 추가

  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
`;

const PreviewContainer = styled.div`
  /* width: 80px; */
  /* border: 1px solid red; */
  display: flex;
  align-items: center;
  justify-content: center; // 추가됨
  /* padding: 0 16px; */
  flex-shrink: 0;
`;

const SeriesImg = styled.img`
  width: 60px; // 36px에서 변경
  height: 60px; // 36px에서 변경
  border-radius: 5px;
  background-color: #000000;
  border: solid 1px rgba(255, 255, 255, 0.5);
  object-fit: cover;
`;

const EmptyThumbnail = styled.div`
  width: 60px;
  height: 60px;
  background-color: #2c2c2c;
  border-radius: 4px;
`;

const SeriesInfo = styled.div`
  flex: 1;
  min-width: 0;
  padding: 0 16px;
  overflow: hidden;
`;

const SeriesDescription = styled.div`
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  // margin-bottom: 8px;
`;
const SeriesCell = styled.div`
  flex: 1;
  min-width: 0;
  overflow: hidden;

  .seriesNumberDateBox {
    display: flex;
    gap: 5px;
    min-width: 0;
    overflow: hidden;

    .seriesNumber,
    .seriesDate {
      color: #acafb8;
      font-size: 10px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
`;

const NoImagePlaceholder = styled.div`
  width: 50px; // 36px에서 변경
  height: 50px; // 36px에서 변경
  border-radius: 5px;
  background: #1a2535;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #acafb8;
  font-size: 12px;
  border: solid 1px rgba(255, 255, 255, 0.1); // 추가됨
`;

const SubmitButtonBox = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  background-color: #2c3340;
  margin-top: 20px;
  gap: 20px;
`;

const SubmitButton = styled.button<{ disabled: boolean }>`
  padding: 0px 20px;
  width: 100px;
  height: 25px;
  color: #fff;
  font-size: 12px;
  /* font-weight: 500; */
  border: none;
  border-radius: 2px;
  cursor: pointer;
  line-height: 25px;
  background-color: red;
  display: flex;
  align-items: center;
  gap: 5px;
  flex-basis: content;

  /* disabled가 true일 때 */
  /* disabled 상태일 때 */
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed; /* 클릭 불가 상태 */
    background-color: #3f4859; /* 배경색은 그대로 유지 */
  }
`;

const CloseButton = styled.button`
  width: 100px;
  height: 25px;
  color: #fff;
  font-size: 12px;
  /* font-weight: 500; */
  border: none;
  border-radius: 2px;
  cursor: pointer;
  line-height: 25px;
  background-color: #3f4859;
`;

const WorkListManagerButton = styled.button`
  background-color: #3f4859; // 더 어두운 색상으로 변경했습니다.
  color: white;
  border: none;
  border-radius: 2px;
  padding: 6px 10px; // 버튼 크기를 줄였습니다.
  font-size: 12px; // 폰트 크기를 줄였습니다.
  cursor: pointer;
  transition: background-color 0.3s;

  &:hover {
    opacity: 0.7;
    // background-color: #002a3a; // 더 어두운 색상으로 변경했습니다.
  }
`;

const SkeletonWrapper = styled.div`
  width: 60px;
  height: 60px;
  display: flex;
  backgroundColor: "black",
  opacity: 0.5,
`;

const SkeletonThumbnail = styled(Skeleton)`
  width: 60px;
  height: 60px;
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
