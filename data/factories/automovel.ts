import { fakerPT_BR as faker } from '@faker-js/faker';
import { DadosVeiculoAutomovel } from '../types';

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
