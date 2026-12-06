import { Page } from '@playwright/test';
import { ProdutoStrategy } from '../ProdutoStrategy';
import { ItemSegurado } from '../../../data/types';
import { ItemSeguradoPage } from '../../../pages/produtos/itens-pessoais/ItemSeguradoPage';
import { HealingContext } from '../../../utils/resilient-locator';

export class ItensPessoaisStrategy implements ProdutoStrategy {
  readonly nomeNaTela = 'Itens Pessoais';
  readonly codigo = 'ITENS_PESSOAIS' as const;

  constructor(readonly item: ItemSegurado) {}

  async preencherDadosCotacao(page: Page, autocura: HealingContext): Promise<void> {
    await new ItemSeguradoPage(page, autocura).preencherCotacao(this.item);
  }

  async preencherDadosProposta(page: Page, autocura: HealingContext): Promise<void> {
    await new ItemSeguradoPage(page, autocura).preencherProposta(this.item);
  }
}
