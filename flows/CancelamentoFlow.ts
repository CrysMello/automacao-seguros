import { Page } from '@playwright/test';
import { grupo, passo } from '../utils/evidencia';
import { ConsultaFlow } from './ConsultaFlow';
import { CancelamentoPage, MotivoCancelamento, ResultadoCancelamento } from '../pages/common/CancelamentoPage';
import { SelfHealingContext } from '../utils/self-healing';

export type { MotivoCancelamento, ResultadoCancelamento };

/** Jornada de CANCELAMENTO, comum a todos os produtos. Irreversível: use apólice criada no próprio teste. */
export class CancelamentoFlow {
  private readonly consulta: ConsultaFlow;
  private readonly cancelamento: CancelamentoPage;

  constructor(private readonly page: Page, private readonly selfHealing: SelfHealingContext) {
    this.consulta = new ConsultaFlow(page, selfHealing);
    this.cancelamento = new CancelamentoPage(page, selfHealing);
  }

  async cancelar(numeroApolice: string, motivo: MotivoCancelamento): Promise<ResultadoCancelamento> {
    return grupo(`Cancelamento - ${numeroApolice} (${motivo})`, async () => {
      await passo(this.page, 'Abrir a apólice', () => this.consulta.abrirApolice(numeroApolice));
      const valorRestituicao = await passo(this.page, 'Simular cancelamento e restituição', async () => {
        await this.cancelamento.iniciar(motivo);
        return this.cancelamento.lerRestituicao();
      });
      await passo(this.page, 'Confirmar cancelamento', () => this.cancelamento.confirmar());
      return { status: await this.cancelamento.lerStatus(), valorRestituicao };
    });
  }
}
