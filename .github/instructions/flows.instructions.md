---
applyTo: "flows/**/*.ts"
---
# Regras para flows e strategies

- Um flow por OPERAÇÃO (`CotacaoFlow`, `EmissaoFlow`, `ConsultaFlow`, `EndossoFlow`, `CancelamentoFlow`), comum a todos os produtos.
- Cada etapa dentro de `passo(this.page, '<descrição>', ...)` (de `utils/evidencia.ts`): aparece no relatório e gera print no modo evidência em Word. Para agrupar sem print, use `grupo('<descrição>', ...)`. Não use `test.step` direto.
- O que é exclusivo de um produto fica na Strategy (`flows/produtos/<produto>/`), que implementa `ProdutoStrategy`.
- Exceção: `flows/produtos/automovel/` contém um fluxo isolado da demonstração Tricentis, sem Strategy de seguro ou API interna.
- Novo tipo de endosso = novo método no `EndossoFlow` (`alterarDadosCadastrais`, `incluirBeneficiario`...).
- Flow não faz `expect` de regra de negócio: devolve dados para o spec validar.
- Ao criar um flow novo, registre a fixture em `fixtures/test.ts`.
