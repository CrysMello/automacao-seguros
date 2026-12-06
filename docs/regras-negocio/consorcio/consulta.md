# Consulta - Saúde

> Spec: `tests/consorcio/consulta.spec.ts`

## Regras de negócio
- **RN01** - A apólice pode ser consultada pelo número e exibe o plano contratado.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Busca pelo número | Detalhe com produto Saúde e plano correto | positivo | ✅ CT01 |
