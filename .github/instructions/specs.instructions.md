---
applyTo: "tests/**/*.spec.ts"
---
# Regras para specs

- Importe `test` e `expect` de `fixtures/test` (caminho relativo), nunca de `@playwright/test`.
- Use as fixtures `cotacao`, `emissao`, `consulta`, `endosso`, `cancelamento`, `segurado`, `api`; para o demo Tricentis, use somente `automovel`.
- Nada de seletores ou ações de página aqui. Se faltar uma ação, crie no flow/page correspondente.
- Modelo:

```ts
import { test, expect } from '../../fixtures/test';
import { rastreio } from '../../utils/rastreio';

// Regras: docs/regras-negocio/<produto>/<operacao>.md
test.describe('<Produto> - <Operação>', { tag: ['@<produto>', '@<operacao>'] }, () => {
  test('CT01 - <verbo> <cenário>', {
    tag: ['@smoke', '@positivo'],
    annotation: rastreio('RN01', 'CA01'),
  }, async ({ <fixture> }) => {
    // Preparar

    // Executar

    // Validar
  });
});
```

- Pré-condição de apólice: `const apolice = await api.emitirApolice({ produto: 'SAUDE', plano: PLANOS.saude[0] });`
- Planos e limites: `data/produtos/planos.ts` (`PLANOS`, `REGRAS`). Use os limites de `REGRAS`, não números soltos.
