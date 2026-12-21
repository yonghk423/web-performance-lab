import dcmjs from "dcmjs";

const { DicomMetaDictionary } = dcmjs.data;

self.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
  const rows: Record<string, unknown>[] = JSON.parse(new TextDecoder().decode(data));
  // dcmjs installs accessors on datasets and a custom formatter on PN values.
  // Resolve the display name before crossing the structured clone boundary.
  for (let start = 0; start < rows.length; start += 500) {
    const batch = rows.slice(start, start + 500).map((row) => {
      const dataset = { ...DicomMetaDictionary.naturalizeDataset(row) };
      if (dataset.PatientName != null) dataset.PatientName = dataset.PatientName.toString();
      return dataset;
    });
    try {
      self.postMessage(batch);
    } catch (error) {
      // Nested DICOM sequences can still contain dcmjs proxies.
      if (!(error instanceof DOMException && error.name === "DataCloneError")) {
        throw error;
      }
      self.postMessage(JSON.parse(JSON.stringify(batch)));
    }
  }
  self.postMessage(null);
};
