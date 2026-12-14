import cornerstone from "cornerstone-core";
import cornerstoneWADOImageLoader from "cornerstone-wado-image-loader";

export function releaseLocalImage(imageId: string) {
  if (cornerstone.imageCache.getImageLoadObject(imageId)) {
    cornerstone.imageCache.removeImageLoadObject(imageId);
  }
  const index = Number(imageId.slice("dicomfile:".length));
  cornerstoneWADOImageLoader.wadouri.fileManager.remove(index);
}
