import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/feed": "http://127.0.0.1:3001",
      "/swipe": "http://127.0.0.1:3001",
      "/matches": "http://127.0.0.1:3001",
    },
  },
  test: {
    environment: "node",
    pool: "threads",
    include: ["tests/**/*.test.js"],
  },
});
