import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    testTimeout: 120_000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // The worker file only passes messages, and runs in threads of its own, where coverage is not counted.
      exclude: ["src/index.ts", "src/parallel-worker.ts"],
      thresholds: { lines: 100, branches: 93, functions: 100, statements: 99 },
    },
  },
});
