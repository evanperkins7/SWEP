import { expect, test } from "@playwright/test";
import { connected, createRoom, studentPage } from "./helpers.ts";

test("invalid room, code and ticket fields expose nearby errors and focus the first problem", async ({
  page,
  browser,
}) => {
  const code = await createRoom(page);
  await page.getByRole("button", { name: "Create room", exact: true }).click();
  const dialog = page.locator("dialog");
  const course = dialog.locator("[name=course]");
  const title = dialog.locator("[name=title]");
  await course.fill("   ");
  await title.fill("");
  await dialog
    .getByRole("button", { name: "Create room", exact: true })
    .click();
  await expect(course).toBeFocused();
  await expect(course).toHaveAccessibleDescription("Please enter room name.");
  await expect(title).toHaveAccessibleDescription(
    "Please enter welcome message.",
  );
  await page.keyboard.press("Escape");
  await page.goto("/#/student");
  await connected(page);
  const entry = page.getByLabel("Room code", { exact: true });
  await entry.fill("xx");
  await page.getByRole("button", { name: "Find my room" }).click();
  await expect(entry).toHaveAccessibleDescription(
    "Enter a six-character room code.",
  );
  await entry.fill(" " + code.toLowerCase() + " ");
  await page.getByRole("button", { name: "Find my room" }).click();
  await expect(page.getByLabel("Your name", { exact: true })).toBeVisible();
  const student = await studentPage(browser, code);
  try {
    await student.page.getByLabel("Your name", { exact: true }).fill("  ");
    await student.page.getByRole("button", { name: "Take a seat" }).click();
    await expect(
      student.page.getByLabel("Your name", { exact: true }),
    ).toHaveAccessibleDescription("Please enter name.");
    await expect(
      student.page.locator("[name=topic]").first(),
    ).toHaveAccessibleDescription("Choose a help topic.");
    await expect(
      student.page.getByLabel("Your question"),
    ).toHaveAccessibleDescription("Please enter question.");
    await student.page.getByLabel("Your name", { exact: true }).fill("Ada");
    await expect(
      student.page.getByLabel("Your name", { exact: true }),
    ).not.toHaveAttribute("aria-invalid", "true");
  } finally {
    await student.context.close();
  }
});
