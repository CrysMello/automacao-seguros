/**
 * REPORTER DE EVIDÊNCIA EM WORD
 *
 * Gera um .docx por teste executado, com:
 *   - cabeçalho de página: logo à esquerda, squad/QA/data no centro, logo à direita;
 *   - quadro de identificação: caso de teste, produto, ambiente, RN/CA, tags, status, duração;
 *   - um print por passo (capturado por utils/evidencia.ts) e a tela final;
 *   - o erro, se o teste falhou.
 *
 * Só funciona com o modo evidência ligado: EVIDENCIAS=word (ver README).
 * Saída: evidencias/<data_hora>/<projeto>/<CTxx - nome do teste>.docx
 */
import fs from 'node:fs';
import path from 'node:path';
import type { FullConfig, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import {
  AlignmentType, BorderStyle, Document, Footer, Header, ImageRun, Packer, PageNumber, Paragraph,
  ShadingType, Table, TableCell, TableRow, TextRun, VerticalAlign, WidthType,
} from 'docx';

const PREFIXO = 'evidencia: ';
const PREFIXO_SELF_HEALING = 'self-healing-';
const FONTE = 'Arial';
const AZUL = '1F4E79';
const LARGURA_UTIL = 9638;        // A4 com margens de 2 cm, em DXA
const IMG_LARGURA_MAX = 620;      // px
const IMG_ALTURA_MAX = 760;       // px

const STATUS: Record<TestResult['status'], { texto: string; cor: string }> = {
  passed: { texto: 'APROVADO', cor: '2E7D32' },
  failed: { texto: 'REPROVADO', cor: 'C62828' },
  timedOut: { texto: 'REPROVADO (tempo esgotado)', cor: 'C62828' },
  skipped: { texto: 'NÃO EXECUTADO', cor: '7F7F7F' },
  interrupted: { texto: 'INTERROMPIDO', cor: 'E65100' },
};

const ativo = () => (process.env.EVIDENCIAS ?? '').trim().toLowerCase() === 'word';
const semAnsi = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, '');
const nomeArquivo = (s: string) =>
  s.normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 100) || 'teste';

function agoraBR(d = new Date()): { texto: string; pasta: string } {
  const f = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return {
    texto: `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}:${p.second}`,
    pasta: `${p.year}-${p.month}-${p.day}_${p.hour}${p.minute}`,
  };
}

/** Largura e altura de um PNG (lidas do cabeçalho do arquivo). */
function tamanhoPng(buf: Buffer): { w: number; h: number } {
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

/** Largura e altura de um JPG (lidas do marcador SOF). */
function tamanhoJpg(buf: Buffer): { w: number; h: number } {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marcador = buf[i + 1];
    const tam = buf.readUInt16BE(i + 2);
    if (marcador >= 0xc0 && marcador <= 0xc3) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + tam;
  }
  throw new Error('JPG sem dimensões');
}

type Logo = { buf: Buffer; tipo: 'png' | 'jpg'; w: number; h: number };

/**
 * Logos do cabeçalho: config/logos/logo-esquerda.(png|jpg) e logo-direita.(png|jpg),
 * ou os caminhos das variáveis LOGO_ESQUERDA / LOGO_DIREITA. Sem arquivo, o lado fica vazio.
 */
function carregarLogo(lado: 'esquerda' | 'direita'): Logo | undefined {
  const variavel = process.env[lado === 'esquerda' ? 'LOGO_ESQUERDA' : 'LOGO_DIREITA'];
  const candidatos = variavel
    ? [path.resolve(process.cwd(), variavel)]
    : ['png', 'jpg', 'jpeg'].map((ext) => path.resolve(process.cwd(), 'config', 'logos', `logo-${lado}.${ext}`));
  const arquivo = candidatos.find((c) => fs.existsSync(c));
  if (!arquivo) return undefined;
  const buf = fs.readFileSync(arquivo);
  const ehPng = buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const ehJpg = buf[0] === 0xff && buf[1] === 0xd8;
  if (!ehPng && !ehJpg) {
    console.warn(`[evidencia-word] ${path.relative(process.cwd(), arquivo)} não é PNG nem JPG; logo ignorada.`);
    return undefined;
  }
  const { w, h } = ehPng ? tamanhoPng(buf) : tamanhoJpg(buf);
  return { buf, tipo: ehPng ? 'png' : 'jpg', w, h };
}

const LOGO_ALTURA_MAX = 42;   // px
const LOGO_LARGURA_MAX = 150; // px

function celulaLogo(logo: Logo | undefined, largura: number, alinhamento: (typeof AlignmentType)[keyof typeof AlignmentType]): TableCell {
  const sem = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const filhos = logo
    ? [new ImageRun({
        type: logo.tipo,
        data: logo.buf,
        transformation: (() => {
          const f = Math.min(LOGO_ALTURA_MAX / logo.h, LOGO_LARGURA_MAX / logo.w);
          return { width: Math.round(logo.w * f), height: Math.round(logo.h * f) };
        })(),
      })]
    : [];
  return new TableCell({
    width: { size: largura, type: WidthType.DXA },
    borders: { top: sem, bottom: sem, left: sem, right: sem },
    verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({ alignment: alinhamento, children: filhos })],
  });
}

function escalar(w: number, h: number) {
  const fator = Math.min(1, IMG_LARGURA_MAX / w, IMG_ALTURA_MAX / h);
  return { width: Math.round(w * fator), height: Math.round(h * fator) };
}

const run = (text: string, o: Record<string, unknown> = {}) => new TextRun({ text, font: FONTE, size: 20, ...o });
const borda = { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' };

function quadro(linhas: [string, string, string?][]): Table {
  const larg = [2600, LARGURA_UTIL - 2600];
  return new Table({
    width: { size: LARGURA_UTIL, type: WidthType.DXA },
    columnWidths: larg,
    rows: linhas.map(([rotulo, valor, cor]) =>
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: larg[0], type: WidthType.DXA },
            borders: { top: borda, bottom: borda, left: borda, right: borda },
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'D9E2F3' },
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
            children: [new Paragraph({ children: [run(rotulo, { bold: true })] })],
          }),
          new TableCell({
            width: { size: larg[1], type: WidthType.DXA },
            borders: { top: borda, bottom: borda, left: borda, right: borda },
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
            children: [new Paragraph({ children: [run(valor || '-', cor ? { bold: true, color: cor } : {})] })],
          }),
        ],
      }),
    ),
  });
}

/** Print dentro de uma moldura (tabela de 1 célula com borda). */
function moldura(imagem: ImageRun): Table {
  const b = { style: BorderStyle.SINGLE, size: 6, color: '8EA9C9' };
  return new Table({
    width: { size: LARGURA_UTIL, type: WidthType.DXA },
    columnWidths: [LARGURA_UTIL],
    rows: [new TableRow({
      cantSplit: true,
      children: [new TableCell({
        width: { size: LARGURA_UTIL, type: WidthType.DXA },
        borders: { top: b, bottom: b, left: b, right: b },
        margins: { top: 80, bottom: 80, left: 80, right: 80 },
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [imagem] })],
      })],
    })],
  });
}

function titulo(texto: string, tamanho = 26): Paragraph {
  return new Paragraph({ spacing: { before: 240, after: 120 }, keepNext: true, children: [run(texto, { bold: true, size: tamanho, color: AZUL })] });
}

export interface EventoSelfHealingRelatorio {
  operacao: string;
  modo_politica: string;
  componente: string;
  locator_original: string;
  locator_candidato: string | null;
  resultado: string;
  candidatos_avaliados: number;
  tentativas_fallback: number;
}

function ehRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function ehEventoSelfHealingRelatorio(valor: unknown): valor is EventoSelfHealingRelatorio {
  if (!ehRegistro(valor)) return false;
  return typeof valor.operacao === 'string'
    && typeof valor.modo_politica === 'string'
    && typeof valor.componente === 'string'
    && typeof valor.locator_original === 'string'
    && (typeof valor.locator_candidato === 'string' || valor.locator_candidato === null)
    && typeof valor.resultado === 'string'
    && typeof valor.candidatos_avaliados === 'number'
    && typeof valor.tentativas_fallback === 'number';
}

export function lerEventosSelfHealing(result: Pick<TestResult, 'attachments'>): { eventos: EventoSelfHealingRelatorio[]; erros: string[] } {
  const eventos: EventoSelfHealingRelatorio[] = [];
  const erros: string[] = [];
  for (const anexo of result.attachments) {
    if (!anexo.name.startsWith(PREFIXO_SELF_HEALING)) continue;
    const conteudo = anexo.body
      ?? (anexo.path && fs.existsSync(anexo.path) ? fs.readFileSync(anexo.path) : undefined);
    if (!conteudo) {
      erros.push(`${anexo.name}: anexo sem conteúdo.`);
      continue;
    }

    try {
      const evento: unknown = JSON.parse(conteudo.toString('utf8'));
      if (!ehEventoSelfHealingRelatorio(evento)) {
        erros.push(`${anexo.name}: estrutura de evento inválida para apresentação.`);
        continue;
      }
      eventos.push(evento);
    } catch {
      erros.push(`${anexo.name}: JSON inválido.`);
    }
  }
  return { eventos, erros };
}

export function linhasEventoSelfHealing(evento: EventoSelfHealingRelatorio): [string, string][] {
  return [
    ['Operação', evento.operacao],
    ['Modo da política', evento.modo_politica],
    ['Componente', evento.componente],
    ['Locator original', evento.locator_original],
    ['Candidato', evento.locator_candidato ?? '-'],
    ['Candidatos avaliados', String(evento.candidatos_avaliados)],
    ['Tentativas de fallback', String(evento.tentativas_fallback)],
  ];
}

class EvidenciaWord implements Reporter {
  private readonly execucao = agoraBR();
  private readonly raiz = path.resolve(process.cwd(), 'evidencias', this.execucao.pasta);
  private pendentes: Promise<void>[] = [];
  private gerados = 0;
  private readonly logos = ativo() ? { esquerda: carregarLogo('esquerda'), direita: carregarLogo('direita') } : {};

  onBegin(_config: FullConfig): void {
    if (ativo()) console.log(`\n📄 Modo evidência em Word ligado: ${path.relative(process.cwd(), this.raiz)}`);
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    if (!ativo()) return;
    const arquivo = test.location.file.replace(/\\/g, '/');
    if (arquivo.endsWith('auth.setup.ts') || arquivo.endsWith('seed.spec.ts')) return;
    this.pendentes.push(this.gerar(test, result).catch((e) => console.error('[evidencia-word] falhou:', e)));
  }

  async onEnd(): Promise<void> {
    await Promise.all(this.pendentes);
    if (ativo() && this.gerados) {
      console.log(`📄 ${this.gerados} evidência(s) em Word geradas em ${path.relative(process.cwd(), this.raiz)}`);
    }
  }

  private async gerar(test: TestCase, result: TestResult): Promise<void> {
    const projeto = test.parent.project()?.name ?? 'geral';
    const squad = process.env.SQUAD_NOME || '(defina SQUAD_NOME)';
    const qa = process.env.QA_NOME || '(defina QA_NOME)';
    const ambiente = (process.env.AMBIENTE ?? 'hml').toUpperCase();
    const inicio = agoraBR(result.startTime);
    const status = STATUS[result.status];
    const rastreio = test.annotations
      .filter((a) => a.type === 'regra' || a.type === 'criterio')
      .map((a) => a.description)
      .join(', ');
    const arquivoSpec = path.relative(process.cwd(), test.location.file).replace(/\\/g, '/');

    // Prints dos passos (na ordem) + tela final/falha
    const imagens: { nome: string; buf: Buffer }[] = [];
    const finais: Buffer[] = [];
    for (const a of result.attachments) {
      if (a.contentType !== 'image/png') continue;
      const buf = a.body ?? (a.path && fs.existsSync(a.path) ? fs.readFileSync(a.path) : undefined);
      if (!buf) continue;
      if (a.name.startsWith(PREFIXO)) imagens.push({ nome: a.name.slice(PREFIXO.length), buf });
      else if (a.name === 'screenshot') finais.push(buf);
    }

    // Tela final: sempre na falha; no aprovado, só se não houver prints de passos (evita repetir o último)
    const finalBuf = finais[finais.length - 1];
    if (finalBuf && (result.status !== 'passed' || !imagens.length)) {
      imagens.push({ nome: result.status === 'passed' ? 'Tela final' : 'Tela no momento da falha', buf: finalBuf });
    }

    const corpo: (Paragraph | Table)[] = [
      new Paragraph({ spacing: { after: 160 }, children: [run('Evidência de teste', { bold: true, size: 36, color: AZUL })] }),
      quadro([
        ['Caso de teste', test.title],
        ['Produto / projeto', projeto],
        ['Arquivo', arquivoSpec],
        ['Regras / critérios', rastreio],
        ['Tags', test.tags.join(' ')],
        ['Ambiente', ambiente],
        ['Data da execução', inicio.texto],
        ['Duração', `${(result.duration / 1000).toFixed(1)} s`],
        ['Tentativa', String(result.retry + 1)],
        ['Status', status.texto, status.cor],
        ['Squad', squad],
        ['QA responsável', qa],
      ]),
    ];

    if (result.status !== 'passed' && result.error?.message) {
      corpo.push(titulo('Erro'));
      semAnsi(result.error.message).split('\n').slice(0, 25).forEach((linha) =>
        corpo.push(new Paragraph({ children: [new TextRun({ text: linha, font: 'Consolas', size: 16, color: 'C62828' })] })),
      );
    }

    const registrosSelfHealing = lerEventosSelfHealing(result);
    corpo.push(titulo('Registros de self-healing'));
    if (!registrosSelfHealing.eventos.length && !registrosSelfHealing.erros.length) {
      corpo.push(new Paragraph({ children: [run('Nenhuma tentativa de self-healing foi registrada neste teste.', { italics: true, color: '7F7F7F' })] }));
    }
    registrosSelfHealing.erros.forEach((erro) => {
      console.error(`[evidencia-word] ${test.title}: ${erro}`);
      corpo.push(new Paragraph({ children: [run(erro, { color: 'C62828' })] }));
    });
    registrosSelfHealing.eventos.forEach((evento, indice) => {
      corpo.push(titulo(`Evento ${indice + 1} - ${evento.resultado}`, 22));
      corpo.push(quadro(linhasEventoSelfHealing(evento)));
    });

    corpo.push(titulo('Passos executados'));
    if (!imagens.length) {
      corpo.push(new Paragraph({ children: [run('Nenhum print capturado. Os prints são gerados pelos passos dos flows (utils/evidencia.ts).', { italics: true, color: '7F7F7F' })] }));
    }
    imagens.forEach(({ nome, buf }) => {
      const { w, h } = tamanhoPng(buf);
      corpo.push(titulo(nome, 22));
      corpo.push(moldura(new ImageRun({ type: 'png', data: buf, transformation: escalar(w, h) })));
      corpo.push(new Paragraph({ spacing: { after: 160 }, children: [] }));
    });

    const doc = new Document({
      creator: qa,
      title: `Evidência - ${test.title}`,
      styles: { default: { document: { run: { font: FONTE, size: 20 } } } },
      sections: [{
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
        headers: {
          default: new Header({
            children: [
              new Table({
                width: { size: LARGURA_UTIL, type: WidthType.DXA },
                columnWidths: [2400, LARGURA_UTIL - 4800, 2400],
                rows: [new TableRow({
                  children: [
                    celulaLogo(this.logos.esquerda, 2400, AlignmentType.LEFT),
                    new TableCell({
                      width: { size: LARGURA_UTIL - 4800, type: WidthType.DXA },
                      borders: {
                        top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                        bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                        left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                        right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                      },
                      verticalAlign: VerticalAlign.CENTER,
                      children: [
                        new Paragraph({ alignment: AlignmentType.CENTER, children: [run('Squad: ', { bold: true, size: 18 }), run(squad, { size: 18 })] }),
                        new Paragraph({ alignment: AlignmentType.CENTER, children: [run('QA: ', { bold: true, size: 18 }), run(qa, { size: 18 })] }),
                        new Paragraph({ alignment: AlignmentType.CENTER, children: [run('Data: ', { bold: true, size: 18 }), run(inicio.texto, { size: 18 })] }),
                      ],
                    }),
                    celulaLogo(this.logos.direita, 2400, AlignmentType.RIGHT),
                  ],
                })],
              }),
              new Paragraph({
                border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: AZUL, space: 1 } },
                spacing: { after: 120 },
                children: [],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                run(`${test.title} · página `, { size: 16, color: '7F7F7F' }),
                new TextRun({ children: [PageNumber.CURRENT], font: FONTE, size: 16, color: '7F7F7F' }),
              ],
            })],
          }),
        },
        children: corpo,
      }],
    });

    const sufixo = result.retry > 0 ? ` (tentativa ${result.retry + 1})` : '';
    const destino = path.join(this.raiz, nomeArquivo(projeto), `${nomeArquivo(test.title)}${sufixo}.docx`);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, await Packer.toBuffer(doc));
    this.gerados++;
  }
}

export default EvidenciaWord;
