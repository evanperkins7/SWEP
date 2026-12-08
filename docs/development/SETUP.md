# Development setup

Use Node.js 24 and npm 10+. Install the locked root/functions workspace with `npm ci`. Configuration defaults to the isolated `demo-table` project; `.env.example` documents optional overrides and explicit production configuration.

The [README](../../README.md) gives the complete two-terminal local workflow: `npm run emulators`, then `npm run dev`. Java 21+ is needed for the database emulator. Check `java -version` and fix JAVA_HOME/PATH if an obsolete launcher takes precedence.

`npm run check` runs lint, formatting, TypeScript, unit/controller tests, and both builds. `npm run test:integration` starts an isolated real auth/database/functions suite around backend checks. `npm run test:e2e` starts those services around Playwright and a Vite frontend. Their ports must be free; stop manually started services first.

Install the test browsers with `npx playwright install chromium firefox webkit`. Use `npm run test:compat` for the desktop and phone-width lifecycle checks. To use an installed Chrome locally, set PLAYWRIGHT_CHANNEL=chrome. CI runs clean installs on Windows/Linux and backend/browser checks on Linux, retaining reports and traces.

The [maintainer guide](MAINTAINER.md) describes production configuration. Firebase persists the identity in a normal browser profile. Clearing site data can lose its authority. The [student guide](../guides/STUDENT.md) explains how to recover an active ticket.

If npm reports a certificate error on a managed Windows computer, use the organization's trusted certificate configuration. On Node 24, NODE_OPTIONS=--use-system-ca can use the system trust store. Do not disable TLS verification or commit credentials.
