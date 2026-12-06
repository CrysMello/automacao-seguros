# ADR-001: Playwright com TypeScript

**Status:** Aceita

## Contexto
É preciso automatizar E2E e API de vários produtos de seguros, com execução paralela, evidências para auditoria e integração com o GitHub Actions e o GitHub Copilot (ferramentas da empresa).

## Decisão
Playwright Test com TypeScript.

## Motivos
- Um único framework para UI e API (`request`).
- Paralelismo, projetos, `storageState`, trace e vídeo nativos.
- TypeScript dá autocompletar e erros de tipo antes de rodar (inclusive no código gerado pelo Copilot).
- Agentes de teste nativos (planner, generator, healer) compatíveis com o Copilot.

## Consequências
- O time precisa de noções de TypeScript.
- Dependência do Node.js no CI.
