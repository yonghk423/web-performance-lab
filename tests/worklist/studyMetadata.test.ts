import { indexStudyMetadata, type StudyInstance } from "@/features/Worklist/services/studyMetadata";

const instance = (uid: string, number: number | string): StudyInstance => ({
  StudyInstanceUID: "study",
  SeriesInstanceUID: uid,
  SOPInstanceUID: uid + "." + number,
  InstanceNumber: number,
  SeriesNumber: 1,
  Modality: "CT",
});

test("preview order is numeric, AI representative follows response order", () => {
  const rows = [
    instance("A", "10"), instance("B", 2), instance("A", "2"),
    instance("A", "1"), instance("B", 1), instance("A", "3"),
  ];
  const order = rows.slice();
  const metadata = indexStudyMetadata("study", rows);
  expect(metadata.get("A")?.instances.map(row => row.InstanceNumber)).toEqual(["1", "2", "3", "10"]);
  expect(metadata.get("A")?.thumbnailUID).toBe("A.3");
  expect(metadata.get("A")?.representative).toBe(rows[3]);
  expect(metadata.get("B")?.thumbnailUID).toBe("B.2");
  expect(metadata.get("B")?.representative).toBe(rows[4]);
  expect(rows).toEqual(order);
});

test("single and odd-length series retain the correct middle image", () => {
  const rows = [instance("A", 3), instance("B", 7), instance("A", 1), instance("A", 2)];
  const metadata = indexStudyMetadata("study", rows);
  expect(metadata.get("A")?.thumbnailUID).toBe("A.2");
  expect(metadata.get("B")?.thumbnailUID).toBe("B.7");
  expect(metadata.get("B")?.representative).toBe(rows[1]);
});

test("unusable identifiers and other studies cannot supply the selected preview", () => {
  const rows = [
    { ...instance("A", 1), StudyInstanceUID: "other" },
    { ...instance("A", 2), SOPInstanceUID: "" },
    instance("", 3),
  ];
  expect(indexStudyMetadata("study", rows).size).toBe(0);
  expect(indexStudyMetadata("other", rows).get("A")?.thumbnailUID).toBe("A.1");
  expect(indexStudyMetadata("study", []).size).toBe(0);
});
