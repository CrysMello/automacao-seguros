import { Page } from '@playwright/test';
import { ProdutoStrategy } from '../ProdutoStrategy';
import { Empresa } from '../../../data/types';
import { DadosEmpresaPage } from '../../../pages/produtos/protecao-pessoal/DadosEmpresaPage';
import { SelfHealingContext } from '../../../utils/self-healing';

export class ProtecaoPessoalStrategy implements ProdutoStrategy {
  readonly nomeNaTela = 'Empresarial';
  readonly codigo = 'EMPRESARIAL' as const;

  constructor(readonly empresa: Empresa) {}

  async preencherDadosCotacao(page: Page, selfHealing: SelfHealingContext): Promise<void> {
    await new DadosEmpresaPage(page, selfHealing).preencherCotacao(this.empresa);
  }

  async preencherDadosProposta(page: Page, selfHealing: SelfHealingContext): Promise<void> {
    await new DadosEmpresaPage(page, selfHealing).preencherProposta(this.empresa);
  }
}
