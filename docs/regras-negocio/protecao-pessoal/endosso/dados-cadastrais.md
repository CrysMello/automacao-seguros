# Endosso de dados cadastrais - Empresarial

> Spec: `tests/protecao-pessoal/endosso/dados-cadastrais.spec.ts`

## Regras de negócio
- **RN01** - Alteração de contato (e-mail/celular) não gera cobrança adicional.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Novo e-mail do financeiro | Endosso emitido, prêmio adicional R$ 0 | positivo | ✅ CT01 |
