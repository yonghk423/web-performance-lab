import { readFileSync } from "node:fs";
import { series, timestamps, transactions } from "../worklist-fixtures.mjs";

const source = { id: "local-worklist", name: "Local synthetic", label: "Local synthetic" };
const thumbnail = readFileSync(new URL("../../src/assets/seriesImage.png", import.meta.url));
const dicom = `/dicomWeb/${source.id}`;

// Keep references in all three responses in sync when duplicating the fixture.
const batches = Array.from({ length: 10 }, (_, index) => {
  const date = String(20261212 - index);
  const copy = JSON.parse(
    JSON.stringify({ series, timestamps, transactions })
      .replaceAll("2.25.20261212.", `2.25.${date}.`)
  );
  for (const row of copy.series) row["00080020"].Value = [date];
  for (const job of copy.transactions) job.id += index * 100000;
  return copy;
});

export const workload = {
  rounds: batches.length,
  studies: new Set(series.map(row => row["0020000D"].Value[0])).size,
  series: series.length,
};

const seriesByStudy = new Map();
for (const batch of batches) {
  for (const row of batch.series) {
    const uid = row["0020000D"].Value[0];
    if (!seriesByStudy.has(uid)) seriesByStudy.set(uid, []);
    seriesByStudy.get(uid).push(row);
  }
}

function metadata(uid) {
  return seriesByStudy.get(uid)?.flatMap(row =>
    Array.from({ length: row["00201209"].Value[0] }, (_, index) => ({
      ...row,
      "00080018": { vr: "UI", Value: [row["0020000E"].Value[0] + "." + (index + 1)] },
      "00200013": { vr: "IS", Value: [index + 1] },
    }))
  );
}

const collections = new Map([
  ["/transactions", "transactions"],
  [`/dicom_logs/${source.id}`, "timestamps"],
  [`${dicom}/series`, "series"],
]);

export function serveApi(url, response) {
  const path = url.pathname.slice("/__worklist_api".length);
  if (path.startsWith(dicom + "/studies/") && path.endsWith("/rendered")) {
    return response.writeHead(200, { "Content-Type": "image/png" }).end(thumbnail);
  }

  let data;
  if (path === "/datasource") {
    data = [source];
  } else if (path === "/users/info") {
    data = { name: "Local Tester", is_active: true, role: "user", license_app_list: [] };
  } else if (collections.has(path)) {
    const count = Number(url.searchParams.get("batch") || 1);
    if (!Number.isInteger(count) || count < 1 || count > batches.length) {
      return response.writeHead(400).end();
    }
    // The cumulative run returns the entire growing list, including earlier batches.
    const key = collections.get(path);
    data = batches.slice(0, count).flatMap(batch => batch[key]);
  } else if (path.startsWith(dicom + "/studies/") && path.endsWith("/metadata")) {
    data = metadata(path.split("/").at(-2));
  }

  if (!data) return response.writeHead(404).end();
  response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(data));
}
