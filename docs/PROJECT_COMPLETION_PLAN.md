# TAble project completion plan

This roadmap describes the starting point. See the [branch status](IMPLEMENTATION_STATUS.md) and [evaluation report](evaluation/REPORT.md) for work delivered and evidence still outstanding.

Prepared December 3, 2026 for the CS 5213 software project. Baseline: [`cec87b0`](https://github.com/evanperkins7/SWEP/commit/cec87b0c7cf8854e0123084cc046b67045a4e86a).

TAble has a working frontend prototype, but it does not yet implement the shared, concurrent classroom system described in P2. Complete the shared queue and recovery behavior first, then collect evaluation evidence and finish the submission materials. The roadmap below contains **16 implementation branches and 96 proposed commits**, with explicit dependencies and completion gates.

These commits describe future work. This plan does not claim that features, evaluations, reviews, or test results already exist. See [the baseline audit](BASELINE_AUDIT.md) for checks actually performed, [the requirements reconciliation](requirements/P1_P2_RECONCILIATION.md) for the current scope, and [the acceptance plan](ACCEPTANCE_AND_EVALUATION.md) for the release gates.

## Requirements and scope

The supplied rubric awards 16 points: working product 4, evaluation 5, quality and delivery 2, documentation 2, and presentation 3. Evaluation and presentation need deliberate work alongside implementation.

P2 is available locally as `p2.pdf`; it is not tracked in the baseline GitHub repository. Its key commitments are a shared online database, separate host and student devices, updates within two seconds, fair queue ordering during concurrent operations, persistent room/request identity, and desktop/phone compatibility. It describes anonymous identity without requiring accounts, while durable host account login is a possible later extension. Preserve that distinction when implementing access control.

P1 has now been reconciled with P2 in the linked register: 13 functional requirements, 4 nonfunctional requirements, 2 constraints, and 7 use cases. Per the user's direction, P2 controls where it changes P1; unchanged P1 wording and priorities remain in force. C02's local-storage/no-server clause is superseded by the online-database requirement. NFR01 specifically requires labels and errors beside invalid inputs; NFR02 retains two seconds after an action. The deadline is still pending. ADR 0001 now records the P2 implementation decisions for FR03 and FR05: configure topics without an independent question bank, and require nonempty question text. The original wording is retained in the reconciliation for evaluation transparency.

Required release scope, based on currently available evidence:

- Create a room and share a unique code; configure topics and open/close arrivals.
- Join from another device with a name, topic, and captured question; receive a durable ticket. Whether question text may be empty remains scope detail S02.
- Show the same queue, position, and state to host and students.
- Let a waiting student leave; handle a simultaneous call consistently.
- Call next or all students waiting for a topic; complete active help without duplicate assignment.
- Restore identity, active room, and ticket after refresh; recover after disconnect.
- Enforce host and student permissions in the backend.
- Demonstrate all delivered workflows through automated acceptance tests and independent user sessions.

Keep the existing avatars, dashboard, Common Table, and round room. Verify that they render the same authoritative state. Defer email/SMS notifications, LMS integration, advanced analytics, multiple host accounts, new visual themes, and additional gamification; neither supplied submission requires them. Retain the original priority levels: FR11/topic groups and NFR04/browser compatibility are priority 3, but remain in this release plan. Paid hosting and account provisioning depend on available project resources; B01 records the selected platform and access needs.

## Branch order and delivery gates

Create each branch from current `main` after its prerequisites merge. Use one PR per branch. Small teams can follow the numbered order; independent documentation and evaluation preparation can proceed earlier without inventing results.

| Branch | Dependency | Main result | Commit count |
| --- | --- | --- | ---: |
| B01 `codex/requirements-baseline` | Planning branch | Exact requirements, architecture decision, evidence register | 6 |
| B02 `codex/reproducible-build-ci` | B01 | Fresh setup and automated checks | 6 |
| B03 `codex/domain-and-service-boundaries` | B02 | Testable rules, controllers, repository interfaces | 6 |
| B04 `codex/shared-data-and-identity` | B03 | Shared persistence, stable identity, backend permissions | 6 |
| B05 `codex/room-management` | B04 | Authoritative room creation, topics, and arrivals | 6 |
| B06 `codex/student-ticket-lifecycle` | B05 | Durable join, status, leave, and recovery | 6 |
| B07 `codex/atomic-host-queue-actions` | B06 | Fair and atomic call/complete operations | 6 |
| B08 `codex/realtime-and-recovery` | B07 | Live updates, reconnection, consistent views | 6 |
| B09 `codex/browser-regressions` | B08 | Validated inputs and core browser regression fixes | 6 |
| B10 `codex/accessibility-and-browser-support` | B09 | Keyboard, mobile, and browser compatibility | 6 |
| B11 `codex/acceptance-and-concurrency-tests` | B10 | Independent-client workflow and race coverage | 6 |
| B12 `codex/nonfunctional-evaluation` | B11 | Measured latency, load, resilience, access isolation | 6 |
| B13 `codex/external-user-evaluation` | Preparation after B01; sessions after B11 | Outside-user findings and fixes | 6 |
| B14 `codex/user-and-developer-docs` | Outline after B01; final after B12 and B13 | Complete user and developer documentation | 6 |
| B15 `codex/review-and-release-candidate` | B12, B13, B14 | Reviewed, reproducible release candidate | 6 |
| B16 `codex/demo-and-submission` | B15 | Evidence-backed report, demo, final release | 6 |

Gate 1, after B02: a new checkout can install, test, build, and run using the README. Gate 2, after B08: a host and students in independent browser sessions complete the classroom workflow with recovery. Gate 3, after B13: functional and nonfunctional results plus real user findings are recorded. Gate 4, after B16: tagged code, docs, report, evidence, and demonstration agree.

## Commit backlog

Each numbered item is a proposed commit message followed by its acceptance condition. Split or combine only when that improves reviewability; do not create empty commits to reach a number. A commit should build on its parent and contain the validation needed for its change.

### B01 Requirements baseline

Goal: establish exactly what must be delivered. Likely files: `docs/requirements/`, `docs/architecture/`, `docs/evidence/`.

1. `docs: capture rubric criteria and submission checklist` - every rubric question maps to an artifact, owner role, and completion gate.
2. `docs: reconcile P1 requirements with P2 changes` - the planning branch now supplies the reconciliation register with original wording/priorities, P2 precedence, C02 replacement, and scenario mappings. Review and maintain it during implementation; resolve S01 and S02 before the affected compliance claims.
3. `docs: map delivered use cases to acceptance scenarios` - connect each requirement to implementation locations, test IDs, evidence paths, and status.
4. `docs: record current defects and missing capabilities` - preserve baseline reproductions, severity, and planned fixing branches.
5. `docs: select shared persistence and authentication approach` - an architecture decision names one managed database, anonymous identity approach, atomic operations, live updates, backend permission model, local testing, deployment steps, and resource constraints. Avoid adding a custom server unless the selected service needs one.
6. `docs: define release gates and evidence ownership` - assign team members and reviewer rotation when confirmed; add the actual deadline and work backwards from evaluation and demo rehearsal.

Exit: scope is traceable; remaining scope details have explicit status. P1 availability no longer blocks this work. Choose the shared platform and record the remaining decisions before implementation depends on them; full compliance still requires actual release evidence.

### B02 Reproducible build and CI

Goal: make the README sufficient for another person to run the software. Likely files: `package.json`, lockfile, `.github/workflows/`, `.env.example`, `README.md`.

1. `chore: declare supported Node and package manager versions` - choose and record the runtime used locally and in CI; reconcile the existing lockfile modification deliberately.
2. `chore: add documented environment configuration` - include safe example values, validation messages, and a clear local testing path without secrets.
3. `chore: add typecheck lint and format commands` - introduce appropriate tooling with a clean baseline and explicit commands.
4. `ci: run clean install typecheck tests and production build` - pull requests produce visible pass/fail checks from a clean runner.
5. `ci: prepare isolated backend test environment` - CI can start and reset the chosen database emulator or isolated test service without production data.
6. `docs: verify setup from a clean checkout` - an actual fresh install, test, build, and launch is recorded with OS, versions, and commands; fix missing README steps.

Exit: clean-clone evidence exists and the documented commands pass. An existing `node_modules` directory is insufficient proof.

### B03 Domain and service boundaries

Goal: match P2's separation of pages, use-case logic, data rules, and persistence without rewriting the artwork. Likely files: `src/domain/`, `src/controllers/`, `src/repositories/`, `src/main.tsx`.

1. `refactor: extract room topic and request domain types` - define stable IDs, ownership, server order, and states independently of React.
2. `feat: enforce allowed request state transitions` - follow P2 page 2: Waiting can become Helping or Left queue; Helping can become Helped; terminal states cannot be recalled. Map these names explicitly to stored enums.
3. `feat: validate room topic and join commands` - share validation rules while keeping backend validation authoritative; trim fields and enforce boundaries.
4. `refactor: define room request and identity interfaces` - interfaces represent atomic use-case operations and subscriptions, rather than whole-room overwrite APIs.
5. `refactor: move room and queue workflows into controllers` - UI event handlers call controllers instead of rebuilding stored room snapshots.
6. `test: cover queue ordering validation and transition rules` - add meaningful tests for equal timestamps, deterministic tie breaking, invalid IDs, immutability, and permitted transitions; retain existing avatar tests.

Exit: pure rules can be tested without rendering, and database-specific code has a narrow boundary. Map P2 class responsibilities to modules; do not require class syntax merely to match a drawing.

### B04 Shared data and identity

Goal: independent devices share persistent data with enforceable ownership. Likely files: backend schema/rules/migrations, `src/repositories/`, `src/services/`.

1. `feat: add shared room topic and request schema` - record room owner, room state, request owner, topic reference, order, and lifecycle metadata; indexes support room-scoped reads.
2. `feat: persist anonymous host and student identity` - normal refresh and reopen restore the same backend identity without mandatory accounts, as P2 describes.
3. `feat: enforce backend room ownership rules` - only the host may change its room, topics, or host queue operations; changing a frontend mode grants no permissions.
4. `feat: enforce backend request ownership rules` - students can submit and act only on their own permitted requests; explicitly define which queue fields are shared and which question details are private.
5. `feat: implement persistent repository adapters` - controllers use the chosen service; shared mode never silently falls back to local-only writes.
6. `test: verify persistence and backend access policies` - use the real testing backend with host A, host B, student A, student B, and unauthenticated/expired sessions.

Exit: a room survives page closure and appears to a separate authorized client; forged host actions fail at the backend. A room code alone is not host authority.

### B05 Room management

Goal: complete the room management use cases with shared state.

1. `feat: create shared rooms with unique join codes` - enforce uniqueness at persistence, retry collisions with a bound, and return understandable failures.
2. `feat: resolve room codes across independent devices` - normalize input and distinguish unknown, closed, expired, and unavailable rooms without revealing host authority.
3. `feat: update room details without overwriting requests` - apply metadata patches against current state; concurrent joins and help status remain intact.
4. `feat: validate topic edits against current active requests` - adding/removing topics is authoritative; deleting a topic newly used by another client fails cleanly.
5. `feat: enforce open and closed arrivals on shared rooms` - check room state in the same authoritative operation as joining; agree whether existing help can continue.
6. `test: cover room lifecycle and concurrent topic edits` - cover code collisions, invalid names, topic limits, joins during edits, and close-versus-join.

Exit: creating, sharing, editing, and closing a room work from separate clients, and settings cannot invalidate active requests.

### B06 Student ticket lifecycle

Goal: a student can join, track, recover, and leave a request.

1. `feat: join shared queues with server assigned order` - do not trust client clocks or requested status; assign a stable tie breaker.
2. `feat: make join requests idempotent per student and room` - retries and double clicks return the same active ticket; define repeat visits after terminal states.
3. `feat: display authoritative student status and position` - waiting counts and position come from the same defined queue order as host views.
4. `feat: restore active room and ticket after refresh` - persist only the required reference and identity information, reconcile missing/expired requests, and never resurrect terminal requests.
5. `fix: allow students to leave only while waiting` - enforce the transition in the backend; a call-versus-leave race has one legal outcome and clear UI feedback. On successful leave, return to the home entry point and confirm removal as UC05 specifies.
6. `test: cover student join leave and ticket restoration` - verify avatar preservation, duplicate suppression, reload while waiting/helping, and unavailable tickets.

Exit: refresh does not strand an active request or encourage duplicate joining. Leaving an active help session cannot silently delete it.

### B07 Atomic host queue actions

Goal: fulfill P2's fairness and concurrency commitments.

1. `feat: claim the next waiting request atomically` - the backend selects the earliest eligible request under the documented ordering rule.
2. `feat: claim waiting topic groups atomically` - FR11 calls all students waiting for the topic at the operation's consistent snapshot; only those still-waiting requests transition. Later arrivals remain waiting; do not substitute a bounded subgroup without a recorded scope change.
3. `feat: complete only active helping requests` - completion is authorized, retry-safe, and terminal.
4. `fix: resolve competing host actions without double calls` - two sessions of the room owner cannot both claim the same request; document the loser behavior.
5. `feat: integrate shared queue actions in every host view` - dashboard, Common Table, and round room use the same controller operations and display real failures.
6. `test: cover atomic queue action races` - exercise call/call, call/leave, group/single, complete/retry, and empty queues against the backend.

Exit: no lost request, duplicate claim, unfair client-clock ordering, or illegal status transition in the race suite.

### B08 Realtime and recovery

Goal: all clients observe committed changes and recover predictably.

1. `feat: subscribe to room and request updates` - listen only to the active room and owned ticket; dispose listeners on navigation and unmount.
2. `feat: show connection loading and stale state` - distinguish loading, empty, disconnected, denied, and unavailable states.
3. `feat: reconcile the queue after reconnect` - fetch an authoritative snapshot and reconcile missed changes before accepting conflicting writes.
4. `fix: prevent repeated writes during pending commands` - use operation IDs and pending controls; retry safe operations without double execution.
5. `fix: preserve active room and ticket across navigation` - browser history, direct links, switching rooms, refresh, and expired links select the correct context.
6. `test: verify independent clients and reconnect behavior` - clients with isolated storage observe joins, leaves, calls, and completions without manual refresh.

Exit: the cross-client lifecycle passes and recovery loses no committed operations. Measure the two-second requirement formally in B12.

### B09 Browser regressions

Goal: close remaining correctness gaps in actual user flows.

1. `fix: report whitespace and boundary validation errors` - NFR01 requires labels for all inputs and errors beside invalid inputs. Room and join forms must identify affected fields, including trimmed-empty submissions; a generic form toast alone is insufficient.
2. `fix: validate saved references and legacy local data` - handle malformed storage without crashing or replacing real shared data with fictional students.
3. `fix: keep queue order and counts consistent across filters` - searching and grouping never change authoritative positions or call the wrong students.
4. `fix: reconcile selection when queues and pages change` - handle 0, 1, 8, 9, 16, and 50 requests, including completion of the last request on a page.
5. `fix: handle clipboard network and expired room failures` - provide actionable feedback and preserve the student's place where the backend operation succeeded.
6. `test: add browser regressions for confirmed defects` - lock down the settings-topic race, ticket refresh, leave-during-help, and any new defects before closing them.

Exit: each confirmed bug has a reproduction, fixing commit, and test at the layer where it occurs. Avoid unrelated cosmetic changes here.

### B10 Accessibility and browser support

Goal: users can complete the same use cases with keyboard input and small screens.

1. `fix: complete keyboard navigation and dialog focus` - verify entry focus, tab order, Escape, focus return, and character selection.
2. `fix: expose form errors and live queue changes accessibly` - label controls and describe ticket updates without excessive announcements.
3. `fix: make queue state readable without color alone` - preserve textual topic/state information, contrast, and zoom readability.
4. `fix: support mobile layouts and touch targets` - verify student and host paths at documented phone/tablet widths without blocked controls or unintended horizontal scrolling.
5. `test: add automated accessibility checks for core screens` - run checks on rendered states and document manual keyboard and screen-reader observations separately.
6. `test: record desktop and phone browser compatibility` - run Chromium, Firefox, and WebKit automation; perform actual Safari and phone checks where available. WebKit emulation is not proof of actual Safari testing.

Exit: a keyboard-only user and a phone user can finish the main workflows. Record unavailable platforms as untested.

### B11 Acceptance and concurrency tests

Goal: turn the acceptance matrix into an executable release gate. Likely files: `tests/e2e/`, backend integration tests, CI workflow artifacts.

1. `test: add isolated browser fixtures and deterministic seeds` - create separate host/student identities and rooms per test; teardown only test data.
2. `test: cover host create edit and room closure workflows` - verify both successful actions and invalid/stale requests against visible UI and persistence.
3. `test: cover student join leave call and completion workflows` - run full host-plus-student flows in independent browser contexts.
4. `test: cover ticket reload direct links and reconnect` - recover while Waiting and Helping, navigate Back/Forward, and handle deleted/expired tickets.
5. `test: stress simultaneous joins and host command races` - retain all successful joins and verify uniqueness, ordering, atomic claims, and valid terminal states.
6. `ci: retain acceptance reports screenshots and failure traces` - record commit SHA, environment, failed scenario IDs, and artifacts; do not treat retries as proof that a flaky test passed reliably.

Exit: every in-scope requirement has at least one relevant passing acceptance scenario, with negative and race paths where material. Rerun after fixes; distinguish passed, failed, blocked, and untested.

### B12 Nonfunctional evaluation

Goal: measure the requirements instead of asserting that the system feels fast or reliable.

1. `test: instrument action to visible update latency` - correlate the triggering user action to each relevant observer rendering the resulting state; use a single monotonic clock where possible. Record backend acknowledgement as an intermediate timing point, not the start of the two-second requirement.
2. `test: measure updates under 10 25 and 50 active requests` - capture raw samples, participants/clients, network, warmup, sample counts, percentiles, maxima, and threshold violations.
3. `test: evaluate disconnect retry and persistence recovery` - controlled network interruption and restart/refresh preserve committed data and identity references.
4. `test: verify queue isolation and forged command rejection` - test backend permissions and room separation, not only hidden buttons.
5. `docs: record accessibility usability and compatibility results` - attach methods, tested configurations, failures, and precise limits of browser automation.
6. `docs: publish nonfunctional findings against requirement targets` - NFR02 retains two seconds after an action under P1/P2; report every exceedance. Evaluate NFR01's field labels/errors, NFR03's durable recovery, and NFR04's current desktop/mobile Chrome, Firefox, and Safari support against the reconciliation. Do not substitute a percentile for the two-second requirement.

Exit: each NFR has a method, environment, measurements, finding, and limitations. Do not label provisional targets as class requirements.

### B13 External user evaluation

Goal: obtain actual evidence from people outside the team. Likely files: `docs/evaluation/`, anonymized result tables, linked defect records.

1. `docs: prepare external user task protocol` - use create/share/join/track/leave/group-help/recover tasks with consistent instructions and observation fields.
2. `docs: prepare participant and feedback records` - target 3 to 5 outside participants including an instructor/TA perspective and student perspectives; this is a planning target, not a rubric minimum.
3. `docs: record observed task completion and user feedback` - team members recruit/run sessions; record dates, device/browser, assistance, errors, time, and feedback. Do not fabricate quotes or send invitations automatically.
4. `docs: triage external evaluation findings` - distinguish observed behavior, participant opinion, severity, proposed changes, and scope decisions.
5. `fix: resolve critical issues found by external users` - use regression tests and focused commits; split this item further if participants uncover multiple independent defects.
6. `docs: record retest outcomes and remaining usability limits` - repeat affected tasks after fixes and trace each finding to its resolution or documented deferral.

Exit: real outside-team use has occurred, and the report explains what happened. Templates alone do not satisfy the rubric.

### B14 User and developer documentation

Goal: users can operate every delivered use case and another developer can change the system.

1. `docs: write fresh clone setup and troubleshooting guide` - include prerequisites, configuration, local services, run/build/test commands, production differences, and reset steps.
2. `docs: write student user guide for every delivered workflow` - joining, avatars, ticket position/status, leaving, refresh, disconnect, and invalid/closed codes are covered.
3. `docs: write host user manual for every delivered workflow` - room creation/settings, code sharing, topics, opening/closing, next/group calls, completion, and both visual views are covered.
4. `docs: explain architecture schema and backend permissions` - show P2 responsibilities, implementation modules, operations, ordering rules, transitions, and intentional deviations.
5. `docs: document developer testing and change workflow` - explain how to add a topic rule or queue operation, run integration tests, migrate schema, and review backend policies.
6. `docs: publish known limitations and operations instructions` - document identity recovery limits, retention rules, expiry, deployment, logs, backup/restore if supported, and demo data reset; distinguish supported features from proposals.

Exit: another person follows setup from scratch, and every delivered use case has a documentation link in the traceability matrix.

### B15 Review and release candidate

Goal: establish a reviewable release with reproducible evidence.

1. `docs: record focused domain and concurrency review` - a teammate reviews ordering, atomicity, transition rules, retries, and stale state; retain findings with code links.
2. `docs: record backend access and data handling review` - review identity, ownership, shared question visibility, production configuration, and retention behavior.
3. `docs: record frontend accessibility and documentation review` - compare actual workflows to both user guides and the developer guide; record actual findings, including no-finding reviews.
4. `fix: resolve release blocking review findings` - give each independently fixed defect its own commit and regression coverage; link the review and verification.
5. `test: verify release candidate from a clean checkout` - run the documented install and full suite against the final schema/config; capture commit and environment, then have another developer repeat setup.
6. `docs: assemble release candidate evidence index` - list exact test runs, review outcomes, requirement verdicts, open defects, deployment URL if available, and candidate commit.

Exit: no unresolved release blocker and all claimed mandatory workflows pass. Create a release candidate tag after the branch merges and checks succeed; do not tag untested code.

### B16 Demo and submission

Goal: make the final presentation and report prove the same delivered behavior.

1. `docs: write evaluation report with traceable findings` - structure around P1 compliance, acceptance results, NFR results, external users, review findings, and remaining limitations.
2. `chore: add safe resettable demonstration data` - deterministic rooms and fictional students are isolated from real sessions and removable through documented tooling.
3. `docs: script the main live demonstration` - tell the problem-to-solution story, show host and separate student devices, join, next/group call, complete, refresh/recover, and arrivals closure; tailor duration to the class time limit.
4. `docs: prepare presentation with real product evidence` - include a readable architecture explanation, test/evaluation findings, user feedback, and honest limitations; use actual screenshots and results.
5. `docs: record rehearsal timings and fallback procedure` - rehearse the tagged candidate with actual devices; prepare a truthful recorded fallback and verified setup steps for network failure.
6. `docs: finalize submission links and rubric checklist` - link release tag, repository, setup, guides, report, evidence, slides, demo instructions, and open limitations. Create the final tag only after this commit merges and checks pass.

Exit: a grader can locate every artifact, run the product, follow the report evidence, and observe the main use cases working.

## GitHub workflow and commit policy

The baseline has nine commits and no issues returned by the audit query. Start with a clear history from the current code; preserve existing commits and dates.

- Use one issue per branch as a work package, with acceptance criteria, dependencies, owner, reviewer, and rubric/requirement links. Create smaller defect issues when fixes need independent tracking.
- Create only branches ready for active work. The planning branch and the 16 implementation branches have different purposes; do not pre-create 16 empty branches.
- Make each real change a small descriptive commit. Include its tests when they establish correctness. For a reproduced bug, first establish the failure, then fix it and verify the original flow; keep the completed commit usable.
- Open the PR early as a draft. Its body names the problem, final behavior, validation, requirement IDs, evidence, and remaining risks. A teammate records actual review findings before merge.
- Preserve individual meaningful commits using a merge commit or rebase merge if repository settings and team policy allow it. Squash merging collapses the visible branch history; choose deliberately if individual commits are important to the class.
- Use green CI as a merge gate, resolve conversations, and rerun affected acceptance scenarios after conflict resolution. Branch protection configuration is a repository settings task, not a substitute for tests.
- Do not count generated files, empty commits, backdated activity, or fabricated contributions as development evidence. Ninety-six is the planned decomposition; the actual count should follow the work.

## Evidence and artifact layout

Keep source documentation under `docs/`. A suggested final layout is:

```text
docs/
  requirements/                 exact P1 text, P2 changes, traceability
  architecture/                 decisions, schema, responsibilities
  guides/                       student guide and host manual
  development/                  setup, tests, migrations, deployment
  evaluation/                   protocol, participant findings, report
  reviews/                      findings and resolutions
  evidence/                     manifest, result summaries, raw measurements
  presentation/                 storyline, demo script, rehearsal record
```

Store large videos, full browser traces, and CI reports as release/CI artifacts and index them by stable links. Do not commit participant identities, credentials, or actual classroom questions. Every result should identify the tested commit, date, environment, command/procedure, expected result, actual result, verdict, and artifact location.

## Scheduling once the deadline is known

Use effort estimates after the team selects its backend and resolves the remaining scope details. A preliminary allocation of remaining team effort is 10% scope/setup, 40% shared functionality and recovery, 25% testing/evaluation/review, 15% documentation/report, and 10% presentation/rehearsal. These are allocations, not a promised schedule.

Arrange outside users early and draft guides while features are built. Freeze features before final evaluation so findings can still be fixed and retested. Reserve the final work session for a fresh clone, artifact-link verification, actual-device demo rehearsal, and submission. If time compresses, cut optional features and additional visual polish before cutting the shared queue, evaluation, documentation, or demo evidence.
