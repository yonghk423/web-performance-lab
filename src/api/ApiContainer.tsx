import axios from "axios";
import { useAuth } from "react-oidc-context";
import { useEffect } from "react";
import useStore from "@/store/store";

export const apiBaseURL = import.meta.env.VITE_API_BASE_URL;

const apiClient = axios.create({
  baseURL: apiBaseURL,
});

const useApiClient = () => {
  const auth = useAuth();
  const { accessToken } = useStore();

  useEffect(() => {
    const requestInterceptor = apiClient.interceptors.request.use((config) => {
      // auth.user?.access_token이 있는 경우 Authorization 헤더에 추가
      if (auth.user?.access_token || accessToken) {
        config.headers.Authorization = `Bearer ${
          accessToken ? accessToken : auth.user.access_token
        }`;
      }
      return config;
    });

    // 컴포넌트 언마운트 시 인터셉터 해제
    return () => {
      apiClient.interceptors.request.eject(requestInterceptor);
    };
  }, [auth.user, accessToken]);

  return apiClient;
};

export default useApiClient;
