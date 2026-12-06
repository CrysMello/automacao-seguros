/**
 * Liga o teste às regras de negócio de docs/regras-negocio.
 * As anotações aparecem no relatório HTML: quando um teste falha,
 * você vê na hora qual regra (RN) e critério (CA) foram quebrados.
 *
 * Uso: test('CT01 - ...', { tag: [...], annotation: rastreio('RN01', 'CA01') }, ...)
 */
export function rastreio(...ids: string[]): { type: string; description: string }[] {
  return ids.map((id) => ({
    type: id.startsWith('RN') ? 'regra' : 'criterio',
    description: id,
  }));
}
