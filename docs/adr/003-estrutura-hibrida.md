# ADR-003: Testes por produto, código por responsabilidade

**Status:** Aceita

## Contexto
Os produtos compartilham a mesma jornada (cotação, emissão, consulta, endosso, cancelamento), mas cada um tem telas e regras exclusivas.

## Alternativas
1. Tudo por produto (`saude/pages`, `saude/flows`...): duplica telas comuns.
2. Tudo por operação (`tests/endosso/saude.spec.ts`): dificulta rodar "só Saúde".
3. **Híbrida**: testes por produto/operação; flows por operação; Strategy e pages exclusivas por produto.

## Decisão
Opção 3.

## Consequências
- Telas comuns são corrigidas em um lugar.
- Novo produto = pasta em `tests/`, uma Strategy e as pages exclusivas; as jornadas não mudam.
- O CI identifica o produto alterado pela pasta e roda só ele.
