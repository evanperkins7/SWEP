import { useEffect, useState } from "react";
import type { SharedBackend } from "./backend/firebase.ts";
import type { Room, Student } from "./domain/types.ts";
import type { TicketReference } from "./session.ts";

export function useSharedRooms(
  backend: SharedBackend,
  activeCode: string | null,
  studentCode: string | null,
  joined: TicketReference | null,
) {
  const [hostRoom, setHostRoom] = useState<Room | null>(null);
  const [publicRoom, setPublicRoom] = useState<Room | null>(null);
  const [summaries, setSummaries] = useState<
    Record<string, Pick<Room, "course" | "open">>
  >({});
  const [goneCode, setGoneCode] = useState<string | null>(null);
  const [ownedCodes, setOwnedCodes] = useState<string[]>([]);
  const [ticket, setTicket] = useState<Student | null>(null);
  const [ticketIssue, setTicketIssue] = useState("");
  const [ticketLoading, setTicketLoading] = useState(Boolean(joined));
  const [ownership, setOwnership] = useState<"pending" | "ready" | "failed">(
    "pending",
  );
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const ownKey = ownedCodes.join("|");
  const report = (reason: Error) => {
    setError(reason.message);
  };
  useEffect(() => {
    const stopConnection = backend.watchConnection(setConnected);
    const stopHosts = backend.watchHostedCodes(
      (codes) => {
        setOwnedCodes(codes);
        setOwnership("ready");
        setError("");
      },
      (reason) => {
        setOwnedCodes([]);
        setOwnership("failed");
        report(reason);
      },
    );
    return () => {
      stopConnection();
      stopHosts();
    };
  }, [backend]);
  useEffect(() => {
    const stops = ownedCodes.map((code) =>
      backend.watchRoomSummary(
        code,
        (update) => {
          setSummaries((prev) => ({
            ...prev,
            [code]: {
              ...(prev[code] ?? { course: code, open: false }),
              ...update,
            },
          }));
        },
        report,
      ),
    );
    return () => stops.forEach((stop) => stop());
  }, [backend, ownKey]);
  useEffect(() => {
    setHostRoom(null);
    if (!activeCode || !ownedCodes.includes(activeCode)) return;
    return backend.watchRoom(activeCode, true, setHostRoom, report);
  }, [backend, activeCode, ownKey]);
  const publicCode = joined?.code || studentCode;
  useEffect(() => {
    setPublicRoom(null);
    setGoneCode(null);
    if (!publicCode) return;
    return backend.watchRoom(
      publicCode,
      false,
      (room) => {
        setPublicRoom(room);
        setGoneCode(room ? null : publicCode);
      },
      report,
    );
  }, [backend, publicCode]);
  useEffect(() => {
    setTicket(null);
    setTicketIssue("");
    setTicketLoading(Boolean(joined));
    if (!joined) return;
    let cancelled = false;
    let stop: (() => void) | undefined;
    void backend.ready
      .then((uid) => {
        if (cancelled) return;
        if (uid !== joined.studentId) {
          setTicketLoading(false);
          setTicketIssue(
            "This ticket belongs to a different browser identity. Enter the room code to start with this identity.",
          );
          return;
        }
        stop = backend.watchTicket(
          joined.code,
          joined.id,
          (student) => {
            setTicket(student);
            setTicketLoading(false);
            setTicketIssue(
              student
                ? ""
                : "This ticket no longer exists. Enter the room code to continue.",
            );
          },
          () => {
            setTicketLoading(false);
            setTicketIssue(
              "We could not restore this ticket. Enter the room code to recover your active request.",
            );
          },
        );
      })
      .catch((reason) => {
        if (!cancelled)
          report(
            reason instanceof Error
              ? reason
              : new Error("Could not restore your identity."),
          );
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [backend, joined?.code, joined?.id, joined?.studentId]);
  const studentRecord = publicRoom?.code === publicCode ? publicRoom : null;
  const studentView =
    studentRecord && ticket && joined?.code === studentRecord.code
      ? {
          ...studentRecord,
          students: studentRecord.students.map((s) =>
            s.id === ticket.id ? { ...s, question: ticket.question } : s,
          ),
        }
      : studentRecord;
  return {
    hostRoom:
      hostRoom?.code === activeCode && ownedCodes.includes(hostRoom.code)
        ? hostRoom
        : null,
    studentView,
    goneCode,
    roomList: ownedCodes.map((code) => ({ code, ...summaries[code] })),
    ownedCodes,
    ownership,
    loading: ownership === "pending",
    connected,
    error,
    ticketIssue,
    ticketLoading,
  };
}
