import { Page } from '@playwright/test';

/**
 * Componente reutilizável para dropdowns customizados (não <select> nativo).
 * Se o sistema usar <select> nativo, troque por: page.getByLabel(rotulo).selectOption(opcao)
 */
export class SelectCustomizado {
  constructor(private readonly page: Page) {}

  async selecionar(rotulo: string, opcao: string): Promise<void> {
    await this.page.getByRole('combobox', { name: rotulo }).click();
    await this.page.getByRole('option', { name: opcao, exact: true }).click();
  }
}
