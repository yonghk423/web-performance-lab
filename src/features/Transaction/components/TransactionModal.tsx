import useApiClient from "@/api/ApiContainer";
import Modal from "@/component/Modal";
import processing from "@/assets/processing.png";
import useStore from "@/store/store";
import { useEffect, useState } from "react";
import { useDataSourceId } from "@/hooks";
import styled from "styled-components";
import NewTransactionAiSolution from "./NewTransactionAiSolution";
import { useQueryClient } from "@tanstack/react-query";
import checkComplete from "@/assets/checkComplete.png";
import UploadService from "@/features/Upload/services/UploadService";
import { Alert } from "antd";
import aiSolutions from "@/assets/aiSolutions.json";

const TransactionModal = ({ studyInstanceUID, handleClose }) => {
  const {
    metaDataFrame,
    thumbnails,
    addThumbnail,
    messageAPI,
    isDemo,
    solutionConfigs,
    setIsBulkHandlerModalOpen,
  } = useStore();
  const [seriesList, setSeriesList] = useState([]);
  const [selectedSeriesList, setSelectedSeriesList] = useState([]);
  const apiClient = useApiClient();
  let { dataSourceId } = useDataSourceId();
  if (isDemo) dataSourceId = "demo";
  const [aiSolution, setAiSolution] = useState(null);
  const [transactionPending, setTransactionPending] = useState(false);
  const queryClient = useQueryClient(); // 추가
  const uploadService = new UploadService();
  const [validationMessages, setValidationMessages] = useState({});

  const handleCheckboxChange = (solution) => {
    if (aiSolution?.id === solution.id) {
      setAiSolution(null); // 이미 선택된 상품을 다시 클릭하면 선택 해제
    } else {
      setAiSolution(solution); // 새로운 상품 선택
    }
  };

  const handleSeriesSelect = (series) => {
    if (aiSolution?.accept_multiple_series === true) {
      setSelectedSeriesList((s) => {
        if (s.includes(series.seriesInstanceUID)) {
          return [...s.filter((e) => e != series.seriesInstanceUID)];
        }
        return [...s, series.seriesInstanceUID];
      });
    } else {
      setSelectedSeriesList((s) => {
        if (s.includes(series.seriesInstanceUID)) {
          return [];
        }
        return [series.seriesInstanceUID];
      });
    }
  };

  const onSubmitTransaction = async (
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();

    if (isDemo) return alert("Not allowed in demo mode.");

    try {
      setTransactionPending(true);
      const input = seriesList
        .filter((s) => selectedSeriesList.includes(s.seriesInstanceUID))
        .map((series) => {
          return {
            level: "Series",
            study_instance_uid: series.studyInstanceUID,
            series_instance_uid: series.seriesInstanceUID,
          };
        });

      const transaction = {
        input,
        data_source_id: dataSourceId, //dev 서버로 테스트 해야 함
        process: [
          {
            app_name: aiSolution.app_name,
          },
        ],
      };
      
      // TODO: 선택할 수 있도록 변경
      if (aiSolution.app_name === "ClariCT.AI" || aiSolution.app_name === "ClariACE") {
        transaction.intermediate_flag = true;
      }

      const config = solutionConfigs[aiSolution.app_name];

      // 디노이징이 기본값이고, 명시적으로 해제하지 않은 경우 CT.AI & 솔루션 2단 구성
      if (
        aiSolution.denoise_on_default &&
        config?.denoise_processing !== false
      ) {
        transaction.process.unshift({ app_name: "ClariCT.AI" });
      }
      // config 에서 flag 삭제
      if (config && "denoise_processing" in config) {
        delete config.denoise_processing;
      }

      // 솔루션 설정이 있는 경우에 한하여 설정 추가
      if (config && Object.keys(config).length > 0) {
        transaction.process[transaction.process.length - 1].config = config;
      }

      await apiClient.post("/transactions", transaction);

      await queryClient.invalidateQueries({
        queryKey: ["metaData", studyInstanceUID, dataSourceId],
      });
      await queryClient.invalidateQueries({ queryKey: ["transaction"] });
      await queryClient.invalidateQueries({
        queryKey: ["studies", dataSourceId],
      });

      messageAPI.open({
        type: "success",
        content: "AI transaction requested successfully.",
        duration: 10,
      });
      handleClose();
    } catch (error) {
      console.error("Error posting transaction:", error);
      messageAPI.open({
        type: "error",
        content: "AI transaction request have failed.",
        duration: 10,
      });
      handleClose();
    } finally {
      setTransactionPending(false);
    }
  };

  useEffect(() => {
    if (!metaDataFrame) return;
    let studyDf = metaDataFrame.query(
      metaDataFrame["StudyInstanceUID"].eq(studyInstanceUID)
    );

    const groupBySeries = studyDf.groupby(["SeriesInstanceUID"]);

    let seriesUIDs = Object.keys(groupBySeries.colDict);
    let _seriesList = [];
    seriesUIDs.forEach((uid) => {
      const thisSeries = groupBySeries.getGroup([uid]);
      const sampleRow =
        thisSeries.$data[Math.floor(thisSeries.$data.length / 2)];
      const colIndex = thisSeries.$columns.reduce(
        (a, v, i) => ({ ...a, [v]: i }),
        {}
      );
      const row = {
        studyInstanceUID: sampleRow[colIndex["StudyInstanceUID"]],
        seriesInstanceUID: sampleRow[colIndex["SeriesInstanceUID"]],
        dataset: sampleRow[colIndex["dataset"]],
      };
      _seriesList.push(row);

      if (!thumbnails[uid]) {
        if (
          !["CT", "PT", "MR", "CR", "DX", "MG"].includes(row.dataset.Modality)
        ) {
          thumbnails[uid] = null;
          return;
        }
        apiClient
          .get(
            `/dicomWeb/${dataSourceId}/studies/${row.studyInstanceUID}/series/${row.seriesInstanceUID}/instances/${row.dataset.SOPInstanceUID}/rendered`,
            { responseType: "blob" }
          )
          .then((res) => {
            const myFile = new File([res.data], "imageName");
            return new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = (ev) => {
                const previewImage = String(ev.target?.result);
                addThumbnail(uid, previewImage);
              };
              reader.readAsDataURL(myFile);
            });
          });
      }
    });
    _seriesList.sort(
      (a, b) => Number(a.dataset.SeriesNumber) - Number(b.dataset.SeriesNumber)
    );
    setSeriesList(_seriesList);
  }, [metaDataFrame]);

  useEffect(() => {
    if (!aiSolution || !selectedSeriesList.length) {
      setValidationMessages({});
      return;
    }

    let updatedMessages: Record<string, string> = {};

    selectedSeriesList.forEach((seriesId) => {
      const seriesItem = seriesList.find(
        (s) => s.seriesInstanceUID === seriesId
      );
      if (!seriesItem) return;

      const isValid = uploadService.validateJSONLogic(
        seriesItem.dataset,
        aiSolution.app_name
      );
      if (!isValid) {
        updatedMessages[
          seriesId
        ] = `Please make sure if this data is valid input for ${aiSolution.app_name}.`;
      }
    });

    setValidationMessages(updatedMessages);
  }, [aiSolution, selectedSeriesList]);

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

  const handleOpenBulkTransactionClick = () => {
    setIsBulkHandlerModalOpen(true);
    handleClose();
  };

  return (
    <Modal
      title="New AI Transaction"
      handleClose={handleClose}
      headerRight={
        <WorkListManagerButton onClick={handleOpenBulkTransactionClick}>
          Bulk Transaction
        </WorkListManagerButton>
      }
    >
      <AiSelectionContainer>
        <SelectAiTitle $disabled={!aiSolution}>
          <img src={checkComplete} alt="Completed" />
          Step 1 : Select AI Application
        </SelectAiTitle>
        <NewTransactionAiSolution
          aiSolution={aiSolution}
          handleCheckboxChange={handleCheckboxChange}
        />
      </AiSelectionContainer>
      <SeriesListTableContainer>
        <SelectInputTitle $disabled={!selectedSeriesList.length}>
          <img src={checkComplete} alt="Completed" />
          Step 2 : Select Input
        </SelectInputTitle>
        <AISolutionRequirements aiSolution={aiSolution} />
        <TableContainer>
          <TableBody>
            <TableRow>
              <GridCell colSpan={3}>
                <GridContainer>
                  {seriesList?.map((el, index) => (
                    <GridItem
                      key={el.seriesInstanceUID}
                      onClick={(e) => handleSeriesSelect(el)}
                      $isChecked={selectedSeriesList?.includes(
                        el.seriesInstanceUID
                      )}
                      // $isLoading={isLoading}
                    >
                      <ContentWrapper>
                        <CheckboxContainer>
                          <CheckboxContainer>
                            <input
                              type="checkbox"
                              checked={selectedSeriesList?.includes(
                                el.seriesInstanceUID
                              )}
                              onChange={(e) => handleSeriesSelect(el)}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </CheckboxContainer>
                        </CheckboxContainer>
                        <PreviewContainer>
                          {thumbnails[el.seriesInstanceUID] ? (
                            <SeriesImg
                              src={thumbnails[el.seriesInstanceUID]}
                              alt="Series Image"
                            />
                          ) : (
                            <NoImagePlaceholder>No Image</NoImagePlaceholder>
                          )}
                        </PreviewContainer>
                        <SeriesInfo>
                          <SeriesDescription>
                            <SeriesCell>
                              <SeriesDescription>
                                {el.dataset.SeriesDescription}
                              </SeriesDescription>
                              <div className="seriesNumberDateBox">
                                <div className="seriesNumber">
                                  {el.dataset.SeriesNumber}
                                </div>
                              </div>
                              <div className="seriesNumberDateBox">
                                <div className="seriesNumber">
                                  UID: {el.seriesInstanceUID}
                                </div>
                              </div>
                            </SeriesCell>
                          </SeriesDescription>
                          {validationMessages[el.seriesInstanceUID] && (
                            <div
                              style={{
                                color: "orange",
                                fontSize: "12px",
                                marginTop: "4px",
                              }}
                            >
                              {validationMessages[el.seriesInstanceUID]}
                            </div>
                          )}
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
            !aiSolution || selectedSeriesList.length === 0 || transactionPending
              ? true
              : false
          }
          // onClick={() => alert("This action is not allowed on demo dataset.")}
          onClick={onSubmitTransaction}
        >
          {transactionPending && <img src={processing} alt="In Progress" />}
          Submit
        </SubmitButton>
      </SubmitButtonBox>
    </Modal>
  );
};

export default TransactionModal;

const SeriesListTableContainer = styled.div`
  background-color: green;
  width: 100%;
  flex-grow: 1; /* 남은 공간을 차지하도록 설정 */
  overflow-y: auto; /* 테이블에 스크롤 추가 */
  background-color: #171d25;
`;

const SelectInputTitle = styled.div<{ $disabled: boolean }>`
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 10px;
  color: #fff;
  font-size: 13px;
  background-color: #2c3340;
  // border-bottom: solid 1px #171d25;
  img {
    filter: ${({ $disabled }) => ($disabled ? "grayscale(1)" : "grayscale(0)")};
  }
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
  width: 50px; // 36px에서 변경
  height: 50px; // 36px에서 변경
  border-radius: 5px;
  background-color: #000000;
  border: solid 1px rgba(255, 255, 255, 0.5);
  object-fit: cover;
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

const AiSelectionContainer = styled.div``;

const SelectAiTitle = styled.div<{ $disabled: boolean }>`
  display: flex;
  align-items: center;
  gap: 5px;
  color: #fff;
  padding: 10px;
  font-size: 13px;

  img {
    filter: ${({ $disabled }) => ($disabled ? "grayscale(1)" : "grayscale(0)")};
  }
  /* border: 1px solid red; */
  // box-shadow: 2px 2px 10px rgba(0, 0, 0, 0.3); // 음영 처리 추가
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
  background-color: #0081af;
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
