import React, { Suspense, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import styled, { ThemeProvider } from "styled-components";
import useColorStore from "@/store/colorStore";
import Header from "./Header";
import { useLocation } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import useApiClient from "@/api/ApiContainer";
import useStore from "@/store/store";

const RootLayout = () => {
  const { isDarkMode, toggleDarkMode, isCollapsed, toggleSidebar } =
    useColorStore();

  const location = useLocation();
  const auth = useAuth();
  const apiClient = useApiClient();
  const isLocalWorklist =
    import.meta.env.DEV && import.meta.env.VITE_WORKLIST_MOCK === "true";
  const {
    dataSources,
    setDataSources,
    accessToken,
    setAccessToken,
    setDataSourceId,
  } = useStore();

  useEffect(() => {
    if (auth.isAuthenticated || accessToken || isLocalWorklist) {
      (async () => {
        try {
          const response = await apiClient.get("/datasource");
          const datasources = Array.isArray(response.data)
            ? response.data
            : [response.data];
          setDataSources(datasources);

          // normal datasources 중에 하나만 있으면 그것을 선택
          const normalDatasources = datasources.filter(
            (d) => !["demo", "samples", "intermediate"].includes(d.name)
          );
          if (normalDatasources.length == 1) {
            setDataSourceId(normalDatasources[0].id);
          } else if (normalDatasources.length >= 2) {
            // 여러개 있다면 sessionStorage에 저장된 것을 할당 시도
            const sessionDatasourceId = sessionStorage.getItem(
              "selectedDataSourceId"
            );
            // 할당 불가시 첫번째 것을 할당
            if (datasources.find((d) => d.id == sessionDatasourceId)) {
              setDataSourceId(sessionDatasourceId);
            } else {
              const publicDataSource = normalDatasources.find((d) => d.label.includes("public"));
              if (publicDataSource) {
                setDataSourceId(publicDataSource.id);
              } else {
                setDataSourceId(normalDatasources[0].id);
              }
            }
          }
        } catch (error) {
          console.error("Error fetching data:", error);
          setDataSources([]);
        }
      })();
      return;
    }

    // 인증 서버가 없어도 홈 화면은 연다
    setDataSources([]);
  }, [auth.isAuthenticated, accessToken, isLocalWorklist]);

  useEffect(() => {
    if (location.search) {
      const params = new URLSearchParams(location.search);
      const accessToken = params.get("accessToken");
      if (accessToken) {
        setAccessToken(accessToken);
        sessionStorage.setItem("accessToken", accessToken);
      } else {
        setAccessToken(null);
      }
    } else {
      const accessToken = sessionStorage.getItem("accessToken");
      if (accessToken) {
        setAccessToken(accessToken);
      } else {
        setAccessToken(null);
      }
    }
  }, [location]);

  return (
    <LayoutContainer>
      <Header />
      <MainContentContainer>
        <MainContentWrapper>
          {dataSources ? (
            <Suspense
              fallback={<LoadingContainer><LoadingSpinner /></LoadingContainer>}
            >
              <Outlet />
            </Suspense>
          ) : (
            <LoadingContainer>
              <LoadingSpinner />
            </LoadingContainer>
          )}
        </MainContentWrapper>
      </MainContentContainer>
    </LayoutContainer>
  );
};

export default RootLayout;

const LayoutContainer = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  height: 100dvh;
  width: 100dvw;
  /* background-color: ${(props) => props.theme.background}; */
  background-color: #252b37;
  color: ${(props) => props.theme.color};
`;

const MainContentContainer = styled.div`
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
  /* background-color: ${(props) => props.theme.background}; */
`;

const MainContentWrapper = styled.div`
  display: flex;
  flex: 1;
  overflow: hidden;
`;

const LoadingContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  width: 100%;
`;

const LoadingSpinner = styled.div`
  border: 4px solid #f3f3f3;
  border-top: 4px solid #555555;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;

  @keyframes spin {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
`;
