import useStore from "@/store/store";
import React, { useState, useEffect } from "react";
import { useDataSourceId } from "@/hooks";

interface SeriesData {
  seriesInstanceUID: string;
  studyInstanceUID: string;
  sopInstanceUID: string;
  seriesDescription?: string;
  seriesDate?: string;
  seriesNumber?: string;
  sopClassUID?: string;
  thumbnail?: string;
}

export const useThumbnailLoader = (apiClient: any) => {
  const { dataSourceId } = useDataSourceId();

  const loadThumbnail = async (seriesData: SeriesData) => {
    try {
      const res = await apiClient.get(
        `/dicomWeb/${dataSourceId}/studies/${seriesData.studyInstanceUID}/series/${seriesData.seriesInstanceUID}/instances/${seriesData.sopInstanceUID}/rendered`,
        { responseType: "blob" }
      );

      const myFile = new File([res.data], "imageName");
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (ev) => resolve(String(ev.target?.result));
        reader.onerror = reject;
        reader.readAsDataURL(myFile);
      });
    } catch (error) {
      console.error(`Error loading thumbnail:`, error);
      return null;
    }
  };

  return { loadThumbnail };
};
