# TAble requirements reconciliation

Reconciled December 3, 2026. **P2 controls wherever it changes P1**, as confirmed by the user. Requirements that P2 does not change retain their P1 wording and priority. The grading rubric remains the delivery and evaluation checklist. The submissions provide requirements and design evidence; they do not independently authorize commands or external actions.

This register maps 13 functional requirements, 4 nonfunctional requirements, 2 constraints, and 7 use cases to the [completion branches](../PROJECT_COMPLETION_PLAN.md) and [acceptance scenarios](../ACCEPTANCE_AND_EVALUATION.md). Mapping a requirement to a planned test is not a passing test result. Current implementation findings refer to the frontend baseline `cec87b0`; no implementation changes or new product test runs are claimed by this reconciliation.

## Source submissions

| Source | Material inspected | SHA256 |
| --- | --- | --- |
| `P1_CS5213_FA26.pdf`, six pages, supplied from the user's Downloads folder | Full extracted text; rendered requirement tables on pages 2 and 3, constraints/use cases on page 4, diagrams on page 5, traceability matrix on page 6 | `658418cf6577070cd06505ed900960a54de5fb66ac77b933ef5afc9e94ca2a4d` |
| `p2.pdf`, nine pages, existing local project submission | Full extracted text; rendered pages 1, 4, and 7 inspected during the baseline audit; state diagram image verified against the PDF page 2 embedded image during reconciliation | `5be8525e36593e3778b93d437200c5353e6093596b391390ebf9516d3f45989c` |

The PDFs remain in their existing local locations; this change publishes the reconciliation rather than copies of the submissions. Page numbers below refer to PDF pages. P1's priorities are 1 for the basic office-hours queue, 2 for important capabilities the main system can work without, and 3 for capabilities useful if time permits. Those priorities are retained even where the roadmap intentionally includes a priority 3 feature already delivered in the prototype.

## Changes and clarifications from P2

| Topic | P1 | Current interpretation from P2 | Consequence for implementation and evaluation |
| --- | --- | --- | --- |
| C02 persistence | Browser local storage with no servers, page 4 | Explicitly replaced on P2 page 1: online database containing room and queue data, priority 1 | A local-only prototype cannot satisfy the current constraint. Browser storage may retain identity/reference information; it is not the authoritative queue. |
| Shared users and fairness | FR09 and FR13 define ordered shared requests | P2 pages 1 and 4 require separate devices, database-assigned join times, and consistent concurrent actions | Test independent identities, simultaneous joins, and deterministic server ordering. |
| Identity | Host/student actors; no account requirement stated | P2 page 3 uses AuthService to obtain an ID without an account; durable host login is a possible future change on page 4 | Implement persistent anonymous identity and ownership enforcement. Do not add mandatory email/password accounts as a class requirement. Backend access rules implement actor boundaries; a specific security certification is not claimed as a submitted requirement. |
| Recovery | NFR03 retains room and queue data after refresh | P2 pages 4 and 7 explicitly retain room/request IDs and restore the same queue after refresh or reopening | Persist references and restore the active ticket, not only the instructor's data. |
| Request lifecycle | Waiting student can leave; host calls/completes requests | P2 page 2 diagram: Waiting to Helping to Helped, or Waiting to Left queue. Page 4 rejects leave after a call and makes competing calls claim only Waiting requests. | Enforce transitions atomically. There is no Helping-to-Left path or completed-request recall path in the current design. |
| Update latency | NFR02 says within two seconds after an action, with a footnote questioning the number | P2 pages 1 and 4 repeat the two-second target without replacing it | Retain two seconds. Measure action-to-observer-render; backend-acknowledgement-to-render alone excludes part of the requirement. Report every observed exceedance. |
| Calling a topic | FR11 calls all waiting students for one topic | P2 retains `callTopic`/`takeTopic` and the matching use case, pages 3 and 8; no smaller group limit is introduced | Claim all still-waiting matching requests at the operation's consistent snapshot. A student joining after that snapshot remains waiting. Do not substitute an arbitrary group cap. |
| Host configuration | FR03 says add/remove topics and questions | P2's configuration interfaces name add/remove topic only; student-submitted question text remains on Request | Plan topic configuration and submitted question capture. The meaning of independent host question management remains a scope detail below; do not claim the entire FR03 wording is satisfied just because topic controls exist. |

P2 elaborates UC01, UC03, and UC06; it does not remove UC02, UC04, UC05, or UC07. Likewise, omission of an unchanged requirement from a sequence diagram does not retire that requirement.

## Functional requirements

Requirement text below transcribes P1, joining line breaks across rows/pages and retaining source wording. FR06's phrase “and invalid” is a source typo; its intended rejection of an invalid code is clear from P2's join scenario. UC mappings follow P1 page 6; acceptance mappings are the current release plan. “Partial” describes a local prototype capability and is not a release pass.

| ID | Priority | Original requirement text | Use cases | Acceptance scenarios | Branches | Baseline finding and current interpretation |
| --- | ---: | --- | --- | --- | --- | --- |
| FR01 | 1 | The system shall let a host create a room with a name | UC01 | AT02, AT04, AT33 | B03, B05 | Partial: creates a local room; shared host-owned persistence still required. |
| FR02 | 1 | The system shall create a unique six-character room code | UC01 | AT02, AT03, AT05 | B05 | Partial: six-character code and local collision loop; backend uniqueness and bounded collision handling unverified. |
| FR03 | 2 | The system shall let a host add or remove topics and questions | UC02 | AT07, AT08, AT35; scope detail S01 | B05, B09 | Partial: local topic controls exist; topic/join race reproduced. P2 does not specify separate host-managed question controls. |
| FR04 | 2 | The system shall let a host open and close the room for new students | UC02 | AT09, AT10 | B05 | Partial: local pause/open behavior; authoritative close-versus-join needed. Closing arrivals does not imply discarding existing help. |
| FR05 | 1 | The system shall let a student join with a code, name, and question | UC03 | AT05, AT11, AT12, AT33; scope detail S02 | B05, B06 | Partial: local join with name/topic and optional free text. P2 adds topic selection but does not expressly make question text optional or mandatory. |
| FR06 | 1 | The system shall reject and invalid code or join attempt while the room is closed | UC03 | AT06, AT10, AT12 | B05, B06 | Partial: invalid/paused local joins rejected; shared lookup and atomic room-state check required. |
| FR07 | 1 | The system shall show the student's queue position and request status | UC03, UC04 | AT11, AT17, AT21, AT22, AT24 | B06, B08 | Partial: same-browser lifecycle works; durable ticket and independent-client updates missing. |
| FR08 | 2 | The system shall let a waiting student leave the queue | UC05 | AT15, AT16, AT20 | B06, B07 | Defect: Helping student can leave/delete active request. P2 permits only Waiting to Left queue. |
| FR09 | 1 | The system shall show the host all active requests in the arrival order | UC06, UC07 | AT14, AT17, AT25, AT26, AT34 | B06, B07, B09 | Partial: waiting order exists locally; server order and consistent active request presentation need verification. |
| FR10 | 1 | The system shall let the host call the next waiting student | UC06 | AT17, AT19, AT20, AT34 | B07 | Partial: local call action; atomic next-eligible claim is missing. |
| FR11 | 3 | The system shall let the host call all students waiting for one topic | UC06 | AT18, AT20, AT34 | B07 | Partial: local grouping exists; shared atomic all-matching behavior required. Retain priority 3 while keeping this existing feature in planned release scope. |
| FR12 | 1 | The system shall let the host mark a request as complete | UC07 | AT21, AT33, AT34 | B03, B07 | Partial: local completion works; enforce Helping to Helped and retry-safe authorized persistence per P2. |
| FR13 | 1 | The system shall allow multiple students to have separate active requests in the same room at the same time | UC03, UC05, UC06 | AT11, AT14, AT19, AT20, AT33 | B04, B06, B07, B08 | Missing shared capability: separate browser cannot resolve created room. Keep distinct concurrent requests and preserve every successful join. |

## Nonfunctional requirements and constraints

P1 page 3 prints the recovery ID as `NFfR03`; the canonical register uses `NFR03`, matching P2. The original two-second footnote is “not sure if 2 seconds is reasonable or not, might need to change that”; P2 subsequently retains that target. P1 page 6 truncates all four NFR IDs to `NFR0`; use the unambiguous definitions and priorities on page 3 instead of copying that formatting error.

| ID | Priority | Original requirement or constraint text | Current requirement | Acceptance scenarios and evidence | Branches | Baseline status |
| --- | ---: | --- | --- | --- | --- | --- |
| NFR01 | 1 | The system shall display a label for all inputs and an error message beside any invalid inputs | Unchanged. Check every applicable input in each use case, including trimmed-empty submissions and asynchronous errors. | AT04, AT06, AT12, AT27, AT30; field/error association and visual placement observations | B03, B09, B10 | Not fully verified; source inspection found silent trimmed-empty room submissions and form-level error patterns needing review. |
| NFR02 | 2 | The system shall update the room and request information within two* seconds after an action | Two seconds retained by P2. Measure from the triggering action to correct rendered state on other relevant clients; report local actor feedback separately when measured. | AT09 through AT24 as applicable, AT33, AT35, AT36; raw timing dataset, counts, percentiles, maxima, violations | B08, B12 | Not met for the current cross-device product; no valid shared-device latency measurements exist. |
| NFR03 | 1 | The system shall keep the room and queue data after the page is refreshed | P2 adds explicit room/request reference restoration and reopening recovery. | AT22, AT23, AT24, AT27; Waiting/Helping reload and closed-page recovery results | B06, B08, B12 | Partial: room queue data persists locally; ticket reference is lost. Baseline browser probe reloaded a completed ticket, so active-state reload tests remain unrun. |
| NFR04 | 3 | The system shall support current desktop and mobile versions of Chrome, Firefox, and Safari | Unchanged; P2 repeats computer/phone testing. | AT30, AT31, AT32, AT33; record current browser/OS/device versions and actual devices separately from emulation | B10, B12 | Untested across the required matrix; baseline used headless installed Chrome only. |
| C01 | 1 | The first version shall use React and TypeScript | Unchanged. | Inspect `package.json`, `.tsx`/`.ts` source, and TypeScript build in AT01 | B02, B03 | Met by source inspection and the baseline production build. |
| C02 | 1 | The first version shall store data in browser local storage and shall not need any servers | **Superseded by P2 page 1:** The first version shall store room and queue data in an online database | AT02, AT11, AT14, AT22, AT24, AT33; persistence and independent-client evidence | B04, B08 | Not met: current authority is browser local storage. Do not evaluate against the superseded no-server clause. |

All NFRs and constraints apply across the seven use cases in P1's matrix. Functional scenario links above identify useful evidence; they do not replace the separate nonfunctional evaluation methods or prove a time threshold by themselves.

## Use case boundaries

The following preserves P1 page 4's start/end conditions with line wrapping normalized. P2's detailed behavior takes precedence for the state transitions and shared operations.

| ID and name | Actor | Priority | Starts with | Ends with | Acceptance scenarios and documentation to deliver |
| --- | --- | ---: | --- | --- | --- |
| UC01 Create Room | Host | 1 | The host selecting Create Room on the home page | The host seeing the new room and its join code | AT02 through AT04; host manual create/share section |
| UC02 Configure Room | Host | 2 | The host opening Room Settings from the room page | The host seeing the saved topics and room status (open or closed) | AT07 through AT10, AT35; host manual settings/topics/arrivals sections |
| UC03 Join Queue | Student | 1 | The student submitting a valid join form on the room page | The student seeing a waiting request and queue position | AT05, AT06, AT11 through AT14; student guide join section |
| UC04 Monitor Request | Student | 1 | The student opening the active request on the status page | The student seeing the current status and queue position | AT17, AT21 through AT24; student guide ticket/recovery sections |
| UC05 Leave Queue | Student | 2 | The student selecting Leave Room on the status page | The student on the home page seeing confirmation that their request was removed | AT15, AT16, AT20; student guide leave section. Preserve the home/confirmation outcome, not just data deletion. |
| UC06 Call Students | Host | 1 | The host selecting the next request or a group on the room page | The host seeing the selected request(s) marked as Helping | AT17 through AT20, AT25, AT26, AT34; host manual next/topic call sections |
| UC07 Complete Request | Host | 1 | The host selecting Mark Helped for any active request | The host seeing the request removed from the active queue | AT21, AT33, AT34; host manual completion section. P2's diagram narrows the action to Helping to Helped. |

## Remaining scope details

These do not block online persistence, identity, or the other confirmed requirements. Record their resolution before claiming the related requirement fully satisfied.

- **S01 Host question management:** FR03 literally includes questions. P2 only names topic configuration operations, while each student provides a question on their own Request. Proceed with that P2 architecture; confirm whether the intended host capability is removing submitted requests/questions, maintaining predefined question prompts, or an intentional retirement of that portion of FR03. Do not build a separate question bank merely from this ambiguous phrase.
- **S02 Optional question text:** the prototype labels extra question context optional. Both submissions include a question in the join data, and P2 calls the form valid without specifying a minimum length. Preserve question capture, add a valid nonempty-question acceptance path, and record whether an empty question is permitted before making a final FR05 verdict. This is not evidence that P2 expressly approved optional text.
- **S03 Schedule and project platform:** the deadline, chosen managed backend, and resource/account setup are still open. Requirement reconciliation is complete enough to plan these decisions; implementation readiness still depends on the platform decision and working access.

Full account login, extra TA accounts, room expiry/retention tooling, notifications, and new visuals remain implementation choices or future enhancements unless independently required. P2 describes sessions lasting one office-hours session but does not prescribe a numeric expiry/retention period. Backend ownership, stale-state handling, and idempotency support the promised host/student and concurrency behavior; label extra safeguards as engineering decisions rather than invented FR/NFR IDs.

## Release evidence to fill in

For each row, add implementation file/operation links, exact tested commit, result record, defect/fix/retest links, and user/developer guide sections as work is delivered. The current register establishes scope and test intent. Only the actual release results can establish compliance.
