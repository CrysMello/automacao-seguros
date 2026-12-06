# Endosso de dados cadastrais - Saúde

> Spec: `tests/consorcio/endosso/dados-cadastrais.spec.ts`

## Regras de negócio
- **RN01** - Alteração de contato não gera cobrança adicional.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Novo celular | Endosso emitido, prêmio adicional R$ 0 | positivo | ✅ CT01 |
