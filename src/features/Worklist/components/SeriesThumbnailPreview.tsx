import React from "react";
import styled from "styled-components";
import Slider from "@/component/Slider";
import useStore from "@/store/store";
import { useRendered } from "@/react-query-hook";
import type { StudyInstance } from "../services/studyMetadata";

const SeriesThumbnailPreview = ({
  instances = [],
}: { instances?: StudyInstance[] }): React.ReactElement => {
  const {
    selectedIndex,
    setSelectedIndex,
    increaseSelectedIndex,
    decreaseSelectedIndex,
  } = useStore();
  const instance = instances[selectedIndex];
  const { data: rendered, isFetched } = useRendered(
    instance?.StudyInstanceUID,
    instance?.SeriesInstanceUID,
    instance?.SOPInstanceUID,
    instance
  );

  return (
    <SeriesThumbnailPreviewContainer
      onWheel={(event) => {
        if (instances.length < 2) return;
        if (event.deltaY > 0) increaseSelectedIndex(instances.length - 1);
        else if (event.deltaY < 0) decreaseSelectedIndex(0);
      }}
    >
      {instance && rendered ? (
        <PreviewImgWrapper key={instance.SOPInstanceUID} src={rendered} alt={instance.SeriesInstanceUID} />
      ) : (
        <ImgPlaceholder>
          {instance && (
            <PlaceholderText>
              {isFetched || !["CT", "PT", "MR", "CR", "DX", "MG", "SC"].includes(instance.Modality)
                ? "Preview Unavailable"
                : "Loading..."}
            </PlaceholderText>
          )}
        </ImgPlaceholder>
      )}
      {instances.length > 1 && (
        <ImgSliderWrapper>
          <Slider
            displayValue={`${Number(selectedIndex) + 1} / ${instances.length}`}
            value={selectedIndex}
            onChange={([value]: number[]) => setSelectedIndex(value)}
            min={0}
            max={instances.length - 1}
          />
        </ImgSliderWrapper>
      )}
    </SeriesThumbnailPreviewContainer>
  );
};

export default SeriesThumbnailPreview;

const SeriesThumbnailPreviewContainer = styled.div`
  /* margin: 10px; */
  // display: grid;
  // grid-template-columns: 400px 30px;
  // justify-content: center;
  /* background-color: red; */
  display: flex;
  height: 0;
  flex: 1;
  border: none;
  position: relative;
`;

const PreviewImgWrapper = styled.img`
  position: absolute;
  color: #ffffff;
  background-color: #000000;
  text-align: center;
  width: 100%;
  line-height: 300px;
  object-fit: contain;
  height: 100%;
  border: none;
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

const ImgSliderWrapper = styled.div`
  /* height: calc(100dvh - 560.31px); */
  // height: 400px;
  z-index: 999;
`;
