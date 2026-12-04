import { expect, test } from "@playwright/test";
import { createRoom } from "./helpers.ts";
import { addWaiters } from "./classroom.ts";
test("both table views preserve counts and selection at classroom page boundaries", async ({
  page,
}) => {
  test.setTimeout(120000);
  const code = await createRoom(page);
  let count = 0;
  for (const target of [0, 1, 8, 9, 16, 50]) {
    await addWaiters(code, count + 1, target);
    count = target;
    await expect(page.locator(".queue-row")).toHaveCount(count);
    await expect(page.locator("button.table-seat")).toHaveCount(
      Math.min(8, count),
    );
    const pages = Math.ceil(count / 8);
    const common = page.getByRole("navigation", { name: "Waiting tables" });
    if (pages > 1) {
      for (let n = 1; n < pages; n++)
        await common.getByRole("button", { name: "Next" }).click();
      await expect(page.locator("button.table-seat")).toHaveCount(
        count - (pages - 1) * 8,
      );
    }
    await page.goto("/#/room");
    await expect(page.locator("button.round-person")).toHaveCount(
      Math.min(8, count),
    );
    if (pages > 1) {
      const nav = page.getByRole("navigation", { name: "Round table pages" });
      for (let n = 1; n < pages; n++)
        await nav.getByRole("button", { name: "Next table" }).click();
      await expect(page.locator("button.round-person")).toHaveCount(
        count - (pages - 1) * 8,
      );
      await page.locator("button.round-person").last().click();
      await expect(
        page
          .getByRole("complementary", { name: "Student question" })
          .getByRole("heading"),
      ).toBeVisible();
    }
    await page.goto("/#/instructor");
  }
  const lastRow = page.locator(".queue-row").last();
  const name = await lastRow.locator(".student-info strong").innerText();
  await page.getByLabel("Search the queue").fill(name);
  await expect(page.locator(".queue-row")).toHaveCount(1);
  await expect(page.locator(".queue-row .position")).toHaveText("50");
});
