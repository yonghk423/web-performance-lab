import { useEffect } from "react";
import useStore from "@/store/store";

export const useDataSourceId = () => {
  const { dataSourceId, setDataSourceId } = useStore();

  useEffect(() => {
    const saveddataSourceId = sessionStorage.getItem("selectedDataSourceId");
    if (saveddataSourceId && saveddataSourceId !== dataSourceId) {
      setDataSourceId(saveddataSourceId);
    }
  }, [dataSourceId]);

  return { dataSourceId, setDataSourceId };
};
