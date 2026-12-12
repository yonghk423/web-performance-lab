import React, { useState, useCallback } from "react";
import styled from "styled-components";
import TableAccordionIcon from "../Icon/TableAccordionIcon";
import Accordion from "./Accordion";
import SeriesListTable from "./SeriesListTable";

const Table = ({ studyListTableMockData, SeriesListTableMockData }) => {
  const [expandedRow, setExpandedRow] = useState(null);

  const removeDuplicates = useCallback((arr) => [...new Set(arr)], []);

  const handleRowClick = useCallback(
    (rowIndex) => {
      setExpandedRow(expandedRow === rowIndex ? null : rowIndex);
    },
    [expandedRow]
  );

  return (
    <>
      <Accordion />
      <TableContainer>
        <TableHead>
          <TitleTableRow>
            <TableHeader>{/*버튼 영역*/}</TableHeader>
            <TableHeader>Patient</TableHeader>
            <TableHeader>Study</TableHeader>
            <TableHeader>Status</TableHeader>
            <TableHeader>Timestamp</TableHeader>
          </TitleTableRow>
        </TableHead>
        <TableBody>
          {studyListTableMockData?.map((el, index) => {
            const isExpanded = expandedRow === index;
            return (
              <React.Fragment key={el.key}>
                <TableRow
                  onClick={() => handleRowClick(index)}
                  $isExpanded={isExpanded}
                >
                  <AccordionButtonCell>
                    <TableAccordionIcon isExpanded={isExpanded} />
                  </AccordionButtonCell>
                  <PatientTableCell $isExpanded={isExpanded}>
                    <PatientName $isExpanded={isExpanded}>
                      {el.patientName}
                    </PatientName>
                    <PatientIdInfo $isExpanded={isExpanded}>
                      <div className="patientId">{el.patientId},</div>
                      <div className="patientSex">{el.patientSex}</div>
                    </PatientIdInfo>
                  </PatientTableCell>
                  <StudyTableCell $isExpanded={isExpanded}>
                    <StudyDescription $isExpanded={isExpanded}>
                      {el.studyDescription}
                    </StudyDescription>
                    <StudyIdDate $isExpanded={isExpanded}>
                      <div>{el.studyId || "Unknown"}</div>
                      <div>{el.studyDate}</div>
                    </StudyIdDate>
                  </StudyTableCell>
                  <StatusTableCell $isExpanded={isExpanded}>
                    {removeDuplicates(el.statusList)?.map((status, idx) => (
                      <div key={idx}>{status}</div>
                    ))}
                  </StatusTableCell>
                  <TimestampTableCell $isExpanded={isExpanded}>
                    <div className="timeStamp">{el.studyDate}</div>
                  </TimestampTableCell>
                </TableRow>
                {isExpanded && (
                  <SubTableRow>
                    <SubTableCell colSpan={5}>
                      <SeriesListTable
                        SeriesListTableMockData={SeriesListTableMockData}
                      />
                    </SubTableCell>
                  </SubTableRow>
                )}
              </React.Fragment>
            );
          })}
        </TableBody>
      </TableContainer>
    </>
  );
};

export default Table;

// Styled-components

const TableContainer = styled.table`
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
  background-color: #252b37;
`;

const TableHead = styled.thead``;

const TitleTableRow = styled.tr`
  height: 30px;
  margin: 5px 0 0;
  padding: 6px 263px 6px 58px;
  background-color: #2c3340;
`;

const TableRow = styled.tr`
  cursor: pointer;
  height: 64px;
  margin: 64px 0 0;
  padding: 15px 238px 15px 20px;
  background-color: #1e2530;
  /* 클릭 시 텍스트 색상 변경 */
  color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};

  &:hover {
    /* hover 시 색상 변경 등 추가 */
  }
`;

const TableHeader = styled.th`
  height: 18px;
  margin: 0 110px 0 0;
  font-family: Pretendard;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  color: #acafb8;
`;

const TableBody = styled.tbody``;

const AccordionButtonCell = styled.td`
  border-bottom: solid 1px #171d25;
  padding: 0 0 0 20px;
  width: 3.5%;
`;

const PatientTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};
`;

const PatientName = styled.div`
  height: 18px;
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};
`;

const PatientIdInfo = styled.div`
  display: flex;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #acafb8;
`;

const StudyTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};
`;

const StudyDescription = styled.div`
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};
`;

const StudyIdDate = styled.div`
  display: flex;
  gap: 5px;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #acafb8;
`;

const StatusTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #acafb8;
`;

const TimestampTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  .timeStamp {
    height: 18px;
    font-family: Pretendard;
    font-size: 14px;
    font-weight: 500;
    color: #d0d0d0;
  }
`;

const SubTableRow = styled.tr`
  background-color: #252b;
`;
