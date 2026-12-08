import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { createRoom, studentPage, join } from "../e2e/helpers.ts";
import type { Page } from "@playwright/test";

async function rejoin(page: Page, code: string) {
  await page.getByLabel("Room code", { exact: true }).fill(code);
  await page.getByRole("button", { name: "Find my room" }).click();
  await join(page, "Ada");
}

test("demonstrate the seven office-hours use cases with independent students", async ({
  page,
  browser,
}) => {
  const dir = "test-results/demo";
  mkdirSync(dir, { recursive: true });
  const code = await createRoom(page, "CS 5213 office hours");
  await page
    .getByRole("button", { name: "Room settings", exact: true })
    .click();
  const settings = page.locator("dialog");
  await settings.getByLabel("New topic name").fill("Queue theory");
  await settings.getByRole("button", { name: "Add", exact: true }).click();
  await settings.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator(".topic-summary")).toContainText("Queue theory");
  const ada = await studentPage(browser, code),
    grace = await studentPage(browser, code);
  try {
    await join(ada.page, "Ada");
    await join(grace.page, "Grace");
    await ada.page.reload();
    await expect(ada.page.locator(".ticket-position strong")).toHaveText("#1");
    await ada.page
      .locator(".student-form-panel")
      .screenshot({ path: dir + "/ticket.png" });
    await expect(page.locator(".queue-row")).toHaveCount(2);
    await page.locator(".queue-panel").screenshot({ path: dir + "/queue.png" });
    await page.goto("/#/room");
    await expect(page.locator(".round-person")).toHaveCount(2);
    await page
      .locator(".round-scene")
      .screenshot({ path: dir + "/round-table.png" });
    await page.goto("/#/instructor");
    await page.getByRole("button", { name: "By topic" }).click();
    await page.getByRole("button", { name: "Help group" }).click();
    await expect(
      ada.page.getByRole("heading", { name: "Your seat is ready!" }),
    ).toBeVisible();
    await expect(
      grace.page.getByRole("heading", { name: "Your seat is ready!" }),
    ).toBeVisible();
    await page
      .locator(".helping-card")
      .filter({ hasText: "Ada" })
      .getByRole("button", { name: "Mark as helped" })
      .click();
    await expect(
      ada.page.getByRole("heading", { name: "You’re all set!" }),
    ).toBeVisible();
    await ada.page.getByRole("button", { name: "Back to join" }).click();
    await rejoin(ada.page, code);
    await ada.page.getByRole("button", { name: "Leave queue" }).click();
    await expect(ada.page.getByText(/You left the queue/)).toBeVisible();
    await rejoin(ada.page, code);
    await page.getByRole("button", { name: "Help next", exact: true }).click();
    await expect(
      ada.page.getByRole("heading", { name: "Your seat is ready!" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Pause queue", exact: true })
      .click();
    await expect(
      page.getByText("Room is paused for new arrivals", { exact: true }),
    ).toBeVisible();
    const recording = page.video();
    await page.close();
    if (recording) await recording.saveAs(dir + "/host-walkthrough.webm");
  } finally {
    await ada.context.close();
    await grace.context.close();
  }
});
