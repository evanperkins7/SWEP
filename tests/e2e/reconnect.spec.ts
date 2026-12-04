import { test, expect } from "@playwright/test";
import type { WebSocketRoute } from "@playwright/test";
import { connected, createRoom, join, studentPage } from "./helpers.ts";

test("a disconnected student sees a missed call after the database reconnects", async ({
  page,
  browser,
}) => {
  const code = await createRoom(page);
  const student = await studentPage(browser, code);
  let offline = false;
  const sockets = new Set<WebSocketRoute>();
  try {
    await join(student.page, "Ada");
    await student.context.routeWebSocket(
      (url) => url.port === "9000",
      (socket) => {
        if (offline) {
          socket.close();
          return;
        }
        sockets.add(socket);
        socket.connectToServer();
      },
    );
    await student.page.reload();
    await connected(student.page);
    await expect(student.page.locator(".ticket-position strong")).toHaveText(
      "#1",
    );
    expect(sockets.size).toBeGreaterThan(0);
    offline = true;
    for (const socket of sockets) socket.close();
    await expect(student.page.getByText(/Connection lost/)).toBeVisible();
    await page.getByRole("button", { name: "Help next", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Mark as helped", exact: true }),
    ).toBeVisible();
    offline = false;
    await connected(student.page);
    await expect(
      student.page.getByRole("heading", { name: "Your seat is ready!" }),
    ).toBeVisible();
    await expect(
      student.page.getByRole("button", { name: "Leave queue" }),
    ).toBeDisabled();
  } finally {
    await student.context.close();
  }
});

test("losing the first call response cannot call a second waiting student", async ({
  page,
  browser,
}) => {
  const code = await createRoom(page);
  const first = await studentPage(browser, code);
  const second = await studentPage(browser, code);
  try {
    await join(first.page, "Ada");
    await join(second.page, "Bob");
    const ids: string[] = [];
    await page.route("**/queueAction", async (route) => {
      const data = route.request().postDataJSON()?.data;
      if (data?.command?.action !== "callNext") {
        await route.continue();
        return;
      }
      ids.push(data.operationId);
      if (ids.length === 1) {
        const committed = await route.fetch();
        expect(committed.ok()).toBeTruthy();
        await route.abort("failed");
      } else await route.continue();
    });
    await page.getByRole("button", { name: "Help next", exact: true }).click();
    await expect(
      page.getByText("The next waiting student has been called.", {
        exact: true,
      }),
    ).toBeVisible();
    expect(ids).toHaveLength(2);
    expect(ids[0]).toBe(ids[1]);
    await expect(
      first.page.getByRole("heading", { name: "Your seat is ready!" }),
    ).toBeVisible();
    await expect(second.page.locator(".ticket-position strong")).toHaveText(
      "#1",
    );
  } finally {
    await first.context.close();
    await second.context.close();
  }
});
