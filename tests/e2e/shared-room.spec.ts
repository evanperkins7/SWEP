import { test, expect } from "@playwright/test";
import { createRoom, studentPage, join } from "./helpers.ts";

test("host creates a shared room, edits topics, and controls arrivals", async ({
  page,
}) => {
  await createRoom(page);
  await page
    .getByRole("button", { name: "Room settings", exact: true })
    .click();
  const dialog = page.locator("dialog");
  await dialog.locator("input[name=course]").fill("Updated course");
  await dialog
    .getByLabel("New topic name", { exact: true })
    .fill("Queue theory");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Save changes", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".course-label")).toHaveText("Updated course");
  await expect(page.locator(".topic-summary")).toContainText("Queue theory");
  await page.getByRole("button", { name: "Pause queue", exact: true }).click();
  await expect(
    page.getByText("Room is paused for new arrivals", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open queue", exact: true }).click();
  await expect(
    page.getByText("Room is open for students", { exact: true }),
  ).toBeVisible();
});

test("independent student and host complete the live help lifecycle", async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const code = await createRoom(page);
  const student = await studentPage(browser, code);
  student.page.on("pageerror", (error) => errors.push(error.message));
  try {
    await join(student.page, "Ada");
    await expect(page.locator(".queue-row")).toContainText("Ada");
    await page.screenshot({
      path: "test-results/shared-dashboard.png",
      fullPage: true,
    });
    await student.page.screenshot({
      path: "test-results/shared-ticket.png",
      fullPage: true,
    });
    await page.getByRole("button", { name: "Help next", exact: true }).click();
    await expect(
      student.page.getByRole("heading", {
        name: "Your seat is ready!",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      student.page.getByRole("button", { name: "Leave queue", exact: true }),
    ).toBeDisabled();
    await page
      .getByRole("button", { name: "Mark as helped", exact: true })
      .click();
    await expect(
      student.page.getByRole("heading", {
        name: "You’re all set!",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.locator(".queue-row")).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    await student.context.close();
  }
});

test("saving a stale topic removal preserves the newly joined student's topic", async ({
  page,
  browser,
}) => {
  const code = await createRoom(page);
  await page
    .getByRole("button", { name: "Room settings", exact: true })
    .click();
  const dialog = page.locator("dialog");
  await dialog
    .getByRole("button", { name: "Remove Concept check", exact: true })
    .click();
  const student = await studentPage(browser, code);
  try {
    await join(student.page, "Grace");
    await dialog
      .getByRole("button", { name: "Save changes", exact: true })
      .click();
    await expect(dialog.getByRole("alert")).toContainText("active students");
    await expect(dialog).toBeVisible();
    await dialog
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();
    await expect(page.locator(".queue-row")).toContainText("Grace");
    await expect(page.locator(".queue-row")).toContainText("Concept check");
    await expect(
      student.page.getByRole("heading", {
        name: "You’re in the queue.",
        exact: true,
      }),
    ).toBeVisible();
  } finally {
    await student.context.close();
  }
});

test("closed arrivals disable joining and reopen live for another browser", async ({
  page,
  browser,
}) => {
  const code = await createRoom(page);
  await page.getByRole("button", { name: "Pause queue", exact: true }).click();
  await expect(
    page.getByText("Room is paused for new arrivals", { exact: true }),
  ).toBeVisible();
  const student = await studentPage(browser, code);
  try {
    await expect(
      student.page.getByRole("button", { name: "Take a seat", exact: true }),
    ).toBeDisabled();
    await page.getByRole("button", { name: "Open queue", exact: true }).click();
    await expect(
      student.page.getByRole("button", { name: "Take a seat", exact: true }),
    ).toBeEnabled();
    await join(student.page, "Linus");
    await expect(page.locator(".queue-row")).toContainText("Linus");
  } finally {
    await student.context.close();
  }
});

test("stale settings in another host tab cannot erase a saved topic", async ({
  page,
  context,
}) => {
  const code = await createRoom(page);
  const other = await context.newPage();
  await other.goto("/#/instructor");
  await expect(other.locator(".join-code-card strong")).toHaveText(code);
  for (const tab of [page, other])
    await tab
      .getByRole("button", { name: "Room settings", exact: true })
      .click();
  await page.getByLabel("New topic name").fill("Saved topic");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.locator("dialog")).not.toBeVisible();
  await other.locator("dialog [name=title]").fill("Another welcome");
  await other.getByRole("button", { name: "Save changes" }).click();
  await expect(other.locator("dialog [role=alert]")).toContainText(
    "changed in another tab",
  );
  await expect(page.locator(".topic-summary")).toContainText("Saved topic");
});
