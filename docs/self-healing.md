# Self-healing de seletores

## Estado do projeto para o piloto

O runtime deterministico de self-healing fica congelado durante o piloto. Nao ativar chamadas nas Pages nem alterar a politica de runtime como parte desta etapa. Embora o contexto seja propagado pelas fixtures e flows, as Pages nao chamam o helper de self-healing.

O agente customizado `playwright-test-healer`, em `.github/agents/playwright-test-healer.agent.md`, pode ser acionado manualmente no VS Code para investigar uma falha e propor uma correcao permanente em `pages/`. Ele nao e acionado automaticamente pelo CI, nao publica comentarios em PR e nao cria PRs. O piloto supervisionado ainda precisa ser executado e validado; a existencia do agente nao significa que o piloto ja ocorreu.

### Resultado da verificacao do agente

- Playwright instalado: `1.65.2`; o manifesto declara `^1.48.0` e o lockfile fixa `1.65.2`. Nenhuma dependencia foi atualizada.
- `npx playwright init-agents --loop=vscode` existe e foi testado numa worktree descartavel. O comando gerou os agentes planner/generator/healer e configuracoes auxiliares, mas tambem substituiu `tests/seed.spec.ts`, removeu as regras locais dos agentes e gerou instrucoes permissivas para alterar specs/expectativas e usar `test.fixme()`. Esses arquivos gerados nao foram incorporados.
- O VS Code instalado e `1.150.0`, acima do requisito documentado pelo Playwright para a experiencia de agentes no VS Code (`1.105`).
- `.vscode/mcp.json` ja configura o servidor `playwright-test`; o agente existente recebeu uma lista explicita e limitada de ferramentas para leitura/pesquisa, edicao, depuracao e execucao de testes.
- O front matter segue os campos documentados para agentes customizados do VS Code. A configuracao preserva as instrucoes de negocio do projeto; a disponibilidade visual do agente no seletor do VS Code deve ser confirmada pela equipe ao usar o workspace.

### Permissao separada do agente

A politica canonica define `healer.permissao` independentemente do `modo` do runtime. Ela orienta o agente customizado, mas nao e uma barreira tecnica contra edicoes locais. O gate de diff em PR valida o patch rotulado; a protecao da branch que tornaria o check obrigatorio ainda precisa ser configurada. `permitida` autoriza somente propor um patch para revisao humana, sem criar ou mesclar PR.

| Operacao | Permissao do Healer | Limite |
|---|---|---|
| Cotacao | `diagnostica` | Analise e recomendacao, sem editar codigo. |
| Consulta | `permitida` | Pode propor patch em `pages/`, sujeito a revisao humana. |
| Endosso | `diagnostica` | Analise e recomendacao, sem editar codigo. |
| Emissao | `desabilitada` | Nao propor patch. Pagamento herda esta permissao. |
| Cancelamento | `desabilitada` | Nao propor patch. |

### Gate de diff dos PRs do Healer

O workflow `.github/workflows/healer-pr-gate.yml` executa em todo evento de PR e nao depende de artifacts E2E. Usa `pull_request_target` com permissoes somente de leitura, faz checkout da base confiavel e trata o diff do PR como dados; nao executa codigo do PR. PRs marcados com `healer:<operacao>` sao comparados com a base usando o diff Git com deteccao de renomeacao. O script valida a politica canonica, permite somente modificacoes em Pages TypeScript existentes, avalia os caminhos antigo e novo e bloqueia Pages sem mapeamento ou compartilhadas com qualquer operacao sem permissao `permitida`.

O mapeamento confiavel esta em `.github/healer-page-operations.json`, lido da base do PR; atualmente apenas `pages/common/ConsultaApolicePage.ts` esta mapeada para `consulta`. O label `healer:consulta` identifica a operacao no evento do GitHub. Branches com prefixo `healer/` sem esse label falham; o nome da branch nunca e a unica prova de autorizacao. Use o template `.github/PULL_REQUEST_TEMPLATE/healer.md`.

O check estavel e `Healer PR gate / Healer PR diff gate`. O gate nao aprova merge nem substitui revisao humana. A branch padrao `main` ainda nao tem protecao configurada e nao existe CODEOWNERS; exigir o check, revisao humana e definir os responsaveis precisa ser configurado no GitHub por um administrador. O label `healer:consulta` tambem precisa ser criado no repositorio. Essas configuracoes externas nao sao feitas pelo commit local.

### Revalidacao de correcao permanente

O Playwright aceita uma nova tentativa no CI (`retries: 1`), portanto o comando final de revalidacao deve usar `npm run test:healer-revalidate -- --project=<produto> --grep "<test title>"`, que passa `--retries=0` e exige que a primeira tentativa passe. O agente `playwright-test/test_run` nao expoe uma opcao para configurar retries; seu resultado sozinho nao prova sucesso na primeira tentativa.

Registre separadamente o retry observado no relatorio do Playwright e o numero de iteracoes do Healer. Uma iteracao e uma proposta de patch seguida de revalidacao. O limite de tres iteracoes e um limite operacional manual, nao uma garantia automatizada. Se nao houver locator seguro, a aplicacao divergir do criterio ou as tres iteracoes falharem, interrompa e encaminhe para analise humana.

O protocolo esta preparado, mas a evidencia da Fase 3 ainda esta pendente; ate a reexecucao do teste afetado em homologacao, nao se pode afirmar que a correcao passou na primeira tentativa.

### Responsabilidades, evidencias e aprovacao

- **Healer:** analisa a falha e pode propor um patch somente para operacao `permitida`; nao cria nem mescla PR.
- **QA:** confirma o erro original, sanitiza a evidencia, verifica equivalencia do locator e executa a revalidacao em homologacao sem retries. Registra separadamente o retry do Playwright e o numero de iteracoes do Healer.
- **Revisor humano:** verifica escopo, regra de negocio, Page Object, evidencia e resultado da primeira tentativa; aprova ou solicita ajustes. O merge automatico nao e permitido pelo fluxo.
- **CI:** `padroes.yml` valida tipos e convencoes em PR; `healer-pr-gate.yml` valida o diff rotulado; o job de eventos do workflow E2E valida apenas eventos do run atual. Sao verificacoes separadas.

O workflow E2E atual executa manualmente apenas o projeto Automovel da demonstracao Tricentis; nao ha execucao de E2E de seguros em PR ou agendada. Quando executado, `self-healing-events-<projeto>` e `relatorio-<projeto>` (incluindo traces e resultados) ficam retidos por 14 dias; `evidencias-word-<projeto>` e opcional e fica retido por 90 dias. Os artifacts sao acessiveis a usuarios que podem visualizar a execucao e seus artifacts no repositorio. Antes de compartilhar traces, screenshots ou documentos Word, QA e revisores devem verificar dados pessoais e manter apenas evidencias sanitizadas no PR. Saidas locais em `test-results/`, `allure-results/` e `evidencias/` nao devem ser commitadas.

**Aprovacao de equipe pendente:** o limite tecnico e o processo estao documentados, mas a branch `main` ainda nao exige o check do Healer nem revisao humana; tambem nao ha CODEOWNERS. A configuracao da protecao da branch, a criacao do label `healer:consulta` e a aprovacao dos responsaveis precisam ser concluidas por um administrador no GitHub.

### Decisao sobre expansao e caminho B

A decisao formal esta registrada em [ADR-010](adr/010-decisao-expansao-healer.md): **manter o handoff manual (caminho A)** e **nao aprovar o caminho B** (Copilot coding agent na nuvem) nem infraestrutura `self-hosted` neste momento. As permissoes em `docs/governanca/operacoes-criticas.yaml`, o mapeamento `.github/healer-page-operations.json` e a proibicao de criacao ou merge automatico de PRs pelo Healer permanecem inalterados.

Qualquer expansao de operacoes ou mudanca para `self-hosted` / caminho B depende da conclusao do piloto em `consulta` (com revalidacao sem retries), aprovacao de acesso a homologacao, autenticacao, VPN/allowlist, credenciais, dados pessoais e evidencias, conclusao das configuracoes externas no GitHub e nova aprovacao explicita da equipe.

## Pergunta inicial: "O self-healing vai utilizar tokens?"

**O self-healing atualmente implementado nao chama um modelo de IA e, portanto, nao consome tokens de IA.** Ela usa verificacoes deterministicas do Playwright para testar locators que ja foram declarados no codigo. Essas verificacoes nao fazem uma chamada ao Copilot, OpenAI ou outro provedor de modelos.

Isso e diferente de usar o Copilot como assistente durante o desenvolvimento. Ter o Copilot Chat no VS Code nao significa que um teste Playwright possa chama-lo durante a execucao.

## O que o runtime faz quando invocado explicitamente

O runtime em `utils/self-healing.ts` espera o locator original ficar visivel. Se houver timeout, confirma que o locator original nao encontrou elementos e aplica a politica da operacao:

| Modo | Comportamento |
|---|---|
| `desabilitada` | Nao procura alternativas e propaga a falha. |
| `diagnostica` | Registra uma sugestao estatica, mas nao consulta nem executa o locator candidato. |
| `permitida` | Avalia apenas candidatos declarados no codigo. So usa um candidato quando ha exatamente um resultado seguro, visivel e habilitado. |

A politica atual esta em `docs/governanca/operacoes-criticas.yaml`:

| Operacao | Modo atual |
|---|---|
| Consulta | `permitida` |
| Cotacao | `diagnostica` |
| Endosso | `diagnostica` |
| Emissao | `desabilitada` |
| Cancelamento | `desabilitada` |

Quando ocorre uma tentativa, o self-healing registra um evento JSON anexado ao resultado do teste. Os reporters podem agregar os eventos para relatorios. Esse registro tambem nao usa tokens de IA.

### Limite importante: nao descobre um seletor desconhecido

Para o self-healing deterministico testar um candidato, esse candidato precisa ter sido escrito previamente no Page Object. Portanto, se um seletor mudar para algo que ninguem cadastrou, a implementacao atual nao consegue inventar ou descobrir a alternativa. Ela tambem nao usa uma heuristica geral para comparar elementos do DOM por semelhanca.

O runtime e os contextos de self-healing estao preparados no projeto, mas, na verificacao do codigo em 2026-12-17, as Pages e Flows nao chamam `executarComSelfHealing`. As acoes existentes continuam usando locators do Playwright diretamente. Assim, hoje o self-healing nao intercepta automaticamente a falha dos seletores dessas paginas.

## Se o botao mudar de lugar

Playwright localiza elementos pelo locator, nao pela posicao em pixels. Se o botao apenas mudar de lugar na tela e continuar com o mesmo papel/nome acessivel, label ou `data-testid`, o locator tende a continuar funcionando. O Playwright tambem faz scroll do elemento para a area visivel antes de interagir.

Pode haver falha se a mudanca de layout deixar o botao oculto, desabilitado, coberto por outro elemento ou fora do contexto esperado pelo teste. Se tambem mudarem o nome acessivel ou o atributo usado pelo locator, o teste pode deixar de encontra-lo. Por isso, locators semanticos e atributos estaveis sao preferiveis a coordenadas e seletores baseados em layout.

Uma mudanca de posicao, por si so, nao exige self-healing. O self-healing seria relevante se o elemento deixasse de corresponder ao locator usado pelo teste.

## Usar o Copilot para sugerir um locator

Em principio, um modelo do Copilot pode analisar o contexto de uma falha e **sugerir** um locator novo. Isso exige uma integracao programatica: o teste precisaria coletar contexto, chamar o modelo e receber uma resposta. O Copilot Chat instalado no VS Code nao e chamado automaticamente pelo Playwright.

Na documentacao consultada para esta conversa, a opcao de SDK para Node.js/TypeScript e o [Microsoft Copilot SDK](https://github.com/microsoft/copilot-sdk), publicado como `@microsoft/copilot-sdk`. Ele oferece acesso programatico ao runtime de agente do Copilot. O uso padrao requer uma assinatura Copilot, exceto quando configurado com uma chave propria de um provedor compativel (BYOK). A autenticacao, disponibilidade para a conta e regras de uso dependem do plano e da configuracao.

Uma chamada a um modelo **consome uso de IA**. A documentacao de [modelos e precos do Copilot](https://docs.github.com/en/copilot/reference/copilot-billing/models-and-pricing) descreve o uso em tokens e creditos de IA. O impacto depende do modelo e da quantidade de contexto enviado e de resposta gerada. A cota e cobranca aplicaveis devem ser confirmadas no plano da conta ou com o administrador da organizacao.

O SDK nao esta instalado nem configurado neste projeto. O self-healing atual nao chama o SDK nem qualquer outro modelo.

### Fluxo proposto, ainda nao implementado

1. O teste detecta que o locator original falhou.
2. O codigo coleta somente o contexto minimo necessario: intencao da acao (por exemplo, "botao Buscar") e uma representacao acessivel e sanitizada da pagina.
3. O modelo sugere um locator, sem executar a acao.
4. O Playwright valida localmente que a sugestao identifica exatamente um elemento visivel e habilitado.
5. Se o resultado for ambiguo, invalido ou inseguro, o teste falha sem clicar. A sugestao e o contexto permitido ficam registrados para revisao.
6. Um desenvolvedor valida e incorpora permanentemente o locator corrigido no Page Object; o teste deve passar sem depender do self-healing por IA.

Esse fluxo e uma proposta de desenho, nao uma funcionalidade existente. Nao se recomenda deixar um modelo clicar automaticamente em qualquer elemento que considere parecido, especialmente em operacoes que possam emitir, alterar ou cancelar uma apolice.

## Privacidade e protecoes necessarias

Paginas de seguros podem conter dados pessoais, de pagamento e de apolices. Antes de integrar qualquer modelo:

- Nao enviar CPF, CNPJ, dados de cartao, conta, credenciais, cookies, tokens de sessao ou dados reais de clientes.
- Preferir acessibilidade e metadados minimos a enviar o DOM completo ou capturas de tela.
- Sanitizar o contexto antes de qualquer chamada externa e limitar tamanho, dados e ferramentas disponiveis ao modelo.
- Manter a decisao de executar a acao sob validacoes deterministicas do Playwright.
- Falhar de forma segura quando a sugestao nao for unica ou nao puder ser validada.
- Respeitar a politica por operacao. Emissao e cancelamento estao desabilitados na politica atual; qualquer mudanca deve ser aprovada e refletida na governanca.
- Registrar a sugestao e a decisao sem guardar dados sensiveis.

## Como verificar disponibilidade do Copilot SDK

1. Consultar o plano Copilot da conta GitHub e, se for uma conta de organizacao, confirmar com o administrador se SDK e uso de modelos estao permitidos.
2. Consultar as [regras de uso e cobranca](https://docs.github.com/en/copilot/reference/copilot-billing/models-and-pricing) e os creditos disponiveis.
3. Seguir o [README do SDK para Node.js/TypeScript](https://github.com/microsoft/copilot-sdk/tree/main/nodejs) e a documentacao de autenticacao do projeto oficial.
4. Fazer um prototipo isolado com contexto sintetico e limite de uso antes de integrar a chamada aos testes E2E. Mesmo um teste de chamada pode consumir uso de IA.

## Resumo

- **Runtime:** quando invocado explicitamente, nao usa IA nem tokens de modelos; verifica somente candidatos estaticos declarados e registra eventos.
- **Jornadas atuais:** as Pages nao invocam o runtime, portanto os E2E de seguros nao fazem autocorrecao automatica nem geram eventos de runtime.
- **Limitacao:** nao descobre automaticamente um seletor novo que nao tenha sido declarado.
- **Integracao possivel:** usar o Microsoft Copilot SDK para pedir sugestoes quando um locator falhar; chamadas ao modelo consomem uso/créditos conforme o plano.
- **Recomendacao:** comecar em modo de sugestao e revisao humana, sanitizar os dados enviados e nunca executar uma sugestao ambigua ou uma acao critica sem validacao.
