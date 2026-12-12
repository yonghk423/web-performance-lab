import React, { useState, useCallback } from "react";
import styled from "styled-components";

// 목업 데이터 생성 함수들
const createProcessItem = (index: number) => ({
  app_name: `Application ${index}`,
  status: "completed",
  timestamp: new Date().toISOString(),
});

const createWorkflowItem = (index: number) => ({
  workflow_id: `workflow_${index}`,
  process: Array(2)
    .fill(null)
    .map((_, i) => createProcessItem(i)),
});

const createSeriesItem = (index: number) => ({
  key: `series_${index}`,
  seriesDescription: `Series Description ${index}`,
  seriesId: `SID_${index}`,
  seriesModality: `CT`,
  timestamp: new Date(Date.now() - index * 3600000).toISOString(),
  workflow: Array(2)
    .fill(null)
    .map((_, i) => createWorkflowItem(i)),
});

const generateMockData = (count: number = 100) => [
  {
    studyId: "study_001",
    patientId: "patient_001",
    seriesData: Array(count)
      .fill(null)
      .map((_, i) => createSeriesItem(i)),
  },
];

// 실제 사용할 목업 데이터
const SeriesListTableMockData = generateMockData(100);

// 테이블 컴포넌트
const SeriesListTable = () => {
  const [selectedRow, setSelectedRow] = useState(null);

  const handleRowClick = useCallback(
    (index) => {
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
            <TableHeader>{/* 버튼 영역 */}</TableHeader>
            <TableHeader>Image</TableHeader>
            <TableHeader>Series</TableHeader>
            <TableHeader>Workflow</TableHeader>
            <TableHeader>Timestamp</TableHeader>
          </TitleTableRow>
        </TableHead>
      </TableContainer>
      <TableBodyWrapper>
        <TableContainer>
          <TableBody>
            {SeriesListTableMockData[0]?.seriesData?.map((el, index) => {
              const isSelected = selectedRow === index;
              return (
                <React.Fragment key={el.key}>
                  <TableRow
                    $isSelected={isSelected}
                    onClick={() => handleRowClick(index)}
                  >
                    <AccordionButtonCell></AccordionButtonCell>
                    <ImgTableCell>
                      <SeriesImg>img</SeriesImg>
                    </ImgTableCell>
                    <SeriesTableCell>
                      <SeriesDescription>
                        {el.seriesDescription}
                      </SeriesDescription>
                      <SeriesData>
                        <div>{el.seriesId}</div>
                        <div>{el.seriesModality}</div>
                      </SeriesData>
                    </SeriesTableCell>
                    <StatusTableCell>
                      {el.workflow.map((workflowItem, idx) => (
                        <div key={idx}>
                          {workflowItem.process.map(
                            (processItem, processIdx) => (
                              <div key={processIdx}>{processItem.app_name}</div>
                            )
                          )}
                        </div>
                      ))}
                    </StatusTableCell>
                    <TimestampTableCell>
                      <div className="timeStamp">{el.timestamp}</div>
                    </TimestampTableCell>
                  </TableRow>
                </React.Fragment>
              );
            })}
          </TableBody>
        </TableContainer>
      </TableBodyWrapper>
    </TableWrapper>
  );
};

export default SeriesListTable;

const TableWrapper = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const TableBodyWrapper = styled.div`
  overflow-y: auto;
  flex: 1;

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
  min-width: 800px;
`;

const TableHead = styled.thead``;

const TitleTableRow = styled.tr`
  height: 30px;
  background-color: #2c3340;
`;

const TableRow = styled.tr`
  height: 60px;
  background-color: ${({ $isSelected }) =>
    $isSelected ? "#00384c" : "#141b26"};
  cursor: pointer;

  &:hover {
    background-color: ${({ $isSelected }) =>
      $isSelected ? "#00384c" : "#1a2535"};
  }
`;

const TableHeader = styled.th`
  height: 18px;
  padding: 0 16px;
  font-family: Pretendard;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  color: #acafb8;
  position: sticky;
  top: 0;
  background-color: #2c3340;
  z-index: 1;

  &:nth-child(1) {
    width: 30px;
  }
  &:nth-child(2) {
    width: 80px;
  }
  &:nth-child(3) {
    width: 40%;
  }
  &:nth-child(4) {
    width: 30%;
  }
  &:nth-child(5) {
    width: auto;
  }
`;

const TableBody = styled.tbody``;

const AccordionButtonCell = styled.td`
  border-bottom: solid 1px #171d25;
  width: 30px;
  padding: 0 16px;
`;

const ImgTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  width: 80px;
  padding: 0 16px;
`;

const SeriesImg = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 5px;
  background-color: #000000;
  border: solid 1px rgba(255, 255, 255, 0.5);
`;

const SeriesTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  width: 40%;
  padding: 0 16px;
`;

const SeriesDescription = styled.div`
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  color: #fff;
`;

const SeriesData = styled.div`
  display: flex;
  gap: 5px;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #acafb8;
`;

const StatusTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  width: 30%;
  padding: 0 16px;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #acafb8;
`;

const TimestampTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  width: auto;
  padding: 0 16px;
  .timeStamp {
    height: 18px;
    font-family: Pretendard;
    font-size: 14px;
    font-weight: 500;
    color: #fff;
  }
`;
