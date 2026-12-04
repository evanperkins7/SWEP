import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { connected, createRoom, studentPage } from "../e2e/helpers.ts";
import { addWaiters } from "../e2e/classroom.ts";

test("first room creation and first join after emulator startup", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await connected(page);
  await page.getByRole("button", { name: "Create room", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("input[name=course]").fill("Cold start");
  const start = performance.now();
  await dialog
    .getByRole("button", { name: "Create room", exact: true })
    .click();
  await expect(page.locator(".join-code-card strong")).toHaveText(
    /^[A-Z0-9]{6}$/,
  );
  const creation = performance.now() - start;
  const code = (
    await page.locator(".join-code-card strong").innerText()
  ).trim();
  const s = await studentPage(browser, code);
  try {
    await s.page
      .getByLabel("Your name", { exact: true })
      .fill("Cold participant");
    await s.page.locator("input[name=topic]").first().check();
    await s.page.getByLabel("Your question").fill("First question.");
    const take = s.page.getByRole("button", { name: "Take a seat" });
    await take.scrollIntoViewIfNeeded();
    const first = performance.now();
    await take.click();
    await page
      .locator(".queue-row")
      .filter({ hasText: "Cold participant" })
      .waitFor();
    await page.evaluate(
      () =>
        new Promise<void>((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        ),
    );
    mkdirSync("test-results", { recursive: true });
    writeFileSync(
      "test-results/latency-cold.json",
      JSON.stringify(
        {
          commit: execFileSync("git", ["rev-parse", "HEAD"], {
            encoding: "utf8",
          }).trim(),
          date: new Date().toISOString(),
          browser: browser.version(),
          createToHostMs: Number(creation.toFixed(2)),
          joinToHostMs: Number((performance.now() - first).toFixed(2)),
        },
        null,
        2,
      ) + "\n",
    );
  } finally {
    await s.context.close();
  }
});

for (const load of [10, 25, 50])
  test(
    "classroom action to visible update at " + load + " active requests",
    async ({ page, browser }) => {
      const rounds = Number(process.env.TABLE_TIMING_ROUNDS || 30);
      if (!Number.isInteger(rounds) || rounds < 1 || rounds > 100)
        throw new Error("Use 1 through 100 measurement rounds.");
      test.setTimeout(120000 + rounds * 30000);
      const samples: {
        round: number;
        action: string;
        operationId: string;
        milliseconds: number;
      }[] = [];
      const commit = execFileSync("git", ["rev-parse", "HEAD"], {
        encoding: "utf8",
      }).trim();
      const code = await createRoom(page, "Timing " + load);
      await addWaiters(code, 1, load - 1);
      await expect(page.locator(".queue-row")).toHaveCount(load - 1);
      await page.getByRole("button", { name: "By topic", exact: true }).click();
      for (const name of ["Concept check", "Debugging"]) {
        const group = page.locator(".topic-group").filter({ hasText: name });
        await group.getByRole("button", { name: "Help group" }).click();
        await group.waitFor({ state: "hidden" });
      }
      const student = await studentPage(browser, code);
      const actor = student.page;
      const name = "Timing participant";
      const waiting = page
        .locator(".queue-row")
        .filter({ has: page.getByText(name, { exact: true }) });
      let round = 0;
      async function time(
        action: string,
        button: Locator,
        remote: Locator,
        state: "visible" | "hidden" = "visible",
      ) {
        await button.scrollIntoViewIfNeeded();
        await expect(button).toBeEnabled();
        await remote.waitFor({
          state: state === "visible" ? "hidden" : "visible",
        });
        const request = button
          .page()
          .waitForRequest(
            (r) =>
              r.method() === "POST" &&
              new URL(r.url()).pathname.endsWith("/queueAction"),
          );
        const start = performance.now();
        await button.click();
        await remote.waitFor({ state });
        // Include two foreground animation frames so the observed DOM update can paint.
        await remote
          .page()
          .evaluate(
            () =>
              new Promise<void>((done) =>
                requestAnimationFrame(() =>
                  requestAnimationFrame(() => done()),
                ),
              ),
          );
        const milliseconds = Number((performance.now() - start).toFixed(2));
        samples.push({
          round,
          action,
          milliseconds,
          operationId: (await request).postDataJSON().data.operationId,
        });
      }
      async function entry(p: Page) {
        await p.getByLabel("Room code", { exact: true }).fill(code);
        await p.getByRole("button", { name: "Find my room" }).click();
      }
      async function prepare() {
        await actor.getByLabel("Your name", { exact: true }).fill(name);
        await actor.locator("input[name=topic][value=other]").check();
        await actor
          .getByLabel("Your question")
          .fill("What happens to my place?");
      }
      try {
        const take = actor.getByRole("button", { name: "Take a seat" });
        const pause = actor.getByText(
          "This room is paused. Check back in a moment.",
          { exact: true },
        );
        for (round = 0; round <= rounds; round++) {
          await time(
            "pause",
            page.getByRole("button", { name: "Pause queue", exact: true }),
            pause,
          );
          await time(
            "open",
            page.getByRole("button", { name: "Open queue", exact: true }),
            pause,
            "hidden",
          );
          await prepare();
          await time("join-before-leave", take, waiting);
          await time(
            "leave",
            actor.getByRole("button", { name: "Leave queue" }),
            waiting,
            "hidden",
          );
          await entry(actor);
          await prepare();
          await time("join-before-call", take, waiting);
          const group = page
            .locator(".topic-group")
            .filter({ hasText: "Something else" });
          await time(
            "call-topic",
            group.getByRole("button", { name: "Help group" }),
            actor.getByRole("heading", { name: "Your seat is ready!" }),
          );
          await time(
            "complete",
            page
              .locator(".helping-card")
              .filter({ hasText: name })
              .getByRole("button", { name: "Mark as helped" }),
            actor.getByRole("heading", { name: "You’re all set!" }),
          );
          await actor.getByRole("button", { name: "Back to join" }).click();
          await entry(actor);
          await prepare();
          await time("join-before-next", take, waiting);
          await time(
            "call-next",
            page.getByRole("button", { name: "Help next" }),
            actor.getByRole("heading", { name: "Your seat is ready!" }),
          );
          await time(
            "complete-after-next",
            page
              .locator(".helping-card")
              .filter({ hasText: name })
              .getByRole("button", { name: "Mark as helped" }),
            actor.getByRole("heading", { name: "You’re all set!" }),
          );
          await actor.getByRole("button", { name: "Back to join" }).click();
          await entry(actor);
        }
      } finally {
        mkdirSync("test-results", { recursive: true });
        writeFileSync(
          "test-results/latency-" + load + ".json",
          JSON.stringify(
            {
              commit,
              date: new Date().toISOString(),
              browser: browser.version(),
              node: process.version,
              platform: process.platform,
              load,
              rounds,
              samples,
            },
            null,
            2,
          ) + "\n",
        );
        await student.context.close();
      }
      expect(samples).toHaveLength((rounds + 1) * 10);
    },
  );
