import solutions from "@/assets/aiSolutions.json";
import { buildTransactionPayload } from "@/features/Transaction/services/buildTransactionPayload";
import { denoiseStrengths, formatStrength, strengthLevel } from "@/features/Transaction/services/transactionConfig";

const input = [{ level: "Series", study_instance_uid: "study", series_instance_uid: "series" }];
const denoiser = { app_name: "ClariCT.AI" };
const withDenoise = ["ClariACE", "ClariMetabo", "ClariPulmo"];

function request(name, config, source = "worklist") {
  const solution = solutions.find(s => s.app_name === name);
  return buildTransactionPayload({ source, solution, config, input, dataSourceId: "ds" });
}

test("catalog enables settings and preprocessing only for supported solutions", () => {
  expect(solutions.filter(s => s.supports_config).map(s => s.app_name).sort())
    .toEqual(["ClariACE", "ClariCT.AI", "ClariMetabo", "ClariPulmo"]);
  expect(solutions.filter(s => s.denoise_on_default).map(s => s.app_name).sort())
    .toEqual(withDenoise);
});

test.each(["worklist", "bulk", "upload"])("%s preserves default steps and flags for every product", source => {
  for (const { app_name } of solutions) {
    const target = { app_name };
    const intermediate = source !== "bulk" && ["ClariCT.AI", "ClariACE"].includes(app_name);
    expect(request(app_name, undefined, source)).toStrictEqual({
      input,
      data_source_id: "ds",
      process: withDenoise.includes(app_name) ? [denoiser, target] : [target],
      ...(intermediate ? { intermediate_flag: true } : {}),
    });
  }
});

test.each(withDenoise)("%s respects explicit OFF across retries without editing the original", name => {
  const config = Object.freeze({ denoise_processing: false });
  for (const source of ["upload", "worklist", "bulk", "upload"]) {
    expect(request(name, config, source).process).toStrictEqual([{ app_name: name }]);
  }
  expect(request(name, { denoise_processing: true }).process)
    .toStrictEqual([denoiser, { app_name: name }]);
});

test("ACE sends custom values on the final step and drops stale denoise strength when OFF", () => {
  const strengths = { denoise_strength: 0.7, edge_strength: "0.3", boost_strength: "0.8" };
  const app_name = "ClariACE";
  expect(request(app_name, strengths).process).toStrictEqual([denoiser, { app_name, config: strengths }]);
  expect(request(app_name, { ...strengths, denoise_processing: false }).process).toStrictEqual([
    { app_name, config: { edge_strength: "0.3", boost_strength: "0.8" } },
  ]);
});

test("zero strengths are distinct from defaults", () => {
  const config = { denoise_strength: 0, edge_strength: "0" };
  expect(request("ClariCT.AI", config).process).toStrictEqual([{ ...denoiser, config }]);
  expect(request("ClariCT.AI", {}).process).toStrictEqual([denoiser]);
});

test.each([[true, true], [true, false], [false, true], [false, false]])(
  "Metabo denoise=%s, compensation=%s", (denoise, compensation) => {
    const config = { is_body_tilting_compensation: compensation };
    const target = { app_name: "ClariMetabo", config };
    const result = request(target.app_name, { ...config, denoise_processing: denoise });
    expect(result.process).toStrictEqual(denoise ? [denoiser, target] : [target]);
  }
);

test("all slider levels use the specified numeric denoise and string edge/boost scales", () => {
  const expected = [0, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 1];
  expect(denoiseStrengths).toEqual(expected);
  expect(expected.map(strengthLevel)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(strengthLevel(0.1)).toBeUndefined();
  expect(expected.map((_, i) => formatStrength(i))).toEqual([
    "0", "0.1", "0.2", "0.3", "0.4", "0.5", "0.6", "0.7", "0.8", "0.9", "1",
  ]);
});
