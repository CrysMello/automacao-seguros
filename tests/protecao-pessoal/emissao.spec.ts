import { test, expect } from '../../fixtures/test';
import { ProtecaoPessoalStrategy } from '../../flows/produtos';
import { novaEmpresa, pagamento } from '../../data/factories';
import { PLANOS } from '../../data/produtos/planos';
import { DadosEmpresaPage } from '../../pages/produtos/protecao-pessoal/DadosEmpresaPage';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/protecao-pessoal/emissao.md
test.describe('Proteção Pessoal - Emissão', { tag: ['@protecao-pessoal', '@emissao'] }, () => {

  PLANOS.empresarial.forEach((plano, i) => {
    test(`CT01 - emite apólice no boleto - ${plano}`, {
      tag: [i === 0 ? '@smoke' : '@regressao', '@positivo'],
      annotation: rastreio('RN01', 'CA01'),
    }, async ({ emissao, segurado }) => {
      const resultado = await emissao.emitir(new ProtecaoPessoalStrategy(novaEmpresa()), plano, segurado);

      expect(resultado.premio).toBeGreaterThan(0);
      expect(resultado.numeroApolice).toMatch(/^\d+$/);
    });
  });

  test('CT02 - emite apólice com débito automático', {
    tag: ['@regressao', '@positivo'],
    annotation: rastreio('RN02', 'CA02'),
  }, async ({ emissao, segurado }) => {
    const resultado = await emissao.emitir(
      new ProtecaoPessoalStrategy(novaEmpresa()),
      PLANOS.empresarial[0],
      segurado,
      pagamento.debito(),
    );

    expect(resultado.numeroApolice).toMatch(/^\d+$/);
  });

  test('CT03 - rejeita CNPJ inválido na proposta', {
    tag: ['@regressao', '@negativo'],
    annotation: rastreio('RN03', 'CA03'),
  }, async ({ page, emissao, segurado }) => {
    const empresa = novaEmpresa({ cnpj: '11111111111111' });
    await emissao.irAteDadosDoProduto(new ProtecaoPessoalStrategy(empresa), PLANOS.empresarial[0], segurado);

    const telaEmpresa = new DadosEmpresaPage(page);
    await telaEmpresa.preencherProposta(empresa);

    await telaEmpresa.validarCnpjInvalido();
  });
});
