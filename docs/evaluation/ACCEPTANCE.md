# P2 acceptance results

The IDs and full expectations are in [the acceptance plan](../ACCEPTANCE_AND_EVALUATION.md). Tests run against the Firebase emulators with separate anonymous identities. Browser tests exercise the rendered application. A physical device, a deployed service and an independent person each require their own evidence.

| Cases | What ran | Result and boundary |
| --- | --- | --- |
| AT01 | Clean Windows installation and Linux/Windows CI | Passed the automated installation and builds. See [setup evidence](../evidence/b02-local-checks.json). |
| AT02, AT03 | Create an empty room, occupy the first code candidate, then occupy all ten | Passed. A collision preserved the existing room, the next candidate succeeded, and exhaustion returned a clear error. |
| AT04, AT05 | Whitespace/missing room details, pasted lowercase code with spaces | Passed in Chrome. Errors were associated with their fields and focus returned to the first error. |
| AT06, AT09, AT10 | Unknown code, closed arrivals, reopen and simultaneous join/closure | Closed arrivals and join/close race passed. An expired or unknown room uses the missing-room path. |
| AT07, AT08, AT35 | Edit topics and metadata while other identities join, are called or finish | Passed. A topic used by an active request survived a stale edit. Concurrent metadata writes preserved committed requests. |
| AT11, AT12, AT13, AT14 | Required join fields, custom avatar, multiple identities, duplicate and concurrent submissions | Active ticket uniqueness and database ordering passed. Client and server validation have separate tests. |
| AT15, AT16 | Leave while waiting, try to leave during help, reopen browser | Passed. Waiting students returned to entry with confirmation. Helping tickets stayed active. |
| AT17–AT21, AT34 | Next, topic group, later arrival, competing actions, retry, terminal and empty queues | Passed. Group calls claimed all matching waiters even with a search active. Students in other topics kept their places. |
| AT22–AT24, AT27, AT36 | Refresh/reopen, history, disconnected database socket, missing or inconsistent references, lost HTTP reply | Same-profile recovery, Back/Forward and missed-call recovery passed. Lost replies reused the original command ID. Recovery after complete browser identity deletion requires a new identity. |
| AT25, AT26 | Search, group, and both table views at 0, 1, 8, 9, 16 and 50 | Passed the tested page boundaries, final-page selection and position after filtering. |
| AT28, AT29 | Different host/student identities read rooms and act on tickets | Passed the tested access rules. Another student's question remained private and an unrelated identity could not act as host. |
| AT30, AT31 | Keyboard dialog and ticket workflow, 60-character name, 300-character question, phone-width layout | Passed tested controls, focus return, field labels and layouts. Screen reader and physical phone observation remain open. |
| AT32, AT33 | End-to-end lifecycle across independent contexts in three desktop engines and at phone widths | Passed the automated lifecycle. Physical desktop/mobile browser combinations and two actual devices remain open. |

## Reproduce

Run `npm run check`, `npm run test:integration`, `npm run test:e2e` and `npm run test:compat` from the README setup. The backend checks live in [the emulator suite](../../tests/integration/backend.test.ts). Browser scenarios are in [the acceptance suite](../../tests/e2e) and [compatibility suite](../../tests/compat/lifecycle.spec.ts). GitHub Actions stores JUnit results, failure traces and the browser report on the run for each tested commit.
