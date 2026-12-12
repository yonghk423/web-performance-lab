import React, { useState, useEffect } from "react";
import styled from "styled-components";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const MODALITY_OPTIONS = [
  { value: "ALL", label: "All Modalities" },
  { value: "CT", label: "CT" },
  { value: "MR", label: "MR" },
  { value: "US", label: "US" },
  { value: "CR", label: "CR" },
  { value: "DX", label: "DX" },
  { value: "MG", label: "MG" },
  { value: "PT", label: "PT" },
];

interface FilterValue {
  StudyDate?: [Date | null, Date | null];
  Modality?: string;
  PatientID?: string;
  PatientName?: string;
  StudyDescription?: string;
  StudyInstanceUID?: string;
  SeriesDescription?: string;
  SeriesInstanceUID?: string;
}

interface Filter {
  header: string;
  value: string;
  isOpen?: boolean;
}

interface SearchHeaderProps {
  handleSearchClick: () => void;
  searchText: string;
  onSearchChange: (text: string) => void;
}

interface SearchDropdownButtonProps {
  $isIconRotated: boolean;
}

const SearchDropdown = () => {
  const headers = [
    "StudyDate",
    "Modality",
    "PatientID",
    "PatientName",
    "StudyDescription",
    "StudyInstanceUID",
    "SeriesDescription",
    "SeriesInstanceUID",
  ];

  const [searchText, setSearchText] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<Filter[]>([
    { header: "Modality", value: "", isOpen: false },
  ]);
  const [isOpen, setIsOpen] = useState(false);
  const [isIconRotated, setIsIconRotated] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isModalityOpen, setIsModalityOpen] = useState(false);

  const [filterValues, setFilterValues] = useState<FilterValue>({
    StudyDate: [null, null],
    Modality: "ALL",
    PatientID: "",
    PatientName: "",
    StudyDescription: "",
    StudyInstanceUID: "",
    SeriesDescription: "",
    SeriesInstanceUID: "",
  });

  const [startDate, endDate] = filterValues.StudyDate || [null, null];

  const getFilteredHeaders = () => {
    if (!searchText) return headers;
    return headers.filter((header) =>
      header.toLowerCase().includes(searchText.toLowerCase())
    );
  };

  const handleSearchClick = () => {
    setIsIconRotated(!isIconRotated);
    setIsModalOpen(!isModalOpen);
  };

  const handleFilterChange = (header: string, value: any) => {
    setFilterValues((prev) => ({
      ...prev,
      [header]: value,
    }));
  };

  const SearchHeader = ({
    handleSearchClick,
    searchText,
    onSearchChange,
  }: SearchHeaderProps) => {
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onSearchChange(e.target.value);
      handleSearchClick();
    };

    return (
      <SearchHeaderContainer id="search-header">
        <SearchDropdownButton
          onClick={handleSearchClick}
          $isIconRotated={isIconRotated}
        >
          Search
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
        </SearchDropdownButton>
      </SearchHeaderContainer>
    );
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  };

  const renderInputField = (header: string) => {
    switch (header) {
      case "StudyDate":
        return (
          <DatePickerWrapper>
            <DatePicker
              selectsRange={true}
              startDate={startDate}
              endDate={endDate}
              onChange={(update: [Date | null, Date | null]) => {
                handleFilterChange("StudyDate", update);
              }}
              dateFormat="yyyy-MM-dd"
              customInput={
                <DateFilterButton>
                  <CalendarIcon>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                  </CalendarIcon>
                  <span>
                    {startDate && endDate
                      ? `${formatDate(startDate)} - ${formatDate(endDate)}`
                      : "Select Date"}
                  </span>
                </DateFilterButton>
              }
              isClearable={true}
              placeholderText="Select date range"
              showPopperArrow={true}
            />
          </DatePickerWrapper>
        );
      case "Modality":
        return (
          <ModalityFilterWrapper>
            <ModalityButton onClick={() => setIsModalityOpen(!isModalityOpen)}>
              <ModalityIcon>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5z" />
                  <path d="M8 7h8" />
                  <path d="M8 11h8" />
                  <path d="M8 15h8" />
                </svg>
              </ModalityIcon>
              <span>
                {
                  MODALITY_OPTIONS.find(
                    (option) => option.value === filterValues.Modality
                  )?.label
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
            </ModalityButton>
            {isModalityOpen && (
              <ModalityDropdown>
                {MODALITY_OPTIONS.map((option) => (
                  <ModalityOption
                    key={option.value}
                    selected={option.value === filterValues.Modality}
                    onClick={() => {
                      handleFilterChange("Modality", option.value);
                      setIsModalityOpen(false);
                    }}
                  >
                    {option.label}
                  </ModalityOption>
                ))}
              </ModalityDropdown>
            )}
          </ModalityFilterWrapper>
        );
      default:
        return (
          <SearchInputWrapper>
            <SearchIcon>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </SearchIcon>
            <TextInput
              type="text"
              placeholder={`Enter ${header}`}
              value={filterValues[header] || ""}
              onChange={(e) => handleFilterChange(header, e.target.value)}
            />
          </SearchInputWrapper>
        );
    }
  };

  const handleClickOutside = (event: MouseEvent) => {
    const modal = document.getElementById("modal-content");
    const searchHeader = document.getElementById("search-header");

    if (
      modal &&
      searchHeader &&
      !modal.contains(event.target as Node) &&
      !searchHeader.contains(event.target as Node)
    ) {
      setIsModalOpen(false);
      setIsIconRotated(false);
    }
  };

  useEffect(() => {
    if (isModalOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isModalOpen]);

  return (
    <>
      <SearchHeader
        handleSearchClick={handleSearchClick}
        searchText={searchText}
        onSearchChange={(text: string) => setSearchText(text)}
      />
      {isModalOpen && (
        <ModalContainer id="modal-content">
          <FiltersContainer>
            {getFilteredHeaders().map((header) => (
              <FilterRow key={header}>
                <FilterLabel>{header}</FilterLabel>
                {renderInputField(header)}
              </FilterRow>
            ))}
          </FiltersContainer>
        </ModalContainer>
      )}
    </>
  );
};

const ModalContainer = styled.div`
  position: fixed;
  top: 200px;
  left: -1;
  max-width: 430px;
  background-color: rgba(20, 27, 38, 0.8); // 기존 배경색에 알파값 추가
  backdrop-filter: blur(8px); // 블러 효과 추가
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.3);
  z-index: 1000;
  animation: modalFade 0.2s ease;

  @keyframes modalFade {
    from {
      opacity: 0;
      transform: translateY(-8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const FiltersContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
`;

const FilterRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const FilterLabel = styled.div`
  font-size: 14px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.8);
  width: 160px; // 가장 긴 레이블(StudyInstanceUID)을 기준으로 설정
  flex-shrink: 0; // 너비 고정
  text-align: left;
`;

const RemoveButton = styled.button`
  padding: 8px 12px;
  background: rgba(255, 0, 0, 0.2);
  border: 1px solid rgba(255, 0, 0, 0.4);
  color: #ff0000;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(255, 0, 0, 0.3);
    border-color: rgba(255, 0, 0, 0.6);
  }
`;

const SearchInputWrapper = styled.div`
  position: relative;
  width: 225px;
  flex-shrink: 0; // 너비 고정
`;

const SearchIcon = styled.div`
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: #8f8f8f;
  display: flex;
  align-items: center;
  pointer-events: none;
  z-index: 1;
`;

const SearchDropdownButton = styled.button<SearchDropdownButtonProps>`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border: 1px solid #404040;
  border-radius: 4px;
  background-color: #141b26;
  color: #8f8f8f;
  font-size: 12px;
  cursor: pointer;
  min-width: 150px;
  justify-content: space-between;

  svg {
    transition: transform 0.2s ease;
    transform: ${({ $isIconRotated }) =>
      $isIconRotated ? "rotate(180deg)" : "rotate(0)"};
  }

  &:hover {
    background-color: #000000;
  }

  span {
    margin-top: 1px;
  }
`;

const DropdownIcon = styled.div`
  display: flex;
  align-items: center;
  color: #8f8f8f;
`;

const TextInput = styled.input`
  position: relative;
  box-sizing: border-box;
  width: 100%;
  height: 30px;
  padding: 0 12px 0 30px;
  border: 1px solid #404040;
  border-radius: 4px;
  background-color: #2c3340;
  color: #ffffff;
  font-size: 12px;
  outline: none;
  transition: all 0.2s;
  min-width: 225px;

  &::placeholder {
    color: #8f8f8f;
  }

  &:focus {
    border-color: #0081af;
    background-color: #262d38;
  }
`;

const DatePickerWrapper = styled.div`
  .react-datepicker-wrapper {
    width: auto;
  }

  .react-datepicker-popper {
    z-index: 1000;
  }

  .react-datepicker {
    background-color: #2c3340;
    border: 1px solid #404040;
    border-radius: 4px;
    font-family: inherit;
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

    &__header {
      background-color: #262d38;
      border-bottom: 1px solid #404040;
      padding-top: 8px;
    }

    &__current-month {
      color: #ffffff;
      font-weight: 600;
      font-size: 14px;
    }

    &__day-names {
      padding-top: 8px;
    }

    &__day-name {
      color: #8f8f8f;
      font-size: 12px;
    }

    &__month {
      margin: 8px;
    }

    &__day {
      color: #ffffff;
      font-size: 13px;
      border-radius: 4px;
      transition: all 0.2s;

      &:hover {
        background-color: #404040;
      }

      &--selected,
      &--in-selecting-range,
      &--in-range {
        background-color: #0081af;
        color: #ffffff;

        &:hover {
          background-color: #006d94;
        }
      }

      &--keyboard-selected {
        background-color: #0081af;
        color: #ffffff;
      }

      &--outside-month {
        color: #666666;
      }
    }

    &__navigation {
      top: 8px;

      &-icon {
        &::before {
          border-color: #ffffff;
        }
      }

      &:hover *::before {
        border-color: #0081af;
      }
    }

    &__triangle {
      &::before,
      &::after {
        border-bottom-color: #404040;
      }
    }
  }
`;

const DateFilterButton = styled.button`
  box-sizing: border-box;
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
  min-width: 225px;
  justify-content: flex-start;
  width: 100%;

  &:hover {
    background-color: #262d38;
    border-color: #4d5769;
  }

  span {
    margin-top: 1px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
    text-align: left;
  }
`;

const CalendarIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 14px;
  height: 14px;
`;

const SearchHeaderContainer = styled.div`
  position: relative;
  /* width: 100%;
  margin-bottom: 16px;
  z-index: 2; */
`;

const SearchInput = styled.input`
  position: relative;
  box-sizing: border-box;
  width: 150px;
  height: 30px;
  padding: 0 12px 0 30px;
  border: 1px solid #404040;
  border-radius: 4px;
  background-color: #2c3340;
  color: #ffffff;
  font-size: 12px;
  outline: none;
  transition: all 0.2s;
  min-width: 150px;

  &::placeholder {
    color: #8f8f8f;
  }

  &:focus {
    border-color: #0081af;
    background-color: #262d38;
  }
`;

const ModalityFilterWrapper = styled.div`
  position: relative;
`;

const ModalityButton = styled.button`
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

const ModalityIcon = styled.div`
  display: flex;
  align-items: center;
  color: #8f8f8f;
`;

const ChevronIcon = styled.div`
  display: flex;
  align-items: center;
  color: #8f8f8f;
`;

const ModalityDropdown = styled.div`
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  margin-top: 4px;
  background-color: #2c3340;
  border: 1px solid #404040;
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
`;

const ModalityOption = styled.div<{ selected: boolean }>`
  padding: 8px 12px;
  color: #ffffff;
  font-size: 12px;
  cursor: pointer;
  background-color: ${({ selected }) => (selected ? "#404040" : "transparent")};
  transition: all 0.2s;

  &:hover {
    background-color: #404040;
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

const SearchDropdownWrapper = styled.div`
  position: relative;
`;

export default SearchDropdown;
