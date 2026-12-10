import type {
  JoinDetails,
  OperationResult,
  QueueCommand,
  RoomDetails,
  Topic,
} from "./domain/types.ts";
import { command, roomCode, roomDetails } from "./domain/validation.ts";

export interface CommandGateway {
  create(details: RoomDetails, operationId: string): Promise<{ code: string }>;
  delete(code: string): Promise<{ code: string }>;
  execute(
    code: string,
    operationId: string,
    input: QueueCommand,
  ): Promise<OperationResult>;
}

export function createControllers(
  gateway: CommandGateway,
  nextId: () => string = () => crypto.randomUUID(),
) {
  // If the server committed but its reply was lost, asking again must read
  // that receipt even for a non-idempotent action such as "call next".
  const uncertain = new Map<string, string>();
  async function send<T>(key: string, invoke: (id: string) => Promise<T>) {
    const id = uncertain.get(key) || nextId();
    for (let attempt = 0; ; attempt++) {
      try {
        const result = await invoke(id);
        uncertain.delete(key);
        return result;
      } catch (error) {
        const code =
          error instanceof Error && "code" in error ? error.code : "";
        if (
          ![
            "functions/unavailable",
            "functions/internal",
            "functions/deadline-exceeded",
          ].includes(String(code))
        ) {
          uncertain.delete(key);
          throw error;
        }
        uncertain.set(key, id);
        if (attempt > 0)
          throw new Error(
            "The service could not confirm this action. Check the queue and retry the same action to recover its result.",
            { cause: error },
          );
      }
    }
  }
  const run = (rawCode: string, input: unknown) => {
    const code = roomCode(rawCode);
    const parsed = command(input);
    return send(JSON.stringify([code, parsed]), (id) =>
      gateway.execute(code, id, parsed),
    );
  };
  return {
    rooms: {
      create: (details: RoomDetails) => {
        const parsed = roomDetails(details);
        return send(JSON.stringify(["create", parsed]), (id) =>
          gateway.create(parsed, id),
        );
      },
      save: (
        code: string,
        details: RoomDetails,
        topics: Topic[],
        expectedVersion = 0,
      ) =>
        run(code, { action: "settings", ...details, topics, expectedVersion }),
      delete: (rawCode: string) => {
        const code = roomCode(rawCode);
        return send(JSON.stringify(["delete", code]), () =>
          gateway.delete(code),
        );
      },
      setOpen: (code: string, open: boolean) =>
        run(code, { action: "setOpen", open }),
    },
    queue: {
      join: (code: string, student: JoinDetails) =>
        run(code, { action: "join", student }),
      leave: (code: string, id: string) => run(code, { action: "leave", id }),
      callNext: (code: string) => run(code, { action: "callNext" }),
      callTopic: (code: string, topicId: string) =>
        run(code, { action: "callTopic", topicId }),
      call: (code: string, id: string) => run(code, { action: "call", id }),
      complete: (code: string, id: string) =>
        run(code, { action: "complete", id }),
    },
  };
}
