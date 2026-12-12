import React, { useState } from "react";
import * as RadixTabs from "@radix-ui/react-tabs";
import styled from "styled-components";

const Tabs = () => {
  const [selectedTab, setSelectedTab] = useState("tab1");

  const handleSelectChange = (e) => {
    setSelectedTab(e.target.value);
  };

  return (
    <StyledTabsRoot value={selectedTab} onValueChange={setSelectedTab}>
      <DetailInfoHeaderContainer>
        <PatientInfoWrapper>
          <div className="patientName">5.4 Abdomen Pelvis (PRE & POST)</div>
          <div className="idDateBox">
            <div className="seriesId">1012349</div>
            <div className="patientAge">24-01-01</div>
          </div>
        </PatientInfoWrapper>
        <ButtonWrapper>
          <div className="viewerRouterButton">Viewer</div>
          <div className="aiRouterButton">AI</div>
          <div className="downloadButton">Download</div>
          <div className="deleteButton">Delete</div>
        </ButtonWrapper>
      </DetailInfoHeaderContainer>

      <StyledTabsList>
        <SelectWrapper>
          <StyledTabsTrigger value="tab1">Original</StyledTabsTrigger>
          <Select value={selectedTab} onChange={handleSelectChange}>
            <option value="tab2">ClariCT.AI</option>
            <option value="tab3">ClariCT.AI</option>
            <option value="tab4">ClariCT.AI</option>
          </Select>
        </SelectWrapper>
      </StyledTabsList>

      <StyledTabsContent value="tab1">Content for Tab 1</StyledTabsContent>
      <StyledTabsContent value="tab2">Content for Option 1</StyledTabsContent>
      <StyledTabsContent value="tab3">Content for Option 2</StyledTabsContent>
      <StyledTabsContent value="tab4">Content for Option 3</StyledTabsContent>
    </StyledTabsRoot>
  );
};

export default Tabs;

// Styled-components

const StyledTabsRoot = styled(RadixTabs.Root)`
  width: 100%;
  display: flex;
  flex-direction: column;
  background-color: #2c3340;
`;

const DetailInfoHeaderContainer = styled.div`
  border: 1px solid red;
  display: flex;
  flex-direction: column;
  background-color: #2c3340;

  padding: 5px 63px 5px 20px;
`;

const PatientInfoWrapper = styled.div`
  border: 1px solid orange;
  display: flex;
  flex-direction: column;
  /* gap: 10px; */
  /* padding: 15px 197px 15px 20px; */

  .patientName {
    border: 1px solid red;
    font-family: Pretendard;
    font-size: 16px;
    font-weight: 500;
    color: #fff;
  }

  .idDateBox {
    border: 1px solid yellow;
    display: flex;
    /* gap: 10px; */
  }
  .seriesId {
    /* border: 1px solid red; */
    font-family: Pretendard;
    font-size: 12px;
    font-weight: 500;
    color: #acafb8;
  }
  .patientAge {
    /* border: 1px solid red; */
    font-family: Pretendard;
    font-size: 12px;
    font-weight: 500;
    color: #acafb8;
  }
`;

const ButtonWrapper = styled.div`
  /* border: 1px solid yellowgreen; */
  display: flex;
  justify-content: flex-start;
  /* gap: 10px; */
  /* padding: 5px 63px 5px 20px; */

  border: 1px solid #17a346;
  /* border: 1px solid #1e242e; */

  .viewerRouterButton,
  .aiRouterButton,
  .downloadButton,
  .deleteButton {
    /* border: 1px solid red; */
    font-family: Pretendard;
    font-size: 13px;
    font-weight: 500;
    color: #fff;
  }
`;

const StyledTabsList = styled(RadixTabs.List)`
  display: flex;
  margin: 5px 0 0;
  padding: 10px 228px 10px 20px;
`;

const StyledTabsTrigger = styled(RadixTabs.Trigger)`
  border: none;
  cursor: pointer;
  color: #333;
  margin: 0 5px 0 0;
  padding: 5px 6px;
  border-radius: 2px;
  border: solid 1px #3f4859;
  background-color: #2c3340;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;
  color: #fff;
`;

const StyledTabsContent = styled(RadixTabs.Content)`
  padding: 20px;
  font-size: 16px;
  color: #fff;
  background-color: #000000;
`;

const SelectWrapper = styled.div`
  display: flex;
  align-items: center;
`;

const Select = styled.select`
  border: none;
  cursor: pointer;
  color: #333;
  margin: 0 5px 0 0;
  padding: 5px 6px;
  border-radius: 2px;
  border: solid 1px #3f4859;
  background-color: #2c3340;
  font-family: Pretendard;
  font-size: 10px;
  font-weight: 500;

  /* width: 46px; */
  /* height: 12px; */
  /* width: 75px; */
  /* height: 22px; */
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  gap: 5px;
  margin: 0 0 0 5px;
  padding: 5px 6px;
  border-radius: 2px;
  background-color: #0081af;
  color: #fff;
`;
