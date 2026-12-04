import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
const engines = ["chromium", "firefox", "webkit"] as const;
export default defineConfig({
  ...base,
  use: { ...base.use, channel: undefined },
  testDir: "./tests/compat",
  projects: engines.flatMap((browserName) =>
    ["desktop", "phone"].map((size) => ({
      name: browserName + "-" + size,
      use: {
        browserName,
        channel:
          browserName === "chromium"
            ? process.env.PLAYWRIGHT_CHANNEL
            : undefined,
        viewport:
          size === "phone"
            ? { width: 390, height: 844 }
            : { width: 1280, height: 800 },
        hasTouch: size === "phone",
        isMobile: size === "phone" && browserName !== "firefox",
      },
    })),
  ),
});
