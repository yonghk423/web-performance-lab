import cypress from "cypress";
import { stop, webOrigin } from "./worklist-local.mjs";

try {
  const result = await cypress.run({
    configFile: "tests/ai/cypress.config.cjs",
    config: { baseUrl: webOrigin },
  });
  if (result.failures || result.totalFailed || !result.totalPassed) {
    console.error(result.message ?? "AI browser regression failed.");
    process.exitCode = 1;
  }
} finally {
  await stop();
}
