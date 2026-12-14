import { create } from "zustand";

const emptyCounts = { totalFiles: 0, validFiles: 0, invalidFiles: 0 };

export const useImportProgress = create(() => ({ ...emptyCounts, generation: 0 }));

export function resetImportProgress() {
  useImportProgress.setState(({ generation }) => ({
    ...emptyCounts,
    generation: generation + 1,
  }));
}

export function removeImportedFiles(count: number) {
  useImportProgress.setState(({ totalFiles, validFiles }) => ({
    totalFiles: Math.max(0, totalFiles - count),
    validFiles: Math.max(0, validFiles - count),
  }));
}

export function beginImport(count: number) {
  const { generation } = useImportProgress.getState();
  const isCurrent = () => useImportProgress.getState().generation === generation;
  useImportProgress.setState(({ totalFiles }) => ({ totalFiles: totalFiles + count }));

  let valid = 0;
  let invalid = 0;
  let lastUpdate = performance.now();

  function flush() {
    if (!isCurrent() || valid + invalid === 0) return;
    useImportProgress.setState(({ validFiles, invalidFiles }) => ({
      validFiles: validFiles + valid,
      invalidFiles: invalidFiles + invalid,
    }));
    valid = 0;
    invalid = 0;
    lastUpdate = performance.now();
  }

  function record(success: boolean) {
    if (success) valid++;
    else invalid++;
    if (performance.now() - lastUpdate >= 100) flush();
  }

  return { record, flush, isCurrent };
}
