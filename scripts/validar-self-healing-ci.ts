import fs from 'node:fs';
import path from 'node:path';
import { validarEventosSelfHealing } from './self-healing-validacao';
import type { EventoComOrigem } from './self-healing-validacao';

function listarRelatorios(diretorio: string): string[] {
  const arquivos: string[] = [];
  for (const entrada of fs.readdirSync(diretorio, { withFileTypes: true })) {
    const caminho = path.join(diretorio, entrada.name);
    if (entrada.isDirectory()) arquivos.push(...listarRelatorios(caminho));
    else if (entrada.isFile() && entrada.name === 'self-healing-events.json') arquivos.push(caminho);
  }
  return arquivos;
}

function carregarRegistros(arquivos: readonly string[]): EventoComOrigem[] {
  const registros: EventoComOrigem[] = [];
  for (const arquivo of arquivos) {
    let conteudo: unknown;
    try {
      conteudo = JSON.parse(fs.readFileSync(arquivo, 'utf8')) as unknown;
    } catch (erro) {
      throw new Error(`${arquivo}: não foi possível ler o JSON (${erro instanceof Error ? erro.message : String(erro)}).`);
    }
    if (!Array.isArray(conteudo)) throw new Error(`${arquivo}: o relatório deve conter um array de eventos.`);
    for (const evento of conteudo) registros.push({ evento, origem: path.relative(process.cwd(), arquivo).replace(/\\/g, '/') });
  }
  return registros;
}

function escreverResumo(markdown: string): void {
  const arquivoResumo = process.env.GITHUB_STEP_SUMMARY;
  if (arquivoResumo) fs.appendFileSync(arquivoResumo, `${markdown}\n`, 'utf8');
}

function escaparMarkdown(texto: string): string {
  return texto.replace(/\r?\n/g, ' ').replace(/[\\`*_{}\[\]()#+!|<]/g, '\\$&');
}

function main(): void {
  const diretorio = path.resolve(process.argv[2] ?? 'test-results');
  if (!fs.existsSync(diretorio) || !fs.statSync(diretorio).isDirectory()) {
    throw new Error(`Diretório de relatórios não encontrado: ${diretorio}`);
  }

  const arquivos = listarRelatorios(diretorio);
  if (!arquivos.length) {
    throw new Error(`Nenhum self-healing-events.json encontrado em ${diretorio}.`);
  }

  const resultado = validarEventosSelfHealing(carregarRegistros(arquivos));
  const linhas = [
    '## Governança de self-healing',
    `- Relatórios agregados: ${arquivos.length}`,
    `- Eventos validados: ${resultado.total}`,
    `- Eventos curados: ${resultado.curados}`,
    `- Violações: ${resultado.erros.length}`,
  ];

  if (resultado.eventos.length) {
    linhas.push('', '### Eventos', ...resultado.eventos.map((evento) => {
      const candidato = evento.locator_candidato ?? '(sem candidato)';
      return `- **${escaparMarkdown(evento.resultado)}** · ${escaparMarkdown(evento.projeto)} · ${escaparMarkdown(evento.teste.arquivo)} — ${escaparMarkdown(evento.teste.titulo)} · ${escaparMarkdown(evento.operacao)} (${escaparMarkdown(evento.modo_politica)}) · ${escaparMarkdown(evento.componente)} · locator: ${escaparMarkdown(evento.locator_original)} → ${escaparMarkdown(candidato)} · fingerprint: ${evento.identidade}`;
    }));
  }

  if (resultado.erros.length) {
    linhas.push('', '### Gates violados', ...resultado.erros.map((erro) => `- ❌ ${escaparMarkdown(erro)}`));
    console.error(linhas.join('\n'));
    escreverResumo(linhas.join('\n'));
    process.exitCode = 1;
    return;
  }

  linhas.push('', '- ✅ Schema, política vigente e gate de reincidência aprovados.');
  console.log(linhas.join('\n'));
  escreverResumo(linhas.join('\n'));
}

try {
  main();
} catch (erro) {
  const mensagem = erro instanceof Error ? erro.message : String(erro);
  console.error(`Falha ao validar self-healing: ${mensagem}`);
  escreverResumo(`## Governança de self-healing\n\n- ❌ Falha ao validar: ${mensagem}`);
  process.exitCode = 1;
}
