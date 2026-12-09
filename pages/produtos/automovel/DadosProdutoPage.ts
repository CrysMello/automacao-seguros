import { Page } from '@playwright/test';
import { DadosProdutoAutomovel } from '../../../data/types';
import { BasePage } from '../../BasePage';

export class DadosProdutoPage extends BasePage {
  private readonly dataInicio = this.page.locator('#startdate');
  private readonly somaSegurada = this.page.locator('#insurancesum');
  private readonly classificacaoBonus = this.page.locator('#meritrating');
  private readonly seguroDanos = this.page.locator('#damageinsurance');
  private readonly protecaoEuropa = this.page.getByRole('checkbox', {
    name: 'Euro Protection',
    exact: true,
  });
  private readonly defesaJuridica = this.page.getByRole('checkbox', {
    name: 'Legal Defense Insurance',
    exact: true,
  });
  private readonly carroReserva = this.page.locator('#courtesycar');
  private readonly proximo = this.page.getByRole('button', { name: /Next/ });

  constructor(page: Page) {
    super(page);
  }

  async preencher(dados: DadosProdutoAutomovel): Promise<void> {
    await this.dataInicio.fill(dados.dataInicio);
    await this.somaSegurada.selectOption(dados.somaSegurada);
    await this.classificacaoBonus.selectOption(dados.classificacaoBonus);
    await this.seguroDanos.selectOption(dados.seguroDanos);
    if (dados.protecaoEuropa) {
      await this.page.locator('label').filter({ has: this.protecaoEuropa }).click();
    }
    if (dados.defesaJuridica) {
      await this.page.locator('label').filter({ has: this.defesaJuridica }).click();
    }
    await this.carroReserva.selectOption(dados.carroReserva);
  }

  async avancar(): Promise<void> {
    await this.proximo.click();
  }

  async lerDadosPreenchidos(): Promise<DadosProdutoAutomovel> {
    const [
      dataInicio,
      somaSegurada,
      classificacaoBonus,
      seguroDanos,
      protecaoEuropa,
      defesaJuridica,
      carroReserva,
    ] = await Promise.all([
      this.dataInicio.inputValue(),
      this.somaSegurada.inputValue(),
      this.classificacaoBonus.inputValue(),
      this.seguroDanos.inputValue(),
      this.protecaoEuropa.isChecked(),
      this.defesaJuridica.isChecked(),
      this.carroReserva.inputValue(),
    ]);

    if (seguroDanos !== 'No Coverage' && seguroDanos !== 'Partial Coverage' && seguroDanos !== 'Full Coverage') {
      throw new Error(`Opção de seguro contra danos inesperada: "${seguroDanos}".`);
    }
    if (carroReserva !== 'Yes' && carroReserva !== 'No') {
      throw new Error(`Opção de carro reserva inesperada: "${carroReserva}".`);
    }

    return {
      dataInicio,
      somaSegurada,
      classificacaoBonus,
      seguroDanos,
      protecaoEuropa,
      defesaJuridica,
      carroReserva,
    };
  }
}
