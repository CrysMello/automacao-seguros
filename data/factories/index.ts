import { fakerPT_BR as faker } from '@faker-js/faker';
import { Beneficiario, DadosSaude, Empresa, ItemSegurado, Segurado } from '../types';
import { gerarCnpj, gerarCpf } from './documentos';
import { nascimentoParaIdade } from '../../utils/formatadores';

/**
 * Factories de massa SINTÉTICA (LGPD: nunca usar dados reais de clientes).
 * Cada teste gera a sua própria massa: sem dependência entre testes e pronto para paralelo.
 * Use "overrides" para forçar o cenário: novoSegurado({ dataNascimento: nascimentoParaIdade(65) })
 */

export function novoSegurado(overrides: Partial<Segurado> = {}): Segurado {
  return {
    nome: faker.person.fullName(),
    cpf: gerarCpf(),
    dataNascimento: nascimentoParaIdade(faker.number.int({ min: 25, max: 55 })),
    email: `qa.${Date.now()}.${faker.string.alphanumeric(5)}@teste.com.br`.toLowerCase(),
    celular: `119${faker.string.numeric(8)}`,
    endereco: { cep: '01310100', numero: faker.string.numeric(3) },
    ...overrides,
  };
}

export function novaEmpresa(overrides: Partial<Empresa> = {}): Empresa {
  return {
    cnpj: gerarCnpj(),
    razaoSocial: `${faker.company.name()} LTDA`,
    atividade: 'Comércio varejista',
    faturamentoAnual: faker.number.int({ min: 300_000, max: 4_000_000 }),
    funcionarios: faker.number.int({ min: 2, max: 49 }),
    ...overrides,
  };
}

export function novoItem(overrides: Partial<ItemSegurado> = {}): ItemSegurado {
  return {
    tipo: 'Celular',
    marca: 'Marca Teste',
    modelo: `Modelo ${faker.string.alphanumeric(4).toUpperCase()}`,
    valor: faker.number.int({ min: 1500, max: 8000 }),
    ...overrides,
  };
}

export function novosDadosSaude(overrides: Partial<DadosSaude> = {}): DadosSaude {
  return {
    pesoKg: faker.number.int({ min: 55, max: 90 }),
    alturaCm: faker.number.int({ min: 155, max: 190 }),
    doencaPreexistente: false,
    fumante: false,
    cirurgiaRecente: false,
    ...overrides,
  };
}

export function novoBeneficiario(overrides: Partial<Beneficiario> = {}): Beneficiario {
  return {
    nome: faker.person.fullName(),
    cpf: gerarCpf(),
    dataNascimento: nascimentoParaIdade(faker.number.int({ min: 1, max: 17 })),
    parentesco: 'Filho(a)',
    ...overrides,
  };
}

export { pagamento } from './pagamento';
export {
  novoEnvioCotacaoAutomovel,
  novoProdutoAutomovel,
  novoSeguradoAutomovel,
  novoVeiculoAutomovel,
} from './automovel';
export { gerarCpf, gerarCnpj, validarCpf } from './documentos';
