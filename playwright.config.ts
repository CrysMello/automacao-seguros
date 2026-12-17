import { randomUUID } from 'node:crypto';
import { defineConfig, devices, type ReporterDescription } from '@playwright/test';
import { env } from './config/env';
import { authFile } from './config/perfis';

process.env.SELF_HEALING_EXECUCAO_ID = randomUUID();

// Modo evidência em Word (EVIDENCIAS=word): print por passo + um .docx por teste em evidencias/
const EVIDENCIA_WORD = (process.env.EVIDENCIAS ?? '').trim().toLowerCase() === 'word';

const reporters: ReporterDescription[] = [
  ['list'],
  ['html', { open: 'never' }],
  ['allure-playwright', { resultsDir: 'allure-results' }],
];
if (EVIDENCIA_WORD) reporters.push(['./reporters/evidencia-word.ts']);
reporters.push(['./reporters/self-healing-json.ts']);

const produtos = ['itens-pessoais', 'protecao-pessoal', 'consorcio'];

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 4 : undefined,
  timeout: 90_000,
  expect: { timeout: 10_000 },

  reporter: reporters,

  use: {
    ...devices['Desktop Chrome'],
    baseURL: env.baseUrl,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    testIdAttribute: 'data-testid',
    // Evidências apenas nas falhas (auditoria / homologação com o negócio)
    trace: 'retain-on-failure',
    screenshot: EVIDENCIA_WORD ? 'on' : 'only-on-failure', // no modo evidência: tela final de todo teste
    video: 'retain-on-failure',
  },

  projects: [
    // 1) Faz o login UMA vez por perfil e salva a sessão em .auth/
    { name: 'setup', testMatch: /auth\.setup\.ts/ },

    // 2) Testes do próprio login: começam SEM sessão
    {
      name: 'login',
      testMatch: /login\/.*\.spec\.ts/,
      use: { storageState: { cookies: [], origins: [] } },
    },

    // 3) Regras de cálculo/aceitação via API: sem navegador
    { name: 'api', testMatch: /api\/.*\.spec\.ts/ },

    // 4) Um projeto por produto, já autenticado (inclui subpastas, ex.: endosso/)
    ...produtos.map((produto) => ({
      name: produto,
      testMatch: new RegExp(`${produto}/.*\\.spec\\.ts`),
      dependencies: ['setup'],
      use: { storageState: authFile('corretor') },
    })),

    // 5) Seed dos agentes do Playwright/Copilot (abre o sistema já logado)
    {
      name: 'seed',
      testMatch: /seed\.spec\.ts/,
      dependencies: ['setup'],
      use: { storageState: authFile('corretor') },
    },

    // Aplicação de demonstração externa; sem autenticação da seguradora.
    {
      name: 'automovel',
      testMatch: /automovel\/.*\.spec\.ts/,
      use: { baseURL: 'https://sampleapp.tricentis.com/101/' },
    },
  ],
});
