# TAble

A shared office-hours queue for CS 5213, built with React and TypeScript. A host creates a room, students join with its code, and live updates keep independent browsers on the same queue. P2 is the implementation baseline.

**Class submission:** [Evaluation report (PDF)](output/pdf/TAble-Project-Evaluation.pdf) · [Student user guide](docs/guides/STUDENT.md) · [Instructor's manual](docs/guides/HOST.md) · [Developer documentation](docs/development/MAINTAINER.md) · [Live demo guide and recording](docs/demo/LIVE_DEMO.md). The [evaluation evidence](docs/evaluation/REPORT.md) links each finding to its test or measurement.

## Run from a fresh clone

Install Node.js 24, npm 10 or newer, and a Java 21+ JDK. Check `node --version`, `npm --version`, and `java -version` first.

```sh
git clone --branch codex/submission https://github.com/evanperkins7/SWEP.git
cd SWEP
npm ci
npm run emulators
```

The first emulator start downloads its official database runtime. No Firebase account, paid project, or credentials are needed for this local path. The CLI must find the installed JDK; fix JAVA_HOME/PATH if an obsolete Java launcher takes precedence.

In a second terminal in the same directory:

```sh
npm run dev
```

Open the address Vite prints. Keep both terminals running. The backend uses loopback ports 9099, 9000 and 5001. For a live demo, keep the emulators running through the session. The same browser profile can close and reopen the app. The optional `npm run emulators:saved` exports classroom records into the ignored `.firebase/classroom` directory on a graceful stop. Importing that snapshot with the locked Auth emulator invalidates previous anonymous sessions. Start a new room for the next demonstration.

`.env.example` documents configuration. Defaults already select the isolated `demo-table` emulator project. Production mode must be selected explicitly and rejects missing public Firebase project settings.

## Use the room

1. Choose **Create room**, enter a course/room name and welcome message, and share the six-character code.
2. In a separate browser/profile, select **Join a room**, find the code, enter a name and question, choose a topic, and optionally customize a character.
3. The host sees students in server-assigned arrival order. **Help next** claims the next waiting request; **By topic** and **Help group** call all students currently waiting for that topic.
4. The student's ticket changes when called. The host selects **Mark as helped** to complete the request.
5. A waiting student may **Leave queue** and sees removal confirmation. A student already being helped cannot leave.
6. **Room settings** edits the welcome message and topics. Topics in active use cannot be removed, including when another browser joins during an edit.
7. **Pause queue** blocks new arrivals; **Open queue** resumes them.
8. **Room view** at `/#/room` preserves the circular table and character inspection. The dashboard is `/#/instructor` and student entry is `/#/student`.
9. To remove a practice room, open **Room settings**, select **Delete room**, and confirm. The host returns to the welcome screen and can reopen any other room they own.

Anonymous identity is stored by Firebase in the browser. A room code permits participation; it does not grant host permissions. Questions are private to their student and host, while display names/avatars/topics/order/status are visible to participants knowing the code.

## Verify changes

```sh
npm run check
npm run test:integration
npx playwright install chromium firefox webkit
npm run test:e2e
npm run test:compat
```

Stop a manually running emulator suite before running integration or browser commands. Run those commands one at a time. Each starts its own services. To use installed Chrome locally, set `PLAYWRIGHT_CHANNEL=chrome` in the shell. The compatibility suite also needs the Playwright builds of Firefox and WebKit. CI retains test reports and failure traces.

For the extended evaluation, run `npm run test:restart` to exercise persistent browser profiles and an emulator snapshot import. Run `npm run test:latency` to measure action-to-render time at classroom sizes of 10, 25 and 50. The latter takes several minutes.

Use `npm run report:latency` after a measurement, or supply a saved results directory. The command prints sample counts, percentiles and threshold misses. It exits with status 1 when an observation exceeds P2’s two seconds.

`npm run build` builds the frontend and managed functions. `npm run format` applies formatting. See the [student guide](docs/guides/STUDENT.md), [host manual](docs/guides/HOST.md) and [maintainer guide](docs/development/MAINTAINER.md).

## Delivery status

See [implementation status](docs/IMPLEMENTATION_STATUS.md), [requirements reconciliation](docs/requirements/P1_P2_RECONCILIATION.md), and [the branch roadmap](docs/PROJECT_COMPLETION_PLAN.md).

The [acceptance results](docs/evaluation/ACCEPTANCE.md) cover the host and student workflows. The [timing report](docs/evaluation/PERFORMANCE.md) includes all four cold-start misses and 1,800 warm observations across two runs. One [graduate TA provided informal feedback](docs/evaluation/OUTSIDE_USERS.md). Physical devices, a production classroom and a structured usability session remain open.

The first room starts empty. Illustrations are original SVG pixel art. The build bundles DM Sans and Space Grotesk with their licenses in `public/licenses/`.
