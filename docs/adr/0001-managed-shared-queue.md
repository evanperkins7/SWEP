# Managed shared queue with anonymous identity

Use Firebase Authentication, Realtime Database, and callable Cloud Functions for P2's shared classroom queue. Persistent anonymous identities avoid an account-registration requirement; managed functions enforce host ownership and request transitions, while a transaction per room serializes competing joins, calls, leaves, and topic edits. All browser writes to authoritative records are denied, so changing the interface mode cannot grant host access.

The database transaction stores private requests and a public queue projection together. Only the host reads all questions; authenticated participants knowing the room code read the public queue, and students read their own ticket. A transaction-assigned sequence defines arrival order, and a database timestamp records join time. Browser clocks cannot affect priority. Subscriptions target the active room and ticket. A room code grants participation, not host authority.

P2 revised C02 to an online database and preferred avoiding a custom server. Supabase/Postgres was considered for SQL transactions, but Firebase provides anonymous identity, subscriptions, and a Java-based emulator without Docker. Browser-only writes were rejected because they cannot enforce controller rules against forged commands. Managed functions require production account/billing configuration, but the local emulator path requires no paid cloud account. Production deployment is separate and has not been performed.

Host configuration manages topics, as P2's interfaces specify. Do not introduce an independent question bank. Require a short question on join because both submissions include it in a valid join; avatar customization remains optional. These implementation decisions resolve S01/S02 for P2. They do not rewrite the historical P1 wording.

The implementation branches are stacked on the planning branch while the default branch stays reviewable and unchanged. Each branch is pushed with focused commits and its actual checks. A teammate's review and real outside-user sessions remain human evidence; no approvals or participant feedback will be fabricated.

Sources: [transactions](https://firebase.google.com/docs/database/web/read-and-write), [anonymous authentication](https://firebase.google.com/docs/auth/web/anonymous-auth), [callable functions](https://firebase.google.com/docs/functions/callable), [emulators](https://firebase.google.com/docs/emulator-suite/install_and_configure).
