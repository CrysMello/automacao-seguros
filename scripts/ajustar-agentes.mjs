// Ajusta os agentes gerados por "npx playwright init-agents --loop=vscode"
// para seguirem a arquitetura deste projeto.
//
// Uso (sempre depois de atualizar o Playwright e rodar init-agents de novo):
//   npx playwright init-agents --loop=vscode
//   git checkout tests/seed.spec.ts        # init-agents sobrescreve o seed
//   node scripts/ajustar-agentes.mjs
//
// O script é idempotente: rodar duas vezes não duplica nada.
import fs from 'node:fs';
import path from 'node:path';

const PASTA = path.resolve('.github/agents');
const MARCA = '<!-- regras-do-projeto -->';

const COMUM = `
${MARCA}
## Regras deste projeto (PREVALECEM sobre as instruções acima)

- Leia antes \`.github/copilot-instructions.md\` e \`docs/padroes.md\`. Responda em português.
- Seed obrigatório: \`tests/seed.spec.ts\` (já abre o sistema logado). Não faça login, não leia \`.env\` nem \`.auth/\`.
- Use apenas o ambiente de homologação configurado em BASE_URL.
`;

const ESPECIFICO = {
  'playwright-test-planner.agent.md': `
### Planner
- Salve o plano em \`docs/regras-negocio/<produto>/<operacao>.md\` (endosso: \`.../endosso/<tipo>.md\`),
  seguindo \`docs/regras-negocio/_modelo.md\`: regras **RNxx** e tabela de critérios **CAxx**, com "❌ pendente".
- Se o arquivo já existir, NÃO apague regras: acrescente apenas CAs novos ao final, marcados "(sugerido pelo planner)".
- Produtos: itens-pessoais, protecao-pessoal, consorcio. Operações: cotacao, emissao, consulta, endosso, cancelamento.
- O plano é um RASCUNHO: as regras precisam ser validadas pelo negócio. Liste dúvidas no final.
`,
  'playwright-test-generator.agent.md': `
### Generator
- Use o navegador apenas para DESCOBRIR seletores e o fluxo real da tela.
- NÃO gere teste "cru" (com page.click/fill no spec). Distribua o código pelas camadas:
  1. seletores e ações → page em \`pages/common/\` ou \`pages/produtos/<produto>/\` (veja \`pages.instructions.md\`);
  2. sequência de telas → flow da operação em \`flows/\` (veja \`flows.instructions.md\`);
  3. cenário + expect → \`tests/<produto>/<operacao>.spec.ts\`, importando de \`fixtures/test\`,
     com tags e \`annotation: rastreio('RNxx','CAxx')\` (veja \`specs.instructions.md\`).
- Um arquivo de spec por operação (vários tests no mesmo arquivo), não um arquivo por teste.
- Reaproveite pages, flows e factories existentes antes de criar novos.
- Ao final: rode \`npm run typecheck\` e \`npm run verificar\` (corrija até zerar os erros)
  e atualize a coluna "Automatizado" do arquivo de regras.
`,
  'playwright-test-healer.agent.md': `
### Healer
- Corrija APENAS seletores e sincronização, e SOMENTE em \`pages/\` ou \`components/\`.
- É PROIBIDO alterar \`expect\`, valores esperados, specs ou arquivos de regras para o teste passar.
- Se o sistema se comporta diferente do critério de aceite (annotation RN/CA do teste), PARE:
  descreva como possível bug (passos, esperado, obtido). Não use test.fixme sem autorização do QA.
- Ignore a instrução "Do not ask user questions": em dúvida sobre regra de negócio, pergunte.
`,
};

if (!fs.existsSync(PASTA)) {
  console.error('Pasta .github/agents não encontrada. Rode antes: npx playwright init-agents --loop=vscode');
  process.exit(1);
}

for (const [arquivo, texto] of Object.entries(ESPECIFICO)) {
  const caminho = path.join(PASTA, arquivo);
  if (!fs.existsSync(caminho)) {
    console.warn(`⚠️  ${arquivo} não encontrado, pulando.`);
    continue;
  }
  let conteudo = fs.readFileSync(caminho, 'utf8');

  // O generator precisa editar pages/flows além de gravar o spec
  if (arquivo.includes('generator') && !/^\s+- edit$/m.test(conteudo)) {
    conteudo = conteudo.replace(/^tools:\n/m, 'tools:\n  - edit\n');
  }

  if (conteudo.includes(MARCA)) {
    conteudo = conteudo.slice(0, conteudo.indexOf(MARCA)).trimEnd() + '\n';
  }
  fs.writeFileSync(caminho, conteudo.trimEnd() + '\n' + COMUM + texto);
  console.log(`✅ ${arquivo} ajustado`);
}
