export const SESSION_KEY = "table-session-v2";
export type TicketReference = { code: string; id: string; studentId: string };
export type SessionReferences = {
  activeCode: string | null;
  studentCode: string | null;
  joined: TicketReference | null;
};
export type ReferenceStorage = Pick<Storage, "getItem" | "setItem">;
export function emptySession(): SessionReferences {
  return { activeCode: null, studentCode: null, joined: null };
}
function code(value: unknown): string | null {
  return typeof value === "string" && /^[A-Z0-9]{6}$/.test(value)
    ? value
    : null;
}
function id(value: unknown): string | null {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value)
    ? value
    : null;
}
export function loadSession(
  storage: Pick<ReferenceStorage, "getItem">,
  projectId: string,
): SessionReferences {
  try {
    const raw: unknown = JSON.parse(storage.getItem(SESSION_KEY) || "null");
    const legacy =
      raw && typeof raw === "object" && !Array.isArray(raw)
        ? (raw as Record<string, unknown>)
        : {};
    const data =
      legacy.version === 2 && legacy.projectId === projectId ? legacy : {};
    const host = storage.getItem("table-host-v2-" + projectId);
    let joined: TicketReference | null = null;
    if (
      data.joined &&
      typeof data.joined === "object" &&
      !Array.isArray(data.joined)
    ) {
      const ticket = data.joined as Record<string, unknown>;
      const ticketCode = code(ticket.code),
        ticketId = id(ticket.id),
        studentId = id(ticket.studentId);
      if (ticketCode && ticketId && studentId)
        joined = { code: ticketCode, id: ticketId, studentId };
    }
    return {
      activeCode: code(host === null ? data.activeCode : host),
      studentCode: code(data.studentCode),
      joined,
    };
  } catch {
    return emptySession();
  }
}
export function saveSession(
  storage: Pick<ReferenceStorage, "setItem">,
  projectId: string,
  references:
    | Pick<SessionReferences, "activeCode">
    | Pick<SessionReferences, "studentCode" | "joined">,
): boolean {
  try {
    if ("activeCode" in references)
      storage.setItem(
        "table-host-v2-" + projectId,
        references.activeCode || "",
      );
    if ("joined" in references)
      storage.setItem(
        SESSION_KEY,
        JSON.stringify({
          version: 2,
          projectId,
          studentCode: references.studentCode,
          joined: references.joined,
        }),
      );
    return true;
  } catch {
    return false;
  }
}
