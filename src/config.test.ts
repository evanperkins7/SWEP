import { test } from "node:test";
import assert from "node:assert/strict";
import { readBackendConfig } from "./config.ts";

test("a fresh clone defaults to an isolated demo emulator project", () => {
  const config = readBackendConfig({});
  assert.equal(config.mode, "emulator");
  assert.equal(config.firebase.projectId, "demo-table");
  assert.equal(config.emulatorHost, "127.0.0.1");
});

test("emulator mode cannot silently point at a real Firebase project", () => {
  assert.throws(
    () => readBackendConfig({ VITE_FIREBASE_PROJECT_ID: "classroom-live" }),
    /demo-/,
  );
  assert.throws(
    () => readBackendConfig({ VITE_BACKEND_MODE: "prod" }),
    /emulator or production/,
  );
  assert.throws(
    () => readBackendConfig({ VITE_EMULATOR_HOST: "https://example.com/path" }),
    /hostname/,
  );
});

test("production mode fails clearly instead of falling back to local state", () => {
  assert.throws(
    () => readBackendConfig({ VITE_BACKEND_MODE: "production" }),
    /Missing production/,
  );
  const config = readBackendConfig({
    VITE_BACKEND_MODE: "production",
    VITE_FIREBASE_API_KEY: "public-project-key",
    VITE_FIREBASE_AUTH_DOMAIN: "classroom.firebaseapp.com",
    VITE_FIREBASE_DATABASE_URL: "https://classroom-default-rtdb.firebaseio.com",
    VITE_FIREBASE_PROJECT_ID: "classroom",
    VITE_FIREBASE_APP_ID: "classroom-app",
  });
  assert.equal(config.mode, "production");
  assert.equal(config.firebase.projectId, "classroom");
});
