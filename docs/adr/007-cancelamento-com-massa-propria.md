# ADR-007: Cancelamento com apólice criada no próprio teste

**Status:** Aceita

## Contexto
Cancelar uma apólice é irreversível. Uma apólice fixa de homologação faria o teste funcionar uma única vez.

## Decisão
Cada teste de cancelamento emite a sua apólice via API e cancela essa.

## Consequências
- O teste pode rodar quantas vezes for preciso, inclusive em paralelo.
- Gera volume de apólices em homologação: combinar limpeza periódica com o time, se necessário.
