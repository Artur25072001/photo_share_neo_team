import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // файли послідовно: усі e2e користуються однією базою, а перший
    // зареєстрований користувач стає admin — паралельність ламає детермінізм
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
