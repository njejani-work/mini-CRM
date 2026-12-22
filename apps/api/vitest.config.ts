import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    setupFiles: ['test/setup.ts'],
    // All test files share one database, so run them one after another
    fileParallelism: false,
    coverage: {
    provider: 'v8',
    // Business logic only: services, shared helpers and middleware
    include: ['src/modules/**/*.service.ts', 'src/lib/**/*.ts', 'src/middleware/**/*.ts'],
    reporter: ['text-summary', 'text', 'html'],
    // The run fails if coverage drops below these
    thresholds: { lines: 80, functions: 80, branches: 75, statements: 80 },
    },
  },
  
});
