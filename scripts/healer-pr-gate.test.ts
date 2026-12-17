import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analisarNameStatus, validarAlteracoesHealer } from './validar-healer-pr';

const operacoesPorPagina = {
  'pages/common/ConsultaApolicePage.ts': ['consulta'],
};

const permissoes = new Map([
  ['cotacao', 'diagnostica'],
  ['emissao', 'desabilitada'],
  ['consulta', 'permitida'],
  ['endosso', 'diagnostica'],
  ['cancelamento', 'desabilitada'],
] as const);

test('ignora PRs sem classificacao Healer e exige label em branches healer/', () => {
  assert.deepEqual(validarAlteracoesHealer({
    labels: [],
    refBranch: 'feature/ajuste',
    alteracoes: [],
    operacoesPorPagina,
    permissoes,
  }), []);

  assert.match(validarAlteracoesHealer({
    labels: [],
    refBranch: 'healer/consulta',
    alteracoes: [],
    operacoesPorPagina,
    permissoes,
  }).join('\n'), /label healer:<operacao>/);
});

test('permite apenas Page de consulta mapeada com label correspondente', () => {
  assert.deepEqual(validarAlteracoesHealer({
    labels: ['healer:consulta'],
    refBranch: 'feature/ajuste',
    alteracoes: [{ status: 'M', caminhos: ['pages/common/ConsultaApolicePage.ts'] }],
    operacoesPorPagina,
    permissoes,
  }), []);
});

test('bloqueia arquivos fora da allowlist e Pages sem mapeamento', () => {
  const erros = validarAlteracoesHealer({
    labels: ['healer:consulta'],
    refBranch: 'healer/consulta',
    alteracoes: [
      { status: 'M', caminhos: ['pages/common/ConsultaApolicePage.ts'] },
      { status: 'M', caminhos: ['tests/consulta.spec.ts'] },
      { status: 'M', caminhos: ['pages/common/NovaPage.ts'] },
    ],
    operacoesPorPagina,
    permissoes,
  }).join('\n');

  assert.match(erros, /tests\/consulta\.spec\.ts/);
  assert.match(erros, /sem mapeamento confiavel/);
});

test('avalia os caminhos antigo e novo de uma renomeacao e bloqueia a mudanca', () => {
  const alteracoes = analisarNameStatus(
    'R100\0pages/common/ConsultaApolicePage.ts\0tests/consulta-renomeada.spec.ts\0',
  );
  assert.deepEqual(alteracoes, [{
    status: 'R100',
    caminhos: ['pages/common/ConsultaApolicePage.ts', 'tests/consulta-renomeada.spec.ts'],
  }]);

  const erros = validarAlteracoesHealer({
    labels: ['healer:consulta'],
    refBranch: 'healer/consulta',
    alteracoes,
    operacoesPorPagina,
    permissoes,
  }).join('\n');
  assert.match(erros, /Status "R100" nao permitido/);
  assert.match(erros, /tests\/consulta-renomeada\.spec\.ts/);
});

test('bloqueia Page compartilhada se alguma operacao nao estiver permitida', () => {
  const erros = validarAlteracoesHealer({
    labels: ['healer:consulta'],
    refBranch: 'healer/consulta',
    alteracoes: [{ status: 'M', caminhos: ['pages/common/ConsultaApolicePage.ts'] }],
    operacoesPorPagina: {
      'pages/common/ConsultaApolicePage.ts': ['consulta', 'emissao'],
    },
    permissoes,
  }).join('\n');

  assert.match(erros, /afeta "emissao", que nao permite/);
});

test('exige labels para todas as operacoes afetadas e rejeita modos sem permissao de patch', () => {
  const erros = validarAlteracoesHealer({
    labels: ['healer:consulta'],
    refBranch: 'healer/consulta',
    alteracoes: [{ status: 'M', caminhos: ['pages/common/ConsultaApolicePage.ts'] }],
    operacoesPorPagina: {
      'pages/common/ConsultaApolicePage.ts': ['consulta', 'cotacao'],
    },
    permissoes,
  }).join('\n');

  assert.match(erros, /afeta "cotacao", que nao permite/);
  assert.match(erros, /Falta o label healer:cotacao/);
});
