import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import ConfigModal from "@/features/Transaction/components/TransactionConfigModal";
import useStore from "@/store/store";

jest.mock("@umessen/dicom-deidentifier", () => ({}));

beforeEach(() => {
  useStore.setState({ solutionConfigs: {}, seriesSolutionConfigs: {} });
});

function openConfig(aiSolution, seriesUID) {
  useStore.setState({ configModal: { aiSolution, seriesUID, onClose: jest.fn() } });
  const { unmount } = render(<ConfigModal />);
  return (action = "Apply") => {
    fireEvent.click(screen.getByText(action));
    unmount();
    const { solutionConfigs, seriesSolutionConfigs } = useStore.getState();
    return seriesUID
      ? seriesSolutionConfigs[seriesUID]?.[aiSolution]
      : solutionConfigs[aiSolution];
  };
}

function toggle(title) {
  fireEvent.click(screen.getByText(title).parentElement.querySelector('[role="switch"]'));
}

function changeRange(title, value) {
  toggle(title);
  const slider = screen.getByText(title).parentElement.parentElement.querySelector("input");
  fireEvent.change(slider, { target: { value } });
}

test.each([
  ["ClariCT.AI", {}],
  ["ClariACE", { denoise_processing: true }],
  ["ClariPulmo", { denoise_processing: true }],
  ["ClariMetabo", { denoise_processing: true, is_body_tilting_compensation: false }],
])("%s stores the expected defaults on Apply", (name, expected) => {
  expect(openConfig(name)()).toStrictEqual(expected);
});

test.each(["ClariCT.AI", "ClariACE"])("%s converts custom strengths and restores them", name => {
  const close = openConfig(name);
  changeRange("Denoise Strength", 5);
  changeRange("Edge Strength", 3);
  const saved = close();
  expect(saved).toMatchObject({ denoise_strength: 0.7, edge_strength: "0.3" });
  expect(openConfig(name)()).toStrictEqual(saved);
});

test("ACE drops Denoise Strength but retains Boost when denoise is switched off", () => {
  const close = openConfig("ClariACE");
  changeRange("Denoise Strength", 5);
  changeRange("Boost Strength", 8);
  toggle("Apply Denoise Processing");
  expect(screen.queryByText("Denoise Strength")).toBeNull();
  expect(close()).toStrictEqual({ denoise_processing: false, boost_strength: "0.8" });
});

test("Metabo restores both switches and Cancel preserves saved values", () => {
  const apply = openConfig("ClariMetabo");
  toggle("Apply Denoise Processing");
  toggle("Apply Body Tilting Compensation");
  const saved = apply();
  expect(saved).toStrictEqual({ denoise_processing: false, is_body_tilting_compensation: true });
  const close = openConfig("ClariMetabo");
  toggle("Apply Denoise Processing");
  expect(close("Cancel")).toStrictEqual(saved);
  expect(openConfig("ClariMetabo")()).toStrictEqual(saved);
});

test("Pulmo saves numeric custom thresholds only for the selected series", () => {
  const apply = openConfig("ClariPulmo", "A");
  toggle("Use Default Threshold");
  fireEvent.change(screen.getAllByRole("textbox")[1], { target: { value: "-920" } });
  expect(apply()).toStrictEqual({
    denoise_processing: true,
    laa: { min: -1024, max: -920, name: "LAA", color: [255, 165, 0] },
    haa_1: { min: -642, max: -300, name: "HAA1", color: [255, 255, 0] },
    haa_2: { min: -300, max: 193, name: "HAA2", color: [255, 0, 0] },
  });
  expect(useStore.getState().solutionConfigs).toEqual({});
  const reset = openConfig("ClariPulmo", "A");
  expect(screen.getAllByRole("textbox")[1]).toHaveValue("-920");
  toggle("Use Default Threshold");
  expect(reset()).toStrictEqual({ denoise_processing: true });
});

test("Pulmo keeps all edited ranges and names on reopen with denoise OFF", () => {
  const apply = openConfig("ClariPulmo");
  toggle("Apply Denoise Processing");
  toggle("Use Default Threshold");
  const values = ["-1000", "-940", "low", "-650", "-320", "high1", "-320", "200", "high2"];
  screen.getAllByRole("textbox").forEach((field, index) => {
    fireEvent.change(field, { target: { value: values[index] } });
  });
  const saved = apply();
  expect(saved).toMatchObject({
    denoise_processing: false,
    laa: { min: -1000, max: -940, name: "low" },
    haa_1: { min: -650, max: -320, name: "high1" },
    haa_2: { min: -320, max: 200, name: "high2" },
  });
  expect(openConfig("ClariPulmo")()).toStrictEqual(saved);
});
