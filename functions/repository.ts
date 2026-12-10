import { createHash } from "node:crypto";
import { ServerValue } from "firebase-admin/database";
import type { Database } from "firebase-admin/database";
import { createRecord, applyCommand, publicQueue } from "../src/domain/room.ts";
import type {
  QueueCommand,
  RoomDetails,
  RoomRecord,
} from "../src/domain/types.ts";
import { QueueError } from "../src/domain/validation.ts";

export function roomCodeCandidate(
  actor: string,
  operation: string,
  attempt: number,
) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = createHash("sha256")
    .update(actor + ":" + operation + ":" + attempt)
    .digest();
  return Array.from(
    bytes.subarray(0, 6),
    (b) => alphabet[b % alphabet.length],
  ).join("");
}
function payload(record: RoomRecord, previous?: RoomRecord) {
  const projection = publicQueue(record);
  const requests: Record<string, unknown> = {};
  const students: Record<string, unknown> = {};
  for (const request of Object.values(record.requests || {})) {
    const fresh = !previous?.requests?.[request.id];
    requests[request.id] = fresh
      ? { ...request, joinedAt: ServerValue.TIMESTAMP }
      : request;
    const display = projection.students[request.id];
    students[request.id] = fresh
      ? { ...display, joinedAt: ServerValue.TIMESTAMP }
      : display;
  }
  const createdAt = previous ? record.createdAt : ServerValue.TIMESTAMP;
  return {
    ...record,
    createdAt,
    requests,
    public: { ...projection, createdAt, students },
  };
}

export class FirebaseRoomRepository {
  private database: Database;
  constructor(database: Database) {
    this.database = database;
  }
  async create(actor: string, operation: string, details: RoomDetails) {
    for (let attempt = 0; attempt < 10; attempt++) {
      const code = roomCodeCandidate(actor, operation, attempt);
      const reference = this.database.ref("rooms/" + code);
      const result = await reference.transaction(
        (raw) => {
          if (raw) {
            const existing = raw as RoomRecord;
            return existing.ownerId === actor &&
              existing.creationId === operation
              ? raw
              : undefined;
          }
          return payload(
            createRecord(code, actor, operation, details, Date.now()),
          );
        },
        undefined,
        false,
      );
      if (!result.committed) continue;
      await this.database.ref("hosts/" + actor + "/rooms/" + code).set(true);
      return { code };
    }
    throw new QueueError(
      "resource-exhausted",
      "Could not reserve a unique room code. Please try again.",
    );
  }
  async delete(code: string, actor: string) {
    const owner = (
      await this.database.ref("rooms/" + code + "/ownerId").get()
    ).val() as string | null;
    if (owner && owner !== actor)
      throw new QueueError(
        "permission-denied",
        "Only this room's host can do that.",
      );
    // One atomic write. Retrying after the room is gone only tidies the caller's own index.
    const removal: Record<string, null> = {
      ["hosts/" + actor + "/rooms/" + code]: null,
    };
    if (owner) removal["rooms/" + code] = null;
    await this.database.ref().update(removal);
    return { code };
  }
  async execute(
    code: string,
    actor: string,
    operation: string,
    input: QueueCommand,
  ) {
    let failure: unknown;
    const result = await this.database.ref("rooms/" + code).transaction(
      (raw) => {
        // RTDB may first invoke a transaction with an empty local cache.
        // Returning null lets the server compare/retry; undefined would abort before seeing an existing room.
        failure = undefined;
        if (raw === null) return null;
        try {
          const current = raw as RoomRecord; // Only managed functions can write this internal record.
          return payload(
            applyCommand(current, actor, operation, input, Date.now()).record,
            current,
          );
        } catch (error) {
          failure = error;
          return undefined;
        }
      },
      undefined,
      false,
    );
    if (failure) throw failure;
    if (!result.snapshot.exists())
      throw new QueueError(
        "not-found",
        "We could not find that room. Check the code and try again.",
      );
    if (!result.committed)
      throw new QueueError(
        "failed-precondition",
        "The queue changed. Please check its current state.",
      );
    const record = result.snapshot.val() as RoomRecord;
    const outcome = record.operations?.[actor + "~" + operation];
    if (!outcome) throw new Error("Committed operation has no result.");
    // RTDB removes empty arrays; restore the command contract at the wire boundary.
    return { code, ids: outcome.ids || [] };
  }
}
