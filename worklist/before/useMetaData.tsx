// src/hooks/useStudies.ts
import { useQuery } from "@tanstack/react-query";
import useApiClient from "@/api/ApiContainer";
import useStore from "@/store/store";
import { useDataSourceId } from "@/hooks/index";

export const useMetaData = (studyInstanceUID) => {
  const apiClient = useApiClient();
  const { isDemo } = useStore();
  let { dataSourceId } = useStore();
  if (isDemo) dataSourceId = "demo";

  const fetchMetaData = async (studyInstanceUID, dataSourceId) => {
    const res = await apiClient.get(
      `/dicomWeb/${dataSourceId}/studies/${studyInstanceUID}/metadata`
    );
    return res;
  };

  return useQuery({
    queryKey: ["metaData", studyInstanceUID, dataSourceId],
    queryFn: () => fetchMetaData(studyInstanceUID, dataSourceId),
    enabled: !!dataSourceId && !!studyInstanceUID,
    // 수정된 옵션들
    refetchOnMount: false, // 불필요한 리페치 방지
    staleTime: 1000 * 60 * 5, // 5분 동안 데이터를 'fresh'하게 유지
    cacheTime: 1000 * 60 * 10, // 10분 동안 캐시 유지
    retry: 1, // 실패시 재시도 횟수 제한
    refetchOnWindowFocus: false, // 윈도우 포커스시 리페치 방지
  });
};

//    enabled: dataSourceId !== undefined && studyInstanceUID !== undefined,
