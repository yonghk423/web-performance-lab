import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createServer as createViteServer } from "vite";
import { instances, series, timestamps, transactions } from "./worklist-fixtures.mjs";

const host = "127.0.0.1";
const webPort = Number(process.env.WORKLIST_PORT ?? 1212);
const apiPrefix = "/__worklist_api";
export const webOrigin = `http://${host}:${webPort}`;
const dataSource = { id: "local-worklist", name: "Local test data", label: "Local test data" };
const dicomPath = `/dicomWeb/${dataSource.id}`;
const thumbnail = await readFile(new URL("../src/assets/seriesImage.png", import.meta.url));

const routes = new Map([
  ["/datasource", [dataSource]],
  ["/users/info", {
    name: "Local Tester",
    organization_name: "Local test organization",
    role: "user",
    is_active: true,
    license_app_list: [],
  }],
  ["/transactions", transactions],
  [`/dicom_logs/${dataSource.id}`, timestamps],
  [`${dicomPath}/series`, series],
]);

const metadataByPath = new Map();
const renderedPaths = new Set();
for (const instance of instances) {
  const studyUID = instance["0020000D"].Value[0];
  const seriesUID = instance["0020000E"].Value[0];
  const instanceUID = instance["00080018"].Value[0];
  const studyPath = `${dicomPath}/studies/${studyUID}`;
  const metadataPath = `${studyPath}/metadata`;
  if (!metadataByPath.has(metadataPath)) metadataByPath.set(metadataPath, []);
  metadataByPath.get(metadataPath).push(instance);
  renderedPaths.add(`${studyPath}/series/${seriesUID}/instances/${instanceUID}/rendered`);
}

const api = createServer((request, response) => {
  const { pathname } = new URL(request.url, webOrigin);
  if (request.method !== "GET") {
    response.writeHead(405, { Allow: "GET" }).end();
    return;
  }

  const data = routes.get(pathname) ?? metadataByPath.get(pathname);
  if (data !== undefined) {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(data));
    return;
  }

  if (renderedPaths.has(pathname)) {
    response.writeHead(200, { "Content-Type": "image/png" }).end(thumbnail);
    return;
  }

  response.writeHead(404, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ detail: "Local worklist endpoint not found" }));
});

api.listen(0, host);
await once(api, "listening");
let vite;
try {
  vite = await createViteServer({
    mode: "worklist-local",
    define: {
      "import.meta.env.VITE_WORKLIST_MOCK": JSON.stringify("true"),
      "import.meta.env.VITE_API_BASE_URL": JSON.stringify(apiPrefix),
      "import.meta.env.VITE_WEB_BASE_PATH": JSON.stringify("/"),
      "import.meta.env.VITE_OIDC_AUTHORITY": JSON.stringify(webOrigin),
      "import.meta.env.VITE_OIDC_CLIENT_ID": JSON.stringify("worklist-local"),
      "import.meta.env.VITE_OIDC_REDIRECT_URI": JSON.stringify(webOrigin),
    },
    server: {
      host,
      port: webPort,
      strictPort: true,
      proxy: {
        [apiPrefix]: {
          target: `http://${host}:${api.address().port}`,
          rewrite: (path) => path.slice(apiPrefix.length),
        },
      },
    },
  });
  await vite.listen();
} catch (error) {
  api.close();
  await vite?.close();
  throw error;
}

console.log(`Local worklist: ${webOrigin}/worklist`);

export const stop = async () => {
  api.close();
  await vite.close();
};
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
