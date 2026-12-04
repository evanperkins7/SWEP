import type { Room } from "./domain/types.ts";
import { byArrival } from "./domain/room.ts";
export type { Room, Student, Topic } from "./domain/types.ts";
export { defaultTopics } from "./domain/types.ts";

export function waitingStudents(room: Room) {
  return room.students.filter((s) => s.status === "waiting").sort(byArrival);
}
