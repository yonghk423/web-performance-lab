import * as dfd from "danfojs/dist/danfojs-browser/src";
import dcmjs from "dcmjs";
import jsonLogic from "./jsonLogic.js";
import aiSolutions from "@/assets/aiSolutions.json";

const { DicomMetaDictionary } = dcmjs.data;

export let df;

class UploadService {
  clearSeries = () => {
    df = undefined;
  };

  mergeSeriesListToDataFrame = (seriesList) => {
    const rows = seriesList.flatMap((files) =>
      files.sort((a, b) => a.dataset.InstanceNumber - b.dataset.InstanceNumber)
    );
    if (!rows.length) return;

    const incoming = new dfd.DataFrame({
      file: rows.map((row) => row.file),
      StudyInstanceUID: rows.map((row) => row.StudyInstanceUID),
      SeriesInstanceUID: rows.map((row) => row.SeriesInstanceUID),
      SOPInstanceUID: rows.map((row) => row.SOPInstanceUID),
      dataset: rows.map((row) => row.dataset),
    });
    if (!df?.shape[0]) {
      df = incoming;
      return;
    }
    const offset = df.shape[0];
    df = df.append(incoming, rows.map((_, index) => offset + index));
  };

  dataFrameToSeriesList = () => {
    if (!df) return [];
    let seriesList = [];
    const groupBySeries = df.groupby(["SeriesInstanceUID"]);

    let seriesUIDs = Object.keys(groupBySeries.colDict);
    seriesUIDs.forEach((uid) => {
      const thisSeries = groupBySeries.getGroup([uid]);
      const sampleRow =
        thisSeries.$data[Math.floor(thisSeries.$data.length / 2)];
      const colIndex = thisSeries.$columns.reduce(
        (a, v, i) => ({ ...a, [v]: i }),
        {}
      );
      const row = {
        file: sampleRow[colIndex["file"]],
        StudyInstanceUID: sampleRow[colIndex["StudyInstanceUID"]],
        SeriesInstanceUID: sampleRow[colIndex["SeriesInstanceUID"]],
        dataset: sampleRow[colIndex["dataset"]],
      };
      seriesList.push(row);
    });
    seriesList.sort((a, b) => {
      if (a.StudyInstanceUID == b.StudyInstanceUID)
        return Number(a.dataset.SeriesNumber) - Number(b.dataset.SeriesNumber);
      if (a.StudyInstanceUID > b.StudyInstanceUID) return 1;
      if (a.StudyInstanceUID < b.StudyInstanceUID) return -1;
      return 0;
    });
    return seriesList;
  };

  getSeriesDataFrame = (uid) => {
    if (!df) return undefined;
    const groupBySeries = df.groupby(["SeriesInstanceUID"]);
    const thisSeries = groupBySeries.getGroup([uid]);
    return thisSeries;
  };

  filesToSeriesObject = async (files, recordProgress: (success: boolean) => void) => {
    console.time("FileHandler");
    const series = Object.create(null);
    const pending: Promise<void>[] = [];
    const maxPending = 30;
    const batchSize = 15;

    const parseFile = async (file: File) => {
      try {
        const buffer = await file.arrayBuffer();
        const { dict } = dcmjs.data.DicomMessage.readFile(buffer);
        // Keep metadata for validation. The viewer and uploader read pixels from File.
        delete dict["7FE00010"];
        delete dict["7FE00008"];
        delete dict["7FE00009"];
        const dataset = DicomMetaDictionary.naturalizeDataset(dict);
        const { StudyInstanceUID, SeriesInstanceUID, SOPInstanceUID } = dataset;
        const group = (series[SeriesInstanceUID] ??= []);
        group.push({ file, StudyInstanceUID, SeriesInstanceUID, SOPInstanceUID, dataset });
      } catch (error) {
        console.log(error);
        recordProgress(false);
        return;
      }
      recordProgress(true);
    };

    try {
      for (const file of files) {
        if (pending.length >= maxPending) {
          await Promise.all(pending.splice(0, batchSize));
        }
        pending.push(parseFile(file));
      }
      await Promise.all(pending);
      return series;
    } finally {
      console.timeEnd("FileHandler");
    }
  };

  deleteSeriesFromDataFrame = (uid) => {
    if (!df) return;
    let query_df = df.query(df["SeriesInstanceUID"].eq(uid));
    df = df.drop({ index: query_df.$index });
    if (df.$data.length) {
      df.resetIndex({ inplace: true });
    } else {
      this.clearSeries();
    }
  };

  validateJSONLogic(dataset, aiSolutionName) {
    const aiSolution = aiSolutions.find(
      (solution) => solution.app_name === aiSolutionName
    );
    if (!aiSolution || !aiSolution?.json_logic) return true;
    const result = jsonLogic.apply(aiSolution.json_logic, dataset);
    return result;
  }
}

export default UploadService;
