import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react-swc";
import { build, createServer, preview } from "vite";

const project = fileURLToPath(new URL("../", import.meta.url));
const host = "127.0.0.1";

// Load the snapshot under its original module ID so relative imports still work.
function beforeSources(name, paths) {
  const originals = new Map(paths.map(path => [
    join(project, path), join(project, name, "before", basename(path)),
  ]));
  return {
    name: name + "-before",
    enforce: "pre",
    load(id) {
      const source = originals.get(id);
      if (!source) return null;
      this.addWatchFile(source);
      return readFileSync(source, "utf8");
    },
    handleHotUpdate({ file, server }) {
      for (const [id, source] of originals) {
        if (source !== file) continue;
        const mod = server.moduleGraph.getModuleById(id);
        return mod ? [mod] : [];
      }
    },
  };
}

export async function startComparison({ name, ports, serveApi, workload, requestHook = "" }) {
  const production = process.argv.includes("--production");
  process.env.NODE_ENV = production ? "production" : "development";
  const dir = join(project, "scripts", name + "-compare");
  const template = readFileSync(join(dir, "panel.html"), "utf8");
  const script = readFileSync(join(dir, "panel.js"));
  const paths = JSON.parse(readFileSync(join(dir, "before.json"), "utf8"));
  const api = "/__" + name + "_api";
  const variants = ports.map((port, i) => ({
    port, before: i === 0, label: i === 0 ? "개선 전" : "개선 후", origin: `http://${host}:${port}`,
  }));

  function middleware(variant, root, dev) {
    const other = variants.find(item => item !== variant);
    const panel = template
      .replaceAll("{{label}}", variant.label + (production ? " · 성능 측정" : " · 개발"))
      .replaceAll("{{otherLabel}}", other.label)
      .replaceAll("{{otherOrigin}}", other.origin)
      .replace("{{workload}}", JSON.stringify(workload));
    const app = readFileSync(join(root, "index.html"), "utf8")
      .replace(/<link[^>]+fonts[^>]+>/g, "")
      .replace("<head>", "<head>" + requestHook);

    return (req, res, next) => {
      if (req.headers.host !== `${host}:${variant.port}`) return res.writeHead(403).end();
      if (req.method !== "GET" && req.method !== "HEAD") return res.writeHead(405).end();
      const url = new URL(req.url, variant.origin);
      res.setHeader("Cache-Control", "no-store");
      if (url.pathname.startsWith(api + "/")) return serveApi(url, res);
      if (url.pathname === "/panel.js") {
        return res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" }).end(script);
      }
      if (url.pathname === "/" || url.pathname === "/web/" + name) {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        if (url.pathname === "/") return res.end(panel);
        if (!dev) return res.end(app);
        return dev.transformIndexHtml("/web/index.html", app)
          .then(html => res.end(html), next);
      }
      next();
    };
  }

  const servers = [];
  try {
    for (const variant of variants) {
      const { before, port, origin } = variant;
      const cacheDir = join(project, "node_modules", `.vite-${name}-${before ? "before" : "after"}`);
      const outDir = join(cacheDir, "preview");
      const settings = {
        host, port, strictPort: true, cors: false,
        open: process.argv.includes("--open") ? "/" : false,
      };
      const panel = {
        name: name + "-compare",
        configureServer(dev) {
          dev.middlewares.use(middleware(variant, project, dev));
        },
        configurePreviewServer({ middlewares }) {
          middlewares.use(middleware(variant, outDir));
        },
      };
      const base = { configFile: false, envFile: false, base: "/web/", root: project };
      const config = {
        ...base,
        cacheDir,
        plugins: [before && beforeSources(name, paths), react(), panel],
        resolve: { alias: [
          { find: "@", replacement: join(project, "src") },
          // The upload baseline used a lower-case filename on macOS.
          { find: /^\.\/store\/colorStore\.ts$/, replacement: join(project, "src/store/ColorStore.ts") },
        ] },
        define: {
          "import.meta.env.VITE_WORKLIST_MOCK": JSON.stringify("true"),
          "import.meta.env.VITE_API_BASE_URL": JSON.stringify(api),
          "import.meta.env.VITE_WEB_BASE_PATH": JSON.stringify("/web"),
          "import.meta.env.VITE_OIDC_AUTHORITY": JSON.stringify(origin),
          "import.meta.env.VITE_OIDC_CLIENT_ID": JSON.stringify(name + "-local"),
          "import.meta.env.VITE_OIDC_REDIRECT_URI": JSON.stringify(origin),
          "import.meta.env.VITE_VIEWER_BASE_URL": JSON.stringify(origin),
        },
      };
      if (production) {
        await build({ ...config, logLevel: "error", build: { outDir, emptyOutDir: true, reportCompressedSize: false } });
        servers.push(await preview({ ...base, plugins: [panel], build: { outDir }, preview: settings }));
      } else {
        const server = await createServer({ ...config, server: settings });
        servers.push(server);
        await server.listen();
      }
    }
    console.log(`\n${name} 비교 준비 완료`);
    for (const { label, origin } of variants) console.log(`  ${label}  ${origin}/`);
    if (!process.argv.includes("--all")) console.log("두 서버를 함께 종료하려면 Ctrl+C를 누르세요.");
    return servers;
  } catch (error) {
    await Promise.all(servers.map(server => server.close()));
    throw error;
  }
}
