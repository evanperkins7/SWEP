import { test, expect } from "@playwright/test";
import { createRoom, studentPage, join } from "./helpers.ts";

test("a host confirms deletion and students are released", async ({
  page,
  browser,
}) => {
  const kept = await createRoom(page, "Kept room");
  const code = await createRoom(page, "Doomed room");
  const waiting = await studentPage(browser, code);
  const browsing = await studentPage(browser, code);
  try {
    await join(waiting.page, "Ada");
    await page.getByRole("button", { name: "Room settings" }).click();
    const dialog = page.locator("dialog");
    await dialog.getByRole("button", { name: "Delete room" }).click();
    await dialog.getByRole("button", { name: "Keep room" }).click();
    await dialog.getByRole("button", { name: "Delete room" }).click();
    await expect(dialog).toContainText("Students still in the queue: 1");
    await dialog.getByRole("button", { name: "Delete permanently" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.locator(".join-code-card strong")).toHaveText(kept);
    await expect(page.locator(".room-list button")).toHaveCount(1);
    await expect(page.locator(".connection-banner")).toHaveCount(0);
    await expect(waiting.page.getByRole("alert")).toContainText(
      "This ticket no longer exists",
    );
    await expect(browsing.page.getByRole("alert")).toContainText(
      "That room is no longer available",
    );
    await page.reload();
    await expect(page.locator(".join-code-card strong")).toHaveText(kept);

    // Deleting the last room returns the host to the welcome screen.
    await page.getByRole("button", { name: "Room settings" }).click();
    await dialog.getByRole("button", { name: "Delete room" }).click();
    await dialog.getByRole("button", { name: "Delete permanently" }).click();
    await expect(
      page.getByRole("heading", { name: "Welcome to TAble." }),
    ).toBeVisible();
    await expect(page.locator(".connection-banner")).toHaveCount(0);
  } finally {
    await waiting.context.close();
    await browsing.context.close();
  }
});
