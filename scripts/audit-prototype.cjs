// Baseline diagnostic for the local-only prototype, not a release acceptance suite.
// True on a defect-named field means the defect reproduced.
// Requires Playwright and installed Chrome; does not install dependencies.
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
(async () => {
  fs.mkdirSync("tmp", { recursive: true });
  const server = spawn(
    process.execPath,
    [
      "node_modules/vite/bin/vite.js",
      "--host",
      "127.0.0.1",
      "--port",
      "5174",
      "--strictPort",
    ],
    { stdio: "ignore", windowsHide: true },
  );
  let browser;
  try {
    let serverError;
    server.on("error", (error) => {
      serverError = error;
    });
    let ready = false;
    for (let attempt = 0; attempt < 50; attempt++) {
      if (serverError) throw serverError;
      if (server.exitCode !== null)
        throw new Error(
          "Audit Vite server exited; check whether port 5174 is occupied.",
        );
      try {
        if (
          (
            await fetch("http://127.0.0.1:5174", {
              signal: AbortSignal.timeout(1000),
            })
          ).ok
        ) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    if (!ready)
      throw new Error("Audit Vite server did not become ready on port 5174.");
    browser = await chromium.launch({ headless: true, channel: "chrome" });
    const context = await browser.newContext();
    const host = await context.newPage();
    const errors = [];
    host.on("pageerror", (e) => errors.push(e.message));
    await host.goto("http://127.0.0.1:5174");
    await host
      .getByRole("button", { name: "Create room", exact: true })
      .click();
    await host.locator("dialog input[name=course]").fill("Audit room");
    await host.locator("dialog input[name=title]").fill("Audit welcome");
    await host
      .locator("dialog")
      .getByRole("button", { name: "Create room", exact: true })
      .click();
    const code = await host.evaluate(
      () =>
        JSON.parse(localStorage.getItem("table-rooms-v1")).find(
          (r) => r.course === "Audit room",
        ).code,
    );
    const student = await context.newPage();
    await student.goto("http://127.0.0.1:5174/#/student");
    await student.getByLabel("Room code", { exact: true }).fill(code);
    await student
      .locator("form button[type=submit], form button.button.primary")
      .click();
    await student
      .getByLabel("Your name", { exact: true })
      .fill("Audit Student");
    await student.locator("input[name=topic]").first().check();
    await student.getByRole("button", { name: "Take a seat" }).click();
    await student
      .getByRole("heading", { name: "You’re in the queue.", exact: true })
      .waitFor();
    await host.getByRole("button", { name: "Help", exact: true }).click();
    await student
      .getByRole("heading", { name: "Your seat is ready!", exact: true })
      .waitFor();
    const helpingLeaveAllowed = await student
      .getByRole("button", { name: "Leave queue", exact: true })
      .isVisible();
    await host
      .getByRole("button", { name: "Mark as helped", exact: true })
      .click();
    await student
      .getByRole("heading", { name: "You’re all set!", exact: true })
      .waitFor();
    await student.reload();
    const refreshLostTicket = await student
      .getByLabel("Room code", { exact: true })
      .isVisible();
    const independent = await browser.newContext();
    const other = await independent.newPage();
    await other.goto("http://127.0.0.1:5174/#/student");
    await other.getByLabel("Room code", { exact: true }).fill(code);
    await other
      .locator("form button[type=submit], form button.button.primary")
      .click();
    await other.getByRole("alert").waitFor();
    const separateBrowserCannotJoin = (
      await other.getByRole("alert").innerText()
    ).includes("couldn’t find");
    await host
      .getByRole("button", { name: "Room settings", exact: true })
      .click();
    await host
      .locator("dialog")
      .getByRole("button", { name: "Remove Concept check", exact: true })
      .click();
    const stored = await host.evaluate(() =>
      JSON.parse(localStorage.getItem("table-rooms-v1")).find(
        (r) => r.course === "Audit room",
      ),
    );
    const secondStudent = await context.newPage();
    await secondStudent.goto("http://127.0.0.1:5174/#/student");
    await secondStudent.getByLabel("Room code", { exact: true }).fill(code);
    await secondStudent
      .locator("form button[type=submit], form button.button.primary")
      .click();
    await secondStudent
      .getByLabel("Your name", { exact: true })
      .fill("During settings");
    await secondStudent.locator("input[name=topic]").first().check();
    await secondStudent.getByRole("button", { name: "Take a seat" }).click();
    await host.waitForFunction(() =>
      JSON.parse(localStorage.getItem("table-rooms-v1")).some((r) =>
        r.students.some((s) => s.name === "During settings"),
      ),
    );
    await host
      .locator("dialog")
      .getByRole("button", { name: "Save changes", exact: true })
      .click();
    const settingsDiscardedJoin = await host.evaluate(
      () =>
        !JSON.parse(localStorage.getItem("table-rooms-v1")).some((r) =>
          r.students.some((s) => s.name === "During settings"),
        ),
    );
    const settingsOrphanedTopic = await host.evaluate(() =>
      JSON.parse(localStorage.getItem("table-rooms-v1")).some((r) =>
        r.students.some(
          (s) =>
            s.name === "During settings" &&
            !r.topics.some((t) => t.id === s.topicId),
        ),
      ),
    );
    await host.getByRole("button", { name: "Help", exact: true }).click();
    await secondStudent
      .getByRole("heading", { name: "Your seat is ready!", exact: true })
      .waitFor();
    await secondStudent
      .getByRole("button", { name: "Leave queue", exact: true })
      .click();
    const helpingStudentRemoved = await host.evaluate(
      () =>
        !JSON.parse(localStorage.getItem("table-rooms-v1")).some((r) =>
          r.students.some((s) => s.name === "During settings"),
        ),
    );
    await host.screenshot({
      path: "tmp/project-audit-host.png",
      fullPage: true,
    });
    const results = {
      sameBrowserLifecycle: "PASS",
      helpingLeaveAllowed,
      helpingStudentRemoved,
      refreshLostTicket,
      separateBrowserCannotJoin,
      settingsDiscardedJoin,
      settingsOrphanedTopic,
      browserErrors: errors,
      code,
      studentsBeforeSettings: stored.students.length,
      browserVersion: browser.version(),
    };
    fs.writeFileSync(
      "tmp/project-audit-results.json",
      JSON.stringify(results, null, 2),
    );
    console.log(JSON.stringify(results, null, 2));
    assert.equal(errors.length, 0);
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
