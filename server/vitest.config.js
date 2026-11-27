import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  root: fileURLToPath(new URL("../", import.meta.url)),
  test: {
    environment: "node",
    pool: "threads",
    include: ["server/tests/**/*.test.js", "client/tests/**/*.test.js"],
  },
});
