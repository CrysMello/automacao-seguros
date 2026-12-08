---
name: converter-gravacao
description: Converte código gravado pelo Playwright codegen (npm run gravar ou "Record new" do VS Code) em automação na arquitetura do projeto - page, flow e spec com tags e rastreio. Use quando o usuário abrir ou colar um código gravado de uma tela de seguros.
---

# Converter gravação do codegen

## Entrada
- Código gravado (arquivo aberto, normalmente em `gravacoes/`, ou colado no chat).
- **Produto** (`itens-pessoais` | `protecao-pessoal` | `consorcio` | `automovel`) e **operação**
  (`cotacao` | `emissao` | `consulta` | `endosso/<tipo>` | `cancelamento`).
  Se não estiverem claros, PERGUNTE antes de começar.
- Opcional: os CAs que a gravação cobre (ex.: CA01, CA03).

## Passos
1. Leia `.github/copilot-instructions.md` e o arquivo de regras
   `docs/regras-negocio/<produto>/<operacao>.md`. Se não existir, use antes a skill `criar-regras-negocio`.
2. Separe a gravação em três partes:
   - SELETORES e AÇÕES de cada tela;
   - SEQUÊNCIA de telas;
   - VALIDAÇÕES (os `expect` gravados).
3. **Pages**: para cada tela, procure a page existente em `pages/common/` ou `pages/produtos/<produto>/`
   e acrescente métodos nela. Só crie page nova se a tela não existir
   (siga `.github/instructions/pages.instructions.md`). Reaproveite os seletores gravados, priorizando
   `getByRole` > `getByLabel` > `getByTestId`.
4. **Flow**: encaixe a sequência no flow da operação em `flows/`. Reaproveite métodos; não duplique jornada.
   O que for exclusivo do produto vai na Strategy em `flows/produtos/<produto>/`.
   Para `automovel`, mantenha o fluxo Tricentis isolado em `flows/produtos/automovel/`, sem integração com a seguradora.
5. **Spec**: escreva os testes em `tests/<produto>/<operacao>.spec.ts`
   (endosso: `tests/<produto>/endosso/<tipo>.spec.ts`), seguindo `.github/instructions/specs.instructions.md`:
   - `test`/`expect` de `fixtures/test`;
   - `describe` com `@<produto>` e `@<operacao>` (endosso: também `@endosso-<tipo>`);
   - cada `test` com `@smoke` ou `@regressao` E `@positivo` ou `@negativo`;
   - `annotation: rastreio('RNxx', 'CAxx')`;
   - nome `CTxx - <verbo> <cenário>`, continuando a numeração do arquivo.
6. **Massa**: troque TODO valor fixo gravado (CPF, CNPJ, nome, e-mail, valor, cartão, agência, conta)
   por `data/factories`, `REGRAS`/`PLANOS` ou `data/pagamento`.
   Exceção: valor propositalmente inválido em cenário `@negativo`.
7. Rode `npm run typecheck` e corrija.
8. Rode `npm run verificar` e corrija TODOS os erros apontados. Repita até zerar os erros.
9. Rode `npx playwright test <spec> --list` e confira nomes e tags.
10. Atualize a coluna "Automatizado" no arquivo de regras (✅ CTxx).
11. Apague o arquivo de gravação de `gravacoes/`.

## Não faça
- Deixar `page.click`, `page.fill`, `page.getBy*` ou `page.goto` dentro do spec.
- Copiar login, usuário ou senha gravados (o projeto usa sessão salva). Se a gravação tiver senha, avise o usuário.
- Inventar resultado esperado: use o CA ou pergunte.
- Usar `waitForTimeout` ou `networkidle`.

## Saída
Resumo com: arquivos criados/alterados, métodos novos em pages/flows, testes criados (CT + tags + RN/CA),
resultado do `npm run verificar` e pendências (ex.: seletor a confirmar).
