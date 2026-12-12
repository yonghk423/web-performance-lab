import { useQuery } from "@tanstack/react-query";
import useApiClient from "../api/ApiContainer";
import { useAuth } from "react-oidc-context";

export const useUserInfo = () => {
  const apiClient = useApiClient();
  const auth = useAuth();

  const fetchUserInfo = async () => {
    const res = await apiClient.get("/users/info");
    return res.data;
  };

  return useQuery({
    queryKey: ["userInfoQuery"],
    queryFn: fetchUserInfo,
    enabled:
      !!auth?.isAuthenticated ||
      (import.meta.env.DEV && import.meta.env.VITE_WORKLIST_MOCK === "true"),
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
};
