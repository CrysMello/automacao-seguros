# Cotação - Saúde

> Spec: `tests/consorcio/cotacao.spec.ts` (bordas internas e faixas etárias em `tests/api/calculo-premio.spec.ts`)

## Regras de negócio
- **RN01** - Idade aceita: de 18 a 64 anos. O prêmio não diminui com o aumento da faixa etária.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Adulto de 25 a 55 anos | Prêmio > 0 | positivo | ✅ CT01 |
| CA02 | RN01 | 17 anos | Recusa por idade | negativo | ✅ CT02 |
| CA03 | RN01 | 65 anos | Recusa por idade | negativo | ✅ CT03 |
