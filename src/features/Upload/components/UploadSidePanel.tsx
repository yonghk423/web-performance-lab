import React from "react";
import styled from "styled-components";
import UploadSidePanelImage from "./UploadSidePanelImage";
import UploadSidePanelDicomTag from "./UploadSidePanelDicomTag";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";

const UploadSidePanel = ({
  setDicomHeaders,
  dicomHeaders,
  selectedRowData,
  currentFileIndex,
  setCurrentFileIndex,
  imageObjects,
  deidImageObjects,
  deidDicomHeaders,
  setDeidDicomHeaders,
}) => {
  return (
    <RootContainer>
      <PanelGroup direction="vertical">
        <Panel>
          <UploadSidePanelImage
            setDicomHeaders={setDicomHeaders}
            selectedRowData={selectedRowData}
            currentFileIndex={currentFileIndex}
            setCurrentFileIndex={setCurrentFileIndex}
            imageObjects={imageObjects}
            deidImageObjects={deidImageObjects}
            setDeidDicomHeaders={setDeidDicomHeaders}
          />
        </Panel>
        <PanelResizeHandle className="panel-resize-verticalHandle" />
        <Panel>
          <UploadSidePanelDicomTag
            dicomHeaders={dicomHeaders}
            deidDicomHeaders={deidDicomHeaders}
          />
        </Panel>
      </PanelGroup>
    </RootContainer>
  );
};

export default UploadSidePanel;

// Styled-components
const RootContainer = styled.section`
  height: 100%;
  display: flex;
  flex-direction: column;
`;
