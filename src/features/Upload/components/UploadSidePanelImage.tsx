import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import cornerstone from "cornerstone-core";
import ConvertHeaderToTableData from "../services/ConvertHeaderToTableDataService";
import useStore from "@/store/store";
import Slider from "@/component/Slider";
//------------------------------------------

const UploadSidePanelImage = ({
  setDicomHeaders,
  selectedRowData,
  currentFileIndex,
  setCurrentFileIndex,
  imageObjects,
  deidImageObjects,
  setDeidDicomHeaders,
}) => {
  const isDeidentify = useStore((state) => state.isDeidentify);
  const [isLoading, setIsLoading] = useState(false);
  const viewerRef = useRef(null); // cornerstone viewer에 대한 ref

  useEffect(() => {
    const element = viewerRef.current;
    if (!element) return;
    cornerstone.enable(element);
    return () => cornerstone.disable(element);
  }, [selectedRowData]);

  const selectDisplayImage = (image) => {
    const element = viewerRef.current;
    if (element) {
      try {
        // 이미지가 null이면 로딩 상태로 설정
        if (!image) {
          setIsLoading(true);
          return;
        }
        
        setIsLoading(true);
        setDicomHeaders(ConvertHeaderToTableData(image));
        cornerstone.displayImage(element, image);
        
        // DICOM 이미지의 기본 window level 설정
        const viewport = cornerstone.getViewport(element);
        
        if (viewport) {
          // Modality 확인 (PET 이미지 감지)
          const modality = image.data?.string('x00080060') || '';
          const isPET = modality === 'PT';
          
          if (isPET) {
            // PET 이미지의 경우 SUV 기준 퍼센트 윈도우 레벨 적용
            const imageData = image.getPixelData();
            if (imageData && imageData.length > 0) {
              // PET 이미지의 SUV 변환을 위한 DICOM 태그 확인
              const rescaleSlope = parseFloat(image.data?.string('x00281053') || '1.0');
              const rescaleIntercept = parseFloat(image.data?.string('x00281052') || '0.0');
              const units = image.data?.string('x00541001') || '';
              
              // SUV 값들을 배열로 변환하고 실제 SUV 값으로 변환
              const rawValues = Array.from(imageData);
              
              // 대용량 배열 처리를 위한 안전한 최대/최소값 계산 (샘플링 사용)
              let maxSUV = -Infinity;
              let minSUV = Infinity;
              
              // 성능을 위해 샘플링 사용 (매 10번째 픽셀만 계산)
              const sampleRate = Math.max(1, Math.floor(rawValues.length / 10000)); // 최대 10,000개 샘플
              
              for (let i = 0; i < rawValues.length; i += sampleRate) {
                const value = rawValues[i];
                // Rescale slope와 intercept를 적용하여 실제 SUV 값으로 변환
                const suvValue = Math.max(0, (value * rescaleSlope) + rescaleIntercept);
                
                if (suvValue > maxSUV) maxSUV = suvValue;
                if (suvValue < minSUV) minSUV = suvValue;
              }
              
              // PET 이미지의 일반적인 SUV 기준 윈도우 설정
              // SUV 0-5 범위에서 0-100%로 매핑 (일반적인 PET 표시 범위)
              const suvMax = Math.min(maxSUV, 5.0); // SUV 5.0을 최대값으로 제한
              const suvMin = Math.max(minSUV, 0.0); // SUV 0.0을 최소값으로 제한
              
              // 퍼센트 기준 윈도우 설정
              // SUV 2.5 (일반적인 임계값)를 중심으로 설정
              const windowCenter = Math.min(2.5, (suvMax + suvMin) / 2);
              const windowWidth = Math.min(5.0, suvMax - suvMin);
              
              // viewport 설정 업데이트
              viewport.voi.windowCenter = windowCenter;
              viewport.voi.windowWidth = windowWidth;
              
              console.log(`PET Image - Units: ${units}, SUV Range: ${suvMin.toFixed(2)} - ${suvMax.toFixed(2)}, Window: Center=${windowCenter.toFixed(2)}, Width=${windowWidth.toFixed(2)}`);
            } else {
              // 이미지 데이터가 없는 경우 기본 PET 윈도우 설정
              viewport.voi.windowCenter = 2.5; // SUV 2.5 (일반적인 임계값)
              viewport.voi.windowWidth = 5.0;  // SUV 0-5 범위
            }
          } else {
            // CT/MR 이미지의 경우 기존 로직 사용
            const windowCenter = image.data?.string('x00281050') || 0;
            const windowWidth = image.data?.string('x00281051') || 0;
            
            // 기본값이 없거나 0인 경우 일반적인 CT/MR 기본값 사용
            const defaultWindowCenter = windowCenter && windowCenter !== '0' ? parseFloat(windowCenter) : 40;
            const defaultWindowWidth = windowWidth && windowWidth !== '0' ? parseFloat(windowWidth) : 400;
            
            // viewport 설정 업데이트
            viewport.voi.windowCenter = defaultWindowCenter;
            viewport.voi.windowWidth = defaultWindowWidth;
          }
          
          // viewport 적용
          cornerstone.setViewport(element, viewport);
        }
        
        cornerstone.resize(element, true);
        setIsLoading(false);
      } catch (error) {
        console.error("Failed to load or display image", error);
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    if (selectedRowData === null) return;
    if (!imageObjects || imageObjects.length === 0) return;
    if (isDeidentify && (!deidImageObjects || deidImageObjects.length === 0)) return;

    const currentImage = imageObjects[currentFileIndex];
    selectDisplayImage(currentImage);
    
    if (isDeidentify && deidImageObjects[currentFileIndex]) {
      setDeidDicomHeaders(
        ConvertHeaderToTableData(deidImageObjects[currentFileIndex])
      );
    }
  }, [
    currentFileIndex,
    selectedRowData,
    imageObjects,
    deidImageObjects,
    isDeidentify,
  ]);

  useEffect(() => {
    setCurrentFileIndex(0);
    // 새로운 시리즈 선택시 로딩 상태 초기화
    setIsLoading(true);
  }, [selectedRowData]);

  // 마우스 휠 이벤트 핸들러
  const handleWheel = (event) => {
    // event.preventDefault(); // 기본 스크롤 방지
    if (!imageObjects || imageObjects.length === 0) return;
    
    if (event.deltaY < 0) {
      // 스크롤 위로
      setCurrentFileIndex((prevIndex) => Math.max(prevIndex - 1, 0));
    } else {
      // 스크롤 아래로
      setCurrentFileIndex((prevIndex) =>
        Math.min(prevIndex + 1, imageObjects.length - 1)
      );
    }
  };

  return (
    <SeriesThumbnailPreviewContainer>
      <ImgSliderWrapper onWheel={handleWheel}>
        <ImageWrapper>
          {selectedRowData ? (
            // selectedRowData가 있을 때 cornerstone 이미지를 보여줌
            <>
              <FileUploadMainImg ref={viewerRef} />
              {isLoading && (
                <LoadingOverlay>
                  <LoadingText>Loading images...</LoadingText>
                </LoadingOverlay>
              )}
            </>
          ) : (
            // selectedRowData가 null일 때 검은 화면을 표시
            <BlackScreen />
          )}
        </ImageWrapper>
        <Slider
          displayValue={`${Number(currentFileIndex) + 1} / ${
            imageObjects ? imageObjects.length : 0
          }`}
          value={currentFileIndex}
          onChange={setCurrentFileIndex}
          min={0}
          max={imageObjects ? imageObjects.length - 1 : 0}
        />
      </ImgSliderWrapper>
    </SeriesThumbnailPreviewContainer>
  );
};

export default UploadSidePanelImage;

// 스타일 컴포넌트
const SeriesThumbnailPreviewContainer = styled.div`
  display: flex;
  height: 100%;
  flex: 1;
  border: none;
  position: relative;
  background-color: black;
`;

const ImgSliderWrapper = styled.div`
  width: 100%;
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const ImageWrapper = styled.div`
  width: 100%;
  height: -webkit-fill-available;
`;

const FileUploadMainImg = styled.div`
  height: 100%;
  border: none;
  position: relative;
`;

// 사용하지 않는 스타일 컴포넌트들 제거됨

const BlackScreen = styled.div`
  width: 100%;
  height: 100%;
  background-color: black;
`;

const LoadingOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
`;

const LoadingText = styled.div`
  color: white;
  font-size: 16px;
  font-weight: bold;
  text-align: center;
`;
