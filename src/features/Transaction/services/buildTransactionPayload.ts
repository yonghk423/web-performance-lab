import type { SolutionConfig } from "./transactionConfig";

interface TransactionOptions {
  source: "worklist" | "bulk" | "upload";
  input: {
    level: "Series";
    study_instance_uid: string;
    series_instance_uid: string;
  }[];
  dataSourceId: string;
  solution: { app_name: string; denoise_on_default?: boolean };
  config?: Readonly<SolutionConfig>;
}

export function buildTransactionPayload({
  source, input, dataSourceId, solution, config = {},
}: TransactionOptions) {
  const { app_name, denoise_on_default } = solution;
  // Shared config may be used by multiple uploads and retries. Never delete from it.
  const { denoise_processing, ...params } = config;
  if (app_name === "ClariACE" && denoise_processing === false) {
    delete params.denoise_strength;
  }

  const process = [{
    app_name,
    ...(Object.keys(params).length ? { config: params } : {}),
  }];
  if (denoise_on_default && denoise_processing !== false) {
    process.unshift({ app_name: "ClariCT.AI" });
  }

  // Preserve the existing bulk endpoint payload, which omits intermediate_flag.
  const intermediate = source !== "bulk" &&
    (app_name === "ClariCT.AI" || app_name === "ClariACE");
  return {
    input,
    data_source_id: dataSourceId,
    process,
    ...(intermediate ? { intermediate_flag: true } : {}),
  };
}
