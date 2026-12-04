import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";
const directory = mkdtempSync(join(tmpdir(), "table-restart-"));
const snapshot = join(directory, "emulators");
for (const phase of ["save", "restore"]) {
  const args = [
    resolve("node_modules/firebase-tools/lib/bin/firebase.js"),
    "emulators:exec",
    "--project",
    "demo-table",
    "--only",
    "auth,database,functions",
    phase === "save" ? "--export-on-exit" : "--import",
    snapshot,
    "npm run test:restart:browser",
  ];
  const result = spawnSync(process.execPath, args, {
    stdio: "inherit",
    windowsHide: true,
    env: {
      ...process.env,
      TABLE_RESTART_PHASE: phase,
      TABLE_RESTART_DIR: directory,
    },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
    break;
  }
}
// This directory was created exclusively for this run and contains test profiles.
rmSync(directory, {
  recursive: true,
  force: true,
  maxRetries: 5,
  retryDelay: 250,
});
