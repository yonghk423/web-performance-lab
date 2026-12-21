import React, { useCallback, useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import useStore from "@/store/store"; // zustand store를 import 합니다.
import useApiClient from "@/api/ApiContainer";
import { useMetaData } from "@/react-query-hook/useMetaData.tsx";
import checkError from "@/assets/checkError.png";
import checkComplete from "@/assets/checkComplete.png";
import wait from "@/assets/wait.png";
import processing from "@/assets/processing.png";
import { useDataSourceId } from "@/hooks";
import WorklistService from "@/features/Worklist/services/WorklistService";
import { useRendered } from "@/react-query-hook";
// import { Skeleton } from "antd";
import { Skeleton } from "@radix-ui/themes";

const SeriesListTable = ({ studyInstanceUID }) => {
  const {
    isDemo,
    selectedSeriesIndex,
    setSelectedSeriesIndex,
    seriesTableDict,
    seriesRecentUpdateDict,
    seriesTransactionDict,
    mergeStudyMetaDataFrame,
    seriesThumbnailInstanceUIDs,
    setSeriesThumbnailInstanceUIDs,
  } = useStore();
  let { dataSourceId } = useDataSourceId();
  if (isDemo) dataSourceId = "demo";

  const worklistService = useMemo(() => new WorklistService(), []);

  // API 데이터 호출
  const { data: metaData, isFetching: isMetaDataFetching } =
    useMetaData(studyInstanceUID);

  // 상태 아이콘 렌더링 함수 메모이제이션
  const renderStatusIcon = useCallback((status) => {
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
  }, []);

  useEffect(() => {
    if (isMetaDataFetching || !metaData?.data) return;
    const df = worklistService.jsonToDataFrame(metaData.data);
    mergeStudyMetaDataFrame(studyInstanceUID, df);
    const groupBySeries = df.groupby(["SeriesInstanceUID"]);
    let seriesUIDs = Object.keys(groupBySeries.colDict);
    seriesUIDs.forEach((uid) => {
      const thisSeries = groupBySeries.getGroup([uid]);
      const sortedSeries = [...thisSeries.$data.map((l) => l[3])].sort(
        (a, b) => a.InstanceNumber - b.InstanceNumber
      );
      const sample = sortedSeries[Math.floor(sortedSeries.length / 2)];
      if (seriesThumbnailInstanceUIDs[sample.SeriesInstanceUID]) return;
      setSeriesThumbnailInstanceUIDs((prev) => ({
        ...prev,
        [sample.SeriesInstanceUID]: sample.SOPInstanceUID,
      }));
    });
  }, [metaData, isMetaDataFetching]);

  const ThumbnailImage = ({ studyUID, seriesUID, instanceUID, instance }) => {
    const { data: rendered } = useRendered(
      studyUID,
      seriesUID,
      instanceUID,
      instance
    );
    if (!["CT", "PT", "MR", "CR", "DX", "MG"].includes(instance.Modality)) {
      return <EmptyThumbnail />;
    }
    if (!rendered)
      return (
        <SkeletonWrapper>
          <SkeletonThumbnail />
        </SkeletonWrapper>
      );
    return <SeriesImg key={instanceUID} src={rendered} alt={seriesUID} />;
  };

  return (
    <RootContainer>
      <TableContainer>
        <TableHead>
          <TitleTableRow>
            <AccordionHeader>{/* 버튼 영역 */}</AccordionHeader>
            <ImageHeader>Image</ImageHeader>
            <SeriesHeader>Series</SeriesHeader>
            <WorkflowHeader>Workflow</WorkflowHeader>
            <LastUpdateHeader>Last update</LastUpdateHeader>
          </TitleTableRow>
        </TableHead>
        <TableBody>
          {seriesTableDict[studyInstanceUID].map((el, index) => {
            const isSelected = selectedSeriesIndex === index;
            return (
              <React.Fragment key={el.SeriesInstanceUID}>
                <TableRow
                  $isSelected={isSelected}
                  onClick={() => {
                    setSelectedSeriesIndex(index);
                  }}
                >
                  <AccordionButtonCell></AccordionButtonCell>
                  <ImgTableCell>
                    <ThumbnailImage
                      key={
                        el.SeriesInstanceUID +
                        seriesThumbnailInstanceUIDs[el.SeriesInstanceUID]
                      }
                      studyUID={studyInstanceUID}
                      seriesUID={el.SeriesInstanceUID}
                      instanceUID={
                        seriesThumbnailInstanceUIDs[el.SeriesInstanceUID]
                      }
                      instance={el}
                    />
                  </ImgTableCell>
                  <SeriesTableCell>
                    <SeriesDescription>
                      {el.SeriesDescription}
                    </SeriesDescription>
                    <SeriesData>
                      <div>{el.SeriesNumber}</div>
                      <div>&nbsp;|&nbsp;</div>
                      <div>{el.Modality}</div>
                    </SeriesData>
                  </SeriesTableCell>
                  <StatusTableCell>
                    {seriesTransactionDict[
                      el.SeriesInstanceUID
                    ]?.groupedByApp.map((app, idx) => (
                      <div
                        className="statusWrapper"
                        key={`${el.key}-${app.transactionList[0].id}`}
                        style={{ position: "relative" }}
                      >
                        <div className="statusBox">
                          {renderStatusIcon(app.transactionList[0].status)}
                          <div>{app.appName}</div>
                        </div>
                        {app.transactionList.length > 1 && (
                          <div>
                            <CountBadge>
                              {app.transactionList.length}
                            </CountBadge>
                          </div>
                        )}
                      </div>
                    ))}
                  </StatusTableCell>
                  <LastUpdateTableCell>
                    <div className="timeStamp">
                      {seriesRecentUpdateDict[el.SeriesInstanceUID]}
                    </div>
                  </LastUpdateTableCell>
                </TableRow>
              </React.Fragment>
            );
          })}
        </TableBody>
      </TableContainer>
    </RootContainer>
  );
};

export default SeriesListTable;

// Styled components for styling the table
const RootContainer = styled.div`
  padding: 0px 20px 10px 20px;
`;

const TableContainer = styled.table`
  width: 100%;
  table-layout: fixed;
  overflow: hidden;

  border-spacing: 0;
  border-collapse: separate;
  border-radius: 5px;
`;

const TableHead = styled.thead``;

const TitleTableRow = styled.tr`
  height: 30px;
  background-color: #2c3340;
`;

const TableRow = styled.tr<{ $isSelected: boolean }>`
  height: 60px;
  background-color: ${({ $isSelected }) =>
    $isSelected ? "#00384c" : "#141b26"};
  cursor: pointer;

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
  color: #d0d0d0;
`;

const AccordionHeader = styled(TableHeader)`
  width: 30px;
`;
const ImageHeader = styled(TableHeader)`
  width: 50%;
`;
const SeriesHeader = styled(TableHeader)`
  width: 100%;
`;
const WorkflowHeader = styled(TableHeader)`
  width: 220px;
`;
const LastUpdateHeader = styled(TableHeader)`
  width: 130px;
`;

const TableBody = styled.tbody``;

const AccordionButtonCell = styled.td`
  border-bottom: solid 1px #171d25;
  width: 30px;
`;

const ImgTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  width: 200px;
`;

const SeriesImg = styled.img`
  width: 60px;
  height: 60px;
  border-radius: 5px;
  background-color: #000000;
  background-size: cover;
  background-position: center;
  border: solid 1px rgba(255, 255, 255, 0.5);
  object-fit: cover;
`;

const EmptyThumbnail = styled.div`
  width: 60px;
  height: 60px;
  background-color: #2c2c2c;
  border-radius: 4px;
`;

const SeriesImgDiv = styled.div`
  width: 60px;
  height: 60px;
  // width: 36px;
  // height: 36px;
  border-radius: 5px;
  background-color: #000000;
  background-size: cover;
  background-position: center;
  border: solid 1px rgba(255, 255, 255, 0.5);
`;

const SeriesTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  width: 400px;
`;

const SeriesDescription = styled.div`
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  color: #d0d0d0;
`;

const SeriesData = styled.div`
  display: flex;
  gap: 5px;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #d0d0d0;
`;

const StatusTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #d0d0d0;
  .statusWrapper {
    display: flex;
    padding: 4px 8px;
    display: inline-flex;
    border-radius: 3px;
    margin: 5px;

    background-color: #3f4859;
    gap: 5px;
    .statusBox {
      display: flex;
      gap: 5px;
      align-items: center;
    }
  }
  width: 200px;
`;

const LastUpdateTableCell = styled.td`
  border-bottom: solid 1px #171d25;
  .timeStamp {
    height: 18px;
    font-family: Pretendard;
    font-size: 14px;
    font-weight: 500;
    color: #d0d0d0;
  }
  width: 80px;
`;

const CountBadge = styled.div`
  /* background-color: red;
  color: white;
  border-radius: 50%;
  width: 18px;
  height: 18px;
  text-align: center;
  font-size: 12px;
  position: absolute;
  top: -10px;
  right: -10px; */
`;

const SkeletonWrapper = styled.div`
  width: 60px;
  height: 60px;
  display: flex;
  backgroundColor: "black",
  opacity: 0.5,
`;

const SkeletonThumbnail = styled(Skeleton)`
  width: 60px;
  height: 60px;
  border-radius: 4px;
  background: linear-gradient(90deg, #2c2c2c 25%, #3a3a3a 50%, #2c2c2c 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;

  @keyframes shimmer {
    0% {
      background-position: 200% 0;
    }
    100% {
      background-position: -200% 0;
    }
  }
`;
