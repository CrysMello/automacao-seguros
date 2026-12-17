import { Page } from '@playwright/test';
import { grupo, passo } from '../utils/evidencia';
import { ConsultaFlow } from './ConsultaFlow';
import { Beneficiario } from '../data/types';
import { EndossoPage, ResultadoEndosso } from '../pages/common/EndossoPage';
import { BeneficiarioPage } from '../pages/produtos/consorcio/BeneficiarioPage';
import { SelfHealingContext } from '../utils/self-healing';

export type { ResultadoEndosso };

/**
 * Jornada de ENDOSSO. Um método por TIPO de endosso.
 * Tipos comuns a todos os produtos usam só pages/common;
 * tipos exclusivos (ex.: beneficiário de Saúde) usam a page do produto.
 */
export class EndossoFlow {
  private readonly consulta: ConsultaFlow;
  private readonly endosso: EndossoPage;

  constructor(private readonly page: Page, private readonly selfHealing: SelfHealingContext) {
    this.consulta = new ConsultaFlow(page, selfHealing);
    this.endosso = new EndossoPage(page, selfHealing);
  }

  async alterarDadosCadastrais(
    numeroApolice: string,
    dados: { email?: string; celular?: string },
  ): Promise<ResultadoEndosso> {
    return grupo(`Endosso de dados cadastrais - ${numeroApolice}`, async () => {
      await passo(this.page, 'Abrir a apólice', () => this.consulta.abrirApolice(numeroApolice));
      await passo(this.page, 'Iniciar endosso de dados cadastrais', () => this.endosso.iniciar('Alteração de dados cadastrais'));
      await passo(this.page, 'Alterar dados de contato', () => this.endosso.alterarContato(dados));
      await passo(this.page, 'Confirmar endosso', () => this.endosso.confirmar());
      return this.endosso.lerResultado();
    });
  }

  /** Exclusivo de Saúde. */
  async incluirBeneficiario(numeroApolice: string, beneficiario: Beneficiario): Promise<ResultadoEndosso> {
    return grupo(`Endosso de inclusão de beneficiário - ${numeroApolice}`, async () => {
      await passo(this.page, 'Abrir a apólice', () => this.consulta.abrirApolice(numeroApolice));
      await passo(this.page, 'Iniciar endosso de inclusão de beneficiário', () => this.endosso.iniciar('Inclusão de beneficiário'));
      await passo(this.page, 'Preencher dados do beneficiário', () =>
        new BeneficiarioPage(this.page, this.selfHealing).incluir(beneficiario));
      await passo(this.page, 'Confirmar endosso', () => this.endosso.confirmar());
      return this.endosso.lerResultado();
    });
  }
}
