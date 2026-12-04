import { expect, test } from "@playwright/test";
import { createRoom, connected } from "../e2e/helpers.ts";

test("keyboard entry, ticket restoration and live call on the selected viewport", async ({
  page,
  browser,
}, info) => {
  const host = await browser.newContext({
    baseURL: "http://127.0.0.1:5173",
    viewport: { width: 1280, height: 800 },
    isMobile: false,
    hasTouch: false,
  });
  try {
    const dashboard = await host.newPage();
    const code = await createRoom(dashboard);
    await page.goto("/#/student");
    await connected(page);
    const entry = page.getByLabel("Room code", { exact: true });
    await entry.focus();
    await page.keyboard.type(code);
    await page.keyboard.press("Enter");
    const input = page.getByLabel("Your name", { exact: true });
    await input.focus();
    await page.keyboard.type("A".repeat(60));
    const radio = page.locator("input[name=topic]").first();
    await radio.focus();
    await page.keyboard.press("Space");
    const question = page.getByLabel("Your question");
    await question.focus();
    await page.keyboard.type("Q".repeat(300));
    await page.getByRole("button", { name: "Take a seat" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".ticket-position strong")).toHaveText("#1");
    await page.reload();
    await connected(page);
    await expect(page.locator(".ticket-position strong")).toHaveText("#1");
    await dashboard
      .getByRole("button", { name: "Help next", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Your seat is ready!" }),
    ).toBeVisible();
    const sizes = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(sizes.content).toBeLessThanOrEqual(sizes.width + 1);
    await dashboard.getByRole("button", { name: "Mark as helped" }).click();
    await expect(
      page.getByRole("heading", { name: "You’re all set!" }),
    ).toBeVisible();
    await info.attach("environment", {
      body: JSON.stringify({
        engine: browser.browserType().name(),
        version: browser.version(),
        viewport: page.viewportSize(),
      }),
      contentType: "application/json",
    });
  } finally {
    await host.close();
  }
});
