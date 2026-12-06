/** Geradores de CPF/CNPJ VÁLIDOS (dígitos verificadores corretos) e sintéticos. */

const digito = () => Math.floor(Math.random() * 10);

function dvCpf(numeros: number[]): number {
  const pesoInicial = numeros.length + 1;
  const soma = numeros.reduce((acc, n, i) => acc + n * (pesoInicial - i), 0);
  const resto = (soma * 10) % 11;
  return resto === 10 ? 0 : resto;
}

function dvCnpj(numeros: number[], pesos: number[]): number {
  const soma = numeros.reduce((acc, n, i) => acc + n * pesos[i], 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

export function gerarCpf(): string {
  let base = Array.from({ length: 9 }, digito);
  // evita sequências repetidas (111.111.111-xx), que sistemas rejeitam
  while (base.every((n) => n === base[0])) base = Array.from({ length: 9 }, digito);
  const d1 = dvCpf(base);
  const d2 = dvCpf([...base, d1]);
  return [...base, d1, d2].join('');
}

export function gerarCnpj(): string {
  const base = [...Array.from({ length: 8 }, digito), 0, 0, 0, 1]; // matriz 0001
  const d1 = dvCnpj(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = dvCnpj([...base, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return [...base, d1, d2].join('');
}

export function validarCpf(cpf: string): boolean {
  const n = cpf.replace(/\D/g, '').split('').map(Number);
  if (n.length !== 11 || n.every((x) => x === n[0])) return false;
  return dvCpf(n.slice(0, 9)) === n[9] && dvCpf(n.slice(0, 10)) === n[10];
}
