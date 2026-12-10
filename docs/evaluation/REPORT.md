# TAble class project evaluation

TAble lets a host and students share an office-hours queue from independent browser sessions. We exercised all seven use cases against Firebase's Authentication, Realtime Database and Functions emulators. The main open requirement is timing on cold start. One graduate teaching assistant outside the project team tried TAble and helped shape its topic and arrival controls. A public classroom, observed usability tasks and physical-device compatibility still need evidence. [Download the submission PDF](../../output/pdf/TAble-Project-Evaluation.pdf).

## Product and acceptance

| Use case | Behavior observed | Original requirements and evidence |
| --- | --- | --- |
| UC01 Create room | A new room started empty. Its six-character code resolved from a separate student identity. Collision handling preserved the existing room. | FR01, FR02 · AT02–AT05 |
| UC02 Configure room | Host edits reached the student. A topic in use survived a competing edit. Pausing rejected a new join and reopening enabled it. | FR03, FR04 · AT07–AT10, AT35 |
| UC03 Join queue | The student entered a code, display name, topic and question. Multiple identities, including two with the same display name, retained distinct active requests. Invalid codes and paused arrivals produced feedback. | FR05, FR06, FR13 · AT05, AT06, AT11–AT14 |
| UC04 Monitor request | The waiting ticket showed its position. The same profile restored Waiting and Helping tickets. A disconnected student saw a missed call after reconnecting. | FR07 · AT17, AT21–AT24, AT27 |
| UC05 Leave queue | A waiting student returned to entry with confirmation. A competing call and leave produced one legal result. A student already receiving help could not leave. | FR08, FR13 · AT15, AT16, AT20 |
| UC06 Call students | The host saw arrival order and could call the next waiter while helping someone else. A topic call claimed all current matching waiters even with a search active. Competing calls and lost responses preserved committed claims. | FR09–FR11, FR13 · AT17–AT20, AT25, AT26, AT34, AT36 |
| UC07 Complete request | Completing a Helping ticket removed it from active help and showed the student their completion. Duplicate completion retained the original result. | FR12 · AT21, AT33, AT34 |

P2 describes configurable **topics** and student-submitted **questions**. TAble implements those operations. P1's FR03 wording also mentions a host adding or removing questions. A separate host-managed question bank remains outside the P2 interpretation recorded in the [requirements register](../requirements/P1_P2_RECONCILIATION.md). The [acceptance results](ACCEPTANCE.md) identify the tested scenarios and their boundaries.

## Nonfunctional results

| Requirement | Result | Evidence |
| --- | --- | --- |
| NFR01 · Labels and adjacent errors | The tested room, code and join forms showed associated errors and returned focus to the first invalid field. Targeted WCAG A/AA scans passed after fixing contrast on the student form. A complete screen-reader usability assessment remains open. | [Browser validation](../../tests/e2e/validation.spec.ts) and [accessibility checks](../../tests/e2e/accessibility.spec.ts) |
| NFR02 · Updates within two seconds | **Missed on cold start in both evaluations.** The four cold actions took 3.55–4.11 s. All 1,800 measured warm observations passed at loads of 10, 25 and 50, with a maximum of 412 ms across the two runs. | [Method, distributions and raw timings](PERFORMANCE.md) |
| NFR03 · Refresh and reopening | Passed in the same browser profile with running services, including closing both Chrome processes. Importing an emulator snapshot restored the database but invalidated previous anonymous sessions. A fresh room is required to continue a local demonstration after that import. | [Recovery results](RECOVERY.md) |
| NFR04 · Desktop and mobile browsers | Six lifecycle scenarios passed across desktop and phone-size viewports in Chrome, Firefox and WebKit. Actual phones and branded Safari still require testing. | [Browser matrix](../../playwright.compat.config.ts) and [candidate verification](CANDIDATE.md) |
| C01 · React and TypeScript | Implemented and built from the locked dependency tree. | [Fresh-clone verification](CANDIDATE.md) |
| C02 · P2 online database | Implemented the shared Realtime Database, anonymous identity and server-side transactions. Independent browser clients passed against the local service stack. Cloud deployment and two physical devices on the classroom network remain unverified. | [Backend](../development/BACKEND.md) and [production setup](../development/MAINTAINER.md) |

## Evidence by grading criterion

| Rubric item | Points available | Evidence and open work |
| --- | ---: | --- |
| Working product | 4 | [README and fresh-clone setup](../../README.md), [submission build results](SUBMISSION_CHECKS.md), [seven use cases](ACCEPTANCE.md). A local grader can run independent host/student profiles. |
| Evaluation | 5 | [Requirements register](../requirements/P1_P2_RECONCILIATION.md), the results above and [outside-user feedback](OUTSIDE_USERS.md). One graduate TA gave informal design feedback. The team has no timed usability observations or verbatim quotations. |
| Quality and delivery | 2 | [Submission test results](SUBMISSION_CHECKS.md) and [review findings and fixes](CODE_REVIEW.md). Two AI-assisted reviews ran. Teammate sign-off is outstanding. |
| Documentation | 2 | [Student guide](../guides/STUDENT.md), [host manual](../guides/HOST.md), [maintainer walkthrough](../development/MAINTAINER.md). Independent developer setup observation remains open. |
| Presentation | 3 | [Editable slides](../demo/TAble.pptx), [demo script](../demo/LIVE_DEMO.md) and [recorded host view](../demo/host-walkthrough.webm). An automated rehearsal ran with two student identities. The team still needs to rehearse on the actual classroom devices. |

The [submission branch](https://github.com/evanperkins7/SWEP/tree/codex/submission) includes single-room deletion. A host can delete one room and return to Create or Join while retaining access to other rooms. See the [submission test record](SUBMISSION_CHECKS.md) for the tested app revision, suite results and environment. The December 3 candidate results and latency measurements describe the revisions named in those records.
