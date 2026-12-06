import { test, expect } from '../../fixtures/test';
import { PLANOS } from '../../data/produtos/planos';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/itens-pessoais/cancelamento.md
// Cancelamento é irreversível: cada teste cria a SUA apólice via API (ADR-007).
test.describe('Itens Pessoais - Cancelamento', { tag: ['@itens-pessoais', '@cancelamento'] }, () => {

  test('CT01 - cancela a pedido do segurado com restituição', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'RN02', 'CA01'),
  }, async ({ api, cancelamento }) => {
    const apolice = await api.emitirApolice({ produto: 'ITENS_PESSOAIS', plano: PLANOS.itensPessoais[0] });

    const resultado = await cancelamento.cancelar(apolice.numero, 'A pedido do segurado');

    expect(resultado.status).toMatch(/cancelada/i);
    expect(resultado.valorRestituicao).toBeGreaterThanOrEqual(0);
    expect(resultado.valorRestituicao).toBeLessThanOrEqual(apolice.premio);
  });
});
