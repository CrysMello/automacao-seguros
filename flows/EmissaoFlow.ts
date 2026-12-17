import { Page } from '@playwright/test';
import { passo } from '../utils/evidencia';
import { ProdutoStrategy } from './produtos/ProdutoStrategy';
import { CotacaoFlow } from './CotacaoFlow';
import { Pagamento, Segurado } from '../data/types';
import { pagamento as pagamentos } from '../data/factories/pagamento';
import { PropostaPage } from '../pages/common/PropostaPage';
import { PagamentoPage } from '../pages/common/PagamentoPage';
import { ApolicePage } from '../pages/common/ApolicePage';
import { SelfHealingContext } from '../utils/self-healing';

export interface ResultadoEmissao {
  premio: number;
  numeroApolice: string;
}

/**
 * Jornada de EMISSÃO, comum a todos os produtos:
 * cotação > proposta (dados pessoais) > dados do produto > pagamento > apólice.
 * Cada etapa é um passo(): aparece no relatório e, no modo evidência, gera um print no Word.
 */
export class EmissaoFlow {
  private readonly cotacao: CotacaoFlow;
  private readonly proposta: PropostaPage;
  private readonly pagamentoPage: PagamentoPage;
  private readonly apolice: ApolicePage;

  constructor(private readonly page: Page, private readonly selfHealing: SelfHealingContext) {
    this.cotacao = new CotacaoFlow(page, selfHealing);
    this.proposta = new PropostaPage(page, selfHealing);
    this.pagamentoPage = new PagamentoPage(page, selfHealing);
    this.apolice = new ApolicePage(page, selfHealing);
  }

  /** Cotação + dados pessoais. Para em frente à etapa exclusiva do produto. */
  async irAteDadosDoProduto(produto: ProdutoStrategy, plano: string, segurado: Segurado): Promise<number> {
    const cotacao = await this.cotacao.cotar(produto, plano, segurado);
    if (!cotacao.aceita) {
      throw new Error(`Cotação recusada, não é possível emitir: ${cotacao.mensagem}`);
    }
    await passo(this.page, 'Proposta - dados pessoais', async () => {
      await this.cotacao.contratar();
      await this.proposta.preencherDadosPessoais(segurado);
    });
    return cotacao.premio;
  }

  /** Tudo até a tela de pagamento (útil para testar recusa de pagamento). */
  async irAtePagamento(produto: ProdutoStrategy, plano: string, segurado: Segurado): Promise<number> {
    const premio = await this.irAteDadosDoProduto(produto, plano, segurado);
    await passo(this.page, `Proposta - dados de ${produto.nomeNaTela}`, () =>
      produto.preencherDadosProposta(this.page, this.selfHealing));
    return premio;
  }

  async pagar(p: Pagamento): Promise<void> {
    await passo(this.page, `Pagamento - ${p.forma}`, () => this.pagamentoPage.pagar(p));
  }

  async validarPagamentoRecusado(): Promise<void> {
    await this.pagamentoPage.validarRecusa();
  }

  /** Jornada completa. */
  async emitir(
    produto: ProdutoStrategy,
    plano: string,
    segurado: Segurado,
    formaPagamento: Pagamento = pagamentos.boleto(),
  ): Promise<ResultadoEmissao> {
    const premio = await this.irAtePagamento(produto, plano, segurado);
    await this.pagar(formaPagamento);

    const numeroApolice = await passo(this.page, 'Emissão da apólice', async () => {
      await this.apolice.validarEmitida();
      return this.apolice.obterNumero();
    });

    return { premio, numeroApolice };
  }
}
