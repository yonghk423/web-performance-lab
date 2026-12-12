import React from "react";
import styled, { css, keyframes } from "styled-components";

const TableAccordionIcon = ({ isExpanded }) => {
  return (
    <ButtonContainer>
      <IconContainer $isExpanded={isExpanded}>
        <svg
          width="18"
          height="18"
          viewBox="0 0 15 15"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <HorizontalLine
            d="M2.25 7.5C2.25 7.22386 2.47386 7 2.75 7H12.25C12.5261 7 12.75 7.22386 12.75 7.5C12.75 7.77614 12.5261 8 12.25 8H2.75C2.47386 8 2.25 7.77614 2.25 7.5Z"
            fill="#acafb8"
            fillRule="evenodd"
            clipRule="evenodd"
          />
          <VerticalLine
            d="M8 2.75C8 2.47386 7.77614 2.25 7.5 2.25C7.22386 2.25 7 2.47386 7 2.75V7H2.75C2.47386 7 2.25 7.22386 2.25 7.5C2.25 7.77614 2.47386 8 2.75 8H7V12.25C7 12.5261 7.22386 12.75 7.5 12.75C7.77614 12.75 8 12.5261 8 12.25V8H12.25C12.5261 8 12.75 7.77614 12.75 7.5C12.75 7.22386 12.5261 7 12.25 7H8V2.75Z"
            fill="#acafb8"
            fillRule="evenodd"
            clipRule="evenodd"
            $isExpanded={isExpanded}
          />
        </svg>
      </IconContainer>
    </ButtonContainer>
  );
};

export default TableAccordionIcon;

// Styled-components

const rotateAnimation = keyframes`
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(90deg);
  }
`;

const IconContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  transition: transform 0.5s ease; /* 애니메이션 속도를 0.5초로 설정 */

  ${({ $isExpanded }) =>
    $isExpanded &&
    css`
      transform: rotate(180deg);
    `}
`;

const HorizontalLine = styled.path`
  transition: fill 0.5s ease; /* 애니메이션 속도를 0.5초로 설정 */
`;

const VerticalLine = styled.path`
  transition: opacity 0.5s ease; /* 애니메이션 속도를 0.5초로 설정 */

  ${({ $isExpanded }) =>
    $isExpanded &&
    css`
      opacity: 0;
    `}
`;

const ButtonContainer = styled.div`
  cursor: pointer;
  position: relative;
  width: 18px;
  height: 18px;
  border-radius: 2px;
  border: solid 1px rgba(255, 255, 255, 0.1);
`;
