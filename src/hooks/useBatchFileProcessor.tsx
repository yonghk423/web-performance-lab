import { useCallback, useRef } from "react";
import dcmjs from "dcmjs";

interface FileProcessingResult {
  validFiles: File[];
  duplicateFiles: File[];
  invalidFiles: File[];
}

export const useBatchFileProcessor = () => {
  const fileIdentifierCache = useRef<Map<string, string>>(new Map());

  const getDicomIdentifier = useCallback(
    async (file: File): Promise<string> => {
      const cacheKey = `${file.name}-${file.size}-${file.lastModified}`;

      if (fileIdentifierCache.current.has(cacheKey)) {
        return fileIdentifierCache.current.get(cacheKey)!;
      }

      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            const arrayBuffer = e.target?.result as ArrayBuffer;
            const dicomData = dcmjs.data.DicomMessage.readFile(arrayBuffer);

            const studyUID = dicomData.dict["00200010"]?.Value?.[0] || "";
            const seriesUID = dicomData.dict["0020000E"]?.Value?.[0] || "";
            const instanceUID = dicomData.dict["00080018"]?.Value?.[0] || "";

            const identifier = `${studyUID}-${seriesUID}-${instanceUID}`;
            fileIdentifierCache.current.set(cacheKey, identifier);
            resolve(identifier);
          } catch (error) {
            reject(error);
          }
        };
        reader.onerror = () => reject(new Error("파일 읽기 실패"));
        reader.readAsArrayBuffer(file);
      });
    },
    []
  );

  const processBatchFiles = useCallback(
    async (
      newFiles: File[],
      existingFiles: File[] = [],
      batchSize: number = 10
    ): Promise<FileProcessingResult> => {
      const result: FileProcessingResult = {
        validFiles: [],
        duplicateFiles: [],
        invalidFiles: [],
      };

      // 기존 파일들의 식별자를 미리 생성
      const existingIdentifiers = new Set<string>();
      for (let i = 0; i < existingFiles.length; i += batchSize) {
        const batch = existingFiles.slice(i, i + batchSize);
        const identifiers = await Promise.allSettled(
          batch.map((file) => getDicomIdentifier(file))
        );

        identifiers.forEach((result) => {
          if (result.status === "fulfilled") {
            existingIdentifiers.add(result.value);
          }
        });
      }

      // 새 파일들을 배치로 처리
      for (let i = 0; i < newFiles.length; i += batchSize) {
        const batch = newFiles.slice(i, i + batchSize);
        const processResults = await Promise.allSettled(
          batch.map(async (file) => {
            try {
              const identifier = await getDicomIdentifier(file);
              return { file, identifier, success: true };
            } catch (error) {
              return { file, identifier: "", success: false, error };
            }
          })
        );

        processResults.forEach((result) => {
          if (result.status === "fulfilled") {
            const { file, identifier, success } = result.value;

            if (!success) {
              result.invalidFiles.push(file);
            } else if (existingIdentifiers.has(identifier)) {
              result.duplicateFiles.push(file);
            } else {
              result.validFiles.push(file);
              existingIdentifiers.add(identifier);
            }
          } else {
            // Promise 자체가 실패한 경우
            const file = batch[processResults.indexOf(result)];
            result.invalidFiles.push(file);
          }
        });
      }

      return result;
    },
    [getDicomIdentifier]
  );

  const clearCache = useCallback(() => {
    fileIdentifierCache.current.clear();
  }, []);

  return { processBatchFiles, clearCache };
};
