import { test, expect } from '../../fixtures/test';
import { novoVeiculoAutomovel } from '../../data/factories';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/automovel/cotacao.md
test.describe('Automóvel - Cotação Tricentis', { tag: ['@automovel', '@cotacao'] }, () => {
  test('CT01 - preenche os dados do veículo Ford', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ automovel }) => {
    const dadosVeiculo = novoVeiculoAutomovel();

    const resultado = await automovel.preencherDadosVeiculo(dadosVeiculo);

    expect(resultado.dadosVeiculo).toEqual(dadosVeiculo);
    expect(resultado.tituloEtapaSeguinte).toBe('Enter Insurant Data');
  });
});
