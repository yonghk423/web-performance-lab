import React, { useState, useCallback } from "react";
import styled from "styled-components";

// 목업 데이터 생성 함수들
const createSeriesItem = (index: number) => ({
  key: `series_${index}`,
  seriesDescription: `Series Description ${index}`,
  seriesId: `SID_${index}`,
  seriesModality: `CT`,
});

const generateMockData = (count: number = 200) => [
  {
    studyId: "study_001",
    patientId: "patient_001",
    seriesData: Array(count)
      .fill(null)
      .map((_, i) => createSeriesItem(i)),
  },
];

// 실제 사용할 목업 데이터
const SeriesListTableMockData = generateMockData(200);

interface SeriesItem {
  key: string;
  seriesDescription: string;
  seriesId: string;
  seriesModality: string;
}

const SeriesDeleteListTable = () => {
  const [selectedRow, setSelectedRow] = useState<number | null>(null);
  const [checkedItems, setCheckedItems] = useState<Set<number>>(new Set());

  const handleSelectAll = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.checked) {
        const allIndexes = new Set(
          SeriesListTableMockData[0].seriesData.map((_, index) => index)
        );
        setCheckedItems(allIndexes);
      } else {
        setCheckedItems(new Set());
      }
    },
    []
  );

  const handleCheckboxChange = useCallback((index: number) => {
    setCheckedItems((prev) => {
      const newChecked = new Set(prev);
      if (newChecked.has(index)) {
        newChecked.delete(index);
      } else {
        newChecked.add(index);
      }
      return newChecked;
    });
  }, []);

  const handleRowClick = useCallback(
    (index: number) => {
      setSelectedRow(selectedRow === index ? null : index);
    },
    [selectedRow]
  );

  if (
    !SeriesListTableMockData ||
    !Array.isArray(SeriesListTableMockData) ||
    SeriesListTableMockData.length === 0
  ) {
    return <div>No data available</div>;
  }

  return (
    <TableWrapper>
      <TableContainer>
        <TableHead>
          <TitleTableRow>
            <TableHeader style={{ width: "48px", padding: "0 16px" }}>
              <CheckboxWrapper>
                <input
                  type="checkbox"
                  onChange={handleSelectAll}
                  checked={
                    checkedItems.size ===
                    SeriesListTableMockData[0].seriesData.length
                  }
                />
              </CheckboxWrapper>
            </TableHeader>
            <TableHeader style={{ width: "80px", padding: "0 16px" }}>
              Preview
            </TableHeader>
            <TableHeader style={{ padding: "0 16px" }}>Series</TableHeader>
          </TitleTableRow>
        </TableHead>
      </TableContainer>
      <TableBodyWrapper>
        <TableContainer>
          <TableBody>
            <TableRow>
              <GridCell colSpan={3}>
                <GridContainer>
                  {SeriesListTableMockData[0]?.seriesData?.map((el, index) => (
                    <GridItem
                      key={el.key}
                      $isSelected={selectedRow === index}
                      onClick={() => handleRowClick(index)}
                    >
                      <ContentWrapper>
                        <CheckboxContainer>
                          <input
                            type="checkbox"
                            checked={checkedItems.has(index)}
                            onChange={() => handleCheckboxChange(index)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </CheckboxContainer>
                        <PreviewContainer>
                          <SeriesImg>img</SeriesImg>
                        </PreviewContainer>
                        <SeriesInfo>
                          <SeriesDescription>
                            {el.seriesDescription}
                          </SeriesDescription>
                          <SeriesData>
                            <div>{el.seriesId}</div>
                            <div>{el.seriesModality}</div>
                          </SeriesData>
                        </SeriesInfo>
                      </ContentWrapper>
                    </GridItem>
                  ))}
                </GridContainer>
              </GridCell>
            </TableRow>
          </TableBody>
        </TableContainer>
      </TableBodyWrapper>
    </TableWrapper>
  );
};

export default SeriesDeleteListTable;

const TableWrapper = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  border: 1px solid #2c3340;
  background-color: #4d5769;
`;

const TableBodyWrapper = styled.div`
  overflow-y: auto;
  flex: 1;
  min-height: 0;

  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-track {
    background: #1a2535;
  }

  &::-webkit-scrollbar-thumb {
    background: #2c3340;
    border-radius: 4px;
  }
`;

const TableContainer = styled.table`
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
  table-layout: fixed;
`;

const TableHead = styled.thead``;

const TitleTableRow = styled.tr`
  height: 48px;
  background-color: #2c3340;
`;

const TableRow = styled.tr`
  background-color: transparent;
`;

const TableHeader = styled.th`
  height: 18px;
  font-family: Pretendard;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  color: #acafb8;
  position: sticky;
  top: 0;
  background-color: #2c3340;
  z-index: 1;
`;

const TableBody = styled.tbody``;

const GridCell = styled.td`
  padding: 8px 16px;
  background-color: #4d5769;
`;

const GridContainer = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  width: 100%;
`;

const GridItem = styled.div<{ $isSelected?: boolean }>`
  background-color: ${({ $isSelected }) =>
    $isSelected ? "#00384c" : "#2c3340"};
  border: 1px solid #2c3340;
  border-radius: 4px;
  cursor: pointer;
  height: 52px;
  display: flex;
  align-items: center;

  &:hover {
    background-color: ${({ $isSelected }) =>
      $isSelected ? "#00384c" : "#1a2535"};
  }
`;

const ContentWrapper = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
`;

const CheckboxContainer = styled.div`
  width: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
`;

const PreviewContainer = styled.div`
  width: 80px;
  display: flex;
  align-items: center;
  padding: 0 16px;
`;

const SeriesImg = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 5px;
  background-color: #000000;
  border: solid 1px rgba(255, 255, 255, 0.5);
`;

const SeriesInfo = styled.div`
  flex: 1;
  min-width: 0;
  padding: 0 16px;
`;

const SeriesDescription = styled.div`
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 4px;
`;

const SeriesData = styled.div`
  display: flex;
  gap: 5px;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #acafb8;

  div {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const CheckboxWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;

  input[type="checkbox"] {
    width: 16px;
    height: 16px;
    cursor: pointer;
  }
`;
