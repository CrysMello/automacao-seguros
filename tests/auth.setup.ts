import { test as setup } from '@playwright/test';
import { LoginPage } from '../pages/common/LoginPage';
import { credenciais } from '../config/env';
import { PERFIS, authFile } from '../config/perfis';

/**
 * Executa antes dos projetos de produto (ver "dependencies" no playwright.config.ts).
 * Loga uma vez por perfil e salva a sessão; os demais testes já começam logados.
 *
 * Alternativa mais rápida, se houver endpoint de autenticação:
 *   const resp = await request.post(`${env.apiUrl}/auth/login`, { data: { usuario, senha } });
 *   e grave o token/cookie no storageState.
 */
for (const perfil of PERFIS) {
  setup(`autentica perfil ${perfil}`, async ({ page }) => {
    const { usuario, senha } = credenciais(perfil);
    const login = new LoginPage(page);

    await login.acessar();
    await login.entrar(usuario, senha);
    await login.validarLogado();

    await page.context().storageState({ path: authFile(perfil) });
  });
}
