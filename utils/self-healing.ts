import { createHash } from 'node:crypto';
import path from 'node:path';
import { errors } from '@playwright/test';
import type { EventoSelfHealing } from './evento-self-healing.generated';
import { ModoSelfHealing, OperacaoSelfHealing, POLITICA_SELF_HEALING, POLITICA_SELF_HEALING_HASH } from './governanca.generated';

export interface SelfHealingLocator {
  waitFor(options: { state: 'visible'; timeout?: number }): Promise<void>;
  count(): Promise<number>;
  isVisible(): Promise<boolean>;
  isEnabled(): Promise<boolean>;
}

export interface SelfHealingTestMetadata {
  attach(name: string, options?: { body?: string | Buffer; contentType?: string; path?: string }): Promise<void>;
  annotations: { type: string; description?: string }[];
  file: string;
  project: { name: string };
  tags: string[];
  titlePath: string[];
}

export interface SelfHealingCandidate<TLocator extends SelfHealingLocator> {
  readonly descricao: string;
  readonly locator: TLocator;
}

export interface SelfHealingActionOptions<T, TLocator extends SelfHealingLocator> {
  readonly componente: string;
  readonly descricaoOriginal: string;
  readonly locatorOriginal: TLocator;
  readonly candidatos: readonly SelfHealingCandidate<TLocator>[];
  readonly executar: (locator: TLocator) => Promise<T>;
  readonly timeout?: number;
}

type CandidatoSeguro<TLocator extends SelfHealingLocator> = SelfHealingCandidate<TLocator>;
type ResultadoBusca<TLocator extends SelfHealingLocator> =
  | { tipo: 'nenhum'; avaliados: number }
  | { tipo: 'ambiguo'; avaliados: number }
  | { tipo: 'unico'; avaliados: number; candidato: CandidatoSeguro<TLocator> };

export class SelfHealingContext {
  private sequenciaEvento = 0;
  readonly modo: ModoSelfHealing;

  constructor(
    private readonly testInfo: SelfHealingTestMetadata,
    readonly operacao: OperacaoSelfHealing,
    private readonly execucaoId: string,
  ) {
    const config = POLITICA_SELF_HEALING.operacoes[operacao];
    if (!config) throw new Error(`Operacao sem politica de self-healing: ${operacao}`);
    if (!testInfo.tags.includes(`@${operacao}`)) {
      throw new Error(`Fixture da operacao "${operacao}" usada sem a tag "@${operacao}".`);
    }
    this.modo = config.modo;
  }

  async executar<T, TLocator extends SelfHealingLocator>(
    opcoes: SelfHealingActionOptions<T, TLocator>,
  ): Promise<T> {
    this.validarDescritores(opcoes);

    try {
      await opcoes.locatorOriginal.waitFor({ state: 'visible', timeout: opcoes.timeout });
    } catch (erroOriginal) {
      if (!(erroOriginal instanceof errors.TimeoutError)) throw erroOriginal;

      let quantidadeOriginal: number;
      try {
        quantidadeOriginal = await opcoes.locatorOriginal.count();
      } catch (erroInspecao) {
        const evento = this.criarEvento(opcoes, 'falha', null, 0, 0);
        await this.anexarPreservando(evento, [erroOriginal, erroInspecao]);
        throw new AggregateError([erroOriginal, erroInspecao], 'Falha ao inspecionar o locator original.');
      }

      if (quantidadeOriginal !== 0) throw erroOriginal;
      return this.tratarLocatorAusente(opcoes, erroOriginal);
    }

    return opcoes.executar(opcoes.locatorOriginal);
  }

  private async tratarLocatorAusente<T, TLocator extends SelfHealingLocator>(
    opcoes: SelfHealingActionOptions<T, TLocator>,
    erroOriginal: unknown,
  ): Promise<T> {
    if (this.modo === 'desabilitada') {
      const evento = this.criarEvento(opcoes, 'bloqueado_por_politica', null, 0, 0);
      return this.anexarEPropagar(evento, erroOriginal);
    }

    if (this.modo === 'diagnostica') {
      const resultado = opcoes.candidatos.length === 0
        ? 'sem_candidato'
        : opcoes.candidatos.length === 1
          ? 'candidato_sugerido'
          : 'candidatos_ambiguos';
      const candidato = opcoes.candidatos.length === 1 ? opcoes.candidatos[0].descricao : null;
      const evento = this.criarEvento(opcoes, resultado, candidato, 0, 0);
      return this.anexarEPropagar(evento, erroOriginal);
    }

    let busca: ResultadoBusca<TLocator>;
    let candidatosAvaliados = 0;
    try {
      busca = await this.buscarCandidatoSeguro(opcoes.candidatos, (avaliados) => {
        candidatosAvaliados = avaliados;
      });
    } catch (erroAvaliacao) {
      const evento = this.criarEvento(opcoes, 'falha', null, candidatosAvaliados, 0);
      await this.anexarPreservando(evento, [erroOriginal, erroAvaliacao]);
      throw new AggregateError([erroOriginal, erroAvaliacao], 'Falha ao avaliar candidatos de locator.');
    }

    if (busca.tipo === 'ambiguo') {
      const evento = this.criarEvento(opcoes, 'candidatos_ambiguos', null, busca.avaliados, 0);
      return this.anexarEPropagar(evento, erroOriginal);
    }
    if (busca.tipo === 'nenhum') {
      const evento = this.criarEvento(opcoes, 'sem_candidato', null, busca.avaliados, 0);
      return this.anexarEPropagar(evento, erroOriginal);
    }

    let resultado: T;
    try {
      resultado = await opcoes.executar(busca.candidato.locator);
    } catch (erroFallback) {
      const evento = this.criarEvento(opcoes, 'falha', busca.candidato.descricao, busca.avaliados, 1);
      await this.anexarPreservando(evento, [erroOriginal, erroFallback]);
      throw new AggregateError([erroOriginal, erroFallback], 'O locator original e o fallback falharam.');
    }
    const evento = this.criarEvento(opcoes, 'curado', busca.candidato.descricao, busca.avaliados, 1);
    await this.anexar(evento);
    return resultado;
  }

  private async buscarCandidatoSeguro<TLocator extends SelfHealingLocator>(
    candidatos: readonly SelfHealingCandidate<TLocator>[],
    aoAvaliar: (avaliados: number) => void,
  ): Promise<ResultadoBusca<TLocator>> {
    let avaliados = 0;
    let ambiguo = false;
    const encontrados: SelfHealingCandidate<TLocator>[] = [];

    for (const candidato of candidatos) {
      avaliados++;
      aoAvaliar(avaliados);
      const quantidade = await candidato.locator.count();
      if (quantidade > 1) {
        ambiguo = true;
        continue;
      }
      if (quantidade === 0) continue;

      const [visivel, habilitado] = await Promise.all([
        candidato.locator.isVisible(),
        candidato.locator.isEnabled(),
      ]);
      if (visivel && habilitado) encontrados.push(candidato);
    }

    if (ambiguo || encontrados.length > 1) return { tipo: 'ambiguo', avaliados };
    if (!encontrados.length) return { tipo: 'nenhum', avaliados };
    return { tipo: 'unico', avaliados, candidato: encontrados[0] };
  }

  private criarEvento<T, TLocator extends SelfHealingLocator>(
    opcoes: SelfHealingActionOptions<T, TLocator>,
    resultado: EventoSelfHealing['resultado'],
    locatorCandidato: string | null,
    candidatosAvaliados: number,
    tentativasFallback: number,
  ): EventoSelfHealing {
    const regras = this.testInfo.annotations
      .filter((anotacao) => anotacao.type === 'regra' && anotacao.description)
      .map((anotacao) => anotacao.description!);
    const criterios = this.testInfo.annotations
      .filter((anotacao) => anotacao.type === 'criterio' && anotacao.description)
      .map((anotacao) => anotacao.description!);
    const rastreio = regras.length || criterios.length
      ? { ...(regras.length ? { regras } : {}), ...(criterios.length ? { criterios } : {}) }
      : undefined;
    const identidade = createHash('sha256')
      .update(`${opcoes.componente}\0${opcoes.descricaoOriginal}`, 'utf8')
      .digest('hex');
    const teste = {
      arquivo: path.relative(process.cwd(), this.testInfo.file).replace(/\\/g, '/'),
      titulo: this.testInfo.titlePath.join(' > '),
      ...(rastreio ? { rastreio } : {}),
    };

    this.sequenciaEvento++;
    return {
      versao_schema: 1,
      execucao_id: this.execucaoId,
      identidade: `sha256:${identidade}`,
      politica_versao: POLITICA_SELF_HEALING.versao,
      politica_hash: POLITICA_SELF_HEALING_HASH,
      modo_politica: this.modo,
      operacao: this.operacao,
      componente: opcoes.componente,
      locator_original: opcoes.descricaoOriginal,
      locator_candidato: locatorCandidato,
      resultado,
      timestamp: new Date().toISOString(),
      teste,
      projeto: this.testInfo.project.name,
      candidatos_avaliados: candidatosAvaliados,
      tentativas_fallback: tentativasFallback,
    };
  }

  private validarDescritores<T, TLocator extends SelfHealingLocator>(
    opcoes: SelfHealingActionOptions<T, TLocator>,
  ): void {
    if (!opcoes.componente.trim() || !opcoes.descricaoOriginal.trim()) {
      throw new Error('SelfHealing exige descritores estaticos de componente e locator original.');
    }
    for (const candidato of opcoes.candidatos) {
      if (!candidato.descricao.trim()) throw new Error('Todo candidato de locator precisa de descricao estatica.');
    }
  }

  private async anexar(evento: EventoSelfHealing): Promise<void> {
    const nome = `self-healing-${String(this.sequenciaEvento).padStart(3, '0')}`;
    await this.testInfo.attach(nome, {
      body: Buffer.from(JSON.stringify(evento), 'utf8'),
      contentType: 'application/json',
    });
  }

  private async anexarPreservando(evento: EventoSelfHealing, causas: unknown[]): Promise<void> {
    try {
      await this.anexar(evento);
    } catch (erroAnexo) {
      throw new AggregateError([...causas, erroAnexo], 'Falha ao anexar o evento de self-healing.');
    }
  }

  private async anexarEPropagar(evento: EventoSelfHealing, erroOriginal: unknown): Promise<never> {
    await this.anexarPreservando(evento, [erroOriginal]);
    throw erroOriginal;
  }
}

export function criarContextoSelfHealing(
  testInfo: SelfHealingTestMetadata,
  operacao: OperacaoSelfHealing,
  execucaoId: string,
): SelfHealingContext {
  return new SelfHealingContext(testInfo, operacao, execucaoId);
}
