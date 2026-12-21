export function decodeDicomRows<T>(buffer: ArrayBuffer, signal: AbortSignal) {
  return new Promise<T[]>((resolve, reject) => {
    signal.throwIfAborted();
    const worker = new Worker(new URL("./dicomRows.worker.ts", import.meta.url), {
      type: "module",
    });
    const rows: T[] = [];
    const close = () => {
      worker.terminate();
      signal.removeEventListener("abort", abort);
    };
    const abort = () => {
      close();
      reject(signal.reason);
    };
    signal.addEventListener("abort", abort);
    worker.onmessage = ({ data }) => {
      if (data === null) {
        close();
        resolve(rows);
      } else {
        rows.push(...data);
      }
    };
    worker.onerror = worker.onmessageerror = () => {
      close();
      reject(new Error("Unable to decode DICOM rows"));
    };
    worker.postMessage(buffer, [buffer]);
  });
}
