import React from "react";
import styled from "styled-components";
import useStore from "@/store/store";

interface DicomHeader {
  key: string;
  label: string;
  value: string;
}

interface ComparedHeader extends DicomHeader {
  deidentifiedValue?: string;
  type: "modified" | "deleted" | "added" | "unchanged";
}

interface UploadSidePanelDicomTagProps {
  dicomHeaders?: DicomHeader[];
  deidDicomHeaders?: DicomHeader[];
}

const UploadSidePanelDicomTag = ({
  dicomHeaders,
  deidDicomHeaders,
}: UploadSidePanelDicomTagProps) => {
  const isDeidentify = useStore((state) => state.isDeidentify);
  // 헤더 비교 로직
  const compareHeaders = (): ComparedHeader[] => {
    if (!dicomHeaders || !deidDicomHeaders) return [];

    if (!isDeidentify) {
      return dicomHeaders.map((el) => ({
        ...el,
        type: "unchanged",
      }));
    }
    const originalMap = new Map(dicomHeaders.map((el) => [el.key, el]));
    const deidentifiedMap = new Map(deidDicomHeaders.map((el) => [el.key, el]));
    const allKeys = Array.from(
      new Set([...originalMap.keys(), ...deidentifiedMap.keys()])
    );
    return allKeys
      .map((key) => {
        const original = originalMap.get(key);
        const deidentified = deidentifiedMap.get(key);

        if (original && deidentified) {
          if (original.value !== deidentified.value) {
            return {
              key,
              label: original.label,
              value: original.value,
              deidentifiedValue: deidentified.value,
              type: "modified",
            };
          }
          return {
            key,
            label: original.label,
            value: original.value,
            deidentifiedValue: deidentified.value,
            type: "unchanged",
          };
        } else if (original && !deidentified) {
          return {
            key,
            label: original.label,
            value: original.value,
            type: "deleted",
          };
        } else if (!original && deidentified) {
          return {
            key,
            label: deidentified.label,
            value: "",
            deidentifiedValue: deidentified.value,
            type: "added",
          };
        }
        return null;
      })
      .filter(Boolean) as ComparedHeader[];
  };

  const comparedHeaders = compareHeaders();
  return (
    <RootContainer>
      <Table>
        <TableHead>
          <TitleTableRow>
            <TagHeader>Tag</TagHeader>
            <ValueHeader>Value</ValueHeader>
          </TitleTableRow>
        </TableHead>
        <TableBody>
          {comparedHeaders.map((el) => {
            return (
              <TableRow key={el.key + deidDicomHeaders.length}>
                <TagTableCell>{el.label}</TagTableCell>
                <ValueTableCell>
                  {deidDicomHeaders.length ? (
                    <>
                      {(el.type === "modified" || el.type === "deleted") && (
                        <DeletedText>{el.value}</DeletedText>
                      )}
                      {(el.type === "modified" || el.type === "added") && (
                        <AddedText>{el.deidentifiedValue}</AddedText>
                      )}
                      {el.type === "unchanged" && <span>{el.value}</span>}
                      {/* {el.type === "deleted" && <span>–</span>} */}
                      {el.type === "added" && <span>–</span>}
                    </>
                  ) : (
                    <span>{el.value}</span>
                  )}
                </ValueTableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </RootContainer>
  );
};

export default UploadSidePanelDicomTag;

// Styled-components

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
`;

const TitleTableRow = styled.tr`
  background-color: #2c3340;
`;

const TableRow = styled.tr`
  background-color: #1e2530;
  &:hover {
    background-color: #2c3340;
  }
`;

const TableHeader = styled.th`
  color: #acafb8;
`;

const TagHeader = styled(TableHeader)`
  width: 150px;
`;

const ValueHeader = styled(TableHeader)`
  width: 250px;
`;

const TableBody = styled.tbody``;

const TableCell = styled.td`
  white-space: normal;
  word-wrap: break-word;
  border-bottom: solid 1px #171d25;
  color: #acafb8;
  font-size: small;
  padding: 5px;
`;

const TagTableCell = styled(TableCell)`
  width: 150px;
`;

const ValueTableCell = styled(TableCell)`
  border-left: solid 1px #171d25;
  width: 250px;
`;

const DeletedText = styled.span`
  color: darkred;
  text-decoration: line-through;
  display: block;
`;

const AddedText = styled.span`
  color: green;
  text-decoration: underline;
  display: block;
`;
