# ADR-004: Pré-condições criadas via API

**Status:** Aceita

## Contexto
Consulta, endosso e cancelamento precisam de uma apólice existente. Emitir pela tela antes de cada teste deixa a suíte lenta e acopla os testes: se a emissão quebra, todos falham e o problema real fica escondido.

## Decisão
A apólice de pré-condição é criada com `api.emitirApolice()`. A tela testa só a operação do spec.

## Consequências
- Testes rápidos e independentes.
- Depende da API de emissão estar disponível em homologação.
- A emissão pela tela continua coberta em `emissao.spec.ts`.
