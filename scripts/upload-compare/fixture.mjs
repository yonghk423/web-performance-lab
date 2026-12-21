import dcmjs from "dcmjs";

// A deterministic, uncompressed image. Only the identifiers vary between files.
const side = 64;
const pixels = Uint16Array.from({ length: side * side }, (_, i) => {
  const distance = Math.hypot(i % side - side / 2, Math.floor(i / side) - side / 2);
  return distance < 24 ? Math.round(1700 - distance * 36) : 0;
});
const series = "9666";
const instance = "97777";
const studyUID = "2.25.20261221";
const seriesUID = `${studyUID}.${series}`;
const file = Buffer.from(dcmjs.data.datasetToBuffer({
  _meta: {},
  _vrMap: { PixelData: "OW" },
  SOPClassUID: "1.2.840.10008.5.1.4.1.1.2",
  SOPInstanceUID: `${seriesUID}.${instance}`,
  StudyInstanceUID: studyUID,
  SeriesInstanceUID: seriesUID,
  PatientName: [{ Alphabetic: "Synthetic^Test" }],
  PatientID: "TEST-001", PatientSex: "O", PatientAge: "030Y",
  StudyDescription: "Import test", StudyDate: "20261221",
  SeriesDescription: "Synthetic series", AccessionNumber: "TEST",
  Modality: "CT", SeriesNumber: series, InstanceNumber: instance,
  Rows: side, Columns: side, SamplesPerPixel: 1,
  PhotometricInterpretation: "MONOCHROME2", PixelRepresentation: 0,
  BitsAllocated: 16, BitsStored: 16, HighBit: 15,
  WindowCenter: 900, WindowWidth: 1800, RescaleIntercept: 0, RescaleSlope: 1,
  PixelSpacing: [1, 1], SliceThickness: 1, PixelData: [pixels.buffer],
}));

// Replace equal-width fields, including the SOP UID in the file meta header.
// Sending one template keeps generation and transfer out of the timed interval.
function offsets(value, expected) {
  const header = file.subarray(0, file.length - pixels.byteLength);
  const result = [];
  for (let i = header.indexOf(value); i >= 0; i = header.indexOf(value, i + value.length)) {
    result.push(i);
  }
  if (result.length !== expected) throw Error("Unexpected DICOM template layout");
  return result;
}

export const fixture = {
  data: file.toString("base64"),
  seriesOffsets: offsets(series, 4),
  instanceOffsets: offsets(instance, 3),
  perSeries: 100,
};
