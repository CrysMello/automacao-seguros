import { expect } from '@playwright/test';
import { BasePage } from '../BasePage';

export interface DetalheApolice {
  numero: string;
  status: string;
  produto: string;
  plano: string;
  documento: string;
}

export class ConsultaApolicePage extends BasePage {
  readonly resultados = this.page.getByTestId('resultado-numero-apolice');
  readonly semResultado = this.page.getByTestId('sem-resultado');

  async acessar(): Promise<void> {
    await this.page.goto('/apolices/consulta');
  }

  async buscarPorNumero(numero: string): Promise<void> {
    await this.page.getByLabel(/número da apólice/i).fill(numero);
    await this.page.getByRole('button', { name: /buscar|pesquisar/i }).click();
    await this.aguardarCarregamento();
  }

  async buscarPorDocumento(documento: string): Promise<void> {
    await this.page.getByLabel(/cpf\/cnpj|documento/i).fill(documento);
    await this.page.getByRole('button', { name: /buscar|pesquisar/i }).click();
    await this.aguardarCarregamento();
  }

  async numerosEncontrados(): Promise<string[]> {
    await expect(this.resultados.or(this.semResultado).first()).toBeVisible();
    return (await this.resultados.allInnerTexts()).map((t) => t.trim());
  }

  async abrir(numero: string): Promise<void> {
    await this.resultados.filter({ hasText: numero }).click();
    await this.aguardarCarregamento();
  }

  async lerDetalhes(): Promise<DetalheApolice> {
    const texto = async (id: string) => (await this.page.getByTestId(id).innerText()).trim();
    return {
      numero: await texto('detalhe-numero'),
      status: await texto('detalhe-status'),
      produto: await texto('detalhe-produto'),
      plano: await texto('detalhe-plano'),
      documento: await texto('detalhe-documento'),
    };
  }
}
