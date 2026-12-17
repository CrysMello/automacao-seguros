import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

const raizProjeto = process.cwd();
const arquivosNecessarios = [
  'docs/padroes.md',
  'docs/padroes/tags.json',
  'docs/padroes/schema/tags.schema.json',
  'docs/governanca/operacoes-criticas.yaml',
  'docs/governanca/schema/operacoes-criticas.schema.json',
  'schema/evento-self-healing.schema.json',
  'utils/evento-self-healing.generated.ts',
  'utils/governanca.generated.ts',
  'scripts/governanca.ts',
  'scripts/verificar-padroes.ts',
];

function criarWorkspaceTemporario(): string {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'self-healing-padroes-'));
  for (const arquivo of arquivosNecessarios) {
    const destino = path.join(workspace, arquivo);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.copyFileSync(path.join(raizProjeto, arquivo), destino);
  }
  fs.writeFileSync(
    path.join(workspace, 'package.json'),
    JSON.stringify({ scripts: { verificar: 'tsx scripts/verificar-padroes.ts' } }),
  );
  return workspace;
}

function executarVerificar(workspace: string): { status: number | null; saida: string } {
  const npmExecPath = process.env.npm_execpath;
  assert.ok(npmExecPath, 'Este teste deve ser executado por npm run test:self-healing.');

  const resultado = spawnSync(process.execPath, [npmExecPath, 'run', 'verificar'], {
    cwd: workspace,
    encoding: 'utf8',
    env: {
      ...process.env,
      NODE_PATH: [path.join(raizProjeto, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter),
      PATH: [path.join(raizProjeto, 'node_modules', '.bin'), process.env.PATH].filter(Boolean).join(path.delimiter),
    },
  });
  assert.equal(resultado.error, undefined, resultado.error?.message);
  return { status: resultado.status, saida: `${resultado.stdout}\n${resultado.stderr}` };
}

test('npm run verificar rejeita YAML inválido da política', () => {
  const workspace = criarWorkspaceTemporario();
  try {
    fs.writeFileSync(
      path.join(workspace, 'docs', 'governanca', 'operacoes-criticas.yaml'),
      'operacoes:\n  - id: [\n',
    );

    const resultado = executarVerificar(workspace);

    assert.notEqual(resultado.status, 0, resultado.saida);
    assert.match(resultado.saida, /operacoes-criticas\.yaml/);
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true });
  }
});

test('npm run verificar exige permissão explícita do Healer na política', () => {
  const workspace = criarWorkspaceTemporario();
  try {
    fs.writeFileSync(
      path.join(workspace, 'docs', 'governanca', 'operacoes-criticas.yaml'),
      'versao: 1\noperacoes:\n  - id: cotacao\n    modo: diagnostica\n    motivo: politica de teste sem permissao do Healer\n',
    );

    const resultado = executarVerificar(workspace);

    assert.notEqual(resultado.status, 0, resultado.saida);
    assert.match(resultado.saida, /healer/);
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true });
  }
});

test('npm run verificar rejeita artefato gerado desatualizado', () => {
  const workspace = criarWorkspaceTemporario();
  try {
    fs.appendFileSync(path.join(workspace, 'utils', 'evento-self-healing.generated.ts'), '\n// stale\n');

    const resultado = executarVerificar(workspace);

    assert.notEqual(resultado.status, 0, resultado.saida);
    assert.match(resultado.saida, /tipos gerados estao dessincronizados/);
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true });
  }
});

test('npm run verificar rejeita política tipada do Healer desatualizada', () => {
  const workspace = criarWorkspaceTemporario();
  try {
    fs.appendFileSync(path.join(workspace, 'utils', 'governanca.generated.ts'), '\n// stale healer policy\n');

    const resultado = executarVerificar(workspace);

    assert.notEqual(resultado.status, 0, resultado.saida);
    assert.match(resultado.saida, /politica tipada dessincronizada/);
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true });
  }
});
