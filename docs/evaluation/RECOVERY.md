# Browser and backend recovery

On December 3, 2026, two persistent Chrome profiles on Windows exercised the local Firebase services. Run `npm run test:restart` with the emulator ports free.

| Boundary | Observation | Verdict |
| --- | --- | --- |
| Close both browser processes, leave the backend running, relaunch the same profiles | The host recovered the same room. The student saw position #1. The host called the student and the reopened ticket changed to Helping. | Passed the P2 browser reopening case. |
| Export the classroom, stop every emulator, then import and reopen the same profiles | The imported database matched the export, including the host index and private request. The Firebase Auth emulator invalidated the previous sessions. The app identified the unavailable host room and explained the student's identity mismatch. | Classroom records survived. The original anonymous sessions could not resume after this local backend import. |
| Disconnect the database socket during a host call | After reconnection the student received the committed state. | Passed the browser recovery scenario. |
| Discard a successful callable response, then retry | The host reused the pending operation ID. Only the first waiting student was called. | Passed the lost-reply scenario. |

The pinned Firebase CLI sets the imported account's token-validity time to the time of import in its Auth emulator. During diagnosis the database contained the original host index and room, while the browser's active identity differed from that owner. A room code cannot restore host authority. Keep the backend running during a local demonstration, or start a new room after restarting it.

The [restart harness](../../scripts/check-restart.mjs) runs two independent emulator lifetimes. The [browser scenario](../../tests/restart/workflow.spec.ts) uses two real profile directories and compares the database snapshots in memory. The production service has not been tested.
