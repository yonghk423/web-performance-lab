import React, { Suspense, lazy, useEffect } from "react";
import styled from "styled-components";
import {
  useTransaction,
  useSeries,
  useSeriesTimestamps,
} from "@/react-query-hook";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import TableOption from "@/features/Worklist/components/TableOption";
import CurrentViewHeader from "@/component/CurrentViewHeader";

import useStore from "@/store/store";
import WorklistSidePanel from "@/features/Worklist/components/WorklistSidePanel";
import { useUserInfo } from "@/react-query-hook";
import { Alert } from "antd";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import WorklistTable from "@/features/Worklist/components/WorklistTable";
import aiSolutions from "@/assets/aiSolutions.json";
import dcmjs from "dcmjs";
import { checkHiddenSeries } from "@/features/Worklist/services/checkHiddenSeries";
import { useQueryClient } from "@tanstack/react-query";

const { DicomMetaDictionary } = dcmjs.data;
const TransactionConfigModal = lazy(() =>
  import("@/features/Transaction/components/TransactionConfigModal")
);

const Worklist = () => {
  const { data: series, isFetching: isSeriesFetching } = useSeries();

  const { data: transactions, isFetching: isTransactionsFetching } =
    useTransaction();
  const { data: seriesTimestamps, isFetching: isSeriesTimestampsFetching } =
    useSeriesTimestamps();
  const { data: userInfo } = useUserInfo();
  const navigate = useNavigate();

  const {
    setSeriesTableDict,
    setStudyTableList,
    setSeriesTransactionDict,
    setStudyTransactionDict,
    setSeriesTimestampDict,
    setSeriesRecentUpdateDict,
    setStudyRecentUpdateDict,
    filters,
    worklistSort,
    configModal,
    setIsDemo,
    setSelectedStudyIndex,
    dataSources,
  } = useStore();

  const queryClient = useQueryClient();

  useEffect(() => {
    queryClient.invalidateQueries({
      queryKey: ["transaction"],
    });
    queryClient.invalidateQueries({ queryKey: ["series"] });
    queryClient.invalidateQueries({
      queryKey: ["SeriesTimestamps"],
    });
  }, []);

  useEffect(() => {
    if (
      isSeriesFetching ||
      isTransactionsFetching ||
      isSeriesTimestampsFetching ||
      !series
    )
      return;

    const _series = series.map(DicomMetaDictionary.naturalizeDataset);
    let seriesTableDict = _series.reduce((acc, curr) => {
      if (!acc[curr.StudyInstanceUID]) {
        acc[curr.StudyInstanceUID] = [];
      }
      acc[curr.StudyInstanceUID].push(curr);
      return acc;
    }, {});

    Object.values(seriesTableDict).forEach((instances) => {
      instances.sort((a, b) => Number(a.SeriesNumber) - Number(b.SeriesNumber));
    });

    let studyTableList = Object.keys(seriesTableDict).map(
      (studyInstanceUID) => {
        return {
          StudyInstanceUID: studyInstanceUID,
          StudyDescription:
            seriesTableDict[studyInstanceUID][0].StudyDescription,
          StudyDate: seriesTableDict[studyInstanceUID][0].StudyDate,
          AccessionNumber: seriesTableDict[studyInstanceUID][0].AccessionNumber,
          PatientName:
            seriesTableDict[studyInstanceUID][0].PatientName?.toString(),
          PatientID: seriesTableDict[studyInstanceUID][0].PatientID,
          PatientSex: seriesTableDict[studyInstanceUID][0].PatientSex,
          SeriesInstanceUID:
            seriesTableDict[studyInstanceUID][0].SeriesInstanceUID,
        };
      }
    );

    const studyTransactionDict = transactions.reduce((acc, curr) => {
      const studyInstanceUID = curr.input[0].study_instance_uid;
      if (!acc[studyInstanceUID]) {
        acc[studyInstanceUID] = {
          transactionList: [],
          statusList: [],
          appList: [],
        };
      }
      acc[studyInstanceUID].transactionList.push(curr);
      if (
        !acc[studyInstanceUID].statusList.find(
          (status) => status.status === curr.status
        )
      ) {
        acc[studyInstanceUID].statusList.push({
          status: curr.status,
          count: 1,
        });
      } else {
        acc[studyInstanceUID].statusList.find(
          (status) => status.status === curr.status
        ).count++;
      }

      if (
        !acc[studyInstanceUID].appList.includes(
          curr.process[curr.process.length - 1].app_name
        )
      ) {
        acc[studyInstanceUID].appList.push(
          curr.process[curr.process.length - 1].app_name
        );
      }

      acc[studyInstanceUID].appList.sort((a, b) => {
        return (
          aiSolutions.find((app) => app.app_name === a)?.id -
          aiSolutions.find((app) => app.app_name === b)?.id
        );
      });

      return acc;
    }, {});

    let _seriesTableDict = {};
    Object.entries(seriesTableDict).forEach(
      ([studyInstanceUID, seriesList]) => {
        const seriesUIDs = seriesList.map((series) => series.SeriesInstanceUID);
        const filteredSeries = seriesList.filter(
          (series) =>
            !checkHiddenSeries(
              seriesUIDs,
              studyTransactionDict[studyInstanceUID]?.transactionList || [],
              series.SeriesInstanceUID,
              series
            )
        );
        _seriesTableDict[studyInstanceUID] = filteredSeries;
      }
    );
    seriesTableDict = _seriesTableDict;

    // input 영상으로 CT.AI 를 실행하여 output 영상 생성
    // output 영상으로 Metabo 실행하여 report 영상 생성
    // 이때 Metabo transaction 은 input 영상에 같이 잡혀야 함.
    // 즉, CT.AI 로 실행한 케이스를 먼저 뽑고, output 영상을 input uid 로 치환하는 맵핑 테이블이 있어야 함
    const mappingTable = transactions.reduce((acc, curr) => {
      if (
        curr.process.length === 1 &&
        curr.process[0].app_name === "ClariCT.AI"
      ) {
        acc[curr.output?.[0]?.series_instance_uid] =
          curr.input[0].series_instance_uid;
      }
      return acc;
    }, {});

    const seriesTransactionDict = transactions.reduce((acc, curr) => {
      let seriesInstanceUID = curr.input[0].series_instance_uid;
      if (mappingTable[seriesInstanceUID]) {
        seriesInstanceUID = mappingTable[seriesInstanceUID];
      }
      if (!acc[seriesInstanceUID]) {
        acc[seriesInstanceUID] = {
          transactionList: [],
          groupedByApp: [],
        };
      }
      acc[seriesInstanceUID].transactionList.push(curr);
      if (
        !acc[seriesInstanceUID].groupedByApp.find(
          (app) =>
            app.appName === curr.process[curr.process.length - 1].app_name
        )
      ) {
        acc[seriesInstanceUID].groupedByApp.push({
          appName: curr.process[curr.process.length - 1].app_name,
          transactionList: [curr],
        });
      } else {
        acc[seriesInstanceUID].groupedByApp
          .find(
            (app) =>
              app.appName === curr.process[curr.process.length - 1].app_name
          )
          .transactionList.push(curr);
      }
      acc[seriesInstanceUID].groupedByApp.sort((a, b) => {
        return (
          aiSolutions.find((app) => app.app_name === a.appName)?.id -
          aiSolutions.find((app) => app.app_name === b.appName)?.id
        );
      });
      return acc;
    }, {});

    const seriesTimestampDict = seriesTimestamps.reduce((acc, curr) => {
      if (!acc[curr.series_instance_uid]) {
        acc[curr.series_instance_uid] = curr.create_or_update_at * 1000;
      }
      return acc;
    }, {});

    const seriesRecentUpdateDict = _series.reduce((acc, curr) => {
      const seriesInstanceUID = curr.SeriesInstanceUID;
      if (seriesTransactionDict[seriesInstanceUID]) {
        const seriesRecentUpdate = seriesTransactionDict[
          seriesInstanceUID
        ].transactionList.reduce((acc, curr) => {
          const lastOfThis = curr.history.reduce((acc, curr) => {
            if (dayjs(curr.datetime).isAfter(acc)) {
              return curr.datetime;
            }
            return acc;
          }, 0);
          if (dayjs(lastOfThis).isAfter(acc)) {
            return lastOfThis;
          }
          return acc;
        }, 0);

        // TODO: 국가 별로 시간 조정
        acc[seriesInstanceUID] = dayjs(seriesRecentUpdate)
          .add(9, "hours")
          .format("YY-MM-DD HH:mm");
        return acc;
      }

      if (seriesTimestampDict[seriesInstanceUID]) {
        acc[seriesInstanceUID] = dayjs(
          seriesTimestampDict[seriesInstanceUID]
        ).format("YY-MM-DD HH:mm");
        return acc;
      }

      acc[seriesInstanceUID] = "Unknown";
      return acc;
    }, {});

    const studyRecentUpdateDict = Object.entries(seriesTableDict).reduce(
      (acc, [studyInstanceUID, seriesList]) => {
        const myRecent = seriesList.reduce((acc2, curr) => {
          if (seriesRecentUpdateDict[curr.SeriesInstanceUID] !== "Unknown") {
            if (acc2 === "Unkown") {
              acc2 = seriesRecentUpdateDict[curr.SeriesInstanceUID];
            } else {
              if (
                dayjs(
                  "20" + seriesRecentUpdateDict[curr.SeriesInstanceUID]
                ).isAfter(dayjs("20" + acc2))
              ) {
                acc2 = seriesRecentUpdateDict[curr.SeriesInstanceUID];
              }
            }
          }
          return acc2;
        }, "Unkown");
        acc[studyInstanceUID] = myRecent;
        return acc;
      },
      {}
    );

    // filter
    studyTableList = studyTableList.filter((study) => {
      if (filters.aiService) {
        if (
          studyTransactionDict[study.StudyInstanceUID]?.appList.includes(
            filters.aiService
          )
        ) {
          return true;
        }
        return false;
      }
      if (filters.lastUpdatedStartDate && filters.lastUpdatedEndDate) {
        return (
          dayjs("20" + studyRecentUpdateDict[study.StudyInstanceUID]).isAfter(
            dayjs(filters.lastUpdatedStartDate)
          ) &&
          dayjs("20" + studyRecentUpdateDict[study.StudyInstanceUID]).isBefore(
            dayjs(filters.lastUpdatedEndDate)
          )
        );
      }
      return true;
    });

    // sort
    studyTableList.sort((a, b) => {
      if (worklistSort === "Last Update" || !worklistSort) {
        const diff = dayjs(
          "20" + studyRecentUpdateDict[b.StudyInstanceUID]
        ).diff(dayjs("20" + studyRecentUpdateDict[a.StudyInstanceUID]));
        return diff > 0 ? 1 : -1;
      }

      if (worklistSort === "AI Service") {
        const aAppScore =
          studyTransactionDict[a.StudyInstanceUID]?.appList.reduce(
            (acc, curr) => {
              const app = aiSolutions.find((app) => app.app_name === curr);
              if (app?.id < acc) {
                return app?.id;
              }
              return acc;
            },
            1000
          ) || 1000;

        const bAppScore =
          studyTransactionDict[b.StudyInstanceUID]?.appList.reduce(
            (acc, curr) => {
              const app = aiSolutions.find((app) => app.app_name === curr);
              if (app?.id < acc) {
                return app?.id;
              }
              return acc;
            },
            1000
          ) || 1000;
        return aAppScore > bAppScore ? 1 : -1;
      }
    });
    setStudyTableList(studyTableList);
    setSeriesTableDict(seriesTableDict);
    setSeriesTransactionDict(seriesTransactionDict);
    setStudyTransactionDict(studyTransactionDict);

    setSeriesTimestampDict(seriesTimestampDict);
    setSeriesRecentUpdateDict(seriesRecentUpdateDict);
    setStudyRecentUpdateDict(studyRecentUpdateDict);
  }, [
    isSeriesFetching,
    isTransactionsFetching,
    isSeriesTimestampsFetching,
    filters,
    worklistSort,
    series,
    transactions,
    seriesTimestamps,
  ]);

  useEffect(() => {
    setIsDemo(false);
    setStudyTableList([]);
    setSelectedStudyIndex(null);
    return () => {
      setStudyTableList([]);
      setSelectedStudyIndex(null);
    };
  }, []);

  return (
    <Container>
      {userInfo?.is_active == false && (
        <>
          <Alert
            message={
              <span>
                Your account is currently in demo mode. Please checkout{" "}
                <span
                  style={{
                    color: "#0081af",
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                  onClick={() => navigate("/demo")}
                >
                  demo page
                </span>{" "}
                while waiting for the admin to approve your account.
              </span>
            }
            banner
            type="warning"
          />
          <div>
            <ModalOverlay />
          </div>
        </>
      )}
      {userInfo?.is_active && dataSources.length === 0 && (
        <>
          <Alert
            message={
              <span>
                No data sources are available. Please check with the
                administrator.
              </span>
            }
            banner
            type="warning"
          />
          <ModalOverlay />
        </>
      )}
      <Wrapper>
        <PanelGroup direction="horizontal">
          <WorkListContainer
            $isActive={userInfo?.is_active !== false && dataSources.length > 0}
          >
            <Panel defaultSizePercentage={65}>
              <div className="workListContent">
                <CurrentViewHeader />
                <TableOption />
                <WorklistTable />
              </div>
            </Panel>
            <PanelResizeHandle className="panel-resize-horizontalHandle" />
            <Panel defaultSizePercentage={35}>
              <WorklistSidePanel />
            </Panel>
          </WorkListContainer>
        </PanelGroup>
        {configModal.isOpen && (
          <Suspense fallback={null}>
            <TransactionConfigModal />
          </Suspense>
        )}
      </Wrapper>
    </Container>
  );
};

export default Worklist;

const Container = styled.div`
  height: -webkit-fill-available;
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
`;

const Wrapper = styled.div`
  height: -webkit-fill-available;
  display: flex;
  flex: 1;
  overflow: hidden;
`;

const WorkListContainer = styled.div<{ $isActive: boolean }>`
  pointer-events: ${({ $isActive }) => !$isActive && "none"};
  display: flex;
  flex: 1;
  width: 100%;

  .workListContent {
    display: flex;
    flex: 1;
    flex-direction: column; /* 세로 정렬 */
    width: 100%; /* 부모의 전체 너비를 차지 */
    height: 100%; /* 부모의 전체 높이를 차지 */
    overflow: hidden; /* 넘치는 컨텐츠는 숨김 */
  }

  .footer {
    flex-shrink: 0; /* Footer는 크기가 줄어들지 않음 */
  }

  .workListDetailInfoContent {
    display: flex;
    flex: 1;
    flex-direction: column;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background-color: #6fc039;
  }

  .workListDetailInfo {
    display: flex;
    flex: 1; /* 나머지 공간을 차지 */
    flex-direction: column; /* 세로 정렬 */
    overflow: hidden; /* 넘치는 컨텐츠는 숨김 */

    .detailInfoWorkspace {
      width: 100%;
      // height: 60%;
      background-color: #0011ff;
    }

    .detailInfoHeaderTable {
      display: flex;
      flex: 1; /* 나머지 공간을 차지 */
      overflow: auto; /* 테이블이 공간을 차지하되 스크롤 가능하도록 */
      width: 100%;
      // height: 40%;
      background-color: #1e2530;
    }
  }

  .panel-resize-horizontalHandle {
    background-color: #141b26;
    width: 6px;
    cursor: ew-resize;
    position: relative;
    transition: background 0.3s ease-in-out;
  }

  .panel-resize-horizontalHandle::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 5px;
    height: 20px;
    background-color: #acafb8;
    border-radius: 2px;
    opacity: 1; /* 항상 보이도록 변경 */
  }

  .panel-resize-horizontalHandle:hover {
    background-color: #293850;
  }
`;

const ModalOverlay = styled.div`
  position: absolute;
  width: 100%;
  height: -webkit-fill-available;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  pointer-events: none;
`;
