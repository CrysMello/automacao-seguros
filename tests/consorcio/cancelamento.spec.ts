import { test, expect } from '../../fixtures/test';
import { PLANOS } from '../../data/produtos/planos';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/consorcio/cancelamento.md
test.describe('Consórcio - Cancelamento', { tag: ['@consorcio', '@cancelamento'] }, () => {

  test('CT01 - cancela a pedido do segurado', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ api, cancelamento }) => {
    const apolice = await api.emitirApolice({ produto: 'SAUDE', plano: PLANOS.saude[0] });

    const resultado = await cancelamento.cancelar(apolice.numero, 'A pedido do segurado');

    expect(resultado.status).toMatch(/cancelada/i);
    expect(resultado.valorRestituicao).toBeLessThanOrEqual(apolice.premio);
  });
});
