// Gerado por scripts/gerar-governanca.ts; nao edite manualmente.
export const POLITICA_AUTOCURA = {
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

export type OperacaoAutocura = keyof typeof POLITICA_AUTOCURA.operacoes;
export type ModoAutocura = typeof POLITICA_AUTOCURA.operacoes[OperacaoAutocura]["modo"];
export const POLITICA_AUTOCURA_HASH = "sha256:be21183e0ba024e2c69e0c6928e9b98d509d6de05ee512ca0c4347a0ba28e601";
