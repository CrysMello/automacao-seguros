# Emissão - Itens Pessoais

> Spec: `tests/itens-pessoais/emissao.spec.ts`

## Regras de negócio
- **RN01** - Cotação aceita + proposta completa (dados pessoais, marca, modelo, nota fiscal) + pagamento geram a apólice.
- **RN02** - Formas de pagamento: boleto, PIX e cartão de crédito (até 12x). Cartão recusado não emite.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Cada plano, pagamento no boleto | Apólice emitida com número | positivo | ✅ CT01 |
| CA02 | RN02 | Cartão aprovado em 3x | Apólice emitida | positivo | ✅ CT02 |
| CA03 | RN02 | Cartão recusado | Mensagem de recusa, sem apólice | negativo | ✅ CT03 |
| CA04 | RN02 | Pagamento via PIX | Apólice emitida após confirmação | positivo | ❌ pendente |
