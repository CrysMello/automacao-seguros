import { test, expect } from '../../fixtures/test';
import { PLANOS } from '../../data/produtos/planos';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/protecao-pessoal/consulta.md
test.describe('Proteção Pessoal - Consulta', { tag: ['@protecao-pessoal', '@consulta'] }, () => {

  test('CT01 - consulta apólice pelo número', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ api, consulta }) => {
    const apolice = await api.emitirApolice({ produto: 'EMPRESARIAL', plano: PLANOS.empresarial[0] });

    const detalhe = await consulta.porNumero(apolice.numero);

    expect(detalhe.numero).toBe(apolice.numero);
    expect(detalhe.produto).toMatch(/empresarial/i);
    expect(detalhe.status).toMatch(/ativa|emitida/i);
  });
});
