import { useQuery } from "@tanstack/react-query";
import useApiClient from "@/api/ApiContainer";
import useStore from "@/store/store";
import { useRef } from "react";
import { useDataSourceId } from "@/hooks";
export const useStudies = () => {
  const { isDemo } = useStore();
  let { dataSourceId } = useDataSourceId();
  if (isDemo) dataSourceId = "demo";
  const apiClient = useApiClient();
  const prevdataSourceIdRef = useRef(dataSourceId);

  const fetchStudies = async () => {
    if (!dataSourceId) {
      return [];
    }

    try {
      const res = await apiClient.get(
        `/dicomWeb/${dataSourceId}/studies?includefield=all`
      );
      prevdataSourceIdRef.current = dataSourceId; // 성공적인 요청 후에만 prevdataSourceId 업데이트
      if (res.status == 204) return [];
      return res.data;
    } catch (error) {
      console.error("Error fetching studies:", error);
      throw error;
    }
  };

  const defaultOptions = {
    queryKey: ["studies", dataSourceId],
    queryFn: fetchStudies,
    enabled: dataSourceId !== undefined,
    // refetchOnMount: false,
    // staleTime: 1000 * 60 * 5,
    // gcTimes: 1000 * 60 * 5,
    refetchOnWindowFocus: false,

    onSuccess: () => {
      console.log(
        "Successfully fetched studies for dataSourceId:",
        dataSourceId
      );
    },
    onError: (error) => {
      console.error("Failed to fetch studies:", error);
    },
  };

  return useQuery(defaultOptions);
};
