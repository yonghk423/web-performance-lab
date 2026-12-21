import { startComparison } from "../compare-server.mjs";
import { fixture } from "./fixture.mjs";

const source = { id: "upload-test", name: "Import test", label: "Import test" };
const responses = new Map([
  ["/datasource", [source]],
  ["/users/info", { name: "Local Tester", is_active: true, role: "user", license_app_list: [] }],
  ["/dicomWeb/upload-test/series", []],
]);

export default await startComparison({
  name: "upload",
  ports: process.argv.includes("--all") ? [1212, 1213] : [4399, 4499],
  workload: fixture,
  serveApi(url, response) {
    const data = responses.get(url.pathname.slice("/__upload_api".length));
    if (!data) return response.writeHead(404).end();
    response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(data));
  },
});
