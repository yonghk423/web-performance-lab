import { useQuery } from "@tanstack/react-query";
import useApiClient from "@/api/ApiContainer";
import useStore from "@/store/store";
import demoStudyTimestamps from "@/assets/demoStudyTimestamps.json";

export const useStudyTimestamps = () => {
  const apiClient = useApiClient();
  const { isDemo, dataSourceId } = useStore();

  const fetchStudyTimestamps = async () => {
    const url = "/dicom_logs/" + dataSourceId + "?level=STUDY";
    const res = await apiClient.get(url);
    return res.data;
  };

  const fetchDemoStudyTimestamps = () => {
    return demoStudyTimestamps;
  };

  return useQuery({
    queryKey: ["studyTimestamps", isDemo, dataSourceId],
    queryFn: isDemo ? fetchDemoStudyTimestamps : fetchStudyTimestamps,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
};
