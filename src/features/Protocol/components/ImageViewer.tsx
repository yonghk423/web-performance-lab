import styled from "styled-components";
import { useRendered } from "@/react-query-hook";

const ImageViewer = ({
  studyUID,
  seriesUID,
  instanceUID,
  modality,
  dataSourceId,
}) => {
  // useRendered 훅을 사용하여 인증 헤더가 포함된 요청으로 이미지 가져오기
  const { data: rendered } = useRendered(
    studyUID,
    seriesUID,
    instanceUID,
    { Modality: modality },
    null,
    dataSourceId
  );

  if (!rendered) {
    return (
      <FullSizeImageContainer>
        <NoSelectionText>Loading image...</NoSelectionText>
      </FullSizeImageContainer>
    );
  }

  return (
    <FullSizeImageContainer>
      <FullSizeImage src={rendered} alt="DICOM 이미지" />
    </FullSizeImageContainer>
  );
};

export default ImageViewer;

const FullSizeImageContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  height: calc(100% - 50px); /* 탭 헤더 높이 고려 */
  width: 100%;
  background-color: #1e2530;
  overflow: hidden;
`;

const FullSizeImage = styled.img`
  height: 100%;
  width: 100%;
  object-fit: contain;
`;

const NoSelectionText = styled.div`
  margin: auto;
  color: #acafb8;
  position: relative;
  top: 20%;
  text-align: center;
`;
