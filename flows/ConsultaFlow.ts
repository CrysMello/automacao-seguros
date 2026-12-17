import { Page } from '@playwright/test';
import { passo } from '../utils/evidencia';
import { ConsultaApolicePage, DetalheApolice } from '../pages/common/ConsultaApolicePage';
import { SelfHealingContext } from '../utils/self-healing';

export type { DetalheApolice };

/** Jornada de CONSULTA de apólice, comum a todos os produtos. */
export class ConsultaFlow {
  private readonly consulta: ConsultaApolicePage;

  constructor(private readonly page: Page, private readonly selfHealing: SelfHealingContext) {
    this.consulta = new ConsultaApolicePage(page, selfHealing);
  }

  /** Busca pelo número e abre o detalhe. */
  async porNumero(numero: string): Promise<DetalheApolice> {
    return passo(this.page, `Consulta da apólice ${numero}`, async () => {
      await this.consulta.acessar();
      await this.consulta.buscarPorNumero(numero);
      await this.consulta.abrir(numero);
      return this.consulta.lerDetalhes();
    });
  }

  /** Busca por CPF/CNPJ e devolve os números de apólice listados (vazio = nada encontrado). */
  async porDocumento(documento: string): Promise<string[]> {
    return passo(this.page, `Consulta por documento ${documento}`, async () => {
      await this.consulta.acessar();
      await this.consulta.buscarPorDocumento(documento);
      return this.consulta.numerosEncontrados();
    });
  }

  /** Abre a apólice (ponto de partida de endosso e cancelamento). */
  async abrirApolice(numero: string): Promise<void> {
    await this.consulta.acessar();
    await this.consulta.buscarPorNumero(numero);
    await this.consulta.abrir(numero);
  }
}
