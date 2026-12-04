# Action-to-render measurements

**NFR02 missed its two-second target on cold start in both runs.** The four cold observations ranged from 3,550.87 to 4,105.04 ms. All 1,800 measured warm updates stayed below two seconds. The slowest warm observation across the two runs took 411.73 ms.

## Initial evaluation

The first room creation took 3,550.87 ms to show its code to the host. The first join took 3,609.75 ms to appear for the host in another browser context.

| Active load during join | Warm observations | p50 (ms) | p95 (ms) | Maximum (ms) | Above 2,000 ms |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 300 | 178.41 | 255.75 | 411.73 | 0 |
| 25 | 300 | 163.01 | 195.83 | 211.30 | 0 |
| 50 | 300 | 173.49 | 207.67 | 214.29 | 0 |

## Method

On December 3, 2026 (Central time), a Windows machine ran Chrome 158.0.8127.107, Node 24.22.0, Java 21.0.4, the production Vite bundle and the local Firebase emulators. The [tested commit](https://github.com/evanperkins7/SWEP/commit/899ed12) includes the measurement harness. Each host and student had an independent browser context and anonymous identity.

The cold sample ran first after emulator startup. For the warm run, synthetic students joined using separate identities in batches of up to four. The host called the background students so that each test room held 9, 24 or 49 active Helping requests. A measured student repeatedly joined and left or received help, taking the room to 10, 25 or 50 active requests. This measures one operator acting at a time with a populated classroom. Simultaneous host calls and concurrent joins are exercised separately in the functional suites.

Each load ran one warmup round followed by 30 measured rounds. Each round recorded ten actions: pause, open, join before leaving, leave, join before a topic call, topic call, completion, join before a FIFO call, FIFO call and completion. The clock starts on the test runner immediately before invoking the click. It stops after the other browser observes the required visible or hidden state and two animation frames. Creation uses the issuing host's displayed room code. Timings include browser automation and observation overhead. Each warm action has its own callable operation ID.

Nearest-rank percentiles use the 300 measured observations at each load. The raw files retain the ten round-zero warmups per load. None exceeded the threshold. Start-up timings are separate observations and both exceeded it. A classroom deployment and two physical devices may show different timings. These data do not establish deployed performance.

Run `npm run test:latency` with the emulator ports free. The suite writes JSON to `test-results/`. All four cases completed in 5.4 minutes. The automated suite verifies that the observations exist; the two-second verdict comes from the raw values above.

Raw data: [cold start](../evidence/latency/cold.json), [10 requests](../evidence/latency/10.json), [25 requests](../evidence/latency/25.json), [50 requests](../evidence/latency/50.json).

## Release candidate repeat

The [release candidate](https://github.com/evanperkins7/SWEP/commit/8e9b960) ran the same workload in an isolated production-mode bundle. A production project setting in the shell confirmed the evaluation build still used the local emulators. The first creation took 4,105.04 ms and the first join took 3,626.26 ms. The four scenarios took 5.2 minutes. Both runs used a developer workstation with other release activity, so the difference between runs cannot be attributed to a particular code change.

| Active load during join | Warm observations | p50 (ms) | p95 (ms) | Maximum (ms) | Above 2,000 ms |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 300 | 155.01 | 196.17 | 213.13 | 0 |
| 25 | 300 | 152.39 | 196.76 | 270.82 | 0 |
| 50 | 300 | 171.91 | 197.78 | 225.08 | 0 |

All 30 repeat warmups were also under the threshold. Recalculate the verdict with `npm run report:latency -- docs/evidence/latency-repeat`. The report exits with status 1 for the two cold misses. The [cold data](../evidence/latency-repeat/cold.json), [10-request data](../evidence/latency-repeat/10.json), [25-request data](../evidence/latency-repeat/25.json) and [50-request data](../evidence/latency-repeat/50.json) include the tested revision.
