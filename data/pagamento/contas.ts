import '../../config/env'; // garante que o .env foi carregado
import { ContaBancaria } from '../types';

function obrigatoria(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Defina ${nome} no .env (ou nos secrets do CI) para testes de débito automático.`);
  return valor;
}

/**
 * Conta de TESTE para débito automático, fornecida pelo banco/time para homologação.
 * Fica no .env / secrets (não no código). Não gere conta aleatória: cada banco
 * tem uma regra própria de dígito verificador e o sistema vai recusar.
 */
export function contaDebitoTeste(): ContaBancaria {
  return {
    banco: obrigatoria('DEBITO_BANCO'),
    agencia: obrigatoria('DEBITO_AGENCIA'),
    agenciaDv: obrigatoria('DEBITO_AGENCIA_DV'),
    conta: obrigatoria('DEBITO_CONTA'),
    contaDv: obrigatoria('DEBITO_CONTA_DV'),
  };
}

/** Conta inválida para testar a validação da tela. Pode ficar no código. */
export const CONTA_INVALIDA: ContaBancaria = {
  banco: '001',
  agencia: '0000',
  agenciaDv: '0',
  conta: '000000',
  contaDv: '0',
};
