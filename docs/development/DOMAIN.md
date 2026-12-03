# Queue domain and controller modules

`src/domain/types.ts` defines the room, topic, request, lifecycle states, and command records. The existing visual modules re-export these types through `src/queue.ts` while the shared implementation is introduced.

`validation.ts` normalizes and validates untrusted commands. It requires a question, protects path identifiers, and returns field-aware errors. The managed backend must repeat validation; client validation is not authorization.

`room.ts` applies commands to immutable room snapshots. A repository transaction must call this function against the current stored room. It enforces host authority, Waiting-only leave/call, Helping-only completion, active-ticket uniqueness, operation replay, stable sequence ordering, all-matching topic calls, and topic-reference validity.

`controllers.ts` presents use-case operations over a command gateway, so UI handlers do not construct stored room snapshots. The in-memory gateway used in controller tests is a test adapter. B04 adds the real Firebase adapter and emulator policy/race checks; pure tests alone do not establish database atomicity.

The legacy prototype helpers remain until shared UI integration. Their old local-storage implementation is not the P2 backend. Existing avatar tests stay in place.
