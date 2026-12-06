import { expect } from '@playwright/test';
import { BasePage } from '../../BasePage';
import { SelectCustomizado } from '../../../components/SelectCustomizado';
import { Empresa } from '../../../data/types';

/** Tela exclusiva do Empresarial: dados da pessoa jurídica. */
export class DadosEmpresaPage extends BasePage {
  private readonly select = new SelectCustomizado(this.page);
  readonly erroCnpj = this.page.getByTestId('erro-cnpj');

  /** Na cotação: dados que influenciam o prêmio. */
  async preencherCotacao(empresa: Empresa): Promise<void> {
    await this.select.selecionar('Ramo de atividade', empresa.atividade);
    await this.page.getByLabel(/faturamento anual/i).fill(String(empresa.faturamentoAnual));
    await this.page.getByLabel(/número de funcionários/i).fill(String(empresa.funcionarios));
  }

  /** Na proposta: identificação da empresa. */
  async preencherProposta(empresa: Empresa): Promise<void> {
    await this.page.getByLabel('CNPJ').fill(empresa.cnpj);
    await this.page.getByLabel(/razão social/i).fill(empresa.razaoSocial);
    await this.avancar();
  }

  async validarCnpjInvalido(): Promise<void> {
    await expect(this.erroCnpj).toContainText(/cnpj inválido/i);
  }
}
