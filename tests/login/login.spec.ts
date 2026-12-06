import { test } from '@playwright/test';
import { LoginPage } from '../../pages/common/LoginPage';
import { credenciais } from '../../config/env';

/**
 * Único lugar onde o login é testado PELA INTERFACE.
 * Os demais testes reaproveitam a sessão salva no auth.setup.ts.
 */
test.describe('Login', { tag: '@login' }, () => {
  let login: LoginPage;

  test.beforeEach(async ({ page }) => {
    login = new LoginPage(page);
    await login.acessar();
  });

  test('acessa com credenciais válidas', { tag: '@smoke' }, async () => {
    const { usuario, senha } = credenciais('corretor');
    await login.entrar(usuario, senha);
    await login.validarLogado();
  });

  test('bloqueia senha inválida', { tag: '@regressao' }, async () => {
    const { usuario } = credenciais('corretor');
    await login.entrar(usuario, 'senha-errada-123');
    await login.validarErro(/usuário ou senha inválidos/i);
  });

  test('exige preenchimento dos campos', { tag: '@regressao' }, async () => {
    await login.botaoEntrar.click();
    await login.validarErro(/obrigatório/i);
  });
});
