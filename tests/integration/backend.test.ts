import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getApp } from "firebase/app";
import { getAuth, signOut } from "firebase/auth";
import { getDatabase, get, ref, set } from "firebase/database";
import { createFirebaseBackend } from "../../src/backend/firebase.ts";
import type { SharedBackend } from "../../src/backend/firebase.ts";
import type { Room } from "../../src/domain/types.ts";
import { readBackendConfig } from "../../src/config.ts";

if (
  !process.env.FIREBASE_AUTH_EMULATOR_HOST ||
  !process.env.FIREBASE_DATABASE_EMULATOR_HOST
)
  throw new Error(
    "Integration tests require the local auth/database/functions emulators. Use npm run test:integration.",
  );

const config = readBackendConfig({});
const clients: SharedBackend[] = [];
const names: string[] = [];
let host: SharedBackend;
let alice: SharedBackend;
let bob: SharedBackend;
const op = () => randomUUID();
const student = (name: string, topicId = "concept") => ({
  name,
  topicId,
  question: "A private question from " + name,
});
async function client() {
  const name = "integration-" + op();
  names.push(name);
  const backend = createFirebaseBackend(config, name);
  clients.push(backend);
  await backend.ready;
  return backend;
}
function roomUntil(
  backend: SharedBackend,
  code: string,
  predicate: (room: Room) => boolean,
  asHost = true,
): Promise<Room> {
  return new Promise((resolve, reject) => {
    let stop = () => {};
    const timer = setTimeout(() => {
      stop();
      reject(new Error("Timed out waiting for room state."));
    }, 10000);
    stop = backend.watchRoom(
      code,
      asHost,
      (room) => {
        if (room && predicate(room)) {
          clearTimeout(timer);
          stop();
          resolve(room);
        }
      },
      (error) => {
        clearTimeout(timer);
        stop();
        reject(error);
      },
    );
  });
}
async function create() {
  return (
    await host.create({ course: "Integration", title: "Office hours" }, op())
  ).code;
}
before(async () => {
  [host, alice, bob] = await Promise.all([client(), client(), client()]);
});
after(async () => {
  await Promise.all(names.map((name) => signOut(getAuth(getApp(name)))));
  await Promise.all(clients.map((backend) => backend.dispose()));
});

test("independent identities share rooms, retain private tickets, and cannot write records directly", async () => {
  const code = await create();
  const joined = await alice.execute(code, op(), {
    action: "join",
    student: student("Alice"),
  });
  const id = joined.ids[0];
  const hostRoom = await roomUntil(
    host,
    code,
    (room) => room.students.length === 1,
  );
  assert.equal(hostRoom.students[0].question, "A private question from Alice");
  assert.equal(typeof hostRoom.students[0].joinedAt, "number");
  assert.equal(hostRoom.students[0].sequence, 1);
  const publicRoom = await bob.lookup(code);
  assert.equal(publicRoom.students[0].question, "");
  const aliceDB = getDatabase(getApp(names[1]));
  const bobDB = getDatabase(getApp(names[2]));
  assert.equal(
    (await get(ref(aliceDB, "rooms/" + code + "/requests/" + id))).val()
      .question,
    "A private question from Alice",
  );
  await assert.rejects(
    get(ref(bobDB, "rooms/" + code + "/requests/" + id)),
    /permission/i,
  );
  await assert.rejects(get(ref(bobDB, "rooms/" + code)), /permission/i);
  await assert.rejects(
    set(ref(aliceDB, "rooms/" + code + "/open"), false),
    /permission/i,
  );
  await assert.rejects(
    alice.execute(code, op(), { action: "callNext" }),
    /host/,
  );
});

test("concurrent joins survive and competing call-next actions claim different requests", async () => {
  const code = await create();
  const joins = await Promise.all([
    alice.execute(code, op(), { action: "join", student: student("Alice") }),
    bob.execute(code, op(), { action: "join", student: student("Bob") }),
  ]);
  const room = await roomUntil(
    host,
    code,
    (room) => room.students.length === 2,
  );
  assert.deepEqual(
    room.students.map((s) => s.sequence),
    [1, 2],
  );
  assert.equal(new Set(joins.flatMap((j) => j.ids)).size, 2);
  const calls = await Promise.all([
    host.execute(code, op(), { action: "callNext" }),
    host.execute(code, op(), { action: "callNext" }),
  ]);
  assert.equal(new Set(calls.flatMap((c) => c.ids)).size, 2);
  await roomUntil(host, code, (room) =>
    room.students.every((s) => s.status === "helping"),
  );
});

test("join and host action retries are idempotent at the real persistence layer", async () => {
  const creation = op();
  const [first, repeat] = await Promise.all([
    host.create({ course: "Retry", title: "Welcome" }, creation),
    host.create({ course: "Retry", title: "Welcome" }, creation),
  ]);
  assert.equal(first.code, repeat.code);
  const code = first.code;
  const id = op();
  const joined = await alice.execute(code, id, {
    action: "join",
    student: student("Alice"),
  });
  await alice.execute(code, id, { action: "join", student: student("Alice") });
  await alice.execute(code, op(), {
    action: "join",
    student: student("Alice"),
  });
  const callId = op();
  const called = await host.execute(code, callId, { action: "callNext" });
  assert.deepEqual(
    await host.execute(code, callId, { action: "callNext" }),
    called,
  );
  assert.deepEqual(called.ids, joined.ids);
  const room = await roomUntil(
    host,
    code,
    (room) => room.students[0]?.status === "helping",
  );
  assert.equal(room.students.length, 1);
  await assert.rejects(
    alice.execute(code, op(), { action: "leave", id: joined.ids[0] }),
    /already been called/,
  );
  await host.execute(code, op(), { action: "complete", id: joined.ids[0] });
  await roomUntil(host, code, (room) => room.students[0]?.status === "done");
});

test("topic edits validate current usage and topic calls claim every matching waiter", async () => {
  const code = await create();
  const before = await host.lookup(code);
  const joined = await alice.execute(code, op(), {
    action: "join",
    student: student("Alice"),
  });
  await bob.execute(code, op(), { action: "join", student: student("Bob") });
  await assert.rejects(
    host.execute(code, op(), {
      action: "settings",
      course: "Changed",
      title: "Welcome",
      topics: before.topics.filter((t) => t.id !== "concept"),
    }),
    /active students/,
  );
  const called = await host.execute(code, op(), {
    action: "callTopic",
    topicId: "concept",
  });
  assert.equal(called.ids.length, 2);
  assert.ok(called.ids.includes(joined.ids[0]));
  await roomUntil(
    host,
    code,
    (room) =>
      room.students.length === 2 &&
      room.students.every((s) => s.status === "helping"),
  );
});

test("closed rooms and missing identity are rejected by the managed controller", async () => {
  const code = await create();
  await host.execute(code, op(), { action: "setOpen", open: false });
  await assert.rejects(
    alice.execute(code, op(), { action: "join", student: student("Alice") }),
    /closed/,
  );
  const response = await fetch(
    "http://127.0.0.1:5001/demo-table/us-central1/queueAction",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: { code, operationId: op(), command: { action: "callNext" } },
      }),
    },
  );
  const body = (await response.json()) as { error: { status: string } };
  assert.equal(body.error.status, "UNAUTHENTICATED");
});

test("a call racing a leave produces exactly one legal outcome", async () => {
  const code = await create();
  const {
    ids: [id],
  } = await alice.execute(code, op(), {
    action: "join",
    student: student("Alice"),
  });
  const [call, leave] = await Promise.all([
    host.execute(code, op(), { action: "callNext" }),
    alice.execute(code, op(), { action: "leave", id }).then(
      () => "left",
      (error: Error) => {
        assert.match(error.message, /already been called/);
        return "helping";
      },
    ),
  ]);
  assert.deepEqual(call.ids, leave === "left" ? [] : [id]);
  const room = await host.lookup(code);
  assert.deepEqual(
    room.students.map((s) => [s.id, s.status]),
    [[id, leave]],
  );
});

test("a group and next claim each ticket once, and completion can be safely replayed", async () => {
  const code = await create();
  const first = await alice.execute(code, op(), {
    action: "join",
    student: student("Alice"),
  });
  const second = await bob.execute(code, op(), {
    action: "join",
    student: student("Bob"),
  });
  const calls = await Promise.all([
    host.execute(code, op(), { action: "callTopic", topicId: "concept" }),
    host.execute(code, op(), { action: "callNext" }),
  ]);
  assert.deepEqual(
    calls.flatMap((result) => result.ids).sort(),
    [...first.ids, ...second.ids].sort(),
  );
  const empty = op();
  assert.deepEqual(
    (await host.execute(code, empty, { action: "callNext" })).ids,
    [],
  );
  const completion = { action: "complete" as const, id: first.ids[0] };
  const completed = await Promise.all([
    host.execute(code, op(), completion),
    host.execute(code, op(), completion),
  ]);
  for (const result of completed) assert.deepEqual(result.ids, first.ids);
  await assert.rejects(
    host.execute(code, op(), { action: "call", id: first.ids[0] }),
    /no longer waiting/,
  );
  const later = await alice.execute(code, op(), {
    action: "join",
    student: student("Alice returns"),
  });
  assert.deepEqual(
    (await host.execute(code, empty, { action: "callNext" })).ids,
    [],
  );
  assert.deepEqual(
    (await host.execute(code, op(), { action: "callNext" })).ids,
    later.ids,
  );
});
