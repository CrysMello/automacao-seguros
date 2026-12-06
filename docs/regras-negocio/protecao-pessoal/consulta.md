# Consulta - Empresarial

> Spec: `tests/protecao-pessoal/consulta.spec.ts`

## Regras de negócio
- **RN01** - A apólice pode ser consultada pelo número ou pelo CNPJ.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Busca pelo número | Detalhe com número, produto Empresarial e status ativa | positivo | ✅ CT01 |
| CA02 | RN01 | Busca pelo CNPJ | Lista contém a apólice | positivo | ❌ pendente |
