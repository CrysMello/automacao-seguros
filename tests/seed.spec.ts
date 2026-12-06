import { test, expect } from '../fixtures/test';

/**
 * SEED TEST: ponto de partida dos agentes do Playwright (planner / generator / healer).
 * O agente roda este teste para abrir o sistema JÁ LOGADO (sessão do auth.setup)
 * e com as fixtures do projeto disponíveis. Não contém validações de negócio.
 *
 * ⚠️ O comando "npx playwright init-agents" sobrescreve este arquivo.
 *    Depois de rodá-lo, restaure com: git checkout tests/seed.spec.ts
 */
test.describe('Seed', () => {
  test('seed - sistema aberto e autenticado', { tag: '@seed' }, async ({ page }) => {
    await page.goto('/');
    await expect(page).not.toHaveURL(/login/);
  });
});
