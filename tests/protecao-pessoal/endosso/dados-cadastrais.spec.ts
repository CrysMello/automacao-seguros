import { test, expect } from '../../../fixtures/test';
import { PLANOS } from '../../../data/produtos/planos';
import { rastreio } from '../../../utils/rastreio';

// Regras: docs/regras-negocio/protecao-pessoal/endosso/dados-cadastrais.md
test.describe('Proteção Pessoal - Endosso de dados cadastrais', {
  tag: ['@protecao-pessoal', '@endosso', '@endosso-dados-cadastrais'],
}, () => {

  test('CT01 - altera e-mail de contato sem cobrança adicional', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ api, endosso }) => {
    const apolice = await api.emitirApolice({ produto: 'EMPRESARIAL', plano: PLANOS.empresarial[0] });

    const resultado = await endosso.alterarDadosCadastrais(apolice.numero, {
      email: `financeiro.${Date.now()}@teste.com.br`,
    });

    expect(resultado.status).toMatch(/endosso emitido/i);
    expect(resultado.premioAdicional).toBe(0);
  });
});
