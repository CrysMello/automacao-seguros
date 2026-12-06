import { expect } from '@playwright/test';
import { BasePage } from '../BasePage';
import { SelectCustomizado } from '../../components/SelectCustomizado';
import { parseMoeda } from '../../utils/formatadores';

export type MotivoCancelamento = 'A pedido do segurado' | 'Falta de pagamento' | 'Venda do bem';

export interface ResultadoCancelamento {
  status: string;
  valorRestituicao: number;
}

export class CancelamentoPage extends BasePage {
  private readonly select = new SelectCustomizado(this.page);
  readonly valorRestituicao = this.page.getByTestId('valor-restituicao');
  readonly statusApolice = this.page.getByTestId('detalhe-status');

  async iniciar(motivo: MotivoCancelamento): Promise<void> {
    await this.page.getByRole('button', { name: /cancelar apólice/i }).click();
    await this.select.selecionar('Motivo do cancelamento', motivo);
    await this.page.getByRole('button', { name: /simular/i }).click();
    await this.aguardarCarregamento();
  }

  async lerRestituicao(): Promise<number> {
    await expect(this.valorRestituicao).toBeVisible();
    return parseMoeda(await this.valorRestituicao.innerText());
  }

  async confirmar(): Promise<void> {
    await this.page.getByRole('button', { name: /confirmar cancelamento/i }).click();
    await this.aguardarCarregamento();
  }

  async lerStatus(): Promise<string> {
    return (await this.statusApolice.innerText()).trim();
  }
}
