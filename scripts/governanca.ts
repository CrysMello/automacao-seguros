import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import Ajv from 'ajv';
import { compileFromFile } from 'json-schema-to-typescript';
import { parseDocument } from 'yaml';

export type TaxonomiaTags = {
  produtos: string[];
  operacoes: string[];
  tiposEndosso: string[];
  criticidade: string[];
  cenario: string[];
  controle: string[];
  especiais: string[];
  padroes: { nome: string; regex: string; formato: string; grupo: 'endosso' | 'controle' }[];
};

export type PoliticaOperacoes = {
  versao: number;
  operacoes: {
    id: string;
    modo: 'desabilitada' | 'diagnostica' | 'permitida';
    motivo: string;
    healer: {
      permissao: 'desabilitada' | 'diagnostica' | 'permitida';
      motivo: string;
    };
  }[];
};

export type Governanca = {
  taxonomia?: TaxonomiaTags;
  politica?: PoliticaOperacoes;
  erros: string[];
};

const RAIZ = process.cwd();
const MARCADOR_INICIO = '<!-- BEGIN GENERATED TAGS -->';
const MARCADOR_FIM = '<!-- END GENERATED TAGS -->';
export const ARQUIVO_SCHEMA_EVENTO_SELF_HEALING = path.join(RAIZ, 'schema', 'evento-self-healing.schema.json');
export const ARQUIVO_TIPO_EVENTO_SELF_HEALING = path.join(RAIZ, 'utils', 'evento-self-healing.generated.ts');
export const ARQUIVO_POLITICA_GERADA = path.join(RAIZ, 'utils', 'governanca.generated.ts');
const ajv = new Ajv({ allErrors: true });

function lerJson(caminho: string, erros: string[]): unknown {
  try {
    return JSON.parse(fs.readFileSync(path.join(RAIZ, caminho), 'utf8')) as unknown;
  } catch (e) {
    erros.push(`${caminho}: nao foi possivel ler JSON: ${e instanceof Error ? e.message : String(e)}`);
    return undefined;
  }
}

function validarSchema<T>(dados: unknown, caminhoSchema: string, caminhoDados: string, erros: string[]): T | undefined {
  const schema = lerJson(caminhoSchema, erros);
  if (!schema || typeof schema !== 'object') return undefined;

  try {
    const validar = ajv.compile<T>(schema);
    if (validar(dados)) return dados;
    erros.push(`${caminhoDados}: ${ajv.errorsText(validar.errors, { separator: '; ' })}`);
  } catch (e) {
    erros.push(`${caminhoSchema}: schema invalido: ${e instanceof Error ? e.message : String(e)}`);
  }
  return undefined;
}

export function carregarGovernanca(): Governanca {
  const erros: string[] = [];
  const taxonomiaBruta = lerJson('docs/padroes/tags.json', erros);
  const taxonomia = taxonomiaBruta === undefined
    ? undefined
    : validarSchema<TaxonomiaTags>(
        taxonomiaBruta,
        'docs/padroes/schema/tags.schema.json',
        'docs/padroes/tags.json',
        erros,
      );

  if (taxonomia) {
    for (const padrao of taxonomia.padroes) {
      try {
        new RegExp(padrao.regex);
      } catch (e) {
        erros.push(`docs/padroes/tags.json: regex invalida em "${padrao.nome}": ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    const nomesPadroes = taxonomia.padroes.map((padrao) => padrao.nome);
    const padroesDuplicados = nomesPadroes.filter((nome, i) => nomesPadroes.indexOf(nome) !== i);
    if (padroesDuplicados.length) {
      erros.push(`docs/padroes/tags.json: padroes duplicados: ${[...new Set(padroesDuplicados)].join(', ')}`);
    }

    const padraoEndosso = taxonomia.padroes.find((padrao) => padrao.grupo === 'endosso');
    if (!padraoEndosso) {
      erros.push('docs/padroes/tags.json: falta o padrao de validacao dos tipos de endosso.');
    } else {
      try {
        const regexEndosso = new RegExp(padraoEndosso.regex);
        for (const tipo of taxonomia.tiposEndosso) {
          if (!regexEndosso.test(`@endosso-${tipo}`)) {
            erros.push(`docs/padroes/tags.json: tipo de endosso "${tipo}" nao corresponde ao padrao configurado.`);
          }
        }
      } catch {
        // A regex invalida ja foi reportada acima.
      }
    }

    const tagsExatas = [
      ...taxonomia.produtos.map((tag) => `@${tag}`),
      ...taxonomia.operacoes.map((tag) => `@${tag}`),
      ...taxonomia.tiposEndosso.map((tag) => `@endosso-${tag}`),
      ...taxonomia.criticidade,
      ...taxonomia.cenario,
      ...taxonomia.controle,
      ...taxonomia.especiais,
    ];
    const repetidas = tagsExatas.filter((tag, i) => tagsExatas.indexOf(tag) !== i);
    if (repetidas.length) {
      erros.push(`docs/padroes/tags.json: tags duplicadas: ${[...new Set(repetidas)].join(', ')}`);
    }
  }

  let politica: PoliticaOperacoes | undefined;
  try {
    const caminho = 'docs/governanca/operacoes-criticas.yaml';
    const documento = parseDocument(fs.readFileSync(path.join(RAIZ, caminho), 'utf8'), { uniqueKeys: true });
    if (documento.errors.length) {
      erros.push(`${caminho}: ${documento.errors.map((e) => e.message).join('; ')}`);
    } else {
      const politicaBruta: unknown = documento.toJS();
      politica = validarSchema<PoliticaOperacoes>(
        politicaBruta,
        'docs/governanca/schema/operacoes-criticas.schema.json',
        caminho,
        erros,
      );
    }
  } catch (e) {
    erros.push(`docs/governanca/operacoes-criticas.yaml: nao foi possivel ler YAML: ${e instanceof Error ? e.message : String(e)}`);
  }

  if (taxonomia && politica) {
    const ids = politica.operacoes.map((operacao) => operacao.id);
    const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (repetidos.length) {
      erros.push(`docs/governanca/operacoes-criticas.yaml: IDs de operacao duplicados: ${[...new Set(repetidos)].join(', ')}`);
    }

    const oficiais = new Set(taxonomia.operacoes);
    for (const id of ids) {
      if (!oficiais.has(id)) {
        erros.push(`docs/governanca/operacoes-criticas.yaml: operacao "${id}" nao existe na taxonomia oficial.`);
      }
    }
    for (const id of taxonomia.operacoes) {
      if (!ids.includes(id)) {
        erros.push(`docs/governanca/operacoes-criticas.yaml: falta politica para a operacao oficial "${id}".`);
      }
    }
  }

  return { taxonomia, politica, erros };
}

export function renderizarBlocoTags(taxonomia: TaxonomiaTags): string {
  const tags = (valores: string[]) => valores.map((tag) => `\`${tag}\``).join(' ');
  const linhas = [
    '| Dimensão | Tags | Onde colocar |',
    '|---|---|---|',
    `| Produto | ${tags(taxonomia.produtos.map((tag) => `@${tag}`))} | \`describe\` |`,
    `| Operação | ${tags(taxonomia.operacoes.map((tag) => `@${tag}`))} | \`describe\` |`,
    `| Tipo de endosso | ${tags(taxonomia.tiposEndosso.map((tag) => `@endosso-${tag}`))} | \`describe\` |`,
    `| Criticidade | ${tags(taxonomia.criticidade)} | \`test\` (obrigatório, um dos dois) |`,
    `| Cenário | ${tags(taxonomia.cenario)} | \`test\` (obrigatório, um dos dois) |`,
    `| Controle | ${tags([...taxonomia.controle, ...taxonomia.padroes.filter((p) => p.grupo === 'controle').map((p) => p.formato)])} | \`test\` (temporário) |`,
    `| Especial | ${tags(taxonomia.especiais)} | specs especiais |`,
  ];
  return `${MARCADOR_INICIO}\n${linhas.join('\n')}\n${MARCADOR_FIM}`;
}

export function validarBlocoTags(markdown: string, taxonomia: TaxonomiaTags): string | undefined {
  const normalizado = markdown.replace(/\r\n/g, '\n');
  const inicio = normalizado.indexOf(MARCADOR_INICIO);
  const fim = normalizado.indexOf(MARCADOR_FIM);
  if (inicio < 0 || fim < inicio ||
      normalizado.indexOf(MARCADOR_INICIO, inicio + MARCADOR_INICIO.length) >= 0 ||
      normalizado.indexOf(MARCADOR_FIM, fim + MARCADOR_FIM.length) >= 0) {
    return 'bloco gerado de tags ausente ou com marcadores duplicados; rode npm run regenerar-governanca.';
  }

  const blocoAtual = normalizado.slice(inicio, fim + MARCADOR_FIM.length);
  if (blocoAtual !== renderizarBlocoTags(taxonomia)) {
    return 'tabela de tags esta dessincronizada de docs/padroes/tags.json; rode npm run regenerar-governanca.';
  }
  return undefined;
}

export function atualizarBlocoTags(markdown: string, taxonomia: TaxonomiaTags): string {
  const normalizado = markdown.replace(/\r\n/g, '\n');
  const inicio = normalizado.indexOf(MARCADOR_INICIO);
  const fim = normalizado.indexOf(MARCADOR_FIM);
  if (inicio < 0 || fim < inicio ||
      normalizado.indexOf(MARCADOR_INICIO, inicio + MARCADOR_INICIO.length) >= 0 ||
      normalizado.indexOf(MARCADOR_FIM, fim + MARCADOR_FIM.length) >= 0) {
    throw new Error('docs/padroes.md deve conter exatamente um par de marcadores da tabela de tags.');
  }
  return `${normalizado.slice(0, inicio)}${renderizarBlocoTags(taxonomia)}${normalizado.slice(fim + MARCADOR_FIM.length)}`;
}

export function validarSchemaEvento(): string[] {
  const erros: string[] = [];
  const schema = lerJson('schema/evento-self-healing.schema.json', erros);
  if (!schema || typeof schema !== 'object') return erros;

  if (!ajv.validateSchema(schema)) {
    erros.push(`schema/evento-self-healing.schema.json: definicao invalida: ${ajv.errorsText(ajv.errors, { separator: '; ' })}`);
    return erros;
  }

  try {
    ajv.compile(schema);
  } catch (e) {
    erros.push(`schema/evento-self-healing.schema.json: nao foi possivel compilar: ${e instanceof Error ? e.message : String(e)}`);
  }
  return erros;
}

export function gerarTipoEvento(): Promise<string> {
  return compileFromFile(ARQUIVO_SCHEMA_EVENTO_SELF_HEALING, {
    bannerComment: '// Gerado por scripts/gerar-governanca.ts; nao edite manualmente.',
  });
}

export async function validarArtefatosGovernanca(governanca: Governanca): Promise<string[]> {
  const erros = validarSchemaEvento();
  if (erros.length || governanca.erros.length || !governanca.taxonomia || !governanca.politica) return erros;

  let tipoEventoEsperado: string;
  try {
    tipoEventoEsperado = (await gerarTipoEvento()).replace(/\r\n/g, '\n');
  } catch (e) {
    erros.push(`schema/evento-self-healing.schema.json: falha ao gerar tipos: ${e instanceof Error ? e.message : String(e)}`);
    return erros;
  }
  if (!fs.existsSync(ARQUIVO_TIPO_EVENTO_SELF_HEALING)) {
    erros.push('utils/evento-self-healing.generated.ts ausente; rode npm run regenerar-governanca.');
  } else {
    const tipoEventoAtual = fs.readFileSync(ARQUIVO_TIPO_EVENTO_SELF_HEALING, 'utf8').replace(/\r\n/g, '\n');
    if (tipoEventoAtual !== tipoEventoEsperado) {
      erros.push('tipos gerados estao dessincronizados do schema; rode npm run regenerar-governanca.');
    }
  }

  const politicaEsperada = renderizarPoliticaTS(governanca.politica).replace(/\r\n/g, '\n');
  if (!fs.existsSync(ARQUIVO_POLITICA_GERADA)) {
    erros.push('utils/governanca.generated.ts ausente; rode npm run regenerar-governanca.');
  } else {
    const politicaAtual = fs.readFileSync(ARQUIVO_POLITICA_GERADA, 'utf8').replace(/\r\n/g, '\n');
    if (politicaAtual !== politicaEsperada) {
      erros.push('politica tipada dessincronizada do YAML; rode npm run regenerar-governanca.');
    }
  }

  return erros;
}

export function renderizarPoliticaTS(politica: PoliticaOperacoes): string {
  const operacoes = [...politica.operacoes].sort((a, b) => a.id.localeCompare(b.id));
  const canonica = JSON.stringify({
    versao: politica.versao,
    operacoes: operacoes.map(({ id, modo, motivo }) => ({ id, modo, motivo })),
  });
  const hash = createHash('sha256').update(canonica, 'utf8').digest('hex');
  const canonicaHealer = JSON.stringify({
    versao: politica.versao,
    operacoes: operacoes.map(({ id, healer }) => ({ id, permissao: healer.permissao, motivo: healer.motivo })),
  });
  const hashHealer = createHash('sha256').update(canonicaHealer, 'utf8').digest('hex');
  const linhas = [
    '// Gerado por scripts/gerar-governanca.ts; nao edite manualmente.',
    'export const POLITICA_SELF_HEALING = {',
    `  versao: ${politica.versao},`,
    '  operacoes: {',
    ...operacoes.flatMap(({ id, modo, motivo }) => [
      `    ${JSON.stringify(id)}: {`,
      `      modo: ${JSON.stringify(modo)},`,
      `      motivo: ${JSON.stringify(motivo)},`,
      '    },',
    ]),
    '  },',
    '} as const;',
    '',
    'export type OperacaoSelfHealing = keyof typeof POLITICA_SELF_HEALING.operacoes;',
    'export type ModoSelfHealing = typeof POLITICA_SELF_HEALING.operacoes[OperacaoSelfHealing]["modo"];',
    `export const POLITICA_SELF_HEALING_HASH = ${JSON.stringify(`sha256:${hash}`)};`,
    '',
    'export const POLITICA_HEALER = {',
    `  versao: ${politica.versao},`,
    '  operacoes: {',
    ...operacoes.flatMap(({ id, healer }) => [
      `    ${JSON.stringify(id)}: {`,
      `      permissao: ${JSON.stringify(healer.permissao)},`,
      `      motivo: ${JSON.stringify(healer.motivo)},`,
      '    },',
    ]),
    '  },',
    '} as const;',
    '',
    'export type OperacaoHealer = keyof typeof POLITICA_HEALER.operacoes;',
    'export type PermissaoHealer = typeof POLITICA_HEALER.operacoes[OperacaoHealer]["permissao"];',
    `export const POLITICA_HEALER_HASH = ${JSON.stringify(`sha256:${hashHealer}`)};`,
    '',
  ];
  return linhas.join('\n');
}
