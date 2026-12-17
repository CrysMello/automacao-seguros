import fs from 'node:fs';
import path from 'node:path';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

const PREFIXO_SELF_HEALING = 'self-healing-';
const ARQUIVO_RELATORIO = path.resolve(process.cwd(), 'test-results', 'self-healing-events.json');

class SelfHealingJsonReporter implements Reporter {
  private readonly eventos: unknown[] = [];

  onTestEnd(test: TestCase, result: TestResult): void {
    for (const anexo of result.attachments) {
      if (!anexo.name.startsWith(PREFIXO_SELF_HEALING)) continue;

      const conteudo = anexo.body
        ?? (anexo.path && fs.existsSync(anexo.path) ? fs.readFileSync(anexo.path) : undefined);
      if (!conteudo) {
        console.error(`[self-healing-json] anexo sem conteúdo: ${test.title} / ${anexo.name}`);
        this.eventos.push({ __erro_anexo: anexo.name });
        continue;
      }

      try {
        this.eventos.push(JSON.parse(conteudo.toString('utf8')) as unknown);
      } catch {
        console.error(`[self-healing-json] anexo JSON inválido: ${test.title} / ${anexo.name}`);
        this.eventos.push({ __erro_json: anexo.name });
      }
    }
  }

  onEnd(): void {
    fs.mkdirSync(path.dirname(ARQUIVO_RELATORIO), { recursive: true });
    fs.writeFileSync(ARQUIVO_RELATORIO, `${JSON.stringify(this.eventos, null, 2)}\n`, 'utf8');
    console.log(`[self-healing-json] ${this.eventos.length} evento(s) em ${path.relative(process.cwd(), ARQUIVO_RELATORIO)}`);
  }
}

export default SelfHealingJsonReporter;
