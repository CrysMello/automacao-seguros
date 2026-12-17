import { Page } from '@playwright/test';
import { grupo, passo } from '../utils/evidencia';
import { ProdutoStrategy } from './produtos/ProdutoStrategy';
import { Segurado } from '../data/types';
import { CotacaoPage, ResultadoCotacao } from '../pages/common/CotacaoPage';
import { SelfHealingContext } from '../utils/self-healing';

export type { ResultadoCotacao };

/** Jornada de COTAÇÃO, comum a todos os produtos. */
export class CotacaoFlow {
  private readonly cotacaoPage: CotacaoPage;

  constructor(private readonly page: Page, private readonly selfHealing: SelfHealingContext) {
    this.cotacaoPage = new CotacaoPage(page, selfHealing);
  }

  async cotar(produto: ProdutoStrategy, plano: string, segurado: Segurado): Promise<ResultadoCotacao> {
    return grupo(`Cotação - ${produto.nomeNaTela} / ${plano}`, async () => {
      await passo(this.page, 'Selecionar produto e plano', async () => {
        await this.cotacaoPage.acessar();
        await this.cotacaoPage.selecionarProduto(produto.nomeNaTela);
        await this.cotacaoPage.selecionarPlano(plano);
      });
      await passo(this.page, 'Preencher dados do segurado', () => this.cotacaoPage.preencherSegurado(segurado));
      await passo(this.page, `Preencher dados de ${produto.nomeNaTela}`, () =>
        produto.preencherDadosCotacao(this.page, this.selfHealing));
      return passo(this.page, 'Calcular prêmio', () => this.cotacaoPage.calcular());
    });
  }

  /** Salva a cotação atual e devolve o número gerado. */
  async salvar(): Promise<string> {
    return passo(this.page, 'Salvar cotação', () => this.cotacaoPage.salvar());
  }

  /** Segue da cotação para a proposta (usado pela emissão). */
  async contratar(): Promise<void> {
    await this.cotacaoPage.contratar();
  }
}
