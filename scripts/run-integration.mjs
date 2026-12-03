import { mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";

if (
  !process.env.FIREBASE_AUTH_EMULATOR_HOST ||
  !process.env.FIREBASE_DATABASE_EMULATOR_HOST
)
  throw new Error(
    "Use npm run test:integration to start the isolated emulator suite.",
  );
mkdirSync("test-results", { recursive: true });
const result = spawnSync(
  process.execPath,
  [
    "--experimental-strip-types",
    "--test",
    "--test-timeout=60000",
    "--test-reporter=spec",
    "--test-reporter-destination=stdout",
    "--test-reporter=junit",
    "--test-reporter-destination=test-results/integration.xml",
    "tests/integration/**/*.test.ts",
  ],
  { stdio: "inherit", windowsHide: true },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
