# ADR-010: Decisão sobre expansão do Healer e uso do caminho B

**Status:** Aceita (provisória — reavaliar após o piloto em homologação e aprovações de segurança)

## Contexto

O fluxo supervisionado do agente `playwright-test-healer` (caminho A) está preparado no repositório, com:

- runtime determinístico de self-healing congelado (nenhuma Page Object chama `executarComSelfHealing`);
- permissões do agente separadas do runtime em `docs/governanca/operacoes-criticas.yaml` (`consulta: permitida`, `cotacao` e `endosso: diagnostica`, `emissao` e `cancelamento: desabilitada`, com pagamento herdando emissão);
- escopo confiável em `.github/healer-page-operations.json` restrito a `pages/common/ConsultaApolicePage.ts` → `consulta`;
- gate de diff em `.github/workflows/healer-pr-gate.yml` e revalidação sem retries via `npm run test:healer-revalidate`.

Por outro lado, permanecem pendentes os seguintes pontos verificados no estado atual do repositório:

1. **Piloto em `consulta` (Fase 3) ainda não executado:** não há registro de falha reproduzível nem de revalidação com `--retries=0` contra homologação.
2. **E2E de seguros ausente no CI:** `.github/workflows/e2e.yml` é acionado apenas por `workflow_dispatch` e executa somente o projeto `automovel` (demonstração pública Tricentis).
3. **Infraestrutura e segurança do caminho B não avaliadas:** `.github/workflows/copilot-setup-steps.yml` prepara `ubuntu-latest` para o Copilot coding agent na nuvem, mas não há aprovação de conectividade com a homologação, autenticação, VPN/allowlist, gestão de credenciais ou proteção de dados.
4. **Governança externa no GitHub pendente:** a branch `main` ainda não exige os checks `Healer PR gate / Healer PR diff gate` e `padroes` nem revisão humana obrigatória; o label `healer:consulta` e um arquivo `CODEOWNERS` com responsáveis reais ainda não estão configurados.

## Decisão

1. **Manter o handoff manual (caminho A):** o Healer é acionado manualmente no VS Code e apenas propõe patch em `pages/` para revisão humana. Não cria nem mescla PRs.
2. **Não aprovar o caminho B** (Copilot coding agent na nuvem) nem migrar a execução E2E para runners `self-hosted` neste momento.
3. **Manter inalteradas as permissões e o escopo:** não modificar `docs/governanca/operacoes-criticas.yaml` nem `.github/healer-page-operations.json`, e não autorizar criação automática de PRs.
4. **Condicionar qualquer expansão a nova aprovação formal da equipe** após o atendimento dos pré-requisitos abaixo.

## Alternativas avaliadas

| Alternativa | Decisão | Motivo |
|---|---|---|
| Caminho A — handoff manual no VS Code | **Mantida** | Menor risco enquanto piloto, segurança e controles externos não estão concluídos. |
| Runner `self-hosted` para homologação interna | **Adiada** | Exige aprovação de rede, operação, isolamento de jobs, credenciais e acesso a PRs/forks. |
| Caminho B — Copilot coding agent na nuvem | **Não aprovada** | Exige comprovar acesso seguro à homologação pela internet, autenticação, VPN/allowlist, gestão de secrets, LGPD e revisão de evidências. |

## Pré-requisitos para reavaliação

Antes de expandir operações, ampliar permissões ou adotar `self-hosted` / caminho B:

- [ ] Concluir o piloto supervisionado em `consulta` com evidência sanitizada e aprovação de revalidação via `npm run test:healer-revalidate` (`--retries=0`), registrando retries do Playwright e iterações do Healer.
- [ ] Avaliar e aprovar acesso à homologação, autenticação, VPN/allowlist e gestão de credenciais/secrets (sem expor secrets a PRs não confiáveis ou forks).
- [ ] Avaliar e aprovar proteção de dados pessoais (LGPD), sanitização, retenção e acesso às evidências e artifacts (`relatorio-<projeto>`, `self-healing-events-<projeto>`, `evidencias-word-<projeto>`).
- [ ] Concluir as configurações externas no GitHub: proteção da branch `main` com checks obrigatórios e revisão humana, criação do label `healer:consulta` e definição de `CODEOWNERS` com responsáveis reais.
- [ ] Registrar aprovação explícita da equipe antes de alterar `healer.permissao`, mapear novas Pages em `.github/healer-page-operations.json` ou habilitar abertura automática de PRs.

## Consequências

- O escopo e a superfície de risco permanecem contidos em `consulta` com revisão humana obrigatória.
- `copilot-setup-steps.yml` e a triagem automática via JSON permanecem fora do fluxo do piloto até que exista aprovação correspondente.
- Esta ADR não marca como aprovados os itens de acesso a dados, credenciais, evidências nem os resultados do piloto; eles seguem pendentes de validação fora do repositório.
