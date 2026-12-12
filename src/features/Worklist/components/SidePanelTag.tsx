import React, { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import useStore from "@/store/store";

const SidePanelTag = () => {
  const [headers, setHeaders] = useState([]);
  const {
    metaDataFrame,
    studyTableList,
    selectedStudyIndex,
    selectedSeriesIndex,
    selectedIndex,
    seriesTableDict,
    selectedTransaction,
    outputIndex,
  } = useStore();

  const studyInstanceUID = useMemo(
    () => studyTableList[selectedStudyIndex]?.StudyInstanceUID,
    [studyTableList, selectedStudyIndex]
  );

  const selectedSeriesList = useMemo(
    () => seriesTableDict[studyInstanceUID] || [],
    [seriesTableDict, studyInstanceUID]
  );

  useEffect(() => {
    if (!metaDataFrame) return;
    if (!selectedSeriesList[selectedSeriesIndex]?.SeriesInstanceUID) {
      setHeaders([]);
      return;
    }
    let seriesDICOMs = metaDataFrame
      ?.loc({
        rows: metaDataFrame["SeriesInstanceUID"].eq(
          selectedTransaction?.output?.[outputIndex]?.series_instance_uid
            ? selectedTransaction.output?.[outputIndex]?.series_instance_uid
            : selectedSeriesList[selectedSeriesIndex]?.SeriesInstanceUID
        ),
      })
      ?.$data?.map((s) => s[3]);
    let _headers = [];
    seriesDICOMs
      ?.sort((a, b) => Number(a.InstanceNumber) - Number(b.InstanceNumber))
      ?.forEach((instance) => {
        let header = [];
        Object.entries(instance)?.forEach(([k, v]) => {
          try {
            if (typeof v != "string") v = String(v);
            if (!v.indexOf("[object Object]")) return;
            header.push({
              key: k,
              tag: k,
              value: v,
            });
          } catch (e) {
            console.log(e);
          }
        });
        _headers.push(header);
      });
    setHeaders(_headers);
  }, [
    selectedSeriesList,
    selectedSeriesIndex,
    metaDataFrame,
    selectedTransaction,
    outputIndex,
  ]);

  const currentHeader = headers ? headers[selectedIndex] : [];

  const isDisabled = selectedStudyIndex === null;

  const primaryPriorityKeys = [
    "StudyInstanceUID",
    "SeriesInstanceUID",
    "SOPInstanceUID",
    "ImageType",
    "BodyPartExamined",
    "ProtocolName",
    "SliceThickness",
    "PixelSpacing",
    "Rows",
    "Columns",
    "KVP",
    "ExposureTime",
    "XRayTubeCurrent",
    "Exposure",
    "Manufacturer",
    "ManufacturerModelName",
    "ConvolutionKernel",
    "InstanceNumber",
  ];

  const groupHeaders = (headers) => {
    if (!headers) return {};

    const grouped = {
      primary: [],
    };

    headers.forEach((header) => {
      if (primaryPriorityKeys.includes(header.key)) {
        grouped.primary.push(header);
      }
    });

    grouped.primary.sort(
      (a, b) =>
        primaryPriorityKeys.indexOf(a.key) - primaryPriorityKeys.indexOf(b.key)
    );
    return grouped;
  };

  const groupedHeaders = useMemo(
    () => groupHeaders(currentHeader),
    [currentHeader]
  );

  return (
    <RootContainer>
      <Table>
        <TableHead>
          <TitleTableRow $isDisabled={isDisabled}>
            <TagHeader>Tag</TagHeader>
            <ValueHeader>Value</ValueHeader>
          </TitleTableRow>
        </TableHead>
        <TableBody>
          {groupedHeaders.primary?.length > 0 && (
            <>
              <SectionRow>
                <SectionHeader colSpan={2}>Primary Information</SectionHeader>
              </SectionRow>
              {groupedHeaders.primary?.map((el) => (
                <TableRow key={el.key}>
                  <TagTableCell>{el.tag}</TagTableCell>
                  <ValueTableCell>{el.value}</ValueTableCell>
                </TableRow>
              ))}
            </>
          )}
          {currentHeader?.length > 0 && (
            <>
              <SectionRow>
                <SectionHeader colSpan={2}>All Information</SectionHeader>
              </SectionRow>
              {currentHeader?.map((el) => (
                <React.Fragment key={el.key}>
                  <TableRow>
                    <TagTableCell>{el.tag}</TagTableCell>
                    <ValueTableCell>{el.value}</ValueTableCell>
                  </TableRow>
                </React.Fragment>
              ))}
            </>
          )}
        </TableBody>
      </Table>
    </RootContainer>
  );
};

export default SidePanelTag;

const RootContainer = styled.section`
  height: 100%;
  flex: 1;
  overflow-y: scroll;
`;

const Table = styled.table`
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
  background-color: #252b37;
  table-layout: fixed;
`;

const TableHead = styled.thead`
  position: sticky;
  top: 0;
  // z-index: 1;
`;

const TitleTableRow = styled.tr`
  background-color: #2c3340;
  opacity: ${({ $isDisabled }) => ($isDisabled ? 0.2 : 1)};
`;

const TableRow = styled.tr`
  background-color: #1e2530;
  &:hover {
    background-color: #2a3241;
  }
`;

const TableHeader = styled.th`
  color: #acafb8;
  padding: 8px;
  text-align: left;
`;

const TagHeader = styled(TableHeader)`
  width: 40%;
`;

const ValueHeader = styled(TableHeader)`
  width: 60%;
`;

const TableBody = styled.tbody``;

const TableCell = styled.td`
  white-space: normal;
  word-wrap: break-word;
  border-bottom: solid 1px #171d25;
  color: #acafb8;
  font-size: small;
`;

const TagTableCell = styled(TableCell)`
  width: 150px;
  padding: 5px;
`;

const ValueTableCell = styled(TableCell)`
  border-left: solid 1px #171d25;
  width: 250px;
  padding: 5px;
`;

const SectionRow = styled.tr`
  background-color: #2c3340;
`;

const SectionHeader = styled.td`
  padding: 4px;
  color: #ffffff;
  text-align: left;
  background-color: #3a4151;
  border-bottom: 1px solid #171d25;
  font-size: 12px;
`;
