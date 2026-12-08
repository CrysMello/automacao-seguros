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
