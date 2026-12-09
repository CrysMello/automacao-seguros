import { fakerPT_BR as faker } from '@faker-js/faker';
import {
  DadosEnvioCotacaoAutomovel,
  DadosProdutoAutomovel,
  DadosSeguradoAutomovel,
  DadosVeiculoAutomovel,
} from '../types';

function nomeAutomovelSemEspacos(nome: string): string {
  const somenteLetras = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/gi, '');

  return somenteLetras.length >= 2 ? somenteLetras : faker.string.alpha(8);
}

export function novoVeiculoAutomovel(overrides: Partial<DadosVeiculoAutomovel> = {}): DadosVeiculoAutomovel {
  return {
    marca: 'Ford',
    modelo: 'Scooter',
    cilindradaCcm: '1800',
    potenciaKw: '120',
    dataFabricacao: '06/15/2020',
    quantidadeAssentos: '5',
    direcaoVolanteDireito: 'No',
    quantidadeAssentosMotocicleta: '2',
    tipoCombustivel: 'Petrol',
    cargaKg: '500',
    pesoTotalKg: '1500',
    precoLista: '25000',
    placa: `QA${faker.string.alphanumeric(6).toUpperCase()}`,
    quilometragemAnual: '10000',
    ...overrides,
  };
}

export function novoSeguradoAutomovel(
  overrides: Partial<DadosSeguradoAutomovel> = {},
): DadosSeguradoAutomovel {
  const nascimento = faker.date.birthdate({ min: 25, max: 55, mode: 'age' });

  return {
    primeiroNome: nomeAutomovelSemEspacos(faker.person.firstName()),
    sobrenome: nomeAutomovelSemEspacos(faker.person.lastName()),
    dataNascimento: nascimento.toLocaleDateString('en-US', { timeZone: 'UTC' }),
    genero: 'Male',
    endereco: faker.location.streetAddress(),
    pais: 'Brazil',
    cep: faker.string.numeric(8),
    cidade: faker.location.city(),
    ocupacao: 'Employee',
    hobby: 'Speeding',
    site: 'https://example.test',
    ...overrides,
  };
}

export function novoProdutoAutomovel(
  overrides: Partial<DadosProdutoAutomovel> = {},
): DadosProdutoAutomovel {
  const inicio = new Date();
  inicio.setUTCDate(inicio.getUTCDate() + 60);

  return {
    dataInicio: inicio.toLocaleDateString('en-US', { timeZone: 'UTC' }),
    somaSegurada: '3000000',
    classificacaoBonus: 'Super Bonus',
    seguroDanos: 'Full Coverage',
    protecaoEuropa: true,
    defesaJuridica: true,
    carroReserva: 'Yes',
    ...overrides,
  };
}

export function novoEnvioCotacaoAutomovel(): DadosEnvioCotacaoAutomovel {
  const identificador = faker.string.alphanumeric(12).toLowerCase();

  return {
    email: `qa.${identificador}@example.test`,
    telefone: faker.string.numeric(10),
    usuario: `qa${faker.string.alpha(12).toLowerCase()}`,
    senha: faker.internet.password({ length: 16 }),
    comentarios: 'Cotação de teste automatizada.',
  };
}
