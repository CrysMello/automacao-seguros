# Endosso de inclusão de beneficiário - Saúde

> Spec: `tests/consorcio/endosso/beneficiario.spec.ts`

## Regras de negócio
- **RN01** - Podem ser incluídos cônjuge, filhos e pais do titular.
- **RN02** - A inclusão gera prêmio adicional conforme a idade do beneficiário.
- **RN03** - O CPF do beneficiário deve ser válido.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01, RN02 | Inclusão de filho | Endosso emitido com prêmio adicional > 0 | positivo | ✅ CT01 |
| CA02 | RN03 | CPF do beneficiário inválido | Mensagem "CPF inválido" | negativo | ✅ CT02 |
| CA03 | RN01 | Parentesco não permitido (ex.: primo) | Opção indisponível | negativo | ❌ pendente |
