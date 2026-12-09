import { Page } from '@playwright/test';
import { DadosEnvioCotacaoAutomovel } from '../../../data/types';
import { BasePage } from '../../BasePage';

export interface ResultadoEnvioCotacaoAutomovel {
  titulo: string;
}

export class EnviarCotacaoPage extends BasePage {
  private readonly email = this.page.locator('#email');
  private readonly telefone = this.page.locator('#phone');
  private readonly usuario = this.page.locator('#username');
  private readonly senha = this.page.locator('#password');
  private readonly confirmarSenha = this.page.locator('#confirmpassword');
  private readonly comentarios = this.page.locator('#Comments');
  private readonly enviarBotao = this.page.getByRole('button', { name: /Send/ });
  private readonly tituloResultado = this.page.getByRole('heading', { level: 2 });

  constructor(page: Page) {
    super(page);
  }

  async preencher(dados: DadosEnvioCotacaoAutomovel): Promise<void> {
    await this.email.fill(dados.email);
    await this.telefone.fill(dados.telefone);
    await this.usuario.fill(dados.usuario);
    await this.senha.fill(dados.senha);
    await this.confirmarSenha.fill(dados.senha);
    await this.comentarios.fill(dados.comentarios);
  }

  async enviar(): Promise<void> {
    await this.enviarBotao.click();
  }

  async lerResultado(): Promise<ResultadoEnvioCotacaoAutomovel> {
    await this.tituloResultado.waitFor({ state: 'visible' });

    return {
      titulo: await this.tituloResultado.innerText(),
    };
  }
}
