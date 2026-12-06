import { PAPEL_INFO, type Papel } from '@valtrio/dominio';

/** Datas sempre no fuso do escritório (CLAUDE.md, seção 7). */
export function dataHora(iso: string, fuso = 'America/Sao_Paulo'): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: fuso }).format(new Date(iso));
}

export function data(iso: string, fuso = 'America/Sao_Paulo'): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: fuso }).format(new Date(iso));
}

/** Data pura (AAAA-MM-DD), sem fuso. */
export function dataCivil(valor: string): string {
  const [a, m, d] = valor.split('-');
  return `${d}/${m}/${a}`;
}

export function nomesDosPapeis(papeis: readonly Papel[]): string {
  return papeis.map((p) => PAPEL_INFO[p].nome).join(', ');
}

export function cnpj(digitos: string | null | undefined): string {
  if (!digitos || digitos.length !== 14) return digitos ?? '';
  return digitos.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

/** Fusos horários do Brasil (IANA). */
export const FUSOS_DO_BRASIL: ReadonlyArray<{ valor: string; rotulo: string }> = [
  { valor: 'America/Sao_Paulo', rotulo: 'Brasília (São Paulo, Rio, Sul, Sudeste, GO, DF)' },
  { valor: 'America/Bahia', rotulo: 'Bahia' },
  { valor: 'America/Fortaleza', rotulo: 'Fortaleza (CE, MA, PI, RN, PB)' },
  { valor: 'America/Recife', rotulo: 'Recife (PE)' },
  { valor: 'America/Maceio', rotulo: 'Maceió (AL, SE)' },
  { valor: 'America/Belem', rotulo: 'Belém (PA leste, AP)' },
  { valor: 'America/Santarem', rotulo: 'Santarém (PA oeste)' },
  { valor: 'America/Araguaina', rotulo: 'Araguaína (TO)' },
  { valor: 'America/Cuiaba', rotulo: 'Cuiabá (MT)' },
  { valor: 'America/Campo_Grande', rotulo: 'Campo Grande (MS)' },
  { valor: 'America/Manaus', rotulo: 'Manaus (AM leste, RR, RO)' },
  { valor: 'America/Porto_Velho', rotulo: 'Porto Velho (RO)' },
  { valor: 'America/Boa_Vista', rotulo: 'Boa Vista (RR)' },
  { valor: 'America/Rio_Branco', rotulo: 'Rio Branco (AC)' },
  { valor: 'America/Eirunepe', rotulo: 'Eirunepé (AM oeste)' },
  { valor: 'America/Noronha', rotulo: 'Fernando de Noronha' },
];

export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'] as const;
