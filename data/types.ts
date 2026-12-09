// ─── Pessoas e empresas ──────────────────────────────────────
export interface Endereco {
  cep: string;
  numero: string;
}

export interface Segurado {
  nome: string;
  cpf: string;
  dataNascimento: Date;
  email: string;
  celular: string;
  endereco: Endereco;
}

export interface Empresa {
  cnpj: string;
  razaoSocial: string;
  atividade: string;
  faturamentoAnual: number;
  funcionarios: number;
}

// ─── Dados específicos de produto ────────────────────────────
export interface ItemSegurado {
  tipo: 'Celular' | 'Notebook' | 'Bicicleta' | 'Câmera';
  marca: string;
  modelo: string;
  valor: number;
}

export interface DadosVeiculoAutomovel {
  marca: string;
  modelo: string;
  cilindradaCcm: string;
  potenciaKw: string;
  dataFabricacao: string;
  quantidadeAssentos: string;
  direcaoVolanteDireito: 'Yes' | 'No';
  quantidadeAssentosMotocicleta: string;
  tipoCombustivel: string;
  cargaKg: string;
  pesoTotalKg: string;
  precoLista: string;
  placa: string;
  quilometragemAnual: string;
}

export type HobbyAutomovel = 'Speeding' | 'BungeeJumping' | 'CliffDiving' | 'Skydiving' | 'Other';

export interface DadosSeguradoAutomovel {
  primeiroNome: string;
  sobrenome: string;
  dataNascimento: string;
  genero: 'Male' | 'Female';
  endereco: string;
  pais: string;
  cep: string;
  cidade: string;
  ocupacao: 'Employee' | 'Public Official' | 'Farmer' | 'Unemployed' | 'Selfemployed';
  hobby: HobbyAutomovel;
  site: string;
}

export interface DadosProdutoAutomovel {
  dataInicio: string;
  somaSegurada: string;
  classificacaoBonus: string;
  seguroDanos: 'No Coverage' | 'Partial Coverage' | 'Full Coverage';
  protecaoEuropa: boolean;
  defesaJuridica: boolean;
  carroReserva: 'Yes' | 'No';
}

export interface DadosEnvioCotacaoAutomovel {
  email: string;
  telefone: string;
  usuario: string;
  senha: string;
  comentarios: string;
}

export type OpcaoPrecoAutomovel = 'Silver' | 'Gold' | 'Platinum' | 'Ultimate';

export interface DadosSaude {
  pesoKg: number;
  alturaCm: number;
  doencaPreexistente: boolean;
  fumante: boolean;
  cirurgiaRecente: boolean;
}

export interface Beneficiario {
  nome: string;
  cpf: string;
  dataNascimento: Date;
  parentesco: 'Cônjuge' | 'Filho(a)' | 'Pai/Mãe';
}

// ─── Pagamento ───────────────────────────────────────────────
export interface Cartao {
  numero: string;
  nome: string;
  validade: string; // MM/AA
  cvv: string;
  bandeira: string;
}

export interface ContaBancaria {
  banco: string;
  agencia: string;
  agenciaDv: string;
  conta: string;
  contaDv: string;
}

export type Pagamento =
  | { forma: 'boleto' }
  | { forma: 'pix' }
  | { forma: 'cartao'; cartao: Cartao; parcelas: number }
  | { forma: 'debito'; conta: ContaBancaria };

// ─── Apólice ─────────────────────────────────────────────────
export type CodigoProduto = 'ITENS_PESSOAIS' | 'EMPRESARIAL' | 'SAUDE';

export interface Apolice {
  numero: string;
  produto: CodigoProduto;
  plano: string;
  premio: number;
  status: string;
  documentoSegurado: string; // CPF ou CNPJ
}
