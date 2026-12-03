import { expect } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";

export async function connected(page: Page) {
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-connection",
    "connected",
  );
}
export async function createRoom(page: Page, course = "Browser room") {
  await page.goto("/");
  await connected(page);
  await page.getByRole("button", { name: "Create room", exact: true }).click();
  const dialog = page.locator("dialog");
  await dialog.locator("input[name=course]").fill(course);
  await dialog.locator("input[name=title]").fill("Welcome to office hours");
  await dialog
    .getByRole("button", { name: "Create room", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".join-code-card strong")).toHaveText(
    /^[A-Z0-9]{6}$/,
  );
  return (await page.locator(".join-code-card strong").innerText()).trim();
}
export async function studentPage(browser: Browser, code: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:5173/#/student");
  await connected(page);
  await page.getByLabel("Room code", { exact: true }).fill(code);
  await page.getByRole("button", { name: "Find my room", exact: true }).click();
  await expect(page.getByLabel("Your name", { exact: true })).toBeVisible();
  return { page, context };
}
export async function join(page: Page, name: string, topic = "concept") {
  await page.getByLabel("Your name", { exact: true }).fill(name);
  await page.locator("input[name=topic][value=" + topic + "]").check();
  await page
    .getByLabel("Your question", { exact: true })
    .fill("How does " + name + " use this queue?");
  await page.getByRole("button", { name: "Take a seat", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "You’re in the queue.", exact: true }),
  ).toBeVisible();
}
