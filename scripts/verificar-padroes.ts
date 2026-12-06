/**
 * VERIFICADOR DE PADRÕES DO PROJETO
 *
 * Lê os arquivos (não abre navegador, não acessa o sistema) e confere se
 * seguem as regras de docs/padroes.md. Uso:
 *
 *   npm run verificar            -> erros fazem o comando falhar; avisos só informam
 *   npm run verificar:estrito    -> avisos também fazem falhar
 *
 * Usado por: você (antes do PR), Copilot (skills) e CI (workflow padroes.yml).
 * Para mudar uma regra, edite as constantes abaixo E docs/padroes.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { carregarGovernanca, validarArtefatosGovernanca, validarBlocoTags } from './governanca';

// ─── Regras do projeto ───────────────────────────────────────────────
const PASTAS_ESPECIAIS = ['login', 'api']; // tests/login, tests/api
const NOME_TESTE = /^CT\d{2} - \S/;
const ACOES_DE_PAGINA = new Set([
  'goto', 'click', 'dblclick', 'fill', 'type', 'press', 'check', 'uncheck', 'selectOption',
  'locator', 'getByRole', 'getByLabel', 'getByText', 'getByTestId', 'getByPlaceholder',
  'getByAltText', 'getByTitle', 'hover', 'setInputFiles',
]);
const PROIBIDOS_EM_TODO_CODIGO: [RegExp, string][] = [
  [/\.waitForTimeout\s*\(/, 'waitForTimeout (sleep) proibido: espere por estado'],
  [/['"]networkidle['"]/, "'networkidle' proibido: espere por elemento/resposta"],
];

// ─── Infra ───────────────────────────────────────────────────────────
const RAIZ = process.cwd();
const ESTRITO = process.argv.includes('--estrito');

type Problema = { arquivo: string; linha?: number; msg: string };
const erros: Problema[] = [];
const avisos: Problema[] = [];
const erro = (arquivo: string, msg: string, linha?: number) => erros.push({ arquivo, msg, linha });
const aviso = (arquivo: string, msg: string, linha?: number) => avisos.push({ arquivo, msg, linha });

const governanca = carregarGovernanca();
governanca.erros.forEach((msg) => erro('governanca', msg));
const verificacaoArtefatos = validarArtefatosGovernanca(governanca);
const taxonomia = governanca.taxonomia;
const PRODUTOS = taxonomia?.produtos ?? [];
const OPERACOES = taxonomia?.operacoes ?? [];
const CRITICIDADE = taxonomia?.criticidade ?? [];
const CENARIO = taxonomia?.cenario ?? [];
const TAGS_OFICIAIS = new Set([
  ...PRODUTOS.map((p) => `@${p}`),
  ...OPERACOES.map((o) => `@${o}`),
  ...(taxonomia?.tiposEndosso ?? []).map((tipo) => `@endosso-${tipo}`),
  ...(taxonomia?.criticidade ?? []),
  ...(taxonomia?.cenario ?? []),
  ...(taxonomia?.controle ?? []),
  ...(taxonomia?.especiais ?? []),
]);
const TAGS_PADRAO = (taxonomia?.padroes ?? []).filter(({ grupo }) => grupo === 'controle').flatMap(({ regex }) => {
  try {
    return [new RegExp(regex)];
  } catch {
    return [];
  }
});
if (taxonomia) {
  try {
    const markdown = fs.readFileSync(path.join(RAIZ, 'docs', 'padroes.md'), 'utf8');
    const divergencia = validarBlocoTags(markdown, taxonomia);
    if (divergencia) erro('docs/padroes.md', divergencia);
  } catch (e) {
    erro('docs/padroes.md', `nao foi possivel validar a tabela de tags: ${e instanceof Error ? e.message : String(e)}`);
  }
}

function listar(pasta: string, filtro: (f: string) => boolean): string[] {
  const abs = path.join(RAIZ, pasta);
  if (!fs.existsSync(abs)) return [];
  const saida: string[] = [];
  for (const item of fs.readdirSync(abs, { withFileTypes: true })) {
    const rel = path.posix.join(pasta, item.name);
    if (item.isDirectory()) saida.push(...listar(rel, filtro));
    else if (filtro(rel)) saida.push(rel);
  }
  return saida.sort();
}

const tagValida = (t: string) => TAGS_OFICIAIS.has(t) || TAGS_PADRAO.some((r) => r.test(t));

// ─── Regras de negócio (docs/regras-negocio) ─────────────────────────
type Criterio = { id: string; automatizado: boolean };

function lerCriterios(docRel: string): Criterio[] {
  const texto = fs.readFileSync(path.join(RAIZ, docRel), 'utf8');
  return texto
    .split('\n')
    .filter((l) => /^\|\s*CA\d+\s*\|/.test(l))
    .map((l) => {
      const celulas = l.split('|').map((c) => c.trim()).filter(Boolean);
      return { id: celulas[0], automatizado: celulas[celulas.length - 1].includes('✅') };
    });
}

const docDoSpec = (specRel: string) =>
  specRel.replace(/^tests\//, 'docs/regras-negocio/').replace(/\.spec\.ts$/, '.md');

// ─── Análise de um spec ──────────────────────────────────────────────
type Contexto = { tipo: 'produto' | 'especial' | 'seed' | 'fora'; produto?: string; tagsObrigatorias: string[] };

function classificar(rel: string): Contexto {
  const p = rel.split('/');
  const nome = p[p.length - 1].replace(/\.spec\.ts$/, '');
  if (rel === 'tests/seed.spec.ts') return { tipo: 'seed', tagsObrigatorias: [] };
  if (p.length === 3 && PASTAS_ESPECIAIS.includes(p[1])) return { tipo: 'especial', tagsObrigatorias: [] };
  if (PRODUTOS.includes(p[1])) {
    if (p.length === 3 && OPERACOES.includes(nome) && nome !== 'endosso') {
      return { tipo: 'produto', produto: p[1], tagsObrigatorias: [`@${p[1]}`, `@${nome}`] };
    }
    if (p.length === 4 && p[2] === 'endosso') {
      return { tipo: 'produto', produto: p[1], tagsObrigatorias: [`@${p[1]}`, '@endosso', `@endosso-${nome}`] };
    }
  }
  return { tipo: 'fora', tagsObrigatorias: [] };
}

/** Junta todas as strings literais de uma expressão (arrays, ternários...). */
function strings(no: ts.Node | undefined): string[] {
  if (!no) return [];
  if (ts.isStringLiteral(no) || ts.isNoSubstitutionTemplateLiteral(no)) return [no.text];
  const saida: string[] = [];
  no.forEachChild((f) => { saida.push(...strings(f)); });
  return saida;
}

function propriedade(obj: ts.Node | undefined, nome: string): ts.Expression | undefined {
  if (!obj || !ts.isObjectLiteralExpression(obj)) return undefined;
  for (const p of obj.properties) {
    if (ts.isPropertyAssignment(p) && p.name.getText() === nome) return p.initializer;
  }
  return undefined;
}

function analisarSpec(rel: string, usoDeCAs: Map<string, Set<string>>): void {
  const texto = fs.readFileSync(path.join(RAIZ, rel), 'utf8');
  const sf = ts.createSourceFile(rel, texto, ts.ScriptTarget.Latest, true);
  const linha = (n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const ctx = classificar(rel);

  if (ctx.tipo === 'fora') {
    erro(rel, 'arquivo fora do padrão: use tests/<produto>/<operacao>.spec.ts ou tests/<produto>/endosso/<tipo>.spec.ts');
  }

  // Imports
  const imports = sf.statements
    .filter(ts.isImportDeclaration)
    .map((d) => ({ de: (d.moduleSpecifier as ts.StringLiteral).text, no: d }));
  const exigeFixtures = ctx.tipo === 'produto' || rel.startsWith('tests/api/') || ctx.tipo === 'fora';
  if (exigeFixtures) {
    const playwright = imports.find((i) => i.de === '@playwright/test');
    if (playwright) erro(rel, "importa de '@playwright/test': use test/expect de 'fixtures/test'", linha(playwright.no));
    if (!imports.some((i) => i.de.endsWith('fixtures/test'))) erro(rel, "não importa test/expect de 'fixtures/test'");
  }

  // Regras de negócio espelho
  let criterios: Criterio[] | undefined;
  const doc = docDoSpec(rel);
  if (ctx.tipo === 'produto') {
    if (!fs.existsSync(path.join(RAIZ, doc))) erro(rel, `sem arquivo de regras: crie ${doc}`);
    else criterios = lerCriterios(doc);
  }
  const casDoArquivo = new Set<string>();

  let quantidadeTestes = 0;

  function visitar(no: ts.Node, tagsHerdadas: string[]): void {
    // Seletores/ações de página dentro do spec
    if (ctx.tipo === 'produto' && ts.isPropertyAccessExpression(no) &&
        no.expression.getText(sf) === 'page' && ACOES_DE_PAGINA.has(no.name.text)) {
      erro(rel, `seletor/ação de página no spec (page.${no.name.text}): mova para pages/ e use um flow`, linha(no));
    }
    // CAs citados em qualquer lugar (inclui tabelas data-driven)
    if (ts.isStringLiteral(no) && /^CA\d+$/.test(no.text)) casDoArquivo.add(no.text);

    if (ts.isCallExpression(no)) {
      const chamada = no.expression.getText(sf);

      if (/^test(\.describe)?(\.serial|\.parallel)?\.only$/.test(chamada)) {
        erro(rel, `${chamada} esquecido: remova antes do commit`, linha(no));
      }

      // test.describe(nome, { tag }, () => {...})
      if (/^test\.describe(\.serial|\.parallel)?(\.only)?$/.test(chamada)) {
        const detalhes = no.arguments.length >= 3 ? no.arguments[1] : undefined;
        const tags = strings(propriedade(detalhes, 'tag'));
        tags.filter((t) => !tagValida(t)).forEach((t) => erro(rel, `tag não oficial "${t}" (ver docs/padroes.md)`, linha(no)));
        no.arguments.forEach((a) => visitar(a, [...tagsHerdadas, ...tags]));
        return;
      }

      // test(nome, { tag, annotation }, async () => {...})
      if (chamada === 'test' || chamada === 'test.only') {
        quantidadeTestes++;
        const [nomeArg, detalhes] = no.arguments;
        const temDetalhes = no.arguments.length >= 3;
        const tagsProprias = temDetalhes ? strings(propriedade(detalhes, 'tag')) : [];
        const tags = [...tagsHerdadas, ...tagsProprias];

        let nome = '';
        if (ts.isStringLiteral(nomeArg) || ts.isNoSubstitutionTemplateLiteral(nomeArg)) nome = nomeArg.text;
        else if (ts.isTemplateExpression(nomeArg)) nome = nomeArg.head.text;
        const rotulo = `"${(nome || nomeArg.getText(sf)).slice(0, 60)}"`;
        const l = linha(no);

        tagsProprias.filter((t) => !tagValida(t)).forEach((t) => erro(rel, `tag não oficial "${t}" (ver docs/padroes.md)`, l));

        if (ctx.tipo === 'produto' || ctx.tipo === 'especial' || ctx.tipo === 'fora') {
          if (!tags.some((t) => CRITICIDADE.includes(t))) erro(rel, `${rotulo} sem tag @smoke ou @regressao`, l);
        }
        if (ctx.tipo === 'produto' || ctx.tipo === 'fora') {
          if (nome && !NOME_TESTE.test(nome)) erro(rel, `${rotulo} fora do padrão de nome "CTxx - <verbo> <cenário>"`, l);
          if (!tags.some((t) => CENARIO.includes(t))) erro(rel, `${rotulo} sem tag @positivo ou @negativo`, l);
          for (const obrigatoria of ctx.tagsObrigatorias) {
            if (!tags.includes(obrigatoria)) erro(rel, `${rotulo} sem a tag ${obrigatoria} (coloque no describe)`, l);
          }

          const anotacao = propriedade(detalhes, 'annotation');
          const ehRastreio = anotacao && ts.isCallExpression(anotacao) && anotacao.expression.getText(sf) === 'rastreio';
          if (!ehRastreio) {
            erro(rel, `${rotulo} sem annotation: rastreio('RNxx', 'CAxx')`, l);
          } else {
            const args = (anotacao as ts.CallExpression).arguments;
            const literais = args.filter(ts.isStringLiteral).map((a) => a.text);
            const temCAdinamico = args.some((a) => !ts.isStringLiteral(a));
            if (!literais.some((a) => /^CA\d+$/.test(a)) && !temCAdinamico) {
              erro(rel, `${rotulo} rastreio sem nenhum CA`, l);
            }
            if (criterios) {
              literais.filter((a) => /^CA\d+$/.test(a) && !criterios!.some((c) => c.id === a))
                .forEach((a) => erro(rel, `${rotulo} cita ${a}, que não existe em ${doc}`, l));
            }
          }
        }
      }
    }
    no.forEachChild((f) => visitar(f, tagsHerdadas));
  }

  visitar(sf, []);

  if (quantidadeTestes === 0 && ctx.tipo !== 'seed') aviso(rel, 'nenhum teste encontrado no arquivo');

  // Cobertura: cruza o spec com a tabela de critérios
  if (criterios) {
    usoDeCAs.set(doc, casDoArquivo);
    for (const c of criterios) {
      if (c.automatizado && !casDoArquivo.has(c.id)) aviso(doc, `${c.id} marcado ✅ mas nenhum teste usa rastreio('${c.id}')`);
      if (!c.automatizado && casDoArquivo.has(c.id)) aviso(doc, `${c.id} já tem teste: atualize a coluna "Automatizado" para ✅`);
    }
  }
}

// ─── Execução ────────────────────────────────────────────────────────
const specs = listar('tests', (f) => f.endsWith('.spec.ts'));
const usoDeCAs = new Map<string, Set<string>>();
specs.forEach((s) => analisarSpec(s, usoDeCAs));

// Spec fora de tests/ (ex.: gravação esquecida na raiz)
listar('.', (f) => f.endsWith('.spec.ts') && !f.startsWith('tests/') && !f.includes('node_modules'))
  .forEach((f) => erro(f, 'spec fora da pasta tests/'));

// Código proibido em qualquer camada
for (const arq of [...specs, ...['pages', 'flows', 'components', 'fixtures', 'api'].flatMap((p) => listar(p, (f) => f.endsWith('.ts')))]) {
  const linhas = fs.readFileSync(path.join(RAIZ, arq), 'utf8').split('\n');
  linhas.forEach((conteudo, i) => {
    if (conteudo.trim().startsWith('//') || conteudo.trim().startsWith('*')) return;
    for (const [regex, msg] of PROIBIDOS_EM_TODO_CODIGO) if (regex.test(conteudo)) erro(arq, msg, i + 1);
  });
}

// Regras sem spec
const docs = listar('docs/regras-negocio', (f) => f.endsWith('.md') && !path.basename(f).startsWith('_'));
for (const doc of docs) {
  if (!usoDeCAs.has(doc) && lerCriterios(doc).some((c) => c.automatizado)) {
    aviso(doc, 'tem CA marcado ✅ mas não existe o spec espelho em tests/');
  }
}

// ─── Relatório ───────────────────────────────────────────────────────
const porArquivo = new Map<string, { e: Problema[]; a: Problema[] }>();
for (const p of erros) (porArquivo.get(p.arquivo) ?? porArquivo.set(p.arquivo, { e: [], a: [] }).get(p.arquivo)!).e.push(p);
for (const p of avisos) (porArquivo.get(p.arquivo) ?? porArquivo.set(p.arquivo, { e: [], a: [] }).get(p.arquivo)!).a.push(p);

console.log(`\n🔎 Verificando padrões do projeto (${specs.length} specs, ${docs.length} arquivos de regras)\n`);
for (const [arquivo, { e, a }] of [...porArquivo].sort()) {
  console.log(`${e.length ? '❌' : '⚠️ '} ${arquivo}`);
  for (const p of [...e, ...a].sort((x, y) => (x.linha ?? 0) - (y.linha ?? 0))) {
    const icone = e.includes(p) ? '  ' : '  ⚠️';
    console.log(`${icone} ${p.linha ? `linha ${p.linha}: ` : ''}${p.msg}`);
  }
  console.log('');
}

// Cobertura por produto
console.log('📊 Cobertura dos critérios de aceite (docs/regras-negocio)');
for (const produto of PRODUTOS) {
  const criterios = docs.filter((d) => d.split('/')[2] === produto).flatMap(lerCriterios);
  if (!criterios.length) continue;
  const feitos = criterios.filter((c) => c.automatizado).length;
  const pct = Math.round((feitos / criterios.length) * 100);
  console.log(`   ${produto.padEnd(16)} ${String(feitos).padStart(3)}/${criterios.length} CAs automatizados (${pct}%)`);
}

const arquivosOk = specs.filter((s) => !porArquivo.has(s)).length;
console.log(`\n✅ ${arquivosOk} specs OK   ❌ ${erros.length} erro(s)   ⚠️  ${avisos.length} aviso(s)`);

const falhaPadroes = erros.length > 0 || (ESTRITO && avisos.length > 0);
if (falhaPadroes) {
  console.log(ESTRITO && !erros.length ? '\nModo estrito: avisos também reprovam.' : '\nCorrija os erros acima (veja docs/padroes.md).');
  process.exitCode = 1;
} else {
  console.log('\nPadrões de specs e código válidos.');
}

void verificacaoArtefatos.then((errosGovernanca) => {
  if (errosGovernanca.length) {
    console.log('\n🔎 Verificação de governança');
    errosGovernanca.forEach((msg) => console.error(`❌ ${msg}`));
    process.exitCode = 1;
    return;
  }
  if (!governanca.erros.length) {
    console.log('✅ Taxonomia, política, schemas e artefatos gerados válidos e sincronizados.');
  }
}).catch((e: unknown) => {
  console.error(`Falha ao validar governança: ${e instanceof Error ? e.message : String(e)}`);
  process.exitCode = 1;
});
