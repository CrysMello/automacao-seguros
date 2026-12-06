import { expect } from '@playwright/test';
import { BasePage } from '../BasePage';
import { SelectCustomizado } from '../../components/SelectCustomizado';
import { parseMoeda } from '../../utils/formatadores';

export type TipoEndosso = 'Alteração de dados cadastrais' | 'Inclusão de beneficiário';

export interface ResultadoEndosso {
  status: string;
  numeroEndosso: string;
  premioAdicional: number;
  mensagem: string;
}

/** Tela comum de endosso. O formulário de cada TIPO pode ser comum ou de produto. */
export class EndossoPage extends BasePage {
  private readonly select = new SelectCustomizado(this.page);
  readonly status = this.page.getByTestId('endosso-status');
  readonly numero = this.page.getByTestId('endosso-numero');
  readonly premioAdicional = this.page.getByTestId('endosso-premio-adicional');
  readonly erro = this.page.getByRole('alert');

  async iniciar(tipo: TipoEndosso): Promise<void> {
    await this.page.getByRole('button', { name: /solicitar endosso/i }).click();
    await this.select.selecionar('Tipo de endosso', tipo);
    await this.avancar();
  }

  async alterarContato(dados: { email?: string; celular?: string }): Promise<void> {
    if (dados.email) await this.page.getByLabel(/e-mail/i).fill(dados.email);
    if (dados.celular) await this.page.getByLabel(/celular|telefone/i).fill(dados.celular);
  }

  async confirmar(): Promise<void> {
    await this.page.getByRole('button', { name: /confirmar endosso/i }).click();
    await this.aguardarCarregamento();
  }

  async lerResultado(): Promise<ResultadoEndosso> {
    await expect(this.status.or(this.erro).first()).toBeVisible();
    if (!(await this.status.isVisible())) {
      return { status: 'Erro', numeroEndosso: '', premioAdicional: 0, mensagem: (await this.erro.first().innerText()).trim() };
    }
    const premioTexto = (await this.premioAdicional.isVisible()) ? await this.premioAdicional.innerText() : 'R$ 0,00';
    return {
      status: (await this.status.innerText()).trim(),
      numeroEndosso: (await this.numero.innerText()).trim(),
      premioAdicional: parseMoeda(premioTexto),
      mensagem: '',
    };
  }
}
