import React, { useState, useEffect } from "react";
import * as RadixSlider from "@radix-ui/react-slider";
import styled from "styled-components";

const Slider = ({ value, onChange, min = 0, max, displayValue }) => {
  const [isFocused, setIsFocused] = useState(false);
  return (
    <SliderContainer>
      <SliderRoot
        onMouseOver={(e) => setIsFocused(e)}
        onMouseOut={(e) => setIsFocused(!e)}
        value={[value]}
        min={min}
        max={max}
        step={1}
        onValueChange={onChange}
        orientation="vertical"
        inverted={true}
      >
        <SliderTrack>
          <SliderRange />
        </SliderTrack>
        <SliderThumb>
          {isFocused && (
            <ValueDisplay>
              {displayValue ? displayValue : value}
              <ValueArrow />
            </ValueDisplay>
          )}
        </SliderThumb>
      </SliderRoot>
    </SliderContainer>
  );
};

export default Slider;

// Styled-components

const SliderContainer = styled.div`
  height: 100%; /* 수직 슬라이더의 높이를 설정 */
  // height: 200px; /* 수직 슬라이더의 높이를 설정 */
  display: flex;
  align-items: center;
  justify-content: center;

  position: absolute;
  padding: 20px 0px;
  right: 10px;
`;

const SliderRoot = styled(RadixSlider.Root)`
  position: relative;
  display: flex;
  flex-direction: column; /* 수직 방향으로 변경 */
  align-items: center;
  width: 20px; /* 슬라이더의 폭 */
  height: 100%; /* 부모 컨테이너에 맞게 높이 설정 */
`;

const SliderTrack = styled(RadixSlider.Track)`
  position: relative;
  background-color: #ddd;
  width: 2px; /* 수직 슬라이더의 폭 */
  height: 100%; /* 슬라이더 트랙의 높이 */
  // background-color: #9eaabe;
  background-color: #2c3340;
  border-radius: 4.5px;
`;

const SliderRange = styled(RadixSlider.Range)`
  position: absolute;
  width: 100%; /* 수직 슬라이더의 폭에 맞춤 */
  border-radius: 4.5px;
  // background-color: #2c3340;
  background-color: #9eaabe;
`;

const SliderThumb = styled(RadixSlider.Thumb)`
  display: block;
  width: 6px;
  height: 16px;
  background-color: #9eaabe;
  border-radius: 4.5px;
  position: relative;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  margin-bottom: -10px; /* Thumb 위치를 트랙 위로 조정 */
  border: solid 1.5px #576070;

  &:hover {
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2); /* Hover 시 약간의 그림자 */
    border: 1.8px solid #576070;
  }

  &:focus {
    outline: none; /* 기본 포커스 테두리 제거 */
  }
`;

const ValueDisplay = styled.div`
  position: absolute;
  right: 250%; /* 수직 슬라이더의 왼쪽에 위치 */
  top: 50%;
  transform: translateY(-50%);
  background-color: rgba(0, 0, 0, 0.7); /* 반투명 블랙 */
  color: #fff;
  padding: 5px 10px;
  border-radius: 20px;
  font-size: 9px;
  white-space: nowrap;
  pointer-events: none; /* 값 요소가 클릭을 막지 않도록 함 */
  margin-left: 8px; /* Thumb와의 간격 */
  background-color: #576070;
`;

const ValueArrow = styled.div`
  position: absolute;
  right: -4px; /* 화살표를 Thumb와 연결 */
  top: 50%;
  transform: translateY(-50%);
  width: 0;
  height: 0;
  border-top: 6px solid transparent;
  border-bottom: 6px solid transparent;
  border-left: 8px solid #576070; /* 반투명 블랙 화살표 */
`;
