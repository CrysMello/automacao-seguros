/** "R$ 1.234,56" -> 1234.56 */
export function parseMoeda(texto: string): number {
  const limpo = texto.replace(/[^\d,]/g, '').replace(',', '.');
  const valor = Number(limpo);
  if (Number.isNaN(valor)) throw new Error(`Valor monetário inválido: "${texto}"`);
  return valor;
}

/** Date -> "dd/mm/aaaa" */
export function formatarData(data: Date): string {
  return data.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

/** Data de nascimento para uma idade exata (útil para testar faixas etárias e limites). */
export function nascimentoParaIdade(idade: number, hoje = new Date()): Date {
  const d = new Date(hoje);
  d.setFullYear(d.getFullYear() - idade);
  d.setDate(d.getDate() - 1);
  return d;
}
