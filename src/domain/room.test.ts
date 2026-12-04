import { test } from "node:test";
import assert from "node:assert/strict";
import { createRecord, applyCommand, publicQueue, byArrival } from "./room.ts";
import { command, joinDetails, topics } from "./validation.ts";

const empty = () =>
  createRecord(
    "ABC234",
    "host",
    "creation",
    { course: "CS 5213", title: "Office hours" },
    10,
  );
const student = (topicId = "concept") => ({
  name: "Ada",
  question: "How do queues work?",
  topicId,
});
const join = (room = empty(), uid = "student", op = "request", now = 20) =>
  applyCommand(
    room,
    uid,
    op,
    command({ action: "join", student: student() }),
    now,
  ).record;

test("P2 permits Waiting to Helping to Helped, with no recall or leave after call", () => {
  const initial = join();
  assert.throws(
    () =>
      applyCommand(
        initial,
        "host",
        "early",
        { action: "complete", id: "request" },
        30,
      ),
    /Call/,
  );
  const called = applyCommand(
    initial,
    "host",
    "call",
    { action: "callNext" },
    30,
  ).record;
  assert.throws(
    () =>
      applyCommand(
        called,
        "student",
        "leave",
        { action: "leave", id: "request" },
        40,
      ),
    /already been called/,
  );
  const done = applyCommand(
    called,
    "host",
    "done",
    { action: "complete", id: "request" },
    50,
  ).record;
  assert.equal(done.requests?.request.status, "done");
  assert.throws(
    () =>
      applyCommand(
        done,
        "host",
        "recall",
        { action: "call", id: "request" },
        60,
      ),
    /no longer waiting/,
  );
  assert.equal(initial.requests?.request.status, "waiting");
});

test("only a waiting ticket can leave, and the terminal ticket stays out of calls", () => {
  const left = applyCommand(
    join(),
    "student",
    "leave",
    { action: "leave", id: "request" },
    30,
  ).record;
  assert.equal(left.requests?.request.status, "left");
  assert.deepEqual(
    applyCommand(left, "host", "next", { action: "callNext" }, 40).result.ids,
    [],
  );
  assert.throws(
    () =>
      applyCommand(
        left,
        "other",
        "steal",
        { action: "leave", id: "request" },
        40,
      ),
    /another student/,
  );
});

test("active-ticket uniqueness and operation replay survive retries and room closure", () => {
  const initial = join();
  const duplicate = join(initial, "student", "other-op");
  assert.equal(Object.keys(duplicate.requests || {}).length, 1);
  assert.equal(duplicate.sequence, 1);
  const closed = applyCommand(
    initial,
    "host",
    "close",
    { action: "setOpen", open: false },
    30,
  ).record;
  assert.equal(join(closed).sequence, 1);
  assert.throws(() => join(closed, "second", "new"), /closed/);
  const called = applyCommand(
    initial,
    "host",
    "same-call",
    { action: "callNext" },
    40,
  );
  const replay = applyCommand(
    called.record,
    "host",
    "same-call",
    { action: "callNext" },
    50,
  );
  assert.deepEqual(replay, called);
});

test("arrival sequence beats forged clocks, and topic calls include every matching waiter", () => {
  let room = join(empty(), "a", "first", 100000);
  room = join(room, "b", "second", 1);
  room = applyCommand(
    room,
    "c",
    "third",
    command({ action: "join", student: student("debug") }),
    5,
  ).record;
  assert.deepEqual(
    Object.values(room.requests || {})
      .sort(byArrival)
      .map((r) => r.id),
    ["first", "second", "third"],
  );
  const called = applyCommand(
    room,
    "host",
    "group",
    { action: "callTopic", topicId: "concept" },
    40,
  );
  assert.deepEqual(called.result.ids, ["first", "second"]);
  assert.equal(called.record.requests?.third.status, "waiting");
});

test("stale settings cannot remove a newly used topic or overwrite a new request", () => {
  const initial = empty();
  const joined = join(initial);
  const edited = {
    action: "settings" as const,
    course: "Updated",
    title: "Welcome",
    topics: initial.topics.filter((t) => t.id !== "concept"),
  };
  assert.throws(
    () => applyCommand(joined, "host", "edit", edited, 40),
    /active students/,
  );
  const safe = applyCommand(
    joined,
    "host",
    "rename",
    { ...edited, topics: initial.topics },
    50,
  ).record;
  assert.equal(safe.requests?.request.question, "How do queues work?");
  assert.equal(safe.course, "Updated");
});

test("host authority and private questions cannot be gained from public room access", () => {
  const room = join();
  assert.throws(
    () => applyCommand(room, "student", "hack", { action: "callNext" }, 40),
    /Only this room/,
  );
  const projection = publicQueue(room);
  assert.equal(projection.students.request.question, "");
  assert.equal("studentId" in projection.students.request, false);
  assert.equal("ownerId" in projection, false);
});

test("validation rejects unsafe paths, empty questions, duplicate topics, and invalid payloads", () => {
  assert.throws(
    () => joinDetails({ ...student(), question: "  " }),
    /question/,
  );
  assert.throws(
    () => command({ action: "setOpen", open: "yes" }),
    /true or false/,
  );
  assert.throws(
    () => command({ action: "leave", id: "../../room" }),
    /Invalid request/,
  );
  assert.throws(
    () =>
      topics([
        { id: "a", name: "Topic", color: "sage" },
        { id: "b", name: " topic ", color: "peach" },
      ]),
    /unique/,
  );
  assert.throws(() => command(null), /object/);
  assert.throws(
    () => joinDetails({ ...student(), status: "helping" }),
    /assigned by the queue/,
  );
  assert.throws(
    () => joinDetails({ ...student(), name: "A".repeat(61) }),
    /at most 60/,
  );
  assert.equal(joinDetails({ ...student(), name: " Ada " }).name, "Ada");
});
