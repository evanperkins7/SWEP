import { normalizeAvatar } from "../avatar.ts";
import type { Avatar } from "../avatar.ts";
import type { JoinDetails, QueueCommand, RoomDetails, Topic } from "./types.ts";

export type ErrorCode =
  | "invalid-argument"
  | "permission-denied"
  | "not-found"
  | "failed-precondition"
  | "unauthenticated"
  | "resource-exhausted";
export class QueueError extends Error {
  code: ErrorCode;
  field?: string;
  constructor(code: ErrorCode, message: string, field?: string) {
    super(message);
    this.name = "QueueError";
    this.code = code;
    this.field = field;
  }
}
export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new QueueError("invalid-argument", "Expected an object.");
  return value as Record<string, unknown>;
}
export function text(value: unknown, field: string, limit: number): string {
  if (typeof value !== "string" || !value.trim())
    throw new QueueError(
      "invalid-argument",
      "Please enter " + field + ".",
      field,
    );
  const trimmed = value.trim();
  if (trimmed.length > limit)
    throw new QueueError(
      "invalid-argument",
      field + " must be at most " + limit + " characters.",
      field,
    );
  return trimmed;
}
export function identifier(value: unknown, field = "id"): string {
  const id = text(value, field, 128);
  if (!/^[A-Za-z0-9_-]+$/.test(id))
    throw new QueueError("invalid-argument", "Invalid " + field + ".", field);
  return id;
}
export function roomCode(value: unknown): string {
  const code = text(value, "room code", 6).toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code))
    throw new QueueError(
      "invalid-argument",
      "Enter a six-character room code.",
      "room code",
    );
  return code;
}
export function roomDetails(value: unknown): RoomDetails {
  const data = object(value);
  return {
    course: text(data.course, "room name", 60),
    title: text(data.title, "welcome message", 75),
  };
}
export function topics(value: unknown): Topic[] {
  if (!Array.isArray(value) || !value.length || value.length > 8)
    throw new QueueError(
      "invalid-argument",
      "Keep between one and eight topics.",
      "topics",
    );
  const result = value.map((entry) => {
    const data = object(entry);
    const color = text(data.color, "topic color", 16);
    if (!["sage", "peach", "lilac", "sand"].includes(color))
      throw new QueueError(
        "invalid-argument",
        "Choose a valid topic color.",
        "topics",
      );
    return {
      id: identifier(data.id, "topic id"),
      name: text(data.name, "topic name", 30),
      color,
    };
  });
  if (
    new Set(result.map((t) => t.id)).size !== result.length ||
    new Set(result.map((t) => t.name.toLowerCase())).size !== result.length
  )
    throw new QueueError(
      "invalid-argument",
      "Topic names and IDs must be unique.",
      "topics",
    );
  return result;
}
export function joinDetails(value: unknown): JoinDetails {
  const data = object(value);
  if (
    ["status", "studentId", "joinedAt", "sequence", "id"].some((key) =>
      Object.hasOwn(data, key),
    )
  )
    throw new QueueError(
      "invalid-argument",
      "Ticket identity, order and status are assigned by the queue.",
    );
  const avatar =
    data.avatar &&
    typeof data.avatar === "object" &&
    !Array.isArray(data.avatar)
      ? (data.avatar as Partial<Avatar>)
      : undefined;
  return {
    name: text(data.name, "name", 60),
    question: text(data.question, "question", 300),
    topicId: identifier(data.topicId, "topic"),
    avatar: normalizeAvatar(avatar),
  };
}
function settingsVersion(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)
    throw new QueueError("invalid-argument", "Invalid room settings version.");
  return value;
}
export function command(value: unknown): QueueCommand {
  const data = object(value);
  switch (data.action) {
    case "settings":
      return {
        action: "settings",
        expectedVersion:
          data.expectedVersion === undefined
            ? 0
            : settingsVersion(data.expectedVersion),
        ...roomDetails(data),
        topics: topics(data.topics),
      };
    case "setOpen":
      if (typeof data.open !== "boolean")
        throw new QueueError(
          "invalid-argument",
          "Room open must be true or false.",
        );
      return { action: "setOpen", open: data.open };
    case "join":
      return { action: "join", student: joinDetails(data.student) };
    case "leave":
    case "call":
    case "complete":
      return { action: data.action, id: identifier(data.id, "request") };
    case "callNext":
      return { action: "callNext" };
    case "callTopic":
      return {
        action: "callTopic",
        topicId: identifier(data.topicId, "topic"),
      };
    default:
      throw new QueueError("invalid-argument", "Unknown queue action.");
  }
}
