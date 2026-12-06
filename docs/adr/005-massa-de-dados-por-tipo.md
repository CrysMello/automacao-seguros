# ADR-005: Massa de dados separada por natureza

**Status:** Aceita

## Contexto
Os testes usam dados pessoais, de empresas, de pagamento (cartão, agência e conta) e credenciais. Há exigências de LGPD e PCI, e execução paralela.

## Decisão
| Tipo | Onde |
|---|---|
| Gerada (segurado, empresa, item, beneficiário) | `data/factories/`, nova a cada teste |
| Fixa e pública (cartões de teste do gateway, planos, regras) | `data/pagamento/`, `data/produtos/` |
| Sensível (credenciais, conta de débito) | `.env` + secrets do CI |

Somente dados sintéticos. Nunca cartão ou conta reais.

## Consequências
- Testes não disputam dados e rodam em paralelo.
- Contas de débito e cartões de teste devem ser solicitados ao time/banco/gateway.
