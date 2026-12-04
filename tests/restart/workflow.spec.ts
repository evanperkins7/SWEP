import { chromium, expect, test } from "@playwright/test";
import { join as pathJoin } from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { connected, createRoom, join } from "../e2e/helpers.ts";

test("recover browser profiles and verify the imported classroom", async () => {
  const directory = process.env.TABLE_RESTART_DIR;
  if (
    !directory ||
    process.env.FIREBASE_DATABASE_EMULATOR_HOST !== "127.0.0.1:9000"
  )
    throw new Error("Run npm run test:restart against isolated emulators.");
  const launch = (role: string) =>
    chromium.launchPersistentContext(pathJoin(directory, role), {
      baseURL: "http://127.0.0.1:5173",
      channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
      headless: true,
    });
  const codeFile = pathJoin(directory, "room.txt");
  const saving = process.env.TABLE_RESTART_PHASE === "save";
  if (saving) {
    const host = await launch("host"),
      student = await launch("student");
    try {
      const h = host.pages()[0],
        s = student.pages()[0];
      const code = await createRoom(h);
      await s.goto("/#/student");
      await connected(s);
      await s.getByLabel("Room code", { exact: true }).fill(code);
      await s.getByRole("button", { name: "Find my room" }).click();
      await join(s, "Ada");
      await expect(h.locator(".queue-row")).toHaveCount(1);
      writeFileSync(codeFile, code);
    } finally {
      await host.close();
      await student.close();
    }
  }
  const code = readFileSync(codeFile, "utf8");
  const host = await launch("host"),
    student = await launch("student");
  try {
    const h = host.pages()[0],
      s = student.pages()[0];
    await h.goto("/#/instructor");
    await s.goto("/");
    await connected(h);
    await connected(s);
    if (saving) {
      await expect(h.locator(".join-code-card strong")).toHaveText(code);
      await expect(s.locator(".ticket-position strong")).toHaveText("#1");
      await h.getByRole("button", { name: "Help next", exact: true }).click();
      await expect(
        s.getByRole("heading", { name: "Your seat is ready!" }),
      ).toBeVisible();
    } else {
      const exportData = JSON.parse(
        readFileSync(
          pathJoin(
            directory,
            "emulators/database_export/demo-table-default-rtdb.json",
          ),
          "utf8",
        ),
      );
      const response = await fetch(
        "http://127.0.0.1:9000/.json?ns=demo-table-default-rtdb",
        { headers: { Authorization: "Bearer owner" } },
      );
      expect(response.ok).toBe(true);
      // Compare data in memory. Browser credentials and private records stay out of test output.
      const imported = await response.json();
      expect(Object.keys(imported.rooms)).toEqual([code]);
      const { isDeepStrictEqual } = await import("node:util");
      expect(isDeepStrictEqual(imported, exportData)).toBe(true);
      await expect(
        h.getByText(/Your saved room is unavailable to this browser identity/),
      ).toBeVisible();
      await expect(h.locator(".join-code-card strong")).toHaveText("------");
      await expect(
        s.getByText(/This ticket belongs to a different browser identity/),
      ).toBeVisible();
    }
  } finally {
    await host.close();
    await student.close();
  }
});
