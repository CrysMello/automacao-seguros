# Padrões e convenções

## Nomes de arquivos

| O quê | Padrão | Exemplo |
|---|---|---|
| Spec | `tests/<produto>/<operacao>.spec.ts` | `tests/protecao-pessoal/consulta.spec.ts` |
| Spec de endosso | `tests/<produto>/endosso/<tipo>.spec.ts` | `tests/consorcio/endosso/beneficiario.spec.ts` |
| Regras | `docs/regras-negocio/<produto>/<operacao>.md` | mesmo caminho do spec |
| Page | `<Tela>Page.ts` (PascalCase) | `ConsultaApolicePage.ts` |
| Flow | `<Operacao>Flow.ts` | `EndossoFlow.ts` |
| Strategy | `<Produto>Strategy.ts` | `ConsorcioStrategy.ts` |

Pastas de produto: `itens-pessoais`, `protecao-pessoal`, `consorcio` e `automovel` (minúsculas, com hífen).

## Nome dos testes

```
CTxx - <verbo no presente> <cenário>
CT03 - recusa item acima do valor máximo
```

## Tags oficiais

<!-- BEGIN GENERATED TAGS -->
| Dimensão | Tags | Onde colocar |
|---|---|---|
| Produto | `@itens-pessoais` `@protecao-pessoal` `@consorcio` `@automovel` | `describe` |
| Operação | `@cotacao` `@emissao` `@consulta` `@endosso` `@cancelamento` | `describe` |
| Tipo de endosso | `@endosso-dados-cadastrais` `@endosso-beneficiario` | `describe` |
| Criticidade | `@smoke` `@regressao` | `test` (obrigatório, um dos dois) |
| Cenário | `@positivo` `@negativo` | `test` (obrigatório, um dos dois) |
| Controle | `@lento` `@quarentena` `@bug-<id>` | `test` (temporário) |
| Especial | `@login` `@api` `@seed` | specs especiais |
<!-- END GENERATED TAGS -->

Minúsculas e hífen. Não crie tags novas sem atualizar esta tabela.

## Rastreabilidade

Todo teste aponta para a regra e o critério:

```ts
test('CT03 - recusa item acima do valor máximo', {
  tag: ['@regressao', '@negativo'],
  annotation: rastreio('RN01', 'CA03'),
}, async ({ cotacao, segurado }) => { ... });
```

E a tabela de critérios em `docs/regras-negocio` marca o CT que automatiza cada CA.

## Estrutura do teste

Preparar → Executar → Validar, separados por linha em branco.

## Seletores (pages)

1. `getByRole` (botões, links, checkboxes)
2. `getByLabel` (campos de formulário)
3. `getByTestId` (`data-testid`, peça ao time de desenvolvimento)
4. Nunca XPath nem CSS dependente de layout.

## Verificação automática

```bash
npm run verificar            # erros reprovam; avisos só informam
npm run verificar:estrito    # avisos também reprovam
```

O script `scripts/verificar-padroes.ts` confere:

| Tipo | Regra |
|---|---|
| ❌ erro | Spec fora de `tests/<produto>/<operacao>.spec.ts` ou `tests/<produto>/endosso/<tipo>.spec.ts` |
| ❌ erro | Spec importando de `@playwright/test` em vez de `fixtures/test` (exceto `tests/login`) |
| ❌ erro | Seletor ou ação de página (`page.click`, `page.getBy*`, `page.goto`...) dentro de spec de produto |
| ❌ erro | Teste sem `@smoke`/`@regressao`, sem `@positivo`/`@negativo` ou sem as tags do produto/operação |
| ❌ erro | Tag fora da lista oficial (ex.: `@Smoke`, `@smoke-test`) |
| ❌ erro | Nome fora do padrão `CTxx - ...` |
| ❌ erro | Teste sem `rastreio(...)`, ou citando CA que não existe no arquivo de regras |
| ❌ erro | Spec de produto sem o arquivo de regras espelho |
| ❌ erro | `test.only`, `waitForTimeout`, `networkidle` |
| ❌ erro | Taxonomia, política YAML ou schemas inválidos/inconsistentes |
| ❌ erro | Tipos ou política tipada gerados dessincronizados das fontes canônicas |
| ⚠️ aviso | CA marcado ✅ sem teste, ou com teste mas ainda marcado ❌ pendente |

No final, mostra a cobertura de CAs por produto.

## Governança do self-healing

- A política canônica fica em `docs/governanca/operacoes-criticas.yaml`; o schema do evento fica em
  `schema/evento-self-healing.schema.json`. Os arquivos TypeScript gerados são atualizados com
  `npm run regenerar-governanca` e verificados por `npm run verificar`.
- `modo` controla exclusivamente o runtime determinístico; `healer.permissao` controla separadamente
  se o agente pode analisar, recomendar ou propor um patch. A permissão `permitida` exige revisão
  humana e não cria nem mescla PR. Pagamento herda a permissão de emissão. Essa política orienta o
  agente, mas não impede tecnicamente uma edição local; gates de PR são uma etapa posterior.
- `POLITICA_HEALER` e seus tipos são gerados junto de `POLITICA_SELF_HEALING`, mas a permissão do
  agente não altera o objeto nem o hash da política de runtime.
- O runtime anexa cada evento ao resultado do teste. O reporter JSON agrega esses anexos por projeto
  em `test-results/self-healing-events.json`; cada projeto publica um artifact distinto
  (`self-healing-events-<projeto>`). Esse agregado não é uma fonte global diária nem substitui os anexos.
- Quando a evidência Word está habilitada, o reporter inclui em cada documento a operação, o modo da
  política, o locator original, o candidato e o resultado. O reporter apresenta os eventos, mas não
  decide a política nem aplica gates.
- O job de agregação executa mesmo se algum projeto falhar, baixa os artifacts dos projetos
  executados e valida schema, versão/hash e modo vigente. Em PR, ele avalia somente os testes
  `@smoke` executados pelo workflow. A política por operação (`modo` e `motivo`) é a regra de
  criticidade; o ID de execução é único e compartilhado pelos workers do projeto. Uma cura fora do
  modo `permitida` reprova o gate.
- O mesmo locator curado em mais de um teste distinto na execução agregada reprova o gate.
  Repetições e retries do mesmo teste não contam como reincidência. O schedule pode executar a
  regressão mais ampla, mas agrega somente o run atual e não cria histórico persistente de reincidência.
- O resumo do CI identifica resultado, fingerprint, projeto, teste, operação, componente, locator
  original e candidato, facilitando localizar a ocorrência e corrigir a Page Object.
- Candidatos precisam ser declarados no Page Object. No modo `diagnostica`, o runtime registra no
  máximo uma sugestão sem consultar ou executar o locator candidato. No modo `permitida`, consulta
  cada candidato declarado e só executa um resultado único, visível e habilitado. Não se usa
  heurística genérica de DOM ou similaridade.
- A skill `.github/skills/governar-self-healing/SKILL.md` orienta a interpretação dos eventos e a
  correção permanente. Ela não executa gates; o healer deve corrigir somente `pages/`, sem alterar
  expectativas ou regras de negócio, e confirmar que o teste passa sem depender de self-healing.
- `npm run test:self-healing` roda os testes do runtime e do gate; `npm run validar:self-healing -- <pasta>`
  valida os relatórios agregados de uma execução.

## Proibido

- `page.waitForTimeout()` / sleep: espere por estado.
- Seletores ou `page.click` dentro de specs.
- CPF, cartão ou conta fixos dentro do teste (use `data/`).
- Dados reais de clientes.
- `test.only` no repositório.
- Alterar um `expect` só para o teste passar.
