import assert from 'node:assert/strict';
import { test } from 'node:test';
import { errors } from '@playwright/test';
import {
  criarContextoSelfHealing,
  SelfHealingLocator,
  SelfHealingTestMetadata,
  SelfHealingActionOptions,
} from './self-healing';
import { validarEventosSelfHealing } from '../scripts/self-healing-validacao';

const EXECUCAO_ID = 'a7e2ca4f-ae60-4ed7-9e90-06639a4eebc3';

class LocatorFalso implements SelfHealingLocator {
  constructor(
    private readonly quantidade: number,
    private readonly visivel = true,
    private readonly habilitado = true,
  ) {}

  async waitFor(): Promise<void> {
    if (!this.visivel) throw new errors.TimeoutError('Locator ausente.');
  }

  async count(): Promise<number> {
    return this.quantidade;
  }

  async isVisible(): Promise<boolean> {
    return this.visivel;
  }

  async isEnabled(): Promise<boolean> {
    return this.habilitado;
  }
}

class LocatorQueExpira extends LocatorFalso {
  constructor(private readonly erro = new errors.TimeoutError('Locator ausente.')) {
    super(0, false);
  }

  async waitFor(): Promise<void> {
    throw this.erro;
  }
}

function criarMetadata(tags: string[]) {
  const anexos: string[] = [];
  const metadata: SelfHealingTestMetadata = {
    attach: async (_nome, opcoes) => {
      anexos.push(Buffer.from(opcoes?.body ?? '').toString('utf8'));
    },
    annotations: [],
    file: 'tests/consulta.spec.ts',
    project: { name: 'consulta' },
    tags,
    titlePath: ['Consulta', 'CT01'],
  };
  return { metadata, anexos };
}

function criarOpcoes(
  locatorOriginal: SelfHealingLocator,
  candidatos: SelfHealingActionOptions<void, SelfHealingLocator>['candidatos'],
  executar: SelfHealingActionOptions<void, SelfHealingLocator>['executar'],
): SelfHealingActionOptions<void, SelfHealingLocator> {
  return {
    componente: 'ConsultaApolicePage',
    descricaoOriginal: 'botao-buscar',
    locatorOriginal,
    candidatos,
    executar,
  };
}

test('bloqueia fallback quando a política da operação está desabilitada', async () => {
  const { metadata, anexos } = criarMetadata(['@emissao']);
  const contexto = criarContextoSelfHealing(metadata, 'emissao', 'execucao');
  const erroOriginal = new errors.TimeoutError('Locator ausente.');
  let consultasCandidato = 0;
  const candidato = new LocatorFalso(1);
  const locatorMonitorado: SelfHealingLocator = {
    waitFor: async () => { consultasCandidato++; },
    count: async () => { consultasCandidato++; return candidato.count(); },
    isVisible: async () => { consultasCandidato++; return candidato.isVisible(); },
    isEnabled: async () => { consultasCandidato++; return candidato.isEnabled(); },
  };

  await assert.rejects(
    contexto.executar(criarOpcoes(
      new LocatorQueExpira(erroOriginal),
      [{ descricao: 'botao-alternativo', locator: locatorMonitorado }],
      async () => assert.fail('A ação alternativa não deveria executar.'),
    )),
    (erro) => erro === erroOriginal,
  );
  assert.equal(JSON.parse(anexos[0]).resultado, 'bloqueado_por_politica');
  assert.equal(consultasCandidato, 0);
});

test('modo diagnóstico sugere candidato sem consultar nem executar o locator candidato', async () => {
  const { metadata, anexos } = criarMetadata(['@cotacao']);
  const contexto = criarContextoSelfHealing(metadata, 'cotacao', 'execucao');
  const erroOriginal = new errors.TimeoutError('Locator ausente.');
  let consultasCandidato = 0;
  const locatorMonitorado: SelfHealingLocator = {
    waitFor: async () => { consultasCandidato++; },
    count: async () => { consultasCandidato++; return 1; },
    isVisible: async () => { consultasCandidato++; return true; },
    isEnabled: async () => { consultasCandidato++; return true; },
  };

  await assert.rejects(
    contexto.executar(criarOpcoes(
      new LocatorQueExpira(erroOriginal),
      [{ descricao: 'botao-alternativo', locator: locatorMonitorado }],
      async () => assert.fail('O modo diagnóstico não deveria executar candidatos.'),
    )),
    (erro) => erro === erroOriginal,
  );
  const evento = JSON.parse(anexos[0]);
  assert.equal(consultasCandidato, 0);
  assert.equal(evento.resultado, 'candidato_sugerido');
  assert.equal(evento.candidatos_avaliados, 0);
  assert.equal(evento.locator_candidato, 'botao-alternativo');
});

test('modo permitido executa e anexa a cura somente com candidato único e seguro', async () => {
  const { metadata, anexos } = criarMetadata(['@consulta']);
  const contexto = criarContextoSelfHealing(metadata, 'consulta', EXECUCAO_ID);
  const locatorOriginal = new LocatorFalso(0, false);
  const locatorCandidato = new LocatorFalso(1);
  let locatorExecutado: SelfHealingLocator | undefined;

  await contexto.executar(criarOpcoes(
    locatorOriginal,
    [{ descricao: 'botao-alternativo', locator: locatorCandidato }],
    async (locator) => { locatorExecutado = locator; },
  ));

  assert.equal(locatorExecutado, locatorCandidato);
  const eventoJson = anexos[0];
  const evento = JSON.parse(eventoJson);
  assert.equal(evento.resultado, 'curado');
  assert.equal(evento.modo_politica, 'permitida');
  assert.equal(evento.candidatos_avaliados, 1);
  assert.equal(evento.tentativas_fallback, 1);
  const validacao = validarEventosSelfHealing([{ evento, origem: 'teste-runtime' }]);
  assert.equal(validacao.erros.length, 0, validacao.erros.join('\n'));
});

test('evento não serializa dados internos do locator nem o retorno da ação', async () => {
  const { metadata, anexos } = criarMetadata(['@consulta']);
  const contexto = criarContextoSelfHealing(metadata, 'consulta', 'execucao');
  const dadoSensivel = 'SENSITIVE_SENTINEL_NAO_SERIALIZAR';
  const locatorCandidato = Object.assign(new LocatorFalso(1), { valorInterno: dadoSensivel });

  await contexto.executar({
    componente: 'ConsultaApolicePage',
    descricaoOriginal: 'botao-buscar',
    locatorOriginal: new LocatorFalso(0, false),
    candidatos: [{ descricao: 'botao-alternativo', locator: locatorCandidato }],
    executar: async () => dadoSensivel,
  });

  assert.equal(anexos.length, 1);
  assert.equal(anexos[0].includes(dadoSensivel), false);
  assert.equal(JSON.parse(anexos[0]).resultado, 'curado');
});

test('não executa candidatos quando a busca encontra alternativas ambíguas', async () => {
  const { metadata, anexos } = criarMetadata(['@consulta']);
  const contexto = criarContextoSelfHealing(metadata, 'consulta', 'execucao');
  const erroOriginal = new errors.TimeoutError('Locator ausente.');
  let executou = false;

  await assert.rejects(
    contexto.executar(criarOpcoes(
      new LocatorQueExpira(erroOriginal),
      [
        { descricao: 'candidato-1', locator: new LocatorFalso(1) },
        { descricao: 'candidato-2', locator: new LocatorFalso(1) },
      ],
      async () => { executou = true; },
    )),
    (erro) => erro === erroOriginal,
  );
  assert.equal(executou, false);
  assert.equal(JSON.parse(anexos[0]).resultado, 'candidatos_ambiguos');
});

test('rejeita candidatos ocultos ou desabilitados', async () => {
  const { metadata, anexos } = criarMetadata(['@consulta']);
  const contexto = criarContextoSelfHealing(metadata, 'consulta', 'execucao');
  let executou = false;

  await assert.rejects(
    contexto.executar(criarOpcoes(
      new LocatorQueExpira(),
      [
        { descricao: 'candidato-oculto', locator: new LocatorFalso(1, false) },
        { descricao: 'candidato-desabilitado', locator: new LocatorFalso(1, true, false) },
      ],
      async () => { executou = true; },
    )),
  );
  assert.equal(executou, false);
  assert.equal(JSON.parse(anexos[0]).resultado, 'sem_candidato');
});

test('preserva quantos candidatos foram avaliados quando a avaliação falha', async () => {
  const { metadata, anexos } = criarMetadata(['@consulta']);
  const contexto = criarContextoSelfHealing(metadata, 'consulta', 'execucao');
  const locatorComErro: SelfHealingLocator = {
    waitFor: async () => {},
    count: async () => { throw new Error('falha de inspeção'); },
    isVisible: async () => true,
    isEnabled: async () => true,
  };

  await assert.rejects(
    contexto.executar(criarOpcoes(
      new LocatorQueExpira(),
      [
        { descricao: 'candidato-valido', locator: new LocatorFalso(1) },
        { descricao: 'candidato-com-erro', locator: locatorComErro },
      ],
      async () => {},
    )),
    AggregateError,
  );
  const evento = JSON.parse(anexos[0]);
  assert.equal(evento.resultado, 'falha');
  assert.equal(evento.candidatos_avaliados, 2);
});

test('erro ao anexar após uma ação bem-sucedida não é registrado como falha de locator', async () => {
  const { metadata } = criarMetadata(['@consulta']);
  metadata.attach = async () => { throw new Error('anexo indisponível'); };
  const contexto = criarContextoSelfHealing(metadata, 'consulta', 'execucao');
  let executou = false;

  await assert.rejects(
    contexto.executar(criarOpcoes(
      new LocatorFalso(0, false),
      [{ descricao: 'botao-alternativo', locator: new LocatorFalso(1) }],
      async () => { executou = true; },
    )),
    /anexo indisponível/,
  );
  assert.equal(executou, true);
});
