import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  ...(mode === "classroom-test" && {
    // The test bundle uses the app's loopback defaults, including when a developer
    // has configured VITE_* values for a real deployment in their shell or .env.
    envDir: false,
    envPrefix: "TABLE_CLASSROOM_TEST_",
    build: { outDir: "tmp/classroom-preview" },
  }),
}));
