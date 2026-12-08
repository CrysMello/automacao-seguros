---
name: criar-regras-negocio
description: Transforma uma user story, documento de negócio ou descrição de funcionalidade de seguro em um arquivo de regras (RN) e critérios de aceite (CA) em docs/regras-negocio. Use antes de automatizar uma operação nova.
---

# Criar regras de negócio (RN + CA)

## Entrada
User story, texto do PO, documento de negócio ou descrição do usuário. Pergunte o **produto** e a **operação** se não estiverem claros.

## Passos
1. Determine o caminho: `docs/regras-negocio/<produto>/<operacao>.md`
   (endosso com tipo: `docs/regras-negocio/<produto>/endosso/<tipo>.md`).
   Produtos: `itens-pessoais`, `protecao-pessoal`, `consorcio`; `automovel` é uma demonstração isolada do Tricentis.
2. Copie a estrutura de `docs/regras-negocio/_modelo.md`.
3. Escreva cada regra como **RNxx**, objetiva e verificável (com valores, limites e mensagens exatas).
4. Para cada regra, derive critérios de aceite **CAxx** aplicando técnicas de teste:
   - partição de equivalência (um válido e um inválido por classe);
   - análise de valor-limite (abaixo, na borda, acima) para idade, valor, quantidade;
   - tabela de decisão quando houver combinação de condições.
5. Marque cada CA como `positivo` ou `negativo` e a coluna "Automatizado" como `❌ pendente`.
6. Indique o que deve ir para API (muitas combinações) em "Fora do escopo da automação".
7. Liste no final as **dúvidas** encontradas no material (regras ambíguas ou faltantes). Não invente valores: use `<confirmar>`.

## Saída
O arquivo `.md` criado e um resumo: quantas RN, quantos CA (positivos/negativos) e as dúvidas para o PO.
