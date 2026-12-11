import { expect, test } from "@playwright/test";
import { connected, createRoom, join, studentPage } from "./helpers.ts";

test("deleting a room returns the host home and keeps their other room", async ({
  page,
}) => {
  await createRoom(page, "Keep this room");
  await page.getByRole("button", { name: "Create a room" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Course or room name").fill("Delete this room");
  await dialog.getByRole("button", { name: "Create room" }).click();
  await expect(page.locator(".course-label")).toHaveText("Delete this room");

  await page.getByRole("button", { name: "Room settings" }).click();
  page.once("dialog", (confirmation) => confirmation.accept());
  await dialog.getByRole("button", { name: "Delete room" }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome to TAble." }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Create room" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Join a room" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Delete this room" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Keep this room" }).click();
  await expect(page.locator(".course-label")).toHaveText("Keep this room");
});

test("Bob can host Room B while his ticket in Alice's Room A stays live", async ({
  page,
  browser,
}) => {
  const a = await createRoom(page, "Alice's room");
  const context = await browser.newContext({
    baseURL: "http://127.0.0.1:5173",
  });
  try {
    const bob = await context.newPage();
    const b = await createRoom(bob, "Bob's room");
    await bob
      .getByRole("button", { name: "Student view", exact: true })
      .click();
    await bob.getByLabel("Room code", { exact: true }).fill(a);
    await bob.getByRole("button", { name: "Find my room" }).click();
    await join(bob, "Bob");
    await bob.getByRole("link", { name: "My instructor dashboard" }).click();
    await expect(bob.locator(".join-code-card strong")).toHaveText(b);
    await page.getByRole("button", { name: "Help next", exact: true }).click();
    await bob.goBack();
    await expect(
      bob.getByRole("heading", { name: "Your seat is ready!" }),
    ).toBeVisible();
    await bob.reload();
    await expect(
      bob.getByRole("heading", { name: "Your seat is ready!" }),
    ).toBeVisible();
    await bob.goForward();
    await expect(bob.locator(".join-code-card strong")).toHaveText(b);
  } finally {
    await context.close();
  }
});

test("student-only profiles keep their ticket through direct instructor URLs", async ({
  page,
  browser,
}) => {
  const code = await createRoom(page);
  const student = await studentPage(browser, code);
  try {
    await student.page.setViewportSize({ width: 320, height: 700 });
    await student.page.goto("/#/instructor");
    const joinRoom = student.page.getByRole("link", { name: "Join a room" });
    await expect(joinRoom).toBeVisible();
    await expect(student.page.locator(".dashboard")).toHaveCount(0);
    await joinRoom.click();
    await join(student.page, "Linus");
    for (const route of ["/#/instructor", "/#/room"]) {
      await student.page.goto(route);
      await expect(student.page).toHaveURL(/#\/student$/);
      await expect(student.page.locator(".ticket-position strong")).toHaveText(
        "#1",
      );
      await expect(
        student.page.getByRole("link", { name: "My instructor dashboard" }),
      ).toHaveCount(0);
      await expect(
        student.page.getByRole("button", {
          name: /^(Room view|Create room|My room)$/,
        }),
      ).toHaveCount(0);
      expect(
        await student.page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  } finally {
    await student.context.close();
  }
});

test("a first-time host can retry a failed creation from the welcome screen", async ({
  page,
}) => {
  await page.goto("/#/room");
  await connected(page);
  await expect(page.getByRole("link", { name: "Join a room" })).toBeVisible();
  await page.getByRole("button", { name: "Create room" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("input[name=course]").fill("Retry room");
  await dialog.locator("input[name=title]").fill("Welcome");
  await page.route("**/createRoom", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        error: { status: "UNAVAILABLE", message: "Try again" },
      }),
    }),
  );
  await dialog.getByRole("button", { name: "Create room" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(page.locator(".dashboard")).toHaveCount(0);
  await page.unroute("**/createRoom");
  await dialog.getByRole("button", { name: "Create room" }).click();
  await expect(page.locator(".course-label")).toHaveText("Retry room");
});

test("pending and failed identity checks never display host controls", async ({
  page,
}) => {
  let release!: () => void;
  const delay = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/accounts:signUp?*", async (route) => {
    await delay;
    await route.fulfill({
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({
        error: { code: 403, message: "OPERATION_NOT_ALLOWED" },
      }),
    });
  });
  await page.goto("/#/instructor");
  await expect(page.getByText("Opening your office hours…")).toBeVisible();
  await expect(page.getByRole("button", { name: "Create room" })).toHaveCount(
    0,
  );
  release();
  await expect(page.getByText("Room access is unavailable.")).toBeVisible();
  await expect(page.locator(".dashboard")).toHaveCount(0);
  await page.unroute("**/accounts:signUp?*");
  await page.getByRole("button", { name: "Reconnect" }).click();
  await expect(page.getByRole("link", { name: "Join a room" })).toBeVisible();
});
