import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { criarArgumentosRevalidacao } from './healer-revalidation-options';

function main(): void {
  const argumentos = criarArgumentosRevalidacao(process.argv.slice(2));
  const cli = path.join(process.cwd(), 'node_modules', 'playwright', 'cli.js');
  if (!fs.existsSync(cli)) throw new Error('Playwright nao encontrado; instale as dependencias do projeto.');

  const resultado = spawnSync(process.execPath, [cli, ...argumentos], { stdio: 'inherit' });
  if (resultado.error) throw resultado.error;
  process.exitCode = resultado.status ?? 1;
}

try {
  main();
} catch (erro: unknown) {
  console.error(`Falha na revalidacao do Healer: ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exitCode = 1;
}
