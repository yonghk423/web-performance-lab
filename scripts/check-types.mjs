import { createHash } from "node:crypto";
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { relative } from "node:path";
import ts from "typescript";

const cwd = process.cwd();
const modules = realpathSync("node_modules");
const baselinePath = "tests/type-baseline.json";
const config = ts.getParsedCommandLineOfConfigFile("tsconfig.app.json", {}, {
  ...ts.sys,
  onUnRecoverableConfigFileDiagnostic(diagnostic) {
    throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
  },
});
const program = ts.createProgram(config.fileNames, config.options);
const errors = [...config.errors, ...ts.getPreEmitDiagnostics(program)];
const update = process.argv.includes("--update");
const known = JSON.parse(readFileSync(baselinePath, "utf8"));
const current = {};
const unexpected = [];

for (const diagnostic of errors) {
  const { file, start, messageText, code } = diagnostic;
  if (!file || start === undefined) {
    unexpected.push(diagnostic);
    continue;
  }
  const path = relative(cwd, file.fileName).replaceAll("\\", "/");
  const { line } = file.getLineAndCharacterOfPosition(start);
  const text = file.text.slice(file.getPositionOfLineAndCharacter(line, 0)).split("\n", 1)[0].trim();
  // Ignore line moves, but require the same file, source line, error and occurrence count.
  const message = ts.flattenDiagnosticMessageText(messageText, "\n")
    .replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replaceAll(modules, "./node_modules")
    .replaceAll(cwd, ".");
  const id = createHash("sha256").update(JSON.stringify([code, text, message])).digest("hex").slice(0, 16);
  (current[path] ??= []).push(id);
  const index = known[path]?.indexOf(id) ?? -1;
  if (index < 0) unexpected.push(diagnostic);
  else known[path].splice(index, 1);
}

console.log(`TypeScript: ${errors.length} diagnostics, ${unexpected.length} new.`);
if (unexpected.length) {
  console.error(ts.formatDiagnostics(unexpected, {
    getCurrentDirectory: () => cwd, getCanonicalFileName: name => name, getNewLine: () => "\n",
  }));
  process.exitCode = 1;
} else if (update) {
  // Only shrink the baseline after repairs. Never accept new errors.
  const lines = Object.keys(current).sort().map(path =>
    `  ${JSON.stringify(path)}: ${JSON.stringify(current[path].sort())}`
  );
  writeFileSync(baselinePath, "{\n" + lines.join(",\n") + "\n}\n");
}
