export interface WorklistSeries {
  StudyInstanceUID: string;
  SeriesInstanceUID: string;
  SeriesNumber: number | string;
  Modality: string;
  StudyDescription?: string;
  SeriesDescription?: string;
  StudyDate?: string;
  AccessionNumber?: string;
  PatientName?: string;
  PatientID?: string;
  PatientSex?: string;
}

export type SeriesByStudy = Record<string, WorklistSeries[]>;

export function groupSeries(rows: WorklistSeries[] = []): SeriesByStudy {
  const groups: SeriesByStudy = Object.create(null);
  for (const row of rows) {
    (groups[row.StudyInstanceUID] ??= []).push(row);
  }
  for (const group of Object.values(groups)) {
    group.sort((a, b) => Number(a.SeriesNumber) - Number(b.SeriesNumber));
  }
  return groups;
}
