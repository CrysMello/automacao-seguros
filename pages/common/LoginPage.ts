import { expect } from '@playwright/test';
import { BasePage } from '../BasePage';

export class LoginPage extends BasePage {
  readonly campoUsuario = this.page.getByLabel(/usuário|e-mail|cpf/i);
  readonly campoSenha = this.page.getByLabel(/senha/i);
  readonly botaoEntrar = this.page.getByRole('button', { name: /entrar|acessar/i });
  readonly mensagemErro = this.page.getByRole('alert');

  async acessar(): Promise<void> {
    await this.page.goto('/login');
  }

  async entrar(usuario: string, senha: string): Promise<void> {
    await this.campoUsuario.fill(usuario);
    await this.campoSenha.fill(senha);
    await this.botaoEntrar.click();
  }

  async validarLogado(): Promise<void> {
    await expect(this.page).toHaveURL(/\/(home|dashboard|inicio)/);
  }

  async validarErro(texto: string | RegExp): Promise<void> {
    await expect(this.mensagemErro).toContainText(texto);
  }
}
