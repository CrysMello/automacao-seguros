import { Page } from '@playwright/test';
import { BasePage } from '../../BasePage';
import { DadosVeiculoAutomovel } from '../../../data/types';

export class DadosVeiculoPage extends BasePage {
  private readonly marca = this.page.locator('#make');
  private readonly modelo = this.page.locator('#model');
  private readonly cilindrada = this.page.locator('#cylindercapacity');
  private readonly potencia = this.page.locator('#engineperformance');
  private readonly dataFabricacao = this.page.locator('#dateofmanufacture');
  private readonly quantidadeAssentos = this.page.locator('#numberofseats');
  private readonly quantidadeAssentosMotocicleta = this.page.locator('#numberofseatsmotorcycle');
  private readonly combustivel = this.page.locator('#fuel');
  private readonly carga = this.page.locator('#payload');
  private readonly pesoTotal = this.page.locator('#totalweight');
  private readonly precoLista = this.page.locator('#listprice');
  private readonly placa = this.page.locator('#licenseplatenumber');
  private readonly quilometragemAnual = this.page.locator('#annualmileage');
  private readonly proximo = this.page.getByRole('button', { name: /Next/ });

  constructor(page: Page) {
    super(page);
  }

  async acessar(): Promise<void> {
    await this.page.goto('app.php#');
  }

  async preencher(dados: DadosVeiculoAutomovel): Promise<void> {
    await this.marca.selectOption(dados.marca);
    await this.modelo.selectOption(dados.modelo);
    await this.cilindrada.fill(dados.cilindradaCcm);
    await this.potencia.fill(dados.potenciaKw);
    await this.dataFabricacao.fill(dados.dataFabricacao);
    await this.quantidadeAssentos.selectOption(dados.quantidadeAssentos);
    await this.page.locator('label').filter({
      has: this.page.getByRole('radio', { name: dados.direcaoVolanteDireito }),
    }).click();
    await this.quantidadeAssentosMotocicleta.selectOption(dados.quantidadeAssentosMotocicleta);
    await this.combustivel.selectOption(dados.tipoCombustivel);
    await this.carga.fill(dados.cargaKg);
    await this.pesoTotal.fill(dados.pesoTotalKg);
    await this.precoLista.fill(dados.precoLista);
    await this.placa.fill(dados.placa);
    await this.quilometragemAnual.fill(dados.quilometragemAnual);
  }

  async avancar(): Promise<void> {
    await this.proximo.click();
  }

  async lerDadosPreenchidos(): Promise<DadosVeiculoAutomovel> {
    const [marca, modelo, cilindradaCcm, potenciaKw, dataFabricacao, quantidadeAssentos,
      quantidadeAssentosMotocicleta, tipoCombustivel, cargaKg, pesoTotalKg, precoLista, placa,
      quilometragemAnual, volanteDireito] = await Promise.all([
      this.marca.inputValue(),
      this.modelo.inputValue(),
      this.cilindrada.inputValue(),
      this.potencia.inputValue(),
      this.dataFabricacao.inputValue(),
      this.quantidadeAssentos.inputValue(),
      this.quantidadeAssentosMotocicleta.inputValue(),
      this.combustivel.inputValue(),
      this.carga.inputValue(),
      this.pesoTotal.inputValue(),
      this.precoLista.inputValue(),
      this.placa.inputValue(),
      this.quilometragemAnual.inputValue(),
      this.page.locator('#righthanddriveyes').isChecked(),
    ]);

    return {
      marca,
      modelo,
      cilindradaCcm,
      potenciaKw,
      dataFabricacao,
      quantidadeAssentos,
      direcaoVolanteDireito: volanteDireito ? 'Yes' : 'No',
      quantidadeAssentosMotocicleta,
      tipoCombustivel,
      cargaKg,
      pesoTotalKg,
      precoLista,
      placa,
      quilometragemAnual,
    };
  }
}
