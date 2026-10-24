import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "server-only": "next/dist/compiled/server-only/empty.js",
    },
  },
  test: {
    server: { deps: { inline: ["next-intl"] } },
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
  },
});
