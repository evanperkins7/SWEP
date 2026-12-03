# TAble

A shared office-hours queue for CS 5213, built with React and TypeScript. A host creates a room, students join with its code, and live updates keep independent browsers on the same queue. P2 is the implementation baseline.

## Run from a fresh clone

Install Node.js 24, npm 10 or newer, and a Java 21+ JDK. Check `node --version`, `npm --version`, and `java -version` first.

```sh
git clone https://github.com/evanperkins7/SWEP.git
cd SWEP
# While implementation is under review, use the active implementation branch.
git checkout codex/p2-integration
npm ci
npm run emulators
```

The first emulator start downloads its official database runtime. No Firebase account, paid project, or credentials are needed for this local path. The CLI must find the installed JDK; fix JAVA_HOME/PATH if an obsolete Java launcher takes precedence.

In a second terminal in the same directory:

```sh
npm run dev
```

Open the address Vite prints. Keep both terminals running. The backend uses loopback ports 9099, 9000, and 5001. Local emulator data resets when the suite stops; production persistence and later development export tooling are separate from page-refresh behavior.

`.env.example` documents configuration. Defaults already select the isolated `demo-table` emulator project. Production mode must be selected explicitly and rejects missing public Firebase project settings.

## Use the room

1. Choose **Create room**, enter a course/room name and welcome message, and share the six-character code.
2. In a separate browser/profile, open **Student view**, find the code, enter a name and question, choose a topic, and optionally customize a character.
3. The host sees students in server-assigned arrival order. **Help next** claims the next waiting request; **By topic** and **Help group** call all students currently waiting for that topic.
4. The student's ticket changes when called. The host selects **Mark as helped** to complete the request.
5. A waiting student may **Leave queue** and sees removal confirmation. A student already being helped cannot leave.
6. **Room settings** edits the welcome message and topics. Topics in active use cannot be removed, including when another browser joins during an edit.
7. **Pause queue** blocks new arrivals; **Open queue** resumes them.
8. **Room view** at `/#/room` preserves the circular table and character inspection. The dashboard is `/#/instructor` and student entry is `/#/student`.

Anonymous identity is stored by Firebase in the browser. A room code permits participation; it does not grant host permissions. Questions are private to their student and host, while display names/avatars/topics/order/status are visible to participants knowing the code.

## Verify changes

```sh
npm run check
npm run test:integration
npx playwright install chromium
npm run test:e2e
```

Stop a manually running emulator suite before running integration/browser commands; those commands start and stop their own isolated emulators. Browser tests use independent contexts. To use installed Chrome locally instead of downloaded Chromium, set `PLAYWRIGHT_CHANNEL=chrome` in the shell. CI installs Chromium and retains test reports and failure traces.

`npm run build` builds the frontend and managed functions. `npm run format` applies formatting. [Backend setup](docs/development/BACKEND.md) explains data ownership and local services; [domain modules](docs/development/DOMAIN.md) explains queue rules.

## Delivery status

See [implementation status](docs/IMPLEMENTATION_STATUS.md), [requirements reconciliation](docs/requirements/P1_P2_RECONCILIATION.md), and [the branch roadmap](docs/PROJECT_COMPLETION_PLAN.md).

The shared room/lifecycle implementation is available on the implementation branches. Active ticket and selected-room restoration after refresh are still being implemented in the next branch. The default branch remains the original prototype until reviewed branches merge. No production deployment, real outside-user evaluation, physical-phone/Safari verification, or final NFR02 compliance is claimed. Cold-start performance remains a measured concern.

The first room starts empty. No fictional student is silently inserted into shared state. Illustrations are original SVG pixel art. Existing fonts use Google Fonts with local fallbacks.
