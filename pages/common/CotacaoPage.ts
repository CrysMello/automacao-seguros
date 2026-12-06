import { expect } from '@playwright/test';
import { BasePage } from '../BasePage';
import { SelectCustomizado } from '../../components/SelectCustomizado';
import { Segurado } from '../../data/types';
import { formatarData, parseMoeda } from '../../utils/formatadores';

export interface ResultadoCotacao {
  aceita: boolean;
  premio: number;
  mensagem: string;
}

export class CotacaoPage extends BasePage {
  private readonly select = new SelectCustomizado(this.page);
  readonly valorPremio = this.page.getByTestId('valor-premio');
  readonly mensagemRecusa = this.page.getByTestId('mensagem-recusa');
  readonly erroValidacao = this.page.getByRole('alert');
  readonly numeroCotacao = this.page.getByTestId('numero-cotacao');

  async acessar(): Promise<void> {
    await this.page.goto('/cotacao/nova');
  }

  async selecionarProduto(produto: string): Promise<void> {
    await this.select.selecionar('Produto', produto);
  }

  async selecionarPlano(plano: string): Promise<void> {
    await this.select.selecionar('Plano', plano);
  }

  async preencherSegurado(segurado: Segurado): Promise<void> {
    await this.page.getByLabel('CPF').fill(segurado.cpf);
    await this.page.getByLabel(/data de nascimento/i).fill(formatarData(segurado.dataNascimento));
    await this.page.getByLabel('CEP').fill(segurado.endereco.cep);
  }

  /** Calcula e devolve o resultado: prêmio (aceita) ou mensagem (recusa/erro). */
  async calcular(): Promise<ResultadoCotacao> {
    await this.page.getByRole('button', { name: /calcular/i }).click();
    await this.aguardarCarregamento();

    // Espera aparecer QUALQUER um dos três desfechos possíveis
    await expect(this.valorPremio.or(this.mensagemRecusa).or(this.erroValidacao).first()).toBeVisible();

    if (await this.valorPremio.isVisible()) {
      return { aceita: true, premio: parseMoeda(await this.valorPremio.innerText()), mensagem: '' };
    }
    const mensagem = (await this.mensagemRecusa.isVisible())
      ? await this.mensagemRecusa.innerText()
      : await this.erroValidacao.first().innerText();
    return { aceita: false, premio: 0, mensagem: mensagem.trim() };
  }

  async salvar(): Promise<string> {
    await this.page.getByRole('button', { name: /salvar cotação/i }).click();
    await expect(this.numeroCotacao).toBeVisible();
    return (await this.numeroCotacao.innerText()).trim();
  }

  async contratar(): Promise<void> {
    await this.page.getByRole('button', { name: /contratar/i }).click();
    await this.aguardarCarregamento();
  }
}
