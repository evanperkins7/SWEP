export type BackendConfig = {
  mode: "emulator" | "production";
  emulatorHost: string;
  firebase: {
    apiKey: string;
    authDomain: string;
    databaseURL: string;
    projectId: string;
    appId: string;
  };
};

export function readBackendConfig(
  env: Record<string, string | undefined>,
): BackendConfig {
  const mode = env.VITE_BACKEND_MODE || "emulator";
  if (mode !== "emulator" && mode !== "production")
    throw new Error("VITE_BACKEND_MODE must be emulator or production.");
  const projectId =
    env.VITE_FIREBASE_PROJECT_ID || (mode === "emulator" ? "demo-table" : "");
  const emulatorHost = env.VITE_EMULATOR_HOST || "127.0.0.1";
  if (emulatorHost.includes("://") || /[\s/]/.test(emulatorHost))
    throw new Error(
      "VITE_EMULATOR_HOST must be a hostname or IP without a URL scheme or path.",
    );
  if (mode === "emulator" && !/^demo-[a-z0-9-]+$/.test(projectId))
    throw new Error(
      "Emulator mode requires a demo- project ID to avoid contacting production.",
    );
  const firebase = {
    apiKey:
      env.VITE_FIREBASE_API_KEY || (mode === "emulator" ? "demo-api-key" : ""),
    authDomain:
      env.VITE_FIREBASE_AUTH_DOMAIN ||
      (mode === "emulator" ? projectId + ".firebaseapp.com" : ""),
    databaseURL:
      env.VITE_FIREBASE_DATABASE_URL ||
      (mode === "emulator"
        ? "https://" + projectId + "-default-rtdb.firebaseio.com"
        : ""),
    projectId,
    appId: env.VITE_FIREBASE_APP_ID || (mode === "emulator" ? "demo-app" : ""),
  };
  if (mode === "production") {
    const missing = Object.entries(firebase)
      .filter(([, value]) => !value.trim())
      .map(([key]) => key);
    if (missing.length)
      throw new Error(
        "Missing production Firebase configuration: " + missing.join(", "),
      );
    if (projectId.startsWith("demo-"))
      throw new Error("Production mode requires a real Firebase project ID.");
    if (!firebase.databaseURL.startsWith("https://"))
      throw new Error("Production databaseURL must use HTTPS.");
  }
  return { mode, emulatorHost, firebase };
}
