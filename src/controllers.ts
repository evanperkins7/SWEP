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
  const run = (code: string, input: unknown) =>
    gateway.execute(roomCode(code), nextId(), command(input));
  return {
    rooms: {
      create: (details: RoomDetails) =>
        gateway.create(roomDetails(details), nextId()),
      save: (code: string, details: RoomDetails, topics: Topic[]) =>
        run(code, { action: "settings", ...details, topics }),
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
