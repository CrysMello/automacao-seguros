import { Cartao, ContaBancaria, Pagamento } from '../types';
import { CARTOES } from '../pagamento/cartoes';
import { contaDebitoTeste } from '../pagamento/contas';

/**
 * Formas de pagamento prontas para os testes.
 *   pagamento.boleto()
 *   pagamento.cartao(CARTOES.recusado, 3)
 *   pagamento.debito()
 */
export const pagamento = {
  boleto: (): Pagamento => ({ forma: 'boleto' }),
  pix: (): Pagamento => ({ forma: 'pix' }),
  cartao: (cartao: Cartao = CARTOES.aprovado, parcelas = 1): Pagamento => ({
    forma: 'cartao',
    cartao,
    parcelas,
  }),
  debito: (conta: ContaBancaria = contaDebitoTeste()): Pagamento => ({ forma: 'debito', conta }),
};
