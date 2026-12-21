import type { WorklistSeries } from "@/features/Worklist/services/groupSeries";
import { decodeDicomRows } from "./decodeDicomRows";
import { useQuery } from "@tanstack/react-query";
import useApiClient from "@/api/ApiContainer";
import useStore from "@/store/store";
import { useDataSourceId } from "@/hooks";

export const useSeries = (customDataSourceId?: string) =>
  useSeriesQuery(false, customDataSourceId);

export const useWorklistSeries = () => useSeriesQuery(true);

function useSeriesQuery(worklist: boolean, customDataSourceId?: string) {
  const { isDemo } = useStore();
  // 기본 데이터소스 ID 사용, 하지만 customDataSourceId가 제공되면 그것을 대신 사용
  let { dataSourceId } = useDataSourceId();
  if (customDataSourceId) {
    dataSourceId = customDataSourceId;
  } else if (isDemo) {
    dataSourceId = "demo";
  }
  
  const apiClient = useApiClient();

  const fetchSeries = async ({ signal }: { signal: AbortSignal }) => {
    if (!dataSourceId) {
      return [];
    }

    try {
      const res = await apiClient.get(
        `/dicomWeb/${dataSourceId}/series?includefield=StudyDescription,SeriesNumber,PatientSex,PatientName&limit=5000`,
        { signal, responseType: worklist ? "arraybuffer" : "json" }
      );
      if (res.status === 204) return [];

      return worklist ? decodeDicomRows<WorklistSeries>(res.data, signal) : res.data;
    } catch (error) {
      console.error("Error fetching series:", error);

      throw error;
    }
  };

  return useQuery({
    queryKey: worklist ? ["series", dataSourceId, "worklist"] : ["series", dataSourceId],
    ...(worklist && { structuralSharing: false, gcTime: 0 }),
    queryFn: fetchSeries,
    enabled: !!dataSourceId,
    refetchOnWindowFocus: false,
    staleTime: 1000,
  });
};
