# Five-minute classroom demo

The five minutes below are a proposed speaking slot. The class time limit is pending. The prerecorded evidence and room names in this guide use fictional students.

Use the [editable slides](TAble.pptx) alongside the live app. The [host recording](host-walkthrough.webm) and captures of the [queue](images/queue.png), [ticket](images/ticket.png) and [round table](images/round-table.png) come from a Windows Chrome rehearsal of all seven use cases. The scripted scenario took 12.7 seconds after browser setup. It ran a production-mode frontend build against local emulators with two separate student identities. Automated clicks run faster than a spoken demonstration.

| Elapsed | Presenter action | What the audience should see |
| --- | --- | --- |
| 0:00–0:35 | Explain the problem. A TA has several students waiting, and two have the same question. Open the dashboard. | One shared line, with a clear way to handle related questions. |
| 0:35–1:05 | Create **CS 5213 office hours**. Show the code and add a topic in settings. | The room starts empty. The student enters the same code in a separate browser profile. |
| 1:05–2:05 | Join as Ada, then Grace, from two student profiles. Use the same topic and distinct questions. Refresh Ada's page. | Two independent tickets appear in arrival order. Ada keeps her place after refresh. |
| 2:05–3:00 | Filter or search, switch to **By topic**, and call the group. Open **Room view** and finish Ada's question. | Both tickets change to Helping. Only Ada's ticket changes to Helped. |
| 3:00–3:45 | Have Ada return and join again. Demonstrate **Leave queue** while waiting. Rejoin and click **Help next**, then pause arrivals. | Ada receives the FIFO call. Pausing stops new requests while Grace continues receiving help. |
| 3:45–5:00 | Open the results slide. Explain the lost-reply regression, the two-second target and what still needs outside users and physical devices. | The audience can distinguish the implemented use cases from outstanding evaluation. |

## Set up and recover

To reproduce the recording, install the README prerequisites and run `npm run demo:verify` with the emulator ports free. The script starts an isolated classroom, uses fictional students and writes screenshots and a host recording to `test-results/demo/`.

Use the README from a fresh checkout. Start the emulators and the frontend before the presentation. Open one host profile and two genuinely separate student profiles. Normal tabs in the same profile share identity. Keep the host and a student view visible side by side. Use a new room for each rehearsal. The default ephemeral emulator leaves the next run clean when stopped.

For an internet interruption during a local demonstration, keep the loopback frontend and emulators running. The fonts ship with the app. If the services stop, restart them and create a fresh room. Importing an emulator snapshot can invalidate the previous browser identities. If time is short, show the recorded classroom run. The team still needs to rehearse with the assigned presenters and actual classroom devices.
