import Ajv from 'ajv';
import type { EventoSelfHealing } from '../utils/evento-self-healing.generated';
import { POLITICA_SELF_HEALING, POLITICA_SELF_HEALING_HASH } from '../utils/governanca.generated';
import type { ModoSelfHealing, OperacaoSelfHealing } from '../utils/governanca.generated';
import schemaEvento from '../schema/evento-self-healing.schema.json';

export interface EventoComOrigem {
  readonly evento: unknown;
  readonly origem: string;
}

export interface ResultadoValidacaoSelfHealing {
  readonly total: number;
  readonly curados: number;
  readonly eventos: EventoSelfHealing[];
  readonly erros: string[];
}

const validarSchema = new Ajv({ allErrors: true }).compile(schemaEvento);
const RESULTADOS_POR_MODO: Record<ModoSelfHealing, readonly EventoSelfHealing['resultado'][]> = {
  desabilitada: ['bloqueado_por_politica', 'falha'],
  diagnostica: ['candidato_sugerido', 'candidatos_ambiguos', 'sem_candidato', 'falha'],
  permitida: ['curado', 'candidatos_ambiguos', 'sem_candidato', 'falha'],
};

function ehRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function chaveTeste(evento: EventoSelfHealing): string {
  return JSON.stringify([evento.teste.arquivo, evento.teste.titulo, evento.projeto]);
}

function descreverEvento(evento: EventoSelfHealing): string {
  const candidato = evento.locator_candidato ?? '(sem candidato)';
  const politica = POLITICA_SELF_HEALING.operacoes[evento.operacao as OperacaoSelfHealing];
  const regra = politica ? `${politica.modo}: ${politica.motivo}` : 'operação sem política';
  return `${evento.projeto} | ${evento.teste.arquivo} :: ${evento.teste.titulo} | ${evento.operacao} | política=${regra} | ${evento.componente} | locator="${evento.locator_original}" -> "${candidato}"`;
}

export function validarEventosSelfHealing(registros: readonly EventoComOrigem[]): ResultadoValidacaoSelfHealing {
  const erros: string[] = [];
  const eventosValidos: EventoSelfHealing[] = [];
  const execucoesPorOrigem = new Map<string, Set<string>>();
  const projetosPorOrigem = new Map<string, Set<string>>();
  let curados = 0;

  for (const { evento, origem } of registros) {
    if (!validarSchema(evento)) {
      const detalhes = validarSchema.errors?.map((erro) => `${erro.instancePath || '/'} ${erro.message}`).join('; ');
      erros.push(`${origem}: evento inválido pelo schema${detalhes ? `: ${detalhes}` : '.'}`);
      continue;
    }

    if (!ehRegistro(evento)) {
      erros.push(`${origem}: evento deve ser um objeto.`);
      continue;
    }

    const eventoTipado = evento as unknown as EventoSelfHealing;
    eventosValidos.push(eventoTipado);
    const execucoes = execucoesPorOrigem.get(origem) ?? new Set<string>();
    execucoes.add(eventoTipado.execucao_id);
    execucoesPorOrigem.set(origem, execucoes);
    const projetos = projetosPorOrigem.get(origem) ?? new Set<string>();
    projetos.add(eventoTipado.projeto);
    projetosPorOrigem.set(origem, projetos);

    if (eventoTipado.politica_versao !== POLITICA_SELF_HEALING.versao) {
      erros.push(`${origem}: política versão ${eventoTipado.politica_versao} difere da versão vigente ${POLITICA_SELF_HEALING.versao} (${descreverEvento(eventoTipado)}).`);
    }
    if (eventoTipado.politica_hash !== POLITICA_SELF_HEALING_HASH) {
      erros.push(`${origem}: hash de política não corresponde à política vigente (${descreverEvento(eventoTipado)}).`);
    }

    const operacao = eventoTipado.operacao as OperacaoSelfHealing;
    const politica = POLITICA_SELF_HEALING.operacoes[operacao];
    if (!politica) {
      erros.push(`${origem}: operação "${eventoTipado.operacao}" não existe na política.`);
      continue;
    }
    if (eventoTipado.modo_politica !== politica.modo) {
      erros.push(`${origem}: modo "${eventoTipado.modo_politica}" diverge do modo "${politica.modo}" da operação "${operacao}" (${descreverEvento(eventoTipado)}).`);
    }
    if (!RESULTADOS_POR_MODO[politica.modo].includes(eventoTipado.resultado)) {
      erros.push(`${origem}: resultado "${eventoTipado.resultado}" incompatível com o modo "${politica.modo}" da operação "${operacao}" (${descreverEvento(eventoTipado)}).`);
    }
    if (politica.modo === 'desabilitada' && eventoTipado.candidatos_avaliados > 0) {
      erros.push(`${origem}: operação "${operacao}" desabilitada avaliou candidatos (${descreverEvento(eventoTipado)}).`);
    }
    if (politica.modo !== 'permitida' && eventoTipado.tentativas_fallback > 0) {
      erros.push(`${origem}: tentativa de fallback em operação "${operacao}" sem modo permitido (${descreverEvento(eventoTipado)}).`);
    }

    if (eventoTipado.resultado === 'curado') {
      curados++;
      if (politica.modo !== 'permitida') {
        erros.push(`${origem}: cura registrada em operação "${operacao}" com modo "${politica.modo}" (${descreverEvento(eventoTipado)}).`);
      }
      if (!eventoTipado.locator_candidato || eventoTipado.candidatos_avaliados < 1 || eventoTipado.tentativas_fallback !== 1) {
        erros.push(`${origem}: evento curado sem candidato e contadores coerentes (${descreverEvento(eventoTipado)}).`);
      }
    }
  }

  for (const [origem, execucoes] of execucoesPorOrigem) {
    if (execucoes.size > 1) {
      erros.push(`${origem}: agregado mistura ${execucoes.size} IDs de execução; esperado um único ID por projeto.`);
    }
    const projetos = projetosPorOrigem.get(origem);
    if (projetos && projetos.size > 1) {
      erros.push(`${origem}: agregado mistura projetos (${[...projetos].join(', ')}); esperado um projeto por artifact.`);
    }
  }

  const testesPorIdentidade = new Map<string, Map<string, EventoSelfHealing>>();
  for (const evento of eventosValidos) {
    if (evento.resultado !== 'curado') continue;
    const testes = testesPorIdentidade.get(evento.identidade) ?? new Map<string, EventoSelfHealing>();
    testes.set(chaveTeste(evento), evento);
    testesPorIdentidade.set(evento.identidade, testes);
  }

  for (const [identidade, testes] of testesPorIdentidade) {
    if (testes.size > 1) {
      const detalhes = [...testes.values()].map(descreverEvento);
      erros.push(`Fingerprint ${identidade} curado em ${testes.size} testes distintos no mesmo PR: ${detalhes.join(' || ')}`);
    }
  }

  return { total: registros.length, curados, eventos: eventosValidos, erros };
}
