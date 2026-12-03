# Development setup

Use Node.js 24 and npm 10+. Install the locked root/functions workspace with `npm ci`. Configuration defaults to the isolated `demo-table` project; `.env.example` documents optional overrides and explicit production configuration.

The [README](../../README.md) gives the complete two-terminal local workflow: `npm run emulators`, then `npm run dev`. Java 21+ is needed for the database emulator. Check `java -version` and fix JAVA_HOME/PATH if an obsolete launcher takes precedence.

`npm run check` runs lint, formatting, TypeScript, unit/controller tests, and both builds. `npm run test:integration` starts an isolated real auth/database/functions suite around backend checks. `npm run test:e2e` starts those services around Playwright and a Vite frontend. Their ports must be free; stop manually started services first.

Install the test browser with `npx playwright install chromium`. To use an installed Chrome locally, set PLAYWRIGHT_CHANNEL=chrome. CI runs clean installs on Windows/Linux and backend/browser checks on Linux, retaining reports and traces. Browser emulation does not establish actual-device compatibility.

Production provisioning and deployment need a separately configured project. Build/test commands do not deploy anything. Anonymous identity is persistent in a normal browser profile; clearing browser data loses its authority. Ticket-reference recovery is tracked in the student lifecycle branch.

If npm reports a certificate error on a managed Windows computer, use the organization's trusted certificate configuration. On Node 24, NODE_OPTIONS=--use-system-ca can use the system trust store. Do not disable TLS verification or commit credentials.
