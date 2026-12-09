import type { Room } from "./domain/types.ts";
import { byArrival } from "./domain/room.ts";
export type { Room, Student, Topic } from "./domain/types.ts";
export { defaultTopics } from "./domain/types.ts";

export function waitingStudents(room: Room) {
  return room.students.filter((s) => s.status === "waiting").sort(byArrival);
}

/** Compact elapsed-time label, so long waits never widen queue labels. */
export function formatWait(since: number, now: number) {
  const minutes = Math.max(0, Math.floor((now - since) / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)
    return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`;
  return `${Math.floor(hours / 24)} d`;
}
