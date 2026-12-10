import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { addWaiters } from "./classroom.ts";
import { AxeBuilder } from "@axe-core/playwright";
import { connected, createRoom, studentPage } from "./helpers.ts";

test("keyboard dialog focus, Escape and labels are usable with a keyboard", async ({
  page,
}) => {
  await page.goto("/");
  await connected(page);
  const trigger = page.getByRole("button", {
    name: "Create room",
    exact: true,
  });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", {
    name: "A new place for questions.",
  });
  await expect(
    dialog.getByRole("textbox", { name: "Course or room name" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    dialog.getByRole("textbox", { name: "A welcome for your students" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("WCAG A and AA scan of the room dialog and student join form", async ({
  page,
  browser,
}, info) => {
  const code = await createRoom(page);
  await page
    .getByRole("button", { name: "Room settings", exact: true })
    .click();
  const student = await studentPage(browser, code);
  try {
    for (const [surface, target, selector] of [
      ["settings", page, "dialog"],
      ["join", student.page, ".student-form-panel"],
    ] as const) {
      const { violations } = await new AxeBuilder({ page: target })
        .include(selector)
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const findings = violations.map((v) => ({
        rule: v.id,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          issue: n.failureSummary,
        })),
      }));
      await info.attach(surface + "-accessibility", {
        body: JSON.stringify(findings, null, 2),
        contentType: "application/json",
      });
      expect.soft(findings, surface).toEqual([]);
    }
  } finally {
    await student.context.close();
  }
});

async function checkContrast(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const { violations } = await new AxeBuilder({ page })
    .withRules(["color-contrast"])
    .analyze();
  expect(
    violations.flatMap((v) => v.nodes.map((n) => [n.target, n.failureSummary])),
  ).toEqual([]);
}

test("dashboard text is readable with empty and active queues", async ({
  page,
}) => {
  const code = await createRoom(page);
  await checkContrast(page);
  await addWaiters(code, 1, 2);
  await expect(page.locator(".queue-row")).toHaveCount(2);
  await page.getByRole("button", { name: "Help next", exact: true }).click();
  await expect(page.locator(".helping-card")).toHaveCount(1);
  await checkContrast(page);
  await page.getByRole("button", { name: "By topic" }).click();
  await checkContrast(page);
});

test("room view text is readable when empty, waiting, helping, and paused", async ({
  page,
}) => {
  const code = await createRoom(page);
  await page.goto("/#/room");
  await expect(page.locator(".round-empty")).toBeVisible();
  await checkContrast(page);
  await addWaiters(code, 1, 2);
  await expect(page.locator(".round-person")).toHaveCount(2);
  await page.locator(".round-person").first().click();
  await checkContrast(page);
  await page.getByRole("button", { name: "Call to help" }).click();
  await expect(page.locator(".round-person.being-helped")).toHaveCount(1);
  await page.getByRole("button", { name: "Pause arrivals" }).click();
  await expect(page.locator(".round-session-status")).toContainText("paused");
  await checkContrast(page);
});

test("keyboard activation copies the displayed room code", async ({
  page,
  context,
}) => {
  const code = await createRoom(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/#/room");
  const copy = page.getByRole("button", { name: "Copy room code " + code });
  await copy.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Room code copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
  const result = await new AxeBuilder({ page })
    .include(".round-code")
    .withRules(["label-content-name-mismatch"])
    .analyze();
  expect(result.violations).toEqual([]);
});
