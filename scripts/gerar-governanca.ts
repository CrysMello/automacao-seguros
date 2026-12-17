import fs from 'node:fs';
import path from 'node:path';
import {
  ARQUIVO_TIPO_EVENTO_SELF_HEALING,
  ARQUIVO_POLITICA_GERADA,
  atualizarBlocoTags,
  carregarGovernanca,
  gerarTipoEvento,
  renderizarPoliticaTS,
  validarSchemaEvento,
} from './governanca';

async function main(): Promise<void> {
  const governanca = carregarGovernanca();
  const erros = [...governanca.erros, ...validarSchemaEvento()];
  if (erros.length || !governanca.taxonomia || !governanca.politica) {
    console.error('Governanca invalida; corrija os erros antes de regenerar.');
    erros.forEach((erro) => console.error(`- ${erro}`));
    process.exitCode = 1;
    return;
  }

  const arquivo = path.join(process.cwd(), 'docs', 'padroes.md');
  const original = fs.readFileSync(arquivo, 'utf8');
  const atualizado = atualizarBlocoTags(original, governanca.taxonomia);
  const tipoGerado = await gerarTipoEvento();
  const politicaGerada = renderizarPoliticaTS(governanca.politica);
  escreverSeDiferente(arquivo, original.replace(/\r\n/g, '\n'), atualizado, 'Tabela de tags atualizada em docs/padroes.md.');
  escreverSeDiferente(
    ARQUIVO_TIPO_EVENTO_SELF_HEALING,
    fs.existsSync(ARQUIVO_TIPO_EVENTO_SELF_HEALING) ? fs.readFileSync(ARQUIVO_TIPO_EVENTO_SELF_HEALING, 'utf8').replace(/\r\n/g, '\n') : '',
    tipoGerado,
    'Tipos de evento atualizados em utils/evento-self-healing.generated.ts.',
  );
  escreverSeDiferente(
    ARQUIVO_POLITICA_GERADA,
    fs.existsSync(ARQUIVO_POLITICA_GERADA) ? fs.readFileSync(ARQUIVO_POLITICA_GERADA, 'utf8').replace(/\r\n/g, '\n') : '',
    politicaGerada,
    'Politica tipada atualizada em utils/governanca.generated.ts.',
  );
}

function escreverSeDiferente(arquivo: string, atual: string, esperado: string, mensagem: string): void {
  if (atual === esperado.replace(/\r\n/g, '\n')) {
    console.log(`${path.relative(process.cwd(), arquivo)} ja esta sincronizado.`);
    return;
  }
  fs.writeFileSync(arquivo, esperado, 'utf8');
  console.log(mensagem);
}

main().catch((e: unknown) => {
  console.error(`Falha ao regenerar governanca: ${e instanceof Error ? e.message : String(e)}`);
  process.exitCode = 1;
});
