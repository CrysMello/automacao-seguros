# Consulta - Itens Pessoais

> Spec: `tests/itens-pessoais/consulta.spec.ts`

## Regras de negócio
- **RN01** - A apólice pode ser consultada pelo número ou pelo CPF do segurado.
- **RN02** - Documento sem apólices exibe "nenhum resultado".

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Busca pelo número | Detalhe com número, produto e status ativa | positivo | ✅ CT01 |
| CA02 | RN01 | Busca pelo CPF | Lista contém a apólice | positivo | ✅ CT02 |
| CA03 | RN02 | CPF sem apólices | Nenhum resultado | negativo | ✅ CT03 |
