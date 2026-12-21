import React, { useEffect, useMemo, useState } from "react";
import * as RadixTabs from "@radix-ui/react-tabs";
import styled from "styled-components";
import SeriesThumbnailPreview from "@/features/Worklist/components/SeriesThumbnailPreview";
import useStore from "@/store/store";
import * as RadixSwitch from "@radix-ui/react-switch";
import checkError from "@/assets/checkError.png";
import checkComplete from "@/assets/checkComplete.png";
import wait from "@/assets/wait.png";
import processing from "@/assets/processing.png";

import DropButtonWithMenu from "@/component/DropButtonWithMenu";

const SidePanelImage = () => {
  const [selectedTab, setSelectedTab] = useState("Original");
  const [denoiseSwitch, setDenoiseSwitch] = useState(true);
  const {
    selectedTransaction,
    setSelectedTransaction,
    selectedSeriesIndex,
    studyTableList,
    selectedStudyIndex,
    seriesTableDict,
    outputIndex,
    setOutputIndex,
    seriesTransactionDict,
  } = useStore();

  const studyInstanceUID = useMemo(
    () => studyTableList[selectedStudyIndex]?.StudyInstanceUID,
    [studyTableList, selectedStudyIndex]
  );

  const selectedSeriesList = useMemo(
    () => seriesTableDict[studyInstanceUID] || [],
    [seriesTableDict, studyInstanceUID]
  );

  const selectedSeriesInstanceUID = useMemo(
    () => selectedSeriesList[selectedSeriesIndex]?.SeriesInstanceUID,
    [selectedSeriesList, selectedSeriesIndex]
  );

  const handleSwitchChange = () => {
    setDenoiseSwitch((prev) => !prev);
  };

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

  useEffect(() => {
    setOutputIndex(0);
  }, [selectedStudyIndex, selectedSeriesIndex, selectedTransaction]);

  useEffect(() => {
    console.log("side panel");
  }, []);

  return (
    <RootContainer

      key={"" + selectedStudyIndex + String(selectedTransaction?.id)}
    >
      <StyledTabsRoot value={selectedTab} onValueChange={setSelectedTab}>
        <StyledTabsList>
          <SelectWrapper>
            {selectedSeriesList[selectedSeriesIndex] && (
              <StyledTabsTrigger
                value="Original"
                style={{
                  border: selectedTransaction || "solid 2px #0081af",
                  backgroundColor:
                    selectedTransaction?.id == selectedTransaction && "#3f4859",
                }}
                onClick={(e) => setSelectedTransaction(null)}
              >
                Original
              </StyledTabsTrigger>
            )}
            {seriesTransactionDict[selectedSeriesInstanceUID]?.groupedByApp.map(
              (app) => {
                if (app.transactionList.length == 1) {
                  return (
                    <StyledTabsTrigger
                      key={app.transactionList[0].id}
                      value={
                        app.transactionList[0].process[
                          app.transactionList[0].process.length - 1
                        ].app_name
                      }
                      $selected={
                        selectedTransaction?.id == app.transactionList[0].id
                      }
                      onClick={(e) => {
                        setOutputIndex(0);
                        setSelectedTransaction(app.transactionList[0]);
                      }}
                    >
                      {renderStatusIcon(app.transactionList[0].status)}
                      {app.appName}
                    </StyledTabsTrigger>
                  );
                } else {
                  const latestSession = app.transactionList[0];
                  const latestAppName =
                    latestSession.process[latestSession.process.length - 1]
                      ?.app_name || "Unknown App";

                  const sessionMenuOptions = app.transactionList.map(
                    (session) => {
                      return {
                        value: session.id,
                        label: (
                          <span
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                            }}
                          >
                            {renderStatusIcon(session.status)}
                            ID:{session.id}
                          </span>
                        ),
                      };
                    }
                  );

                  const thisAppStatus =
                    selectedTransaction?.process[
                      selectedTransaction?.process.length - 1
                    ]?.app_name == latestAppName
                      ? selectedTransaction?.status
                      : latestSession.status;
                  return (
                    <div
                      key={latestSession.id}
                      style={{ position: "relative" }}
                    >
                      <DropButtonWithMenu
                        key={selectedTransaction?.id}
                        label={
                          <span
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                            }}
                          >
                            {renderStatusIcon(thisAppStatus)} {latestAppName}
                          </span>
                        }
                        value={selectedTransaction?.id}
                        menuOptions={sessionMenuOptions}
                        onButtonClick={() => {
                          setOutputIndex(0);
                          setSelectedTransaction(latestSession);
                        }}
                        onSelect={(selectedValue) => {
                          const targetSession = app.transactionList.find(
                            (s) => s.id === selectedValue
                          );
                          if (targetSession) {
                            setOutputIndex(0);
                            setSelectedTransaction(targetSession);
                          }
                        }}
                      />
                    </div>
                  );
                }
              }
            )}
          </SelectWrapper>
        </StyledTabsList>
      </StyledTabsRoot>
      <>
        {/* Original Series Thumbnail */}
        {!selectedTransaction && (
          <>
            <MiniToolBar />
            <SeriesThumbnailPreview
              key={selectedSeriesList[selectedSeriesIndex]?.SeriesInstanceUID}
              selectedSeriesUID={
                selectedSeriesList[selectedSeriesIndex]?.SeriesInstanceUID
              }
            />
          </>
        )}

        {/* Transaction이 완료되었을 때 */}
        {selectedTransaction?.status === "COMPLETED" && (
          <>
            {["ClariCT.AI", "ClariACE", "ClariPET-CT"].includes(
              selectedTransaction?.process[
                selectedTransaction?.process.length - 1
              ].app_name
            ) && (
              <>
                <SwitchWrapper>
                  <SwitchRoot
                    id="denoise-mode"
                    checked={denoiseSwitch}
                    onCheckedChange={handleSwitchChange}
                  >
                    <SwitchThumb />
                  </SwitchRoot>
                  <Label
                    style={{
                      color: "white",
                      fontSize: "13px",
                      padding: "0 10px",
                    }}
                    htmlFor="denoise-mode"
                  >
                    {selectedTransaction?.process[
                      selectedTransaction?.process.length - 1
                    ].app_name == "ClariACE"
                      ? "Boosted Image"
                      : "Denoised Image"}
                  </Label>
                </SwitchWrapper>
                <SeriesThumbnailPreview
                  style={{
                    visibility: denoiseSwitch ? "hidden" : "visible",
                    position: denoiseSwitch ? "absolute" : "relative",
                  }}
                  key={
                    selectedTransaction.input[0]["series_instance_uid"] +
                    denoiseSwitch
                  }
                  selectedSeriesUID={
                    selectedTransaction.input[0]["series_instance_uid"]
                  }
                  shouldLoad={!denoiseSwitch}
                />
                <SeriesThumbnailPreview
                  key={
                    selectedTransaction.output[0]["series_instance_uid"] +
                    denoiseSwitch
                  }
                  style={{
                    visibility: denoiseSwitch ? "visible" : "hidden",
                    position: denoiseSwitch ? "relative" : "absolute",
                  }}
                  selectedSeriesUID={
                    selectedTransaction.output[0]["series_instance_uid"]
                  }
                  shouldLoad={denoiseSwitch}
                />
              </>
            )}

            {!["ClariCT.AI", "ClariACE", "ClariPET-CT"].includes(
              selectedTransaction?.process[
                selectedTransaction?.process.length - 1
              ].app_name
            ) && (
              <>
                <MiniToolBar>
                  <div style={{ flexGrow: 1 }}></div>
                  {selectedTransaction.output.length > 1 && (
                    <>
                      <span style={{ color: "#fff" }}>AI Results:&nbsp;</span>
                      {selectedTransaction.output.map((o, i) => (
                        <OutputButton
                          $isSelected={i == outputIndex}
                          key={o.series_instance_uid}
                          onClick={() => setOutputIndex(i)}
                        >
                          {String(i + 1)}
                        </OutputButton>
                      ))}
                    </>
                  )}
                </MiniToolBar>
                <SeriesThumbnailPreview
                  key={
                    selectedTransaction.output?.[outputIndex][
                      "series_instance_uid"
                    ]
                  }
                  selectedSeriesUID={
                    selectedTransaction.output?.[outputIndex][
                      "series_instance_uid"
                    ]
                  }
                />
              </>
            )}
          </>
        )}

        {/* Transaction 상태가 완료되지 않았을 때 */}
        {selectedTransaction?.status != null &&
          selectedTransaction?.status !== "COMPLETED" && (
            <>
              <MiniToolBar />
              <SeriesThumbnailPreviewContainer>
                <ImgPlaceholder>
                  <PlaceholderText>Preview Unavailable</PlaceholderText>
                </ImgPlaceholder>
              </SeriesThumbnailPreviewContainer>
            </>
          )}
      </>
    </RootContainer>
  );
};

export default SidePanelImage;

const RootContainer = styled.section`
  height: 100%;
  flex: 1;
  background-color: #2c3340;
  display: flex;
  flex-direction: column;
`;

const StyledTabsRoot = styled(RadixTabs.Root)`
  display: flex;
  flex-direction: column;
  background-color: #2c3340;
  padding: 0px 10px;

  overflow: visible;
`;

const StyledTabsList = styled(RadixTabs.List)`
  display: flex;
  margin: 5px 0 0;
`;

const SelectWrapper = styled.div`
  display: flex;
  flex: 1;
  height: 27px;
  align-items: center;
  background-color: #2c3340;
  gap: 5px;
`;

const StyledTabsTrigger = styled(RadixTabs.Trigger)<{ $selected: boolean }>`
  border: none;
  cursor: pointer;
  color: #333;
  padding: 5px 6px;
  border-radius: 2px;
  border: solid 1px #3f4859;
  background-color: #2c3340;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #fff;
  display: flex;
  gap: 5px;
  align-items: center;

  &:hover {
    opacity: 0.8;
  }
  ${({ $selected }) => $selected && `background-color: #3f4859;`}
  ${({ $selected }) => $selected && `border: solid 2px #0081af;`}
`;

const MiniToolBar = styled.div`
  height: 30px;
  display: flex;
  padding: 0px 20px;
  gap: 5px;
`;

//-----------switch------------------

const SwitchWrapper = styled.div`
  display: flex;
  align-items: center;
  padding: 5px 10px;
  flex-direction: row-reverse;
`;

const Label = styled.label`
  font-size: 15px;
  line-height: 1;
  padding-right: 15px;
  color: black;
`;

const SwitchRoot = styled(RadixSwitch.Root)`
  all: unset;
  width: 45px;
  height: 20px;
  background-color: gray;
  border-radius: 9999px;
  position: relative;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
  cursor: pointer;

  &[data-state="checked"] {
    background-color: #0081af;
  }
`;

const SwitchThumb = styled(RadixSwitch.Thumb)`
  display: block;
  width: 18px;
  height: 18px;
  background-color: #fff;
  border-radius: 50%;
  transition: transform 100ms;
  transform: translateX(2px);
  will-change: transform;

  &[data-state="checked"] {
    transform: translateX(24px);
  }
`;

const OutputButton = styled.button`
  width: 24px;
  height: 24px;
  border-radius: 12px;
  background-color: ${({ $isSelected }) =>
    $isSelected ? "rgb(63, 72, 89)" : "#2c3340"};
  color: #fff;
  border: ${({ $isSelected }) =>
    $isSelected ? "2px solid rgb(0, 129, 175);" : "solid 1px #3f4859"};
`;

const SeriesThumbnailPreviewContainer = styled.div`
  display: flex;
  height: 0;
  flex: 1;
  border: none;
  position: relative;
`;

const ImgPlaceholder = styled.div`
  color: #ffffff;
  background-color: #000000;
  text-align: center;
  width: 100%;
  line-height: 300px;
  object-fit: contain;
  height: 100%;
`;

const PlaceholderText = styled.div`
  top: 50%;
  position: relative;
  transform: translate(0px, -50%);
`;
