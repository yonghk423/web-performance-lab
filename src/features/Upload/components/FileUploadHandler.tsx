import React, { useEffect } from "react";
import styled from "styled-components";
import { api } from "dicomweb-client";
import { useAuth } from "react-oidc-context";
import useApiClient from "@/api/ApiContainer";
import { useQueryClient } from "@tanstack/react-query";
import uploadButtonIcon from "@/assets/uploadButtonIcon.png";
import useStore from "@/store/store";
import headCircuit from "@/assets/headCircuit.png";
import UploadService from "../services/UploadService";
import dcmjs from "dcmjs";

const { DicomMetaDictionary } = dcmjs.data;

const FileUploadHandler = ({ onAIBatchClick }) => {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const apiClient = useApiClient();
  const {
    dataSourceId,
    accessToken,
    isUploading,
    isDeidentifying,
    setIsUploading,
    isDeidentify,
    uploadSeriesList,
    uploadProgress,
    setUploadProgress,
    uploadAISolution,
    setUploadAISolution,
    uploadSeriesAISolution,
    deidentifiedFiles,
    solutionConfigs,
    seriesSolutionConfigs,
    uploadError,
    setUploadError,
  } = useStore();
  const uploadService = new UploadService();

  useEffect(() => {
    if (uploadSeriesList.length === 0) {
      setUploadAISolution(null);
    }
  }, [uploadSeriesList, setUploadAISolution]);

  const handleUpload = async () => {
    if (!dataSourceId) {
      setUploadError(true);
      return;
    }
    setIsUploading(true);

    const client = new api.DICOMwebClient({
      url: `${import.meta.env.VITE_API_BASE_URL}/dicomWeb/${dataSourceId}`,
      singlepart: true,
      headers: {
        Authorization: `Bearer ${
          accessToken ? accessToken : auth.user?.access_token
        }`,
      },
    });

    let i = 0;
    let promises = [];
    for (let series of uploadSeriesList) {
      if (uploadProgress[series.SeriesInstanceUID] == 100) continue;
      setUploadProgress((s) => {
        return { ...s, [series.SeriesInstanceUID]: 0 };
      });

      if (i > 3) {
        console.log("waiting...", promises.length);
        await Promise.all(promises.slice(0, i - 4));
      }

      const promise = new Promise(async (resolve, reject) => {
        const datasets: ArrayBuffer[] = [];
        const seriesDataFrame = uploadService.getSeriesDataFrame(
          series.SeriesInstanceUID
        );
        const colIndex = seriesDataFrame.$columns.reduce(
          (a, v, i) => ({ ...a, [v]: i }),
          {}
        );

        for (let row of seriesDataFrame.$data) {
          if (isDeidentify) {
            const deidFile = deidentifiedFiles[row[colIndex["SOPInstanceUID"]]];
            const arrayBuffer: ArrayBuffer = await deidFile.arrayBuffer();
            datasets.push(arrayBuffer);
          } else {
            const file = row[colIndex["file"]];
            const arrayBuffer: ArrayBuffer = await file.arrayBuffer();
            datasets.push(arrayBuffer);
          }
        }

        const request = {}
        request.instance = new XMLHttpRequest();
        const progressCallback = (evt) => {
          if (!evt.lengthComputable) return;
          const percentComplete = Math.round((100 * evt.loaded) / evt.total);
          console.log(
            `Upload progress for series index ${i}: ${percentComplete}%`
          );
          setUploadProgress((s) => {
            return {
              ...s,
              [series.SeriesInstanceUID]: Math.min(percentComplete, 99),
            };
          });
        };
        request.instance.upload.addEventListener("progress", progressCallback);

        // Post 과정에서 일정 기간 (30초 ~ 60초) 동안 progress 진전이 없으면 에러로 간주
        let previousProgressJSON = JSON.stringify(uploadProgress);
        let interval = null;
        try {
          interval = setInterval(() => {
            setUploadProgress((s) => {
              const thisProgressJSON = JSON.stringify(s);
              if (previousProgressJSON == thisProgressJSON) {
                console.error("Upload error: upload progress timeout");
                clearInterval(interval);
                setUploadError(true);
                delete s[series.SeriesInstanceUID];
                reject();
                return { ...s };
              } else {
                previousProgressJSON = thisProgressJSON;
              }
              return s;
            });
          }, 30000);

          const response = await client.storeInstances({
            datasets: datasets,
            request,
          });
          console.log(
            `DICOM file upload response for series index ${i}:`,
            response
          );
          setUploadProgress((s) => {
            return { ...s, [series.SeriesInstanceUID]: 100 };
          });
        } catch (uploadError) {
          if (uploadError.status === 409) {
            console.warn(
              `409 Conflict error encountered for series index ${i}, treating as success.`
            );
            setUploadProgress((s) => {
              return { ...s, [series.SeriesInstanceUID]: 100 };
            });
          } else {
            console.error("Upload error:", uploadError);
            setUploadError(true);
            setUploadProgress((s) => {
              delete s[series.SeriesInstanceUID];
              return { ...s };
            });
            return reject();
          }
        } finally {
          clearInterval(interval);
        }

        const theSolution =
          uploadSeriesAISolution[series.SeriesInstanceUID].app_name;
        if ([undefined, null, "None"].includes(theSolution)) {
          return resolve();
        } else if (theSolution == "ClariSIGMAM") {
          const hasMoreSeries = uploadSeriesList
            .slice(i + 1)
            .some((s) => s.StudyInstanceUID == series.StudyInstanceUID);
          if (hasMoreSeries) return resolve();
        }

        let dataset = dcmjs.data.DicomMessage.readFile(datasets[0]);
        dataset = DicomMetaDictionary.naturalizeDataset(dataset.dict);
        const input = [
          {
            level: "Series",
            series_instance_uid: dataset.SeriesInstanceUID,
            study_instance_uid: dataset.StudyInstanceUID,
          },
        ];

        if (theSolution == "ClariSIGMAM") {
          uploadSeriesList
            .slice(0, i)
            .filter((s) => s.StudyInstanceUID == series.StudyInstanceUID)
            .forEach((s) =>
              input.push({
                level: "Series",
                series_instance_uid: isDeidentify
                  ? deidentifiedFiles[s.dataset.SOPInstanceUID]
                      .SeriesInstanceUID
                  : s.SeriesInstanceUID,
                study_instance_uid: isDeidentify
                  ? deidentifiedFiles[s.dataset.SOPInstanceUID].StudyInstanceUID
                  : s.StudyInstanceUID,
              })
            );
        }

        let process = [{ app_name: theSolution }];
        const seriesConfig =
          seriesSolutionConfigs[series.SeriesInstanceUID]?.[theSolution];
        const config = seriesConfig
          ? seriesConfig
          : solutionConfigs[theSolution];

        // 디노이징이 기본값이고, 명시적으로 해제하지 않은 경우 CT.AI & 솔루션 2단 구성
        if (
          uploadSeriesAISolution[series.SeriesInstanceUID].denoise_on_default &&
          config?.denoise_processing !== false
        ) {
          process.unshift({ app_name: "ClariCT.AI" });
        }
        // config 에서 flag 삭제
        if (config && "denoise_processing" in config) {
          delete config.denoise_processing;
        }

        // 솔루션 설정이 있는 경우에 한하여 설정 추가
        if (config && Object.keys(config).length > 0) {
          process[process.length - 1].config = config;
        }

        const transaction = {
          input,
          data_source_id: dataSourceId,
          process,
        }

        if (theSolution == "ClariCT.AI" || theSolution == "ClariACE") {
          transaction.intermediate_flag = true;
        }

        const solutionResponse = await apiClient
          .post("/transactions", transaction)
          .then((res) => {
            console.log(res);
            return resolve();
          })
          .catch((e) => {
            console.log(e);
            setUploadError(true);
            return reject();
          });
      });
      promises.push(promise);
      i++;
    }
    // TODO: queue 로 나눠서 병렬 처리
    await Promise.allSettled(promises);
    await queryClient.invalidateQueries({ queryKey: ["transaction"] });
    await queryClient.invalidateQueries({ queryKey: ["studies"] });
    await queryClient.invalidateQueries({ queryKey: ["studyTimestamps"] });

    setIsUploading(false);
  };

  return (
    <div style={{ display: "flex", gap: "10px" }}>
      <AIButtonContainer
        onClick={onAIBatchClick}
        disabled={!uploadSeriesList.length || isUploading}
        className={
          (uploadSeriesList.length > 0 &&
            !isUploading &&
            uploadSeriesList.length !=
              Object.values(uploadSeriesAISolution).length) ||
          Object.values(uploadSeriesAISolution).some((s) => !s)
            ? "blink"
            : ""
        }
        $isSelected={
          uploadSeriesList.length ==
            Object.values(uploadSeriesAISolution).length &&
          Object.values(uploadSeriesAISolution).every((s) => !!s)
        }
      >
        <img src={headCircuit} alt="AI Icon" />
        {uploadSeriesList.length === 0 || !uploadAISolution?.app_name
          ? "Select AI"
          : uploadAISolution.app_name}
      </AIButtonContainer>
      <UploadButtonContainer
        className={
          isUploading ||
          uploadError ||
          !uploadSeriesList.length ||
          uploadSeriesList.length !=
            Object.values(uploadSeriesAISolution).length ||
          (uploadSeriesList.length ==
            Object.values(uploadSeriesAISolution).length &&
            Object.values(uploadSeriesAISolution).some((s) => !s?.app_name)) ||
          (uploadSeriesList.length == Object.values(uploadProgress).length &&
            Object.values(uploadProgress).every((p) => p == 100))
            ? ""
            : "blink"
        }
        onClick={handleUpload}
        disabled={
          isDeidentifying ||
          isUploading ||
          !uploadSeriesList.length ||
          uploadSeriesList.length !=
            Object.values(uploadSeriesAISolution).length ||
          (uploadSeriesList.length ==
            Object.values(uploadSeriesAISolution).length &&
            Object.values(uploadSeriesAISolution).some((s) => !s?.app_name)) ||
          (uploadSeriesList.length == Object.values(uploadProgress).length &&
            Object.values(uploadProgress).every((p) => p == 100))
        }
        $isSelected={
          uploadSeriesList.length ==
            Object.values(uploadSeriesAISolution).length &&
          Object.values(uploadSeriesAISolution).every((s) => !!s)
        }
      >
        <img src={uploadButtonIcon} alt="Upload Icon" />
        Upload
      </UploadButtonContainer>
    </div>
  );
};

export default FileUploadHandler;

const AIButtonContainer = styled.button<{ $isSelected: boolean }>`
  display: flex;
  width: 130px;
  height: 30px;
  gap: 5px;
  border-radius: 5px;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-weight: bold;
  border: 0px;
  color: ${(props) => (props.disabled ? "gray" : "white")};
  background-color: ${(props) =>
    props.disabled ? "#3f4859" : props.$isSelected ? "slategray" : "#0081af"};
  cursor: ${(props) => (props.disabled ? "not-allowed" : "pointer;")};

  img {
    opacity: ${(props) => (props.disabled ? "0.4" : "1")};
  }
`;

const UploadButtonContainer = styled.button<{ $isSelected: boolean }>`
  display: flex;
  width: 100px;
  height: 30px;
  gap: 5px;
  border-radius: 5px;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-weight: bold;
  border: 0px;
  color: ${(props) => (props.disabled ? "gray" : "white")};
  background-color: ${(props) =>
    props.disabled ? "#3f4859" : props.$isSelected ? "#0081af" : "slategray"};
  cursor: ${(props) => (props.disabled ? "not-allowed" : "pointer;")};

  img {
    opacity: ${(props) => (props.disabled ? "0.4" : "1")};
  }
`;
