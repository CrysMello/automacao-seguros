# Cancelamento - Itens Pessoais

> Spec: `tests/itens-pessoais/cancelamento.spec.ts`

## Regras de negócio
- **RN01** - Apólice ativa pode ser cancelada a pedido do segurado.
- **RN02** - A restituição é proporcional aos dias não utilizados e nunca maior que o prêmio pago.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01, RN02 | Cancelar a pedido do segurado | Status "Cancelada", restituição entre 0 e o prêmio | positivo | ✅ CT01 |
| CA02 | RN02 | Valor exato da restituição pro rata | Igual ao cálculo da tabela | positivo | ❌ pendente (validar via API) |
