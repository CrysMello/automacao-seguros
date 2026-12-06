---
applyTo: "pages/**/*.ts,components/**/*.ts"
---
# Regras para pages e components (Page Object Model)

- Uma classe por tela, estendendo `BasePage`. Telas comuns em `pages/common/`, exclusivas em `pages/produtos/<produto>/`.
- Elementos como propriedades `readonly` e ações como métodos com nome de ação do usuário (`preencherSegurado`, `calcular`).
- Seletores: `getByRole` > `getByLabel` > `getByTestId`. Nunca XPath ou CSS de layout.
- Após ações que carregam dados, chame `this.aguardarCarregamento()`.
- Sem regras de negócio e sem `expect` de regra. Permitido apenas `expect` de sincronização (elemento visível) e métodos `validar...` simples da própria tela.
- Métodos que leem resultado devolvem objetos tipados (ex.: `ResultadoCotacao`), não `Locator`.
- Widgets que aparecem em várias telas vão para `components/`.
