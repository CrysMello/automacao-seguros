# Emissão - Saúde

> Spec: `tests/consorcio/emissao.spec.ts`

## Regras de negócio
- **RN01** - Cotação aceita + proposta (dados pessoais + declaração de saúde) + pagamento geram a apólice.
- **RN02** - Aceita boleto e cartão de crédito.
- **RN03** - Declaração com doença preexistente envia a proposta para análise (não emite na hora).

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Cada plano, DPS sem restrições, boleto | Apólice emitida | positivo | ✅ CT01 |
| CA02 | RN02 | Cartão aprovado | Apólice emitida | positivo | ✅ CT02 |
| CA03 | RN03 | DPS com doença preexistente | Status "Em análise" | negativo | ❌ pendente |
