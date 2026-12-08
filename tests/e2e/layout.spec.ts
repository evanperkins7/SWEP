import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { createRoom } from "./helpers.ts";
import { addWaiters } from "./classroom.ts";

const pageScrolls = (page: Page) =>
  page.evaluate(
    () => document.documentElement.scrollHeight > window.innerHeight + 1,
  );

// Returns pairs of seats whose name tag, character or status line overlap.
const seatCollisions = (page: Page) =>
  page.evaluate(() => {
    const seats = [...document.querySelectorAll(".round-person")];
    const parts = (seat: Element) =>
      [
        ...seat.querySelectorAll(
          ".round-nameplate, .pixel-character, .round-person-status",
        ),
      ].map((part) => part.getBoundingClientRect());
    const overlap = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 1 &&
      b.left < a.right - 1 &&
      a.top < b.bottom - 1 &&
      b.top < a.bottom - 1;
    const collisions: string[] = [];
    seats.forEach((seat, i) =>
      seats.slice(i + 1).forEach((other) => {
        if (parts(seat).some((a) => parts(other).some((b) => overlap(a, b))))
          collisions.push(`${seat.textContent} / ${other.textContent}`);
      }),
    );
    return collisions;
  });

for (const size of [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
])
  test(`dashboard and room view fit ${size.width}x${size.height} without overlaps`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const code = await createRoom(page);
    await addWaiters(code, 1, 9);
    await expect(page.locator(".queue-row")).toHaveCount(9);
    expect(await pageScrolls(page)).toBe(false);
    await expect(page.locator(".queue-list")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Help next", exact: true }),
    ).toBeVisible();
    await page.goto("/#/room");
    await expect(page.locator("button.round-person")).toHaveCount(8);
    expect(await seatCollisions(page)).toEqual([]);
    expect(await pageScrolls(page)).toBe(false);
  });
