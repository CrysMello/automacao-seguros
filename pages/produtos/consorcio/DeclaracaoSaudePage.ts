import { BasePage } from '../../BasePage';
import { DadosSaude } from '../../../data/types';

/** Tela exclusiva de Saúde: declaração pessoal de saúde (DPS). */
export class DeclaracaoSaudePage extends BasePage {
  private async responder(pergunta: RegExp, sim: boolean): Promise<void> {
    const grupo = this.page.getByRole('radiogroup', { name: pergunta });
    await grupo.getByRole('radio', { name: sim ? 'Sim' : 'Não' }).check();
  }

  async preencher(dados: DadosSaude): Promise<void> {
    await this.page.getByLabel(/peso/i).fill(String(dados.pesoKg));
    await this.page.getByLabel(/altura/i).fill(String(dados.alturaCm));
    await this.responder(/doença preexistente/i, dados.doencaPreexistente);
    await this.responder(/fumante/i, dados.fumante);
    await this.responder(/cirurgia/i, dados.cirurgiaRecente);
    await this.avancar();
  }
}
