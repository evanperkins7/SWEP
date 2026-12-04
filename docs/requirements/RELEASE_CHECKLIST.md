# TAble release checklist

The [evaluation report](../evaluation/REPORT.md) links the current evidence and outstanding work for each rubric area.

Use the reconciled P1/P2 register and acceptance plan to evaluate the same tested commit. P2 replaces the local-storage constraint; a two-tab local-only demonstration is insufficient.

| Rubric area | Owner role | Completion evidence |
| --- | --- | --- |
| Working product, 4 points | Implementer and fresh-clone verifier | Clean install/build/run; independent host/student flow; explicit nonworking use cases |
| Evaluation, 5 points | Test author and session facilitator | Requirement verdicts, acceptance reports, measured NFRs, real outside-user observations and fixes |
| Quality and delivery, 2 points | Implementer and teammate reviewer | Passing test scope, CI results, actual review findings and resolutions |
| Documentation, 2 points | Documentation author and another developer | Every delivered use case covered; tested setup and concrete extension instructions |
| Presentation, 3 points | Presenters | Rehearsed live main flows, clear storyline, report and artifact links |

Roles are responsibilities, not assignments to named teammates. Record actual people and dates when they participate. The deadline and class presentation time limit have not been supplied.

Release gates:
1. Fresh clone installs, tests, builds, and runs from the README alone.
2. Independent browser identities complete create/share/join/monitor/leave/call/group/complete and refresh recovery.
3. Concurrency, denied access, two-second action-to-update measurements, and compatibility outcomes have retained evidence.
4. Outside users and a teammate reviewer contribute real findings, followed by fixes/retests where needed.
5. Guides, evaluation report, demo, and release tag refer to the same code/configuration.

P2 implementation choices: manage topics and submitted request questions rather than a question bank; require nonempty question text at join. Record these alongside the original requirement wording. Optional later enhancements must not displace the shared queue or evaluation work.
