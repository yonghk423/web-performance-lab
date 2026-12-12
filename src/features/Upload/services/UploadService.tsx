import * as dfd from "danfojs/dist/danfojs-browser/src";
import dcmjs from "dcmjs";
import jsonLogic from "./jsonLogic.js";
import aiSolutions from "@/assets/aiSolutions.json";

const { DicomMetaDictionary } = dcmjs.data;

export let df;

class UploadService {
  mergeSeriesListToDataFrame = (seriesList) => {
    seriesList.forEach((thisSeries) => {
      thisSeries.sort(
        (a, b) => a.dataset.InstanceNumber - b.dataset.InstanceNumber
      );
      const data = {
        file: thisSeries.map((row) => row.file),
        StudyInstanceUID: thisSeries.map((row) => row.StudyInstanceUID),
        SeriesInstanceUID: thisSeries.map((row) => row.SeriesInstanceUID),
        SOPInstanceUID: thisSeries.map((row) => row.SOPInstanceUID),
        dataset: thisSeries.map((row) => row.dataset),
      };
      const _df = new dfd.DataFrame(data);
      if (df) {
        const prevSeries = [];
        const colIndex = df.$columns.reduce(
          (a, v, i) => ({ ...a, [v]: i }),
          {}
        );
        df.$data.forEach((row, i) => {
          if (
            row[colIndex["SeriesInstanceUID"]] == thisSeries.SeriesInstanceUID
          )
            prevSeries.push(i);
        });
        if (prevSeries.length) {
          df = df.drop({ index: prevSeries });
          df.resetIndex({ inplace: true });
        }
        df = df.append(
          _df,
          Array.from({ length: _df.$data.length }, (v, k) => k + df.shape[0])
        );
      } else {
        df = _df;
      }
    });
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

  filesToSeriesObject = async (files, callbackfn, errCallbackfn) => {
    console.time("FileHandler");
    let series = {};

    // 더 빠른 progress feedback을 위한 방식: 배치 크기를 줄임
    let promises = [];
    const BATCH_SIZE = 30; // 배치 크기를 더 줄여서 반응성 향상
    const PROCESS_SIZE = 15; // 처리 크기도 줄임
    
    for (let file of files) {
      if (promises.length >= BATCH_SIZE) {
        // 더 작은 배치로 나누어 더 빠른 피드백
        await Promise.all(promises.slice(0, PROCESS_SIZE));
        promises = promises.slice(PROCESS_SIZE);
      }
      promises.push(
        file.arrayBuffer().then((arrayBuffer) => {
          try {
            let dataset = dcmjs.data.DicomMessage.readFile(arrayBuffer);
            dataset = DicomMetaDictionary.naturalizeDataset(dataset.dict);
            const data = {
              file: file,
              StudyInstanceUID: dataset.StudyInstanceUID,
              SeriesInstanceUID: dataset.SeriesInstanceUID,
              SOPInstanceUID: dataset.SOPInstanceUID,
              dataset: dataset,
            };
            if (!series[dataset.SeriesInstanceUID])
              series[dataset.SeriesInstanceUID] = [];
            series[dataset.SeriesInstanceUID].push(data);
            callbackfn(); // 성공 시 호출
          } catch (e) {
            console.log(e);
            errCallbackfn(); // 에러 시 호출 (중요!)
          }
        })
      );
    }
    await Promise.all(promises);

    // 전체 Promise.all 방식: 빠르지만 progress feedback 이 나쁨
    // const promises = files.map((file) => {
    //   return file.arrayBuffer().then((arrayBuffer) => {
    //     try {
    //       let dataset = dcmjs.data.DicomMessage.readFile(arrayBuffer);
    //       dataset = DicomMetaDictionary.naturalizeDataset(dataset.dict);
    //       const data = {
    //         file: file,
    //         StudyInstanceUID: dataset.StudyInstanceUID,
    //         SeriesInstanceUID: dataset.SeriesInstanceUID,
    //         SOPInstanceUID: dataset.SOPInstanceUID,
    //         dataset: dataset,
    //       };
    //       if (!series[dataset.SeriesInstanceUID])
    //         series[dataset.SeriesInstanceUID] = [];
    //       series[dataset.SeriesInstanceUID].push(data);
    //       callbackfn();
    //     } catch (e) {
    //       console.log(e);
    //       errCallbackfn();
    //     }
    //   });
    // });
    // await Promise.all(promises);

    // 전체 Promise.all 방식: progress feedback 이 좋지만 매우 느림
    // for (let file of files) {
    //   let arrayBuffer = await file.arrayBuffer();
    //   try {
    //     let dataset = dcmjs.data.DicomMessage.readFile(arrayBuffer);
    //     dataset = DicomMetaDictionary.naturalizeDataset(dataset.dict);
    //     const data = {
    //       file: file,
    //       StudyInstanceUID: dataset.StudyInstanceUID,
    //       SeriesInstanceUID: dataset.SeriesInstanceUID,
    //       SOPInstanceUID: dataset.SOPInstanceUID,
    //       dataset: dataset,
    //     };
    //     if (!series[dataset.SeriesInstanceUID])
    //       series[dataset.SeriesInstanceUID] = [];
    //     series[dataset.SeriesInstanceUID].push(data);
    //     callbackfn();
    //   } catch (e) {
    //     console.log(e);
    //     errCallbackfn();
    //   }
    // }

    console.timeEnd("FileHandler");
    return series;
  };

  deleteSeriesFromDataFrame = (uid) => {
    if (!df) return;
    let query_df = df.query(df["SeriesInstanceUID"].eq(uid));
    df = df.drop({ index: query_df.$index });
    if (df.$data.length) {
      df.resetIndex({ inplace: true });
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
