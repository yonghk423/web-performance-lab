import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import aiSolutions from "@/assets/aiSolutions.json";
import useStore from "@/store/store";
import { useMetaData } from "@/react-query-hook/useMetaData";
import { indexStudyMetadata } from "@/features/Worklist/services/studyMetadata";
import TransactionModal from "@/features/Transaction/components/TransactionModal";
import FileUploadHandler from "@/features/Upload/components/FileUploadHandler";
import BulkTransactionModal from "@/features/Worklist/components/BulkTransactionModal";

const mockPost = jest.fn().mockResolvedValue({});
const ace = aiSolutions.find(s => s.app_name === "ClariACE");
const series = ["A", "B", "C"].map(SeriesInstanceUID => ({
  SeriesInstanceUID, StudyInstanceUID: "study",
}));

jest.mock("@/react-query-hook/useMetaData", () => ({ useMetaData: jest.fn() }));
jest.mock("@umessen/dicom-deidentifier", () => ({}));
jest.mock("react-oidc-context", () => ({ useAuth: () => ({}) }));
jest.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock("@/api/ApiContainer", () => ({
  __esModule: true, default: () => ({ post: mockPost }), apiBaseURL: "/mock",
}));
const mockUser = { license_app_list: [{ app_name: "ClariACE" }, { app_name: "ClariOsteo" }] };
jest.mock("@/hooks", () => ({ useDataSourceId: () => ({ dataSourceId: "source" }) }));
jest.mock("@/react-query-hook", () => ({ useUserInfo: () => ({ data: mockUser }) }));
jest.mock("dicomweb-client", () => ({
  api: { DICOMwebClient: class { async storeInstances() { return {}; } } },
}));
jest.mock("@/features/Upload/services/UploadService", () => class {
  validateJSONLogic() { return true; }
  getSeriesDataFrame(uid) {
    return { $columns: ["file"], $data: [[{ arrayBuffer: async () => uid }]] };
  }
});
jest.mock("dcmjs", () => ({
  data: {
    DicomMessage: { readFile: uid => ({ dict: uid }) },
    DicomMetaDictionary: {
      naturalizeDataset: uid => ({ StudyInstanceUID: "study", SeriesInstanceUID: uid }),
    },
  },
}));

beforeEach(() => {
  mockPost.mockClear();
  useStore.setState(useStore.getInitialState(), true);
  jest.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

function expectedRequest(uid, process, flags = {}) {
  return ["/transactions", {
    data_source_id: "source",
    input: [{ level: "Series", study_instance_uid: "study", series_instance_uid: uid }],
    process,
    ...flags,
  }];
}

test("Upload keeps shared denoise OFF across series and honors a per-series override", async () => {
  useStore.setState({
    dataSourceId: "source", isDeidentify: false, uploadSeriesList: series,
    uploadSeriesAISolution: { A: ace, B: ace, C: ace },
    solutionConfigs: { ClariACE: { denoise_processing: false, boost_strength: "0.8" } },
    seriesSolutionConfigs: { C: { ClariACE: { denoise_processing: true } } },
  });
  render(<FileUploadHandler />);
  fireEvent.click(screen.getByText("Upload"));
  await waitFor(() => expect(useStore.getState().isUploading).toBe(false));
  const flags = { intermediate_flag: true };
  const single = [{ app_name: "ClariACE", config: { boost_strength: "0.8" } }];
  expect(mockPost.mock.calls).toHaveLength(3);
  expect(mockPost.mock.calls).toEqual(expect.arrayContaining([
    expectedRequest("A", single, flags),
    expectedRequest("B", single, flags),
    expectedRequest("C", [{ app_name: "ClariCT.AI" }, { app_name: "ClariACE" }], flags),
  ]));
  expect(useStore.getState().solutionConfigs.ClariACE.denoise_processing).toBe(false);
});

test("Bulk issues one request per allowed series without intermediate_flag", async () => {
  const close = jest.fn();
  const restricted = "1.2.410.200069.1";
  render(<BulkTransactionModal
    selectedAiSolution={ace}
    checkedSeriesUIDs={{ A: true, B: true, [restricted]: true }}
    seriesTableDict={{ study: [...series, { SeriesInstanceUID: restricted }] }}
    solutionConfigs={{ ClariACE: { denoise_processing: false } }}
    dataSourceId="source"
    apiClient={{ post: mockPost }}
    messageAPI={{ open: jest.fn() }}
    handleClose={close}
  />);
  fireEvent.click(screen.getByText("Submit Transaction"));
  await waitFor(() => expect(close).toHaveBeenCalled());
  expect(mockPost.mock.calls).toStrictEqual([
    expectedRequest("A", [{ app_name: "ClariACE" }]),
    expectedRequest("B", [{ app_name: "ClariACE" }]),
  ]);
});

test("Worklist submits only selected series with its licensed solution and saved config", async () => {
  const close = jest.fn();
  useMetaData.mockReturnValue({
    data: indexStudyMetadata("study", series.slice(0, 2).map((row, index) => ({
      ...row, SOPInstanceUID: row.SeriesInstanceUID + ".1",
      SeriesNumber: index + 1, SeriesDescription: row.SeriesInstanceUID,
    }))),
  });
  const config = { denoise_processing: false, edge_strength: "0.4" };
  useStore.setState({
    thumbnails: { A: "a.png", B: "b.png" },
    messageAPI: { open: jest.fn() },
    solutionConfigs: { ClariACE: config },
  });
  render(<TransactionModal studyInstanceUID="study" handleClose={close} />);
  expect(screen.queryByText("ClariMetabo")).toBeNull();
  expect(screen.getByText("ClariOsteo")).toBeInTheDocument();
  expect(screen.getAllByAltText("sliders icon")).toHaveLength(1);
  const submit = screen.getByText("Submit");
  expect(submit).toBeDisabled();
  fireEvent.click(screen.getByText("ClariACE"));
  fireEvent.click(screen.getByLabelText("Select series A"));
  fireEvent.click(screen.getByLabelText("Select series B"));
  fireEvent.click(submit);
  await waitFor(() => expect(close).toHaveBeenCalled());
  expect(mockPost.mock.calls).toStrictEqual([
    expectedRequest("B", [{ app_name: "ClariACE", config: { edge_strength: "0.4" } }],
      { intermediate_flag: true }),
  ]);
  expect(config.denoise_processing).toBe(false);
});
