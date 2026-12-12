import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { useUserInfo } from "@/react-query-hook";
import aiSolutions from "@/assets/aiSolutions.json";
import NewTransactionAiSolution from "../../Transaction/components/NewTransactionAiSolution";

const TransactionSolutionModal = ({
  handleModalClose,
  onSolutionSelect,
  selectedSolution,
  seriesUID,
}) => {
  const [solutionOptions, setSolutionOptions] = useState([]);
  const [isBig, setIsBig] = useState(true);
  const { data: userInfo } = useUserInfo();

  useEffect(() => {
    if (userInfo) {
      const solutions = userInfo.license_app_list.map((a, i) => {
        const mocks = aiSolutions.filter((m) => m.app_name == a.app_name);
        if (mocks.length) return mocks[0];
        return {
          id: 100 + i,
          app_name: a.app_name,
          description: a.app_name,
        };
      });
      solutions.sort((a, b) => a.id - b.id);
      setSolutionOptions(["None", ...solutions.map((s) => s.app_name)]);
    }
  }, [userInfo]);

  return (
    <ModalOverlay>
      {isBig ? (
        <ModalBackdrop>
          <BigModalContainer>
            <TransactionTitle>New AI Transaction</TransactionTitle>
            <AiSelectionContainer>
              <SelectAiTitle>Select AI</SelectAiTitle>
              <NewTransactionAiSolution
                aiSolution={selectedSolution}
                handleCheckboxChange={(e) => onSolutionSelect(e)}
                includeNone={true}
                seriesUID={seriesUID}
              />
            </AiSelectionContainer>
            <BigCloseButton onClick={handleModalClose}>X</BigCloseButton>
          </BigModalContainer>
        </ModalBackdrop>
      ) : (
        <ModalContainer>
          <TitleWrapper>
            <div className="title">AI</div>
            <CloseButton onClick={() => handleModalClose()}>X</CloseButton>
          </TitleWrapper>
          <SolutionWrapper>
            {solutionOptions.map((solution) => (
              <Solution
                $isSelected={solution == selectedSolution?.app_name}
                key={solution}
                className="solution"
                onClick={() => {
                  onSolutionSelect({ app_name: solution });
                  handleModalClose();
                }}
              >
                {solution}
              </Solution>
            ))}
            <div
              className="expandedDetailSolution"
              onClick={() => setIsBig(true)}
            >
              + Advanced
            </div>
          </SolutionWrapper>
        </ModalContainer>
      )}
    </ModalOverlay>
  );
};

export default TransactionSolutionModal;

// Styled Components
const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.1); // 배경 반투명
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 999; // 모달의 z-index 보다 높게 설정
`;

const ModalContainer = styled.div`
  background-color: #2c3340;
  width: 400px;
  border-radius: 5px;
  box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.25);
`;

const TitleWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  border-bottom: 1px solid #3f4859;

  .title {
    color: #bcb3b3;
  }
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  color: #ffffff;
  font-size: 16px;
  cursor: pointer;
`;

const SolutionWrapper = styled.div`
  padding: 10px;
  display: grid;
  grid-template-columns: auto auto auto;
  gap: 5px;
  text-align: center;

  .solution {
    // background-color: #3f4859;
    color: #ffffff;
    border-radius: 2px;
    padding: 10px;
    cursor: pointer;
    &:hover {
      // background-color: #576070;
      opacity: 0.7;
    }
  }

  .expandedDetailSolution {
    border: 1px solid #3f4859;
    color: #ffffff;
    border-radius: 2px;
    padding: 10px;
    cursor: pointer;
    &:hover {
      background-color: #576070;
    }
  }
`;
const Solution = styled.div<{ $isSelected: boolean }>`
  background-color: ${({ $isSelected }) =>
    $isSelected ? "#0081af" : "#3f4859"};
`;

const ModalBackdrop = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-color: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
`;

const BigModalContainer = styled.div`
  background-color: #2c3340;
  border-radius: 8px;
  width: 80%;
  position: absolute;
  top: 50%;
  transform: translate(0px, -50%);
  z-index: 1000;
`;

const BigCloseButton = styled.button`
  position: absolute;
  top: 10px;
  right: 10px;
  font-size: 20px;
  background: none;
  border: none;
  cursor: pointer;
  color: #fff;
  &:hover {
    color: #aaa;
  }
`;

const TransactionTitle = styled.div`
  font-size: 14px;
  color: #b3b4bc;
  margin: 10px;
`;

const AiSelectionContainer = styled.div``;

const SelectAiTitle = styled.div`
  color: #fff;
  padding: 10px;
  font-size: 13px;
  box-shadow: 2px 2px 10px rgba(0, 0, 0, 0.3);
`;
