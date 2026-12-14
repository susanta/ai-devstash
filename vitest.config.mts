import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // Unit tests cover server actions and utilities only, never components.
    include: ["src/actions/**/*.test.ts", "src/lib/**/*.test.ts"],
    clearMocks: true,
  },
});
