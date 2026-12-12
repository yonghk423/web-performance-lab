import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { useNavigate, useLocation } from "react-router-dom";
import logoIcon from "@/assets/logoIcon.png";
import progress from "@/assets/progress.png";
import listBulletIcon from "@/assets/listBulletIcon.png";
import notificationIcon from "@/assets/notificationIcon.png";
import userIcon from "@/assets/userIcon.png";
import useStore from "@/store/store";
import UserInfo from "./UserInfo";
import { Progress } from "antd";
import { useUserInfo } from "@/react-query-hook/useUserInfo";

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isBlocking, setIsBlocking] = useState(false);
  const { isUploading, setIsUploading, uploadProgress, uploadSeriesList } =
    useStore();
  const [isUserInfoModal, setIsUserInfoModal] = useState(false);
  const { data: userInfo } = useUserInfo();

  const getNavItemColor = (path) => {
    return location.pathname === path ? "#00aae7" : "#d0d0d0";
  };

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isBlocking || isUploading) {
        e.preventDefault();
        e.returnValue = ""; // 경고 대화상자 표시
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isBlocking, isUploading]);

  // userIcon 클릭 시 isUserInfoModal 상태 토글
  const onClickUserInfo = () => {
    setIsUserInfoModal((prev) => !prev);
  };

  // 전체 진행률 계산
  const overallProgress = Math.floor(
    uploadSeriesList.reduce(
      (a, c) => a + (uploadProgress[c.SeriesInstanceUID] || 0),
      0
    ) / uploadSeriesList.length
  );

  return (
    <HeaderContainer>
      <LogoWrapper
        onClick={() => {
          window.location.href = `${
            import.meta.env.VITE_OIDC_REDIRECT_URI
          }/landing`;
        }}
        style={{ cursor: "pointer" }}
      >
        <Logo src={logoIcon} alt="logo" />
        <PlatformTitle>ClariPlatform</PlatformTitle>
      </LogoWrapper>
      <NavMenu>
        <LeftNavItem>
          <NavItem
            color={getNavItemColor("/demo")}
            onClick={() => navigate("/demo")}
          >
            Demo
          </NavItem>
          <NavItem
            color={getNavItemColor("/worklist")}
            onClick={() => navigate("/worklist")}
          >
            WorkList
          </NavItem>
          <NavItem
            color={getNavItemColor("/upload")}
            onClick={() => navigate("/upload")}
          >
            Upload
          </NavItem>
          {userInfo?.role === "super_admin" && (
            <>
              <NavItem
                color={getNavItemColor("/transactions")}
                onClick={() => navigate("/transactions")}
              >
                AI Transactions
              </NavItem>
              <NavItem
                color={getNavItemColor("/admin")}
                onClick={() => navigate("/admin")}
              >
                Admin
              </NavItem>
            </>
          )}
        </LeftNavItem>
        <RightNavItem>
          {isUploading && (
            <ProgressContainer>
              <Progress percent={overallProgress} size="small" />
            </ProgressContainer>
          )}
          <img
            className="userIcon"
            src={userIcon}
            alt="user"
            onClick={onClickUserInfo} // 클릭 핸들러 추가
          />
        </RightNavItem>
      </NavMenu>
      {isUserInfoModal && (
        <UserInfo onClose={() => setIsUserInfoModal(false)} />
      )}{" "}
    </HeaderContainer>
  );
};

export default Header;

const HeaderContainer = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 50px;
  /* margin: 71px 0 0; */
  padding: 11px 20px 12px;
  background-image: linear-gradient(92deg, #133949 4%, #1e242e 77%);
  overflow: auto;
  scrollbar-width: none;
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
  width: 120px;
  // height: 28px;
  // margin: 4px 20px 2px 10px;
  margin: 0px 20px 0px 0px;
  font-size: 15px;
  font-stretch: normal;
  // line-height: 1.54;
  letter-spacing: normal;
  text-align: left;
  color: #fff;
`;

const NavMenu = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
`;

const LeftNavItem = styled.div`
  display: flex;
  gap: 15px;
`;

const RightNavItem = styled.div`
  display: flex;
  align-items: center;
  gap: 15px;
  color: white;

  .progressIcon {
    width: 120px;
    height: 5px;
  }

  .listBulletIcon {
    width: 20px;
  }
  .notificationIcon {
    width: 20px;
  }
  .userIcon {
    width: 20px;
    cursor: pointer;
  }
`;

const NavItem = styled.div<{ color: string }>`
  // height: 20px;
  font-family: Pretendard;
  font-size: 14px;
  font-weight: 500;
  font-stretch: normal;
  font-style: normal;
  // line-height: 1.67;
  letter-spacing: normal;
  cursor: pointer;
  color: ${(props) => props.color};
`;

const ProgressContainer = styled.div`
  width: 120px;
  margin-right: 15px;
  .ant-progress-text {
    color: white;
  }
  .ant-progress-inner {
    background-color: rgb(44, 51, 64);
    ::after {
      background-color: #0081af;
    }
  }
`;
