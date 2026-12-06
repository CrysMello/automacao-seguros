import { test, expect } from '../../fixtures/test';
import { PLANOS } from '../../data/produtos/planos';
import { gerarCpf } from '../../data/factories';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/itens-pessoais/consulta.md
// Pré-condição: apólice criada via API (ADR-004), não pela tela.
test.describe('Itens Pessoais - Consulta', { tag: ['@itens-pessoais', '@consulta'] }, () => {

  test('CT01 - consulta apólice pelo número', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ api, consulta }) => {
    const apolice = await api.emitirApolice({ produto: 'ITENS_PESSOAIS', plano: PLANOS.itensPessoais[0] });

    const detalhe = await consulta.porNumero(apolice.numero);

    expect(detalhe.numero).toBe(apolice.numero);
    expect(detalhe.produto).toMatch(/itens pessoais/i);
    expect(detalhe.status).toMatch(/ativa|emitida/i);
  });

  test('CT02 - consulta apólices pelo CPF do segurado', {
    tag: ['@regressao', '@positivo'],
    annotation: rastreio('RN01', 'CA02'),
  }, async ({ api, consulta }) => {
    const apolice = await api.emitirApolice({ produto: 'ITENS_PESSOAIS', plano: PLANOS.itensPessoais[0] });

    const numeros = await consulta.porDocumento(apolice.documentoSegurado);

    expect(numeros).toContain(apolice.numero);
  });

  test('CT03 - CPF sem apólices não retorna resultado', {
    tag: ['@regressao', '@negativo'],
    annotation: rastreio('RN02', 'CA03'),
  }, async ({ consulta }) => {
    const numeros = await consulta.porDocumento(gerarCpf());

    expect(numeros).toHaveLength(0);
  });
});
