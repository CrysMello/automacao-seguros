import { Page } from '@playwright/test';
import { DadosVeiculoAutomovel } from '../../../data/types';
import { DadosVeiculoPage } from '../../../pages/produtos/automovel/DadosVeiculoPage';
import { grupo, passo } from '../../../utils/evidencia';

export interface ResultadoPreenchimentoVeiculo {
  dadosVeiculo: DadosVeiculoAutomovel;
  tituloEtapaSeguinte: string;
}

export class AutomovelCotacaoFlow {
  private readonly dadosVeiculo: DadosVeiculoPage;

  constructor(private readonly page: Page) {
    this.dadosVeiculo = new DadosVeiculoPage(page);
  }

  async preencherDadosVeiculo(dados: DadosVeiculoAutomovel): Promise<ResultadoPreenchimentoVeiculo> {
    return grupo('Cotação de automóvel - Tricentis', async () => {
      await passo(this.page, 'Acessar Enter Vehicle Data', () => this.dadosVeiculo.acessar());
      await passo(this.page, 'Preencher dados do veículo', () => this.dadosVeiculo.preencher(dados));
      await passo(this.page, 'Avançar para Enter Insurant Data', () => this.dadosVeiculo.avancar());
      return {
        dadosVeiculo: await this.dadosVeiculo.lerDadosPreenchidos(),
        tituloEtapaSeguinte: await this.page.title(),
      };
    });
  }
}
