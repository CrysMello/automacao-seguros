import { Page } from '@playwright/test';
import { ProdutoStrategy } from '../ProdutoStrategy';
import { ItemSegurado } from '../../../data/types';
import { ItemSeguradoPage } from '../../../pages/produtos/itens-pessoais/ItemSeguradoPage';
import { SelfHealingContext } from '../../../utils/self-healing';

export class ItensPessoaisStrategy implements ProdutoStrategy {
  readonly nomeNaTela = 'Itens Pessoais';
  readonly codigo = 'ITENS_PESSOAIS' as const;

  constructor(readonly item: ItemSegurado) {}

  async preencherDadosCotacao(page: Page, selfHealing: SelfHealingContext): Promise<void> {
    await new ItemSeguradoPage(page, selfHealing).preencherCotacao(this.item);
  }

  async preencherDadosProposta(page: Page, selfHealing: SelfHealingContext): Promise<void> {
    await new ItemSeguradoPage(page, selfHealing).preencherProposta(this.item);
  }
}
