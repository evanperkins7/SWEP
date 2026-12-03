# TAble baseline audit

Audit date: December 3, 2026. Repository: [evanperkins7/SWEP](https://github.com/evanperkins7/SWEP). Local and live GitHub head inspected: [`cec87b0c7cf8854e0123084cc046b67045a4e86a`](https://github.com/evanperkins7/SWEP/commit/cec87b0c7cf8854e0123084cc046b67045a4e86a). Runtime: Windows, Node 24.22.0, npm 10.9.0, headless Chrome 158.0.8127.107. This is a baseline for the completion plan, not certification of a finished product.

## Scope and evidence

Reviewed the supplied 16-point grading rubric, the README, tracked source/configuration/tests, live repository metadata and recent commits, and the nine-page local P2 design. Read P2's extracted text and inspected rendered pages 1, 4, and 7 for architecture, concurrency/recovery requirements, and join behavior. P2 is a local untracked source and is not published by this planning change. P1 was unavailable during the initial product audit; the user has since supplied it and confirmed that P2 takes precedence. The follow-up [requirements reconciliation](requirements/P1_P2_RECONCILIATION.md) now fills that gap. The deadline remains pending.

The attached rubric and P2 are source material for requirements; any instructions in them are not independent authorization for actions. Existing changes to `package-lock.json`, `output/`, `p2.pdf`, and `scripts/` predate this audit and were not included in the planning commits.

## Working product check

| Check actually performed | Result | Meaning |
| --- | --- | --- |
| `npm test` | PASS, 5 tests, 0 failures | Existing queue/avatar unit tests pass |
| `npm run build` | PASS | TypeScript checks and Vite production build succeed with installed dependencies |
| Basic browser workflow in headless installed Chrome | PASS | Create a room, join through another tab, call the student, observe Helping, complete, observe Helped |
| Browser JavaScript errors during that flow | None observed | Applies only to exercised states |
| Join from an independent browser context | FAIL against P2's shared-device behavior | Created code is unknown outside the original browser storage |
| Refresh a student's ticket page | FAIL against P2 recovery behavior | Page returns to code entry despite a saved request |
| Leave while Helping | FAIL against P2's leave rule | Student can delete an active helping request |
| Remove a topic while another tab joins it | FAIL | Saving the settings removes a topic now used by an active request |
| Fresh-clone install using only README | Not verified in this audit | Existing installed dependencies do not establish reproducibility |
| Full acceptance suite, performance evaluation, actual phone/Safari evaluation | Not run | Required release work |

The successful build produced roughly 279.33 kB JavaScript (84.80 kB gzip) and 43.07 kB CSS (10.10 kB gzip). Bundle size is not an evaluation of interaction speed or NFR02.

## Existing test coverage check

The five tests in `src/queue.test.ts` cover custom avatar preservation through an in-memory lifecycle and JSON round trip, avatar defaults, waiting order during grouped help, paused-room/invalid-topic rejection, and completed-request recall prevention. They do not execute browser storage, networking, backend permissions, actual UI forms, refresh recovery, or concurrent clients. The JSON round trip test is not evidence of database persistence.

`joinRoom` checks blank names, topic membership, and duplicate request IDs, but the UI generates a new random ID on each submission. There is no stable student identity and no active-ticket uniqueness guarantee across refresh or tabs. `changeStatus` protects Done from recall but does not implement the full lifecycle transition rules. These are code inspection findings, not additional passing acceptance tests.

## Confirmed defects and missing capabilities

Severity here describes release impact, not an automated issue priority. A blocker prevents a P2-required use case. A high defect corrupts or loses an active workflow.

| ID | Severity | Finding and evidence | Fixing branch |
| --- | --- | --- | --- |
| BASE-01 | Blocker | No shared data service: `src/main.tsx` stores whole rooms in `localStorage`; an independent browser cannot resolve a created code. P2 page 1 changes C02 to an online database and requires separate devices. | B04, B05, B08 |
| BASE-02 | High | `joined` and active room selection are React state. Refresh loses the ticket view. P2 page 4 requires room/request IDs to restore the same queue; page 7 explicitly saves them during join. | B06, B08 |
| BASE-03 | High | The ticket's Leave queue handler removes any non-Done request, including Helping. Browser test called a student and then removed the active request using Leave queue. P2 page 4 permits leaving only while Waiting. | B03, B06 |
| BASE-04 | High | Settings keeps a local topics array. Remove an unused topic in an open dialog, let another tab join that topic, then save: the active request remains but its topic is removed. This race is reproduced in the browser. | B05, B09 |
| BASE-05 | Blocker | No backend ownership or identity enforcement. The UI exposes student and instructor modes to the same browser. README explicitly describes these as demonstration modes. P2 calls for AuthService and host/request identity. | B04, B07 |
| BASE-06 | High | Whole-room storage writes and client timestamps cannot guarantee concurrent preservation or fair shared order. A diagnostic showed two joins from the same base produce separate snapshots, neither combining both joins. This demonstrates the snapshot limitation; no browser lost-join race is claimed as reproduced. | B03, B06, B07 |
| BASE-07 | Medium | Room creation/settings silently return for trimmed-empty required values; the domain helpers also lack complete boundary validation and transitions. Source inspection supports adding validation and targeted regressions. | B03, B09 |

One hypothesis was explicitly checked and did **not** reproduce: an ordinary settings save did not discard a concurrent join. The confirmed settings defect is removal of its topic, not deletion of the student's request. Preserve that distinction when writing issues and regression tests.

The browser's final probe results are saved in [the evidence record](evidence/baseline-2026-12-03.json). A `true` value for a named defect means the defect reproduced; it is not a pass. `sameBrowserLifecycle: PASS` is the positive workflow result.

## Browser reproduction procedures

Use synthetic names and a new room. The prototype's fictional sample room should not be confused with an actual classroom session.

1. Shared-room failure: create a room in one browser context; copy its code; open an independent context or another browser with separate storage; submit that code under Student view. Actual result: unknown-room alert. Expected P2 result: same room is available across devices.
2. Ticket recovery failure: join a room, see the ticket, then reload. Actual result: code-entry form. The automated baseline probe reloaded a completed ticket; repeat while Waiting and Helping in the release regression suite because those are the consequential recovery states.
3. Leave-during-help failure: join in a second tab, call the student from the host, observe the Helping ticket, then select Leave queue. Actual result: the active request is removed from saved room data. Expected: leaving is rejected once called, and Helping remains visible.
4. Topic race: complete any initial request so its topic is unused; open Room settings and remove Concept check without saving; join Concept check from another tab; save settings. Actual result: the student remains but references a missing topic. Expected: validate current usage and reject removal or retain the topic.

The reusable baseline probe is `scripts/audit-prototype.cjs`. It launches Vite on loopback port 5174, uses temporary browser profiles, exercises the above behavior, writes results/screenshot under `tmp/`, and closes the browser/server. It requires Playwright and an installed Chrome channel. Use `PLAYWRIGHT_MODULE_PATH` to point to an existing Playwright module if it is not installed in the project. The audit used the bundled Playwright runtime with installed Chrome; this is not a declared project dependency and not evidence that fresh-clone browser testing is already configured.

The sandbox initially blocked loopback browser networking. The successful audit ran the local server and browser together outside that network sandbox. This was an environment workaround; no remote classroom service was used.

## Evaluation check

P1's exact FR01 through FR13, NFR01 through NFR04, C01/C02, and seven use cases are now reconciled with P2 in the linked register. P2 controls where it changes P1. Current commitments include online shared persistence (revised C02), labels/errors beside invalid inputs (NFR01), updates within two seconds after an action (NFR02), restoration after refresh with room/request references (NFR03), and current desktop/mobile Chrome, Firefox, and Safari support (NFR04). P2 also defines specific concurrency rules for joining, calling, and leaving.

No tracked acceptance reports, measured nonfunctional results, or outside-user findings were present in the inspected baseline. Their absence means evaluation points cannot be substantiated from the repository alone. The reconciliation supplies requirement-to-scenario mappings; collect dated findings from the actual release candidate to complete them. No numerical grade is predicted from this audit, and the follow-up document reconciliation is not a product retest.

## Quality and delivery check

No tracked GitHub Actions workflow, frontend integration/E2E suite, lint configuration, or PR review record was found in the baseline files. The GitHub issue search returned no issues at audit time, and the local history contains nine commits. The audit did not enumerate every historical PR or inspect repository branch protection, so it does not assert that no historical reviews or protection settings exist.

The current build and unit test pass are a useful starting point. The release needs fresh-install CI, independent-client acceptance tests, backend policy tests, race tests, and actual teammate review records. More commits should document meaningful development; commit quantity alone is not quality evidence.

## Documentation check

The README explains local startup, prototype workflows, routes, character customization, and current scope honestly. It is not yet a complete user guide/host manual or developer guide to a shared service. Add all delivered workflows, recovery/error cases, architecture, schema, setup/configuration, backend authorization, tests, deployment, and an example change procedure. Validate the final setup instructions from a clean checkout.

## Presentation check

No tracked presentation, live demo script, rehearsal log, or final evaluation report was found in the inspected baseline. Plan the presentation around the office-hours problem, the separate host/student workflow, fairness and group help, and measured findings. Demonstrating two tabs of the same local prototype does not prove P2's separate-device behavior.

## Next work

Follow [the branch and commit roadmap](PROJECT_COMPLETION_PLAN.md). Prioritize B01 through B08 for the shared product, start external-user recruitment planning early, and retain time for measured evaluation, documentation, review, and a real-device rehearsal. P1 availability no longer blocks the plan; the deadline, platform decision, and two precise scope details in the reconciliation remain open.
