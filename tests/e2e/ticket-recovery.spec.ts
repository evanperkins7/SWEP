import { test, expect } from "@playwright/test";
import { connected, createRoom, studentPage, join } from "./helpers.ts";

test("Waiting and Helping tickets restore after refresh and page reopening", async ({
  page,
  browser,
}) => {
  const code = await createRoom(page);
  const student = await studentPage(browser, code);
  try {
    await join(student.page, "Ada");
    await student.page.reload();
    await connected(student.page);
    await expect(
      student.page.getByRole("heading", {
        name: "You’re in the queue.",
        exact: true,
      }),
    ).toBeVisible();
    await expect(student.page.locator(".ticket-position strong")).toHaveText(
      "#1",
    );
    await expect(page.locator(".queue-row")).toHaveCount(1);
    await page.getByRole("button", { name: "Help next", exact: true }).click();
    await expect(
      student.page.getByRole("heading", {
        name: "Your seat is ready!",
        exact: true,
      }),
    ).toBeVisible();
    await student.page.reload();
    await connected(student.page);
    await expect(
      student.page.getByRole("heading", {
        name: "Your seat is ready!",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      student.page.getByRole("button", { name: "Leave queue", exact: true }),
    ).toBeDisabled();
    await student.page.close();
    const reopened = await student.context.newPage();
    await reopened.goto("http://127.0.0.1:5173/#/student");
    await connected(reopened);
    await expect(
      reopened.getByRole("heading", {
        name: "Your seat is ready!",
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Mark as helped", exact: true })
      .click();
    await expect(
      reopened.getByRole("heading", { name: "You’re all set!", exact: true }),
    ).toBeVisible();
  } finally {
    await student.context.close();
  }
});

test("leaving clears the persisted ticket and keeps the student out after reload", async ({
  page,
  browser,
}) => {
  const code = await createRoom(page);
  const student = await studentPage(browser, code);
  try {
    await join(student.page, "Grace");
    await expect
      .poll(() => student.page.evaluate(() => window.scrollY))
      .toBe(0);
    await student.page
      .getByRole("button", { name: "Leave queue", exact: true })
      .click();
    await expect(
      student.page.getByLabel("Room code", { exact: true }),
    ).toBeVisible();
    await expect(
      student.page.getByText(
        "You left the queue. Your request was removed from the active line.",
        { exact: true },
      ),
    ).toBeVisible();
    await student.page.reload();
    await connected(student.page);
    await expect(
      student.page.getByLabel("Room code", { exact: true }),
    ).toBeVisible();
    await expect(page.locator(".queue-row")).toHaveCount(0);
  } finally {
    await student.context.close();
  }
});

test("the selected host room restores when several owned rooms exist", async ({
  page,
}) => {
  const first = await createRoom(page, "First room");
  const second = await createRoom(page, "Second room");
  const course = first.localeCompare(second) > 0 ? "First room" : "Second room";
  const code = course === "First room" ? first : second;
  await page.getByRole("button", { name: course, exact: true }).click();
  await expect(page.locator(".join-code-card strong")).toHaveText(code);
  await page.reload();
  await connected(page);
  await expect(page.locator(".course-label")).toHaveText(course);
  await expect(page.locator(".join-code-card strong")).toHaveText(code);
});

test("an identity-mismatched ticket offers recovery without deleting the active request", async ({
  page,
  browser,
}) => {
  const code = await createRoom(page);
  const student = await studentPage(browser, code);
  try {
    await join(student.page, "Ada");
    await student.page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem("table-session-v2")!);
      saved.joined.studentId = "different-identity";
      localStorage.setItem("table-session-v2", JSON.stringify(saved));
    });
    await student.page.reload();
    await connected(student.page);
    await expect(
      student.page.getByRole("heading", {
        name: "We could not restore this ticket",
        exact: true,
      }),
    ).toBeVisible();
    await expect(student.page.getByRole("alert")).toContainText(
      "different browser identity",
    );
    await student.page
      .getByRole("button", { name: "Back to join", exact: true })
      .click();
    await student.page.getByLabel("Room code", { exact: true }).fill(code);
    await student.page
      .getByRole("button", { name: "Find my room", exact: true })
      .click();
    await join(student.page, "Ada retry");
    await expect(page.locator(".queue-row")).toHaveCount(1);
    await expect(page.locator(".queue-row")).toContainText("Ada");
  } finally {
    await student.context.close();
  }
});

test("malformed saved references cannot crash the entry page or invent a room", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "table-session-v2",
      JSON.stringify({
        version: 2,
        projectId: "demo-table",
        activeCode: "../bad",
        studentCode: "../bad",
        joined: { code: "ABC234", id: "../bad", studentId: "student" },
      }),
    ),
  );
  await page.goto("/#/student");
  await connected(page);
  await expect(page.getByLabel("Room code", { exact: true })).toBeVisible();
});

test("blocked reference storage keeps the page usable and explains recovery limits", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("storage blocked");
    };
  });
  await page.goto("/#/student");
  await connected(page);
  await expect(page.getByLabel("Room code", { exact: true })).toBeVisible();
  await expect(
    page.getByText(
      "Your browser cannot save ticket references. Keep this tab open.",
      { exact: true },
    ),
  ).toBeVisible();
});
