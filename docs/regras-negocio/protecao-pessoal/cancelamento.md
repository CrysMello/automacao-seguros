# Cancelamento - Empresarial

> Spec: `tests/protecao-pessoal/cancelamento.spec.ts`

## Regras de negócio
- **RN01** - Apólice ativa pode ser cancelada a pedido; restituição nunca maior que o prêmio.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Cancelar a pedido | Status "Cancelada", restituição ≤ prêmio | positivo | ✅ CT01 |
