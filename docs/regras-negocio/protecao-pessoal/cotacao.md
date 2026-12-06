# Cotação - Empresarial

> Spec: `tests/protecao-pessoal/cotacao.spec.ts`

## Regras de negócio
- **RN01** - O prêmio considera ramo de atividade, faturamento e número de funcionários.
- **RN02** - Produto PME: até 49 funcionários.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Empresa PME válida | Prêmio > 0 | positivo | ✅ CT01 |
| CA02 | RN02 | 50 funcionários | Recusa por número de funcionários | negativo | ✅ CT02 |
