# Maintaining TAble

## Follow a request through the code

The React page in `src/main.tsx` collects a form or button action. The controllers in `src/controllers.ts` normalize it, assign an operation ID and call the gateway. The browser adapter in `src/backend/firebase.ts` authenticates anonymously and invokes the managed callable. The callable in `functions/index.ts` obtains the actor from the verified Firebase request, validates the payload and passes it to the room repository.

`functions/repository.ts` runs a database transaction on a single room. `src/domain/room.ts` calculates the next record and the command receipt from the current record. The repository commits the receipt, private requests and public display projection together. The host and students receive database subscription updates through `src/useSharedRooms.ts`. The sidebar reads just the course name and open state for each owned room.

| Data | Location and responsibility |
| --- | --- |
| Host room index | `hosts/{uid}/rooms/{code}`, written during room creation |
| Room metadata and settings version | `rooms/{code}`, including the owning identity and settings conflict check |
| Private student request | `rooms/{code}/requests/{id}`, including question and owner |
| Public classroom | `rooms/{code}/public`, display fields and server-assigned order |
| Operation receipt | Inside the same room, keyed by authenticated actor and operation ID |
| Browser references | `src/session.ts`, scoped to the Firebase project. A host tab changing rooms saves its own key. Firebase manages identity separately. |

**Make one change.** To add a default help topic, edit `defaultTopics` in `src/domain/types.ts`. Give it a unique ID, a name under 31 characters and an existing color. Create a fresh room and confirm the new choice appears in the host settings and student form. The change affects rooms created afterward. Existing rooms already contain their host's configured list. Run the domain tests and shared-room browser scenarios.

**Change a queue action.** Start with the allowed transition in `src/domain/room.ts` and a test that distinguishes it from the old behavior. Extend the discriminated command type and validator together if the payload changes. Keep receipts and the public projection in the same transaction. Add the controller, update the user action and exercise the host and student in separate browser contexts. Existing room records can lack empty arrays or the newer settings revision. Interpret those as an empty list or version zero.

**Investigate a failed test.** The README lists the four routine suites. Playwright retains screenshots, traces and JUnit output under `test-results/`. Use `npx playwright show-report` for the browser report. Reproduce one browser case with the emulators active by running `npm run test:e2e:run -- --grep "part of the title"`. The backend runner requires the emulator environment supplied by `npm run test:integration`. Stop any manually started emulators before running a suite that starts its own.

**Room deletion.** The settings dialog calls the browser adapter's `deleteRoom` method. The callable checks the authenticated identity against the room owner. The repository removes the host's index entry and replaces the room with a deletion marker in one database update. The marker reserves the code so a stale create retry cannot restore the room. The integration and room-access browser tests cover ownership, retries, and navigation when the host owns another room.

## Deploying a classroom

Local development uses the isolated `demo-table` project. A public classroom needs a separately provisioned Firebase project with anonymous sign-in enabled, a Realtime Database and permission to deploy Node 22 Cloud Functions. Set the public web app values in a local environment file using `.env.example`, including the actual database URL and `VITE_BACKEND_MODE=production`. Build `dist/` after setting those values. Serve it over HTTPS and add its hostname to the authorized domains in Firebase Authentication. Deploy the repository's database rules and managed functions to that same project. The managed runtime supplies its database configuration, including regional URLs.

The repository includes a Firebase Hosting target for the compiled `dist/` folder. After the project owner configures the project and its billing, run the following with their project ID and the production environment values. The second command publishes the classroom to that project.

```sh
npm run build
npx firebase deploy --only database,functions,hosting --project YOUR_PROJECT_ID
```

Test the resulting HTTPS URL in two fresh profiles before a class uses it. Create a room, join, call, refresh and complete. Verify permissions and latency in that environment. For local data recovery and the Auth emulator import limitation, see the [restart results](../evaluation/RECOVERY.md). Production provisioning, real-device checks and the operational retention policy still need an owner.
