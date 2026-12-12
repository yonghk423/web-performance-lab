import React, { useState } from "react";
import styled from "styled-components";
import { useQueryClient } from "@tanstack/react-query";
import NewTransactionAiSolution from "@/features/Transaction/components/NewTransactionAiSolution";

interface BulkTransactionModalProps {
  selectedAiSolution: any;
  handleAiSolutionChange: (solution: any) => void;
  handleClose: () => void;
  checkedSeriesUIDs: Record<string, boolean>;
  seriesTableDict: Record<string, any[]>;
  solutionConfigs: Record<string, any>;
  dataSourceId: string;
  isDemo: boolean;
  messageAPI: any;
  apiClient: any;
  queryClient?: any;
}

const BulkTransactionModal: React.FC<BulkTransactionModalProps> = ({
  selectedAiSolution,
  handleAiSolutionChange,
  handleClose,
  checkedSeriesUIDs,
  seriesTableDict,
  solutionConfigs,
  dataSourceId,
  isDemo,
  messageAPI,
  apiClient,
  queryClient: passedQueryClient,
}) => {
  const [transactionPending, setTransactionPending] = useState(false);
  const queryClient = useQueryClient();

  // UID가 1.2.410.200069로 시작하는지 확인하는 함수
  const isRestrictedUID = (uid: string) => {
    return uid.startsWith("1.2.410.200069");
  };

  const onSubmitBulkTransaction = async () => {
    if (isDemo) return alert("Not allowed in demo mode.");

    if (!selectedAiSolution || Object.keys(checkedSeriesUIDs).length === 0) {
      messageAPI.error("Please select AI solution and series.");
      return;
    }

    try {
      setTransactionPending(true);

      // 선택된 시리즈들을 개별 데이터로 수집하되, 제한된 UID는 제외
      const selectedSeriesData: Array<{
        level: string;
        study_instance_uid: string;
        series_instance_uid: string;
      }> = [];

      Object.keys(checkedSeriesUIDs).forEach((seriesUID) => {
        // 제한된 UID인 경우 건너뛰기
        if (isRestrictedUID(seriesUID)) {
          return;
        }

        // seriesTableDict에서 해당 시리즈를 찾아서 studyUID 추출
        Object.entries(seriesTableDict).forEach(([studyUID, seriesList]) => {
          const series = seriesList.find(
            (s) => s.SeriesInstanceUID === seriesUID
          );
          if (series) {
            selectedSeriesData.push({
              level: "Series",
              study_instance_uid: series.StudyInstanceUID,
              series_instance_uid: series.SeriesInstanceUID,
            });
          }
        });
      });

      if (selectedSeriesData.length === 0) {
        messageAPI.open({
          type: "warning",
          content:
            "요청 가능한 시리즈가 없습니다. 선택된 모든 시리즈가 제한된 데이터입니다.",
          duration: 10,
        });
        return;
      }

      // 각 시리즈마다 개별 트랜잭션 요청
      const transactionPromises = selectedSeriesData.map(async (seriesData) => {
        const transaction: any = {
          input: [seriesData], // 하나의 시리즈만 포함
          data_source_id: dataSourceId,
          process: [
            {
              app_name: selectedAiSolution.app_name,
            },
          ],
        };

        // TODO: 선택할 수 있도록 변경
        // if (selectedAiSolution.app_name === "ClariCT.AI" || selectedAiSolution.app_name === "ClariCT.ACE") {
        //   transaction.intermediate_flag = true;
        // }

        const config = solutionConfigs[selectedAiSolution.app_name];

        // 디노이징이 기본값이고, 명시적으로 해제하지 않은 경우 CT.AI & 솔루션 2단 구성
        if (
          selectedAiSolution.denoise_on_default &&
          config?.denoise_processing !== false
        ) {
          transaction.process.unshift({ app_name: "ClariCT.AI" });
        }

        // config 복사본 생성 (각 요청마다 독립적으로 처리)
        const configCopy = config ? { ...config } : null;

        // config 에서 flag 삭제
        if (configCopy && "denoise_processing" in configCopy) {
          delete configCopy.denoise_processing;
        }

        // 솔루션 설정이 있는 경우에 한하여 설정 추가
        if (configCopy && Object.keys(configCopy).length > 0) {
          transaction.process[transaction.process.length - 1].config =
            configCopy;
        }

        return apiClient.post("/transactions", transaction);
      });

      // 모든 트랜잭션 요청을 병렬로 실행
      await Promise.all(transactionPromises);

      // 관련 쿼리 무효화
      await queryClient.invalidateQueries({ queryKey: ["transaction"] });
      await queryClient.invalidateQueries({
        queryKey: ["studies", dataSourceId],
      });

      const totalSelected = Object.keys(checkedSeriesUIDs).length;
      const restrictedCount = totalSelected - selectedSeriesData.length;

      let successMessage = `${selectedSeriesData.length}개의 AI 트랜잭션 요청이 성공적으로 전송되었습니다.`;
      if (restrictedCount > 0) {
        successMessage += ` (${restrictedCount}개의 제한된 데이터는 제외됨)`;
      }

      messageAPI.open({
        type: "success",
        content: successMessage,
        duration: 10,
      });
      handleClose();
    } catch (error) {
      console.error("Error posting bulk transaction:", error);
      messageAPI.open({
        type: "error",
        content: "Bulk AI transaction request has failed.",
        duration: 10,
      });
    } finally {
      setTransactionPending(false);
    }
  };

  return (
    <ModalOverlay>
      <ModalContent>
        <ModalTitle>Bulk AI Transaction</ModalTitle>
        <TransactionModalContent>
          <AiSelectionContainer>
            <SelectAiTitle>Step 1 : Select AI Application</SelectAiTitle>
            <NewTransactionAiSolution
              aiSolution={selectedAiSolution}
              handleCheckboxChange={handleAiSolutionChange}
              seriesUID={null}
            />
          </AiSelectionContainer>
          <SelectedDataInfo>
            <InfoTitle>
              Selected Data ({Object.keys(checkedSeriesUIDs).length} series):
            </InfoTitle>
            <SelectedDataList>
              {Object.keys(checkedSeriesUIDs).length === 0 ? (
                <EmptyDataMessage>
                  선택된 시리즈가 없습니다. 먼저 시리즈를 선택해주세요.
                </EmptyDataMessage>
              ) : (
                Object.keys(checkedSeriesUIDs).map((seriesUID) => {
                  // seriesTableDict에서 해당 시리즈 정보 찾기
                  let seriesInfo: any = null;
                  Object.entries(seriesTableDict).forEach(
                    ([studyUID, seriesList]) => {
                      const series = seriesList.find(
                        (s) => s.SeriesInstanceUID === seriesUID
                      );
                      if (series) {
                        seriesInfo = { ...series, studyUID };
                      }
                    }
                  );

                  if (!seriesInfo) return null;

                  const isRestricted = isRestrictedUID(seriesUID);

                  return (
                    <SelectedDataItem
                      key={seriesUID}
                      $isRestricted={isRestricted}
                    >
                      <DataItemHeader>
                        <StudyInfo>
                          {seriesInfo.StudyDescription || "Unknown Study"}
                          {isRestricted && (
                            <RestrictedBadge>요청 불가</RestrictedBadge>
                          )}
                        </StudyInfo>
                        <TransactionSeriesInfo>
                          Series {seriesInfo.SeriesNumber}:{" "}
                          {seriesInfo.SeriesDescription || "Unknown Series"}
                        </TransactionSeriesInfo>
                      </DataItemHeader>
                      <DataItemUID>
                        Study UID: {seriesInfo.studyUID}
                        <br />
                        Series UID: {seriesUID}
                        {isRestricted && (
                          <RestrictedMessage>
                            <br />
                            ⚠️ 이 데이터는 UID 제한으로 인해 트랜잭션 요청에서
                            제외됩니다.
                          </RestrictedMessage>
                        )}
                      </DataItemUID>
                    </SelectedDataItem>
                  );
                })
              )}
            </SelectedDataList>
          </SelectedDataInfo>
        </TransactionModalContent>
        <ModalButtonWrapper>
          <ModalButton
            $primary={true}
            disabled={!selectedAiSolution || transactionPending}
            onClick={onSubmitBulkTransaction}
          >
            {transactionPending ? "Processing..." : "Submit Transaction"}
          </ModalButton>
          <ModalButton onClick={handleClose}>Cancel</ModalButton>
        </ModalButtonWrapper>
      </ModalContent>
    </ModalOverlay>
  );
};

// 스타일 컴포넌트들
const TransactionModalContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin: 20px 0;
`;

const AiSelectionContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const SelectAiTitle = styled.div`
  color: #ffffff;
  font-size: 14px;
  font-weight: 500;
  padding: 10px 0;
  border-bottom: 1px solid #404040;
`;

const SelectedDataInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background-color: #3f4859;
  border-radius: 4px;
  max-height: 300px;
  overflow-y: auto;
`;

const SelectedDataList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const SelectedDataItem = styled.div<{ $isRestricted?: boolean }>`
  background-color: ${({ $isRestricted }) =>
    $isRestricted ? "#4a3838" : "#2c3340"};
  padding: 12px;
  border-radius: 4px;
  border-left: 3px solid
    ${({ $isRestricted }) => ($isRestricted ? "#ff6b6b" : "#00aae7")};
  opacity: ${({ $isRestricted }) => ($isRestricted ? 0.8 : 1)};
`;

const DataItemHeader = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 8px;
`;

const StudyInfo = styled.div`
  color: #ffffff;
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const RestrictedBadge = styled.span`
  background-color: #ff6b6b;
  color: #ffffff;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 12px;
  font-weight: 500;
`;

const TransactionSeriesInfo = styled.div`
  color: #bcbecf;
  font-size: 12px;
`;

const DataItemUID = styled.div`
  color: #acafb8;
  font-size: 10px;
  line-height: 1.4;
  font-family: monospace;
`;

const RestrictedMessage = styled.span`
  color: #ff9999;
  font-size: 9px;
  font-style: italic;
`;

const EmptyDataMessage = styled.div`
  color: #acafb8;
  font-size: 12px;
  text-align: center;
  padding: 20px;
  font-style: italic;
`;

const InfoTitle = styled.div`
  color: #ffffff;
  font-size: 14px;
  font-weight: 500;
`;

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
`;

const ModalContent = styled.div`
  background-color: #252b37;
  padding: 24px;
  border-radius: 8px;
  width: 70%;
  max-width: 90%;
  max-height: 80%;
  overflow-y: auto;
  color: #bcbecf;
`;

const ModalTitle = styled.h4`
  font-size: 20px;
  margin: 0 0 20px 0;
  color: #ffffff;
  font-weight: 500;
`;

const ModalButtonWrapper = styled.div`
  margin-top: 20px;
  text-align: right;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
`;

const ModalButton = styled.button<{ $primary?: boolean }>`
  background-color: ${({ $primary }) => ($primary ? "#00aae7" : "transparent")};
  border: 1px solid #00aae7;
  color: ${({ $primary }) => ($primary ? "#252b37" : "#00aae7")};
  border-radius: 4px;
  font-size: 12px;
  padding: 8px 16px;
  cursor: pointer;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    opacity: 0.8;
  }
`;

export default BulkTransactionModal;
