import { defineConfig } from '@playwright/test';

/**
 * Testes de ponta a ponta contra o Supabase local (`npm run db:start`) e a caixa de e-mail
 * local (Mailpit). Usa o Google Chrome instalado na máquina, sem baixar navegador.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  globalSetup: './e2e/preparar.ts',
  use: {
    baseURL: 'http://localhost:3000',
    channel: 'chrome',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000/entrar',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
