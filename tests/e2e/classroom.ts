import { randomUUID } from "node:crypto";
export async function addWaiters(code: string, first: number, last: number) {
  if (
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099" ||
    process.env.FIREBASE_DATABASE_EMULATOR_HOST !== "127.0.0.1:9000"
  )
    throw new Error(
      "Classroom fixtures require the local demo-table emulators.",
    );
  async function add(index: number) {
    const auth = await fetch(
      "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnSecureToken: true }),
      },
    );
    if (!auth.ok) throw new Error("Fixture identity failed: " + auth.status);
    const { idToken } = await auth.json();
    const name = "Student " + String(index).padStart(2, "0");
    const response = await fetch(
      "http://127.0.0.1:5001/demo-table/us-central1/queueAction",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + idToken,
        },
        body: JSON.stringify({
          data: {
            code,
            operationId: randomUUID(),
            command: {
              action: "join",
              student: {
                name,
                topicId: index % 2 ? "concept" : "debug",
                question: "Question from " + name,
              },
            },
          },
        }),
      },
    );
    if (!response.ok)
      throw new Error(
        "Fixture join failed for " + name + ": " + response.status,
      );
  }
  // Batch by four to exercise concurrent independent identities at classroom sizes.
  for (let start = first; start <= last; start += 4)
    await Promise.all(
      Array.from({ length: Math.min(4, last - start + 1) }, (_, i) =>
        add(start + i),
      ),
    );
}
