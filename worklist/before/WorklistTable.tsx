import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import useStore from "@/store/store";
import styled from "styled-components";
import TableAccordionIcon from "./TableAccordionIcon";
import checkError from "@/assets/checkError.png";
import checkComplete from "@/assets/checkComplete.png";
import wait from "@/assets/wait.png";
import processing from "@/assets/processing.png";

import genderFemale from "@/assets/genderFemale.png";
import genderMale from "@/assets/genderMale.png";
import { useQueryClient } from "@tanstack/react-query";
import NoData from "@/component/NoData";
import { useDataSourceId } from "@/hooks";
import {
  useSeries,
  useSeriesTimestamps,
  useTransaction,
} from "@/react-query-hook";
import WorkListPagination from "./WorkListPagination";

const SeriesListTable = lazy(() => import("./SeriesListTable"));

function usePrevious(value) {
  const currentRef = useRef(value);
  const previousRef = useRef();
  if (currentRef.current !== value) {
    previousRef.current = currentRef.current;
    currentRef.current = value;
  }
  return previousRef.current;
}

let previousSelectedStudyIndex;

const WorklistTable = () => {
  // server state
  const { isFetching: isSeriesFetching } = useSeries();
  const { isFetching: isTransactionsFetching } = useTransaction();
  const { isFetching: isSeriesTimestampsFetching } = useSeriesTimestamps();

  // global state
  const {
    selectedStudyIndex,
    setSelectedStudyIndex,
    isDemo,
    studyTableList,
    studyRecentUpdateDict,
    studyTransactionDict,
    filters,
  } = useStore();

  const [itemsPerPage, setItemsPerPage] = useState(10); // 페이지 크기 상태 추가
  const totalPages = Math.ceil(studyTableList.length / itemsPerPage); // 총 페이지 수 계산
  const [currentPage, setCurrentPage] = useState(1);

  const paginatedStudyList = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return studyTableList.slice(startIndex, startIndex + itemsPerPage);
  }, [studyTableList, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  let { dataSourceId } = useDataSourceId();
  if (isDemo) dataSourceId = "demo";
  const queryClient = useQueryClient(); // 추가
  const loading =
    isSeriesFetching || isTransactionsFetching || isSeriesTimestampsFetching;

  const selectedStudyUID = useMemo(
    () => studyTableList[selectedStudyIndex]?.StudyInstanceUID,
    [studyTableList, selectedStudyIndex]
  );

  // transaction 전 선택했던 studyUID 를 transaction 후에도 따라도록
  const previousSelectedStudyUID = usePrevious(selectedStudyUID);
  const previousStudyTableList = usePrevious(studyTableList);
  useEffect(() => {
    if (
      previousStudyTableList?.[0]?.StudyInstanceUID !==
        studyTableList[0]?.StudyInstanceUID &&
      previousSelectedStudyUID !== selectedStudyUID
    ) {
      const index = studyTableList.findIndex(
        (s) => s.StudyInstanceUID === previousSelectedStudyUID
      );
      if (index !== -1) {
        setSelectedStudyIndex(index);
      }
    }
  }, [studyTableList]);

  useEffect(() => {
    if (selectedStudyUID == null) return;
    // TODO: 매번 refetch 할지 검토
    queryClient.refetchQueries({
      queryKey: ["metaData", selectedStudyUID, dataSourceId],
      exact: true,
    });
  }, [selectedStudyUID, isDemo]);

  const handleStudyClick = useCallback(
    (index: number) => {
      const totalIndex = itemsPerPage * (currentPage - 1) + index;

      setSelectedStudyIndex(
        selectedStudyIndex === totalIndex ? null : totalIndex
      );
    },
    [studyTableList, currentPage, itemsPerPage, selectedStudyIndex]
  );

  const renderStatusIcon = (status) => {
    switch (status) {
      case "COMPLETED":
        return <img src={checkComplete} alt="Completed" />;
      case "ERROR":
      case "FAILED":
      case "CANCELED":
        return <img src={checkError} alt="Error" />;
      case "SCHEDULED":
        return <img src={wait} alt="Scheduled" />;
      case "IN PROGRESS":
        return <img src={processing} alt="In Progress" />;
      default:
        return null;
    }
  };

  const renderGenderIcon = (sex) => {
    switch (sex) {
      case "M":
        return <img src={genderMale} alt="Male" className="patientSex" />;
      case "F":
        return <img src={genderFemale} alt="Female" className="patientSex" />;
      default:
        return <div className="patientSex">{sex || "Unknown"}</div>;
    }
  };

  return (
    <RootContainer>
      <ScrollContainer>
        <TableContainer>
          <TableHead>
            <TitleTableRow>
              <AccordionHeader>{/* 버튼 영역 */}</AccordionHeader>
              <PatientHeader>Patient</PatientHeader>
              <StudyHeader>Study</StudyHeader>
              <StatusHeader>Status</StatusHeader>
              <LastUpdateHeader>Last update</LastUpdateHeader>
            </TitleTableRow>
          </TableHead>
          <TableBody>
            {paginatedStudyList?.map((el, index) => {
              const totalIndex = itemsPerPage * (currentPage - 1) + index;
              const isExpanded = selectedStudyIndex === totalIndex;

              return (
                <React.Fragment key={el.StudyInstanceUID}>
                  <TableRow
                    onClick={() => handleStudyClick(index)}
                    $isExpanded={isExpanded}
                  >
                    <AccordionButtonCell $isExpanded={isExpanded}>
                      <TableAccordionIcon isExpanded={isExpanded} />
                    </AccordionButtonCell>
                    <PatientTableCell $isExpanded={isExpanded}>
                      <PatientName $isExpanded={isExpanded}>
                        {el.PatientName}
                      </PatientName>
                      <PatientIdInfo>
                        <div className="patientId">{el.PatientID}</div>
                        <div>&nbsp;&nbsp;|&nbsp;&nbsp;</div>
                        {/* patientSex 값을 확인하여 아이콘 렌더링 */}
                        {renderGenderIcon(el.PatientSex)}
                      </PatientIdInfo>
                    </PatientTableCell>
                    <StudyTableCell $isExpanded={isExpanded}>
                      <StudyDescription $isExpanded={isExpanded}>
                        {el.StudyDescription}
                      </StudyDescription>
                      <StudyIdDate>
                        <div>{el.AccessionNumber || "Unknown"}</div>
                        <div>&nbsp;|&nbsp;</div>
                        <div>{el.StudyDate}</div>
                      </StudyIdDate>
                    </StudyTableCell>
                    <StatusTableCell $isExpanded={isExpanded}>
                      {studyTransactionDict[
                        el.StudyInstanceUID
                      ]?.statusList.map((statusObj, idx) => (
                        <div className="statusWrapper" key={idx}>
                          <div className="status">
                            {renderStatusIcon(statusObj.status)}
                            {statusObj.status}
                          </div>
                          <div className="statusCount">
                            {statusObj.count > 1 && (
                              <div>({statusObj.count})</div>
                            )}
                          </div>
                        </div>
                      ))}
                      <div>
                        {studyTransactionDict[el.StudyInstanceUID]?.appList.map(
                          (w, i) => (
                            <React.Fragment key={i}>
                              {!!i && <>&nbsp;&nbsp;|&nbsp;&nbsp;</>}
                              <span key={i} className="poppins-semibold">
                                {w}
                              </span>
                            </React.Fragment>
                          )
                        )}
                      </div>
                    </StatusTableCell>
                    <LastUpdateTableCell $isExpanded={isExpanded}>
                      <div className="timeStamp">
                        {studyRecentUpdateDict[el.StudyInstanceUID]}
                      </div>
                    </LastUpdateTableCell>
                  </TableRow>
                  {isExpanded && (
                    <SubTableRow>
                      <SubTableCell colSpan={5}>
                        <Suspense fallback={<NoData loading />}>
                          <SeriesListTable
                            key={el.StudyInstanceUID}
                            studyInstanceUID={el.StudyInstanceUID}
                          />
                        </Suspense>
                      </SubTableCell>
                    </SubTableRow>
                  )}
                </React.Fragment>
              );
            })}
          </TableBody>
        </TableContainer>
        {studyTableList.length == 0 && <NoData loading={loading} />}
        {paginatedStudyList.length > 0 && (
          <PaginationContainer>
            <WorkListPagination
              currentPage={currentPage}
              setCurrentPage={setCurrentPage}
              itemsPerPage={itemsPerPage} // 페이지 크기 상태 전달
              setItemsPerPage={setItemsPerPage} // 페이지 크기 변경 함수 전달
              totalPages={totalPages} // 총 페이지 수를 전달
            />
          </PaginationContainer>
        )}
      </ScrollContainer>
    </RootContainer>
  );
};

export default WorklistTable;

const RootContainer = styled.section`
  display: flex;
  flex-direction: column;

  justify-content: flex-start;
  flex: 1; /* 나머지 공간을 차지 */
  overflow: auto; /* 테이블이 공간을 차지하되 스크롤 가능하도록 */
`;

const ScrollContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  min-height: 0;
  max-height: calc(100%); // 페이지네이션 높이만큼 뺌
`;

const TableContainer = styled.table`
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
  background-color: #252b37;
  table-layout: fixed;
  min-width: 600px;
`;

const TableHead = styled.thead``;

const TitleTableRow = styled.tr`
  height: 30px;
  margin: 5px 0 0;
  padding: 6px 263px 6px 58px;
  background-color: #2c3340;
`;

const TableRow = styled.tr<{ $isExpanded: boolean }>`
  cursor: pointer;
  height: 64px;
  margin: 64px 0 0;
  padding: 15px 238px 15px 20px;
  background-color: ${({ $isExpanded }) =>
    $isExpanded ? "#252b37" : "#1e2530"};
  color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};
  &:hover {
    opacity: 0.8;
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

const AccordionHeader = styled(TableHeader)`
  width: 50px;
`;

const PatientHeader = styled(TableHeader)`
  width: 50%;
`;

const StudyHeader = styled(TableHeader)`
  width: 100%;
`;

const StatusHeader = styled(TableHeader)`
  width: 220px;
`;

const LastUpdateHeader = styled(TableHeader)`
  width: 150px;
`;

const TableBody = styled.tbody``;

const AccordionButtonCell = styled.td<{ $isExpanded: boolean }>`
  border-bottom: ${({ $isExpanded }) =>
    $isExpanded ? "none" : "solid 1px #171d25"};
  padding: 0 0 0 20px;
  // width: 3.5%;
  width: 50px;
`;

const PatientTableCell = styled.td<{ $isExpanded: boolean }>`
  border-bottom: ${({ $isExpanded }) =>
    $isExpanded ? "none" : "solid 1px #171d25"};
  color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};
  width: 200px;
  :first-child {
    margin-bottom: 3px;
  }
  white-space: nowrap;
`;

const PatientName = styled.div<{ $isExpanded: boolean }>`
  height: 18px;
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const PatientIdInfo = styled.div`
  display: flex;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #acafb8;

  .patientId {
    color: #acafb8;
  }
  .patientSex {
    color: #b8b3ac;
    width: 12px;
    height: 12px;
  }
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StudyTableCell = styled.td<{ $isExpanded: boolean }>`
  border-bottom: ${({ $isExpanded }) =>
    $isExpanded ? "none" : "solid 1px #171d25"};
  color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};
  width: 400px;
  :first-child {
    margin-bottom: 3px;
  }
  white-space: nowrap;
`;

const StudyDescription = styled.div<{ $isExpanded: boolean }>`
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StudyIdDate = styled.div`
  display: flex;
  gap: 5px;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #acafb8;
`;

const StatusTableCell = styled.td<{ $isExpanded: boolean }>`
  border-bottom: ${({ $isExpanded }) =>
    $isExpanded ? "none" : "solid 1px #171d25"};
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #acafb8;
  .statusWrapper {
    color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};
    padding: 4px 8px;
    display: inline-flex;
    border-radius: 3px;
    margin-right: 10px;
    margin-bottom: 3px;
    background-color: #3f4859;
    .status {
      display: flex;
      align-items: center;
      gap: 5px;
      /* background-color: #3f4859; */
    }
    .statusCount {
      margin-left: 5px;
      /* background-color: #3f4859; */
    }
  }
  width: 200px;
`;

const LastUpdateTableCell = styled.td<{ $isExpanded: boolean }>`
  border-bottom: ${({ $isExpanded }) =>
    $isExpanded ? "none" : "solid 1px #171d25"};
  .timeStamp {
    height: 18px;
    font-family: Pretendard;
    font-size: 14px;
    font-weight: 500;
    color: ${({ $isExpanded }) => ($isExpanded ? "#00aae7" : "#d0d0d0")};
  }
  width: 200px;

  :first-child {
    margin-bottom: 3px;
  }
`;

const SubTableRow = styled.tr`
  /* height: 210px; */
`;

const SubTableCell = styled.td`
  padding: 0;
  border: none;
`;

const PaginationContainer = styled.div`
  flex-shrink: 0;
  height: 60px; // 페이지네이션 영역의 고정 높이
  padding: 10px 0;
  background-color: #252b37;
  border-top: 1px solid #171d25;
  display: flex;
  align-items: center;
  justify-content: center;
`;
