// Gerado por scripts/gerar-governanca.ts; nao edite manualmente.
export const POLITICA_SELF_HEALING = {
  versao: 1,
  operacoes: {
    "cancelamento": {
      modo: "desabilitada",
      motivo: "Cancelamento e irreversivel e nao pode depender de fallback de locator.",
    },
    "consulta": {
      modo: "permitida",
      motivo: "Operacao de leitura; fallback somente com candidato unico, seguro e registrado.",
    },
    "cotacao": {
      modo: "diagnostica",
      motivo: "A cotacao envolve apresentacao de premio; candidatos podem ser registrados, mas nao usados.",
    },
    "emissao": {
      modo: "desabilitada",
      motivo: "Emissao e pagamento podem gerar compromisso financeiro e regulatorio; pagamento pertence a este fluxo.",
    },
    "endosso": {
      modo: "diagnostica",
      motivo: "Endosso altera dados da apolice ou beneficiarios; candidatos nao devem ser usados automaticamente.",
    },
  },
} as const;

export type OperacaoSelfHealing = keyof typeof POLITICA_SELF_HEALING.operacoes;
export type ModoSelfHealing = typeof POLITICA_SELF_HEALING.operacoes[OperacaoSelfHealing]["modo"];
export const POLITICA_SELF_HEALING_HASH = "sha256:be21183e0ba024e2c69e0c6928e9b98d509d6de05ee512ca0c4347a0ba28e601";

export const POLITICA_HEALER = {
  versao: 1,
  operacoes: {
    "cancelamento": {
      permissao: "desabilitada",
      motivo: "Nao autoriza proposta de patch para uma operacao irreversivel.",
    },
    "consulta": {
      permissao: "permitida",
      motivo: "Permite propor patch em pages para revisao humana; nao cria nem mescla PR.",
    },
    "cotacao": {
      permissao: "diagnostica",
      motivo: "Permite analisar e recomendar locators, sem autorizar alteracao de codigo.",
    },
    "emissao": {
      permissao: "desabilitada",
      motivo: "Nao autoriza proposta de patch; pagamento herda esta restricao.",
    },
    "endosso": {
      permissao: "diagnostica",
      motivo: "Permite analisar e recomendar locators, sem autorizar alteracao de codigo.",
    },
  },
} as const;

export type OperacaoHealer = keyof typeof POLITICA_HEALER.operacoes;
export type PermissaoHealer = typeof POLITICA_HEALER.operacoes[OperacaoHealer]["permissao"];
export const POLITICA_HEALER_HASH = "sha256:d8c21f2860f62c23a2cddbc427168d98a1f2805cd24c069d8fac442ca72b61af";
