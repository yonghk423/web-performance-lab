import type { WorklistSeries } from "./groupSeries";

export interface StudyInstance extends WorklistSeries {
  SOPInstanceUID: string;
  InstanceNumber?: number | string;
}

export interface SeriesMetadata {
  instances: StudyInstance[];
  thumbnailUID: string;
  representative: StudyInstance;
}

export function indexStudyMetadata(studyUID: string, rows: StudyInstance[]) {
  const groups = new Map<string, StudyInstance[]>();
  for (const row of rows) {
    const uid = row.SeriesInstanceUID;
    if (row.StudyInstanceUID !== studyUID || !uid || !row.SOPInstanceUID) continue;
    const group = groups.get(uid);
    if (group) group.push(row);
    else groups.set(uid, [row]);
  }

  const metadata = new Map<string, SeriesMetadata>();
  for (const [uid, instances] of groups) {
    const middle = Math.floor(instances.length / 2);
    // AI validation and bulk selection use response order. Previews use slice order.
    const representative = instances[middle];
    instances.sort((a, b) => Number(a.InstanceNumber) - Number(b.InstanceNumber));
    metadata.set(uid, {
      instances,
      thumbnailUID: instances[middle].SOPInstanceUID,
      representative,
    });
  }
  return metadata;
}
