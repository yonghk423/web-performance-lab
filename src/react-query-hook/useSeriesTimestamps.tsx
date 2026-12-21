import { useQuery } from "@tanstack/react-query";
import useApiClient from "@/api/ApiContainer";
import useStore from "@/store/store";
import demoSeriesTimestamps from "@/assets/demoSeriesTimestamps.json";

export const useSeriesTimestamps = () => {
  const apiClient = useApiClient();
  const { isDemo, dataSourceId } = useStore();

  const fetchSeriesTimestamps = async () => {
    const url = "/dicom_logs/" + dataSourceId + "?level=SERIES";
    try {
      const res = await apiClient.get(url);
      return res.data;
    } catch (error) {
      console.error("Error fetching series timestamps:", error);
      return [];
    }
  };

  const fetchDemoSeriesTimestamps = () => {
    return demoSeriesTimestamps;
  };

  return useQuery({
    queryKey: ["SeriesTimestamps", isDemo, dataSourceId],
    queryFn: isDemo ? fetchDemoSeriesTimestamps : fetchSeriesTimestamps,
    enabled: isDemo || !!dataSourceId,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    structuralSharing: false,
    gcTime: 0,
    staleTime: 1000,
  });
};
