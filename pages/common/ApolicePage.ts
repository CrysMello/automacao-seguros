import { expect } from '@playwright/test';
import { BasePage } from '../BasePage';

export class ApolicePage extends BasePage {
  readonly numeroApolice = this.page.getByTestId('numero-apolice');
  readonly status = this.page.getByTestId('status-apolice');

  async validarEmitida(): Promise<void> {
    await expect(this.status).toHaveText(/emitida|ativa/i);
  }

  async obterNumero(): Promise<string> {
    await expect(this.numeroApolice).toBeVisible();
    return (await this.numeroApolice.innerText()).trim();
  }
}
