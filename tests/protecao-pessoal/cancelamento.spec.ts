import { test, expect } from '../../fixtures/test';
import { PLANOS } from '../../data/produtos/planos';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/protecao-pessoal/cancelamento.md
test.describe('Proteção Pessoal - Cancelamento', { tag: ['@protecao-pessoal', '@cancelamento'] }, () => {

  test('CT01 - cancela a pedido do segurado com restituição', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ api, cancelamento }) => {
    const apolice = await api.emitirApolice({ produto: 'EMPRESARIAL', plano: PLANOS.empresarial[0] });

    const resultado = await cancelamento.cancelar(apolice.numero, 'A pedido do segurado');

    expect(resultado.status).toMatch(/cancelada/i);
    expect(resultado.valorRestituicao).toBeLessThanOrEqual(apolice.premio);
  });
});
