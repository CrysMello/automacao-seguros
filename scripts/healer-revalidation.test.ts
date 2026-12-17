import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarArgumentosRevalidacao } from './healer-revalidation-options';

test('prepara revalidacao do teste afetado sem retries', () => {
  assert.deepEqual(
    criarArgumentosRevalidacao(['--project=itens-pessoais', '--grep', 'CT03 - consulta sem resultado']),
    ['test', '--project=itens-pessoais', '--grep', 'CT03 - consulta sem resultado', '--retries=0'],
  );
});

test('exige um produto e um teste especificos', () => {
  assert.throws(() => criarArgumentosRevalidacao(['--grep', 'CT03']), /exatamente um --project/);
  assert.throws(() => criarArgumentosRevalidacao(['--project=itens-pessoais']), /exatamente um --grep/);
  assert.throws(() => criarArgumentosRevalidacao([
    '--project=itens-pessoais',
    '--project=consorcio',
    '--grep=CT03',
  ]), /exatamente um --project/);
});

test('impede sobrescrever retries zero', () => {
  assert.throws(() => criarArgumentosRevalidacao([
    '--project=itens-pessoais',
    '--grep=CT03',
    '--retries=1',
  ]), /sempre executa com retries=0/);
  assert.throws(() => criarArgumentosRevalidacao([
    '--project=itens-pessoais',
    '--grep=CT03',
    '--retries',
    '1',
  ]), /sempre executa com retries=0/);
});
