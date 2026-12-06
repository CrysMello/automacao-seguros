import path from 'path';
import type { Perfil } from './env';

/** Perfis autenticados no setup. Adicione 'backoffice' quando houver testes desse perfil. */
export const PERFIS: Perfil[] = ['corretor'];

/** Arquivo onde a sessão (cookies + localStorage) do perfil fica salva. */
export function authFile(perfil: Perfil): string {
  return path.resolve(__dirname, `../.auth/${perfil}.json`);
}
