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
      if (result.snapshot.child("deleted").val() === true)
        throw new QueueError("not-found", "This room was deleted.");
      const hostedRoom = this.database.ref("hosts/" + actor + "/rooms/" + code);
      await hostedRoom.set(true);
      // A creation retry may have overlapped with deletion after the transaction.
      if ((await reference.child("deleted").get()).val() === true) {
        await hostedRoom.remove();
        throw new QueueError("not-found", "This room was deleted.");
      }
      return { code };
    }
    throw new QueueError(
      "resource-exhausted",
      "Could not reserve a unique room code. Please try again.",
    );
  }
  async deleteRoom(code: string, actor: string) {
    const path = "rooms/" + code;
    const room = await this.database.ref(path).get();
    if (!room.exists())
      throw new QueueError("not-found", "We could not find that room.");
    if (room.child("ownerId").val() !== actor)
      throw new QueueError(
        "permission-denied",
        "Only the host can delete this room.",
      );
    // Keep the code reserved so old links and creation retries cannot reopen it.
    await this.database.ref().update({
      [path]: {
        ownerId: actor,
        creationId: room.child("creationId").val(),
        deleted: true,
      },
      ["hosts/" + actor + "/rooms/" + code]: null,
    });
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
          if (raw.deleted === true)
            throw new QueueError("not-found", "This room was deleted.");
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
