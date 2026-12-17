import { Page } from '@playwright/test';
import { CodigoProduto } from '../../data/types';
import { SelfHealingContext } from '../../utils/self-healing';

/**
 * Padrão Strategy: cada produto implementa APENAS o que é diferente.
 * As jornadas (cotação, emissão, consulta, endosso, cancelamento) são comuns e ficam em flows/.
 * Novo produto (ex.: Residencial) = nova pasta em flows/produtos com uma classe que implementa esta interface.
 */
export interface ProdutoStrategy {
  /** Nome do produto exatamente como aparece no seletor da cotação. */
  readonly nomeNaTela: string;
  /** Código usado na API. */
  readonly codigo: CodigoProduto;
  /** Campos exclusivos do produto na tela de COTAÇÃO (antes de calcular). */
  preencherDadosCotacao(page: Page, selfHealing: SelfHealingContext): Promise<void>;
  /** Etapa(s) exclusiva(s) do produto na PROPOSTA (após os dados pessoais). */
  preencherDadosProposta(page: Page, selfHealing: SelfHealingContext): Promise<void>;
}
