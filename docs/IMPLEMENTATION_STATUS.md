# TAble implementation status

P2 is the source of truth. Implementation starts from planning commit `1814d71` in a clean managed worktree; existing uncommitted source-checkout files remain untouched. Branches are stacked for review rather than merged into the default branch without teammate review. Record real checks below as work proceeds.

| Branch | State | Evidence |
| --- | --- | --- |
| B01 requirements baseline | Complete, draft PR #1 | Reconciled register, glossary, ADR 0001, release checklist; original source checkout preserved |
| B02 reproducible build and CI | Complete; local and CI passed | Windows clean npm ci plus lint, format, typecheck, 8 tests, production build passed at e7f9316. CI configured for Windows/Linux. Backend emulator verification follows B04. |
| B03 domain and controller modules | Complete; local and CI passed | 17 tests, lint, format, typecheck, production build passed at 653a56f. Shared backend and UI integration follow. |
| B04 shared data and identity | Complete; local and CI passed | At eccd9dd: lint/format/typecheck, 17 unit/controller tests, frontend/functions builds, and 5 real emulator integration tests passed. |
| B05 room management | Local and CI passed | Four independent-browser scenarios passed. [CI run](https://github.com/evanperkins7/SWEP/actions/runs/47232310650) |
| B06 student ticket lifecycle | Local checks passed | At `7d57a0c`, 20 unit tests and 10 browser scenarios passed in Windows Chrome. Before recovery, refreshing returned a waiting student to code entry. Before bundling fonts, a Google stylesheet blocked reopening until a 60 s timeout. With bundled fonts the refresh/reopen scenario took 5.1 s, the whole browser suite 50.8 s. |
| B07 atomic host actions | Local checks passed | Seven backend scenarios passed on the emulators, including simultaneous call/leave, group/next, empty-queue replay after a later arrival, and duplicate completion. Host feedback uses the committed result. |
| B08 realtime and recovery | Local checks passed | 21 unit/controller tests and both builds passed. Two new Chrome scenarios passed in 19.9 s. One cut the database socket while the host called the student. One discarded a successful call reply while two students waited. |
| B09 browser regressions | Local checks passed | Windows Chrome verified adjacent field errors, focus and corrected fields, normalized pasted codes, both table views at 0/1/8/9/16/50 students, and position 50 after a search. The classroom fixture signs in each student separately and uses the managed join command. |
| B10 accessibility and browsers | Local browser matrix passed | Six lifecycle scenarios passed on Chrome, Playwright Firefox and WebKit at desktop and phone widths. A keyboard dialog test and axe scans on settings and join passed after fixing 22 student-form contrast findings. Physical devices, branded Safari and screen-reader observation are pending. |
| B11 acceptance and races | Local suites passed | 11 backend scenarios, 17 browser scenarios in the full run, then 4 targeted passes after extending FIFO and unknown-code coverage (19 distinct browser scenarios total). See the [scenario results](evaluation/ACCEPTANCE.md). |
| B12 nonfunctional evaluation | Measured on local services | Two cold-start timings missed 2 s. All 900 warm observations passed. Persistent browser profiles recovered the room and ticket. Importing an emulator export restored the records and invalidated prior anonymous sessions. See [timings](evaluation/PERFORMANCE.md) and [recovery](evaluation/RECOVERY.md). |
| B13 outside users | Protocol ready, zero recorded participants | The [five-task session guide](evaluation/OUTSIDE_USERS.md) includes consent, observation, triage and retest fields. Actual outside-team findings remain outstanding. |
| B14 guides and developer docs | Published for the candidate | The [student guide](guides/STUDENT.md), [host manual](guides/HOST.md) and [maintainer guide](development/MAINTAINER.md) cover the seven use cases, local setup, change workflow and deployment. |
| B15 review and release candidate | Fresh-clone suites passed, teammate review pending | [Candidate results](evaluation/CANDIDATE.md) record 22 unit/controller, 11 backend, 20 browser, six compatibility cases and two restart phases. [Code review](evaluation/CODE_REVIEW.md) links findings and fixes. |
| B16 demo and submission | Pending deadline and rehearsal | |

Human inputs still needed later: submission deadline, teammate review, outside-user participation, and production Firebase project access if an online deployment is requested. These do not block the local shared implementation and emulator tests.
