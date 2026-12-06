/**
 * Códigos de recuperação do segundo fator (docs/modulos/fundacao.md, F2 e F4).
 * O banco guarda o resumo SHA-256 do código normalizado; a normalização precisa ser
 * a mesma aqui e na função public.usar_codigo_recuperacao.
 */

export const QUANTIDADE_CODIGOS_RECUPERACAO = 10;

/** Alfabeto sem caracteres confundíveis (0/O, 1/I/L). */
export const ALFABETO_CODIGO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Maiúsculas e só letras e dígitos: "abcd-efgh-jk" e "ABCDEFGHJK" são o mesmo código. */
export function normalizarCodigoRecuperacao(codigo: string): string {
  return codigo.replace(/[^0-9A-Za-z]/g, '').toUpperCase();
}

/** Formata 10 caracteres como XXXXX-XXXXX, para leitura. */
export function formatarCodigoRecuperacao(codigo: string): string {
  const n = normalizarCodigoRecuperacao(codigo);
  return `${n.slice(0, 5)}-${n.slice(5)}`;
}
