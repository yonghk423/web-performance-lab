import { startComparison } from "../compare-server.mjs";
import { serveApi, workload } from "./api.mjs";

// The round belongs to the tab so simultaneous runs don't change each other's responses.
const requestHook = `<script>
  const openRequest = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...args) {
    const target = new URL(url, location.href);
    if (target.origin === location.origin && target.pathname.startsWith("/__worklist_api/")) {
      target.searchParams.set("batch", parent.batch || 1);
    }
    return openRequest.call(this, method, target.href, ...args);
  };
</script>`;

export default await startComparison({
  name: "worklist",
  ports: process.argv.includes("--all") ? [1214, 1215] : [4199, 4299],
  serveApi,
  workload,
  requestHook,
});
