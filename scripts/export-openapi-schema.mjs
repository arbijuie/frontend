// Exports the backend OpenAPI schema into src/api/generated/ for `pnpm types:generate`.
// The schema comes from an arbijuie/backend checkout: ARB_BACKEND_DIR, or a sibling ../backend.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const exportScript = path.join("scripts", "export_openapi_schema.py");
const output = path.join(frontendRoot, "src", "api", "generated", "openapi.schema.json");

const configured = process.env.ARB_BACKEND_DIR?.trim();
const backendDir = configured
  ? path.resolve(configured)
  : path.resolve(frontendRoot, "..", "backend");

if (!existsSync(path.join(backendDir, exportScript))) {
  const reason = configured
    ? `ARB_BACKEND_DIR=${configured} does not contain ${exportScript}.`
    : `ARB_BACKEND_DIR is not set and no sibling checkout was found at ${backendDir}.`;
  console.error(
    [
      `types:generate: ${reason}`,
      "Point ARB_BACKEND_DIR at an arbijuie/backend checkout with its dev dependencies installed:",
      "  git clone https://github.com/arbijuie/backend ../backend",
      '  (cd ../backend && python -m venv .venv && ./.venv/bin/python -m pip install -e ".[dev]")',
      "  ARB_BACKEND_DIR=../backend pnpm types:generate",
    ].join("\n")
  );
  process.exit(1);
}

const venvPython =
  process.platform === "win32"
    ? path.join(backendDir, ".venv", "Scripts", "python.exe")
    : path.join(backendDir, ".venv", "bin", "python");
const python = existsSync(venvPython)
  ? venvPython
  : process.platform === "win32"
    ? "python"
    : "python3";

console.log(`types:generate: exporting OpenAPI schema from ${backendDir} with ${python}`);
// Run from the frontend root so the backend's own .env is not loaded into Settings().
const result = spawnSync(python, [path.join(backendDir, exportScript), "--output", output], {
  cwd: frontendRoot,
  stdio: "inherit",
});

if (result.error || result.status !== 0) {
  if (result.error) console.error(`types:generate: could not run ${python}: ${result.error.message}`);
  console.error(
    `types:generate: schema export failed. Install the backend dev dependencies into ${venvPython}.`
  );
  process.exit(result.status || 1);
}
