import React, { useEffect } from "react";
import styled from "styled-components";
import {
  useSeries,
  useTransaction,
  useSeriesTimestamps,
} from "@/react-query-hook";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import WorkListTable from "@/features/Worklist/components/WorklistTable.tsx";
import TableOption from "@/features/Worklist/components/TableOption";
import CurrentViewHeader from "@/component/CurrentViewHeader";
import WorklistService from "@/features/Worklist/services/WorklistService";
import useStore from "@/store/store";
import WorklistSidePanel from "@/features/Worklist/components/WorklistSidePanel";
import dayjs from "dayjs";
import aiSolutions from "@/assets/aiSolutions.json";
import dcmjs from "dcmjs";

const { DicomMetaDictionary } = dcmjs.data;

const DemoWorklist = () => {
  const { data: series, isFetching: isSeriesFetching } = useSeries();
  const { data: transactions, isFetching: isTransactionsFetching } =
    useTransaction();
  const { data: seriesTimestamps, isFetching: isSeriesTimestampsFetching } =
    useSeriesTimestamps();

  const {
    isDemo,
    setIsDemo,
    setSelectedStudyIndex,
    setSeriesTableDict,
    setStudyTableList,
    setSeriesTransactionDict,
    setStudyTransactionDict,
    setSeriesTimestampDict,
    setSeriesRecentUpdateDict,
    setStudyRecentUpdateDict,
    filters,
    worklistSort,
  } = useStore();

  const worklistService = new WorklistService();

  useEffect(() => {
    if (
      isSeriesFetching ||
      isTransactionsFetching ||
      isSeriesTimestampsFetching ||
      !Array.isArray(series) ||
      !Array.isArray(transactions) ||
      !Array.isArray(seriesTimestamps)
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
        const filteredSeries = seriesList.filter(
          (series) =>
            !worklistService.checkHiddenSeries(
              seriesList.map((s) => s.SeriesInstanceUID),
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
                dayjs(seriesRecentUpdateDict[curr.SeriesInstanceUID]).isAfter(
                  acc2
                )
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

    const appOrder = {
      "ClariCT.AI": 100,
      ClariACE: 200,
      ClariQCT: 300,
      ClariVBA: 400,
      ClariOsteo: 500,
      ClariMetabo: 600,
      ClariPulmo: 700,
      ClariCardio: 800,
      ClariSIGMAM: 900,
      "ClariPET-CT": 1000,
    };
    // sort
    studyTableList.sort((a, b) => {
      let aScore = 0;
      let bScore = 0;
      aScore = a.PatientID > b.PatientID ? aScore + 10 : aScore;
      bScore = b.PatientID > a.PatientID ? bScore + 10 : bScore;
      if (String(a.PatientName).search("ClariCT.AI") == -1) {
        aScore += 20000;
      }
      if (String(b.PatientName).search("ClariCT.AI") == -1) {
        bScore += 20000;
      }
      if (studyTransactionDict[a.StudyInstanceUID]?.transactionList.length) {
        studyTransactionDict[a.StudyInstanceUID]?.appList.forEach((app) => {
          aScore += appOrder[app];
        });
      } else {
        aScore += 10000;
      }
      if (studyTransactionDict[b.StudyInstanceUID]?.transactionList.length) {
        studyTransactionDict[b.StudyInstanceUID]?.appList.forEach((app) => {
          bScore += appOrder[app];
        });
      } else {
        bScore += 10000;
      }
      return aScore - bScore;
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
    isDemo,
  ]);

  useEffect(() => {
    setStudyTableList([]);
    setSelectedStudyIndex(null);
    setIsDemo(true);
    return () => {
      setSelectedStudyIndex(null);
      setIsDemo(false);
    };
  }, []);

  return (
    <PanelGroup direction="horizontal">
      <WorkListContainer>
        <Panel defaultSizePercentage={65}>
          <div className="workListContent">
            <CurrentViewHeader />
            <TableOption />
            <WorkListTable />
          </div>
        </Panel>
        <PanelResizeHandle className="panel-resize-horizontalHandle" />
        <Panel defaultSizePercentage={35}>
          <WorklistSidePanel />
        </Panel>
      </WorkListContainer>
    </PanelGroup>
  );
};

export default DemoWorklist;

const WorkListContainer = styled.div`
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
