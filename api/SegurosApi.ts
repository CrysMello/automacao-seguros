import { APIRequestContext, expect, request } from '@playwright/test';
import { credenciais, env, Perfil } from '../config/env';
import { Apolice, CodigoProduto, Segurado } from '../data/types';
import { novoSegurado } from '../data/factories';

export interface CalculoPremioRequest {
  produto: CodigoProduto;
  plano: string;
  idade?: number;
  valorItem?: number;
  faturamentoAnual?: number;
}

export interface CalculoPremioResponse {
  aceito: boolean;
  premio: number;
  motivoRecusa?: string;
}

/**
 * Client de API para:
 *   1) validar regras de cálculo/aceitação sem navegador;
 *   2) criar PRÉ-CONDIÇÕES rápido (ex.: apólice pronta para testar consulta, endosso, cancelamento).
 *
 * ➜ Os endpoints e payloads são EXEMPLOS: ajuste ao contrato real (Swagger/OpenAPI do time).
 */
export class SegurosApi {
  private constructor(private readonly ctx: APIRequestContext) {}

  static async autenticado(perfil: Perfil): Promise<SegurosApi> {
    if (!env.apiUrl) throw new Error('Defina API_URL no .env para usar a API.');
    const { usuario, senha } = credenciais(perfil);

    const anonimo = await request.newContext({ baseURL: env.apiUrl });
    const resp = await anonimo.post('/auth/login', { data: { usuario, senha } });
    await expect(resp, 'Falha ao autenticar na API').toBeOK();
    const { token } = await resp.json();
    await anonimo.dispose();

    const ctx = await request.newContext({
      baseURL: env.apiUrl,
      extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    });
    return new SegurosApi(ctx);
  }

  async calcularPremio(payload: CalculoPremioRequest): Promise<CalculoPremioResponse> {
    const resp = await this.ctx.post('/cotacoes/calculo', { data: payload });
    await expect(resp).toBeOK();
    return resp.json();
  }

  /**
   * Emite uma apólice NOVA via API (pré-condição de consulta, endosso e cancelamento).
   * Cada teste cria a sua: nada de apólice fixa compartilhada (ver ADR-004 e ADR-007).
   */
  async emitirApolice(params: { produto: CodigoProduto; plano: string; segurado?: Segurado }): Promise<Apolice> {
    const segurado = params.segurado ?? novoSegurado();
    const resp = await this.ctx.post('/apolices', {
      data: { produto: params.produto, plano: params.plano, segurado, formaPagamento: 'BOLETO' },
    });
    await expect(resp, 'Falha ao emitir apólice de pré-condição').toBeOK();
    const corpo = await resp.json();
    return {
      numero: String(corpo.numero),
      produto: params.produto,
      plano: params.plano,
      premio: Number(corpo.premio),
      status: String(corpo.status),
      documentoSegurado: segurado.cpf,
    };
  }

  async dispose(): Promise<void> {
    await this.ctx.dispose();
  }
}
