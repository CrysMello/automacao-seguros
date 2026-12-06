# Endosso de dados cadastrais - Itens Pessoais

> Spec: `tests/itens-pessoais/endosso/dados-cadastrais.spec.ts`

## Regras de negócio
- **RN01** - O segurado pode alterar e-mail e celular de uma apólice ativa.
- **RN02** - Alteração cadastral não gera cobrança adicional.
- **RN03** - E-mail deve ter formato válido.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01, RN02 | Novo e-mail e celular | Endosso emitido, prêmio adicional R$ 0 | positivo | ✅ CT01 |
| CA02 | RN03 | E-mail "email-invalido" | Mensagem "e-mail inválido" | negativo | ✅ CT02 |
