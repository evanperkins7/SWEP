# TAble implementation status

P2 is the source of truth. Implementation starts from planning commit `1814d71` in a clean managed worktree; existing uncommitted source-checkout files remain untouched. Branches are stacked for review rather than merged into the default branch without teammate review. Record real checks below as work proceeds.

| Branch | State | Evidence |
| --- | --- | --- |
| B01 requirements baseline | Complete, draft PR #1 | Reconciled register, glossary, ADR 0001, release checklist; original source checkout preserved |
| B02 reproducible build and CI | Complete; local and CI passed | Windows clean npm ci plus lint, format, typecheck, 8 tests, production build passed at e7f9316. CI configured for Windows/Linux. Backend emulator verification follows B04. |
| B03 domain and controller modules | Complete; local and CI passed | 17 tests, lint, format, typecheck, production build passed at 653a56f. Shared backend and UI integration follow. |
| B04 shared data and identity | Complete; local and CI passed | At eccd9dd: lint/format/typecheck, 17 unit/controller tests, frontend/functions builds, and 5 real emulator integration tests passed. |
| B05 room management | Complete locally; CI pending | Shared UI wiring, 4 independent-browser acceptance scenarios passed; 17 unit/controller tests and builds passed. Stable tested code is mirrored to codex/p2-integration. |
| B06 student ticket lifecycle | Pending | |
| B07 atomic host actions | Pending | |
| B08 realtime and recovery | Pending | |
| B09 browser regressions | Pending | |
| B10 accessibility and browsers | Pending | |
| B11 acceptance and races | Pending | |
| B12 nonfunctional evaluation | Pending | |
| B13 outside users | Pending human sessions | No participants have been recruited or observed |
| B14 guides and developer docs | Pending | |
| B15 review and release candidate | Pending teammate review | |
| B16 demo and submission | Pending deadline and rehearsal | |

Human inputs still needed later: submission deadline, teammate review, outside-user participation, and production Firebase project access if an online deployment is requested. These do not block the local shared implementation and emulator tests.
