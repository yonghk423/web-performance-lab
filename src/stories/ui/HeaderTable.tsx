import React, { useState, useCallback } from "react";
import styled from "styled-components";
import TableAccordionbutton from "../Icon/TableAccordionIcon";
import Accordion from "./Accordion";

const HeaderTable = ({ mockData }) => {
  const removeDuplicates = useCallback((arr) => [...new Set(arr)], []);

  return (
    <>
      <TableContainer>
        <TableHead>
          <TitleTableRow>
            <TableHeader>Tag</TableHeader>
            <TableHeader>Meaning</TableHeader>
            <TableHeader>Value</TableHeader>
          </TitleTableRow>
        </TableHead>
        <TableBody>
          {mockData.map((el) => {
            return (
              <React.Fragment key={el.key}>
                <TableRow>
                  <TagTableCell>{el.tag}</TagTableCell>
                  <MeaningTableCell>{el.meaning}</MeaningTableCell>
                  <ValueTableCell>{el.value}</ValueTableCell>
                </TableRow>
              </React.Fragment>
            );
          })}
        </TableBody>
      </TableContainer>
    </>
  );
};

export default HeaderTable;

//font-family: Pretendard; 지정은 전부 개선 후에 진행

const TableContainer = styled.table`
  border-collapse: separate; /* border-collapse를 separate로 변경 */
  border-spacing: 0; /* 셀 간의 간격을 0으로 설정 */
  width: 100%;
`;

const TableHead = styled.thead``;

const TitleTableRow = styled.tr`
  height: 30px;
  margin: 50px 0 0;
  padding: 7px 75px 7px 20px;
  background-color: #2c3340;
`;

const TableRow = styled.tr`
  height: 64px;
  margin: 64px 0 0;
  padding: 15px 238px 15px 20px;
  background-color: #1e2530;

  &:hover {
    /* background-color: #fafafa; */
  }
`;

const TableHeader = styled.th`
  height: 18px;
  margin: 0 110px 0 0;
  font-family: Pretendard;
  font-size: 13px;
  font-weight: 500;
  font-stretch: normal;
  font-style: normal;
  line-height: 1.38;
  letter-spacing: normal;
  text-align: left;
  color: #acafb8;
`;

const TableBody = styled.tbody``;

const AccordionButtonCell = styled.td`
  border-bottom: solid 1px #171d25;
  display: flex;
  justify-content: center;
  /* border: 1px solid red; */
`;

const TagTableCell = styled.td`
  /* border: 1px solid red; */
  /* width: 60px; */
  height: 16px;
  align-self: stretch;
  /* flex-grow: 0; */
  margin: 0 58px 0 0;
  font-family: Pretendard;
  font-size: 12px;
  font-weight: 500;
  font-stretch: normal;
  font-style: normal;
  line-height: 1.33;
  letter-spacing: normal;
  text-align: left;
  color: #acafb8;

  border-bottom: solid 1px #171d25;
`;

const PatientName = styled.div`
  /* width: 69px; */
  height: 18px;
  flex-grow: 0;
  /* margin: 0 83px 2px 20px; */
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  font-stretch: normal;
  font-style: normal;
  line-height: 1.29;
  letter-spacing: normal;
  text-align: left;
  color: #fff;
`;

const PatientIdInfo = styled.div`
  display: flex;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  font-stretch: normal;
  font-style: normal;
  line-height: 1.4;
  letter-spacing: normal;
  text-align: left;
  color: #acafb8;

  .patientId {
    /* width: 28px; */
    height: 14px;
    flex-grow: 0;
    font-family: Pretendard;
    font-size: 10px;
    font-weight: 500;
    font-stretch: normal;
    font-style: normal;
    line-height: 1.4;
    letter-spacing: normal;
    text-align: left;
    color: #acafb8;
  }
  .patientSex {
    /* width: 13px; */
    height: 14px;
    flex-grow: 0;
    font-family: Pretendard;
    font-size: 10px;
    font-weight: 500;
    font-stretch: normal;
    font-style: normal;
    line-height: 1.4;
    letter-spacing: normal;
    text-align: left;
    color: #b8b3ac;
  }
`;

const MeaningTableCell = styled.td`
  /* border: 1px solid red; */
  /* border: 1px solid red; */
  /* width: 60px; */
  height: 16px;
  align-self: stretch;
  /* flex-grow: 0; */
  margin: 0 58px 0 0;
  font-family: Pretendard;
  font-size: 12px;
  font-weight: 500;
  font-stretch: normal;
  font-style: normal;
  line-height: 1.33;
  letter-spacing: normal;
  text-align: left;
  color: #acafb8;

  border-bottom: solid 1px #171d25;
`;

const StudyDescription = styled.div`
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  font-stretch: normal;
  font-style: normal;
  line-height: 1.29;
  letter-spacing: normal;
  text-align: left;
  color: #fff;
`;

const StudyIdDate = styled.div`
  /* height: 14px; */
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  font-stretch: normal;
  font-style: normal;
  line-height: 1.4;
  letter-spacing: normal;
  text-align: left;
  color: #acafb8;
`;

const ValueTableCell = styled.td`
  /* border: 1px solid red; */
  border-bottom: solid 1px #171d25;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  font-stretch: normal;
  font-style: normal;
  line-height: 1.4;
  letter-spacing: normal;
  text-align: left;
  color: #acafb8;
`;

const TimestampTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  .timeStamp {
    height: 18px;
    font-family: Pretendard;
    font-size: 14px;
    font-weight: 500;
    font-stretch: normal;
    font-style: normal;
    line-height: 1.29;
    letter-spacing: normal;
    text-align: left;
    color: #fff;
  }
`;
