import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInAnonymously } from "firebase/auth";
import {
  connectDatabaseEmulator,
  getDatabase,
  get,
  goOffline,
  onValue,
  ref,
} from "firebase/database";
import {
  connectFunctionsEmulator,
  getFunctions,
  httpsCallable,
} from "firebase/functions";
import type { BackendConfig } from "../config.ts";
import type { CommandGateway } from "../controllers.ts";
import type {
  OperationResult,
  QueueCommand,
  Room,
  RoomDetails,
  RoomRecord,
  Student,
} from "../domain/types.ts";
import { byArrival } from "../domain/room.ts";
import { QueueError, identifier, roomCode } from "../domain/validation.ts";

export type StopWatching = () => void;
export type WatchError = (error: Error) => void;
function asError(error: unknown): Error {
  return error instanceof Error
    ? error
    : new Error("The shared queue is unavailable.");
}
export function createFirebaseBackend(config: BackendConfig, name = "table") {
  const app = initializeApp(config.firebase, name);
  const auth = getAuth(app);
  const database = getDatabase(app);
  const functions = getFunctions(app, "us-central1");
  if (config.mode === "emulator") {
    connectAuthEmulator(auth, "http://" + config.emulatorHost + ":9099", {
      disableWarnings: true,
    });
    connectDatabaseEmulator(database, config.emulatorHost, 9000);
    connectFunctionsEmulator(functions, config.emulatorHost, 5001);
  }
  const ready = auth.authStateReady().then(async () => {
    if (!auth.currentUser) await signInAnonymously(auth);
    if (!auth.currentUser)
      throw new Error("Could not establish your identity.");
    return auth.currentUser.uid;
  });
  const createCall = httpsCallable<
    { details: RoomDetails; operationId: string },
    { code: string }
  >(functions, "createRoom");
  const executeCall = httpsCallable<
    { code: string; operationId: string; command: QueueCommand },
    OperationResult
  >(functions, "queueAction");
  const deleteCall = httpsCallable<{ code: string }, null>(
    functions,
    "deleteRoom",
  );
  const gateway: CommandGateway = {
    async create(details, operationId) {
      await ready;
      return (await createCall({ details, operationId })).data;
    },
    async execute(code, operationId, input) {
      await ready;
      return (await executeCall({ code, operationId, command: input })).data;
    },
  };
  function afterIdentity(
    subscribe: (uid: string) => StopWatching,
    error: WatchError,
  ): StopWatching {
    let cancelled = false;
    let stop: StopWatching | undefined;
    void ready
      .then((uid) => {
        if (!cancelled) stop = subscribe(uid);
      })
      .catch((reason) => {
        if (!cancelled) error(asError(reason));
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }
  function fromSnapshot(value: unknown, host: boolean): Room | null {
    if (!value) return null;
    const data = value as RoomRecord & { students?: Record<string, Student> };
    if (!data.code) return null;
    return {
      code: data.code,
      course: data.course,
      settingsVersion: data.settingsVersion || 0,
      title: data.title,
      open: data.open,
      topics: data.topics || [],
      createdAt: data.createdAt,
      students: Object.values(
        (host ? data.requests : data.students) || {},
      ).sort(byArrival),
    };
  }
  return {
    ...gateway,
    async deleteRoom(code: string) {
      await ready;
      await deleteCall({ code: roomCode(code) });
    },
    ready,
    mode: config.mode,
    projectId: config.firebase.projectId,
    async lookup(code: string) {
      await ready;
      const snapshot = await get(
        ref(database, "rooms/" + roomCode(code) + "/public"),
      );
      const room = fromSnapshot(snapshot.val(), false);
      if (!room)
        throw new QueueError(
          "not-found",
          "We could not find that room. Check the code and try again.",
          "room code",
        );
      return room;
    },
    watchHostedCodes(next: (codes: string[]) => void, error: WatchError) {
      return afterIdentity(
        (uid) =>
          onValue(
            ref(database, "hosts/" + uid + "/rooms"),
            (snapshot) => next(Object.keys(snapshot.val() || {})),
            (reason) => error(asError(reason)),
          ),
        error,
      );
    },
    watchRoomSummary(
      code: string,
      next: (part: Partial<Pick<Room, "course" | "open">>) => void,
      error: WatchError,
    ) {
      return afterIdentity(() => {
        const path = "rooms/" + roomCode(code) + "/public/";
        const course = onValue(
          ref(database, path + "course"),
          (s) => next({ course: s.val() || code }),
          error,
        );
        const open = onValue(
          ref(database, path + "open"),
          (s) => next({ open: s.val() === true }),
          error,
        );
        return () => {
          course();
          open();
        };
      }, error);
    },
    watchRoom(
      code: string,
      host: boolean,
      next: (room: Room | null) => void,
      error: WatchError,
    ) {
      return afterIdentity(
        () =>
          onValue(
            ref(database, "rooms/" + roomCode(code) + (host ? "" : "/public")),
            (snapshot) => next(fromSnapshot(snapshot.val(), host)),
            (reason) => error(asError(reason)),
          ),
        error,
      );
    },
    watchTicket(
      code: string,
      id: string,
      next: (student: Student | null) => void,
      error: WatchError,
    ) {
      return afterIdentity(
        () =>
          onValue(
            ref(
              database,
              "rooms/" +
                roomCode(code) +
                "/requests/" +
                identifier(id, "request"),
            ),
            (snapshot) => next(snapshot.val() as Student | null),
            (reason) => error(asError(reason)),
          ),
        error,
      );
    },
    watchConnection(next: (connected: boolean) => void) {
      return onValue(ref(database, ".info/connected"), (snapshot) =>
        next(snapshot.val() === true),
      );
    },
    async dispose() {
      goOffline(database);
      await deleteApp(app);
    },
  };
}
export type SharedBackend = ReturnType<typeof createFirebaseBackend>;
