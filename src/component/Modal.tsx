import React from "react";
import styled from "styled-components";

interface ModalProps {
  title: string;
  children: React.ReactNode;
  handleClose: () => void;
  footer?: React.ReactNode;
  headerRight?: React.ReactNode;
}

const Modal = ({
  title,
  children,
  handleClose,
  footer,
  headerRight,
}: ModalProps) => {
  return (
    <ModalOverlay>
      <ModalContainer>
        <CloseButton onClick={handleClose}>&times;</CloseButton>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>{title}</ModalTitle>
            {headerRight && <HeaderRight>{headerRight}</HeaderRight>}
          </ModalHeader>
          <ModalBody>{children && children}</ModalBody>
          {footer && <ModalFooter>{footer}</ModalFooter>}
        </ModalContent>
      </ModalContainer>
    </ModalOverlay>
  );
};

export default Modal;

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

const ModalContainer = styled.div`
  width: 90%;
  max-width: 1600px;
  min-height: 300px;
  max-height: 90vh;
  height: auto;
  background-color: #2c3340;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  position: relative;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
`;

const CloseButton = styled.button`
  position: absolute;
  top: 8px;
  right: 8px;
  width: 24px;
  height: 24px;
  font-size: 20px;
  background: none;
  border: none;
  cursor: pointer;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  line-height: 1;
  z-index: 10;
  transition: opacity 0.2s;

  &:hover {
    opacity: 0.7;
  }

  &:active {
    opacity: 0.5;
  }
`;

const ModalContent = styled.div`
  padding: 24px;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding-top: 32px;
`;

const ModalHeader = styled.div`
  padding: 5px;
  color: #ffffff;
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  padding-top: 8px;
`;

const ModalTitle = styled.h2`
  font-size: 18px;
  font-weight: 600;
  color: #ffffff;
  margin: 0;
  padding-top: 4px;
`;

const HeaderRight = styled.div`
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 12px;
`;

const ModalBody = styled.div`
  padding: 5px;
  color: #acafb8;
  font-size: 14px;
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  max-height: calc(90vh - 140px);

  /* 스크롤바 스타일링 */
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

const ModalFooter = styled.div`
  padding: 16px 5px 5px 5px;
  margin-top: auto;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
`;
