import fs from 'node:fs';
import path from 'node:path';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

const PREFIXO_AUTOCURA = 'autocura-';
const ARQUIVO_RELATORIO = path.resolve(process.cwd(), 'test-results', 'autocura-events.json');

class AutocuraJsonReporter implements Reporter {
  private readonly eventos: unknown[] = [];

  onTestEnd(test: TestCase, result: TestResult): void {
    for (const anexo of result.attachments) {
      if (!anexo.name.startsWith(PREFIXO_AUTOCURA)) continue;

      const conteudo = anexo.body
        ?? (anexo.path && fs.existsSync(anexo.path) ? fs.readFileSync(anexo.path) : undefined);
      if (!conteudo) {
        console.error(`[autocura-json] anexo sem conteúdo: ${test.title} / ${anexo.name}`);
        this.eventos.push({ __erro_anexo: anexo.name });
        continue;
      }

      try {
        this.eventos.push(JSON.parse(conteudo.toString('utf8')) as unknown);
      } catch {
        console.error(`[autocura-json] anexo JSON inválido: ${test.title} / ${anexo.name}`);
        this.eventos.push({ __erro_json: anexo.name });
      }
    }
  }

  onEnd(): void {
    fs.mkdirSync(path.dirname(ARQUIVO_RELATORIO), { recursive: true });
    fs.writeFileSync(ARQUIVO_RELATORIO, `${JSON.stringify(this.eventos, null, 2)}\n`, 'utf8');
    console.log(`[autocura-json] ${this.eventos.length} evento(s) em ${path.relative(process.cwd(), ARQUIVO_RELATORIO)}`);
  }
}

export default AutocuraJsonReporter;
