import { test, expect } from '../../../fixtures/test';
import { novoBeneficiario } from '../../../data/factories';
import { PLANOS } from '../../../data/produtos/planos';
import { rastreio } from '../../../utils/rastreio';

// Regras: docs/regras-negocio/consorcio/endosso/beneficiario.md
test.describe('Consórcio - Endosso de inclusão de beneficiário', {
  tag: ['@consorcio', '@endosso', '@endosso-beneficiario'],
}, () => {

  test('CT01 - inclui filho como beneficiário com prêmio adicional', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'RN02', 'CA01'),
  }, async ({ api, endosso }) => {
    const apolice = await api.emitirApolice({ produto: 'SAUDE', plano: PLANOS.saude[0] });

    const resultado = await endosso.incluirBeneficiario(apolice.numero, novoBeneficiario({ parentesco: 'Filho(a)' }));

    expect(resultado.status).toMatch(/endosso emitido/i);
    expect(resultado.premioAdicional).toBeGreaterThan(0);
  });

  test('CT02 - recusa beneficiário com CPF inválido', {
    tag: ['@regressao', '@negativo'],
    annotation: rastreio('RN03', 'CA02'),
  }, async ({ api, endosso }) => {
    const apolice = await api.emitirApolice({ produto: 'SAUDE', plano: PLANOS.saude[0] });

    const resultado = await endosso.incluirBeneficiario(apolice.numero, novoBeneficiario({ cpf: '11111111111' }));

    expect(resultado.status).toBe('Erro');
    expect(resultado.mensagem).toMatch(/cpf inválido/i);
  });
});
