import { test, expect } from '../../../fixtures/test';
import { PLANOS } from '../../../data/produtos/planos';
import { rastreio } from '../../../utils/rastreio';

// Regras: docs/regras-negocio/consorcio/endosso/dados-cadastrais.md
test.describe('Consórcio - Endosso de dados cadastrais', {
  tag: ['@consorcio', '@endosso', '@endosso-dados-cadastrais'],
}, () => {

  test('CT01 - altera celular sem cobrança adicional', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ api, endosso }) => {
    const apolice = await api.emitirApolice({ produto: 'SAUDE', plano: PLANOS.saude[0] });

    const resultado = await endosso.alterarDadosCadastrais(apolice.numero, { celular: '11977776666' });

    expect(resultado.status).toMatch(/endosso emitido/i);
    expect(resultado.premioAdicional).toBe(0);
  });
});
