import React, { useState } from "react";
import styled from "styled-components";

const DropdownOptions = [
  { value: "ALL", label: "All Modalities" },
  { value: "CT", label: "CT" },
  { value: "MR", label: "MR" },
  { value: "US", label: "US" },
  { value: "CR", label: "CR" },
  { value: "DX", label: "DX" },
  { value: "MG", label: "MG" },
  { value: "PT", label: "PT" },
];

const DefaultDropdown = () => {
  const [isModalityOpen, setIsModalityOpen] = useState(false);
  const [selectedModality, setSelectedModality] = useState("ALL");

  const handleFilterChange = (value: string) => {
    setSelectedModality(value);
    setIsModalityOpen(false);
  };

  return (
    <DropdownContainer>
      <DropdownButton onClick={() => setIsModalityOpen(!isModalityOpen)}>
        <span>
          {
            DropdownOptions.find((option) => option.value === selectedModality)
              ?.label
          }
        </span>
        <ChevronIcon>
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </ChevronIcon>
      </DropdownButton>
      {isModalityOpen && (
        <DropdownOptionContainer>
          {DropdownOptions.map((option) => (
            <DropdownOption
              key={option.value}
              selected={option.value === selectedModality}
              onClick={() => handleFilterChange(option.value)}
            >
              {option.label}
            </DropdownOption>
          ))}
        </DropdownOptionContainer>
      )}
    </DropdownContainer>
  );
};

const DropdownContainer = styled.div`
  position: relative;
  display: inline-block; // 추가된
`;

const DropdownButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border: 1px solid #404040;

  border-radius: 4px;
  background-color: #2c3340;
  color: #8f8f8f;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  min-width: 140px;
  justify-content: space-between;

  &:hover {
    background-color: #262d38;
    border-color: #4d5769;
  }

  span {
    margin-top: 1px;
  }
`;

const ChevronIcon = styled.div`
  display: flex;
  align-items: center;
  color: #8f8f8f;
`;

const DropdownOptionContainer = styled.div`
  position: absolute;
  top: 100%;
  left: 0;
  width: 100%; /* 부모 요소의 너비를 상속받음 */
  margin-top: 4px;
  background-color: #2c3340;

  border: 1px solid #404040;
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
`;

const DropdownOption = styled.div<{ selected: boolean }>`
  padding: 8px 12px;
  color: #ffffff;
  font-size: 12px;
  cursor: pointer;
  background-color: ${({ selected }) => (selected ? "#404040" : "transparent")};
  transition: all 0.2s;

  &:hover {
    background-color: #343a40;
  }

  &:first-child {
    border-top-left-radius: 4px;
    border-top-right-radius: 4px;
  }

  &:last-child {
    border-bottom-left-radius: 4px;
    border-bottom-right-radius: 4px;
  }
`;

export default DefaultDropdown;
