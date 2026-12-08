import { defineConfig } from "@playwright/test";
import base from "./playwright.evaluation.config";
export default defineConfig({
  ...base,
  testDir: "./tests/demo",
  use: { ...base.use, viewport: { width: 1440, height: 900 }, video: "on" },
});
