import { Locator, Page } from '@playwright/test';
import { OpcaoPrecoAutomovel } from '../../../data/types';
import { BasePage } from '../../BasePage';

const opcoesPreco: OpcaoPrecoAutomovel[] = ['Silver', 'Gold', 'Platinum', 'Ultimate'];

export class SelecionarPrecoPage extends BasePage {
  private readonly opcoes: Record<OpcaoPrecoAutomovel, Locator>;
  private readonly proximo = this.page.locator('#nextsendquote');

  constructor(page: Page) {
    super(page);
    this.opcoes = {
      Silver: this.page.locator('#selectsilver'),
      Gold: this.page.locator('#selectgold'),
      Platinum: this.page.locator('#selectplatinum'),
      Ultimate: this.page.locator('#selectultimate'),
    };
  }

  async selecionar(opcao: OpcaoPrecoAutomovel): Promise<void> {
    await this.page.locator('label').filter({ has: this.opcoes[opcao] }).click();
  }

  async lerOpcaoSelecionada(): Promise<OpcaoPrecoAutomovel> {
    const selecionadas = (
      await Promise.all(
        opcoesPreco.map(async (opcao) => (await this.opcoes[opcao].isChecked() ? opcao : null)),
      )
    ).filter((opcao): opcao is OpcaoPrecoAutomovel => opcao !== null);

    if (selecionadas.length !== 1) {
      throw new Error(`Esperada uma opção de preço selecionada; encontradas ${selecionadas.length}.`);
    }

    return selecionadas[0];
  }

  async avancar(): Promise<void> {
    await this.proximo.click();
  }
}
