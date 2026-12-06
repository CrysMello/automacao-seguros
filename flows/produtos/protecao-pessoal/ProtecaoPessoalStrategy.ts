import { Page } from '@playwright/test';
import { ProdutoStrategy } from '../ProdutoStrategy';
import { Empresa } from '../../../data/types';
import { DadosEmpresaPage } from '../../../pages/produtos/protecao-pessoal/DadosEmpresaPage';
import { HealingContext } from '../../../utils/resilient-locator';

export class ProtecaoPessoalStrategy implements ProdutoStrategy {
  readonly nomeNaTela = 'Empresarial';
  readonly codigo = 'EMPRESARIAL' as const;

  constructor(readonly empresa: Empresa) {}

  async preencherDadosCotacao(page: Page, autocura: HealingContext): Promise<void> {
    await new DadosEmpresaPage(page, autocura).preencherCotacao(this.empresa);
  }

  async preencherDadosProposta(page: Page, autocura: HealingContext): Promise<void> {
    await new DadosEmpresaPage(page, autocura).preencherProposta(this.empresa);
  }
}
