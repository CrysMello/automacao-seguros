import { expect } from '@playwright/test';
import { BasePage } from '../BasePage';
import { Pagamento } from '../../data/types';

const ROTULOS: Record<Pagamento['forma'], RegExp> = {
  boleto: /boleto/i,
  pix: /pix/i,
  cartao: /cartão de crédito/i,
  debito: /débito automático/i,
};

export class PagamentoPage extends BasePage {
  readonly mensagemRecusa = this.page.getByTestId('pagamento-recusado');

  async pagar(p: Pagamento): Promise<void> {
    await this.page.getByRole('radio', { name: ROTULOS[p.forma] }).check();

    if (p.forma === 'cartao') {
      await this.page.getByLabel(/número do cartão/i).fill(p.cartao.numero);
      await this.page.getByLabel(/nome impresso/i).fill(p.cartao.nome);
      await this.page.getByLabel(/validade/i).fill(p.cartao.validade);
      await this.page.getByLabel(/cvv|código de segurança/i).fill(p.cartao.cvv);
      await this.page.getByLabel(/parcelas/i).selectOption(String(p.parcelas));
    }

    if (p.forma === 'debito') {
      await this.page.getByLabel(/^banco$/i).selectOption(p.conta.banco);
      await this.page.getByLabel(/^agência$/i).fill(p.conta.agencia);
      await this.page.getByLabel(/dígito da agência/i).fill(p.conta.agenciaDv);
      await this.page.getByLabel(/^conta$/i).fill(p.conta.conta);
      await this.page.getByLabel(/dígito da conta/i).fill(p.conta.contaDv);
    }

    await this.page.getByRole('checkbox', { name: /li e aceito/i }).check();
    await this.page.getByRole('button', { name: /finalizar|confirmar/i }).click();
    await this.aguardarCarregamento();
  }

  async validarRecusa(texto: string | RegExp = /recusado|não autorizado/i): Promise<void> {
    await expect(this.mensagemRecusa).toContainText(texto);
  }
}
