import * as dfd from "danfojs/dist/danfojs-browser/src";
import dcmjs from "dcmjs";
import { checkHiddenSeries } from "./checkHiddenSeries";
const { DicomMetaDictionary } = dcmjs.data;

const appOrder = {
  "ClariCT.AI": 100,
  ClariACE: 200,
  ClariQCT: 300,
  ClariVBA: 400,
  ClariOsteo: 500,
  ClariMetabo: 600,
  ClariPulmo: 700,
  ClariCardio: 800,
  ClariSIGMAM: 900,
  "ClariPET-CT": 1000,
};

class WorklistService {
  constructor() {
    this.df = null;
  }

  getStudyList({
    studies,
    transactions,
    studyTimestamps,
    filters,
    worklistSort,
  }) {
    let studyObj = {};

    studies?.forEach((study) => {
      const dataset = DicomMetaDictionary.naturalizeDataset(study);
      studyObj[dataset.StudyInstanceUID] = dataset;
    });

    let studyTableData = [];

    const studyTimestampObj = studyTimestamps.reduce((a, b) => {
      a[b["study_instance_uid"]] = b["create_or_update_at"];
      return a;
    }, {});

    Object.values(studyObj).forEach((study) => {
      let relatedTransactions = transactions.filter(
        (t) => t.input[0]["study_instance_uid"] === study.StudyInstanceUID
      );
      // if (relatedTransactions.length == 0) return;
      let statusList = relatedTransactions.map((t) => t.status);
      let workflows = [
        ...new Set(
          relatedTransactions.reduce((r, t) => {
            // return [...r, ...t.process.map((p) => p.app_name)];
            return [...r, t.process[t.process.length - 1].app_name];
          }, [])
        ),
      ];
      workflows.sort((a, b) => appOrder[a] - appOrder[b]);

      // const lastTransactionUpdate = relatedTransactions.reduce((a, b) => Math.max(a, b.history?.reduce((a, b) => Math.max(a, Math.floor(new Date(b.datetime).getTime() / 1000 - (new Date()).getTimezoneOffset() * 60)), 0)), 0)
      const lastTransactionUpdate = relatedTransactions.reduce(
        (a, b) =>
          Math.max(
            a,
            b.history?.reduce(
              (a, b) =>
                Math.max(
                  a,
                  Math.floor(
                    new Date(b.datetime).getTime() / 1000 -
                      new Date().getTimezoneOffset() * 60
                  )
                ),
              0
            )
          ),
        0
      );

      studyTableData.push({
        key: study.StudyInstanceUID,
        patientName: study.PatientName?.toString(),
        patientId: study.PatientID,
        patientSex: study.PatientSex,
        studyDescription: study.StudyDescription || "Unknown",
        accessionNumber: study.AccessionNumber,
        studyDate: study.StudyDate,
        status,
        statusList,
        workflows,
        timestamp: studyTimestampObj[study.StudyInstanceUID] || null,
        seriesData: [], // 빈 배열로 초기화
        lastUpdate: Math.max(
          studyTimestampObj[study.StudyInstanceUID] || 0,
          lastTransactionUpdate
        ),
      });
    });

    let filteredStudyTableData = [...studyTableData];
    if (filters.aiService) {
      const studyUidsWithAiService = transactions
        .filter((t) => t.process.some((p) => p.app_name == filters.aiService))
        .map((t) => t.input[0]["study_instance_uid"]);
      filteredStudyTableData = filteredStudyTableData.filter((study) =>
        studyUidsWithAiService.includes(study.key)
      );
    }

    // Last Update 필터 적용
    if (filters.lastUpdatedStartDate && filters.lastUpdatedEndDate) {
      filteredStudyTableData = filteredStudyTableData.filter(
        (study) =>
          study.lastUpdate >=
            new Date(filters.lastUpdatedStartDate).getTime() / 1000 &&
          study.lastUpdate <=
            new Date(filters.lastUpdatedEndDate).getTime() / 1000
      );
    }

    if (worklistSort === "Last Update") {
      filteredStudyTableData.sort((a, b) => b.lastUpdate - a.lastUpdate);
    } else if (worklistSort === "AI Service") {
      filteredStudyTableData.sort((a, b) => {
        let aScore = 0;
        let bScore = 0;
        aScore = a.patientId > b.patientId ? aScore + 10 : aScore;
        bScore = b.patientId > a.patientId ? bScore + 10 : bScore;
        aScore = a.timestamp > b.timestamp ? aScore + 1 : aScore;
        bScore = b.timestamp > a.timestamp ? bScore + 1 : bScore;
        if (String(a.patientName).search("ClariCT.AI") == -1) {
          aScore += 20000;
        }
        if (String(b.patientName).search("ClariCT.AI") == -1) {
          bScore += 20000;
        }
        if (a.workflows.length) {
          aScore += appOrder[a.workflows[a.workflows.length - 1]];
        } else {
          aScore += 10000;
        }
        if (b.workflows.length) {
          bScore += appOrder[b.workflows[b.workflows.length - 1]];
        } else {
          bScore += 10000;
        }
        return aScore - bScore;
      });
    } else {
      filteredStudyTableData.sort((a, b) => b.lastUpdate - a.lastUpdate);
    }

    return filteredStudyTableData;
  }

  jsonToDataFrame(metaDataJSON) {
    let studyMetaData = metaDataJSON.map((dicomData) => {
      const dataset = DicomMetaDictionary.naturalizeDataset(dicomData);
      return {
        StudyInstanceUID: dataset.StudyInstanceUID,
        SeriesInstanceUID: dataset.SeriesInstanceUID,
        SOPInstanceUID: dataset.SOPInstanceUID,
        dataset: dataset,
      };
    });

    let df = new dfd.DataFrame(studyMetaData);
    return df;
  }

  checkHiddenSeries(seriesUIDs, transactions, seriesInstanceUID, sample) {
    return checkHiddenSeries(seriesUIDs, transactions, seriesInstanceUID, sample);
  }

  getSeriesTransactionsFlat(transactions, seriesInstanceUID) {
    let targetInputUIDs = [seriesInstanceUID];
    transactions.forEach((t) => {
      if (
        t.status == "COMPLETED" &&
        t.process.length == 1 &&
        t.process[0]["app_name"] == "ClariCT.AI" &&
        t.input[0]["series_instance_uid"] == seriesInstanceUID
      ) {
        targetInputUIDs.push(t.output[0]["series_instance_uid"]);
      }
    });
    const seriesTransactions = transactions.filter(
      (t) =>
        t.input.some((i) =>
          targetInputUIDs.includes(i["series_instance_uid"])
        ) ||
        (t.output &&
          t.output.some((o) =>
            targetInputUIDs.includes(o["series_instance_uid"])
          ))
    );
    return seriesTransactions;
  }

  getSeriesTransactionsNested(seriesTransactions) {
    let groupByApp = {};
    for (let t of seriesTransactions) {
      const app = t.process[t.process.length - 1]["app_name"];
      if (!(app in groupByApp)) groupByApp[app] = [];
      groupByApp[app].push(t);
    }
    // seriesTransactions.forEach((t) => {
    // });
    // TODO: sorting
    const seriesTransactionsNested = Object.entries(groupByApp)
      .sort()
      .map(([app, transactions]) => {
        transactions.sort((a, b) => b.id - a.id);
        return transactions;
      });
    return seriesTransactionsNested;
  }

  getSeriesList(df, study, transactions, seriesTimestamps) {
    const groupBySeries = df.groupby(["SeriesInstanceUID"]);
    let seriesUIDs = Object.keys(groupBySeries.colDict);
    let seriesData = [];
    let studyTransactions = transactions.filter(
      (t) => t.input[0].study_instance_uid == study.key
    );

    const seriesTimestampObj = seriesTimestamps?.reduce((a, b) => {
      a[b["series_instance_uid"]] = b["create_or_update_at"];
      return a;
    }, {});

    seriesUIDs.forEach((uid) => {
      const sample = groupBySeries.getGroup([uid]).iloc({ rows: [0] })
        .$data[0][3];
      if (this.checkHiddenSeries(seriesUIDs, studyTransactions, uid, sample))
        return;
      const seriesTransactionsFlat = this.getSeriesTransactionsFlat(
        transactions,
        uid
      );
      const seriesTransactionsNested = this.getSeriesTransactionsNested(
        seriesTransactionsFlat
      );

      const lastTransactionUpdate = seriesTransactionsFlat.reduce(
        (a, b) =>
          Math.max(
            a,
            b.history?.reduce(
              (a, b) =>
                Math.max(
                  a,
                  Math.floor(
                    new Date(b.datetime).getTime() / 1000 -
                      new Date().getTimezoneOffset() * 60
                  )
                ),
              0
            )
          ),
        0
      );

      const series = {
        key: uid,
        // image: sampleImage,
        seriesDescription: sample.SeriesDescription || "Unknown",
        seriesNumber: sample.SeriesNumber,
        seriesModality: sample.Modality,
        bodyPart: sample.BodyPartExamined,
        workflows: seriesTransactionsNested,
        instance: sample,
        timestamp: seriesTimestampObj?.[uid] || 0,
        lastUpdate: Math.max(
          seriesTimestampObj?.[uid] || 0,
          lastTransactionUpdate
        ),
        studyInstanceUID: sample.StudyInstanceUID,
        seriesInstanceUID: sample.SeriesInstanceUID,
      };
      seriesData.push(series);
    });
    seriesData.sort((a, b) => Number(a.seriesNumber) - Number(b.seriesNumber));
    return seriesData;
  }
}

export default WorklistService;
