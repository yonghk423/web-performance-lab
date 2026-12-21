import { useEffect, useMemo, useRef, useState } from "react";
import { useMetaData } from "@/react-query-hook/useMetaData";
import styled from "styled-components";
import useStore from "@/store/store";
import SidePanelHeader from "@/features/Worklist/components/SidePanelHeader";
import SidePanelImage from "@/features/Worklist/components/SidePanelImage";
import SidePanelTag from "@/features/Worklist/components/SidePanelTag";
import { PanelGroup, PanelResizeHandle, Panel } from "react-resizable-panels";
import { useTransaction } from "@/react-query-hook";

function usePrevious (value) {
  const currentRef = useRef(value);
  const previousRef = useRef();
  if (currentRef.current !== value) {
    previousRef.current = currentRef.current;
    currentRef.current = value;
  }
  return previousRef.current;
}

const WorklistSidePanel = () => {
  const state = useStore();
  const { selectedIndex, outputIndex } = state as { selectedIndex: number; outputIndex: number };
  const {
    studyTableList,
    selectedStudyIndex,
    selectedSeriesIndex,
    setSelectedIndex,
    selectedTransaction,
    setSelectedTransaction,
    seriesTableDict,
    seriesTransactionDict,
  } = state;

  const { data: transactions } = useTransaction();

  const previousTransaction = usePrevious(selectedTransaction);

  const studyInstanceUID = useMemo(
    () => studyTableList[selectedStudyIndex]?.StudyInstanceUID,
    [studyTableList, selectedStudyIndex]
  );

  const seriesInstanceUID = useMemo(
    () =>
      seriesTableDict[studyInstanceUID]?.[selectedSeriesIndex]
        ?.SeriesInstanceUID,
    [seriesTableDict, studyInstanceUID, selectedSeriesIndex]
  );

  const { data: metadata } = useMetaData(studyInstanceUID);
  const [showResult, setShowResult] = useState(true);
  const process = selectedTransaction?.process;
  const canCompare = ["ClariCT.AI", "ClariACE", "ClariPET-CT"].includes(
    process?.[process.length - 1]?.app_name
  );
  const previewUID = canCompare && !showResult
    ? selectedTransaction?.input?.[0]?.series_instance_uid
    : selectedTransaction?.output?.[canCompare ? 0 : outputIndex]?.series_instance_uid;
  const visibleUID = selectedTransaction?.status === "COMPLETED" ? previewUID : seriesInstanceUID;
  const instances = metadata?.get(visibleUID)?.instances;

  const selectedSeriesTransactionDict = useMemo(
    () => seriesTransactionDict[seriesInstanceUID] || {},
    [seriesTransactionDict, seriesInstanceUID]
  );

  useEffect(() => {
    setSelectedTransaction(null);
    setSelectedIndex(0);
  }, [selectedStudyIndex, selectedSeriesIndex]);

  useEffect(() => {
    const previousApp =
      previousTransaction?.process[previousTransaction.process.length - 1]
        .app_name;
    const thisApp =
      selectedTransaction?.process[selectedTransaction.process.length - 1]
        .app_name;
    if (
      [undefined, "ClariCT.AI", "ClariACE"].includes(previousApp) &&
      [undefined, "ClariCT.AI", "ClariACE"].includes(thisApp)
    )
      return;
    setSelectedIndex(0);
  }, [selectedTransaction]);

  useEffect(() => {
    // 선택된 series 에 영상향상 솔루션 완료된 것이 있으면 그것을 default 로 선택
    if (
      selectedSeriesTransactionDict?.groupedByApp?.[0].transactionList.length &&
      ["ClariCT.AI", "ClariACE"].includes(
        selectedSeriesTransactionDict?.groupedByApp[0].appName
      ) &&
      selectedSeriesTransactionDict?.groupedByApp[0].transactionList[0]
        .status == "COMPLETED"
    ) {
      const trans =
        selectedSeriesTransactionDict?.groupedByApp[0]?.transactionList[0];
      if (
        previousTransaction?.input[0]?.series_instance_uid !=
        trans.input[0]?.series_instance_uid
      ) {
        setSelectedTransaction(trans);
      }
    }
  }, [selectedSeriesTransactionDict, seriesInstanceUID]);

  // 선택된 transaction 을 최신 상태로 업데이트
  useEffect(() => {
    if (!transactions) return;
    if (selectedTransaction) {
      const trans = transactions.find((t) => t.id === selectedTransaction.id);
      if (trans) {
        setSelectedTransaction(trans);
      }
    }
  }, [transactions, selectedTransaction]);

  return (
    <RootContainer>
      <SidePanelHeader />
      <PanelGroup direction="vertical">
        <Panel>
          <SidePanelImage
            instances={instances}
            canCompare={canCompare}
            showResult={showResult}
            setShowResult={setShowResult}
          />
        </Panel>
        <PanelResizeHandle className="panel-resize-verticalHandle" />
        {/* <PanelResizeHandle /> */}
        <Panel>
          <SidePanelTag
            isDisabled={selectedStudyIndex === null}
            instance={instances?.[selectedIndex]}
          />
        </Panel>
      </PanelGroup>
    </RootContainer>
  );
};

export default WorklistSidePanel;

// Styled-components

const RootContainer = styled.section`
  height: 100%;
  display: flex;
  flex-direction: column;
`;
