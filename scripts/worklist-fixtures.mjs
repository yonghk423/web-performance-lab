const storageUID = {
  CT: "1.2.840.10008.5.1.4.1.1.2",
  MR: "1.2.840.10008.5.1.4.1.1.4",
  DX: "1.2.840.10008.5.1.4.1.1.1.1",
  MG: "1.2.840.10008.5.1.4.1.1.1.2",
  PT: "1.2.840.10008.5.1.4.1.1.128",
};
const now = Date.now();
const hoursAgo = (hours) => new Date(now - hours * 60 * 60 * 1000);
const studyDate = (hours) =>
  hoursAgo(hours).toISOString().slice(0, 10).replaceAll("-", "");
const tag = (vr, ...values) => ({ vr, Value: values });

const studyUID = (study) => `2.25.20261212.${study}`;
const seriesUID = (study, series) => `${studyUID(study)}.${series}`;
const seriesRef = (study, series) => ({
  study_instance_uid: studyUID(study),
  series_instance_uid: seriesUID(study, series),
});

const baselineStudies = [
  {
    id: 1,
    name: "Test^Chest",
    sex: "F",
    description: "Chest CT",
    bodyPart: "CHEST",
    hours: 2,
    series: [["Axial 1 mm", 120], ["Axial 5 mm", 36], ["AI Denoised", 120]],
  },
  {
    id: 2,
    name: "Test^Abdomen",
    sex: "M",
    description: "Abdomen CT",
    bodyPart: "ABDOMEN",
    hours: 9,
    series: [["Portal Venous", 144]],
  },
  {
    id: 3,
    name: "Test^Head",
    sex: "F",
    description: "Head CT",
    bodyPart: "HEAD",
    hours: 28,
    series: [["Brain Axial", 48]],
  },
  {
    id: 4,
    name: "Test^Spine",
    sex: "M",
    description: "Spine CT",
    bodyPart: "LSPINE",
    hours: 52,
    series: [["Lumbar Axial", 96]],
  },
];

const protocols = [
  {
    modality: "CT",
    description: "CT Chest Low Dose",
    bodyPart: "CHEST",
    series: [
      ["Axial Lung", 120], ["Axial Soft Tissue", 64], ["Coronal Lung", 40],
      ["AP Scout", 1], ["Lateral Scout", 1], ["Axial Lung Thin", 96],
      ["Coronal Mediastinum", 32], ["Sagittal Lung", 32],
      ["Axial Lung MIP", 24], ["Coronal Lung MIP", 16],
    ],
    apps: ["ClariCT.AI", "ClariPulmo"],
  },
  {
    modality: "CT",
    description: "CT Abdomen and Pelvis with Contrast",
    bodyPart: "ABDOMEN",
    series: [
      ["Portal Venous", 144], ["Coronal Abdomen", 56], ["Sagittal Abdomen", 40],
      ["Delayed Phase", 80], ["AP Scout", 1], ["Axial Noncontrast", 60],
      ["Axial Arterial Phase", 96], ["Coronal Arterial Phase", 32],
      ["Coronal Portal Venous Thin", 48], ["Axial Portal Venous Thick", 32],
      ["Coronal Delayed Phase", 32], ["Sagittal Delayed Phase", 28],
    ],
    apps: ["ClariCT.AI", "ClariMetabo"],
  },
  {
    modality: "CT",
    description: "CT Head without Contrast",
    bodyPart: "HEAD",
    series: [
      ["Axial Brain", 48], ["Axial Bone", 72], ["Coronal Brain", 24],
      ["Lateral Scout", 1], ["Axial Brain Thin", 72], ["Sagittal Brain", 24],
      ["Coronal Bone", 28], ["Sagittal Bone", 28],
      ["Axial Posterior Fossa", 18], ["Coronal Skull Base", 20],
    ],
    apps: ["ClariCT.AI"],
  },
  {
    modality: "CT",
    description: "CT Lumbar Spine",
    bodyPart: "LSPINE",
    series: [
      ["Axial Bone", 96], ["Sagittal Bone", 40], ["Coronal Bone", 32],
      ["AP Scout", 1], ["Lateral Scout", 1], ["Axial Soft Tissue", 64],
      ["Sagittal Soft Tissue", 24], ["Coronal Soft Tissue", 24],
      ["Axial L4-L5 Disc", 18], ["Axial L5-S1 Disc", 18],
    ],
    apps: ["ClariQCT", "ClariOsteo"],
  },
  {
    modality: "MR",
    description: "MRI Brain without Contrast",
    bodyPart: "BRAIN",
    series: [
      ["Axial T2 FLAIR", 36], ["Sagittal T1", 24], ["Axial DWI", 40], ["ADC Map", 40],
      ["Three-Plane Localizer", 3], ["Axial T2 TSE", 32], ["Coronal T2 TSE", 28],
      ["Axial SWI Magnitude", 48], ["Axial SWI Phase", 48], ["Axial SWI MinIP", 16],
    ],
    apps: [],
  },
  {
    modality: "MR",
    description: "MRI Knee without Contrast",
    bodyPart: "KNEE",
    series: [
      ["Sagittal PD FS", 28], ["Coronal T1", 24], ["Axial T2 FS", 30],
      ["Three-Plane Localizer", 3], ["Sagittal PD", 28], ["Coronal PD FS", 28],
      ["Axial PD FS", 30], ["Sagittal T1", 24], ["Coronal STIR", 24],
      ["Sagittal Cartilage 3D", 48],
    ],
    apps: [],
  },
  {
    modality: "DX",
    description: "Chest X-ray 2 Views",
    bodyPart: "CHEST",
    series: [
      ["PA Chest", 1], ["Lateral Chest", 1],
      ["PA Chest For Processing", 1], ["Lateral Chest For Processing", 1],
      ["PA Chest Lung Window", 1], ["Lateral Chest Lung Window", 1],
      ["PA Chest Mediastinum Window", 1], ["Lateral Chest Mediastinum Window", 1],
      ["PA Chest Edge Enhanced", 1], ["Lateral Chest Edge Enhanced", 1],
    ],
    apps: [],
  },
  {
    modality: "MG",
    description: "Screening Mammography Bilateral",
    bodyPart: "BREAST",
    series: [
      ["Left CC", 1], ["Right CC", 1], ["Left MLO", 1], ["Right MLO", 1],
      ["Left CC Synthesized 2D", 1], ["Right CC Synthesized 2D", 1],
      ["Left MLO Synthesized 2D", 1], ["Right MLO Synthesized 2D", 1],
      ["Left CC For Processing", 1], ["Right CC For Processing", 1],
    ],
    apps: ["ClariSIGMAM"],
  },
  {
    modality: "PT",
    description: "FDG PET Whole Body",
    bodyPart: "WHOLEBODY",
    series: [
      ["PET Attenuation Corrected", 144], ["PET Uncorrected", 144], ["Coronal MIP", 24],
      ["Sagittal MIP", 24], ["Axial PET SUV", 96], ["Coronal PET SUV", 48],
      ["Sagittal PET SUV", 48], ["Axial Head and Neck PET", 32],
      ["Axial Thorax PET", 36], ["Axial Abdomen and Pelvis PET", 40],
    ],
    apps: ["ClariPET-CT"],
  },
];

const jobStatuses = ["COMPLETED", "COMPLETED", "COMPLETED", "COMPLETED", "IN PROGRESS", "SCHEDULED", "FAILED", "COMPLETED", "CANCELED"];
const generatedJobs = [];
const generatedStudies = Array.from({ length: 300 - baselineStudies.length }, (_, index) => {
  const id = index + baselineStudies.length + 1;
  const protocol = protocols[index % protocols.length];
  const patientId = id % 8 === 0 ? id - 2 : id;
  const hours = 12 + ((index * 53) % (index % 3 === 0 ? 2160 : 168));
  const series = protocol.series.map(([description, instanceCount]) => ({ description, instanceCount }));

  if (protocol.apps.length && id % 7 !== 0) {
    const jobCount = id % 5 === 0 ? 2 : 1;
    for (let run = 0; run < jobCount; run++) {
      const app = protocol.apps[run % protocol.apps.length];
      const status = jobStatuses[(Math.floor(index / protocols.length) + index + run) % jobStatuses.length];
      const output = [];
      if (status === "COMPLETED") {
        series.push({
          description: `${app} Output ${run + 1}`,
          instanceCount: series[0].instanceCount,
          derived: true,
        });
        output.push(seriesRef(id, series.length));
      }
      generatedJobs.push({
        id: 1000 + index * 2 + run,
        study: id,
        app,
        status,
        hours: hours - 1 + run * 0.25,
        output,
      });
    }
  }

  return {
    id,
    patientId,
    name: `Test^Patient${String(patientId).padStart(4, "0")}`,
    sex: patientId % 2 === 0 ? "F" : "M",
    description: protocol.description,
    modality: protocol.modality,
    bodyPart: protocol.bodyPart,
    hours,
    series,
  };
});

const studies = [
  ...baselineStudies.map((study) => {
    const protocol = protocols.find(
      ({ modality, bodyPart }) => modality === "CT" && bodyPart === study.bodyPart
    );
    const existingDescriptions = new Set(study.series.map(([description]) => description));
    const additionalSeries = protocol.series.filter(
      ([description]) => !existingDescriptions.has(description)
    );
    return {
      ...study,
      patientId: study.id,
      modality: protocol.modality,
      series: [...study.series, ...additionalSeries].map(([description, instanceCount]) => ({
        description,
        instanceCount,
        derived: description === "AI Denoised",
      })),
    };
  }),
  ...generatedStudies,
];
const imagePlane = (modality, description) => {
  const view = description.split(" ")[0].toUpperCase();
  if (["AXIAL", "CORONAL", "SAGITTAL"].includes(view)) return [view];
  return modality === "CT" ? ["AXIAL"] : [];
};

export const series = studies.flatMap((study) =>
  study.series.map(({ description, instanceCount, derived }, index) => ({
    "00080016": tag("UI", storageUID[study.modality]),
    "00080008": tag("CS", derived ? "DERIVED" : "ORIGINAL", "PRIMARY", ...imagePlane(study.modality, description)),
    "00080020": tag("DA", studyDate(study.hours)),
    "00080050": tag("SH", `LOCAL-${study.id}`),
    "00080060": tag("CS", study.modality),
    "00081030": tag("LO", study.description),
    "0008103E": tag("LO", description),
    "00100010": tag("PN", { Alphabetic: study.name }),
    "00100020": tag("LO", `TEST-${study.patientId}`),
    "00100040": tag("CS", study.sex),
    ...(study.bodyPart && { "00180015": tag("CS", study.bodyPart) }),
    "0020000D": tag("UI", studyUID(study.id)),
    "0020000E": tag("UI", seriesUID(study.id, index + 1)),
    "00200011": tag("IS", index + 1),
    "00201209": tag("IS", instanceCount),
  }))
);

export const instances = series.flatMap((dataset) =>
  Array.from({ length: dataset["00201209"].Value[0] }, (_, index) => ({
    ...dataset,
    "00080018": tag("UI", `${dataset["0020000E"].Value[0]}.${index + 1}`),
    "00200013": tag("IS", index + 1),
  }))
);

export const transactions = [
  {
    id: 501,
    study: 1,
    status: "COMPLETED",
    app: "ClariCT.AI",
    hours: 1,
    output: [seriesRef(1, 3)],
  },
  {
    id: 502,
    study: 2,
    status: "IN PROGRESS",
    app: "ClariMetabo",
    hours: 4,
    output: [],
  },
  {
    id: 503,
    study: 3,
    status: "FAILED",
    app: "ClariCT.AI",
    hours: 25,
    output: [],
  },
  ...generatedJobs,
].map(({ id, study, status, app, hours, output }) => ({
  id,
  status,
  input: [seriesRef(study, 1)],
  output,
  process: [{ app_name: app }],
  history: [{ status, datetime: hoursAgo(hours).toISOString().slice(0, 19) }],
}));

export const timestamps = studies.flatMap((study) =>
  study.series.map((_, index) => ({
    ...seriesRef(study.id, index + 1),
    create_or_update_at: Math.floor(hoursAgo(study.hours).getTime() / 1000),
  }))
);
