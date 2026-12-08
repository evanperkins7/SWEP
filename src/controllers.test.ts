import { test } from "node:test";
import assert from "node:assert/strict";
import { createControllers } from "./controllers.ts";
import type { CommandGateway } from "./controllers.ts";
import { applyCommand, createRecord } from "./domain/room.ts";

test("controllers normalize codes and run a complete lifecycle through the command seam", async () => {
  let actor = "student";
  let room = createRecord(
    "ABC234",
    "host",
    "creation",
    { course: "Class", title: "Welcome" },
    1,
  );
  let next = 0;
  const gateway: CommandGateway = {
    async create() {
      return { code: "ABC234" };
    },
    async execute(code, operation, input) {
      assert.equal(code, "ABC234");
      const applied = applyCommand(room, actor, operation, input, 10);
      room = applied.record;
      return applied.result;
    },
  };
  const controller = createControllers(gateway, () => "op-" + ++next);
  const joined = await controller.queue.join(" abc234 ", {
    name: "Ada",
    question: "Why FIFO?",
    topicId: "concept",
  });
  actor = "host";
  const called = await controller.queue.callNext("ABC234");
  assert.deepEqual(called.ids, joined.ids);
  await controller.queue.complete("ABC234", called.ids[0]);
  assert.equal(room.requests?.[called.ids[0]].status, "done");
});

test("invalid commands never cross the controller gateway", () => {
  let invocations = 0;
  const gateway: CommandGateway = {
    async create() {
      invocations++;
      return { code: "ABC234" };
    },
    async execute() {
      invocations++;
      return { code: "ABC234", ids: [] };
    },
  };
  const controller = createControllers(gateway);
  assert.throws(
    () =>
      controller.queue.join("ABC234", {
        name: "  ",
        question: "Question",
        topicId: "concept",
      }),
    /name/,
  );
  assert.throws(
    () => controller.rooms.create({ course: "Class", title: "  " }),
    /welcome/,
  );
  assert.equal(invocations, 0);
});
