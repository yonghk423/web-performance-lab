// import { useState, useEffect } from "react";
import React, { Suspense, lazy, useMemo, useState } from "react";
import styled from "styled-components";
import workListIcon from "@/assets/workListIcon.png";
import uploadPageIcon from "@/assets/uploadPageIcon.png";
import useStore from "@/store/store";
import { useLocation } from "react-router-dom";
import uploadStatusImg from "@/assets/uploadStatus.png";
import { Progress } from "antd";
import Select from "@/component/Select";
import { useUserInfo } from "@/react-query-hook";

const FileUploadHandler = lazy(() => import("@/features/Upload/components/FileUploadHandler"));
const FileManagerModal = lazy(() => import("@/features/Worklist/components/FileManagerModal"));

const CurrentViewHeader = ({
  onAIBatchClick,
  seriesList,
  progress,
  setProgress,
  aiSolution,
  seriesAISolution,
}) => {
  const { studyTableList, dataSources, dataSourceId, setDataSourceId } =
    useStore();
  const location = useLocation();
  const { data: userInfo } = useUserInfo();
  const pathname = location.pathname;

  const [isWorkListManagerModalOpen, setIsWorkListManagerModalOpen] =
    useState(false);

  let currentIcon;

  switch (pathname) {
    case "/worklist":
      currentIcon = workListIcon;
      break;
    case "/upload":
      currentIcon = uploadPageIcon;
      break;
    default:
      currentIcon = workListIcon;
  }

  const capitalizeFirstLetter = (string) => {
    return string.charAt(0).toUpperCase() + string.slice(1);
  };

  
  const handleDataSourceChange = (selectedValue: string) => {
    if (!selectedValue) return;
    setDataSourceId(selectedValue);
    sessionStorage.setItem("selectedDataSourceId", selectedValue);
  };

  const dataSourceIdOptions = useMemo(() => {
    let targetDataSources = dataSources;
    if (userInfo?.role !== "super_admin") {
      targetDataSources = targetDataSources.filter(
        (d) => !["demo", "samples", "intermediate"].includes(d.name)
      );
    }

    const options = targetDataSources.map((item) => ({
      key: item.id,
      label: `${item.id}: ${item.name}`,
      value: item.id,
    }));
    
    if (options.length > 0 && !options.find((o) => o.key == dataSourceId)) {
      const publicDataSource = options.find((o) => o.label.includes("public"));
      if (publicDataSource) {
        handleDataSourceChange(publicDataSource.key);
      } else {
        handleDataSourceChange(options[0].key);
      }
    }

    return options;
  }, [dataSources, userInfo]);


  return (
    <>
      <HeaderContainer>
        <CurrentViewHeaderIcon src={currentIcon} alt="" />
        <HeaderTitle>
          {capitalizeFirstLetter(pathname.replace("/", ""))}
        </HeaderTitle>
        <Space />
        <StudyCountWrapper>
          {pathname.startsWith("/demo") ? (
            <h3>{studyTableList?.length} studies</h3>
          ) : null}
          {pathname.startsWith("/worklist") ? (
            <h3>{studyTableList?.length} studies</h3>
          ) : null}
          {pathname.startsWith("/upload") ? (
            <>
              <UploadButtonWrapper>
                {/* <div
                className="uploadStatus"
                key={Math.ceil(
                  Object.values(progress).reduce((acc, p) => acc + p, 0) /
                    (seriesList.length * 100)
                )}
              >
                <div style={{ fontSize: "12px", color: "#bcbecf" }}>{Math.ceil(Object.values(progress).reduce((acc, p) => acc + p, 0) / (seriesList.length*100)) || 0}%</div>
                <img
                  style={{ width: "120px", height: "4px" }}
                  src={uploadStatusImg}
                  alt=""
                />
                <Progress
                  trailColor="white"
                  style={{ color: "#2c3340" }}
                  size={"small"}
                  percent={
                    Math.ceil(
                      Object.values(progress).reduce((acc, p) => acc + p, 0) /
                        (seriesList.length)
                    ) || 0
                  }
                />
              </div> */}
              </UploadButtonWrapper>
              {dataSourceIdOptions.length > 1 && (
                <DataSourcesWrapper>
                  <DataSourceTitle>Datasource</DataSourceTitle>
                  <Select
                    options={dataSourceIdOptions}
                    value={dataSourceId || ""}
                    handleSelect={handleDataSourceChange} // 선택 시 id 값을 저장
                  />
                </DataSourcesWrapper>
              )}
              <Suspense fallback={null}>
                <FileUploadHandler onAIBatchClick={onAIBatchClick} />
              </Suspense>
            </>
          ) : null}
        </StudyCountWrapper>
      </HeaderContainer>
      {isWorkListManagerModalOpen && (
        <Suspense fallback={null}>
          <FileManagerModal
            handleClose={() => setIsWorkListManagerModalOpen(false)}
          />
        </Suspense>
      )}
    </>
  );
};

export default CurrentViewHeader;

const HeaderContainer = styled.div`
  display: flex;
  align-items: center;
  height: 50px;
  background-color: #2c3340;
  border-bottom: 2px solid #1e242e;
`;

const CurrentViewHeaderIcon = styled.img`
  color: #bcbecf;
  width: 30px;
  margin: 10px;
`;

const HeaderTitle = styled.h1`
  height: 19px;
  margin: 2px 0 3px 10px;
  font-family: Pretendard;
  font-size: 16px;
  font-weight: bold;
  font-stretch: normal;
  font-style: normal;
  line-height: normal;
  letter-spacing: normal;
  text-align: left;
  color: #bcbecf;
`;

const Space = styled.div`
  flex-grow: 1;
`;

const StudyCountWrapper = styled.div`
  display: flex;
  align-items: center;
  color: white;
  font-size: 13px;
  margin-right: 20px;
  gap: 10px;
`;

const WorkListManagerButton = styled.button`
  background-color: #003f5c; // 더 어두운 색상으로 변경했습니다.
  color: white;
  border: none;
  border-radius: 5px;
  padding: 6px 10px; // 버튼 크기를 줄였습니다.
  font-size: 12px; // 폰트 크기를 줄였습니다.
  cursor: pointer;
  transition: background-color 0.3s;

  &:hover {
    background-color: #002a3a; // 더 어두운 색상으로 변경했습니다.
  }
`;

const UploadButtonContainer = styled.div`
  cursor: pointer;
  display: flex;
  width: 100px;
  height: 30px;
  gap: 5px;
  border-radius: 5px;
  align-items: center;
  justify-content: center;
  text-align: center;
  background-color: #0081af;
`;

const UploadButtonWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  .uploadStatus {
    display: flex;
    align-items: center;
    gap: 5px;
  }
`;

const DataSourcesWrapper = styled.div`
  /* DataSourcesWrapper 스타일 */
  display: flex;
  align-items: center;
  gap: 10px;
`;

const DataSourceTitle = styled.div`
  font-family: Pretendard;
  font-size: 11px;
  font-weight: 500;
  line-height: normal;
  text-align: left;
  color: #acafb8;
`;
