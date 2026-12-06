import { test, expect } from '../../fixtures/test';
import { REGRAS } from '../../data/produtos/planos';

/**
 * Regras de cálculo e aceitação ficam NA API: muitas combinações, rápido e estável.
 * A interface cobre só as jornadas críticas.
 */
test.describe('API - cálculo de prêmio', { tag: ['@api', '@regressao'] }, () => {
  const { idadeMinima, idadeMaxima } = REGRAS.saude;

  // Valor-limite: abaixo, na borda e acima de cada limite
  const cenariosIdade = [
    { idade: idadeMinima - 1, aceito: false },
    { idade: idadeMinima, aceito: true },
    { idade: idadeMaxima, aceito: true },
    { idade: idadeMaxima + 1, aceito: false },
  ];

  for (const { idade, aceito } of cenariosIdade) {
    test(`Saúde: idade ${idade} -> ${aceito ? 'aceita' : 'recusa'}`, async ({ api }) => {
      const r = await api.calcularPremio({ produto: 'SAUDE', plano: 'Enfermaria Individual', idade });
      expect(r.aceito).toBe(aceito);
      if (aceito) expect(r.premio).toBeGreaterThan(0);
      else expect(r.motivoRecusa).toBeTruthy();
    });
  }

  test('Saúde: prêmio não diminui com o aumento da faixa etária', async ({ api }) => {
    const idades = [20, 30, 40, 50, 60];
    const premios: number[] = [];
    for (const idade of idades) {
      const r = await api.calcularPremio({ produto: 'SAUDE', plano: 'Enfermaria Individual', idade });
      premios.push(r.premio);
    }
    for (let i = 1; i < premios.length; i++) {
      expect(premios[i], `prêmio aos ${idades[i]} anos`).toBeGreaterThanOrEqual(premios[i - 1]);
    }
  });

  test('Itens Pessoais: recusa item acima do valor máximo', async ({ api }) => {
    const r = await api.calcularPremio({
      produto: 'ITENS_PESSOAIS',
      plano: 'Celular Básico',
      valorItem: REGRAS.itensPessoais.valorMaximoItem + 1,
    });
    expect(r.aceito).toBe(false);
  });

  // Quando tiver a tabela oficial de prêmios, transforme em data-driven com valores esperados:
  // const tabela = [{ plano: 'Comércio PME', faturamento: 500_000, premioEsperado: 1234.56 }, ...]
});
