import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const servers = [];
try {
  for (const name of ["upload", "worklist"]) {
    const comparison = await import(`./${name}-compare/start.mjs`);
    servers.push(...comparison.default);
  }
  console.log("Ctrl+C로 비교 서버 4개를 종료합니다.");
  if (!process.env.CI && !process.argv.includes("--no-open")) {
    const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
    for (const server of servers) {
      server.config.server.open = "/";
      if (process.platform === "darwin" && existsSync(chrome) && !process.env.BROWSER) {
        const child = spawn(chrome, ["--new-window", new URL(server.resolvedUrls.local[0]).origin + "/"], {
          detached: true, stdio: "ignore",
        });
        child.once("error", () => server.openBrowser());
        child.unref();
      } else {
        server.openBrowser();
      }
    }
  }
} catch (error) {
  await Promise.all(servers.map(server => server.close()));
  throw error;
}
