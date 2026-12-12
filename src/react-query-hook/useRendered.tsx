import { useQuery } from "@tanstack/react-query";
import useApiClient from "@/api/ApiContainer";
import useStore from "@/store/store";
import { useDataSourceId } from "@/hooks";
import axios from "axios";

export const useRendered = (
  studyInstanceUID,
  seriesInstanceUID,
  sopInstanceUID,
  instance,
  abortController = null,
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

  const fetchRendered = async () => {
    try {
      const config = { responseType: "blob" };
      if (abortController) config.signal = abortController.signal;
      const res = await apiClient.get(
        `/dicomWeb/${dataSourceId}/studies/${studyInstanceUID}/series/${seriesInstanceUID}/instances/${sopInstanceUID}/rendered`,
        config
      );

      const myFile = new File([res.data], "imageName");
      const rendered = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const previewImage = String(ev.target?.result);

          resolve(previewImage);
        };
        reader.readAsDataURL(myFile);
      });

      return rendered;
    } catch (error) {
      if (axios.isCancel(error)) {
        console.log(error.message);
      } else if (error.response.status == 404) {
        console.error("Error fetching rendered:", error);
      }

      throw error;
    }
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
