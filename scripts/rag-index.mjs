// Fixed Python delegate. No shell, installation, environment loading or alternate executable.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const python = fileURLToPath(
  new URL("../services/knowledge/.venv/bin/python", import.meta.url),
);
const args = process.argv.slice(2);
const databaseModes = [
  "publish",
  "admission-review",
  "admit",
  "reconcile",
  "withdraw",
  "rollback-check",
];
const publishing = args.some((arg, index) =>
  databaseModes.includes(
    arg === "--mode" ? args[index + 1] : arg.replace(/^--mode=/, ""),
  ),
);
const result = spawnSync(
  python,
  ["-I", "-B", "-m", "knowledge.index_cli", ...args],
  {
    cwd: root,
    shell: false,
    stdio: "inherit",
    // Publication uses bounded provider/SQL timeouts and expiring authorization.
    // Do not kill the Python process with a generic preparation deadline mid-COMMIT.
    timeout: publishing ? undefined : 120_000,
    env: { PATH: process.env.PATH ?? "", LANG: "C" },
  },
);
if (result.error || result.status === null) {
  console.error("indexing: installed Python delegate unavailable");
  process.exitCode = 1;
} else {
  process.exitCode = result.status;
}
