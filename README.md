# Automação de Seguros: Playwright + TypeScript + GitHub Copilot

Este repositório contém exemplos fictícios de automação para **Itens Pessoais**, **Proteção Pessoal** e
**Consórcio**. Esses fluxos ilustram a arquitetura e não estão conectados a uma seguradora nem a um
ambiente real de homologação.

O fluxo executável de **Automóvel** automatiza `Enter Vehicle Data`, `Enter Insurant Data`,
`Enter Product Data` e `Select Price Option` no app público de demonstração da Tricentis: preenche dados
sintéticos, seleciona `Silver`, preenche `Send Quote` com dados sintéticos e clica em `Send` para validar
a confirmação. A senha é gerada aleatoriamente apenas durante o teste e não é salva nem registrada.
Esse app não é um ambiente de homologação de uma seguradora.

📘 Documentação: [arquitetura](docs/arquitetura.md) · [padrões](docs/padroes.md) · [decisões (ADR)](docs/adr/) · [regras de negócio](docs/regras-negocio/)

## Visão geral

### Camadas da automação

```mermaid
flowchart TB
    DOC[("docs/regras-negocio<br/>RN + CA")]
    SPEC["tests/&lt;produto&gt;/&lt;operacao&gt;.spec.ts<br/>cenário + expect"]
    FIX["fixtures/test.ts<br/>flows + dados + API + contexto de self-healing"]
    FLOW["flows/&lt;Operacao&gt;Flow.ts<br/>sequência compartilhada"]
    STRAT["flows/produtos/&lt;produto&gt;<br/>Strategy específica"]
    PAGE["pages/common/ e pages/produtos/&lt;produto&gt;<br/>seletores e ações por tela"]
    COMP["components/<br/>widgets compartilhados"]
    DATA["data/<br/>factories · pagamento · planos"]
    API["api/SegurosApi.ts<br/>pré-condições e regras via API"]
    APP(["Aplicação de teste<br/>ou demonstração"])

    DOC -. "rastreio RN/CA" .-> SPEC
    SPEC --> FIX
    FIX --> FLOW
    FLOW --> STRAT
    FLOW --> PAGE
    STRAT --> PAGE
    PAGE --> COMP
    COMP --> APP
    PAGE --> APP
    SPEC -.-> DATA
    FIX -.-> API
    API -. "pré-condições" .-> APP

    POLICY[("docs/governanca/<br/>operacoes-criticas.yaml")]
    HEAL["SelfHealingContext<br/>timeout + locator original ausente"]
    EVENT["Evento JSON<br/>anexado ao resultado do teste"]
    FIX -. "contexto explícito" .-> HEAL
    PAGE -. "ações elegíveis" .-> HEAL
    POLICY --> HEAL
    HEAL -. "somente se política permitir" .-> PAGE
    HEAL --> EVENT

    EVENT --> JSON["reporters/self-healing-json.ts<br/>agregado por projeto"]
    EVENT -. "quando EVIDENCIAS=word" .-> WORD["reporters/evidencia-word.ts<br/>evidência por teste"]
    JSON --> ART["Artifacts self-healing-events-&lt;projeto&gt;"]
    ART --> GATE["Job validar-self-healing<br/>schema · política · reincidência"]
```

O **spec** diz *o que* testar; o **flow** sabe a *sequência* de telas; a **page** sabe *como* interagir com cada tela.
O que muda entre os seguros fica isolado na **Strategy** e nas **pages do produto**.

**Estado atual do protótipo:** o ramo de self-healing no diagrama é conceitual. Nenhuma Page Object chama
o helper de runtime e não há candidatos alternativos cadastrados; os testes E2E dos seguros não fazem
autocorreção automática.

O runtime só considera o self-healing depois de um timeout de visibilidade e de confirmar que o locator original
não encontrou elementos. A política limita o comportamento por operação: `desabilitada` bloqueia o fallback;
`diagnostica` registra uma sugestão sem consultar nem executar o candidato; `permitida` avalia os candidatos
declarados e só executa um único candidato visível e habilitado. Hoje, a política permite execução somente
em consulta.

### Como o GitHub Copilot entra no processo

```mermaid
flowchart TB
    subgraph E1["1 · Regras de negócio"]
        US["User story / PO"] --> R["skill<br/>criar-regras-negocio"]
        R --> DOC[("docs/regras-negocio<br/>RN + CA")]
    end
    subgraph E2["2 · Automação (3 caminhos)"]
        CS["skill criar-spec<br/>a partir das regras"]
        CG["skill converter-gravacao<br/>a partir do npm run gravar"]
        GEN["agente generator<br/>navega via Playwright MCP"]
    end
    subgraph E3["3 · Garantia de padrão"]
        COD["page + flow + spec"] --> V{"npm run verificar"}
        V -- "erros" --> COD
    end
    subgraph E4["4 · Entrega e manutenção"]
        PR["PR + revisão humana"] --> CI["CI · padroes + e2e"]
        CI -- "falhou" --> H["agente healer /<br/>skill analisar-falha"]
        H -- "bug do sistema" --> BUG["registrar bug"]
    end
    DOC --> CS
    CS --> COD
    CG --> COD
    GEN --> COD
    V -- "ok" --> PR
    H -- "seletor mudou" --> COD
```

- **Skill** = o passo a passo de uma tarefa (carregado só quando é usado).
- **Agente** = papel com regras e ferramentas permitidas (planner, generator, healer).
- **MCP** = acesso do agente ao navegador.
- **`npm run verificar`** = garante que tudo segue o padrão, seja feito por pessoa ou por IA.
- **Playwright** = quem executa os testes; a IA gera, mas sempre passa por revisão humana.

Detalhes de cada camada: [docs/arquitetura.md](docs/arquitetura.md).

## 1. Primeiros passos

```bash
npm install
npx playwright install chromium
npm run typecheck
npm run verificar              # confere os padrões do projeto (pastas, tags, rastreio...)
npm run listar                 # lista os testes sem rodar; não exige BASE_URL
npx playwright test --project=automovel --grep @cotacao
```

Os specs dos outros produtos são exemplos e não devem ser tratados como testes E2E funcionais de uma
seguradora. Para executá-los contra um sistema real, seria necessário implementar e configurar um ambiente
de teste autorizado.

No GitHub Actions, o workflow E2E não roda em pull requests nem por agendamento. Para executar o exemplo
de Automóvel, inicie-o manualmente em **Actions** e marque **Automóvel (Tricentis)**.

## 2. Como rodar o que você precisa

```bash
npx playwright test --project=consorcio                               # um produto
npx playwright test --project=consorcio --project=protecao-pessoal --grep @emissao   # 2 produtos, só emissão
npx playwright test --project=automovel --grep @cotacao               # demo Tricentis; envia com dados sintéticos
npx playwright test --grep @endosso                                   # endosso de todos
npx playwright test --project=consorcio --grep @endosso-beneficiario  # um tipo de endosso
npx playwright test tests/itens-pessoais/cotacao.spec.ts -g CT03      # um caso
npx playwright test --grep @cotacao --ui                              # modo visual
npx playwright test --grep @emissao --list                            # conferir antes
```

Tags oficiais: ver [docs/padroes.md](docs/padroes.md#tags-oficiais).

## 3. Verificação de padrões

```bash
npm run verificar             # erros reprovam; avisos só informam
npm run verificar:estrito     # avisos também reprovam
```

Confere pastas, tags, `rastreio(RN, CA)`, imports e seletores fora das pages, e mostra a cobertura
de CAs por produto. Regras completas em [docs/padroes.md](docs/padroes.md#verificação-automática).
Roda também no CI em todo PR (`.github/workflows/padroes.yml`).

A política do runtime de self-healing fica em `docs/governanca/operacoes-criticas.yaml`; o contrato do evento fica em
`schema/evento-self-healing.schema.json`. Após alterar a política, taxonomia ou schema, rode
`npm run regenerar-governanca` para atualizar os artefatos gerados. `npm run verificar` valida schemas,
política e sincronização; os arquivos gerados não devem ser editados manualmente.

**Estado para o piloto:** o runtime de self-healing está congelado e nenhuma Page Object chama sua ação de fallback.
O agente customizado `playwright-test-healer` pode ser acionado manualmente para investigar uma falha e propor
uma correção em `pages/`; ele não é acionado automaticamente pelo CI e não cria comentários ou PRs. O piloto
supervisionado ainda não foi executado.

As fixtures propagam o contexto, mas as Pages não invocam o runtime. Candidatos precisam ser declarados no
Page Object; não há busca heurística. O reporter JSON e o validador estão disponíveis, mas as execuções atuais
dos produtos de seguros não geram eventos de runtime porque suas Pages não chamam o helper.

O workflow E2E atual é acionado manualmente (`workflow_dispatch`) e executa somente a demonstração Automóvel
da Tricentis. Não roda testes de seguro em PR nem em agendamento. Quando executado, publica os artifacts
`self-healing-events-<projeto>` e `relatorio-<projeto>` por 14 dias; `evidencias-word-<projeto>` é opcional
e retido por 90 dias. O agregado de eventos pode ser validado localmente com
`npm run validar:self-healing -- test-results`. Os artifacts ficam disponíveis na execução do workflow para
usuários com acesso ao repositório e às Actions. QA e revisores devem inspecionar traces, screenshots e
documentos Word quanto a dados pessoais antes de compartilhar evidências; use somente extratos sanitizados
no PR. A evidência Word inclui tentativas de self-healing apenas quando um evento existir.

## 4. Gravar navegando na tela

```bash
npx playwright test --project=setup     # uma vez: gera a sessão logada
npm run gravar -- --output gravacoes/cotacao-itens.ts https://hml.suaseguradora.com.br/cotacao/nova
```

O código gravado é um **rascunho** em `gravacoes/` (ignorado pelo git). Converta para a arquitetura no
Copilot Chat: *"Use a skill converter-gravacao. Produto: itens-pessoais, operação: cotacao."*
Detalhes em [gravacoes/README.md](gravacoes/README.md).

## 5. Estrutura

| Caminho | Responsabilidade |
|---|---|
| `tests/<produto>/<operacao>.spec.ts` | Cenários de UI e critérios de aceite por produto/operação. |
| `tests/<produto>/endosso/<tipo>.spec.ts` | Cenários de endosso por tipo. |
| `tests/api/` e `tests/login/` | Testes de regras via API e de autenticação pela interface. |
| `flows/<Operacao>Flow.ts` | Jornada compartilhada da operação. |
| `flows/produtos/<produto>/` | Strategy para diferenças específicas de produto. |
| `pages/common/` e `pages/produtos/<produto>/` | Page Objects de telas compartilhadas e exclusivas. |
| `components/` | Widgets compartilhados entre telas. |
| `api/SegurosApi.ts` | Pré-condições e chamadas de negócio via API. |
| `data/` | Factories, pagamentos, planos e regras usadas nos cenários. |
| `fixtures/test.ts` | Injeta flows, API, massa e contexto de self-healing nos testes. |
| `docs/` | Arquitetura, padrões, ADRs, governança e regras de negócio. |
| `.github/` | Workflows e configuração do Copilot: instruções, skills e agentes. |
| `scripts/` | Verificadores de padrões e governança e ferramentas de agregação. |
| `reporters/` | Relatórios HTML/Word e agregado JSON dos eventos de self-healing. |
| `gravacoes/` | Rascunhos gerados pelo gravador; não versionados. |
| `test-results/`, `allure-results/` e `evidencias/` | Saídas de execução; não são a estrutura-fonte dos testes. |

Esta tabela descreve a organização do projeto, não o status de automação de cada fluxo. Consulte
`npm run verificar` para validação estática; a confirmação de execução exige rodar os testes no
ambiente de homologação.

## 6. Evidência em Word (homologação)

Gera **um .docx por teste** com cabeçalho (squad, QA, data), quadro de identificação
(CT, RN/CA, tags, ambiente, status, duração), o erro (se reprovou) e **um print por passo**.

1. No `.env.hml`, preencha `SQUAD_NOME` e `QA_NOME`. Para as logos do cabeçalho, coloque
   `logo-esquerda.png` e `logo-direita.png` (ou `.jpg`) em `config/logos/` (ver o README da pasta).
2. Rode com o modo evidência ligado (aceita os mesmos filtros de sempre):

```bash
npm run test:evidencias -- --project=consorcio --grep @emissao
```

3. Os documentos ficam em `evidencias/<data_hora>/<produto>/CTxx - nome do teste.docx` (fora do git).

No GitHub Actions: *Run workflow* → marque **Gerar evidência em Word** (e, se quiser, o nome do QA).
Os documentos saem no artifact `evidencias-word-<produto>` (90 dias). O nome da squad vem da variável
do repositório `SQUAD_NOME` (*Settings → Secrets and variables → Actions → Variables*).

Os prints são tirados ao fim de cada `passo()` dos flows (`utils/evidencia.ts`). Para um print avulso
num momento importante: `await capturar(page, 'descrição')`.

## 7. Login e massa

- Login uma vez por execução (`tests/auth.setup.ts`), sessão em `.auth/` (ADR-002).
- Consulta/endosso/cancelamento criam a apólice via API (ADR-004).
- Massa sintética (factories); cartões de **teste** do gateway em `data/pagamento/cartoes.ts`;
  conta de débito de teste no `.env` (ADR-005).

## 8. Usando com o GitHub Copilot (VS Code)

### O que já está configurado

| Arquivo | Para quê |
|---|---|
| `.github/copilot-instructions.md` | Regras do projeto, lidas pelo Copilot em toda conversa |
| `.github/instructions/*.instructions.md` | Regras extras ao editar specs, pages ou flows |
| `.github/skills/converter-gravacao` | Código gravado (codegen) → page, flow e spec no padrão |
| `.github/skills/criar-regras-negocio` | User story → `docs/regras-negocio/...md` (RN + CA) |
| `.github/skills/criar-spec` | Regras → spec seguindo a arquitetura |
| `.github/skills/criar-page` | Cria/atualiza Page Object |
| `.github/skills/analisar-falha` | Classifica uma falha e indica onde corrigir |
| `.github/skills/governar-self-healing` | Interpreta eventos e orienta a correção permanente; não executa gates |
| `.github/agents/playwright-test-*.agent.md` | Agentes do Playwright (planner, generator, healer) ajustados ao projeto |
| `.vscode/mcp.json` | Servidor MCP do Playwright usado pelos agentes |
| `tests/seed.spec.ts` | Ponto de partida dos agentes (sistema já logado) |

### Fluxo recomendado

1. No Copilot Chat (modo **Agent**): *"Use a skill criar-regras-negocio com esta user story: ..."*
   → revise o `.md` gerado com o PO.
2. *"Use a skill criar-spec para docs/regras-negocio/consorcio/endosso/beneficiario.md"*
   → o Copilot cria o spec e os métodos que faltarem em flows/pages.
3. Selecione o agente **playwright-test-generator** se precisar descobrir seletores reais da tela.
4. Ou grave navegando (`npm run gravar`) e use a skill **converter-gravacao**.
5. O Copilot roda `npm run verificar` e corrige até zerar os erros (aprove o comando quando ele pedir).
6. Rode os testes; se quebrar, use o agente **playwright-test-healer** ou a skill **analisar-falha**.
7. **Revise o PR**: regras, `expect`, tags e massa. Código gerado por IA sempre passa por revisão humana.

### Atualizando o Playwright (os agentes mudam entre versões)

```bash
npm install -D @playwright/test@latest
npx playwright init-agents --loop=vscode
git checkout tests/seed.spec.ts            # init-agents sobrescreve o seed
node scripts/ajustar-agentes.mjs           # reaplica as regras do projeto nos agentes
```

### Observações

- Skills e agentes dependem da versão do VS Code/Copilot e do que a empresa liberou.
  Se uma skill não aparecer, use o texto do `SKILL.md` direto no chat.
- O campo `model:` dos agentes pode ser trocado por um modelo liberado na empresa (ou removido).
- Copilot coding agent (nuvem): `.github/workflows/copilot-setup-steps.yml` prepara a máquina;
  os secrets ficam no environment `copilot`. Só funciona se a homologação for acessível pela internet.
  O caminho B permanece **não aprovado** até conclusão do piloto e das aprovações de segurança e dados
  (ver [ADR-010](docs/adr/010-decisao-expansao-healer.md)).

## 9. CI (GitHub Actions)

```mermaid
flowchart TB
    PR["Pull request"] --> PAD["padroes.yml<br/>typecheck + verificar"]
    PR --> HEAL["healer-pr-gate.yml<br/>diff rotulado, leitura"]
    MAN["workflow_dispatch"] --> E2E["e2e.yml"]
    E2E --> SELECT{"Automóvel selecionado?"}
    SELECT -- sim --> AUTO["Teste da demonstração<br/>Tricentis"]
    SELECT -- não --> SKIP["Nenhum E2E"]
    AUTO --> REPORT["HTML · Allure · traces"]
    AUTO --> EVENTS["self-healing-events<br/>validar no run"]
    AUTO -. "opcional" .-> WORD["Evidência Word"]
```

`.github/workflows/padroes.yml`: `typecheck` + `verificar` em todo PR (segundos, sem acessar o sistema).
`.github/workflows/healer-pr-gate.yml`: verifica o diff de PRs marcados com `healer:<operacao>`, sem depender
de artifacts E2E. O check `Healer PR gate / Healer PR diff gate` não é obrigatório até que a proteção da
branch seja configurada.

`.github/workflows/e2e.yml` só tem `workflow_dispatch` e a opção Automóvel; não há execução E2E em PR ou
agendada, nem execução atual dos produtos de seguros nesse workflow. O job de validação agrega os eventos
do run atual; não mantém histórico entre execuções. Os artifacts de eventos e relatórios são retidos por
14 dias; a evidência Word opcional, por 90 dias.

O workflow E2E usa a URL pública da demonstração Tricentis e não está configurado com credenciais de uma
seguradora. A execução dos specs de seguros requer um ambiente de homologação autorizado e configuração
local/CI apropriada; não aponte esses testes para produção.

⚠️ Homologação na rede interna? Use um *self-hosted runner* (`runs-on: self-hosted`).

## 10. Ajustes obrigatórios antes da primeira execução

Seletores, URLs e endpoints são **modelos**. Ajuste ao sistema real:
- rótulos e `data-testid` nas `pages/`;
- URLs (`/login`, `/cotacao/nova`, `/apolices/consulta`) e padrão da URL logada em `LoginPage.validarLogado`;
- endpoints e payloads em `api/SegurosApi.ts` (Swagger do time);
- planos e limites em `data/produtos/planos.ts`;
- números de cartão de teste do seu gateway em `data/pagamento/cartoes.ts`;
- regras em `docs/regras-negocio/` (os valores atuais são exemplos).

## 11. Adicionar um produto novo (ex.: Residencial)

1. `pages/produtos/residencial/` com as telas exclusivas.
2. `flows/produtos/residencial/ResidencialStrategy.ts` (+ export em `flows/produtos/index.ts`).
3. Planos e regras em `data/produtos/planos.ts`; código em `CodigoProduto` (`data/types.ts`).
4. `docs/regras-negocio/residencial/` e `tests/residencial/`.
5. `'residencial'` na lista de produtos do `playwright.config.ts` e do `e2e.yml`.

## Pendência de segurança de dependência

- **Dependência:** `@faker-js/faker` 9.9.0, dependência de desenvolvimento (`package.json` permite `^9.0.0`).
- **Advisory:** [GHSA-qxc2-j82w-r537](https://github.com/advisories/GHSA-qxc2-j82w-r537), severidade alta, CVSS 7.8; versões afetadas `<=10.4.0`.
- **Correção indicada pelo `npm audit`:** atualizar para 10.6.0. É uma atualização major, portanto precisa de avaliação de compatibilidade e execução dos testes antes de ser aplicada.
- **Ação futura:** revisar as mudanças de 9.x para 10.x, atualizar a dependência e o lockfile, e rodar `npm audit`, `npm run typecheck`, `npm run verificar` e os testes que usam Faker.

Não aplicar `npm audit fix --force` sem essa avaliação; a atualização não foi feita nesta tarefa.

## Licença

Este projeto é distribuído sob a licença MIT. Consulte o arquivo [LICENSE](LICENSE).
