import React, { useState, useEffect, useRef } from "react";
import styled from "styled-components";
import Slider from "@/component/Slider";
import useStore from "@/store/store";
import { useDataSourceId } from "@/hooks/useDataSourceId";
import { useRendered } from "@/react-query-hook";

const ThumbnailImage = ({
  studyUID,
  seriesUID,
  instanceUID,
  instance,
  index,
  selectedIndex,
  abortController,
}) => {
  const { data: rendered, isFetched } = useRendered(
    studyUID,
    seriesUID,
    instanceUID,
    instance,
    abortController
  );

  if (!["CT", "PT", "MR", "CR", "DX", "MG", "SC"].includes(instance.Modality)) {
    return (
      <ImgPlaceholder $isSelected={index == selectedIndex}>
        <PlaceholderText>{"Preview Unavailable"}</PlaceholderText>
      </ImgPlaceholder>
    );
  }

  if (!rendered)
    return (
      <ImgPlaceholder
        $isSelected={index == selectedIndex}
        style={{ opacity: index ? 0.5 : 1 }}
      >
        <PlaceholderText>
          {!isFetched ? "Loading..." : "Preview Unavailable"}
        </PlaceholderText>
      </ImgPlaceholder>
    );

  return (
    <PreviewImgWrapper
      key={instanceUID}
      src={rendered}
      alt={seriesUID}
      $isSelected={index == selectedIndex}
      $index={index}
      $selectedIndex={selectedIndex}
    />
  );
};

const SeriesThumbnailPreview = ({
  selectedSeriesUID,
  style = {},
  shouldLoad = true,
}) => {
  const {
    selectedIndex,
    setSelectedIndex,
    metaDataFrame,
    increaseSelectedIndex,
    decreaseSelectedIndex,
    isDemo,
  } = useStore();
  let { dataSourceId } = useDataSourceId();
  if (isDemo) dataSourceId = "demo";
  const [series, setSeries] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [abortController, setAbortController] = useState(new AbortController());
  const isMounted = useRef();

  useEffect(() => {
    if (!metaDataFrame || !selectedSeriesUID) return; // 수정됨
    // Series 데이터를 필터링하여 정렬하는 로직 (변경 없음)
    let series = metaDataFrame
      .loc({ rows: metaDataFrame["SeriesInstanceUID"].eq(selectedSeriesUID) })
      .$data.map((s) => s[3]);

    series.sort((a, b) => Number(a.InstanceNumber) - Number(b.InstanceNumber));
    setSeries(series);
    setLoaded(true);
  }, [metaDataFrame, selectedSeriesUID]);

  useEffect(() => {
    if (!abortController) return;
    if (abortController.signal.aborted) {
      if (shouldLoad) {
        setAbortController(new AbortController());
      }
      return;
    } else {
      if (!shouldLoad) {
        abortController.abort();
        return;
      }
    }
    return () => {
      abortController.abort();
    };
  }, [abortController]);

  const handleMouseScroll = (e) => {
    if (e.deltaY > 0) {
      increaseSelectedIndex(series.length - 1);
    } else {
      decreaseSelectedIndex(0);
    }
  };

  useEffect(() => {
    if (isMounted.current && series.length) {
      isMounted.current.addEventListener("wheel", handleMouseScroll);
    }
    return () => {
      if (isMounted.current && series.length) {
        isMounted.current.removeEventListener("wheel", handleMouseScroll);
      }
    };
  }, [isMounted, series]);

  // config 를 확인하여 preload images 인 경우 prefetch 하며 아닌경우는 1 번 instance 만 로드
  return (
    <SeriesThumbnailPreviewContainer style={style} ref={isMounted}>
      {series.map((instance, index) => (
        <React.Fragment key={instance.SOPInstanceUID}>
          {index === 0 || selectedIndex !== 0 ? (
            <ThumbnailImage
              studyUID={instance.StudyInstanceUID}
              seriesUID={instance.SeriesInstanceUID}
              instanceUID={instance.SOPInstanceUID}
              instance={instance}
              abortController={abortController}
              index={index}
              selectedIndex={selectedIndex}
            />
          ) : (
            <ImgPlaceholder $isSelected={false}>
              <PlaceholderText>Loading...</PlaceholderText>
            </ImgPlaceholder>
          )}
        </React.Fragment>
      ))}
      {series.length ? (
        <>
          {series.length > 1 && (
            <ImgSliderWrapper>
              <Slider
                displayValue={`${Number(selectedIndex) + 1} / ${series.length}`}
                value={selectedIndex}
                onChange={(e) => {
                  // 변경 사항 3: 슬라이더에서 값을 받을 때 인덱스 값을 직접 업데이트
                  setSelectedIndex(e); // 수정됨
                }}
                min={0} // 변경 사항 4: 인덱스는 0부터 시작하도록 수정
                max={series.length - 1} // 변경 사항 5: 최대 인덱스는 시리즈 배열의 마지막 요소까지 설정
              />
            </ImgSliderWrapper>
          )}
        </>
      ) : loaded ? (
        <ImgPlaceholder $isSelected={true}>
          <PlaceholderText>Loading...</PlaceholderText>
        </ImgPlaceholder>
      ) : (
        <ImgPlaceholder $isSelected={true} />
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

const PreviewImgWrapper = styled.img<{
  $isSelected: boolean;
  $index: number;
  $selectedIndex: number;
}>`
  display: ${({ $selectedIndex, $index }) =>
    $index <= $selectedIndex ? "block" : "none"};
  position: absolute;
  color: #ffffff;
  background-color: #000000;
  text-align: center;
  width: 100%;
  line-height: 300px;
  object-fit: contain;
  height: 100%;
  border: none;
  z-index: ${({ $index }) => $index};
`;

const ImgPlaceholder = styled.div<{ $isSelected: boolean }>`
  display: ${({ $isSelected }) => ($isSelected ? "block" : "none")};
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
