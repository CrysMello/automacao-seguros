import { Locator, Page } from '@playwright/test';
import { DadosSeguradoAutomovel, HobbyAutomovel } from '../../../data/types';
import { BasePage } from '../../BasePage';

const hobbiesAutomovel: HobbyAutomovel[] = [
  'Speeding',
  'BungeeJumping',
  'CliffDiving',
  'Skydiving',
  'Other',
];

export class DadosSeguradoPage extends BasePage {
  private readonly primeiroNome = this.page.locator('#firstname');
  private readonly sobrenome = this.page.locator('#lastname');
  private readonly dataNascimento = this.page.locator('#birthdate');
  private readonly endereco = this.page.locator('#streetaddress');
  private readonly pais = this.page.locator('#country');
  private readonly cep = this.page.locator('#zipcode');
  private readonly cidade = this.page.locator('#city');
  private readonly ocupacao = this.page.locator('#occupation');
  private readonly site = this.page.locator('#website');
  private readonly proximo = this.page.getByRole('button', { name: /Next/ });
  private readonly hobbies: Record<HobbyAutomovel, Locator>;

  constructor(page: Page) {
    super(page);
    this.hobbies = {
      Speeding: this.page.getByRole('checkbox', { name: 'Speeding' }),
      BungeeJumping: this.page.getByRole('checkbox', { name: 'Bungee Jumping' }),
      CliffDiving: this.page.getByRole('checkbox', { name: 'Cliff Diving' }),
      Skydiving: this.page.getByRole('checkbox', { name: 'Skydiving' }),
      Other: this.page.getByRole('checkbox', { name: 'Other' }),
    };
  }

  async preencher(dados: DadosSeguradoAutomovel): Promise<void> {
    await this.primeiroNome.fill(dados.primeiroNome);
    await this.sobrenome.fill(dados.sobrenome);
    await this.dataNascimento.fill(dados.dataNascimento);
    await this.page.locator('label').filter({
      has: this.page.getByRole('radio', { name: dados.genero, exact: true }),
    }).click();
    await this.endereco.fill(dados.endereco);
    await this.pais.selectOption(dados.pais);
    await this.cep.fill(dados.cep);
    await this.cidade.fill(dados.cidade);
    await this.ocupacao.selectOption(dados.ocupacao);
    await this.page.locator('label').filter({
      has: this.hobbies[dados.hobby],
    }).click();
    await this.site.fill(dados.site);
  }

  async avancar(): Promise<void> {
    await this.proximo.click();
  }

  async lerDadosPreenchidos(): Promise<DadosSeguradoAutomovel> {
    const [
      primeiroNome,
      sobrenome,
      dataNascimento,
      generoMasculino,
      endereco,
      pais,
      cep,
      cidade,
      ocupacao,
      site,
      hobbiesSelecionados,
    ] = await Promise.all([
      this.primeiroNome.inputValue(),
      this.sobrenome.inputValue(),
      this.dataNascimento.inputValue(),
      this.page.getByRole('radio', { name: 'Male', exact: true }).isChecked(),
      this.endereco.inputValue(),
      this.pais.inputValue(),
      this.cep.inputValue(),
      this.cidade.inputValue(),
      this.ocupacao.inputValue(),
      this.site.inputValue(),
      Promise.all(hobbiesAutomovel.map((hobby) => this.hobbies[hobby].isChecked())),
    ]);

    const indiceHobby = hobbiesSelecionados.findIndex(Boolean);
    if (indiceHobby < 0) {
      throw new Error('Nenhum hobby foi selecionado no formulário do segurado.');
    }
    if (
      ocupacao !== 'Employee'
      && ocupacao !== 'Public Official'
      && ocupacao !== 'Farmer'
      && ocupacao !== 'Unemployed'
      && ocupacao !== 'Selfemployed'
    ) {
      throw new Error(`Ocupação inesperada no formulário do segurado: "${ocupacao}".`);
    }

    return {
      primeiroNome,
      sobrenome,
      dataNascimento,
      genero: generoMasculino ? 'Male' : 'Female',
      endereco,
      pais,
      cep,
      cidade,
      ocupacao,
      hobby: hobbiesAutomovel[indiceHobby],
      site,
    };
  }
}
