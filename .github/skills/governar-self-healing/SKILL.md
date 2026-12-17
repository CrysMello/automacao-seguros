---
name: governar-self-healing
description: Interpretar eventos de self-healing e orientar a correção permanente de locators sem contornar as regras de negócio.
---

# Governar o self-healing

Use esta skill ao investigar eventos anexados pelo runtime, resultados do agregador ou evidências Word de self-healing. O objetivo é remover a causa do locator quebrado, não tornar o self-healing um comportamento permanente.

## Política vigente

Consulte `docs/governanca/operacoes-criticas.yaml` antes de interpretar ou alterar qualquer comportamento. Essa é a fonte canônica; os arquivos gerados em `utils/` não devem ser editados manualmente.

| Operação | Modo | Consequência |
|---|---|---|
| Cotação | `diagnostica` | Pode registrar um candidato explicitamente declarado, sem consultar ou executar seu locator. |
| Emissão | `desabilitada` | Não consulta nem executa candidatos; propaga a falha do locator original. Pagamento segue a emissão. |
| Consulta | `permitida` | Pode executar um único candidato declarado, desde que seja único, visível e habilitado. |
| Endosso | `diagnostica` | Pode registrar um candidato explicitamente declarado, sem consultar ou executar seu locator. |
| Cancelamento | `desabilitada` | Não consulta nem executa candidatos; propaga a falha do locator original. |

## Sete regras operacionais

1. **Política explícita:** a configuração por operação é `modo + motivo`, definida no YAML canônico e validada pelo schema. Mudanças na política exigem atualizar a fonte e regenerar os artefatos pelos comandos do projeto.
2. **Falha original comprovada:** só se considera recuperação depois de timeout de visibilidade e confirmação de que o locator original não encontrou elementos. Outros erros são propagados, sem self-healing.
3. **Modo desabilitado não faz fallback:** emissão e cancelamento encerram no erro original. Nenhum locator candidato deve ser consultado ou executado.
4. **Modo diagnóstico não interage com candidatos:** cotação e endosso podem registrar a descrição estática de um único candidato declarado, mas não fazem `count`, verificação de visibilidade/habilitação ou ação alternativa.
5. **Modo permitido é restrito:** somente consulta pode avaliar candidatos declarados. A ação alternativa só ocorre se houver exatamente um candidato correspondente, visível e habilitado. Não use heurística de DOM, similaridade ou seletores inferidos.
6. **Evento e apresentação são distintos de gate:** cada tentativa gera anexo JSON conforme `schema/evento-self-healing.schema.json`, com descritores estáticos e sem dados de cliente. O reporter Word apresenta o evento; não decide a política nem aplica gates.
7. **Correção é permanente e limitada ao run:** o CI valida schema, política e reincidência entre testes distintos nos artifacts daquela execução. Não há histórico entre execuções, limite numérico arbitrário, cura em operação desabilitada ou edição automática de Page Objects pelo runtime. O healer corrige permanentemente o locator em `pages/`.

## Interpretar um evento

Consulte os anexos `self-healing-*` do resultado do teste ou o agregado `test-results/self-healing-events.json` do projeto. Use também a evidência Word, quando habilitada, para localizar a operação, o modo, o locator original e o candidato.

- `curado`: houve execução do candidato no modo permitido. Trate como dívida técnica e corrija a Page Object para o locator original voltar a funcionar.
- `candidato_sugerido`: sugestão diagnóstica, não validada no DOM e nunca executada. Investigue-a antes de qualquer alteração.
- `bloqueado_por_politica`: o modo proibiu o fallback. Não contorne a política nem tente executar o candidato.
- `candidatos_ambiguos` / `sem_candidato`: não há candidato seguro único. Não escolha um por conveniência; investigue a tela e os seletores disponíveis.
- `falha`: examine o erro original e a falha de inspeção/execução registrada. Não converta o erro em sucesso.

O evento usa `identidade` como fingerprint do componente e locator original. A reincidência é avaliada entre testes distintos dentro do agregado da execução; retries do mesmo teste não constituem reincidência.

## Processo de correção permanente

1. Leia a política, o evento completo, a falha original e a descrição do candidato. Não copie nem exponha dados reais; não leia `.env*` nem `.auth/`.
2. Localize o Page Object que declara o locator original e o candidato. Compare ambos com a tela e com a evidência disponível; confirme que o candidato representa a mesma ação e o mesmo elemento de negócio.
3. Corrija somente o locator ou a sincronização no arquivo apropriado em `pages/`. Não edite specs, `expect`, valores esperados, regras de negócio, política ou dados de teste para fazer o teste passar.
4. Se a tela divergir do critério de aceite ou o candidato alterar a ação de negócio, pare e reporte como possível bug do sistema. Não aplique `test.fixme` sem autorização do QA.
5. Execute o teste afetado no ambiente de homologação e confirme que ele passa pelo locator original, sem evento `curado` e sem depender de fallback. Não aponte testes para produção.
6. Registre a causa, o Page Object corrigido e a evidência de validação no retorno ao usuário. Deixe a validação de agregados e os gates para os workflows de CI.

Esta skill não executa os gates nem modifica workflows para aprovar o self-healing.
