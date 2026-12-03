# Development setup

Use Node.js 24 and npm 10 or newer. The lockfile is committed; install with `npm ci` rather than regenerating it. Copy `.env.example` to `.env.local` for the forthcoming shared emulator mode. All example values use a `demo-` Firebase project so local testing cannot silently contact a production database.

Run `npm run check` for lint, formatting, TypeScript, unit tests, and the production build. `npm run format` applies the repository formatting. `npm run dev` starts the Vite frontend; the backend emulator instructions are added with B04.

The emulator suite needs Java 21 or newer. Ensure `java -version` reaches that JDK and set `JAVA_HOME`/PATH when an older system Java takes precedence. Browser tests use Playwright; `npx playwright install chromium` installs its browser. CI uses a fresh install on Windows and Linux.

The current B02 frontend is still the local-only prototype. Selecting emulator settings does not yet create shared behavior until the persistence and UI branches land. Production configuration and deployment require a separately provisioned Firebase project; no production deployment is performed by installing or testing.

If npm reports a certificate error on a managed Windows computer, use the organization's trusted certificate configuration. On Node 24, `NODE_OPTIONS=--use-system-ca` can use the system trust store. Do not disable TLS verification or commit credentials.
