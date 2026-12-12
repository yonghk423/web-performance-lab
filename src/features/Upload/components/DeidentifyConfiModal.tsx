import React from "react";
import styled from "styled-components";
import {
  RetainUIDsOption,
  CleanDescOption,
  RetainDeviceIdentOption,
  RetainSafePrivateOption,
  RetainPatientCharsOption,
} from "@umessen/dicom-deidentifier";

const profileOptions = [
  {
    name: "Preserve UIDs",
    value: RetainUIDsOption,
  },
  {
    name: "Preserve Descriptions",
    value: CleanDescOption,
  },
  {
    name: "Preserve Patient Characteristics",
    value: RetainPatientCharsOption,
  },
  {
    name: "Preserve Private Headers",
    value: RetainSafePrivateOption,
  },
  {
    name: "Preserve Device Identifiers",
    value: RetainDeviceIdentOption,
  },
];

interface DeidentifySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  options: any; // @umessen/dicom-deidentifier의 프로필에 맞게 타입 정의 필요
  onChange: (newOptions: any) => void;
}

const DeidentifySettingsModal = ({
  isOpen,
  onClose,
  options,
  onChange,
}: DeidentifySettingsModalProps) => {
  if (!isOpen) return null;

  const handleOptionToggle = (option: ProfileOption) => {
    const newOptions = { ...options };
    if (newOptions.profileOptions.includes(option)) {
      newOptions.profileOptions = newOptions.profileOptions.filter(
        (o) => o !== option
      );
    } else {
      newOptions.profileOptions.push(option);
    }
    onChange(newOptions);
  };

  return (
    <ModalOverlay onClick={onClose}>
      <ModalContainer onClick={(e) => e.stopPropagation()}>
        <TitleWrapper>
          <div className="title">Deidentification Options</div>
          <CloseButton onClick={onClose}>X</CloseButton>
        </TitleWrapper>
        <BodyWrapper>
          {profileOptions.map((option) => (
            <Option key={option.name}>
              <label style={{ display: "flex", alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={options.profileOptions.includes(option.value)}
                  onChange={() => handleOptionToggle(option.value)}
                />
                {option.name}
              </label>
            </Option>
          ))}
        </BodyWrapper>
        <ButtonWrapper>
          <button onClick={onClose}>Confirm</button>
        </ButtonWrapper>
      </ModalContainer>
    </ModalOverlay>
  );
};

export default DeidentifySettingsModal;

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  user-select: none;
`;

const Option = styled.div`
  margin-bottom: 10px;
  display: flex;
  align-items: center;

  label {
    cursor: pointer;
  }
  input {
    margin-right: 10px;
  }
`;

const BodyWrapper = styled.div`
  padding: 10px;
  color: #ffffff;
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

const ButtonWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  padding: 10px;

  button {
    background-color: #3f4859;
    color: #ffffff;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    padding: 5px 10px;
    &:hover {
      opacity: 0.7;
    }
  }
`;
