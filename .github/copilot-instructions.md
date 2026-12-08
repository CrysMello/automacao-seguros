# Instruções do projeto: automação de seguros (Playwright + TypeScript)

Responda em português do Brasil. Este repositório automatiza testes E2E e de API dos seguros
**Itens Pessoais**, **Proteção Pessoal** e **Consórcio** (cotação, emissão, consulta, endosso, cancelamento).
Há também um fluxo isolado para a demonstração Tricentis de automóvel, sem integração com a seguradora.
Arquitetura completa: `docs/arquitetura.md`. Convenções: `docs/padroes.md`. Decisões: `docs/adr/`.

## Camadas (obrigatório respeitar)
- `tests/<produto>/<operacao>.spec.ts`: só cenários e `expect`. **Nunca** seletores, `page.click`, `page.fill` ou `page.getBy*` em spec.
- `fixtures/test.ts`: importe `test` e `expect` DAQUI (nunca de `@playwright/test`) nos specs.
- `flows/<Operacao>Flow.ts`: sequência de telas, comum a todos os produtos. Sem regra de negócio.
- `flows/produtos/<produto>/<Produto>Strategy.ts`: só o que é exclusivo do produto.
- Exceção: `automovel` usa um flow próprio isolado para o site de demonstração; não usa a `SegurosApi`.
- `pages/common/` (telas compartilhadas) e `pages/produtos/<produto>/` (telas exclusivas): seletores e ações de UMA tela.
- `components/`: widgets repetidos.
- `api/SegurosApi.ts`: pré-condições (`emitirApolice`) e regras de cálculo.
- Antes de criar page ou método novo, procure se já existe um equivalente.

## Specs
- Nome do teste: `CTxx - <verbo no presente> <cenário>`.
- `describe` com tags `@<produto>` e `@<operacao>`; cada `test` com `@smoke` ou `@regressao` E `@positivo` ou `@negativo`.
- Toda `test` tem `annotation: rastreio('RNxx', 'CAxx')` ligando ao arquivo `docs/regras-negocio/<produto>/<operacao>.md`.
- Estrutura Preparar → Executar → Validar.
- Consulta, endosso e cancelamento: crie a apólice com `api.emitirApolice()`, nunca pela tela.
- Ao automatizar um CA, atualize a coluna "Automatizado" do arquivo de regras.

## Massa de dados
- Use `data/factories` (`novoSegurado`, `novaEmpresa`, `novoItem`, `novosDadosSaude`, `novoBeneficiario`, `pagamento`).
- Cartões: `data/pagamento/cartoes.ts`. Conta de débito: `contaDebitoTeste()` (lê do .env).
- Nunca escreva CPF, CNPJ, cartão, agência ou conta literais no teste (exceto valores propositalmente inválidos para cenário negativo).
- Somente dados sintéticos (LGPD).

## Seletores (pages)
Prioridade: `getByRole` > `getByLabel` > `getByTestId`. Nunca XPath ou CSS de layout.

## Proibido
- Ler, exibir ou alterar `.env*` e `.auth/`. Nunca pedir ou escrever senhas.
- `waitForTimeout`, sleep, `networkidle`.
- `test.only`.
- Alterar um `expect` ou valor esperado para fazer o teste passar. Se o comportamento do sistema divergir da regra, reporte como possível bug.
- Apontar testes para produção.

## Comandos
- Listar sem rodar: `npx playwright test --list`
- Rodar: `npx playwright test --project=<produto> --grep @<operacao>`
- Tipos: `npm run typecheck` (rode depois de qualquer alteração)
- Padrões: `npm run verificar` (rode depois de criar/alterar specs, pages ou regras; corrija até zerar os erros)
- Gravar navegação: `npm run gravar -- <url>` (gera rascunho; converta com a skill `converter-gravacao`)
