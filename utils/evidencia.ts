import { Page, test } from '@playwright/test';

/**
 * EVIDÊNCIA POR PASSO
 *
 * Quando o modo evidência está ligado (EVIDENCIAS=word), cada passo executado
 * por "passo()" tira um print da tela ao terminar e anexa ao teste.
 * O reporter reporters/evidencia-word.ts junta esses prints num Word por teste.
 *
 * Desligado (padrão), "passo()" é só um test.step: não tira print nem deixa o teste mais lento.
 */
export const PREFIXO_EVIDENCIA = 'evidencia: ';

export function modoEvidenciaWord(): boolean {
  return (process.env.EVIDENCIAS ?? '').trim().toLowerCase() === 'word';
}

/** Executa um passo (aparece no relatório) e, no modo evidência, tira o print ao final. */
export async function passo<T>(page: Page, titulo: string, acao: () => Promise<T>): Promise<T> {
  return test.step(titulo, async () => {
    const resultado = await acao();
    if (modoEvidenciaWord()) await capturar(page, titulo);
    return resultado;
  });
}

/** Tira um print avulso e anexa à evidência (use em momentos importantes que não são um passo). */
export async function capturar(page: Page, titulo: string): Promise<void> {
  if (!modoEvidenciaWord()) return;
  const info = test.info();
  const ordem = info.attachments.filter((a) => a.name.startsWith(PREFIXO_EVIDENCIA)).length + 1;
  await info.attach(`${PREFIXO_EVIDENCIA}${String(ordem).padStart(2, '0')} - ${titulo}`, {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  });
}

/** Agrupa passos no relatório SEM tirar print (os passos de dentro já tiram). */
export async function grupo<T>(titulo: string, acao: () => Promise<T>): Promise<T> {
  return test.step(titulo, acao);
}
