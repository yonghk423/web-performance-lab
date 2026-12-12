import React from "react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import "./ResizablePanels.css";

const ResizablePanels = () => {
  return (
    <div className="work-list-container">
      <PanelGroup direction="horizontal">
        <Panel defaultSize={300} minSize={200}>
          <div className="work-list-left">
            <h2>Work List Table</h2>
            <p>Content of the left panel.</p>
            {/* Your WorkListTable component here */}
          </div>
        </Panel>
        <PanelResizeHandle className="panel-resize-handle" />
        <Panel defaultSize={400} minSize={200}>
          <div className="work-list-right">
            <h2>Work List Detail Info</h2>
            <p>Content of the right panel.</p>
            {/* Your WorkListDetailInfo component here */}
          </div>
        </Panel>
      </PanelGroup>
    </div>
  );
};

export default ResizablePanels;
