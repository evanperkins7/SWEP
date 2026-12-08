# Release code review

Two independent AI-assisted reviews examined changes from `cec87b0` through `4f3a3b9`. One evaluated repository standards and maintainability. The other checked P2 behavior. Human teammate review remains open on the draft pull requests.

## Standards

| Finding | Change and verification |
| --- | --- |
| Concurrent settings edits could silently overwrite a newer host edit. | Added a revision to room settings and reject a stale revision inside the transaction. A two-tab browser test checks that the host sees the conflict and the first edit survives. [Fix](https://github.com/evanperkins7/SWEP/commit/82ba50c) |
| Each owned room subscribed to its full private record. A fallback could expose the wrong room's controls while switching. | The sidebar reads course and open state. Only the selected room subscribes to private details. Commands wait for that room. [Fix](https://github.com/evanperkins7/SWEP/commit/82ba50c) |
| Prototype tests still allowed a waiting request to jump straight to completed. | Removed unused prototype mutations and moved five regression cases onto the shared domain. The suite now rejects early completion and recall after completion. [Regression cases](../../src/queue.test.ts) |

## Spec

| Finding against P2 | Change and verification |
| --- | --- |
| A host tab could overwrite a student tab's saved ticket in the same profile. | Split host and student reference updates while retaining legacy storage reads. A regression saves a student ticket, switches the host room and reloads the ticket. [Fix](https://github.com/evanperkins7/SWEP/commit/656af3f) |
| Opening the base URL for a saved ticket could land the student on the host dashboard. | The base URL now restores Student view for a stored ticket. The browser scenario closes the page, opens the base address and sees the Helping ticket. [Fix](https://github.com/evanperkins7/SWEP/commit/656af3f) |
| An action could apply to an owned room other than the selected one. | Removed the fallback and gated actions on the selected room. [Fix](https://github.com/evanperkins7/SWEP/commit/82ba50c) |
| The host read private details for every owned room when P2 only needs the active room. | Scoped private subscriptions to the selection. Sidebar updates use public fields. This is the same correction flagged by the standards review. [Fix](https://github.com/evanperkins7/SWEP/commit/82ba50c) |

The [emulator suite](../../tests/integration/backend.test.ts) independently exercises ownership, private question visibility, competing claims and operation replay. The [acceptance results](ACCEPTANCE.md) identify the browser and domain checks. The team can record the human reviewer's PR, findings and verification in this document once the review takes place.
