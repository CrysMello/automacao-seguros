# Cotação - Automóvel (Tricentis)

> Spec correspondente: `tests/automovel/cotacao.spec.ts`
> Fonte: https://sampleapp.tricentis.com/101/app.php#
> Escopo: preencher `Enter Vehicle Data` e clicar em `Next`; não preenche dados do segurado nem envia a cotação.

## Regras de negócio
- **RN01** - A aba `Enter Vehicle Data` deve permitir preencher os dados sintéticos do veículo, incluindo a marca Ford.

## Critérios de aceite
| ID | Regra | Cenário (Dado / Quando) | Resultado esperado (Então) | Tipo | Automatizado |
|----|-------|-------------------------|----------------------------|------|--------------|
| CA01 | RN01 | Dado que a aba `Enter Vehicle Data` está aberta, quando os campos são preenchidos com valores sintéticos e Ford é selecionado. | Os valores informados permanecem nos campos e a aplicação avança para `Enter Insurant Data` ao clicar em `Next`. | positivo | ✅ CT01 |

## Fora do escopo da automação
- Preencher dados do segurado ou das etapas seguintes, calcular preço ou enviar uma proposta.
