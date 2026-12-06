# ADR-006: Uso do GitHub Copilot e dos agentes do Playwright

**Status:** Aceita

## Contexto
A empresa usa o GitHub Copilot. Agentes podem gerar e manter testes, mas por padrão escrevem testes "crus" (seletores dentro do spec), o que quebraria a arquitetura.

## Decisão
- Regras do projeto em `.github/copilot-instructions.md` e `.github/instructions/`.
- Tarefas guiadas em `.github/skills/`.
- Agentes do Playwright (`npx playwright init-agents --loop=vscode`) com as definições ajustadas para seguir as camadas.
- Entrada dos agentes: `docs/regras-negocio/`. Seed: `tests/seed.spec.ts` (já logado).
- O healer só pode alterar seletores em `pages/`, nunca um `expect`.
- Todo código gerado passa por revisão humana em PR.

## Consequências
- Ao atualizar o Playwright, rodar `init-agents` de novo e reaplicar os ajustes (ver README).
- Os agentes nunca leem `.env` nem `.auth/`, e só apontam para homologação.
