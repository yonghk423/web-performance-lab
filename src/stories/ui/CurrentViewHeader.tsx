import React from "react";
import styled from "styled-components";

const CurrentViewHeader = () => {
  return (
    <HeaderContainer>
      <CurrentViewHeaderIcon>icon</CurrentViewHeaderIcon>
      <HeaderTitle>WorkList</HeaderTitle>
    </HeaderContainer>
  );
};

export default CurrentViewHeader;

const HeaderContainer = styled.div`
  display: flex;
  align-items: center;
  height: 50px;
  margin: 50px 0 0;
  padding: 13px 1423px 13px 20px;
  background-color: #2c3340;
`;

const CurrentViewHeaderIcon = styled.div`
  color: #bcbecf;
  border: 1px solid red;
`;

const HeaderTitle = styled.h1`
  height: 19px;
  margin: 2px 0 3px 10px;
  font-family: Pretendard;
  font-size: 16px;
  font-weight: bold;
  font-stretch: normal;
  font-style: normal;
  line-height: normal;
  letter-spacing: normal;
  text-align: left;
  color: #bcbecf;
`;
