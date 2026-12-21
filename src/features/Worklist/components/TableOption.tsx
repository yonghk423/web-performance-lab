import React, { useEffect, useMemo, useState } from "react";
import { ChevronDownIcon } from "@radix-ui/react-icons";
import styled from "styled-components";
import Select from "@/component/Select";
import processing from "@/assets/processing.png";
import useStore from "@/store/store";
import { useWorklistSeries, useUserInfo } from "@/react-query-hook";
import { useQueryClient } from "@tanstack/react-query";
import { Switch } from "antd";
import useApiClient from "@/api/ApiContainer";

const getSessionStorageOpenState = () => {
  try {
    const sessionStorageState = sessionStorage.getItem("sessionStorageState");
    if (sessionStorageState) {
      const parsedSessionStorageState = JSON.parse(sessionStorageState);
      if (parsedSessionStorageState["optionsActiveIndex"] === 0) return 0;
    }
    return undefined;
  } catch (e) {
    console.log(e);
    return undefined;
  }
};

const TableOption = () => {
  const [activeIndex, setActiveIndex] = useState();
  const [selectedLastUpdate, setSelectedLastUpdate] = useState("");
  const [organizations, setOrganizations] = useState([]);
  const [orgDataSources, setOrgDataSources] = useState([]);
  const [selectedDataSource, setSelectedDataSource] = useState(null);
  const {
    filters,
    setFilters,
    studyTableList,
    selectedStudyIndex,
    setSelectedStudyIndex,
    dataSources,
    dataSourceId,
    setDataSourceId,
    isDemo,
    resetFilters,
    worklistSort,
    setWorklistSort,
    worklistAutoRefresh,
    setWorklistAutoRefresh,
    setStudyTableList,
    selectedOrganization,
    setSelectedOrganization,
  } = useStore();
  const studyInstanceUID = studyTableList[selectedStudyIndex]?.StudyInstanceUID;
  const { data: userInfo } = useUserInfo();
  const { refetch: refetchSeries } = useWorklistSeries();
  const apiClient = useApiClient();

  const toggleAccordion = (index) => {
    setActiveIndex(activeIndex === index ? null : index);
  };

  const [isReloading, setIsReloading] = useState(false);

  const queryClient = useQueryClient(); // 추가

  const [autoRefreshStart, setAutoRefreshStart] = useState<number | null>(null);

  const onResetStudyList = async () => {
    try {
      setIsReloading(true);
      let promises = [];
      // metadata 쿼리 무효화 및 새로운 데이터 fetch
      if (studyInstanceUID) {
        const promise1 = queryClient.invalidateQueries({
          queryKey: ["metaData", studyInstanceUID, dataSourceId],
        });
        // const promise2 = refetchMetaData(studyInstanceUID);
        promises = [promise1];
      }

      // studies 쿼리 무효화 및 새로운 데이터 fetch
      const promise3 = queryClient.invalidateQueries({
        queryKey: ["transaction"],
      });
      const promise5 = queryClient.invalidateQueries({ queryKey: ["series"] });
      const promise7 = queryClient.invalidateQueries({
        queryKey: ["SeriesTimestamps"],
      });

      promises = [...promises, promise3, promise5, promise7];
      await Promise.all(promises);
      setIsReloading(false);
    } catch (error) {
      console.error("데이터 리셋 중 오류 발생:", error);
      setIsReloading(false);
    }
  };

  const aiServiceOptions = [
    "ClariCT.AI",
    "ClariACE",
    "ClariQCT",
    "ClariVBA",
    "ClariOsteo",
    "ClariMetabo",
    "ClariPulmo",
    "ClariCardio",
    "ClariSIGMAM",
    "ClariPET-CT",
  ].map((e) => {
    return { key: e, label: e, value: e };
  });

  const dataSourceIdOptions = useMemo(() => {
    let targetDataSources = dataSources;
    if (userInfo?.role !== "super_admin") {
      targetDataSources = targetDataSources.filter(
        (d) => !["demo", "samples", "intermediate"].includes(d.name)
      );
    }
    return targetDataSources.map((item) => ({
      key: item.id,
      label: `${item.id}: ${item.name}`,
      value: item.id,
    }));
  }, [dataSources, userInfo]);

  const handleDataSourceChange = (selectedValue: string) => {
    if (!selectedValue) return;
    setSelectedStudyIndex(null);
    setStudyTableList([]);
    setDataSourceId(selectedValue);
    sessionStorage.setItem("selectedDataSourceId", selectedValue);
    refetchSeries();
  };

  const handleAiServiceSelect = (v) => {
    setFilters({ ...filters, aiService: v });
  };

  const handleReload = (e) => {
    e.stopPropagation();
    onResetStudyList();
  };

  const handleReset = () => {
    resetFilters();
    setSelectedLastUpdate("");
    setWorklistSort("Last Update");
  };

  const handleOrganizationChange = (selectedValue: string) => {
    setSelectedOrganization(organizations.find((o) => o.id === selectedValue));
  };

  useEffect(() => {
    resetFilters();
    setActiveIndex(getSessionStorageOpenState());
  }, []);

  useEffect(() => {
    setSelectedStudyIndex(null);
  }, [filters]);

  useEffect(() => {
    (async () => {
      if (userInfo?.role === "super_admin") {
        let organizations = await apiClient.get(`/admin/organizations`);
        setOrganizations(organizations.data);
        setSelectedOrganization(
          organizations.data.find((o) => o.id === userInfo.organization_id)
        );
      }
    })();
  }, [userInfo]);

  useEffect(() => {
    (async () => {
      if (selectedOrganization) {
        let _orgDataSources = await apiClient.get(
          `/admin/organizations/${selectedOrganization.id}/datasources`
        );
        setOrgDataSources(
          _orgDataSources.data.map((d) => ({
            key: d.id,
            label: `${d.id}: ${d.name}`,
            value: d.id,
          }))
        );
        setSelectedDataSource(
          _orgDataSources.data.find((d) => d.id == dataSourceId) ||
            _orgDataSources.data[0]
        );
      }
    })();
  }, [selectedOrganization?.id]);

  useEffect(() => {
    if (selectedDataSource) {
      handleDataSourceChange(selectedDataSource.id);
    }
  }, [selectedDataSource?.id]);

  useEffect(() => {
    if (activeIndex === undefined) return;
    try {
      let sessionStorageState = sessionStorage.getItem("sessionStorageState");
      if (sessionStorageState)
        sessionStorageState = JSON.parse(sessionStorageState);
      else sessionStorageState = {};
      sessionStorageState["optionsActiveIndex"] = activeIndex;
      sessionStorageState = JSON.stringify(sessionStorageState);
      sessionStorage.setItem("sessionStorageState", sessionStorageState);
    } catch (e) {
      console.log(e);
    }
  }, [activeIndex]);

  const handleLastUpdateSelect = (selectedValue) => {
    setSelectedLastUpdate(selectedValue);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    let startDate = "";
    let endDate = "";

    if (selectedValue === "today") {
      startDate = today.toISOString().split("T")[0];
      endDate = tomorrow.toISOString().split("T")[0];
    } else if (selectedValue === "last7days") {
      const last7 = new Date();
      last7.setDate(today.getDate() - 7);
      startDate = last7.toISOString().split("T")[0];
      endDate = tomorrow.toISOString().split("T")[0];
    }

    setFilters({
      ...filters,
      lastUpdatedStartDate: startDate,
      lastUpdatedEndDate: endDate,
    });
  };

  useEffect(() => {
    if (worklistAutoRefresh !== undefined) return;
    const savedAutoRefresh = sessionStorage.getItem("worklistAutoRefresh");
    if (savedAutoRefresh != null) {
      const parsed = JSON.parse(savedAutoRefresh);
      setWorklistAutoRefresh(parsed);
      if (parsed) {
        setAutoRefreshStart(Date.now());
      }
    } else {
      setWorklistAutoRefresh(true);
      setAutoRefreshStart(Date.now());
    }
  }, []);

  useEffect(() => {
    if (worklistAutoRefresh === undefined) return;
    sessionStorage.setItem(
      "worklistAutoRefresh",
      JSON.stringify(worklistAutoRefresh)
    );
  }, [worklistAutoRefresh]);

  const handleAutoRefreshToggle = (checked: boolean) => {
    if (checked) {
      setAutoRefreshStart(Date.now());
      setWorklistAutoRefresh(true);
    } else {
      setWorklistAutoRefresh(false);
    }
  };

  useEffect(() => {
    if (!worklistAutoRefresh) return;

    const interval = setInterval(() => {
      if (autoRefreshStart && Date.now() - autoRefreshStart >= 3600000) {
        clearInterval(interval);
        setWorklistAutoRefresh(false);
        return;
      }
      onResetStudyList();
    }, 10000);
    if (isDemo) clearInterval(interval);

    return () => clearInterval(interval);
  }, [worklistAutoRefresh, autoRefreshStart, isDemo]);

  return (
    <AccordionContainer>
      <AccordionItem>
        <AccordionHeader
          className={activeIndex === 0 ? "active" : ""}
          onClick={() => toggleAccordion(0)}
        >
          <AccordionTitleContainer>
            <StyledChevronDownIcon className="accordion-icon" />
            <OptionsIconAccordionTitleWrapper>
              {/* <img className="optionsGearIcon" src={optionsGearIcon} alt="" /> */}
              <AccordionTitle>Options</AccordionTitle>
            </OptionsIconAccordionTitleWrapper>
            <ReloadButton onClick={handleReload} disabled={isReloading}>
              {isReloading && <img src={processing} alt="In Progress" />}
              Reload
            </ReloadButton>
          </AccordionTitleContainer>
        </AccordionHeader>
        {/* <AccordionContent className={activeIndex === 0 ? "active" : ""}> */}
        <OptionContainer $active={activeIndex === 0}>
          <OptionListWrapper>
            <FilterWrapper>
              <FilterTitle>Filter</FilterTitle>
              <FilterList>
                <div className="ai-service">
                  <Select
                    options={aiServiceOptions}
                    title="AI Service"
                    value={filters.aiService}
                    handleSelect={handleAiServiceSelect}
                  />
                </div>
                <div className="last-update">
                  <Select
                    options={[
                      { key: "today", label: "Today", value: "today" },
                      {
                        key: "last7days",
                        label: "Last 7 Days",
                        value: "last7days",
                      },
                    ]}
                    title="Last Update"
                    value={selectedLastUpdate}
                    handleSelect={handleLastUpdateSelect}
                  />
                </div>
              </FilterList>
            </FilterWrapper>
            {/* <SearchDropdownWrapper>
              <SearchDropdownTitle>DICOM</SearchDropdownTitle>
              <SearchDropdown />
            </SearchDropdownWrapper> */}
            <SortWrapper>
              <SortTitle>Sort</SortTitle>
              <Select
                options={[
                  {
                    key: "Last Update",
                    label: "Last Update",
                    value: "Last Update",
                  },
                  {
                    key: "AI Service",
                    label: "AI Service",
                    value: "AI Service",
                  },
                ]}
                title="Sort By"
                value={worklistSort || "Last Update"}
                handleSelect={(selectedValue) => {
                  setWorklistSort(selectedValue);
                }}
              />
            </SortWrapper>
            {!isDemo &&
              userInfo?.role !== "super_admin" &&
              dataSourceIdOptions.length > 1 && (
                <DataSourcesWrapper>
                  <DataSourceTitle>Datasource</DataSourceTitle>
                  <Select
                    options={dataSourceIdOptions}
                    value={dataSourceId || ""}
                    handleSelect={handleDataSourceChange} // 선택 시 id 값을 저장
                  />
                </DataSourcesWrapper>
              )}
            {!isDemo && userInfo?.role === "super_admin" && (
              <>
                <DataSourcesWrapper>
                  <DataSourceTitle>Organization</DataSourceTitle>
                  <Select
                    options={organizations.map((o) => ({
                      key: o.id,
                      label: `${o.id}: ${o.name}`,
                      value: o.id,
                    }))}
                    value={selectedOrganization?.id || ""}
                    handleSelect={handleOrganizationChange} // 선택 시 id 값을 저장
                  />
                </DataSourcesWrapper>
                <DataSourcesWrapper>
                  <DataSourceTitle>Datasource</DataSourceTitle>
                  <Select
                    options={orgDataSources}
                    value={dataSourceId || ""}
                    handleSelect={handleDataSourceChange} // 선택 시 id 값을 저장
                  />
                </DataSourcesWrapper>
              </>
            )}
          </OptionListWrapper>

          <AutoRefreshWrapper>
            <AutoRefreshTitle>Auto Refresh</AutoRefreshTitle>
            <Switch
              checked={worklistAutoRefresh}
              onChange={handleAutoRefreshToggle}
              style={{ margin: "2px 0px" }}
            />
          </AutoRefreshWrapper>

          <ResetButton onClick={handleReset}>Reset</ResetButton>
        </OptionContainer>
        {/* </AccordionContent> */}
      </AccordionItem>
    </AccordionContainer>
  );
};

export default TableOption;

const AccordionContainer = styled.div`
  border-bottom: 4px solid #141b26;
  /* accordion 스타일 */
`;

const AccordionItem = styled.div`
  /* accordion-item 스타일 */
`;

const AccordionHeader = styled.div`
  width: 100%;
  background-color: #2c3340;
  border: none;
  text-align: left;
  cursor: pointer;
  outline: none;
  display: flex;
  align-items: center;
  height: 30px;
  margin: 0;
  padding: 6px 20px;

  &.active .accordion-icon {
    transform: rotate(180deg);
  }
`;

const StyledChevronDownIcon = styled(ChevronDownIcon)`
  color: #fff;
  transition: transform 0.3s ease;
  margin-right: 10px;
`;

const AccordionContent = styled.div`
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.5s ease-in-out;
  padding: 0 20px;
  margin: 0;
  background-color: #1e2530;

  &.active {
    max-height: 74px;
  }
`;

const AccordionTitleContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
`;

const OptionsIconAccordionTitleWrapper = styled.div`
  display: flex;
  align-items: center;
  .optionsGearIcon {
    width: 18px;
    height: 18px;
    margin: 0 20px 0 0;
    padding: 3px;
  }
`;

const AccordionTitle = styled.div`
  margin-left: 8px;
  font-family: Pretendard;
  font-size: 13px;
  font-weight: 500;
  color: #bcbecf;
  position: absolute;
  left: 40px;
`;

const OptionContainer = styled.div<{ $active: boolean }>`
  display: flex;
  align-items: end;
  gap: 20px;
  flex-flow: row wrap;

  overflow: hidden;
  padding: 10px 20px;
  margin: 0;
  background-color: #1e2530;

  max-height: ${({ $active }) => ($active ? "auto" : "0px")};
  padding: ${({ $active }) => ($active ? "10px 20px" : "0px 20px")};
`;

const OptionListWrapper = styled.div`
  display: flex;
  gap: 10px;
  color: #acafb8;
`;

const FilterWrapper = styled.div`
  /* FilterWrapper 스타일 */
`;

const FilterTitle = styled.div`
  margin-bottom: 10px;
  width: 26px;
  height: 13px;
  font-family: Pretendard;
  font-size: 11px;
  font-weight: 500;
  line-height: normal;
  text-align: left;
  color: #acafb8;
`;

const FilterList = styled.div`
  display: flex;
  gap: 10px;
`;

const SortWrapper = styled.div`
  /* SortWrapper 스타일 */
`;

const SortTitle = styled.div`
  margin-bottom: 10px;
  width: 22px;
  height: 13px;
  font-family: Pretendard;
  font-size: 11px;
  font-weight: 500;
  line-height: normal;
  text-align: left;
  color: #acafb8;
`;

const DataSourcesWrapper = styled.div`
  /* DataSourcesWrapper 스타일 */
`;

const DataSourceTitle = styled.div`
  margin-bottom: 10px;
  width: 58px;
  height: 13px;
  font-family: Pretendard;
  font-size: 11px;
  font-weight: 500;
  line-height: normal;
  text-align: left;
  color: #acafb8;
`;

const ResetButton = styled.button`
  flex-shrink: 0;
  width: 70px;
  height: 26px;
  padding: 2px 2px 2px;
  border-radius: 2px;
  border: solid 1px #3f4859;
  cursor: pointer;
  font-size: 10px;
  color: #fff;
  background-color: #3f4859;
`;

const ReloadButton = styled.button`
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  // width: 70px;
  height: 20px;
  padding: 2px 10px 2px 10px;
  border-radius: 2px;
  border: solid 1px #3f4859;
  cursor: pointer;
  font-size: 10px;
  color: #fff;
  background-color: #3f4859;
`;

const AutoRefreshWrapper = styled.div``;

const AutoRefreshTitle = styled.div`
  // margin-bottom: 10px;
  // width: 100px;
  // height: 13px;
  // font-family: Pretendard;
  // font-size: 11px;
  // font-weight: 500;
  // line-height: normal;
  // text-align: left;
  // color: #acafb8;

  margin-bottom: 10px;
  width: 80px;
  height: 13px;
  font-family: Pretendard;
  font-size: 11px;
  font-weight: 500;
  line-height: normal;
  text-align: left;
  color: #acafb8;
`;

const SearchDropdownWrapper = styled.div``;

const SearchDropdownTitle = styled.div`
  margin-bottom: 10px;
  width: 58px;
  height: 13px;
  font-family: Pretendard;
  font-size: 11px;
  font-weight: 500;
  line-height: normal;
  text-align: left;
  color: #acafb8;
`;
