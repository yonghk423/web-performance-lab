import { useQuery } from "@tanstack/react-query";
import useApiClient from "@/api/ApiContainer";
import useStore from "@/store/store";
import { indexStudyMetadata, type StudyInstance } from "@/features/Worklist/services/studyMetadata";
import { decodeDicomRows } from "./decodeDicomRows";

export const useMetaData = (studyInstanceUID?: string | null) => {
  const apiClient = useApiClient();
  const { isDemo } = useStore();
  let { dataSourceId } = useStore();
  if (isDemo) dataSourceId = "demo";

  return useQuery({
    queryKey: ["metaData", studyInstanceUID, dataSourceId],
    queryFn: async ({ signal }) => {
      if (!dataSourceId || !studyInstanceUID) throw new Error("Missing study or data source");
      const res = await apiClient.get<ArrayBuffer>(
        `/dicomWeb/${dataSourceId}/studies/${studyInstanceUID}/metadata`,
        { signal, responseType: "arraybuffer" }
      );
      const rows = res.status === 204 ? [] : await decodeDicomRows<StudyInstance>(res.data, signal);
      return indexStudyMetadata(studyInstanceUID, rows);
    },
    enabled: !!dataSourceId && !!studyInstanceUID,
    structuralSharing: false,
    refetchOnMount: false,
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
  });
};
