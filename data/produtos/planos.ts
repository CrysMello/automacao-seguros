/**
 * Planos e regras por produto (data-driven).
 * Ajuste aos nomes exatos exibidos no sistema e à documentação de negócio.
 * O primeiro plano de cada lista entra no @smoke; todos entram na @regressao.
 */
export const PLANOS = {
  itensPessoais: ['Celular Básico', 'Celular Completo', 'Notebook Completo'],
  empresarial: ['Comércio PME', 'Escritório PME', 'Indústria Leve'],
  saude: ['Enfermaria Individual', 'Apartamento Individual'],
} as const;

/** Regras de aceitação (fonte: docs/regras-negocio). */
export const REGRAS = {
  itensPessoais: { valorMinimoItem: 500, valorMaximoItem: 15_000 },
  empresarial: { funcionariosMaximo: 49 },
  saude: { idadeMinima: 18, idadeMaxima: 64 },
} as const;
