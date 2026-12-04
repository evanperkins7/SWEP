# Shared backend development

P2's shared data lives in Firebase Realtime Database. The browser signs in anonymously and retains that identity using Firebase's normal browser persistence. Only callable functions mutate room records. Database rules deny all direct browser writes, including writes by the host.

Each room transaction contains the owner, metadata, topics, private requests, operation receipts, and public queue projection. A request carries its student's identity, server-assigned arrival sequence, database timestamp, question, topic, avatar, and lifecycle state. The transaction runs domain rules against current data and commits the projection with the request changes. This prevents stale settings overwrites and out-of-order subscription projections.

Students with a code may read the public queue (display names, avatars, topics, order, and state). Question text and identity IDs are omitted there. A student may read only their own private request. The host may read the full room. The host index is readable only by that identity. Knowing a code never grants host mutations.

Creation uses deterministic candidate codes derived from the authenticated identity and operation ID, with at most ten collision attempts. Replaying a creation returns the same room. Other commands retain per-identity operation receipts inside the room transaction. Active ticket uniqueness is enforced independently of request retries.

## Local commands

1. Use Node 24, npm 10+, and Java 21+. Run `npm ci` at the repository root; the functions package is an npm workspace.
2. Run `npm run emulators`. Authentication uses port 9099, database 9000, and callable functions 5001, bound to loopback by default. No Firebase login or paid project is needed.
3. In another terminal run `npm run dev`. Open one host profile and a separate student profile at the same URL.
4. Run `npm run test:integration` with the emulator ports free. It builds the functions and starts/stops the suite around independent-client permission, lifecycle, and race tests.

Use a `demo-` project for emulators. Never point integration tests at production. The runner refuses to start without emulator environment variables. Java must resolve to a real JDK; an obsolete launcher alias can fail or hang before the emulator starts.

The code targets Node 22 for managed functions, the currently documented supported Firebase runtime, while local tooling uses Node 24. The local emulator uses the installed Node runtime. A successful emulator run does not establish production deployment or actual-device performance.

The session guard permits at most 500 simultaneously active requests, an engineering resource limit above P2's 10-to-50-request evaluation workloads. No numeric room-expiry period is implied by the submitted design. Define production retention and operations before a real classroom pilot.

Production provisioning, billing, enabled anonymous authentication, deployed rules/functions, and public Firebase project configuration are separate operations. A production deployment is not performed by build/test commands.
