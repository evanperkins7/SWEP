import type { Avatar } from "../avatar.ts";

export type Topic = { id: string; name: string; color: string };
export type RequestStatus = "waiting" | "helping" | "done" | "left";
export type Student = {
  id: string;
  name: string;
  topicId: string;
  question: string;
  joinedAt: number;
  status: RequestStatus;
  avatar?: Avatar;
  sequence?: number;
};
export type Room = {
  code: string;
  title: string;
  course: string;
  open: boolean;
  topics: Topic[];
  students: Student[];
  settingsVersion?: number;
  createdAt: number;
};
export type HelpRequest = Student & { studentId: string; sequence: number };
export type OperationResult = { code: string; ids: string[] };
export type RoomRecord = Omit<Room, "students"> & {
  ownerId: string;
  creationId: string;
  sequence: number;
  revision: number;
  requests?: Record<string, HelpRequest>;
  operations?: Record<string, OperationResult>;
};
export type RoomDetails = Pick<Room, "title" | "course">;
export type JoinDetails = Pick<
  Student,
  "name" | "question" | "topicId" | "avatar"
>;
export type QueueCommand =
  | {
      action: "settings";
      title: string;
      course: string;
      topics: Topic[];
      expectedVersion?: number;
    }
  | { action: "setOpen"; open: boolean }
  | { action: "join"; student: JoinDetails }
  | { action: "leave"; id: string }
  | { action: "callNext" }
  | { action: "callTopic"; topicId: string }
  | { action: "call"; id: string }
  | { action: "complete"; id: string };

export const defaultTopics: Topic[] = [
  { id: "concept", name: "Concept check", color: "sage" },
  { id: "debug", name: "Debugging", color: "peach" },
  { id: "assignment", name: "Assignment help", color: "lilac" },
  { id: "other", name: "Something else", color: "sand" },
];
