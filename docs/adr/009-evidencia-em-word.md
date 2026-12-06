# ADR-009: Evidência em Word por teste (sob demanda)

**Status:** Aceita

## Contexto
A homologação com o negócio pede um documento de evidência por caso de teste, com cabeçalho
(squad, QA, data) e os prints da execução. O relatório HTML e o trace são mais ricos para
investigar falhas, mas não estão no formato pedido.

## Decisão
- `utils/evidencia.ts`: os flows usam `passo(page, titulo, acao)` em vez de `test.step`.
  No modo evidência, cada passo tira um print ao terminar. `grupo()` agrupa sem tirar print.
- `reporters/evidencia-word.ts`: reporter do Playwright que gera um `.docx` por teste em
  `evidencias/<data_hora>/<projeto>/`, com cabeçalho, quadro de identificação (CT, RN/CA, tags,
  ambiente, status, duração), o erro (se reprovou) e os prints.
- Liga só com `EVIDENCIAS=word` (`npm run test:evidencias` ou checkbox no Run workflow).
  Desligado, nada muda: sem print por passo, sem custo extra.
- Squad e QA vêm de `SQUAD_NOME` e `QA_NOME` (.env local; no CI, variável do repositório e input).
- Cabeçalho com duas logos opcionais: `config/logos/logo-esquerda.(png|jpg)` e `logo-direita.(png|jpg)`,
  ou os caminhos em `LOGO_ESQUERDA` / `LOGO_DIREITA`.

## Consequências
- Execução mais lenta e artefatos maiores no modo evidência: usar em homologação/aceite, não em todo PR.
- Os prints são de homologação com massa sintética. Mesmo assim, as evidências não vão para o git
  (`evidencias/` no .gitignore) e no CI ficam 90 dias como artifact.
- Passo novo nos flows deve usar `passo()` para aparecer na evidência.
