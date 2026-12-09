# Cotação - Automóvel (Tricentis)

> Spec correspondente: `tests/automovel/cotacao.spec.ts`
> Fonte: https://sampleapp.tricentis.com/101/app.php#
> Escopo: preencher `Enter Vehicle Data`, `Enter Insurant Data` e `Enter Product Data`; selecionar `Silver`, preencher os dados sintéticos de envio e clicar em `Send`.

## Regras de negócio
- **RN01** - A demonstração de cotação deve permitir preencher dados sintéticos do veículo (incluindo Ford), do segurado, do produto e de envio; selecionar `Silver`, clicar em `Send` e exibir a confirmação `Sending e-mail success!`.

## Critérios de aceite
| ID | Regra | Cenário (Dado / Quando) | Resultado esperado (Então) | Tipo | Automatizado |
|----|-------|-------------------------|----------------------------|------|--------------|
| CA01 | RN01 | Dado que os dados sintéticos de veículo, segurado e produto foram preenchidos, com Ford selecionado. | Ao selecionar `Silver`, preencher os dados sintéticos de envio e clicar em `Send`, a aplicação exibe `Sending e-mail success!`. | positivo | ✅ CT01 |

## Fora do escopo da automação
- Etapas posteriores à confirmação do envio.
