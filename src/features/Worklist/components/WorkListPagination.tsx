// src/features/Worklist/components/WorkListPagination.tsx
import React, { useState } from "react";
import styled from "styled-components";
import useStore from "@/store/store";

interface WorkListPaginationProps {
  currentPage: number;
  setCurrentPage: (page: number) => void;
  itemsPerPage: number;
  setItemsPerPage: (size: number) => void;
  totalPages: number;
}

const WorkListPagination: React.FC<WorkListPaginationProps> = ({
  currentPage,
  setCurrentPage,
  itemsPerPage,
  setItemsPerPage,
}) => {
  const { setSelectedStudyIndex, studyTableList } = useStore();

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    setSelectedStudyIndex(null); // 페이지 변경 시 선택된 study 초기화
  };

  // 페이지 크기 변경을 처리하는 함수
  const updatePageSizeAndReset = (newSize: number) => {
    setItemsPerPage(newSize);
    setCurrentPage(1); // 페이지 크기 변경 시 첫 페이지로 리셋
  };

  const handleItemsPerPageChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const newSize = Number(event.target.value);
    updatePageSizeAndReset(newSize);
  };

  const renderPageNumbers = () => {
    const pages = [];
    const totalPages = Math.ceil(studyTableList.length / itemsPerPage);
    const maxVisiblePages = 10;

    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <PageNumber
          key={i}
          onClick={() => handlePageChange(i)}
          $isActive={i === currentPage}
        >
          {i}
        </PageNumber>
      );
    }

    if (1 < startPage) {
      pages.unshift(
        <PageNumber
          style={{ marginRight: "10px" }}
          key={1}
          onClick={() => handlePageChange(1)}
        >
          {1}
        </PageNumber>
      );
    }

    if (endPage < totalPages) {
      pages.push(
        <PageNumber
          style={{ marginLeft: "10px" }}
          key={totalPages}
          onClick={() => handlePageChange(totalPages)}
        >
          {totalPages}
        </PageNumber>
      );
    }

    return pages;
  };

  const lastPageIndex = Math.ceil(studyTableList.length / itemsPerPage);

  return (
    <PaginationContainer>
      <PaginationWrapper>
        <PageSizeSelector>
          <Select value={itemsPerPage} onChange={handleItemsPerPageChange}>
            <option disabled={studyTableList.length < 10} value={10}>
              10
            </option>
            <option disabled={studyTableList.length < 20} value={20}>
              20
            </option>
            <option disabled={studyTableList.length < 50} value={50}>
              50
            </option>
            <option disabled={studyTableList.length < 100} value={100}>
              100
            </option>
          </Select>
        </PageSizeSelector>
        {/* <PageButton
          onClick={() => handlePageChange(1)}
          disabled={currentPage === 1}
        >
          First
        </PageButton> */}
        {/* <PageButton
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          Prev
        </PageButton> */}
        <PageNumbersContainer>{renderPageNumbers()}</PageNumbersContainer>
        {/* <PageButton
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === Math.ceil(studyList.length / itemsPerPage)}
        >
          Next
        </PageButton> */}
        {/* <PageButton
          onClick={() =>
            handlePageChange(Math.ceil(studyTableList.length / itemsPerPage))
          }
          disabled={
            currentPage === Math.ceil(studyTableList.length / itemsPerPage)
          }
        >
          Last
        </PageButton> */}
      </PaginationWrapper>
    </PaginationContainer>
  );
};

export default WorkListPagination;

const PaginationContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0.5rem;
  background-color: #1e2530;
  border-top: 1px solid #293850;
`;

const PaginationWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

const PageSizeSelector = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-right: 1rem;
  color: #acafb8;
  font-size: 0.75rem;
`;

const Select = styled.select`
  padding: 0.25rem 0.5rem;
  border: 1px solid #293850;
  border-radius: 3px;
  background-color: #293850;
  color: white;
  font-size: 0.75rem;
  cursor: pointer;

  &:hover {
    background-color: #364b6b;
  }

  option {
    background-color: #1e2530;
    color: white;
  }
`;

const PageButton = styled.button`
  padding: 0.25rem 0.75rem;
  border: none;
  border-radius: 3px;
  background-color: #293850;
  color: white;
  cursor: pointer;
  font-size: 0.75rem;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    background-color: #364b6b;
  }
`;

const PageNumbersContainer = styled.div`
  display: flex;
  gap: 0.25rem;
`;

const PageNumber = styled.button<{ $isActive: boolean }>`
  padding: 0.25rem 0.5rem;
  border: none;
  border-radius: 3px;
  background-color: ${(props) => (props.$isActive ? "#586d8d" : "#293850")};
  color: white;
  cursor: pointer;
  font-size: 0.75rem;

  &:hover:not(:disabled) {
    background-color: ${(props) => (props.$isActive ? "#586d8d" : "#364b6b")};
  }
`;
