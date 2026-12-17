function valoresOpcao(argumentos: readonly string[], nome: string): string[] {
  const valores: string[] = [];
  for (let indice = 0; indice < argumentos.length; indice += 1) {
    const argumento = argumentos[indice];
    if (argumento === nome) {
      const valor = argumentos[indice + 1];
      if (!valor || valor.startsWith('--')) throw new Error(`Informe um valor para ${nome}.`);
      valores.push(valor);
      indice += 1;
    } else if (argumento.startsWith(`${nome}=`)) {
      valores.push(argumento.slice(nome.length + 1));
    }
  }
  return valores;
}

export function criarArgumentosRevalidacao(argumentos: readonly string[]): string[] {
  if (argumentos.some((argumento) => argumento === '--retries' || argumento.startsWith('--retries='))) {
    throw new Error('Nao informe --retries: a revalidacao sempre executa com retries=0.');
  }
  if (valoresOpcao(argumentos, '--project').filter(Boolean).length !== 1) {
    throw new Error('Informe exatamente um --project para limitar a revalidacao ao produto afetado.');
  }
  if (valoresOpcao(argumentos, '--grep').filter(Boolean).length !== 1) {
    throw new Error('Informe exatamente um --grep com o titulo do teste afetado.');
  }
  return ['test', ...argumentos, '--retries=0'];
}
