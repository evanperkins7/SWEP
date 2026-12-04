# Fresh-clone verification

The release check used Windows, Node 24.22.0, npm 10.9.0, a Java 21 JDK and a new GitHub clone of the [candidate](https://github.com/evanperkins7/SWEP/commit/a39d2c2). Each service suite started and stopped its own loopback Firebase processes. Chrome used a local installation. Playwright supplied Firefox and WebKit. The browser tests exercised real Firebase anonymous identities.

| Check | Observed result |
| --- | --- |
| Install and build | `npm ci` installed the locked workspaces. `npm run check` passed lint, formatter, TypeScript, 22 unit/controller cases and both the frontend and managed-function builds. |
| Shared backend | All 11 integration cases passed. They cover independent actors, access rules, operation replay, collision handling, editing races and legal request transitions. |
| Browser use cases | All 20 Chrome scenarios passed in 1.4 minutes. They exercised the rendered host and student experiences and both queue views up to 50 students. |
| Browser matrix | All six desktop and phone-width scenarios passed in 1.0 minute on Chrome, Firefox and WebKit. |
| Saved classroom | Both phases passed. Browser reopening took 19.0 s for the scripted case. The snapshot-import checks took 7.5 s. See the [identity limitation](RECOVERY.md). |

The [case-by-case record](../evidence/candidate-checks.json) includes test names, durations, environment and production audit results. The commands completed in a clean checkout with no tracked changes.

## Findings during release verification

- A mobile-width WebKit run reached the join form after the student immediately reloaded a visible ticket. The app now saves student and host references before painting the new state. A second observed run failed earlier during keyboard entry, when the name input stayed empty. The matrix now brings the student browser to the foreground, sends keys to each named control and checks the actual field value. All six configurations passed with this change, followed by four consecutive WebKit phone-width passes without retries.
- The original lock produced four high production dependency findings on the Firestore-to-gRPC path. TAble uses Realtime Database. The scoped override selects gRPC 1.14.7, already used by Firebase Admin. Compatible patch updates also moved Vite to 6.4.6. The revised clean install's `npm audit --omit=dev` reported **zero** findings. The full install still reported **14 moderate and one high** in development dependencies. The remaining high finding involves the CLI's transitive `tar` package. These counts describe the registry advisory database on the test date.
- Vite reported a bundle-size warning during the production build. The [latency evaluation](PERFORMANCE.md) records the browser-observed behavior. The [review log](CODE_REVIEW.md) records defects found by code inspection.

To reproduce, follow the [README](../../README.md). The [acceptance table](ACCEPTANCE.md) maps scenarios to the requirements. The [GitHub verification run for the demo and timing candidate](https://github.com/evanperkins7/SWEP/actions/runs/47242947018) passed at `8e9b960`. See the [workflow history](https://github.com/evanperkins7/SWEP/actions/workflows/ci.yml) for subsequent revisions. Human teammate acceptance and an independently observed fresh setup remain outstanding.
