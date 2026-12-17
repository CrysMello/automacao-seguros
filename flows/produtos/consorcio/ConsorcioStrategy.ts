import { Page } from '@playwright/test';
import { ProdutoStrategy } from '../ProdutoStrategy';
import { DadosSaude } from '../../../data/types';
import { DeclaracaoSaudePage } from '../../../pages/produtos/consorcio/DeclaracaoSaudePage';
import { SelfHealingContext } from '../../../utils/self-healing';

export class ConsorcioStrategy implements ProdutoStrategy {
  readonly nomeNaTela = 'Saúde';
  readonly codigo = 'SAUDE' as const;

  constructor(readonly dados: DadosSaude) {}

  /** Saúde não tem campo extra na cotação: o prêmio depende da idade (dados do segurado). */
  async preencherDadosCotacao(_page: Page, _selfHealing: SelfHealingContext): Promise<void> {}

  async preencherDadosProposta(page: Page, selfHealing: SelfHealingContext): Promise<void> {
    await new DeclaracaoSaudePage(page, selfHealing).preencher(this.dados);
  }
}
