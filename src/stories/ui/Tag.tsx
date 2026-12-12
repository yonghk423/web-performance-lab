import React from "react";
import * as AccessibleIcon from "@radix-ui/react-accessible-icon";
import styled, { css } from "styled-components";

// 라벨에 따라 다른 스타일을 반환하는 함수
const getTagStyles = (label: string) => {
  switch (label) {
    case "Original":
      return css`
        background-color: #ffcc00;
        color: #000;
      `;
    case "ClariMetabo":
      return css`
        background-color: #00ccff;
        color: #fff;
      `;
    case "ClariCT.AI":
      return css`
        background-color: #ff66cc;
        color: #fff;
      `;
    case "ClariPulmo":
      return css`
        background-color: #66ff66;
        color: #000;
      `;
    default:
      return css`
        background-color: #e0e0e0;
        color: #000;
      `;
  }
};

// Styled-component로 태그 컴포넌트를 생성
const StyledTag = styled.div<{ label: string }>`
  padding: 5px 10px;
  border-radius: 3px;
  font-size: 14px;
  width: 100px;

  /* 라벨에 따라 동적으로 스타일 적용 */
  ${(props) => getTagStyles(props.label)}
`;

const Tag = ({ label }: { label: string }) => {
  return (
    <AccessibleIcon.Root label={label}>
      <StyledTag label={label}>{label}</StyledTag>
    </AccessibleIcon.Root>
  );
};

// 여러 개의 Tag 컴포넌트를 렌더링하는 App 컴포넌트
const App = () => {
  return (
    <div>
      <Tag label="Original" />
      <Tag label="ClariMetabo" />
      <Tag label="ClariCT.AI" />
      <Tag label="ClariPulmo" />
    </div>
  );
};

export default App;
