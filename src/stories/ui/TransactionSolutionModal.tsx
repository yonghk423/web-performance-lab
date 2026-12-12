import React from "react";
import styled from "styled-components";

const TransactionSolutionModal = ({ onClose }) => {
  return (
    <ModalContainer>
      <TitleWrapper>
        <div className="title">AI</div>
        <CloseButton onClick={onClose}>X</CloseButton>
      </TitleWrapper>
      <SolutionWrapper>
        <div className="solution">ClariCT.AI</div>
        <div className="solution">ClariACE</div>
        <div className="solution">ClariMetabo</div>
        <div className="solution">ClariPulmo</div>
        <div className="solution">ClariSIGMAM</div>
        <div className="solution">ClariQCT</div>
        <div className="solution">ClariAdipo</div>
        <div className="solution">ClariHepato</div>
        <div className="solution">ClariSarco</div>
        <div className="expandedDetailSolution">+ More</div>
      </SolutionWrapper>
    </ModalContainer>
  );
};

export default TransactionSolutionModal;

const ModalContainer = styled.div`
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background-color: #2c3340;
  width: 400px;
  border-radius: 5px;
  z-index: 1000; /* 모달을 최상위에 표시 */
  box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.25);
`;

const TitleWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  border-bottom: 1px solid #3f4859;

  .title {
    color: #b3b4bc;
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
    background-color: #3f4859;
    color: #ffffff;
    border-radius: 2px;
    padding: 10px;
    cursor: pointer;
    &:hover {
      background-color: #576070;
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
