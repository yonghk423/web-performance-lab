import React from "react";
import styled from "styled-components";
import { TreeNode } from "@/types/protocol";

interface ProtocolTreeProps {
  isLoading: boolean;
  protocolTableRows: any[];
  selectedProtocol: any;
  onRowClick: (row: any) => void;
  onExpandClick: (e: React.MouseEvent, row: any) => void;
  onDeviceClick: () => void;
  onStudyClick: () => void;
  onSeriesClick: () => void;
}

const ProtocolTree: React.FC<ProtocolTreeProps> = ({
  isLoading,
  protocolTableRows,
  selectedProtocol,
  onRowClick,
  onExpandClick,
  onDeviceClick,
  onStudyClick,
  onSeriesClick,
}) => {
  return (
    <TreeContainer>
      <TreeHeader>
        <span>Protocol Tree</span>
        <TreeControlsContainer>
          <TreeControlButton onClick={onDeviceClick}>Device</TreeControlButton>
          <TreeControlButton onClick={onStudyClick}>Study</TreeControlButton>
          <TreeControlButton onClick={onSeriesClick}>Series</TreeControlButton>
        </TreeControlsContainer>
      </TreeHeader>
      {isLoading ? (
        <LoadingContainer>
          <span>Loading Protocol information...</span>
        </LoadingContainer>
      ) : (
        <TreeTable>
          <TreeHead>
            <TreeHeaderRow>
              <TreeHeaderCell style={{ width: "60%" }}>Name</TreeHeaderCell>
              <TreeHeaderCell style={{ width: "40%" }}>Workflow</TreeHeaderCell>
            </TreeHeaderRow>
          </TreeHead>
          <TreeBody>
            {protocolTableRows.map((row) => (
              <TreeRow
                key={row.rowKey}
                $depth={row.depth}
                $selected={
                  selectedProtocol &&
                  row.data &&
                  selectedProtocol.id === row.data.id
                }
                onClick={() => onRowClick(row)}
              >
                <TreeCell $depth={row.depth} $hasChildren={row.hasChildren}>
                  {row.hasChildren && (
                    <span
                      className="expand-icon"
                      onClick={(e) => onExpandClick(e, row)}
                    >
                      {row.isExpanded ? "-" : "+"}
                    </span>
                  )}
                  {!row.hasChildren && <span className="expand-icon"></span>}
                  {row.name}
                </TreeCell>
                <TreeCell>{row.workflow}</TreeCell>
              </TreeRow>
            ))}
            {protocolTableRows.length === 0 && (
              <TreeRow $depth={0} $selected={false}>
                <TreeCell colSpan={2} style={{ textAlign: "center" }}>
                  프로토콜 데이터가 없습니다
                </TreeCell>
              </TreeRow>
            )}
          </TreeBody>
        </TreeTable>
      )}
    </TreeContainer>
  );
};

export default ProtocolTree;

// Styled Components
const TreeContainer = styled.div`
  height: 100%;
  overflow: auto;
  padding: 10px;
  background-color: #1e2530;
`;

const LoadingContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  color: #acafb8;
`;

const TreeHeader = styled.div`
  font-size: 16px;
  font-weight: 500;
  color: #00aae7;
  margin-bottom: 15px;
  padding-bottom: 5px;
  border-bottom: 1px solid #3f4859;
`;

const TreeControlsContainer = styled.div`
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
  float: right;
`;

const TreeControlButton = styled.button`
  background-color: #2c3340;
  color: #ffffff;
  border: 1px solid #3f4859;
  border-radius: 4px;
  padding: 4px 8px;
  cursor: pointer;
  font-size: 12px;
  transition: background-color 0.2s;

  &:hover {
    background-color: #3f4859;
  }
`;

const TreeTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  background-color: #1e2530;
  color: #d0d0d0;
  font-size: 13px;
`;

const TreeHead = styled.thead`
  background-color: #2c3340;
  position: sticky;
  top: 0;
  z-index: 10;
`;

const TreeHeaderRow = styled.tr`
  height: 40px;
`;

const TreeHeaderCell = styled.th`
  padding: 10px;
  text-align: left;
  color: #acafb8;
  font-weight: 500;
  border-bottom: 1px solid #3f4859;
`;

const TreeBody = styled.tbody``;

const TreeRow = styled.tr<{ $depth: number; $selected: boolean }>`
  height: 40px;
  cursor: pointer;
  background-color: ${(props) => (props.$selected ? "#3f4859" : "transparent")};

  &:hover {
    background-color: #2c3340;
  }
`;

const TreeCell = styled.td<{ $depth?: number; $hasChildren?: boolean }>`
  padding: 8px;
  padding-left: ${(props) => (props.$depth ? `${props.$depth * 20}px` : "8px")};
  border-bottom: 1px solid #2c3340;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  .expand-icon {
    display: inline-block;
    width: 16px;
    height: 16px;
    text-align: center;
    line-height: 14px;
    margin-right: 8px;
    border: 1px solid #acafb8;
    color: #acafb8;
    cursor: pointer;
    visibility: ${(props) => (props.$hasChildren ? "visible" : "hidden")};

    &:hover {
      background-color: #3f4859;
      color: #d0d0d0;
    }
  }
`;
