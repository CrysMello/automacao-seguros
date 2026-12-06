# Emissão - Empresarial

> Spec: `tests/protecao-pessoal/emissao.spec.ts`

## Regras de negócio
- **RN01** - Cotação aceita + proposta (dados pessoais do responsável, CNPJ, razão social) + pagamento geram a apólice.
- **RN02** - Aceita débito automático em conta da empresa.
- **RN03** - O CNPJ deve ser válido.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Cada plano, boleto | Apólice emitida | positivo | ✅ CT01 |
| CA02 | RN02 | Débito automático com conta de teste | Apólice emitida | positivo | ✅ CT02 |
| CA03 | RN03 | CNPJ 11.111.111/1111-11 | Mensagem "CNPJ inválido" | negativo | ✅ CT03 |
