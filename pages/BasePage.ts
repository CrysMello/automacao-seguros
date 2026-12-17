import { Page } from '@playwright/test';
import type { SelfHealingContext, SelfHealingLocator, SelfHealingActionOptions } from '../utils/self-healing';

/**
 * Base de todas as páginas. Ajuste os seletores ao sistema real;
 * o ideal é pedir ao time de desenvolvimento atributos data-testid estáveis.
 */
export abstract class BasePage {
  constructor(
    protected readonly page: Page,
    protected readonly selfHealing?: SelfHealingContext,
  ) {}

  protected executarComSelfHealing<T, TLocator extends SelfHealingLocator>(
    opcoes: SelfHealingActionOptions<T, TLocator>,
  ): Promise<T> {
    if (!this.selfHealing) {
      throw new Error('Esta acao de locator exige o contexto de self-healing da fixture.');
    }
    return this.selfHealing.executar(opcoes);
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
