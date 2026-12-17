# Arquitetura da automação de seguros

> [Ir direto ao desenho da arquitetura](#3-camadas)

## 1. Objetivo e escopo

Este documento descreve a arquitetura-alvo da automação de testes E2E e de API dos produtos de seguros.
A tabela descreve o escopo por produto; o status e a rastreabilidade de cada critério ficam nos arquivos
de regras de negócio.

| Produto | Operações planejadas |
|---|---|
| Itens Pessoais | Cotação, Emissão, Consulta, Endosso (dados cadastrais), Cancelamento |
| Proteção Pessoal | Cotação, Emissão, Consulta, Endosso (dados cadastrais), Cancelamento |
| Consórcio | Cotação, Emissão, Consulta, Endosso (dados cadastrais, beneficiário), Cancelamento |
| Automóvel (demonstração Tricentis) | Preencher veículo, segurado, produto e envio; selecionar preço e submeter a cotação |

**Importante:** diretórios, arquivos ou specs de estrutura não comprovam que um fluxo esteja
implementado e validado contra a aplicação. `npm run verificar` checa padrões e rastreabilidade do
código, mas não executa os testes E2E nem confirma que os fluxos funcionam no sistema. Marque uma
operação como automatizada somente após implementar e executar seus cenários no ambiente de
homologação, com resultado registrado.

**Fora do escopo:** testes de carga/performance, testes de segurança, ambiente de produção.

## 2. Stack

| Item | Escolha |
|---|---|
| Framework | Playwright Test (TypeScript) |
| Runtime | Node.js 20+ |
| Massa | @faker-js/faker (pt_BR) + geradores de CPF/CNPJ válidos |
| Relatórios | HTML do Playwright + Allure |
| CI | GitHub Actions |
| IA | GitHub Copilot (instruções, skills e agentes do Playwright) |

## 3. Camadas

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
    APP(["Sistema de seguros<br/>homologação"])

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

    JSON["reporters/self-healing-json.ts<br/>agregado por projeto"]
    WORD["reporters/evidencia-word.ts<br/>evidência por teste, opcional"]
    ART["Artifacts self-healing-events-&lt;projeto&gt;"]
    GATE["Job validar-self-healing<br/>schema · política · reincidência"]
    EVENT --> JSON
    EVENT -. "EVIDENCIAS=word" .-> WORD
    JSON --> ART --> GATE
```

**Estado atual:** o ramo de self-healing no desenho representa o protótipo, não uma integração ativa nas Pages.
As Pages não chamam o helper e não há candidatos alternativos cadastrados; os testes de seguros não fazem
autocorreção automática. O runtime permanece congelado durante o piloto supervisionado.

Se invocado explicitamente, o runtime não muda a regra de negócio: após timeout de visibilidade e confirmação
de zero elementos no locator original, aplica o modo da política por operação. `desabilitada` não consulta
candidatos; `diagnostica` registra a descrição estática de uma sugestão sem consultar ou executar seu locator;
`permitida` avalia candidatos declarados e só executa um candidato único, visível e habilitado. Na política
atual, somente consulta é `permitida`.

Quando houver um evento, ele é anexado ao resultado do teste. Os reporters podem apresentá-lo em agregado
JSON por projeto e, opcionalmente, na evidência Word. O validador de eventos verifica schema, política vigente
e reincidência dentro do run, sem histórico entre execuções. Como as Pages atuais não invocam o runtime, os
testes de seguros não produzem eventos de runtime neste momento.

Apoio: `api/` (pré-condições e regras via backend), `data/` (massa), `config/` (ambiente e credenciais), `utils/`.

### Responsabilidade de cada camada

| Camada | Pode | Não pode |
|---|---|---|
| Spec | Chamar flows/api, montar massa, fazer `expect` | Usar seletores ou `page.click` direto |
| Flow | Encadear pages, criar `test.step` | Fazer `expect` de regra de negócio |
| Strategy | Preencher as telas exclusivas do produto | Conter a jornada comum |
| Page | Seletores e ações de UMA tela | Conhecer outras telas ou regras de negócio |

O projeto `automovel` é uma exceção isolada para o site público de demonstração Tricentis: não usa a API,
autenticação ou Strategies dos produtos de seguros. O fluxo usa dados sintéticos, gera uma senha aleatória
apenas em memória e clica em `Send`; traces ficam desativados nesse spec para não registrar esse valor.

## 4. Estrutura de pastas

**Testes organizados por produto; código organizado por responsabilidade.** A tabela descreve a
responsabilidade prevista de cada caminho. A existência de um caminho ou arquivo não significa que
seu fluxo esteja implementado e validado.

| Caminho | Responsabilidade |
|---|---|
| `tests/<produto>/<operacao>.spec.ts` | Cenários de UI por produto e operação; contém preparação, chamada de flow e `expect`. |
| `tests/<produto>/endosso/<tipo>.spec.ts` | Cenários de endosso específicos, como dados cadastrais ou beneficiário. |
| `tests/api/` | Testes de cálculo e regras que podem ser validadas diretamente pela API. |
| `tests/login/` | Cenários de autenticação pela interface. |
| `docs/regras-negocio/<produto>/` | Regras de negócio e critérios de aceite que orientam os cenários. |
| `fixtures/test.ts` | Fixtures compartilhadas para flows, massa, API e contexto de self-healing. |
| `flows/<Operacao>Flow.ts` | Sequência de telas compartilhada entre produtos. |
| `flows/produtos/<produto>/` | Strategy com etapas exclusivas de cada produto. |
| `pages/common/` | Page Objects de telas compartilhadas. |
| `pages/produtos/<produto>/` | Page Objects de telas exclusivas de um produto. |
| `components/` | Widgets reutilizados por mais de uma tela. |
| `api/SegurosApi.ts` | Pré-condições e chamadas de negócio via API, incluindo emissão de apólice para outros fluxos. |
| `data/` | Factories, dados de pagamento, planos e regras usadas pelos testes. |
| `config/` | Configuração de ambiente, perfis e sessão de teste. |
| `utils/` | Utilitários compartilhados, como rastreabilidade, evidência e self-healing. |
| `reporters/` | Agregação de eventos e geração de relatórios de execução. |
| `scripts/` | Verificação de padrões, governança e agregados de self-healing. |
| `docs/governanca/` e `schema/` | Política canônica e contratos dos eventos de self-healing. |
| `.github/` | Workflows, instruções, skills e agentes do Copilot. |
| `test-results/`, `allure-results/` e `evidencias/` | Saídas geradas durante a execução; não representam código-fonte dos testes. |

## 5. Estratégia de testes (pirâmide)

| Nível | O que cobre | Onde |
|---|---|---|
| API | Cálculo de prêmio, regras de aceitação, valor-limite (muitas combinações) | `tests/api/` |
| UI | Jornadas críticas de cada produto/operação, bordas principais | `tests/<produto>/` |

- `@smoke`: o mínimo que, se falhar, impede a entrega.
- `@regressao`: os demais cenários.

As tags classificam os testes, mas a execução E2E atual não roda em PR nem por agendamento; veja o estado
do workflow na seção 8.

## 6. Autenticação

- `tests/auth.setup.ts` faz login uma vez por perfil e salva a sessão em `.auth/`.
- Os projetos de produto dependem do `setup` e começam logados (`storageState`).
- Login pela interface é testado só em `tests/login/`.
- Credenciais: `.env.<ambiente>` local; secrets do GitHub (Environments) somente quando houver workflow de
  seguros no CI. O workflow E2E atual da demonstração Tricentis não usa credenciais da seguradora.

## 7. Massa de dados

| Tipo | Exemplo | Onde |
|---|---|---|
| Gerada a cada teste | Segurado, empresa, item, beneficiário | `data/factories/` |
| Fixa e não sensível | Cartões de teste do gateway, planos, regras | `data/pagamento/`, `data/produtos/` |
| Sensível / por ambiente | Credenciais, conta de débito | `.env` + secrets |

Pré-condições (apólice existente) são criadas via API: `api.emitirApolice()`.
Somente dados sintéticos (LGPD).

## 8. Execução e CI

```mermaid
flowchart TB
    PR["Pull request"] --> PAD["padroes.yml<br/>typecheck + verificar"]
    PR --> HEAL["healer-pr-gate.yml<br/>diff rotulado"]
    MAN["workflow_dispatch"] --> E2E["e2e.yml"]
    E2E --> SELECT{"Automóvel selecionado?"}
    SELECT -- sim --> AUTO["Teste da demonstração<br/>Tricentis"]
    SELECT -- não --> SKIP["Nenhum E2E"]
    AUTO --> REPORT["HTML · Allure · traces"]
    AUTO --> EVENTS["self-healing-events<br/>validar no run"]
    AUTO -. "opcional" .-> WORD["Evidência Word"]
```

- Local: `npx playwright test --project=<produto> --grep @<operacao>`
- CI: `.github/workflows/e2e.yml`
  - Acionamento atual: somente `workflow_dispatch`, com opção Automóvel.
  - Não executa E2E de seguros em PR nem em agendamento.
  - Publica artifacts do projeto selecionado; o agregado de runtime, quando presente, é validado no mesmo run.
- O workflow `.github/workflows/healer-pr-gate.yml` valida diffs classificados por label e não depende dos
  artifacts E2E. A branch padrão ainda não exige esse check nem revisão humana.
- `relatorio-<projeto>` e `self-healing-events-<projeto>` são retidos por 14 dias; `evidencias-word-<projeto>`
  opcional, por 90 dias. Os artifacts são acessíveis a pessoas com permissão para visualizar a execução e
  seus artifacts no GitHub. Revisores devem verificar traces, screenshots e documentos quanto a dados pessoais
  antes de compartilhar; usar apenas evidências sanitizadas fora do run.

## 9. Uso com GitHub Copilot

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

Ver [padroes.md](padroes.md) e os arquivos em `.github/`:
- `copilot-instructions.md`: regras sempre ativas.
- `instructions/*.instructions.md`: regras por tipo de arquivo.
- `skills/`: tarefas guiadas (criar regras, criar spec, criar page, converter gravação, analisar falha e governar self-healing).
- `agents/`: agentes do Playwright (planner, generator, healer), adaptados a esta arquitetura.

## 10. Verificação automática

`npm run verificar` (`scripts/verificar-padroes.ts`) confere as regras de `docs/padroes.md` e a cobertura de CAs.
Roda nas skills do Copilot, antes do PR e no CI (`padroes.yml`). Ver ADR-008.

## 11. Evidências

| Evidência | Quando |
|---|---|
| Relatório HTML (passos, tags, RN/CA) | Sempre |
| Print, vídeo e trace | Só nas falhas |
| Word por teste (cabeçalho + print por passo) | Sob demanda: `EVIDENCIAS=word` (ADR-009) |

Os flows usam `passo()` de `utils/evidencia.ts` (e não `test.step`) para que cada etapa gere print no modo evidência.

## 12. Decisões

Ver [adr/](adr/).
