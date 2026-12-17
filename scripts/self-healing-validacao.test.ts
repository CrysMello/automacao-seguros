import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EventoSelfHealing } from '../utils/evento-self-healing.generated';
import {
  POLITICA_HEALER,
  POLITICA_SELF_HEALING,
  POLITICA_SELF_HEALING_HASH,
} from '../utils/governanca.generated';
import { validarEventosSelfHealing } from './self-healing-validacao';

function eventoValido(overrides: Partial<EventoSelfHealing> = {}): EventoSelfHealing {
  return {
    versao_schema: 1,
    execucao_id: 'a7e2ca4f-ae60-4ed7-9e90-06639a4eebc3',
    identidade: `sha256:${'a'.repeat(64)}`,
    politica_versao: 1,
    politica_hash: POLITICA_SELF_HEALING_HASH,
    modo_politica: 'permitida',
    operacao: 'consulta',
    componente: 'ConsultaApolicePage',
    locator_original: 'botao-buscar',
    locator_candidato: 'botao-pesquisar',
    resultado: 'curado',
    timestamp: '2026-12-05T12:00:00Z',
    teste: { arquivo: 'tests/consulta.spec.ts', titulo: 'Consulta > CT01' },
    projeto: 'itens-pessoais',
    candidatos_avaliados: 1,
    tentativas_fallback: 1,
    ...overrides,
  };
}

test('mantem a permissao do Healer separada da politica do runtime', () => {
  assert.deepEqual(
    Object.fromEntries(Object.entries(POLITICA_HEALER.operacoes).map(([id, operacao]) => [id, operacao.permissao])),
    {
      cancelamento: 'desabilitada',
      consulta: 'permitida',
      cotacao: 'diagnostica',
      emissao: 'desabilitada',
      endosso: 'diagnostica',
    },
  );
  assert.deepEqual(
    Object.fromEntries(Object.entries(POLITICA_SELF_HEALING.operacoes).map(([id, operacao]) => [id, operacao.modo])),
    {
      cancelamento: 'desabilitada',
      consulta: 'permitida',
      cotacao: 'diagnostica',
      emissao: 'desabilitada',
      endosso: 'diagnostica',
    },
  );
  assert.match(POLITICA_HEALER.operacoes.emissao.motivo, /pagamento herda/i);
  assert.equal(POLITICA_SELF_HEALING_HASH, 'sha256:be21183e0ba024e2c69e0c6928e9b98d509d6de05ee512ca0c4347a0ba28e601');
});

test('aceita evento curado válido com a política vigente', () => {
  const resultado = validarEventosSelfHealing([{ evento: eventoValido(), origem: 'job-1' }]);
  assert.equal(resultado.erros.length, 0);
  assert.equal(resultado.curados, 1);
});

test('rejeita cura declarada para uma operação diagnóstica', () => {
  const resultado = validarEventosSelfHealing([{
    evento: eventoValido({ operacao: 'cotacao', modo_politica: 'diagnostica' }),
    origem: 'job-1',
  }]);
  assert.ok(resultado.erros.some((erro) => erro.includes('cura registrada')));
});

test('rejeita evento fora do schema ou com hash de política desatualizado', () => {
  const eventoDesatualizado = eventoValido({ politica_hash: `sha256:${'b'.repeat(64)}` });
  const eventoInvalido = eventoValido({ componente: '' });
  const resultado = validarEventosSelfHealing([
    { evento: eventoDesatualizado, origem: 'job-1' },
    { evento: eventoInvalido, origem: 'job-2' },
  ]);
  assert.ok(resultado.erros.some((erro) => erro.includes('hash de política')));
  assert.ok(resultado.erros.some((erro) => erro.includes('schema')));
});

test('valida o resultado esperado para o modo de cada operação', () => {
  const resultado = validarEventosSelfHealing([{
    evento: eventoValido({
      operacao: 'cancelamento',
      modo_politica: 'desabilitada',
      resultado: 'candidato_sugerido',
      candidatos_avaliados: 1,
      tentativas_fallback: 1,
    }),
    origem: 'job-1',
  }]);
  assert.ok(resultado.erros.some((erro) => erro.includes('incompatível com o modo')));
  assert.ok(resultado.erros.some((erro) => erro.includes('avaliou candidatos')));
  assert.ok(resultado.erros.some((erro) => erro.includes('tentativa de fallback')));
});

test('bloqueia reincidência do mesmo locator em testes distintos', () => {
  const primeiro = eventoValido();
  const segundo = eventoValido({
    teste: { arquivo: 'tests/consulta-outro.spec.ts', titulo: 'Consulta > CT02' },
  });

  const resultado = validarEventosSelfHealing([
    { evento: primeiro, origem: 'job-1' },
    { evento: segundo, origem: 'job-2' },
  ]);
  const erroReincidencia = resultado.erros.find((erro) => erro.includes('testes distintos'));
  assert.ok(erroReincidencia);
  assert.match(erroReincidencia, /tests\/consulta\.spec\.ts/);
  assert.match(erroReincidencia, /tests\/consulta-outro\.spec\.ts/);
  assert.match(erroReincidencia, /botao-buscar/);
});

test('rejeita agregado de projeto que mistura IDs de execução', () => {
  const primeiro = eventoValido();
  const segundo = eventoValido({
    execucao_id: '13d647ba-063b-420b-88fc-2314594e9077',
    identidade: `sha256:${'b'.repeat(64)}`,
  });
  const resultado = validarEventosSelfHealing([
    { evento: primeiro, origem: 'artifact/self-healing-events.json' },
    { evento: segundo, origem: 'artifact/self-healing-events.json' },
  ]);
  assert.ok(resultado.erros.some((erro) => erro.includes('mistura 2 IDs de execução')));
});

test('rejeita agregado de projeto que mistura nomes de projeto', () => {
  const primeiro = eventoValido();
  const segundo = eventoValido({
    projeto: 'protecao-pessoal',
    identidade: `sha256:${'b'.repeat(64)}`,
  });
  const resultado = validarEventosSelfHealing([
    { evento: primeiro, origem: 'artifact/self-healing-events.json' },
    { evento: segundo, origem: 'artifact/self-healing-events.json' },
  ]);
  assert.ok(resultado.erros.some((erro) => erro.includes('mistura projetos')));
});

test('não conta a repetição do mesmo teste como reincidência', () => {
  const evento = eventoValido();
  const resultado = validarEventosSelfHealing([
    { evento, origem: 'tentativa-1' },
    { evento, origem: 'tentativa-2' },
  ]);
  assert.equal(resultado.erros.length, 0);
});
