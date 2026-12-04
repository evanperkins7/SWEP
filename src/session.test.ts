import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SESSION_KEY,
  emptySession,
  loadSession,
  saveSession,
} from "./session.ts";

function memory() {
  const entries = new Map<string, string>();
  return {
    getItem: (key: string) => entries.get(key) || null,
    setItem: (key: string, value: string) => {
      entries.set(key, value);
    },
  };
}
test("ticket and selected-room references survive a round trip without storing room snapshots", () => {
  const storage = memory();
  const references = {
    activeCode: "ABC234",
    studentCode: "ABC234",
    joined: { code: "ABC234", id: "request-1", studentId: "student-1" },
  };
  assert.equal(saveSession(storage, "demo-table", references), true);
  assert.deepEqual(loadSession(storage, "demo-table"), references);
  assert.equal(storage.getItem("table-rooms-v1"), null);
  assert.equal(storage.getItem(SESSION_KEY)?.includes("question"), false);
});
test("malformed references and another project's state cannot become active tickets", () => {
  const storage = memory();
  storage.setItem(
    SESSION_KEY,
    '{"version":2,"projectId":"demo-table","activeCode":"ABC234","joined":{"code":"ABC234","id":"../other","studentId":"student"}}',
  );
  assert.equal(loadSession(storage, "demo-table").joined, null);
  assert.equal(loadSession(storage, "demo-table").activeCode, "ABC234");
  assert.deepEqual(loadSession(storage, "other-project"), emptySession());
  storage.setItem(SESSION_KEY, "invalid JSON");
  assert.deepEqual(loadSession(storage, "demo-table"), emptySession());
  storage.setItem(SESSION_KEY, "[]");
  assert.deepEqual(loadSession(storage, "demo-table"), emptySession());
});
test("blocked browser storage reports failed persistence without crashing or inventing a queue", () => {
  const blocked = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };
  assert.deepEqual(loadSession(blocked, "demo-table"), emptySession());
  assert.equal(saveSession(blocked, "demo-table", emptySession()), false);
});

test("a host tab switching rooms preserves a student tab's newer ticket", () => {
  const storage = memory();
  saveSession(storage, "demo-table", { activeCode: "ABC234" });
  const ticket = { code: "ABC234", id: "request-1", studentId: "ada" };
  saveSession(storage, "demo-table", { studentCode: "ABC234", joined: ticket });
  saveSession(storage, "demo-table", { activeCode: "XYZ234" });
  assert.deepEqual(loadSession(storage, "demo-table"), {
    activeCode: "XYZ234",
    studentCode: "ABC234",
    joined: ticket,
  });
});
