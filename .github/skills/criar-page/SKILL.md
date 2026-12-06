---
name: criar-page
description: Cria ou atualiza um Page Object (pages/common ou pages/produtos/<produto>) para uma tela do sistema de seguros, com seletores estáveis. Use quando um flow precisar de uma tela ou ação que ainda não existe.
---

# Criar ou atualizar Page Object

## Passos
1. Decida o local:
   - tela usada por mais de um produto → `pages/common/<Tela>Page.ts`;
   - tela exclusiva → `pages/produtos/<produto>/<Tela>Page.ts`.
2. Procure antes se já existe page ou método equivalente (evite duplicar).
3. Se houver acesso ao sistema (servidor MCP `playwright-test` / seed `tests/seed.spec.ts`), abra a tela e
   use o snapshot de acessibilidade para descobrir nomes, rótulos e `data-testid` reais.
   Sem acesso, use seletores por rótulo e marque `// TODO: confirmar seletor` em cada um.
4. Escreva a classe:
   - `extends BasePage`;
   - elementos `readonly` com `getByRole` > `getByLabel` > `getByTestId`;
   - métodos com nome de ação do usuário; `await this.aguardarCarregamento()` após ações que carregam dados;
   - leitura de resultado devolve objeto tipado.
5. Widgets repetidos (dropdown, datepicker, modal) → `components/`.
6. Rode `npm run typecheck` e `npm run verificar`.

## Não faça
- Regra de negócio ou `expect` de regra dentro da page.
- XPath, CSS de layout, índices (`nth`) sem necessidade.
