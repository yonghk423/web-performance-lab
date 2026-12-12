// src/hooks/useStudies.ts
import { useQuery } from "@tanstack/react-query";
import useApiClient from "@/api/ApiContainer";
import useStore from "@/store/store";
import demoTransactions from "@/assets/demoTransactions.json";

export const useTransaction = () => {
  const apiClient = useApiClient();
  const { isDemo, selectedOrganization } = useStore();

  const fetchTransaction = async () => {
    if (selectedOrganization) {
      const resData = await apiClient.get(
        `/admin/organizations/${selectedOrganization.id}/transactions?limit=5000`
      );
      return resData.data;
    }
    const resData = await apiClient.get("/transactions?limit=5000");

    return resData.data;
  };

  const fetchDemoTransaction = () => {
    return demoTransactions
  }

  return useQuery({
    queryKey: ["transaction", isDemo, selectedOrganization],
    queryFn: isDemo ? fetchDemoTransaction : fetchTransaction,
    // refetchInterval: 10000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
};
