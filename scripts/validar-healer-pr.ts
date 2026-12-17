import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { carregarGovernanca } from './governanca';

type PermissaoHealer = 'desabilitada' | 'diagnostica' | 'permitida';

export type AlteracaoArquivo = {
  status: string;
  caminhos: string[];
};

type EntradasValidacao = {
  labels: string[];
  refBranch: string;
  alteracoes: AlteracaoArquivo[];
  operacoesPorPagina: Readonly<Record<string, readonly string[]>>;
  permissoes: ReadonlyMap<string, PermissaoHealer>;
};

const PREFIXO_LABEL = 'healer:';

export function caminhoPagePermitido(caminho: string): boolean {
  if (caminho.includes('\\') || caminho.startsWith('/')) return false;
  const partes = caminho.split('/');
  if (partes.some((parte) => !parte || parte === '.' || parte === '..')) return false;
  return partes[0] === 'pages' && partes.length >= 2 && partes.at(-1)?.endsWith('.ts') === true;
}

export function analisarNameStatus(saida: string): AlteracaoArquivo[] {
  const campos = saida.split('\0');
  const alteracoes: AlteracaoArquivo[] = [];

  for (let indice = 0; indice < campos.length;) {
    const status = campos[indice++];
    if (!status) continue;

    const quantidadeCaminhos = status.startsWith('R') || status.startsWith('C') ? 2 : 1;
    const caminhos = campos.slice(indice, indice + quantidadeCaminhos);
    if (caminhos.length !== quantidadeCaminhos || caminhos.some((caminho) => !caminho)) {
      throw new Error(`Saida git diff --name-status incompleta para o status "${status}".`);
    }
    indice += quantidadeCaminhos;
    alteracoes.push({ status, caminhos });
  }

  return alteracoes;
}

export function validarAlteracoesHealer(entradas: EntradasValidacao): string[] {
  const erros: string[] = [];
  const labelsHealer = entradas.labels.filter((label) => label.startsWith(PREFIXO_LABEL));

  if (labelsHealer.length === 0) {
    if (entradas.refBranch.startsWith('healer/')) {
      return ['Branch com prefixo healer/ precisa de um label healer:<operacao> aplicado no PR.'];
    }
    return [];
  }

  if (labelsHealer.length !== new Set(labelsHealer).size) {
    erros.push('Labels healer duplicados.');
  }

  const operacoesDeclaradas = new Set(labelsHealer.map((label) => label.slice(PREFIXO_LABEL.length)));
  if (operacoesDeclaradas.size !== labelsHealer.length) {
    erros.push('Cada operacao precisa de um unico label healer:<operacao>.');
  }

  for (const operacao of operacoesDeclaradas) {
    if (!/^[a-z][a-z0-9-]*$/.test(operacao) || !entradas.permissoes.has(operacao)) {
      erros.push(`Label healer desconhecido: "${PREFIXO_LABEL}${operacao}".`);
    } else if (entradas.permissoes.get(operacao) !== 'permitida') {
      erros.push(`A operacao "${operacao}" nao permite proposta de patch pelo Healer.`);
    }
  }

  if (entradas.alteracoes.length === 0) {
    erros.push('O PR marcado como Healer nao contem alteracoes para validar.');
  }

  const operacoesAfetadas = new Set<string>();
  for (const alteracao of entradas.alteracoes) {
    if (alteracao.status !== 'M') {
      erros.push(`Status "${alteracao.status}" nao permitido: o Healer so pode editar arquivos Page existentes.`);
    }

    for (const caminho of alteracao.caminhos) {
      if (!caminhoPagePermitido(caminho)) {
        erros.push(`Caminho fora da allowlist pages/**/*.ts: "${caminho}".`);
        continue;
      }

      const operacoesPagina = entradas.operacoesPorPagina[caminho];
      if (!operacoesPagina?.length) {
        erros.push(`Pagina sem mapeamento confiavel de operacoes: "${caminho}".`);
        continue;
      }

      for (const operacao of operacoesPagina) {
        operacoesAfetadas.add(operacao);
        if (!entradas.permissoes.has(operacao)) {
          erros.push(`Mapeamento de pagina referencia operacao desconhecida "${operacao}".`);
        } else if (entradas.permissoes.get(operacao) !== 'permitida') {
          erros.push(`A pagina "${caminho}" afeta "${operacao}", que nao permite proposta de patch.`);
        }
      }
    }
  }

  for (const operacao of operacoesAfetadas) {
    if (!operacoesDeclaradas.has(operacao)) {
      erros.push(`Falta o label healer:${operacao} para uma operacao afetada.`);
    }
  }
  for (const operacao of operacoesDeclaradas) {
    if (!operacoesAfetadas.has(operacao)) {
      erros.push(`O label healer:${operacao} nao corresponde aos arquivos alterados.`);
    }
  }

  return erros;
}

function registro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function lerMapeamentoPaginas(permissoes: ReadonlyMap<string, PermissaoHealer>): Record<string, string[]> {
  const bruto: unknown = JSON.parse(fs.readFileSync('.github/healer-page-operations.json', 'utf8'));
  if (!registro(bruto)) throw new Error('.github/healer-page-operations.json deve ser um objeto.');

  const mapeamento: Record<string, string[]> = {};
  for (const [caminho, operacoes] of Object.entries(bruto)) {
    if (!caminhoPagePermitido(caminho)) {
      throw new Error(`Caminho invalido no mapeamento de Pages: "${caminho}".`);
    }
    if (!Array.isArray(operacoes) || operacoes.length === 0 ||
        operacoes.some((operacao) => typeof operacao !== 'string' || !permissoes.has(operacao))) {
      throw new Error(`Operacoes invalidas no mapeamento da pagina "${caminho}".`);
    }
    if (new Set(operacoes).size !== operacoes.length) {
      throw new Error(`Operacoes duplicadas no mapeamento da pagina "${caminho}".`);
    }
    mapeamento[caminho] = operacoes;
  }
  return mapeamento;
}

function shaObrigatorio(nome: string): string {
  const valor = process.env[nome] ?? '';
  if (!/^[a-f0-9]{40}$/i.test(valor)) throw new Error(`${nome} deve conter um SHA-1 de commit valido.`);
  return valor;
}

function numeroPRObrigatorio(): string {
  const valor = process.env.PR_NUMBER ?? '';
  if (!/^[1-9]\d*$/.test(valor)) throw new Error('PR_NUMBER deve ser um inteiro positivo.');
  return valor;
}

function lerLabels(): string[] {
  const valor: unknown = JSON.parse(process.env.PR_LABELS_JSON ?? '[]');
  if (!Array.isArray(valor) || valor.some((label) => typeof label !== 'string')) {
    throw new Error('PR_LABELS_JSON deve ser um array de nomes de labels.');
  }
  return valor;
}

function obterAlteracoes(baseSha: string, headSha: string, numeroPR: string): AlteracaoArquivo[] {
  const ref = `refs/remotes/pull/${numeroPR}/head`;
  execFileSync('git', ['fetch', '--no-tags', 'origin', `refs/pull/${numeroPR}/head:${ref}`], { stdio: 'inherit' });
  const headBuscado = execFileSync('git', ['rev-parse', ref], { encoding: 'utf8' }).trim();
  if (headBuscado.toLowerCase() !== headSha.toLowerCase()) {
    throw new Error('O HEAD do PR mudou durante a verificacao; execute novamente o check.');
  }
  const saida = execFileSync(
    'git',
    ['diff', '--name-status', '--find-renames', '-z', baseSha, headSha, '--'],
    { encoding: 'utf8' },
  );
  return analisarNameStatus(saida);
}

async function main(): Promise<void> {
  const labels = lerLabels();
  const refBranch = process.env.PR_HEAD_REF ?? '';
  if (!labels.some((label) => label.startsWith(PREFIXO_LABEL)) && !refBranch.startsWith('healer/')) {
    console.log('PR sem classificacao do Healer; gate de diff nao aplicavel.');
    return;
  }

  const baseSha = shaObrigatorio('PR_BASE_SHA');
  const headSha = shaObrigatorio('PR_HEAD_SHA');
  const numeroPR = numeroPRObrigatorio();
  const governanca = carregarGovernanca();
  if (governanca.erros.length || !governanca.politica) {
    throw new Error(`Politica invalida: ${governanca.erros.join('; ') || 'politica ausente'}`);
  }

  const permissoes = new Map(
    governanca.politica.operacoes.map(({ id, healer }) => [id, healer.permissao] as const),
  );
  const operacoesPorPagina = lerMapeamentoPaginas(permissoes);
  const alteracoes = obterAlteracoes(baseSha, headSha, numeroPR);
  const erros = validarAlteracoesHealer({ labels, refBranch, alteracoes, operacoesPorPagina, permissoes });
  if (erros.length) {
    erros.forEach((erro) => console.error(`❌ ${erro}`));
    process.exitCode = 1;
    return;
  }
  console.log('Gate do Healer aprovado: diff, operacao e permissao estao validos.');
}

main().catch((erro: unknown) => {
  console.error(`Falha ao validar PR do Healer: ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exitCode = 1;
});
