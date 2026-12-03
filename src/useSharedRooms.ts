import { useEffect, useState } from "react";
import type { SharedBackend } from "./backend/firebase.ts";
import type { Room, Student } from "./domain/types.ts";

export type TicketReference = { code: string; id: string };
export function useSharedRooms(
  backend: SharedBackend,
  studentCode: string | null,
  joined: TicketReference | null,
) {
  const [records, setRecords] = useState<Record<string, Room>>({});
  const [ownedCodes, setOwnedCodes] = useState<string[]>([]);
  const [ticket, setTicket] = useState<Student | null>(null);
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
  }, [backend, ownKey]); // The key tracks code membership, not each snapshot object.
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
    if (!joined) return;
    return backend.watchTicket(joined.code, joined.id, setTicket, report);
  }, [backend, joined?.code, joined?.id]);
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
  return { rooms, ownedCodes, loading, connected, error };
}
