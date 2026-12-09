import { test, expect } from '../../fixtures/test';
import {
  novoEnvioCotacaoAutomovel,
  novoProdutoAutomovel,
  novoSeguradoAutomovel,
  novoVeiculoAutomovel,
} from '../../data/factories';
import { OpcaoPrecoAutomovel } from '../../data/types';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/automovel/cotacao.md
test.use({ trace: 'off' });

test.describe('Automóvel - Cotação Tricentis', { tag: ['@automovel', '@cotacao'] }, () => {
  test('CT01 - envia a cotação com dados sintéticos', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ automovel }) => {
    const dadosVeiculo = novoVeiculoAutomovel();
    const dadosSegurado = novoSeguradoAutomovel();
    const dadosProduto = novoProdutoAutomovel();
    const dadosEnvio = novoEnvioCotacaoAutomovel();
    const opcaoPreco: OpcaoPrecoAutomovel = 'Silver';

    const resultado = await automovel.preencherCotacaoEEnviar(
      dadosVeiculo,
      dadosSegurado,
      dadosProduto,
      opcaoPreco,
      dadosEnvio,
    );

    expect(resultado.dadosVeiculo).toEqual(dadosVeiculo);
    expect(resultado.dadosSegurado).toEqual(dadosSegurado);
    expect(resultado.dadosProduto).toEqual(dadosProduto);
    expect(resultado.opcaoPreco).toBe(opcaoPreco);
    expect(resultado.confirmacaoEnvio.titulo).toBe('Sending e-mail success!');
  });
});
