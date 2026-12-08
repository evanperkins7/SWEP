import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultAvatar, normalizeAvatar } from "./avatar.ts";
import { applyCommand, createRecord } from "./domain/room.ts";
import { command } from "./domain/validation.ts";
import type { RoomRecord, QueueCommand } from "./domain/types.ts";
import { formatWait, waitingStudents } from "./queue.ts";

const empty = () =>
  createRecord(
    "ABC234",
    "host",
    "created",
    { course: "Office hours", title: "Welcome" },
    1,
  );
const apply = (
  room: RoomRecord,
  actor: string,
  id: string,
  input: QueueCommand,
) => applyCommand(room, actor, id, input, 10).record;
function join(
  room: RoomRecord,
  id: string,
  topicId = "concept",
  avatar = defaultAvatar,
) {
  return apply(
    room,
    id,
    id,
    command({
      action: "join",
      student: { name: id, question: "A question", topicId, avatar },
    }),
  );
}
const view = (room: RoomRecord) => ({
  ...room,
  students: Object.values(room.requests || {}),
});

test("custom characters survive persistence and completion through the shared domain", () => {
  const avatar = {
    ...defaultAvatar,
    hairStyle: "bun" as const,
    eyeColor: "#53819a" as const,
    outfit: "overalls" as const,
  };
  const restored: RoomRecord = JSON.parse(
    JSON.stringify(join(empty(), "ada", "concept", avatar)),
  );
  const called = apply(restored, "host", "call", { action: "callNext" });
  const finished = apply(called, "host", "finish", {
    action: "complete",
    id: "ada",
  });
  assert.deepEqual(finished.requests?.ada.avatar, avatar);
  assert.deepEqual(waitingStudents(view(finished)), []);
});
test("legacy and incomplete characters receive valid defaults", () => {
  assert.deepEqual(normalizeAvatar(), defaultAvatar);
  assert.deepEqual(normalizeAvatar({ hairStyle: "long" }), {
    ...defaultAvatar,
    hairStyle: "long",
  });
  assert.equal(
    normalizeAvatar(JSON.parse('{"hairStyle":"unknown"}')).hairStyle,
    defaultAvatar.hairStyle,
  );
});
test("the visible waiting list preserves the server order after a group call", () => {
  const room = join(join(join(empty(), "a", "debug"), "b"), "c", "debug");
  const group = apply(room, "host", "group", {
    action: "callTopic",
    topicId: "debug",
  });
  assert.deepEqual(
    waitingStudents(view(group)).map((s) => s.id),
    ["b"],
  );
  assert.equal(room.requests?.a.status, "waiting");
});
test("paused rooms and absent topics refuse a new request", () => {
  const room = empty();
  assert.throws(() => join({ ...room, open: false }, "x"), /closed/);
  assert.throws(() => join(room, "x", "missing"), /available topic/);
});
test("a waiting student must be called before completion and cannot be recalled afterward", () => {
  const room = join(empty(), "a");
  assert.throws(
    () => apply(room, "host", "early", { action: "complete", id: "a" }),
    /Call the student/,
  );
  const finished = apply(
    apply(room, "host", "call", { action: "callNext" }),
    "host",
    "finish",
    { action: "complete", id: "a" },
  );
  assert.throws(
    () => apply(finished, "host", "again", { action: "call", id: "a" }),
    /no longer waiting/,
  );
});

test("wait labels stay short for long-running rooms", () => {
  const minute = 60000;
  assert.equal(formatWait(1000, 0), "0 min");
  assert.equal(formatWait(0, 59 * minute), "59 min");
  assert.equal(formatWait(0, 60 * minute), "1 h");
  assert.equal(formatWait(0, 125 * minute), "2 h 5 min");
  assert.equal(formatWait(0, 50381 * minute), "34 d");
});
