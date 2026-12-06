import {
  carregarGovernanca,
  validarArtefatosGovernanca,
} from './governanca';

async function main(): Promise<void> {
  const governanca = carregarGovernanca();
  const erros = [...governanca.erros, ...await validarArtefatosGovernanca(governanca)];
  if (!governanca.taxonomia || !governanca.politica) {
    erros.push('taxonomia ou politica nao pode ser validada.');
  }

  if (erros.length) {
    erros.forEach((erro) => console.error(`❌ ${erro}`));
    process.exitCode = 1;
    return;
  }
  console.log('Taxonomia, politica, schemas e artefatos gerados validos e sincronizados.');
}

main().catch((e: unknown) => {
  console.error(`Falha ao validar governanca: ${e instanceof Error ? e.message : String(e)}`);
  process.exitCode = 1;
});
