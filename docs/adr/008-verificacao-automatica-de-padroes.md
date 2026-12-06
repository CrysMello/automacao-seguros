# ADR-008: Verificação automática dos padrões

**Status:** Aceita

## Contexto
As regras do projeto (pastas, tags, rastreio RN/CA, imports, nada de seletor no spec) dependiam de
alguém lembrar. Pessoas e o Copilot esquecem; revisão manual não escala.

## Decisão
- Script `scripts/verificar-padroes.ts`, executado por `npm run verificar`.
- Ele só LÊ os arquivos (não acessa o sistema) e aponta erros por arquivo e linha.
- Usado em três lugares:
  1. skills do Copilot (o agente roda e corrige até zerar os erros);
  2. pessoas, antes de abrir o PR;
  3. CI (`.github/workflows/padroes.yml`), que pode bloquear o merge.
- Também cruza os specs com `docs/regras-negocio` e mostra a cobertura de CAs por produto.

## Consequências
- Regra nova = alterar o script E `docs/padroes.md`.
- Avisos (ex.: coluna "Automatizado" desatualizada) não reprovam, exceto em `npm run verificar:estrito`.
