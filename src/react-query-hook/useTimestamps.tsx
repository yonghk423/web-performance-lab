import { useQuery } from "@tanstack/react-query";
import useApiClient from "../api/ApiContainer";

export const useTimestamps = () => {
  const apiClient = useApiClient();

  const fetchStudyTimestamps = async () => {
    const res = await apiClient.get("/dicom_log?level=STUDY");
    return res;
  };

  const fetchSeriesTimestamps = async () => {
    const res = await apiClient.get("/dicom_log?level=SERIES");
    return res;
  };

  const studyQuery = useQuery({
    queryKey: ["studyTimestamps"],
    queryFn: fetchStudyTimestamps,
  });

  const seriesQuery = useQuery({
    queryKey: ["seriesTimestamps"],
    queryFn: fetchSeriesTimestamps,
  });

  return {
    studyTimestamps: studyQuery.data,
    seriesTimestamps: seriesQuery.data,
    isLoading: studyQuery.isLoading || seriesQuery.isLoading,
    error: studyQuery.error || seriesQuery.error,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  };
};
