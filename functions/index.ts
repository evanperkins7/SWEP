import { initializeApp } from "firebase-admin/app";
import { getDatabase } from "firebase-admin/database";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { FirebaseRoomRepository } from "./repository.ts";
import {
  command,
  identifier,
  object,
  QueueError,
  roomCode,
  roomDetails,
} from "../src/domain/validation.ts";

if (process.env.FIREBASE_DATABASE_EMULATOR_HOST) {
  const projectId = process.env.GCLOUD_PROJECT || "demo-table";
  initializeApp({
    databaseURL: "https://" + projectId + "-default-rtdb.firebaseio.com",
  });
} else {
  // Managed Functions supplies FIREBASE_CONFIG with the project's real database URL.
  initializeApp();
}
const repository = new FirebaseRoomRepository(getDatabase());
const options = { region: "us-central1", maxInstances: 10 };

function identity(uid: string | undefined) {
  if (!uid)
    throw new QueueError(
      "unauthenticated",
      "Please reconnect to establish your identity.",
    );
  return identifier(uid, "identity");
}
function errorForClient(error: unknown): never {
  if (error instanceof QueueError)
    throw new HttpsError(
      error.code,
      error.message,
      error.field ? { field: error.field } : undefined,
    );
  console.error(
    "Queue operation failed",
    error instanceof Error ? error.message : "Unknown error",
  );
  throw new HttpsError(
    "internal",
    "The queue service could not complete that action. Please check your connection and try again.",
  );
}

export const createRoom = onCall<unknown>(options, async (request) => {
  try {
    const actor = identity(request.auth?.uid);
    const data = object(request.data);
    return await repository.create(
      actor,
      identifier(data.operationId, "operation"),
      roomDetails(data.details),
    );
  } catch (error) {
    return errorForClient(error);
  }
});

export const queueAction = onCall<unknown>(options, async (request) => {
  try {
    const actor = identity(request.auth?.uid);
    const data = object(request.data);
    return await repository.execute(
      roomCode(data.code),
      actor,
      identifier(data.operationId, "operation"),
      command(data.command),
    );
  } catch (error) {
    return errorForClient(error);
  }
});

export const deleteRoom = onCall<unknown>(options, async (request) => {
  try {
    const actor = identity(request.auth?.uid);
    await repository.deleteRoom(roomCode(object(request.data).code), actor);
    return null;
  } catch (error) {
    return errorForClient(error);
  }
});
