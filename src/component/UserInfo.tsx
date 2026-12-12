import useStore from "@/store/store";
import React, { useState } from "react";
import { useAuth } from "react-oidc-context";
import styled from "styled-components";
import { useUserInfo } from "@/react-query-hook";
import useApiClient from "@/api/ApiContainer";

const UserInfo = ({ onClose }) => {
  const apiClient = useApiClient();
  const auth = useAuth();
  const { data: userInfo } = useUserInfo();
  const { setAccessToken } = useStore();

  const handleLogout = () => {
    sessionStorage.removeItem("selectedDataSourceId");
    sessionStorage.removeItem("accessToken");
    setAccessToken(null);
    auth.signoutRedirect();
  };

  const handlePasswordReset = async () => {
    try {
      const response = await apiClient.get(`/users/reset_password`);
      window.open(response.data.url, "_blank");
    } catch (error) {
      console.log("error", error);
    }
  };

  return (
    <ModalOverlay>
      <ModalContainer>
        <CloseButton onClick={onClose}>×</CloseButton>
        <Title>User Information</Title>
        <Content>
          <UserSection>
            <UserTitle>User Info</UserTitle>
            <UserItem>
              Organization:{" "}
              <span style={{ float: "right", marginRight: "20px" }}>
                {userInfo?.organization_name}
              </span>
            </UserItem>
            <UserItem>
              Name:{" "}
              <span style={{ float: "right", marginRight: "20px" }}>
                {userInfo?.name}
              </span>
            </UserItem>
            <UserItem>
              Nickname:{" "}
              <span style={{ float: "right", marginRight: "20px" }}>
                {auth.user?.profile.nickname}
              </span>
            </UserItem>
            <UserItem>
              Status:{" "}
              <span style={{ float: "right", marginRight: "20px" }}>
                {userInfo?.is_active ? "Active" : "Inactive"}
              </span>
            </UserItem>
          </UserSection>

          <Separator />

          <LicenseSection>
            <LicenseTitle>License Info</LicenseTitle>
            {userInfo?.license_app_list.map((license, index) => (
              <LicenseItem key={index}>
                <AppName>{license.app_name}</AppName>
                <AppDetail>
                  <span>App Version:</span>
                  <span style={{ float: "right", marginRight: "20px" }}>
                    {license.version}
                  </span>
                </AppDetail>
                <AppDetail>
                  {(license.license_start_timestamp ||
                    license.license_end_timestamp) && (
                    <span>Expiration Date: </span>
                  )}
                  <span style={{ float: "right", marginRight: "20px" }}>
                    <span>
                      {license.license_start_timestamp
                        ? `${new Date(
                            license.license_start_timestamp
                          ).toLocaleDateString()} `
                        : ""}
                    </span>
                    <span>
                      {license.license_end_timestamp
                        ? `- ${new Date(
                            license.license_end_timestamp
                          ).toLocaleDateString()}`
                        : ""}
                    </span>
                  </span>
                </AppDetail>
                <AppDetail>
                  {license.license_count && <span>Remaining Count:</span>}
                  <span style={{ float: "right", marginRight: "20px" }}>
                    {license.license_count}
                  </span>
                </AppDetail>
                {index < userInfo.license_app_list.length - 1 && <Separator />}
              </LicenseItem>
            ))}
          </LicenseSection>

          <Separator />

          <PasswordResetSection>
            <PasswordResetTitle>Password Reset</PasswordResetTitle>
            <PasswordResetDescription>
              You will be redirected to the page to set a new password.
            </PasswordResetDescription>
            <ResetButton onClick={handlePasswordReset}>
              Get Password Reset Link
            </ResetButton>
          </PasswordResetSection>
        </Content>
        <LogoutButton onClick={handleLogout}>Log out</LogoutButton>
      </ModalContainer>
    </ModalOverlay>
  );
};

export default UserInfo;

// Styled Components
const ModalOverlay = styled.div`
  z-index: 1000;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
`;

const ModalContainer = styled.div`
  position: relative;
  z-index: 1;
  padding: 20px;
  width: 600px;
  height: 600px;
  border-radius: 8px;
  background-color: #2c3340;
  color: #fff;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
`;

const CloseButton = styled.button`
  position: absolute;
  top: 10px;
  right: 10px;
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #fff;
`;

const Title = styled.h2`
  margin-top: 0;
`;

const Content = styled.div`
  margin-top: 10px;
  line-height: 1.5;
  max-height: 450px;
  overflow-y: auto;
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  padding-right: 10px;
`;

const UserSection = styled.div`
  margin-bottom: 20px;
`;

const UserTitle = styled.h3`
  margin-bottom: 10px;
  border-bottom: 1px solid #fff;
  padding-bottom: 5px;
`;

const UserItem = styled.div`
  margin-left: 10px;
  margin-bottom: 10px;
`;

const LicenseSection = styled.div`
  margin-top: 20px;
  flex-grow: 1;
`;

const LicenseTitle = styled.h3`
  margin-bottom: 10px;
  border-bottom: 1px solid #fff;
  padding-bottom: 5px;
`;

const LicenseItem = styled.div`
  margin-left: 10px;
  margin-bottom: 10px;
`;

const AppName = styled.div`
  font-size: 16px;
`;

const AppDetail = styled.div`
  margin-left: 10px;
  font-size: 14px;
  color: #999;
`;

const Separator = styled.hr`
  border: 0;
  border-top: 1px solid #555;
  margin: 10px 0;
`;

const LogoutButton = styled.button`
  align-self: flex-end;
  margin-top: 20px;
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  background-color: #3f4859;
  color: #fff;
`;

const PasswordResetSection = styled.div`
  margin-top: 20px;
  padding: 15px;
  background-color: #3f4859;
  border-radius: 8px;
`;

const PasswordResetTitle = styled.h3`
  margin-bottom: 10px;
  color: #fff;
  font-size: 16px;
`;

const PasswordResetDescription = styled.p`
  font-size: 14px;
  color: #ccc;
  margin-bottom: 15px;
`;

const ResetButton = styled.button`
  padding: 8px 16px;
  background-color: #4a90e2;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;

  &:hover {
    background-color: #357abd;
  }
`;

const ResetMessage = styled.div`
  margin-top: 10px;
  color: #ff6b6b;
  font-size: 14px;
`;

const ResetLinkContainer = styled.div`
  margin-top: 15px;
  padding: 10px;
  background-color: #2c3340;
  border-radius: 4px;
`;

const ResetLink = styled.a`
  color: #4a90e2;
  text-decoration: none;
  font-size: 14px;

  &:hover {
    text-decoration: underline;
  }
`;
