import { test, expect } from '../../fixtures/test';
import { ConsorcioStrategy } from '../../flows/produtos';
import { novoSegurado, novosDadosSaude } from '../../data/factories';
import { PLANOS, REGRAS } from '../../data/produtos/planos';
import { nascimentoParaIdade } from '../../utils/formatadores';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/consorcio/cotacao.md
const PLANO = PLANOS.saude[0];
const { idadeMinima, idadeMaxima } = REGRAS.saude;

test.describe('Consórcio - Cotação', { tag: ['@consorcio', '@cotacao'] }, () => {

  test('CT01 - calcula prêmio para adulto dentro da faixa', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ cotacao, segurado }) => {
    const resultado = await cotacao.cotar(new ConsorcioStrategy(novosDadosSaude()), PLANO, segurado);

    expect(resultado.aceita).toBe(true);
    expect(resultado.premio).toBeGreaterThan(0);
  });

  // Valor-limite pela interface: só as bordas externas. As demais idades vão na API (tests/api).
  const bordas = [
    { idade: idadeMinima - 1, ca: 'CA02' },
    { idade: idadeMaxima + 1, ca: 'CA03' },
  ];
  for (const { idade, ca } of bordas) {
    test(`${ca === 'CA02' ? 'CT02' : 'CT03'} - recusa segurado com ${idade} anos`, {
      tag: ['@regressao', '@negativo'],
      annotation: rastreio('RN01', ca),
    }, async ({ cotacao }) => {
      const segurado = novoSegurado({ dataNascimento: nascimentoParaIdade(idade) });

      const resultado = await cotacao.cotar(new ConsorcioStrategy(novosDadosSaude()), PLANO, segurado);

      expect(resultado.aceita).toBe(false);
      expect(resultado.mensagem).toMatch(/idade/i);
    });
  }
});
