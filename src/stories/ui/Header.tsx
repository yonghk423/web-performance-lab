import React from "react";
import styled from "styled-components";
import logoIcon from "@/assets/logoIcon.png"; // 이미지 파일을 LogoImage로 가져오기

const Header = () => {
  return (
    <HeaderContainer>
      <LogoWrapper>
        <Logo src={logoIcon} alt="logo" /> {/* 이미지 컴포넌트로 사용 */}
        <PlatformTitle>clariPlatform</PlatformTitle>
      </LogoWrapper>
      <NavMenu>
        <LeftNavItem>
          <NavItem>Quick Demo</NavItem>
          <NavItem>Study Browser</NavItem>
          <NavItem>Sort</NavItem>
          <NavItem>Upload</NavItem>
          <NavItem>AI Transactions</NavItem>
          <NavItem>Admin</NavItem>
        </LeftNavItem>
        <RightNavItem>
          <div>1</div>
          <div>2</div>
          <div>3</div>
          <div>4</div>
        </RightNavItem>
      </NavMenu>
    </HeaderContainer>
  );
};

export default Header;

const HeaderContainer = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;

  height: 50px;
  margin: 71px 0 0;
  padding: 11px 20px 12px;
  background-image: linear-gradient(92deg, #133949 4%, #1e242e 77%);
`;

const LogoWrapper = styled.div`
  display: flex;
  align-items: center;
`;

const Logo = styled.img`
  width: 80px;
  margin-right: 10px;
`;

const PlatformTitle = styled.div`
  width: 77px;
  height: 20px;
  margin: 4px 20px 2px 10px;
  font-family: Pretendard;
  font-size: 13px;
  font-weight: 500;
  font-stretch: normal;
  font-style: normal;
  line-height: 1.54;
  letter-spacing: normal;
  text-align: left;
  color: #fff;
`;

const NavMenu = styled.div`
  display: flex;
  justify-content: space-between;
  width: 100%;
`;

const LeftNavItem = styled.div`
  display: flex;
  gap: 15px;

  color: #acafb8;
`;

const RightNavItem = styled.div`
  display: flex;
  gap: 15px;
  color: white;
`;

const NavItem = styled.a`
  height: 20px;
  font-family: Pretendard;
  font-size: 12px;
  font-weight: 500;
  font-stretch: normal;
  font-style: normal;
  line-height: 1.67;
  letter-spacing: normal;

  &:hover {
    text-decoration: underline;
  }
`;
