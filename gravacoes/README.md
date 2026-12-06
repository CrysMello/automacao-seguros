# Gravações (rascunhos temporários)

Pasta para o código gerado pelo gravador do Playwright. **Nada aqui é teste do projeto**:
o conteúdo é ignorado pelo git (exceto este README) e pelo TypeScript.

## Gravar

```bash
npx playwright test --project=setup     # uma vez: gera a sessão logada em .auth/
npm run gravar -- --output gravacoes/cotacao-itens.ts https://hml.suaseguradora.com.br/cotacao/nova
```

O `npm run gravar` já abre o sistema **logado** (usa `.auth/corretor.json`), então não grave o login.
Se aparecer senha no código gravado, apague-a.

## Converter

No Copilot Chat (modo Agent), com o arquivo aberto:

> Use a skill converter-gravacao. Produto: itens-pessoais, operação: cotacao.

O Copilot distribui o código em pages, flow e spec, roda `npm run verificar` e apaga a gravação no final.
