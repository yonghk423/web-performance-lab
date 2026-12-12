import React, { Suspense, lazy, useState } from "react";
import useStore from "@/store/store";
import styled from "styled-components";
import headCircuit from "@/assets/headCircuit.png";
import viewer from "@/assets/viewer.png";
import trash from "@/assets/trash.png";
import download from "@/assets/download.png";
import { useDataSourceId } from "@/hooks/index";
const TransactionModal = lazy(() => import("@/features/Transaction/components/TransactionModal"));
const DeleteModal = lazy(() => import("./DeleteModal"));
const DownloadModal = lazy(() => import("./DownloadModal"));
const BulkHandlerModal = lazy(() => import("./BulkHandlerModal"));

const SidePanelHeader = () => {
  const {
    studyTableList,
    studyTransactionDict,
    selectedStudyIndex,
    isDemo,
    isBulkHandlerModalOpen,
    setIsBulkHandlerModalOpen,
    selectedOrganization
  } = useStore();
  let { dataSourceId } = useDataSourceId();
  if (isDemo) dataSourceId = "demo";
  const studyKey = studyTableList[selectedStudyIndex]?.StudyInstanceUID;
  const [isNewTransactionModalOpen, setIsNewTransactionModalOpen] =
    useState(false);
  const [isSeriesDeleteModal, setIsSeriesDeleteModal] = useState(false);
  const [isSeriesDownloadModal, setIsSeriesDownloadModal] = useState(false);

  const handleButtonClick = () => {
    if (selectedStudyIndex === null || !studyTableList[selectedStudyIndex])
      return;
    const baseUrl = `${import.meta.env.VITE_VIEWER_BASE_URL}`;
    let baseQuery = `StudyInstanceUIDs=${studyKey}&dataSourceId=${dataSourceId}`;
    if (selectedOrganization) {
      baseQuery += `&organizationId=${selectedOrganization.id}`;
    }

    // TODO: tmtv 에서 에러 발생하여 일단 viewer 로 연결중
    const url = `${baseUrl}/${
      studyTransactionDict[studyKey]?.appList.includes("ClariPET-CT")
        ? "viewer"
        : "viewer"
    }?${baseQuery}`;

    window.open(url, "_blank");
  };

  const isDisabled =
    selectedStudyIndex === null || !studyTableList[selectedStudyIndex];

  return (
    <RootContainer>
      <DetailInfoHeaderContainer>
        <StudyInfoWrapper>
          <div className="patientName">
            {studyTableList[selectedStudyIndex]?.StudyDescription}
          </div>
          <div className="idDateBox">
            <div className="seriesId">
              {studyTableList[selectedStudyIndex]?.AccessionNumber === null
                ? "unknown"
                : studyTableList[selectedStudyIndex]?.AccessionNumber}
            </div>

            <div className="seriesId">
              {studyTableList[selectedStudyIndex] && "|"}
            </div>
            <div className="patientAge">
              {studyTableList[selectedStudyIndex]?.StudyDate}
            </div>
          </div>
        </StudyInfoWrapper>
        <ButtonWrapper>
          <ButtonContainer
            disabled={isDisabled}
            onClick={!isDisabled ? handleButtonClick : null}
          >
            <ViewerBox disabled={isDisabled}>
              <IconWrapper disabled={isDisabled}>
                <img src={viewer} alt="viewer" />
              </IconWrapper>
              <TextWrapper disabled={isDisabled}>
                <div className="viewerRouterButton">Open</div>
              </TextWrapper>
            </ViewerBox>
          </ButtonContainer>
          <ButtonContainer
            disabled={isDisabled}
            onClick={
              !isDisabled ? () => setIsNewTransactionModalOpen(true) : null
            }
          >
            <IconWrapper disabled={isDisabled}>
              <img src={headCircuit} alt="" />
            </IconWrapper>
            <TextWrapper disabled={isDisabled}>
              <div className="aiRouterButton">AI</div>
            </TextWrapper>
          </ButtonContainer>
          <ButtonContainer
            disabled={isDisabled}
            onClick={!isDisabled ? () => setIsSeriesDownloadModal(true) : null}
          >
            <IconWrapper disabled={isDisabled}>
              <img src={download} alt="" />
            </IconWrapper>
            <TextWrapper disabled={isDisabled}>
              <div className="downloadButton">Download</div>
            </TextWrapper>
          </ButtonContainer>
          <ButtonContainer
            disabled={isDisabled}
            onClick={!isDisabled ? () => setIsSeriesDeleteModal(true) : null}
          >
            <IconWrapper disabled={isDisabled}>
              <img src={trash} alt="" />
            </IconWrapper>
            <TextWrapper disabled={isDisabled}>
              <div className="deleteButton">Delete</div>
            </TextWrapper>
          </ButtonContainer>
        </ButtonWrapper>
      </DetailInfoHeaderContainer>
      <Suspense fallback={null}>
        {isNewTransactionModalOpen && (
          <TransactionModal
            studyInstanceUID={studyKey}
            handleClose={() => setIsNewTransactionModalOpen(false)}
          />
        )}
        {isSeriesDownloadModal && (
          <DownloadModal
            studyInstanceUID={studyKey}
            handleClose={() => setIsSeriesDownloadModal(false)}
          />
        )}
        {isSeriesDeleteModal && (
          <DeleteModal
            studyInstanceUID={studyKey}
            handleClose={() => setIsSeriesDeleteModal(false)}
          />
        )}
        {isBulkHandlerModalOpen && (
          <BulkHandlerModal handleClose={() => setIsBulkHandlerModalOpen(false)} />
        )}
      </Suspense>
    </RootContainer>
  );
};

export default SidePanelHeader;

const RootContainer = styled.section`
  height: 100px;
  background-color: #2c3340;
`;

const DetailInfoHeaderContainer = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #2c3340;
  padding: 5px 10px 5px 10px;
`;

const StudyInfoWrapper = styled.div`
  height: 50px;
  display: flex;
  flex-direction: column;
  white-space: nowrap;

  .patientName {
    font-family: Pretendard;
    font-size: 16px;
    font-weight: 500;
    color: #fff;
  }

  .idDateBox {
    display: flex;
    gap: 10px;
  }

  .seriesId {
    font-family: Pretendard;
    font-size: 12px;
    font-weight: 500;
    color: #acafb8;
  }

  .patientAge {
    font-family: Pretendard;
    font-size: 12px;
    font-weight: 500;
    color: #acafb8;
  }
`;

const ButtonWrapper = styled.div`
  height: 50px;
  display: flex;
  justify-content: flex-start;
  gap: 5px;
  font-family: Pretendard;
  font-size: 13px;
  font-weight: 500;
  color: #fff;
  border-bottom: 1px solid #1e242e;
`;

const ButtonContainer = styled.div`
  display: flex;
  align-items: center;
  cursor: ${({ disabled }) => (disabled ? "not-allowed" : "pointer")};

  &:hover {
    opacity: ${({ disabled }) => (disabled ? "1" : "0.8")};
  }
`;

const IconWrapper = styled.div`
  opacity: ${({ disabled }) => (disabled ? 0.2 : 1)};
  display: contents;
  position: relative;
  overflow: hidden;

  img {
    width: 24px;
    height: 24px;
    display: block;
    filter: ${({ disabled }) =>
      disabled ? "drop-shadow(0px 100px 0 gray)" : "none"};
    transform: ${({ disabled }) => (disabled ? "translateY(-100px)" : "none")};
  }
`;

const TextWrapper = styled.div`
  opacity: ${({ disabled }) => (disabled ? 0.2 : 1)};
  padding: 5px;

  .viewerRouterButton,
  .aiRouterButton,
  .downloadButton,
  .deleteButton {
    font-family: Pretendard;
    font-size: 13px;
    font-weight: 500;
    color: #fff;
  }
`;

const ViewerBox = styled.div`
  display: flex;
  width: 90px;
  height: 30px;
  border-radius: 5px;
  align-items: center;
  justify-content: center;
  text-align: center;
  background-color: ${({ disabled }) => (disabled ? "transparent" : "#0081af")};
  justify-content: center;
`;
