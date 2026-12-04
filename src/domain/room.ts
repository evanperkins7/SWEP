import type {
  HelpRequest,
  OperationResult,
  QueueCommand,
  RoomDetails,
  RoomRecord,
  Student,
} from "./types.ts";
import { defaultTopics } from "./types.ts";
import { QueueError, identifier, roomCode, roomDetails } from "./validation.ts";

export function createRecord(
  code: string,
  ownerId: string,
  creationId: string,
  details: RoomDetails,
  now: number,
): RoomRecord {
  return {
    code: roomCode(code),
    ownerId: identifier(ownerId),
    creationId: identifier(creationId),
    ...roomDetails(details),
    open: true,
    topics: defaultTopics.map((t) => ({ ...t })),
    createdAt: now,
    sequence: 0,
    revision: 0,
    requests: {},
    operations: {},
  };
}
export function byArrival(a: Student, b: Student): number {
  return (
    (a.sequence ?? a.joinedAt) - (b.sequence ?? b.joinedAt) ||
    a.id.localeCompare(b.id)
  );
}
export function isActive(request: Student): boolean {
  return request.status === "waiting" || request.status === "helping";
}
export function publicQueue(record: RoomRecord) {
  return {
    code: record.code,
    course: record.course,
    title: record.title,
    open: record.open,
    topics: record.topics,
    createdAt: record.createdAt,
    revision: record.revision,
    settingsVersion: record.settingsVersion || 0,
    // Question text and ownership stay private. The public queue carries only display information.
    students: Object.fromEntries(
      Object.values(record.requests || {}).map((request) => {
        const {
          studentId: _studentId,
          question: _question,
          ...display
        } = request;
        void _studentId;
        void _question;
        return [request.id, { ...display, question: "" }];
      }),
    ),
  };
}
export function applyCommand(
  current: RoomRecord,
  actorId: string,
  operationId: string,
  input: QueueCommand,
  now: number,
): { record: RoomRecord; result: OperationResult } {
  identifier(actorId, "identity");
  identifier(operationId, "operation");
  const key = actorId + "~" + operationId;
  const prior = current.operations?.[key];
  if (prior) return { record: current, result: prior };
  const record: RoomRecord = structuredClone(current);
  const requests = (record.requests ||= {});
  const operations = (record.operations ||= {});
  let ids: string[] = [];
  if (
    input.action !== "join" &&
    input.action !== "leave" &&
    actorId !== record.ownerId
  )
    throw new QueueError(
      "permission-denied",
      "Only this room's host can do that.",
    );
  const find = (id: string): HelpRequest => {
    const request = requests[id];
    if (!request)
      throw new QueueError("not-found", "That request no longer exists.");
    return request;
  };
  const waiting = () =>
    Object.values(requests)
      .filter((r) => r.status === "waiting")
      .sort(byArrival);
  switch (input.action) {
    case "join": {
      const existing = Object.values(requests).find(
        (r) => r.studentId === actorId && isActive(r),
      );
      if (existing) {
        ids = [existing.id];
        break;
      }
      if (!record.open)
        throw new QueueError(
          "failed-precondition",
          "This room is closed for new arrivals.",
        );
      if (!record.topics.some((t) => t.id === input.student.topicId))
        throw new QueueError(
          "invalid-argument",
          "Choose an available topic.",
          "topic",
        );
      if (Object.values(requests).filter(isActive).length >= 500)
        throw new QueueError(
          "resource-exhausted",
          "This room has reached its active request limit.",
        );
      if (requests[operationId])
        throw new QueueError(
          "invalid-argument",
          "Please retry with a new operation ID.",
        );
      record.sequence += 1;
      requests[operationId] = {
        ...input.student,
        id: operationId,
        studentId: actorId,
        sequence: record.sequence,
        joinedAt: now,
        status: "waiting",
      };
      ids = [operationId];
      break;
    }
    case "leave": {
      const request = find(input.id);
      if (request.studentId !== actorId)
        throw new QueueError(
          "permission-denied",
          "This is another student's ticket.",
        );
      if (request.status !== "waiting" && request.status !== "left")
        throw new QueueError(
          "failed-precondition",
          "You have already been called. Your request is still being helped.",
        );
      request.status = "left";
      ids = [request.id];
      break;
    }
    case "settings": {
      const version = record.settingsVersion || 0;
      if ((input.expectedVersion || 0) !== version)
        throw new QueueError(
          "failed-precondition",
          "Room settings changed in another tab. Close and reopen settings before saving.",
        );
      const kept = new Set(input.topics.map((t) => t.id));
      if (
        Object.values(requests).some((r) => isActive(r) && !kept.has(r.topicId))
      )
        throw new QueueError(
          "failed-precondition",
          "A removed topic now has active students. Reload the topics and try again.",
          "topics",
        );
      record.settingsVersion = version + 1;
      record.course = input.course;
      record.title = input.title;
      record.topics = input.topics;
      break;
    }
    case "setOpen":
      record.open = input.open;
      break;
    case "callNext":
      ids = waiting()
        .slice(0, 1)
        .map((r) => r.id);
      break;
    case "callTopic":
      if (!record.topics.some((t) => t.id === input.topicId))
        throw new QueueError(
          "invalid-argument",
          "Choose an available topic.",
          "topics",
        );
      ids = waiting()
        .filter((r) => r.topicId === input.topicId)
        .map((r) => r.id);
      break;
    case "call": {
      const request = find(input.id);
      if (request.status !== "waiting")
        throw new QueueError(
          "failed-precondition",
          "That student is no longer waiting.",
        );
      ids = [request.id];
      break;
    }
    case "complete": {
      const request = find(input.id);
      if (request.status !== "helping" && request.status !== "done")
        throw new QueueError(
          "failed-precondition",
          "Call the student before completing their request.",
        );
      request.status = "done";
      ids = [request.id];
      break;
    }
  }
  if (
    input.action === "call" ||
    input.action === "callNext" ||
    input.action === "callTopic"
  )
    for (const id of ids) requests[id].status = "helping";
  record.revision += 1;
  const result = { code: record.code, ids };
  operations[key] = result;
  return { record, result };
}
