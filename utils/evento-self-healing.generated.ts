// Gerado por scripts/gerar-governanca.ts; nao edite manualmente.

/**
 * Evento sanitizado anexado ao resultado de um teste Playwright.
 */
export interface EventoSelfHealing {
  versao_schema: 1;
  execucao_id: string;
  identidade: string;
  politica_versao: number;
  politica_hash: string;
  modo_politica: "desabilitada" | "diagnostica" | "permitida";
  operacao: string;
  componente: string;
  locator_original: string;
  locator_candidato: string | null;
  resultado:
    "curado" | "bloqueado_por_politica" | "candidato_sugerido" | "candidatos_ambiguos" | "sem_candidato" | "falha";
  timestamp: string;
  teste: {
    arquivo: string;
    titulo: string;
    rastreio?: {
      regras?: string[];
      criterios?: string[];
    };
  };
  projeto: string;
  candidatos_avaliados: number;
  tentativas_fallback: number;
}
