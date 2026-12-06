# ADR-002: Login uma vez por execução, reaproveitando a sessão

**Status:** Aceita

## Contexto
Todas as telas exigem login e senha. Logar pela tela em cada teste deixa a suíte lenta, aumenta a instabilidade e pode bloquear o usuário por excesso de tentativas.

## Decisão
- `tests/auth.setup.ts` loga uma vez por perfil e salva a sessão (`.auth/<perfil>.json`).
- Os projetos de produto dependem do `setup` e usam `storageState`.
- O login pela interface é testado apenas em `tests/login/`.
- Credenciais só em `.env` local e secrets do CI.

## Consequências
- Execução muito mais rápida.
- Se a sessão expirar no meio de uma execução longa, o teste falha: ajustar o tempo de sessão de homologação ou dividir a execução.
- MFA/captcha em homologação precisam de usuário de teste sem MFA (solicitar ao time).
