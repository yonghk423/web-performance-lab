import { useQuery } from "@tanstack/react-query";
import useApiClient from "@/api/ApiContainer";
import useStore from "@/store/store";
import { useDataSourceId } from "@/hooks";

export const useRendered = (
  studyInstanceUID,
  seriesInstanceUID,
  sopInstanceUID,
  instance,
  abortController: AbortController | null = null,
  customDataSourceId?: string
) => {
  const { isDemo } = useStore();
  let { dataSourceId } = useDataSourceId();
  if (customDataSourceId) {
    dataSourceId = customDataSourceId;
  } else if (isDemo) {
    dataSourceId = "demo";
  }

  const apiClient = useApiClient();

  const fetchRendered = async ({ signal }: { signal: AbortSignal }) => {
    const res = await apiClient.get<Blob>(
      `/dicomWeb/${dataSourceId}/studies/${studyInstanceUID}/series/${seriesInstanceUID}/instances/${sopInstanceUID}/rendered`,
      { responseType: "blob", signal: abortController?.signal ?? signal }
    );
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(res.data);
    });
  };

  return useQuery({
    queryKey: [
      "rendered",
      dataSourceId,
      studyInstanceUID,
      seriesInstanceUID,
      sopInstanceUID,
    ],
    queryFn: fetchRendered,
    enabled:
      !!dataSourceId &&
      !!studyInstanceUID &&
      !!seriesInstanceUID &&
      !!sopInstanceUID &&
      ["CT", "PT", "MR", "CR", "DX", "MG", "SC"].includes(instance?.Modality),
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 60 * 24,
  });
};
