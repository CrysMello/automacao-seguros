import { Cartao } from '../types';

/**
 * Cartões de TESTE do gateway de pagamento de homologação.
 *
 * ➜ Substitua os números pelos publicados na documentação do SEU gateway
 *   (cada gateway tem números que simulam aprovado, recusado etc.).
 * ➜ NUNCA coloque cartão real aqui, nem "o meu só para testar" (LGPD / PCI).
 */
export const CARTOES = {
  aprovado: {
    numero: 'NUMERO_TESTE_APROVADO',
    nome: 'QA TESTE',
    validade: '12/30',
    cvv: '123',
    bandeira: 'Visa',
  },
  recusado: {
    numero: 'NUMERO_TESTE_RECUSADO',
    nome: 'QA TESTE',
    validade: '12/30',
    cvv: '123',
    bandeira: 'Mastercard',
  },
  expirado: {
    numero: 'NUMERO_TESTE_APROVADO',
    nome: 'QA TESTE',
    validade: '01/20',
    cvv: '123',
    bandeira: 'Visa',
  },
} satisfies Record<string, Cartao>;
