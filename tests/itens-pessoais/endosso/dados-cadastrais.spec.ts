import { test, expect } from '../../../fixtures/test';
import { PLANOS } from '../../../data/produtos/planos';
import { rastreio } from '../../../utils/rastreio';

// Regras: docs/regras-negocio/itens-pessoais/endosso/dados-cadastrais.md
test.describe('Itens Pessoais - Endosso de dados cadastrais', {
  tag: ['@itens-pessoais', '@endosso', '@endosso-dados-cadastrais'],
}, () => {

  test('CT01 - altera e-mail e celular sem cobrança adicional', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'RN02', 'CA01'),
  }, async ({ api, endosso }) => {
    const apolice = await api.emitirApolice({ produto: 'ITENS_PESSOAIS', plano: PLANOS.itensPessoais[0] });

    const resultado = await endosso.alterarDadosCadastrais(apolice.numero, {
      email: `novo.${Date.now()}@teste.com.br`,
      celular: '11988887777',
    });

    expect(resultado.status).toMatch(/endosso emitido/i);
    expect(resultado.numeroEndosso).toMatch(/^\d+$/);
    expect(resultado.premioAdicional).toBe(0);
  });

  test('CT02 - recusa e-mail inválido', {
    tag: ['@regressao', '@negativo'],
    annotation: rastreio('RN03', 'CA02'),
  }, async ({ api, endosso }) => {
    const apolice = await api.emitirApolice({ produto: 'ITENS_PESSOAIS', plano: PLANOS.itensPessoais[0] });

    const resultado = await endosso.alterarDadosCadastrais(apolice.numero, { email: 'email-invalido' });

    expect(resultado.status).toBe('Erro');
    expect(resultado.mensagem).toMatch(/e-mail inválido/i);
  });
});
