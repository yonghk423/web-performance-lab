import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import SeriesThumbnailPreview from "@/features/Worklist/components/SeriesThumbnailPreview";
import SidePanelTag from "@/features/Worklist/components/SidePanelTag";
import { useRendered } from "@/react-query-hook";
import useStore from "@/store/store";

jest.mock("@umessen/dicom-deidentifier", () => ({}));
jest.mock("@/react-query-hook", () => ({ useRendered: jest.fn() }));
jest.mock("@/component/Slider", () => ({ value, onChange, max }) => (
  <button onClick={() => onChange([max])}>Go to end from {value}</button>
));

const rows = Array.from({ length: 120 }, (_, index) => ({
  StudyInstanceUID: "study",
  SeriesInstanceUID: "series",
  SOPInstanceUID: "slice-" + (index + 1),
  InstanceNumber: index + 1,
  Modality: "CT",
}));

test("a wheel step or slider jump only requests the selected slice", () => {
  useRendered.mockImplementation((_study, _series, uid) => ({ data: uid + ".png" }));
  render(<SeriesThumbnailPreview instances={rows} />);
  expect(screen.getAllByRole("img")).toHaveLength(1);
  fireEvent.wheel(screen.getByRole("img"), { deltaY: 1 });
  expect(screen.getByRole("img")).toHaveAttribute("src", "slice-2.png");
  fireEvent.click(screen.getByRole("button"));
  expect(useStore.getState().selectedIndex).toBe(119);
  expect(screen.getByRole("img")).toHaveAttribute("src", "slice-120.png");
  expect(useRendered.mock.calls.map(args => args[2])).toEqual(["slice-1", "slice-2", "slice-120"]);
});

test("only the current instance supplies detail tags, which clear on collapse", () => {
  const { rerender } = render(<SidePanelTag instance={rows[0]} isDisabled={false} />);
  expect(screen.getAllByText("slice-1")).toHaveLength(2);
  rerender(<SidePanelTag instance={rows[1]} isDisabled={false} />);
  expect(screen.queryByText("slice-1")).toBeNull();
  expect(screen.getAllByText("slice-2")).toHaveLength(2);
  rerender(<SidePanelTag isDisabled />);
  expect(screen.queryByText("slice-2")).toBeNull();
});
