# Cotação - Itens Pessoais

> Spec: `tests/itens-pessoais/cotacao.spec.ts`
> Fonte: <link da user story> (valores de exemplo: confirmar com o negócio)

## Regras de negócio
- **RN01** - O valor do item deve estar entre R$ 500,00 e R$ 15.000,00.
- **RN02** - O CPF do segurado deve ser válido.
- **RN03** - O prêmio é proporcional ao valor do item.
- **RN04** - A cotação pode ser salva e recebe um número.

## Critérios de aceite
| ID | Regra | Cenário | Resultado esperado | Tipo | Automatizado |
|----|-------|---------|--------------------|------|--------------|
| CA01 | RN01 | Celular de R$ 3.000 | Prêmio > 0 | positivo | ✅ CT01 |
| CA02 | RN03 | Celular de R$ 2.000 vs R$ 8.000 | Prêmio maior para R$ 8.000 | positivo | ✅ CT02 |
| CA03 | RN01 | Item de R$ 15.001 | Recusa "valor acima do permitido" | negativo | ✅ CT03 |
| CA04 | RN01 | Item de R$ 499 | Recusa "valor abaixo do permitido" | negativo | ✅ CT04 |
| CA05 | RN02 | CPF 111.111.111-11 | Mensagem "CPF inválido" | negativo | ✅ CT05 |
| CA06 | RN04 | Cotação calculada + Salvar | Número da cotação gerado | positivo | ✅ CT06 |

## Fora do escopo da automação
- Combinações completas de tabela de prêmio: cobertas em `tests/api/`.
