import { expect, test } from "@playwright/test";
import { createRoom, join, studentPage } from "./helpers.ts";
test("host calls a filtered topic group while another student stays waiting", async ({
  page,
  browser,
}) => {
  const code = await createRoom(page);
  const members = [];
  try {
    for (const [name, topic] of [
      ["Ada", "concept"],
      ["Grace", "debug"],
      ["Lin", "concept"],
    ]) {
      const student = await studentPage(browser, code);
      members.push(student);
      await join(student.page, name, topic);
    }
    await page.getByRole("button", { name: "By topic" }).click();
    await page.getByLabel("Search the queue").fill("Ada");
    await page.getByRole("button", { name: "Help group" }).click();
    for (const index of [0, 2])
      await expect(
        members[index].page.getByRole("heading", {
          name: "Your seat is ready!",
        }),
      ).toBeVisible();
    await expect(members[1].page.locator(".ticket-position strong")).toHaveText(
      "#1",
    );
    await page.goto("/#/room");
    await page.getByRole("button", { name: "Lin, getting help" }).click();
    await page.getByRole("button", { name: "Mark as helped" }).click();
    await expect(
      members[2].page.getByRole("heading", { name: "You’re all set!" }),
    ).toBeVisible();
    await page.goBack();
    await expect(page.locator(".helping-card")).toHaveCount(1);
    await page.goForward();
    await expect(page.locator(".round-person")).toHaveCount(2);
  } finally {
    await Promise.all(members.map((m) => m.context.close()));
  }
});

test("the host can call the next arrival while another student is being helped", async ({
  page,
  browser,
}) => {
  const code = await createRoom(page);
  const a = await studentPage(browser, code);
  const b = await studentPage(browser, code);
  try {
    await join(a.page, "Ada");
    await join(b.page, "Bob");
    const next = page.getByRole("button", { name: "Help next", exact: true });
    await next.click();
    await expect(
      a.page.getByRole("heading", { name: "Your seat is ready!" }),
    ).toBeVisible();
    await next.click();
    await expect(
      b.page.getByRole("heading", { name: "Your seat is ready!" }),
    ).toBeVisible();
    await expect(page.locator(".helping-card")).toHaveCount(2);
  } finally {
    await a.context.close();
    await b.context.close();
  }
});
