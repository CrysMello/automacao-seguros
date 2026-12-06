import dotenv from 'dotenv';
import path from 'path';

/**
 * Carrega as variáveis do ambiente escolhido (.env.hml, .env.dev...).
 * No CI as variáveis vêm dos secrets do pipeline, sem arquivo.
 */
export const ambiente = process.env.AMBIENTE ?? 'hml';
dotenv.config({ path: path.resolve(__dirname, `../.env.${ambiente}`) });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

function obrigatoria(nome: string): string {
  const valor = process.env[nome];
  if (!valor) {
    throw new Error(`Variável de ambiente "${nome}" não definida. Veja o .env.example.`);
  }
  return valor;
}

export const env = {
  ambiente,
  baseUrl: obrigatoria('BASE_URL'),
  apiUrl: process.env.API_URL ?? '',
};

export type Perfil = 'corretor' | 'backoffice';

/** Lê as credenciais só quando são usadas: o teste de um perfil não exige as do outro. */
export function credenciais(perfil: Perfil): { usuario: string; senha: string } {
  const prefixo = perfil.toUpperCase();
  return {
    usuario: obrigatoria(`${prefixo}_USER`),
    senha: obrigatoria(`${prefixo}_PASS`),
  };
}
