import React, { useMemo } from "react";
import type { StudyInstance } from "../services/studyMetadata";
import styled from "styled-components";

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

interface SidePanelTagProps {
  instance?: StudyInstance;
  isDisabled: boolean;
}

const SidePanelTag = ({ instance, isDisabled }: SidePanelTagProps) => {
  const currentHeader = useMemo(() => {
    if (!instance) return [];
    return Object.entries(instance).flatMap(([key, field]) => {
      try {
        const value = String(field);
        if (value.startsWith("[object Object]")) return [];
        return [{ key, tag: key, value }];
      } catch {
        return [];
      }
    });
  }, [instance]);

  const primaryHeaders = useMemo(
    () => currentHeader
      .filter(({ key }) => primaryPriorityKeys.includes(key))
      .sort((a, b) => primaryPriorityKeys.indexOf(a.key) - primaryPriorityKeys.indexOf(b.key)),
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
          {primaryHeaders.length > 0 && (
            <>
              <SectionRow>
                <SectionHeader colSpan={2}>Primary Information</SectionHeader>
              </SectionRow>
              {primaryHeaders.map((el) => (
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
