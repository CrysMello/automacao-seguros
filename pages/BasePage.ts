import { Page } from '@playwright/test';
import type { HealingContext, HealingLocator, ResilientActionOptions } from '../utils/resilient-locator';

/**
 * Base de todas as páginas. Ajuste os seletores ao sistema real;
 * o ideal é pedir ao time de desenvolvimento atributos data-testid estáveis.
 */
export abstract class BasePage {
  constructor(
    protected readonly page: Page,
    protected readonly autocura?: HealingContext,
  ) {}

  protected executarComAutocura<T, TLocator extends HealingLocator>(
    opcoes: ResilientActionOptions<T, TLocator>,
  ): Promise<T> {
    if (!this.autocura) {
      throw new Error('Esta acao de locator exige o contexto de autocura da fixture.');
    }
    return this.autocura.executar(opcoes);
  }

  /** Espera o loader global sumir (se não existir, retorna na hora). */
  async aguardarCarregamento(): Promise<void> {
    await this.page.getByTestId('loading').waitFor({ state: 'hidden' });
  }

  async avancar(): Promise<void> {
    await this.page.getByRole('button', { name: /avançar|continuar|próximo/i }).click();
    await this.aguardarCarregamento();
  }
}
