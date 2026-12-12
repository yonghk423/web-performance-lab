import { useCallback, useRef } from "react";
import cornerstone from "cornerstone-core";
import cornerstoneWADOImageLoader from "cornerstone-wado-image-loader";

export const useImageCache = () => {
  const imageIdsRef = useRef<string[]>([]);

  const cleanupImages = useCallback((imageIds: string[]) => {
    imageIds.forEach((imageId) => {
      try {
        if (cornerstone.imageCache.imageCache.hasOwnProperty(imageId)) {
          cornerstone.imageCache.removeImageLoadObject(imageId);
        }
        const fileId = Number(imageId.substr(10));
        if (!isNaN(fileId)) {
          cornerstoneWADOImageLoader.wadouri.fileManager.remove(fileId);
        }
      } catch (error) {
        console.warn("Failed to cleanup image:", imageId, error);
      }
    });
  }, []);

  const loadImages = useCallback(
    async (files: File[]) => {
      // 이전 이미지들 정리
      cleanupImages(imageIdsRef.current);

      const imageIds = files.map((file) =>
        cornerstoneWADOImageLoader.wadouri.fileManager.add(file)
      );

      imageIdsRef.current = imageIds;

      try {
        const imageObjects = await Promise.all(
          imageIds.map((imageId) => cornerstone.loadAndCacheImage(imageId))
        );
        return { imageIds, imageObjects };
      } catch (error) {
        console.error("Failed to load images:", error);
        cleanupImages(imageIds);
        throw error;
      }
    },
    [cleanupImages]
  );

  const cleanup = useCallback(() => {
    cleanupImages(imageIdsRef.current);
    imageIdsRef.current = [];
  }, [cleanupImages]);

  return { loadImages, cleanup };
};
