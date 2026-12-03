# TAble acceptance and evaluation plan

Use this checklist to decide whether the release candidate is ready for the supplied 16-point rubric. Link every result to an exact commit and preserve failures as well as passes. The baseline audit is separate; the scenarios below are planned verification unless a result is explicitly recorded there.

## Requirement traceability

The [P1 and P2 reconciliation](requirements/P1_P2_RECONCILIATION.md) now records every original requirement and priority, P2 changes, use cases, baseline findings, scenario mappings, and delivery branches. P2 controls where it changes P1. Fill in implementation locations, exact release result records, evidence paths, guide/manual sections, and unresolved limitations as work is delivered. Keep NFR and constraint verdicts separate from functional requirements.

All 13 FRs, 4 NFRs, 2 constraints, and 7 use cases are mapped. C02 is superseded by online persistence. NFR01 requires a label for every input and an error beside each invalid input; NFR02 retains two seconds after an action; NFR03 includes P2's ticket-reference recovery; NFR04 covers current desktop/mobile Chrome, Firefox, and Safari. FR11 calls all waiting students for one topic. Host question management and optional question text remain scope details S01/S02; do not infer their resolution from the prototype's UI.

## Acceptance scenarios

Use a host and at least two independent student browser contexts with separate storage and identities. Same-context tabs are useful for local regression reproduction, but do not establish separate-client functionality. Execute against the chosen testing backend, then smoke-test the release deployment and actual devices where available.

| ID | Scenario | Expected result | Primary owner branch |
| --- | --- | --- | --- |
| AT01 | New developer follows README from fresh clone | Install, configuration, tests, build, and run succeed without undocumented steps | B02, B15 |
| AT02 | Host creates a room | Empty room, valid unique code, host authority persisted | B05 |
| AT03 | Force a code collision | No duplicate room code; bounded retry or clear failure | B05 |
| AT04 | Submit missing, whitespace-only, and overlong room fields | Input labels and errors beside affected fields; no invalid room stored | B03, B09 |
| AT05 | Independent student enters code with lowercase/whitespace | Valid normalized code opens the same room | B05 |
| AT06 | Student submits unknown, closed, or expired code | Clear actionable error; no request created | B05 |
| AT07 | Host adds/removes topics | Valid limits and uniqueness; active references remain valid | B05 |
| AT08 | Remove topic while student joins it | One consistent legal outcome; no active request references a deleted topic | B05 |
| AT09 | Host closes/reopens arrivals | New joins blocked/allowed at the backend; existing request behavior follows the defined policy | B05 |
| AT10 | Join races with room closure | Request admitted only if the authoritative join check permits it; no ambiguous success | B05 |
| AT11 | Student joins with name, topic, question, avatar | One Waiting ticket, correct data, authoritative position, host sees update. Include nonempty question text; empty-text behavior follows recorded S02 decision. | B06 |
| AT12 | Join with invalid topic, blank name, oversized fields, forged status | Rejected by backend even if frontend validation is bypassed; UI identifies invalid inputs beside those fields | B03, B06 |
| AT13 | Double click, retry, or refresh/rejoin with same identity | At most one active request per room according to the agreed rule | B06 |
| AT14 | Multiple students join at the same time | All successful joins retained; one deterministic order using server state | B06, B07 |
| AT15 | Waiting student leaves | Own request becomes Left queue under P2; positions update; student returns to home entry point with removal confirmation per UC05 | B06 |
| AT16 | Student tries to leave while Helping | Operation rejected; Helping request remains consistent | B06 |
| AT17 | Host calls next | Earliest eligible Waiting request becomes Helping once | B07 |
| AT18 | Host calls topic group | All students still Waiting for that topic at the operation's consistent snapshot become Helping; other topics and later arrivals stay unchanged | B07 |
| AT19 | Two host sessions call at once | No duplicate claim; loser observes next eligible request or explicit conflict | B07 |
| AT20 | Call next races with leave or topic-group call | One legal transition per request; unaffected requests preserved | B07 |
| AT21 | Complete/retry/recall a request | Only Helping completes; retry safe; completed request cannot return to Waiting/Helping | B07 |
| AT22 | Reload while Waiting and Helping | Same identity, room, and ticket restore; no duplicate request | B06, B08 |
| AT23 | Back/Forward, direct links, and multiple rooms | Correct room/view restored; no cross-room mutations or leaked selection | B08 |
| AT24 | Disconnect, miss updates, reconnect | Connection state visible; authoritative resync; no lost acknowledged action | B08 |
| AT25 | Search/group/filter with many students | Display and actions refer to correct requests; all active requests remain accessible and arrival order is verifiable; filters do not change authoritative position | B09 |
| AT26 | Common Table and round room with 0/1/8/9/16/50 requests | Pagination, selection, counts, and action states stay consistent | B09 |
| AT27 | Malformed local storage, missing ticket, expired identity | Controlled recovery/error path without silently generating a substitute shared room | B09 |
| AT28 | Student or unrelated host sends forged host commands | Backend rejects action; shared records unchanged | B04 |
| AT29 | Student targets another student's request or another room | Backend enforces the defined access policy; no unauthorized mutation or private data exposure | B04 |
| AT30 | Keyboard-only main workflows and dialogs | Complete tasks; visible focus, useful labels, Escape and focus return | B10 |
| AT31 | Phone viewport, zoom, long names/questions | Controls remain reachable and content readable; no lost workflow | B10 |
| AT32 | Real supported browsers and devices | Each claimed combination completes core workflows; untested combinations identified | B10 |
| AT33 | Full release lifecycle in two separate devices | Create, share, join, call/group, complete, recover, close works end to end | B11, B15 |
| AT34 | No waiting requests, all Helping, all completed | Correct empty state; next/group actions do not corrupt terminal requests | B07, B09 |
| AT35 | Metadata save during concurrent join/call/complete | Updated title/course/topics preserve current request data and valid references | B05 |
| AT36 | Backend unavailable or command response lost | Clear failure or retry-safe resolution; UI does not falsely claim success | B08, B09 |

Run applicable scenarios in CI after every branch and the entire suite against the release candidate. Do not make fixed sleep delays the primary synchronization mechanism. Wait for observable state, keep test identities/data isolated, and record flaky or retried outcomes explicitly.

## Nonfunctional evaluation

| Evaluation | Method | Evidence and release criterion |
| --- | --- | --- |
| NFR01 input labels and errors | Inventory applicable inputs across all seven use cases; submit missing, whitespace-only, invalid, and boundary values; inspect visible labels, adjacent errors, and their accessible associations. | Each input has a label; each invalid input has a nearby specific error. Record field/state coverage. A generic error toast or automated accessibility scan alone is insufficient. |
| NFR02 update latency | Time the triggering user action to correctly rendered observer state for room changes and join/leave/call/complete; correlate operation IDs; observe separate clients. Backend acknowledgement is an intermediate event. Test at 10, 25, and 50 active requests, including simultaneous activity. | Preserve raw samples, workload, clocks, network/device details, sample count, percentiles, maximum, and count above 2 seconds. Proposed protocol: at least 30 measured updates per action per load level after a documented warmup. This sample size is a plan, not a P1 requirement. Every observed violation must be reported. |
| NFR03 recovery | Reload/close/reopen in Waiting and Helping; disconnect and reconnect; inspect authoritative data and identity references. | Same active ticket restores, terminal requests stay terminal, and successful writes remain present. Record any identity-clearing limitation. |
| NFR04 compatibility | Run automated browser engines and actual devices/browsers called for by the reconciled requirement; cover all core workflows. | Record exact browser/OS/device versions and pass/fail/untested results. WebKit automation and phone emulation are separate from actual Safari/phone evidence. |
| Fairness and concurrency | Concurrent joins, call/call, group/single, call/leave, join/close, topic-delete/join, complete/retry, and metadata-save/mutation. | No lost successful join, duplicate claim, invalid reference, unauthorized write, or illegal transition. Record operation outcomes and final invariants. |
| Access isolation | Test backend APIs/policies under different identities and forged payloads. | Role/ownership policy holds independently of UI controls. State what queue data is intentionally shared. |
| Accessibility | Automated checks on representative rendered states plus manual keyboard, zoom, focus, and screen-reader observation. | Record actual findings and fixes; automated scans alone do not prove accessibility compliance. |
| Setup and maintainability | Outside developer follows README and describes one concrete extension using the developer guide. | Record missing steps, environment, time, and outcome; fix documentation and repeat where necessary. |

For timing, prefer one test runner monotonic clock to avoid comparing unsynchronized device wall clocks. A production/device test may need instrumentation or separately reported uncertainty. The requirement is action-to-render, so a backend commit-to-render measurement alone cannot pass NFR02; report it separately when useful. Browser contexts on one machine establish functional separation, not the latency of two physical devices on a classroom network. P1's footnote questioned two seconds, but P2 retains that target; do not silently relax it.

## External user sessions

Target 3 to 5 people outside the team, including student and instructor/TA perspectives if possible. The rubric asks who used the product and what they said; it does not specify that participant count. Team members handle recruiting and permission to quote. Use anonymous participant IDs in committed materials.

Give tasks without coaching the exact buttons. Suggested sequence: create/share room as host; join with a topic as student; explain queue position; receive a call; complete help; leave while waiting; recover after refresh; host calls a topic group and closes arrivals. Record the device, completion with/without assistance, time, observed mistakes, confusion, and participant feedback. Follow up with what worked, what was difficult, and what would prevent actual use.

For each finding, separate observation from interpretation. Link actionable defects to fixes and regression tests, then retest affected tasks. A participant quote must come from a real recorded session and be used with permission. If no sessions occur, report that gap instead of treating a prepared protocol as evidence.

## Code review evidence

Review each PR with a teammate other than its author where team availability permits. Include requirements/spec, queue rules and races, backend permissions, error handling, browser behavior/accessibility, and documentation impact. Retain findings, severity, file/line or PR links, resolution commits, and validation results. Record a genuine no-actionable-findings outcome if appropriate; do not invent criticism or approvals.

Release blockers include a non-working claimed mandatory use case, lost committed queue data, duplicate/unauthorized help assignment, failure of the original requirement's threshold, broken fresh-clone setup, and unresolved high-impact evaluation findings. Cosmetic defects may remain only if clearly documented and outside required acceptance criteria.

## Result record template

Use one record per scenario/environment or evaluation finding:

```text
Record ID:
Requirement and use case IDs:
Commit SHA and deployment/configuration version:
Date and operator or anonymous participant ID:
OS, browser/device, Node/backend versions, network:
Preconditions and synthetic test data:
Command or reproduction steps:
Expected result and threshold:
Actual result and measurements:
Verdict: PASS / FAIL / BLOCKED / UNTESTED
Evidence file or stable artifact URL:
Defect/review link and severity:
Fix commit and retest record:
Limitations:
```

Pending data stays pending. A blocked result is not a pass. Preserve the initial failure and the subsequent retest as separate evidence when a fix changes the outcome.

## Rubric completion checklist

| Criterion | Points | Evidence required before final submission |
| --- | ---: | --- |
| Working product | 4 | Fresh-clone proof, independent-device lifecycle demonstration, complete list of delivered and non-working use cases |
| Evaluation | 5 | P1/P2 traceability, acceptance results, measured NFR findings, outside-user feedback, clear report with evidence for each finding |
| Quality and delivery | 2 | Test scope and results, CI runs, actual code review findings and resolutions |
| Documentation | 2 | Student guide and host manual covering every delivered use case; developer guide that another developer can follow |
| Presentation | 3 | Compelling problem/use-case storyline, rehearsed live demo of the released product, truthful fallback materials |
| Total | 16 | Evidence index points to the same tagged release and tested configuration |

The final report should answer each rubric question directly and link the supporting record. Review the repository/release/docs links while signed out or under the grader's expected access so the evidence is actually reachable.
