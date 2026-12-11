# Submission verification · December 10, 2026

**App revision:** [25ebe4a](https://github.com/evanperkins7/SWEP/commit/25ebe4aa43bdccacfa41bf9339e42620264d331c). The [case-level results](../evidence/submission-checks.json) include outcomes and durations. The report and guides were prepared after this code revision.

## Clean install and build

On Windows with Node 24.22.0, npm 10.9.0 and Java 21.0.4, a new local Git clone of the committed app started without installed dependencies. `npm ci` installed 959 packages. `npm run check` passed lint, formatting, TypeScript, 23 unit/controller tests, and both the Vite and Cloud Functions builds. The production build reported a bundle-size warning. Starting Vite from the clean clone served the home page and its entry module with HTTP 200. That check used port 5193 to keep the rehearsal running on 5173.

## App behavior

The backend suite and Playwright suites ran against the existing local demo services at the same app revision using fresh test identities. The browser runner reused the running frontend. The [README](../../README.md) provides the equivalent commands that start their own services when the ports are free. The [earlier fresh-clone evaluation](CANDIDATE.md) separately records a complete run from a new GitHub checkout.

| Suite | Passed | Scope |
| --- | ---: | --- |
| Backend integration | 13/13 | Host authority, private questions, operation replay, concurrent joins and calls, topic edits, room code collisions, and deletion of only the selected room. |
| Chrome acceptance | 30/30 | Create/configure/join/monitor/leave/call/complete, form errors, access boundaries, reconnect, keyboard access and contrast, classroom sizes, and returning home after deletion. |
| Compatibility | 6/6 | Independent host/student ticket lifecycle, refresh and live calls in Chrome, Firefox and WebKit at desktop and phone widths. |

The [acceptance mapping](ACCEPTANCE.md) ties these behaviors to the original test plan. The [timing measurements](PERFORMANCE.md) and [snapshot recovery results](RECOVERY.md) were recorded on the earlier revisions identified in those documents. The browser viewport tests do not establish physical-device or classroom-network performance.
