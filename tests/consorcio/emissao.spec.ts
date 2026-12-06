import { test, expect } from '../../fixtures/test';
import { ConsorcioStrategy } from '../../flows/produtos';
import { novosDadosSaude, pagamento } from '../../data/factories';
import { CARTOES } from '../../data/pagamento/cartoes';
import { PLANOS } from '../../data/produtos/planos';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/consorcio/emissao.md
test.describe('Consórcio - Emissão', { tag: ['@consorcio', '@emissao'] }, () => {

  PLANOS.saude.forEach((plano, i) => {
    test(`CT01 - emite apólice no boleto - ${plano}`, {
      tag: [i === 0 ? '@smoke' : '@regressao', '@positivo'],
      annotation: rastreio('RN01', 'CA01'),
    }, async ({ emissao, segurado }) => {
      const resultado = await emissao.emitir(new ConsorcioStrategy(novosDadosSaude()), plano, segurado);

      expect(resultado.premio).toBeGreaterThan(0);
      expect(resultado.numeroApolice).toMatch(/^\d+$/);
    });
  });

  test('CT02 - emite apólice com cartão de crédito', {
    tag: ['@regressao', '@positivo'],
    annotation: rastreio('RN02', 'CA02'),
  }, async ({ emissao, segurado }) => {
    const resultado = await emissao.emitir(
      new ConsorcioStrategy(novosDadosSaude()),
      PLANOS.saude[0],
      segurado,
      pagamento.cartao(CARTOES.aprovado, 1),
    );

    expect(resultado.numeroApolice).toMatch(/^\d+$/);
  });
});
