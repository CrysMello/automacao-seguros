import { test, expect } from '../../fixtures/test';
import { ItensPessoaisStrategy } from '../../flows/produtos';
import { novoItem, novoSegurado } from '../../data/factories';
import { PLANOS, REGRAS } from '../../data/produtos/planos';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/itens-pessoais/cotacao.md
const PLANO = PLANOS.itensPessoais[0];
const { valorMinimoItem, valorMaximoItem } = REGRAS.itensPessoais;

test.describe('Itens Pessoais - Cotação', { tag: ['@itens-pessoais', '@cotacao'] }, () => {

  test('CT01 - calcula prêmio para celular com valor válido', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ cotacao, segurado }) => {
    // Preparar
    const produto = new ItensPessoaisStrategy(novoItem({ valor: 3000 }));
    // Executar
    const resultado = await cotacao.cotar(produto, PLANO, segurado);
    // Validar
    expect(resultado.aceita).toBe(true);
    expect(resultado.premio).toBeGreaterThan(0);
  });

  test('CT02 - prêmio é maior para item de maior valor', {
    tag: ['@regressao', '@positivo'],
    annotation: rastreio('RN03', 'CA02'),
  }, async ({ cotacao, segurado }) => {
    const barato = await cotacao.cotar(new ItensPessoaisStrategy(novoItem({ valor: 2000 })), PLANO, segurado);
    const caro = await cotacao.cotar(new ItensPessoaisStrategy(novoItem({ valor: 8000 })), PLANO, segurado);

    expect(caro.premio).toBeGreaterThan(barato.premio);
  });

  test('CT03 - recusa item acima do valor máximo', {
    tag: ['@regressao', '@negativo'],
    annotation: rastreio('RN01', 'CA03'),
  }, async ({ cotacao, segurado }) => {
    const produto = new ItensPessoaisStrategy(novoItem({ valor: valorMaximoItem + 1 }));

    const resultado = await cotacao.cotar(produto, PLANO, segurado);

    expect(resultado.aceita).toBe(false);
    expect(resultado.mensagem).toMatch(/valor acima do permitido/i);
  });

  test('CT04 - recusa item abaixo do valor mínimo', {
    tag: ['@regressao', '@negativo'],
    annotation: rastreio('RN01', 'CA04'),
  }, async ({ cotacao, segurado }) => {
    const produto = new ItensPessoaisStrategy(novoItem({ valor: valorMinimoItem - 1 }));

    const resultado = await cotacao.cotar(produto, PLANO, segurado);

    expect(resultado.aceita).toBe(false);
    expect(resultado.mensagem).toMatch(/valor abaixo do permitido/i);
  });

  test('CT05 - bloqueia CPF inválido', {
    tag: ['@regressao', '@negativo'],
    annotation: rastreio('RN02', 'CA05'),
  }, async ({ cotacao }) => {
    const seguradoInvalido = novoSegurado({ cpf: '11111111111' });

    const resultado = await cotacao.cotar(new ItensPessoaisStrategy(novoItem()), PLANO, seguradoInvalido);

    expect(resultado.aceita).toBe(false);
    expect(resultado.mensagem).toMatch(/cpf inválido/i);
  });

  test('CT06 - salva a cotação e gera número', {
    tag: ['@regressao', '@positivo'],
    annotation: rastreio('RN04', 'CA06'),
  }, async ({ cotacao, segurado }) => {
    await cotacao.cotar(new ItensPessoaisStrategy(novoItem()), PLANO, segurado);

    const numero = await cotacao.salvar();

    expect(numero).toMatch(/^\d+$/);
  });
});
