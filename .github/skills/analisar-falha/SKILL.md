---
name: analisar-falha
description: Analisa um teste Playwright que falhou (log, erro, trace ou relatório), classifica a causa (bug do sistema, seletor, massa, ambiente, sincronização) e propõe a correção na camada certa. Use quando um teste quebrar local ou no CI.
---

# Analisar falha de teste

## Entrada
Nome do teste ou saída do erro (terminal, log do GitHub Actions, `test-results/`, trace).

## Passos
1. Rode só o teste que falhou: `npx playwright test <arquivo> -g "<CTxx>" --reporter=list`.
2. Leia a mensagem de erro e o passo (`test.step`) onde parou. Se houver `test-results/**/trace.zip`, use-o
   (`npx playwright show-trace <arquivo>`).
3. Classifique a causa:
   | Causa | Sinal típico | Onde corrigir |
   |---|---|---|
   | Seletor mudou | `locator ... not found`, timeout em elemento | `pages/` |
   | Sincronização | passa às vezes, falha às vezes | `pages/` (esperar estado, não sleep) |
   | Massa | dado duplicado, CPF/conta recusados | `data/` |
   | Ambiente | 5xx, timeout geral, login falhou | reportar (não corrigir no código) |
   | **Bug do sistema** | o sistema respondeu diferente da regra do CA | **não corrigir o teste**: reportar |
4. Confira a regra em `docs/regras-negocio/...` (pela annotation `RN/CA` do teste) antes de concluir.
5. Proponha a correção na camada certa, ou um relatório de bug com: passos, esperado (CA), obtido, evidência.
## Regra de ouro
Nunca altere um `expect` ou valor esperado para o teste passar. Se o sistema contradiz o CA, é um possível bug:
sugira `test.fail()` com comentário `// Bug <id>: ...` só depois de o bug ser registrado.
