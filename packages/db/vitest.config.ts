import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Um arquivo por vez: cada teste roda numa transação desfeita no fim, contra o mesmo banco local.
    fileParallelism: false,
    testTimeout: 20_000,
    globalSetup: './test/preparar.ts',
  },
});
