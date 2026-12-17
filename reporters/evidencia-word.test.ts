import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { test } from 'node:test';
import EvidenciaWord from './evidencia-word';
import {
  EventoSelfHealingRelatorio,
  lerEventosSelfHealing,
  linhasEventoSelfHealing,
} from './evidencia-word';
import type { TestCase, TestResult } from '@playwright/test/reporter';

function procurarArquivo(pasta: string, nome: string): string | undefined {
  if (!fs.existsSync(pasta)) return undefined;
  for (const entrada of fs.readdirSync(pasta, { withFileTypes: true })) {
    const caminho = path.join(pasta, entrada.name);
    if (entrada.isFile() && entrada.name === nome) return caminho;
    if (entrada.isDirectory()) {
      const encontrado = procurarArquivo(caminho, nome);
      if (encontrado) return encontrado;
    }
  }
  return undefined;
}

function lerEntradaZip(arquivo: Buffer, nome: string): string {
  const assinaturaCentral = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
  let cursor = arquivo.indexOf(assinaturaCentral);
  while (cursor >= 0) {
    const metodo = arquivo.readUInt16LE(cursor + 10);
    const tamanhoCompactado = arquivo.readUInt32LE(cursor + 20);
    const tamanhoNome = arquivo.readUInt16LE(cursor + 28);
    const tamanhoExtra = arquivo.readUInt16LE(cursor + 30);
    const tamanhoComentario = arquivo.readUInt16LE(cursor + 32);
    const deslocamentoLocal = arquivo.readUInt32LE(cursor + 42);
    const nomeEntrada = arquivo.toString('utf8', cursor + 46, cursor + 46 + tamanhoNome);
    if (nomeEntrada === nome) {
      const tamanhoNomeLocal = arquivo.readUInt16LE(deslocamentoLocal + 26);
      const tamanhoExtraLocal = arquivo.readUInt16LE(deslocamentoLocal + 28);
      const inicioDados = deslocamentoLocal + 30 + tamanhoNomeLocal + tamanhoExtraLocal;
      const dados = arquivo.subarray(inicioDados, inicioDados + tamanhoCompactado);
      if (metodo === 0) return dados.toString('utf8');
      if (metodo === 8) return inflateRawSync(dados).toString('utf8');
      throw new Error(`Metodo ZIP nao suportado: ${metodo}`);
    }
    cursor = arquivo.indexOf(
      assinaturaCentral,
      cursor + 46 + tamanhoNome + tamanhoExtra + tamanhoComentario,
    );
  }
  throw new Error(`Entrada ${nome} nao encontrada no DOCX.`);
}

test('reporter Word inclui no DOCX o evento anexado ao resultado do teste', async () => {
  const evento: EventoSelfHealingRelatorio = {
    operacao: 'consulta',
    modo_politica: 'permitida',
    componente: 'ConsultaApolicePage',
    locator_original: 'botao-buscar',
    locator_candidato: 'botao-pesquisar',
    resultado: 'curado',
    candidatos_avaliados: 1,
    tentativas_fallback: 1,
  };
  const resultado = {
    attachments: [{
      name: 'self-healing-001',
      contentType: 'application/json',
      body: Buffer.from(JSON.stringify(evento)),
    }],
  } satisfies Pick<TestResult, 'attachments'>;

  const registros = lerEventosSelfHealing(resultado);
  assert.deepEqual(registros.erros, []);
  assert.deepEqual(registros.eventos, [evento]);
  assert.deepEqual(linhasEventoSelfHealing(registros.eventos[0]), [
    ['Operação', 'consulta'],
    ['Modo da política', 'permitida'],
    ['Componente', 'ConsultaApolicePage'],
    ['Locator original', 'botao-buscar'],
    ['Candidato', 'botao-pesquisar'],
    ['Candidatos avaliados', '1'],
    ['Tentativas de fallback', '1'],
  ]);

  const evidenciaAtiva = process.env.EVIDENCIAS;
  const nomeTeste = `SELF_HEALING_DOCX_${randomUUID()}`;
  const nomeProjeto = `self-healing-reporter-${randomUUID()}`;
  const nomeArquivo = `${nomeTeste}.docx`;
  const raizEvidencias = path.join(process.cwd(), 'evidencias');
  const execucoesAntes = new Set(fs.existsSync(raizEvidencias) ? fs.readdirSync(raizEvidencias) : []);
  try {
    process.env.EVIDENCIAS = 'word';
    const reporter = new EvidenciaWord();
    const testeFalso = {
      location: { file: path.join(process.cwd(), 'tests', 'consulta.spec.ts') },
      parent: { project: () => ({ name: nomeProjeto }) },
      annotations: [],
      tags: ['@consulta'],
      title: nomeTeste,
    } as unknown as TestCase;
    const resultadoFalso = {
      startTime: new Date(),
      status: 'passed',
      duration: 1,
      retry: 0,
      attachments: resultado.attachments,
    } as TestResult;

    reporter.onTestEnd(testeFalso, resultadoFalso);
    await reporter.onEnd();

    const arquivoGerado = procurarArquivo(raizEvidencias, nomeArquivo);
    assert.ok(arquivoGerado, 'O reporter deve gerar um DOCX para o teste.');
    const xml = lerEntradaZip(fs.readFileSync(arquivoGerado), 'word/document.xml');
    assert.match(xml, /Registros de self-healing/);
    assert.match(xml, /botao-buscar/);
    assert.match(xml, /botao-pesquisar/);
  } finally {
    if (evidenciaAtiva === undefined) delete process.env.EVIDENCIAS;
    else process.env.EVIDENCIAS = evidenciaAtiva;

    const arquivoGerado = procurarArquivo(raizEvidencias, nomeArquivo);
    if (arquivoGerado) {
      const pastaProjeto = path.dirname(arquivoGerado);
      const pastaExecucao = path.dirname(pastaProjeto);
      fs.unlinkSync(arquivoGerado);
      if (fs.readdirSync(pastaProjeto).length === 0) fs.rmdirSync(pastaProjeto);
      if (!execucoesAntes.has(path.basename(pastaExecucao))
        && fs.readdirSync(pastaExecucao).length === 0) fs.rmdirSync(pastaExecucao);
    }
  }
});
