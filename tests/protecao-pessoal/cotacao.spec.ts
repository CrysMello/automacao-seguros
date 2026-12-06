import { test, expect } from '../../fixtures/test';
import { ProtecaoPessoalStrategy } from '../../flows/produtos';
import { novaEmpresa } from '../../data/factories';
import { PLANOS, REGRAS } from '../../data/produtos/planos';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/protecao-pessoal/cotacao.md
const PLANO = PLANOS.empresarial[0];

test.describe('Proteção Pessoal - Cotação', { tag: ['@protecao-pessoal', '@cotacao'] }, () => {

  test('CT01 - calcula prêmio para empresa PME', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ cotacao, segurado }) => {
    const resultado = await cotacao.cotar(new ProtecaoPessoalStrategy(novaEmpresa()), PLANO, segurado);

    expect(resultado.aceita).toBe(true);
    expect(resultado.premio).toBeGreaterThan(0);
  });

  test('CT02 - recusa empresa acima do limite de funcionários PME', {
    tag: ['@regressao', '@negativo'],
    annotation: rastreio('RN02', 'CA02'),
  }, async ({ cotacao, segurado }) => {
    const empresa = novaEmpresa({ funcionarios: REGRAS.empresarial.funcionariosMaximo + 1 });

    const resultado = await cotacao.cotar(new ProtecaoPessoalStrategy(empresa), PLANO, segurado);

    expect(resultado.aceita).toBe(false);
    expect(resultado.mensagem).toMatch(/funcionários/i);
  });
});
