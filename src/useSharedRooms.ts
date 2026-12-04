import { useEffect, useState } from "react";
import type { SharedBackend } from "./backend/firebase.ts";
import type { Room, Student } from "./domain/types.ts";
import type { TicketReference } from "./session.ts";

export function useSharedRooms(
  backend: SharedBackend,
  studentCode: string | null,
  joined: TicketReference | null,
) {
  const [records, setRecords] = useState<Record<string, Room>>({});
  const [ownedCodes, setOwnedCodes] = useState<string[]>([]);
  const [ticket, setTicket] = useState<Student | null>(null);
  const [ticketIssue, setTicketIssue] = useState("");
  const [ticketLoading, setTicketLoading] = useState(Boolean(joined));
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const ownKey = ownedCodes.join("|");
  const report = (reason: Error) => {
    setError(reason.message);
    setLoading(false);
  };
  useEffect(() => {
    const stopConnection = backend.watchConnection(setConnected);
    const stopHosts = backend.watchHostedCodes((codes) => {
      setOwnedCodes(codes);
      setLoading(false);
      setError("");
    }, report);
    return () => {
      stopConnection();
      stopHosts();
    };
  }, [backend]);
  useEffect(() => {
    const stops = ownedCodes.map((code) =>
      backend.watchRoom(
        code,
        true,
        (room) => {
          setRecords((previous) => {
            const next = { ...previous };
            if (room) next[code] = room;
            else delete next[code];
            return next;
          });
        },
        report,
      ),
    );
    return () => {
      for (const stop of stops) stop();
    };
  }, [backend, ownKey]);
  useEffect(() => {
    const code = joined?.code || studentCode;
    if (!code || ownedCodes.includes(code)) return;
    return backend.watchRoom(
      code,
      false,
      (room) => {
        setRecords((previous) => {
          const next = { ...previous };
          if (room) next[code] = room;
          else delete next[code];
          return next;
        });
      },
      report,
    );
  }, [backend, studentCode, joined?.code, ownKey]);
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
  const rooms = Object.values(records).map((room) =>
    room.code === joined?.code && ticket
      ? {
          ...room,
          students: room.students.map((student) =>
            student.id === ticket.id
              ? { ...student, question: ticket.question }
              : student,
          ),
        }
      : room,
  );
  return {
    rooms,
    ownedCodes,
    loading,
    connected,
    error,
    ticketIssue,
    ticketLoading,
  };
}
