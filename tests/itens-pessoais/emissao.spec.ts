import { test, expect } from '../../fixtures/test';
import { ItensPessoaisStrategy } from '../../flows/produtos';
import { novoItem, pagamento } from '../../data/factories';
import { CARTOES } from '../../data/pagamento/cartoes';
import { PLANOS } from '../../data/produtos/planos';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/itens-pessoais/emissao.md
test.describe('Itens Pessoais - Emissão', { tag: ['@itens-pessoais', '@emissao'] }, () => {

  // Data-driven: um teste por plano (o primeiro entra no smoke)
  PLANOS.itensPessoais.forEach((plano, i) => {
    test(`CT01 - emite apólice no boleto - ${plano}`, {
      tag: [i === 0 ? '@smoke' : '@regressao', '@positivo'],
      annotation: rastreio('RN01', 'CA01'),
    }, async ({ emissao, segurado }) => {
      const resultado = await emissao.emitir(new ItensPessoaisStrategy(novoItem()), plano, segurado);

      expect(resultado.premio).toBeGreaterThan(0);
      expect(resultado.numeroApolice).toMatch(/^\d+$/);
    });
  });

  test('CT02 - emite apólice com cartão de crédito em 3x', {
    tag: ['@regressao', '@positivo'],
    annotation: rastreio('RN02', 'CA02'),
  }, async ({ emissao, segurado }) => {
    const resultado = await emissao.emitir(
      new ItensPessoaisStrategy(novoItem()),
      PLANOS.itensPessoais[0],
      segurado,
      pagamento.cartao(CARTOES.aprovado, 3),
    );

    expect(resultado.numeroApolice).toMatch(/^\d+$/);
  });

  test('CT03 - não emite com cartão recusado', {
    tag: ['@regressao', '@negativo'],
    annotation: rastreio('RN02', 'CA03'),
  }, async ({ emissao, segurado }) => {
    await emissao.irAtePagamento(new ItensPessoaisStrategy(novoItem()), PLANOS.itensPessoais[0], segurado);

    await emissao.pagar(pagamento.cartao(CARTOES.recusado));

    await emissao.validarPagamentoRecusado();
  });
});
