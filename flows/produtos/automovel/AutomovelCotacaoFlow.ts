import { Page } from '@playwright/test';
import {
  DadosEnvioCotacaoAutomovel,
  DadosProdutoAutomovel,
  DadosSeguradoAutomovel,
  DadosVeiculoAutomovel,
  OpcaoPrecoAutomovel,
} from '../../../data/types';
import { DadosVeiculoPage } from '../../../pages/produtos/automovel/DadosVeiculoPage';
import { DadosSeguradoPage } from '../../../pages/produtos/automovel/DadosSeguradoPage';
import { DadosProdutoPage } from '../../../pages/produtos/automovel/DadosProdutoPage';
import { SelecionarPrecoPage } from '../../../pages/produtos/automovel/SelecionarPrecoPage';
import {
  EnviarCotacaoPage,
  ResultadoEnvioCotacaoAutomovel,
} from '../../../pages/produtos/automovel/EnviarCotacaoPage';
import { grupo, passo } from '../../../utils/evidencia';

export interface ResultadoCotacaoAutomovel {
  dadosVeiculo: DadosVeiculoAutomovel;
  dadosSegurado: DadosSeguradoAutomovel;
  dadosProduto: DadosProdutoAutomovel;
  opcaoPreco: OpcaoPrecoAutomovel;
  confirmacaoEnvio: ResultadoEnvioCotacaoAutomovel;
}

export class AutomovelCotacaoFlow {
  private readonly dadosVeiculo: DadosVeiculoPage;
  private readonly dadosSegurado: DadosSeguradoPage;
  private readonly dadosProduto: DadosProdutoPage;
  private readonly selecionarPreco: SelecionarPrecoPage;
  private readonly enviarCotacao: EnviarCotacaoPage;

  constructor(private readonly page: Page) {
    this.dadosVeiculo = new DadosVeiculoPage(page);
    this.dadosSegurado = new DadosSeguradoPage(page);
    this.dadosProduto = new DadosProdutoPage(page);
    this.selecionarPreco = new SelecionarPrecoPage(page);
    this.enviarCotacao = new EnviarCotacaoPage(page);
  }

  async preencherCotacaoEEnviar(
    dadosVeiculo: DadosVeiculoAutomovel,
    dadosSegurado: DadosSeguradoAutomovel,
    dadosProduto: DadosProdutoAutomovel,
    opcaoPreco: OpcaoPrecoAutomovel,
    dadosEnvio: DadosEnvioCotacaoAutomovel,
  ): Promise<ResultadoCotacaoAutomovel> {
    return grupo('Cotação de automóvel - Tricentis', async () => {
      await passo(this.page, 'Acessar Enter Vehicle Data', () => this.dadosVeiculo.acessar());
      await passo(this.page, 'Preencher dados do veículo', () => this.dadosVeiculo.preencher(dadosVeiculo));
      const veiculoPreenchido = await this.dadosVeiculo.lerDadosPreenchidos();
      await passo(this.page, 'Avançar para Enter Insurant Data', () => this.dadosVeiculo.avancar());
      await passo(this.page, 'Preencher dados do segurado', () => this.dadosSegurado.preencher(dadosSegurado));
      const seguradoPreenchido = await this.dadosSegurado.lerDadosPreenchidos();
      await passo(this.page, 'Avançar para Enter Product Data', () => this.dadosSegurado.avancar());
      await passo(this.page, 'Preencher dados do produto', () => this.dadosProduto.preencher(dadosProduto));
      const produtoPreenchido = await this.dadosProduto.lerDadosPreenchidos();
      await passo(this.page, 'Avançar para Select Price Option', () => this.dadosProduto.avancar());
      await passo(this.page, `Selecionar opção de preço ${opcaoPreco}`, () => this.selecionarPreco.selecionar(opcaoPreco));
      const precoSelecionado = await this.selecionarPreco.lerOpcaoSelecionada();
      await passo(this.page, 'Avançar para Send Quote', () => this.selecionarPreco.avancar());
      await passo(this.page, 'Preencher dados para envio da cotação', () => this.enviarCotacao.preencher(dadosEnvio));
      await passo(this.page, 'Clicar em Send', () => this.enviarCotacao.enviar());
      const confirmacaoEnvio = await passo(
        this.page,
        'Obter confirmação do envio',
        () => this.enviarCotacao.lerResultado(),
      );
      return {
        dadosVeiculo: veiculoPreenchido,
        dadosSegurado: seguradoPreenchido,
        dadosProduto: produtoPreenchido,
        opcaoPreco: precoSelecionado,
        confirmacaoEnvio,
      };
    });
  }
}
