import { create } from "zustand";
import { devtools } from "zustand/middleware";
import {
  RetainPatientCharsOption,
  RetainUIDsOption,
  CleanDescOption,
  RetainSafePrivateOption,
  RetainDeviceIdentOption,
} from "@umessen/dicom-deidentifier";

const useStore = create(
  devtools((set, get) => ({
    studyList: [],
    setStudyList: (newData) => {
      set((state) => {
        return { studyList: newData };
      });
    },
    seriesList: {},
    setSeriesList: (newData) => {
      set({ seriesList: newData });
    },

    filters: {
      aiService: "",
      studyDate: "",
      lastUpdatedStartDate: "",
      lastUpdatedEndDate: "",
    },
    setFilters: (newData) => {
      set({ filters: newData });
    },
    resetFilters: () => {
      set({
        filters: {
          aiService: "",
          studyDate: "",
          lastUpdatedStartDate: "",
          lastUpdatedEndDate: "",
        },
      });
    },

    isDeidentify: true,
    setIsDeidentify: (newData) => {
      set({ isDeidentify: newData });
    },
    isDeidentifying: false,
    setIsDeidentifying: (newData) => {
      set({ isDeidentifying: newData });
    },
    deidentifyOptions: {
      profileOptions: [
        RetainUIDsOption,
        CleanDescOption,
        RetainSafePrivateOption,
        RetainPatientCharsOption,
        RetainDeviceIdentOption,
      ],
      keep: [],
    },
    setDeidentifyOptions: (newData) => {
      set({ deidentifyOptions: newData });
    },
    deidentifiedFiles: {},
    setDeidentifiedFiles: (newData) => {
      set({ deidentifiedFiles: newData });
    },
    deidentifiedDicomHeaders: {},
    setDeidentifiedDicomHeaders: (newData) => {
      set({ deidentifiedDicomHeaders: newData });
    },

    selectedStudyIndex: null,
    setSelectedStudyIndex: (newData) => {
      set((s) => {
        if (s.selectedStudyIndex === newData) {
          return { ...s, selectedStudyIndex: null, selectedSeriesIndex: null };
        }
        return { ...s, selectedStudyIndex: newData, selectedSeriesIndex: 0 };
      });
    },
    selectedStudyUID: null,
    setSelectedStudyUID: (newData) => {
      set((s) => {
        if (s.selectedStudyUID === newData) {
          return { ...s, selectedStudyUID: null, selectedSeriesIndex: null };
        }
        return { ...s, selectedStudyUID: newData, selectedSeriesUID: null };
      });
    },
    getSelectedStudyRow: () => {
      return get().selectedStudyIndex !== null
        ? get().studyList[get().selectedStudyIndex]
        : null;
    },

    selectedSeriesIndex: null,
    setSelectedSeriesIndex: (newData) => {
      set({ selectedSeriesIndex: newData });
    },
    getSelectedSeriesUID: () => {
      return get().selectedSeriesIndex !== null
        ? get().studyList[get().selectedStudyIndex].seriesList[
            get().selectedSeriesIndex
          ].key
        : null;
    },

    metaDataFrame: null,
    mergeStudyMetaDataFrame: (studyUID, newData) => {
      set((s) => {
        if (s.metaDataFrame) {
          let a = s.metaDataFrame.iloc({
            rows: s.metaDataFrame["StudyInstanceUID"].eq(studyUID),
          });
          let dropped = s.metaDataFrame.drop({ index: a.$index });
          try {
            dropped.resetIndex({ inplace: true });
          } catch (e) {
            // console.log(e);
            // return df;
          }
          return {
            metaDataFrame: dropped.append(
              newData,
              Array.from(
                { length: newData.$data.length },
                (v, k) => k + dropped.shape[0]
              )
            ),
          };
        }
        return { metaDataFrame: newData };
      });
    },

    thumbnails: {},
    addThumbnail: (uid, imgSrc) => {
      set((s) => {
        s.thumbnails[uid] = imgSrc;
        return { thumbnails: s.thumbnails };
      });
    },

    selectedTransaction: null,
    setSelectedTransaction: (newData) => {
      set({ selectedTransaction: newData });
    },

    selectedIndex: 0,
    setSelectedIndex: (newData) => {
      set({ selectedIndex: newData });
    },
    increaseSelectedIndex: (max) => {
      set((s) => {
        return {
          selectedIndex:
            Number(s.selectedIndex) < max ? Number(s.selectedIndex) + 1 : max,
        };
      });
    },
    decreaseSelectedIndex: (min = 0) => {
      set((s) => {
        return {
          selectedIndex:
            Number(s.selectedIndex) > min ? Number(s.selectedIndex) - 1 : min,
        };
      });
    },
    outputIndex: 0,
    setOutputIndex: (newData) => {
      set({ outputIndex: newData });
    },

    dataSources: null,
    setDataSources: (newData) => {
      set({ dataSources: newData });
    },

    dataSourceId: null,
    setDataSourceId: (newData) => {
      set({ dataSourceId: newData });
    },

    accessToken: undefined,
    setAccessToken: (newData) => {
      set({ accessToken: newData });
    },

    messageAPI: undefined,
    setMessageAPI: (newData) => {
      set({ messageAPI: newData });
    },

    isDemo: false,
    setIsDemo: (newData) => {
      set({ isDemo: newData });
    },

    //upload
    uploadSeriesList: [],
    setUploadSeriesList: (newData) => {
      set({ uploadSeriesList: newData });
    },

    uploadProgress: {},
    setUploadProgress: (prev) => {
      prev instanceof Function
        ? set((state) => ({ uploadProgress: prev(state.uploadProgress) }))
        : set({ uploadProgress: prev });
    },

    isUploading: false,
    setIsUploading: (status) => {
      set({ isUploading: status });
    },

    uploadImageObjects: [],
    setUploadImageObjects: (prev) => {
      prev instanceof Function
        ? set((state) => ({
            uploadImageObjects: prev(state.uploadImageObjects),
          }))
        : set({ uploadImageObjects: prev });
    },

    uploadDeidImageObjects: [],
    setUploadDeidImageObjects: (prev) => {
      prev instanceof Function
        ? set((state) => ({
            uploadDeidImageObjects: prev(state.uploadDeidImageObjects),
          }))
        : set({ uploadDeidImageObjects: prev });
    },

    uploadDicomHeaders: [],
    setUploadDicomHeaders: (prev) => {
      prev instanceof Function
        ? set((state) => ({
            uploadDicomHeaders: prev(state.uploadDicomHeaders),
          }))
        : set({ uploadDicomHeaders: prev });
    },

    uploadDeidDicomHeaders: [],
    setUploadDeidDicomHeaders: (prev) => {
      prev instanceof Function
        ? set((state) => ({
            uploadDeidDicomHeaders: prev(state.uploadDeidDicomHeaders),
          }))
        : set({ uploadDeidDicomHeaders: prev });
    },

    uploadSelectedRowData: null,
    setUploadSelectedRowData: (newData) => {
      set({ uploadSelectedRowData: newData });
    },

    uploadCurrentFileIndex: 0,
    setUploadCurrentFileIndex: (prev) => {
      prev instanceof Function
        ? set((state) => ({
            uploadCurrentFileIndex: prev(state.uploadCurrentFileIndex),
          }))
        : set({ uploadCurrentFileIndex: prev });
    },

    uploadAISolution: null,
    setUploadAISolution: (prev) => {
      prev instanceof Function
        ? set((state) => ({ uploadAISolution: prev(state.uploadAISolution) }))
        : set({ uploadAISolution: prev });
    },

    uploadSeriesAISolution: {},
    setUploadSeriesAISolution: (prev) => {
      prev instanceof Function
        ? set((state) => ({
            uploadSeriesAISolution: prev(state.uploadSeriesAISolution),
          }))
        : set({ uploadSeriesAISolution: prev });
    },

    uploadActiveIndex: 0,
    setUploadActiveIndex: (prev) => {
      prev instanceof Function
        ? set((state) => ({ uploadActiveIndex: prev(state.uploadActiveIndex) }))
        : set({ uploadActiveIndex: prev });
    },

    uploadSolutionOpen: false,
    setUploadSolutionOpen: (val) => set({ uploadSolutionOpen: val }),

    uploadSeriesAISolutionModalOpen: false,
    setUploadSeriesAISolutionModalOpen: (val) =>
      set({ uploadSeriesAISolutionModalOpen: val }),

    uploadTotalFiles: 0,
    setUploadTotalFiles: (prev) => {
      prev instanceof Function
        ? set((state) => ({ uploadTotalFiles: prev(state.uploadTotalFiles) }))
        : set({ uploadTotalFiles: prev });
    },

    uploadValidFiles: 0,
    setUploadValidFiles: (prev) => {
      prev instanceof Function
        ? set((state) => ({ uploadValidFiles: prev(state.uploadValidFiles) }))
        : set({ uploadValidFiles: prev });
    },

    uploadInvalidFiles: 0,
    setUploadInvalidFiles: (prev) => {
      prev instanceof Function
        ? set((state) => ({
            uploadInvalidFiles: prev(state.uploadInvalidFiles),
          }))
        : set({ uploadInvalidFiles: prev });
    },

    uploadImageIds: [],
    setUploadImageIds: (prev) => {
      prev instanceof Function
        ? set((state) => ({ uploadImageIds: prev(state.uploadImageIds) }))
        : set({ uploadImageIds: prev });
    },

    uploadDeidImageIds: [],
    setUploadDeidImageIds: (prev) => {
      prev instanceof Function
        ? set((state) => ({
            uploadDeidImageIds: prev(state.uploadDeidImageIds),
          }))
        : set({ uploadDeidImageIds: prev });
    },

    uploadWarnings: {},
    setUploadWarnings: (prev) => {
      prev instanceof Function
        ? set((state) => ({ uploadWarnings: prev(state.uploadWarnings) }))
        : set({ uploadWarnings: prev });
    },

    worklistSort: undefined,
    setWorklistSort: (newSort: "Last Update" | "AI Service" | undefined) => {
      set({ worklistSort: newSort });
    },

    solutionConfigs: {},
    setSolutionConfig: (
      solutionName: string,
      config: { denoise_strength: number; edge_strength: number }
    ) => {
      set((s: any) => {
        s.solutionConfigs[solutionName] = config;
        return { solutionConfigs: s.solutionConfigs };
      });
    },
    seriesSolutionConfigs: {},
    setSeriesSolutionConfig: (
      seriesUID: string,
      solutionName: string,
      config: { denoise_strength: number; edge_strength: number }
    ) => {
      set((s: any) => {
        s.seriesSolutionConfigs[seriesUID] = s.seriesSolutionConfigs[seriesUID]
          ? { ...s.seriesSolutionConfigs[seriesUID], [solutionName]: config }
          : { [solutionName]: config };
        return { seriesSolutionConfigs: s.seriesSolutionConfigs };
      });
    },

    worklistAutoRefresh: undefined,
    setWorklistAutoRefresh: (val: boolean) => {
      set({ worklistAutoRefresh: val });
    },

    configModal: {
      isOpen: false
    },
    setConfigModal: (prev) => {
      prev instanceof Function
        ? set(state => ({ configModal: prev(state.configModal) }))
        : set({ configModal: prev });
    },

    seriesTableDict: {},
    setSeriesTableDict: (newData) => {
      set({ seriesTableDict: newData });
    },
    seriesTransactionDict: {},
    setSeriesTransactionDict: (newData) => {
      set({ seriesTransactionDict: newData });
    },
    seriesTimestampDict: {},
    setSeriesTimestampDict: (newData) => {
      set({ seriesTimestampDict: newData });
    },
    seriesRecentUpdateDict: {},
    setSeriesRecentUpdateDict: (newData) => {
      set({ seriesRecentUpdateDict: newData });
    },

    studyTableList: [],
    setStudyTableList: (newData) => {
      set({ studyTableList: newData });
    },
    studyTransactionDict: {},
    setStudyTransactionDict: (newData) => {
      set({ studyTransactionDict: newData });
    },
    studyRecentUpdateDict: {},
    setStudyRecentUpdateDict: (newData) => {
      set({ studyRecentUpdateDict: newData });
    },

    isBulkHandlerModalOpen: false,
    setIsBulkHandlerModalOpen: (val) => {
      set({ isBulkHandlerModalOpen: val });
    },

    seriesThumbnailInstanceUIDs: {},
    setSeriesThumbnailInstanceUIDs: (prev) => {
      prev instanceof Function
        ? set((state) => ({
            seriesThumbnailInstanceUIDs: prev(state.seriesThumbnailInstanceUIDs),
          }))
        : set({ seriesThumbnailInstanceUIDs: prev });
    },
    
    uploadStepKey: 0,
    setUploadStepKey: (prev) => {
      prev instanceof Function
        ? set((state) => ({ uploadStepKey: prev(state.uploadStepKey) }))
        : set({ uploadStepKey: prev });
    },

    uploadError: false,
    setUploadError: (prev) => {
      prev instanceof Function
        ? set((state) => ({ uploadError: prev(state.uploadError) }))
        : set({ uploadError: prev });
    },

    selectedOrganization: null,
    setSelectedOrganization: (newData) => {
      set({ selectedOrganization: newData });
    },
  }))
);


export default useStore;
