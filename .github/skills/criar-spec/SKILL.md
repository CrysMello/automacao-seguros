---
name: criar-spec
description: Gera ou completa um spec Playwright a partir de um arquivo de regras em docs/regras-negocio, seguindo a arquitetura do projeto (fixtures, flows, pages). Use para automatizar critérios de aceite pendentes.
---

# Criar spec a partir das regras

## Entrada
Caminho do arquivo de regras, ex.: `docs/regras-negocio/consorcio/endosso/beneficiario.md`.

## Passos
1. Leia o arquivo de regras e liste os CA com "❌ pendente".
2. Determine o spec espelho: troque `docs/regras-negocio/` por `tests/` e `.md` por `.spec.ts`.
3. Leia `.github/instructions/specs.instructions.md` e um spec existente do mesmo tipo como referência
   (ex.: `tests/itens-pessoais/cotacao.spec.ts`).
4. Verifique se os flows/fixtures necessários existem (`fixtures/test.ts`, `flows/`).
   - Se faltar um método, crie no flow da operação e a ação na page correta
     (siga `flows.instructions.md` e `pages.instructions.md`; use a skill `criar-page` se precisar de tela nova).
5. Para cada CA pendente, crie um `test`:
   - nome `CTxx - <verbo> <cenário>` (continue a numeração existente);
   - tags do describe (`@<produto>`, `@<operacao>`) e do teste (`@smoke`/`@regressao`, `@positivo`/`@negativo`);
   - `annotation: rastreio('RNxx', 'CAxx')`;
   - massa via `data/factories`; limites via `REGRAS`; pré-condição de apólice via `api.emitirApolice()`.
   - Exceção: para `automovel`, use `novoVeiculoAutomovel()` e a fixture `automovel`; não use `SegurosApi` ou autenticação da seguradora.
6. Rode `npm run typecheck` e corrija erros.
7. Rode `npm run verificar` e corrija TODOS os erros apontados (repita até zerar).
8. Rode `npx playwright test <arquivo> --list` para conferir nomes e tags.
9. Atualize a coluna "Automatizado" do arquivo de regras com `✅ CTxx` e rode `npm run verificar` de novo.

## Não faça
- Seletores no spec.
- Valores esperados inventados: use exatamente o que está no CA. Se o CA estiver ambíguo, pergunte.
